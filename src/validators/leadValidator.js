const { normalizeIndianPhone } = require('../utils/phoneUtils');

function sanitizeText(val, maxLen = 160) {
  return String(val || '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function validateLeadPayload(body = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, error: 'Invalid request payload.' };
  }

  // Honeypot check: bots often fill hidden `website` or `company_url` fields
  const honeypot = String(body.website || body.company_url || '').trim();
  if (honeypot.length > 0) {
    return { valid: true, isBot: true };
  }

  const name = sanitizeText(body.name, 100);
  const rawPhone = sanitizeText(body.phone, 24);
  const email = sanitizeText(body.email, 120).toLowerCase();
  const cityState = sanitizeText(body.cityState, 120) || null;
  const requirement = sanitizeText(body.requirement || 'Solar Consultation', 160) || 'Solar Consultation';
  const monthlyBill = sanitizeText(body.monthlyBill, 40) || null;
  const source = sanitizeText(body.source || 'contact', 40) || 'contact';

  if (name.length < 2 || name.length > 100) {
    return { valid: false, error: 'Please enter your full name (2–100 characters).' };
  }

  const phoneNorm = normalizeIndianPhone(rawPhone);
  if (!phoneNorm.valid) {
    return { valid: false, error: 'Please enter a valid 10-digit Indian mobile number (starting with 6–9).' };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }

  const cleanUtm = (v, max = 120) => {
    const s = sanitizeText(v, max);
    return s || null;
  };

  return {
    valid: true,
    isBot: false,
    data: {
      name,
      phone: phoneNorm.e164,
      email,
      cityState,
      requirement,
      monthlyBill,
      source,
      utmSource: cleanUtm(body.utmSource),
      utmMedium: cleanUtm(body.utmMedium),
      utmCampaign: cleanUtm(body.utmCampaign),
      utmTerm: cleanUtm(body.utmTerm),
      utmContent: cleanUtm(body.utmContent),
      gclid: cleanUtm(body.gclid, 160),
      fbclid: cleanUtm(body.fbclid, 160),
      landingPage: cleanUtm(body.landingPage, 255),
      turnstileToken: String(body['cf-turnstile-response'] || body.turnstileToken || '').trim().slice(0, 2048)
    }
  };
}

module.exports = { sanitizeText, validateLeadPayload };
