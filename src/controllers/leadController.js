const prisma = require('../config/prisma');
const { getClientIp, maskIp, lookupGeoLocation } = require('../utils/ipPrivacy');
const { normalizeIndianPhone } = require('../utils/phoneUtils');
const { getSiteContentSafe, clearContentCache } = require('./contentController');

async function dispatchSystemAlert(lead) {
  try {
    const content = await getSiteContentSafe();
    const cfg = content?.calcConfig && typeof content.calcConfig === 'object' ? content.calcConfig : {};
    const topic = String(cfg.ntfyTopic || process.env.NTFY_TOPIC || '').trim();
    const webhookUrl = String(cfg.alertWebhookUrl || process.env.ALERT_WEBHOOK_URL || '').trim();

    const title = `New Solar Quote: ${lead.name}`;
    const bodyLines = [
      `Phone: ${lead.phone}`,
      `Email: ${lead.email}`,
      `Requirement: ${lead.requirement}`,
      lead.cityState ? `Location: ${lead.cityState}` : null,
      lead.monthlyBill ? `Monthly Bill: ₹${lead.monthlyBill}` : null,
      `Source: ${lead.source}`,
      lead.utmSource || lead.utmCampaign ? `UTM: ${[lead.utmSource, lead.utmMedium, lead.utmCampaign].filter(Boolean).join(' / ')}` : null
    ].filter(Boolean).join('\n');

    const tasks = [];
    if (topic) {
      const cleanTopic = topic.replace(/^https?:\/\/ntfy\.sh\//i, '').replace(/[^a-zA-Z0-9_-]/g, '');
      if (cleanTopic) {
        tasks.push(
          fetch(`https://ntfy.sh/${cleanTopic}`, {
            method: 'POST',
            headers: {
              Title: title,
              Priority: 'high',
              Tags: 'sunny,zap'
            },
            body: bodyLines
          }).catch(() => {})
        );
      }
    }

    if (webhookUrl && /^https:\/\//i.test(webhookUrl)) {
      tasks.push(
        fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ event: 'NEW_SOLAR_LEAD', title, message: bodyLines, lead })
        }).catch(() => {})
      );
    }

    if (tasks.length) {
      await Promise.allSettled(tasks);
    }
  } catch (_) {}
}

async function createLead(req, res, next) {
  try {
    const name = String(req.body?.name || '').trim();
    const phone = String(req.body?.phone || '').trim();
    const email = String(req.body?.email || '').trim();
    const cityState = String(req.body?.cityState || '').trim().slice(0, 120) || null;
    const requirement = String(req.body?.requirement || 'Solar Consultation').trim().slice(0, 160);
    const monthlyBill = String(req.body?.monthlyBill || '').trim().slice(0, 40) || null;
    const source = String(req.body?.source || 'contact').trim().slice(0, 40);
    const cleanUtm = (v, max = 120) => {
      const s = String(v || '').trim().slice(0, max);
      return s || null;
    };
    const utmSource = cleanUtm(req.body?.utmSource);
    const utmMedium = cleanUtm(req.body?.utmMedium);
    const utmCampaign = cleanUtm(req.body?.utmCampaign);
    const utmTerm = cleanUtm(req.body?.utmTerm);
    const utmContent = cleanUtm(req.body?.utmContent);
    const gclid = cleanUtm(req.body?.gclid, 160);
    const fbclid = cleanUtm(req.body?.fbclid, 160);
    const landingPage = cleanUtm(req.body?.landingPage, 255);

    if (name.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    const phoneNorm = normalizeIndianPhone(phone);
    if (!phoneNorm.valid) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number (starting with 6–9).' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    if (!process.env.DATABASE_URL) {
      return res.status(503).json({ error: 'Database is not configured yet.' });
    }

    const rawIp = getClientIp(req);
    const ipAddress = maskIp(rawIp);
    const geo = lookupGeoLocation(rawIp, req);

    const lead = await prisma.lead.create({
      data: {
        name: name.slice(0, 100),
        phone: phoneNorm.e164,
        email: email.slice(0, 120),
        cityState,
        requirement,
        monthlyBill,
        source,
        utmSource,
        utmMedium,
        utmCampaign,
        utmTerm,
        utmContent,
        gclid,
        fbclid,
        landingPage,
        ipAddress,
        geoCity: geo.city,
        geoRegion: geo.region
      }
    });

    await dispatchSystemAlert(lead);

    return res.status(201).json({
      success: true,
      message: 'Your site survey request has been submitted! Our engineering team will contact you shortly.',
      lead: { id: lead.id, createdAt: lead.createdAt }
    });
  } catch (err) {
    return next(err);
  }
}

async function listAdminLeads(req, res, next) {
  try {
    const leads = await prisma.lead.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
    return res.json({ leads });
  } catch (err) {
    return next(err);
  }
}

async function updateLeadStatus(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid lead ID.' });
    }
    const status = String(req.body?.status || '').toUpperCase();
    if (!['NEW', 'CONTACTED', 'CLOSED'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Use NEW, CONTACTED, or CLOSED.' });
    }
    const lead = await prisma.lead.update({ where: { id }, data: { status } });
    return res.json({ success: true, lead });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Lead not found.' });
    return next(err);
  }
}

async function deleteLead(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid lead ID.' });
    }
    await prisma.lead.delete({ where: { id } });
    return res.json({ success: true });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Lead not found.' });
    return next(err);
  }
}

async function saveNotificationSettings(req, res, next) {
  try {
    const ntfyTopic = String(req.body?.ntfyTopic || '').trim().replace(/^https?:\/\/ntfy\.sh\//i, '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    const alertWebhookUrl = String(req.body?.alertWebhookUrl || '').trim().slice(0, 300);
    if (alertWebhookUrl && !/^https:\/\//i.test(alertWebhookUrl)) {
      return res.status(400).json({ error: 'Webhook URL must start with https://' });
    }

    const existing = await getSiteContentSafe();
    const currentCalc = existing?.calcConfig && typeof existing.calcConfig === 'object' ? existing.calcConfig : {};
    const nextCalc = { ...currentCalc, ntfyTopic, alertWebhookUrl };

    await prisma.websiteContent.update({
      where: { key: 'main' },
      data: { calcConfig: nextCalc }
    });
    if (typeof clearContentCache === 'function') clearContentCache();

    return res.json({ success: true, ntfyTopic, alertWebhookUrl });
  } catch (err) {
    return next(err);
  }
}

async function sendTestNotification(req, res, next) {
  try {
    const content = await getSiteContentSafe();
    const cfg = content?.calcConfig && typeof content.calcConfig === 'object' ? content.calcConfig : {};
    const topic = String(cfg.ntfyTopic || process.env.NTFY_TOPIC || '').trim();
    if (!topic) {
      return res.status(400).json({ error: 'Please save an ntfy Topic first.' });
    }
    const cleanTopic = topic.replace(/^https?:\/\/ntfy\.sh\//i, '').replace(/[^a-zA-Z0-9_-]/g, '');
    const resp = await fetch(`https://ntfy.sh/${cleanTopic}`, {
      method: 'POST',
      headers: { Title: 'JSN Solar Test Alert', Priority: 'high', Tags: 'white_check_mark,sunny' },
      body: 'Test notification from JSN Renewable Energy Admin Panel. Instant lead alerts are active!'
    });
    if (!resp.ok) {
      return res.status(502).json({ error: 'Failed to send test alert via ntfy.sh' });
    }
    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createLead,
  listAdminLeads,
  updateLeadStatus,
  deleteLead,
  saveNotificationSettings,
  sendTestNotification
};
