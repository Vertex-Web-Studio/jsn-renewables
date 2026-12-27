const prisma = require('../config/prisma');
const env = require('../config/env');
const { getClientIp, maskIp, lookupGeoLocation } = require('../utils/ipPrivacy');
const { validateLeadPayload } = require('../validators/leadValidator');
const { getSiteContentSafe, clearContentCache } = require('./contentController');

function isSafeWebhookUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (
      !host ||
      host === 'localhost' ||
      host === '::1' ||
      host === '::' ||
      host.startsWith('::ffff:') ||
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('fe80:') ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^0x[0-9a-f]+$/i.test(host) ||
      /^\d+$/.test(host) ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^0\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch (_) {
    return false;
  }
}

function sanitizeHeaderValue(str, maxLen = 120) {
  return String(str || '')
    .replace(/[\r\n]/g, ' ')
    .replace(/[^\x20-\x7E]/g, '')
    .trim()
    .slice(0, maxLen) || 'New Solar Quote';
}

async function verifyTurnstileToken(token, remoteIp) {
  if (!env.turnstileSecretKey) return true;
  if (!token) return false;
  try {
    const body = new URLSearchParams({
      secret: env.turnstileSecretKey,
      response: token,
      ...(remoteIp ? { remoteip: remoteIp } : {})
    });
    const resp = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      signal: AbortSignal.timeout(5000)
    });
    if (!resp.ok) return false;
    const result = await resp.json();
    return Boolean(result && result.success);
  } catch (_) {
    return false;
  }
}

async function dispatchSystemAlert(lead) {
  try {
    const content = await getSiteContentSafe();
    const cfg = content?.calcConfig && typeof content.calcConfig === 'object' ? content.calcConfig : {};
    const topic = String(cfg.ntfyTopic || process.env.NTFY_TOPIC || '').trim();
    const webhookUrl = String(cfg.alertWebhookUrl || process.env.ALERT_WEBHOOK_URL || '').trim();

    const title = sanitizeHeaderValue(`New Solar Quote: ${lead.name}`);
    const bodyLines = [
      `Name: ${lead.name}`,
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
            body: bodyLines,
            redirect: 'error',
            signal: AbortSignal.timeout(5000)
          }).catch(() => {})
        );
      }
    }

    if (webhookUrl && isSafeWebhookUrl(webhookUrl)) {
      tasks.push(
        fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ event: 'NEW_SOLAR_LEAD', title, message: bodyLines, lead }),
          redirect: 'error',
          signal: AbortSignal.timeout(5000)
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
    const check = validateLeadPayload(req.body);
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }
    if (check.isBot) {
      return res.status(201).json({
        success: true,
        message: 'Your site survey request has been submitted! Our engineering team will contact you shortly.',
        lead: { id: 0, createdAt: new Date().toISOString() }
      });
    }

    const rawIp = getClientIp(req);
    if (env.turnstileSecretKey) {
      const captchaOk = await verifyTurnstileToken(check.data.turnstileToken, rawIp);
      if (!captchaOk) {
        return res.status(400).json({ error: 'Security verification failed. Please complete the verification and try again.' });
      }
    }

    if (!process.env.DATABASE_URL) {
      return res.status(503).json({ error: 'Service temporarily unavailable. Please try again later.' });
    }

    const ipAddress = maskIp(rawIp);
    const geo = lookupGeoLocation(rawIp, req);
    const {
      name,
      phone,
      email,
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
      landingPage
    } = check.data;

    const lead = await prisma.lead.create({
      data: {
        name,
        phone,
        email,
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
    if (alertWebhookUrl && !isSafeWebhookUrl(alertWebhookUrl)) {
      return res.status(400).json({ error: 'Webhook URL must be a public https:// URL.' });
    }

    const existing = await getSiteContentSafe();
    const currentCalc = existing?.calcConfig && typeof existing.calcConfig === 'object' ? existing.calcConfig : {};
    const nextCalc = { ...currentCalc, ntfyTopic, alertWebhookUrl };

    await prisma.websiteContent.upsert({
      where: { key: 'main' },
      update: { calcConfig: nextCalc },
      create: {
        key: 'main',
        heroHeading: 'Powering a Brighter, Solar-Driven Future',
        heroSubhead: 'End-to-end solar energy solutions for residential, commercial and industrial projects.',
        heroCtaText: 'Get a Quote',
        heroCtaLink: '/contact',
        companyIntro: 'JSN Renewable Energy Private Limited',
        aboutContent: 'Turnkey solar EPC engineering.',
        phone: '+91 92890 44454',
        email: 'info@jsnrenewable.com',
        address: 'Plot No - C, Khasra No. 1371, Noor Nagar, Meerut Road Ghaziabad 201001',
        calcConfig: nextCalc
      }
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
      body: 'Test notification from JSN Renewable Energy Admin Panel. Instant lead alerts are active!',
      redirect: 'error',
      signal: AbortSignal.timeout(5000)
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
  isSafeWebhookUrl,
  createLead,
  listAdminLeads,
  updateLeadStatus,
  deleteLead,
  saveNotificationSettings,
  sendTestNotification
};
