const prisma = require('../config/prisma');
const { answerSolarQuestion } = require('../services/faqAssistantService');
const { getClientIp, maskIp, lookupGeoLocation } = require('../utils/ipPrivacy');

async function askQuestion(req, res, next) {
  try {
    if (typeof req.body?.question !== 'string') {
      return res.status(400).json({ error: 'Please enter a valid solar or subsidy question.' });
    }
    const question = req.body.question
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/[<>]/g, '')
      .trim()
      .slice(0, 400);
    if (question.length < 3) {
      return res.status(400).json({ error: 'Please enter a solar or subsidy question (at least 3 characters).' });
    }

    const result = answerSolarQuestion(question);
    const boundedAnswer = String(result.answer || '').slice(0, 500);

    if (process.env.DATABASE_URL) {
      const rawIp = getClientIp(req);
      const ipAddress = maskIp(rawIp);
      const geo = lookupGeoLocation(rawIp, req);

      await prisma.visitorQuestion
        .create({
          data: {
            question,
            normalizedTopic: result.normalizedTopic,
            matchedKeywords: result.matchedKeywords.join(', '),
            isSupported: result.isSupported,
            answerGiven: result.answer,
            ipAddress,
            geoCity: geo.city,
            geoRegion: geo.region
          }
        })
        .catch(() => {});
    }

    return res.json({
      isSupported: result.isSupported,
      normalizedTopic: result.normalizedTopic,
      matchedKeywords: result.matchedKeywords,
      answer: boundedAnswer
    });
  } catch (err) {
    return next(err);
  }
}

function buildQuestionAnalytics(rows = []) {
  const clusterMap = new Map();
  const keywordCounts = new Map();

  for (const r of rows) {
    const topic = r.normalizedTopic || 'General';
    if (!clusterMap.has(topic)) {
      clusterMap.set(topic, {
        topic,
        count: 0,
        isSupported: r.isSupported,
        latestAt: r.createdAt,
        samples: []
      });
    }
    const c = clusterMap.get(topic);
    c.count += 1;
    if (c.samples.length < 3 && !c.samples.includes(r.question)) {
      c.samples.push(r.question);
    }

    const kws = String(r.matchedKeywords || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const kw of kws) {
      keywordCounts.set(kw, (keywordCounts.get(kw) || 0) + 1);
    }
  }

  const topicClusters = Array.from(clusterMap.values()).sort((a, b) => b.count - a.count);
  const topKeywords = Array.from(keywordCounts.entries())
    .map(([keyword, count]) => ({ keyword, count }))
    .sort((a, b) => b.count - a.count);

  return { topicClusters, topKeywords };
}

async function listAdminQuestions(req, res, next) {
  try {
    const questions = await prisma.visitorQuestion.findMany({
      orderBy: { createdAt: 'desc' },
      take: 300,
      select: {
        id: true,
        question: true,
        normalizedTopic: true,
        matchedKeywords: true,
        isSupported: true,
        answerGiven: true,
        geoCity: true,
        geoRegion: true,
        createdAt: true
      }
    });
    const { topicClusters, topKeywords } = buildQuestionAnalytics(questions);
    return res.json({ questions, topicClusters, topKeywords });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  askQuestion,
  buildQuestionAnalytics,
  listAdminQuestions
};
