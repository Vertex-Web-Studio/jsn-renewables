/**
 * Indian +91 phone normalization & validation utilities.
 * Strips duplicate +91 / 91 / leading 0 prefixes and returns E.164 (+91XXXXXXXXXX) and WhatsApp digits (91XXXXXXXXXX).
 */

function extractIndian10Digits(raw = '') {
  let digits = String(raw).replace(/\D/g, '');
  // Strip repeated leading 91 or 0 prefixes if number is longer than 10 digits
  while (digits.length > 10 && (digits.startsWith('91') || digits.startsWith('0'))) {
    if (digits.startsWith('91')) digits = digits.slice(2);
    else if (digits.startsWith('0')) digits = digits.slice(1);
  }
  return digits;
}

function normalizeIndianPhone(raw = '') {
  const ten = extractIndian10Digits(raw);
  if (!/^[6-9]\d{9}$/.test(ten)) {
    return { valid: false, digits10: ten, e164: null, waDigits: null };
  }
  return {
    valid: true,
    digits10: ten,
    e164: `+91${ten}`,
    waDigits: `91${ten}`
  };
}

function buildWhatsAppUrl(phoneRaw, message = '') {
  const norm = normalizeIndianPhone(phoneRaw);
  const waNumber = norm.valid ? norm.waDigits : String(phoneRaw || '').replace(/\D/g, '');
  const encoded = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${waNumber}${encoded}`;
}

module.exports = {
  extractIndian10Digits,
  normalizeIndianPhone,
  buildWhatsAppUrl
};
