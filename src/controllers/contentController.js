const prisma = require('../config/prisma');
const { validateContentInput } = require('../validators/contentValidator');

const DEFAULT_CONTENT = {
  key: 'main',
  heroHeading: 'Powering a Brighter, Solar-Driven Future',
  heroSubhead: 'End-to-end solar energy solutions for residential, commercial and industrial projects. From engineering design to DISCOM net-metering, we build clean, reliable and cost-efficient power plants.',
  heroCtaText: 'Get a Quote',
  heroCtaLink: '/contact',
  companyIntro: 'JSN Renewable Energy Private Limited (Ghaziabad, UP) is a DISCOM-approved commercial, industrial, and MW-scale solar EPC contractor serving Haryana, Delhi NCR, Uttar Pradesh, Rajasthan, and Maharashtra.',
  aboutContent: 'We engineer 25-year solar assets backed by PVSyst 3D simulation, ALMM Tier-1 modules, CEIG safety clearances, and full DISCOM net-metering execution.',
  phone: '+91 92890 44454 / +91 88820 44448',
  email: 'info@jsnrenewable.com',
  address: 'Plot No. 86, Kajipura, Near LK International School, Wave City, Ghaziabad, UP-201002',
  calcConfig: { yieldPerKwYear: 1400, sqFtPerKw: 100 }
};

let contentCache = null;
let contentCacheExpiresAt = 0;
const CONTENT_CACHE_TTL_MS = 30 * 1000;

async function getSiteContentSafe() {
  if (!process.env.DATABASE_URL) return DEFAULT_CONTENT;
  const now = Date.now();
  if (contentCache && now < contentCacheExpiresAt) return contentCache;
  try {
    const row = await prisma.websiteContent.findUnique({ where: { key: 'main' } });
    const resolved = row || DEFAULT_CONTENT;
    contentCache = resolved;
    contentCacheExpiresAt = now + CONTENT_CACHE_TTL_MS;
    return resolved;
  } catch (_) {
    return contentCache || DEFAULT_CONTENT;
  }
}

function clearContentCache() {
  contentCache = null;
  contentCacheExpiresAt = 0;
}

async function getContent(req, res) {
  const content = await getSiteContentSafe();
  return res.json({ content });
}

async function updateContent(req, res, next) {
  try {
    const check = validateContentInput(req.body);
    if (!check.valid) return res.status(400).json({ error: check.error });

    const existing = await getSiteContentSafe();
    const prevCalc = existing?.calcConfig && typeof existing.calcConfig === 'object' ? existing.calcConfig : {};
    const mergedData = {
      ...check.data,
      ...(check.data.calcConfig ? { calcConfig: { ...prevCalc, ...check.data.calcConfig } } : {})
    };

    const updated = await prisma.websiteContent.upsert({
      where: { key: 'main' },
      update: mergedData,
      create: { key: 'main', ...DEFAULT_CONTENT, ...mergedData }
    });

    clearContentCache();

    await prisma.adminActivity.create({
      data: {
        adminId: req.session.adminId,
        action: 'UPDATE_CONTENT',
        entity: 'WebsiteContent',
        details: 'Updated homepage/contact/calculator content'
      }
    });

    return res.json({ content: updated });
  } catch (err) {
    return next(err);
  }
}

module.exports = { DEFAULT_CONTENT, getSiteContentSafe, getContent, updateContent, clearContentCache };
