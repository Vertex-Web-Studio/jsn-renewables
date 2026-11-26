function validateContentInput(body = {}) {
  const heroHeading = String(body.heroHeading || '').trim();
  const heroSubhead = String(body.heroSubhead || '').trim();
  const heroCtaText = String(body.heroCtaText || '').trim();
  const heroCtaLink = String(body.heroCtaLink || '').trim();
  const companyIntro = String(body.companyIntro || '').trim();
  const aboutContent = String(body.aboutContent || '').trim();
  const phone = String(body.phone || '').trim();
  const email = String(body.email || '').trim();
  const address = String(body.address || '').trim();

  if (!heroHeading || !phone || !email || !address) {
    return { valid: false, error: 'Hero heading, phone, email, and address are required.' };
  }

  let calcConfig = undefined;
  if (body.yieldPerKwYear || body.sqFtPerKw) {
    const yieldVal = Math.max(800, Math.min(2200, parseFloat(body.yieldPerKwYear || 1400)));
    const sqFtVal = Math.max(60, Math.min(200, parseFloat(body.sqFtPerKw || 100)));
    calcConfig = {
      yieldPerKwYear: yieldVal,
      sqFtPerKw: sqFtVal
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

module.exports = { validateContentInput };
