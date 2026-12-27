function safeNum(raw, fallback, min, max) {
  const n = parseFloat(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, max !== undefined ? Math.min(max, n) : n);
}

function isSafeLink(raw) {
  const s = String(raw || '').trim();
  if (!s) return true;
  if (/^#/.test(s)) return true;
  if (/^\/(?!\/)/.test(s)) return true;
  return /^https?:\/\//i.test(s);
}

function validateContentInput(body = {}) {
  const heroHeading = String(body.heroHeading || '').trim().slice(0, 140);
  const heroSubhead = String(body.heroSubhead || '').trim().slice(0, 500);
  const heroCtaText = String(body.heroCtaText || '').trim().slice(0, 60);
  const heroCtaLink = String(body.heroCtaLink || '').trim().slice(0, 240);
  const companyIntro = String(body.companyIntro || '').trim().slice(0, 600);
  const aboutContent = String(body.aboutContent || '').trim().slice(0, 1500);
  const phone = String(body.phone || '').trim().slice(0, 80);
  const email = String(body.email || '').trim().slice(0, 120);
  const address = String(body.address || '').trim().slice(0, 300);

  if (!heroHeading || !phone || !email || !address) {
    return { valid: false, error: 'Hero heading, phone, email, and address are required.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { valid: false, error: 'Please provide a valid contact email address.' };
  }
  if (!isSafeLink(heroCtaLink)) {
    return { valid: false, error: 'Hero CTA link must be a relative path (/...) or an http(s):// URL.' };
  }

  let calcConfig = undefined;
  if (body.yieldPerKwYear || body.sqFtPerKw || body.generalTier1 || body.specialTier1) {
    const yieldVal = safeNum(body.yieldPerKwYear, 1400, 800, 2200);
    const sqFtVal = safeNum(body.sqFtPerKw, 100, 60, 200);
    calcConfig = {
      yieldPerKwYear: yieldVal,
      sqFtPerKw: sqFtVal,
      subsidy: {
        general: {
          tier1Rate: safeNum(body.generalTier1, 30000, 0),
          tier2Rate: safeNum(body.generalTier2, 18000, 0),
          maxCfa: safeNum(body.generalMax, 78000, 0),
          rwaRatePerKw: safeNum(body.rwaGeneralRate, 18000, 0)
        },
        special: {
          tier1Rate: safeNum(body.specialTier1, 33000, 0),
          tier2Rate: safeNum(body.specialTier2, 19800, 0),
          maxCfa: safeNum(body.specialMax, 85800, 0),
          rwaRatePerKw: safeNum(body.rwaSpecialRate, 19800, 0)
        },
        rwaMaxCapacityKw: safeNum(body.rwaMaxCapacityKw, 500, 10),
        rwaKwPerHouse: safeNum(body.rwaKwPerHouse, 3, 1)
      }
    };
  }

  return {
    valid: true,
    data: {
      heroHeading,
      heroSubhead,
      heroCtaText: heroCtaText || 'Get a Quote',
      heroCtaLink: heroCtaLink || '/contact',
      companyIntro,
      aboutContent,
      phone,
      email,
      address,
      ...(calcConfig ? { calcConfig } : {})
    }
  };
}

module.exports = { validateContentInput, isSafeLink };
