const prisma = require('../config/prisma');
const { validateContentInput } = require('../validators/contentValidator');
const { toPublicUploadPath, deleteLocalUpload } = require('../middleware/upload');
const { SOCIAL_META, sanitizeSocialUrl, buildSocialLinksConfig } = require('../config/seoConfig');

const REMOVED_PHONE_RE = /88820[\s-]*44448/;

function stripRemovedPhone(rawPhone) {
  const parts = String(rawPhone || '')
    .split(/[,/|;\n]+/)
    .map((p) => p.trim())
    .filter((p) => p && !REMOVED_PHONE_RE.test(p));
  return parts.length ? parts.join(', ') : '+91 92890 44454';
}

const DEFAULT_CONTENT = {
  key: 'main',
  heroHeading: 'Powering a Brighter, Solar-Driven Future',
  heroSubhead: 'End-to-end solar energy solutions for residential, commercial and industrial projects. From engineering design to DISCOM net-metering, we build clean, reliable and cost-efficient power plants.',
  heroCtaText: 'Get a Quote',
  heroCtaLink: '/contact',
  companyIntro: 'JSN Renewable Energy Private Limited (Ghaziabad, UP) is a DISCOM-approved commercial, industrial, and MW-scale solar EPC contractor serving Haryana, Delhi NCR, Uttar Pradesh, Rajasthan, and Maharashtra.',
  aboutContent: 'We engineer 25-year solar assets backed by PVSyst 3D simulation, ALMM Tier-1 modules, CEIG safety clearances, and full DISCOM net-metering execution.',
  phone: '+91 92890 44454, +91 73517 88686',
  email: 'info@jsnrenewable.com',
  address: 'Plot No - C, Khasra No. 1371, Noor Nagar, Meerut Road Ghaziabad 201001',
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
    const base = row || DEFAULT_CONTENT;
    const resolved = { ...base, phone: stripRemovedPhone(base.phone) };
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
  const safeCalcConfig =
    content?.calcConfig && typeof content.calcConfig === 'object'
      ? (({ ntfyTopic, alertWebhookUrl, ...rest }) => rest)(content.calcConfig)
      : {};
  return res.json({
    content: {
      ...content,
      calcConfig: safeCalcConfig
    }
  });
}

async function updateContent(req, res, next) {
  try {
    const check = validateContentInput(req.body);
    if (!check.valid) return res.status(400).json({ error: check.error });

    const existing = await getSiteContentSafe();
    const prevCalc = existing?.calcConfig && typeof existing.calcConfig === 'object' ? existing.calcConfig : {};
    const extraCalc = {};
    if (req.body.brochureUrl !== undefined) {
      const rawUrl = String(req.body.brochureUrl || '').trim().slice(0, 400);
      if (rawUrl && (!/^(\/uploads\/|https?:\/\/)/i.test(rawUrl) || /^\/\//.test(rawUrl))) {
        return res.status(400).json({ error: 'Brochure URL must start with https://, http://, or /uploads/.' });
      }
      extraCalc.brochureUrl = rawUrl;
    }
    if (req.body.brochureLabel !== undefined) {
      extraCalc.brochureLabel = String(req.body.brochureLabel || 'Company Brochure').trim().slice(0, 80) || 'Company Brochure';
    }

    const prevSub = prevCalc.subsidy && typeof prevCalc.subsidy === 'object' ? prevCalc.subsidy : {};
    const nextSub = check.data.calcConfig?.subsidy ? { ...prevSub, ...check.data.calcConfig.subsidy } : undefined;
    const mergedCalc = {
      ...prevCalc,
      ...(check.data.calcConfig || {}),
      ...(nextSub ? { subsidy: nextSub } : {}),
      ...extraCalc
    };
    const sanitizedPhone = stripRemovedPhone(check.data.phone);
    const mergedData = {
      ...check.data,
      phone: sanitizedPhone,
      calcConfig: mergedCalc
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

async function updateSeoSxo(req, res, next) {
  try {
    const b = req.body || {};
    const existing = await getSiteContentSafe();
    const prevCalc = existing?.calcConfig && typeof existing.calcConfig === 'object' ? existing.calcConfig : {};
    const prevSeo = prevCalc.seoSxo && typeof prevCalc.seoSxo === 'object' ? prevCalc.seoSxo : {};

    const areaServed = Array.isArray(b.areaServed)
      ? b.areaServed.map((s) => String(s).trim()).filter(Boolean)
      : String(b.areaServed || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const rawCanon = String(b.canonicalBaseUrl || 'https://jsnrenewable.com').trim().replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(rawCanon)) {
      return res.status(400).json({ error: 'Canonical Base URL must start with https:// or http://.' });
    }
    const rawOg = String(b.ogImage || '/assets/hero-daylight-bg.jpg').trim().slice(0, 200);
    if (!/^(\/(?!\/)|https?:\/\/)/i.test(rawOg)) {
      return res.status(400).json({ error: 'OG Image path must start with / or https://.' });
    }

    const seoSxo = {
      ...prevSeo,
      siteName: String(b.siteName || 'JSN Renewable Energy').trim().slice(0, 80),
      metaTitle: String(b.metaTitle || 'JSN Renewable Energy').trim().slice(0, 120),
      metaDescription: String(b.metaDescription || '').trim().slice(0, 320),
      metaKeywords: String(b.metaKeywords || '').trim().slice(0, 400),
      canonicalBaseUrl: rawCanon,
      robotsIndex: b.robotsIndex === true || b.robotsIndex === 'true' || b.robotsIndex === 'on',
      ogImage: rawOg,
      aeoSummary: String(b.aeoSummary || '').trim().slice(0, 500),
      enableFaqSchema: b.enableFaqSchema === true || b.enableFaqSchema === 'true' || b.enableFaqSchema === 'on',
      enableBreadcrumbSchema:
        b.enableBreadcrumbSchema === true || b.enableBreadcrumbSchema === 'true' || b.enableBreadcrumbSchema === 'on',
      hqCity: String(b.hqCity || 'Ghaziabad').trim().slice(0, 80),
      hqState: String(b.hqState || 'Uttar Pradesh').trim().slice(0, 80),
      geoRegionCode: String(b.geoRegionCode || 'IN-UP').trim().slice(0, 16),
      postalCode: String(b.postalCode || '201001').trim().slice(0, 16),
      geoLat: String(b.geoLat || '28.7031627').trim().slice(0, 20),
      geoLon: String(b.geoLon || '77.4403017').trim().slice(0, 20),
      areaServed: areaServed.length ? areaServed : ['Haryana', 'Delhi NCR', 'Uttar Pradesh', 'Rajasthan', 'Maharashtra'],
      sxoIntentBadge: String(b.sxoIntentBadge || 'DISCOM-Approved Solar EPC').trim().slice(0, 80),
      sxoPrimaryCtaLabel: String(b.sxoPrimaryCtaLabel || 'Get Free Site Survey & ROI Quote').trim().slice(0, 80),
      sxoTrustSignal: String(b.sxoTrustSignal || '25-Year Performance-Engineered Solar Assets').trim().slice(0, 120)
    };

    const tracking = {
      gtmId: String(b.gtmId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32),
      ga4Id: String(b.ga4Id || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32),
      googleSearchConsoleMeta: String(b.googleSearchConsoleMeta || '').trim().replace(/["<>]/g, '').slice(0, 160),
      googleAdsId: String(b.googleAdsId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32),
      googleAdsConversionLabel: String(b.googleAdsConversionLabel || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80),
      metaPixelId: String(b.metaPixelId || '').trim().replace(/[^0-9]/g, '').slice(0, 32)
    };

    const updated = await prisma.websiteContent.upsert({
      where: { key: 'main' },
      update: { calcConfig: { ...prevCalc, seoSxo, tracking } },
      create: { key: 'main', ...DEFAULT_CONTENT, calcConfig: { ...prevCalc, seoSxo, tracking } }
    });

    clearContentCache();

    await prisma.adminActivity.create({
      data: {
        adminId: req.session.adminId,
        action: 'UPDATE_SEO_SXO',
        entity: 'WebsiteContent',
        details: 'Updated SEO, AEO, GEO, SXO & Tracking configuration'
      }
    });

    return res.json({
      success: true,
      seoSxo: updated.calcConfig?.seoSxo || seoSxo,
      tracking: updated.calcConfig?.tracking || tracking
    });
  } catch (err) {
    return next(err);
  }
}

async function uploadBrochure(req, res, next) {
  try {
    const existing = await getSiteContentSafe();
    const prevCalc = existing?.calcConfig && typeof existing.calcConfig === 'object' ? existing.calcConfig : {};

    let brochureUrl = prevCalc.brochureUrl || '';
    if (req.file) {
      if (prevCalc.brochureUrl && prevCalc.brochureUrl.startsWith('/uploads/brochures/')) {
        deleteLocalUpload(prevCalc.brochureUrl);
      }
      brochureUrl = toPublicUploadPath(req.file);
    } else if (req.body?.brochureUrl !== undefined) {
      const rawUrl = String(req.body.brochureUrl || '').trim().slice(0, 400);
      if (rawUrl && (!/^(\/uploads\/|https?:\/\/)/i.test(rawUrl) || /^\/\//.test(rawUrl))) {
        return res.status(400).json({ error: 'Brochure URL must start with https://, http://, or /uploads/.' });
      }
      brochureUrl = rawUrl;
    }

    const brochureLabel = String(req.body?.brochureLabel || prevCalc.brochureLabel || 'Company Brochure').trim().slice(0, 80) || 'Company Brochure';

    await prisma.websiteContent.upsert({
      where: { key: 'main' },
      update: { calcConfig: { ...prevCalc, brochureUrl, brochureLabel } },
      create: { key: 'main', ...DEFAULT_CONTENT, calcConfig: { ...prevCalc, brochureUrl, brochureLabel } }
    });

    clearContentCache();

    await prisma.adminActivity.create({
      data: {
        adminId: req.session.adminId,
        action: 'UPDATE_BROCHURE',
        entity: 'WebsiteContent',
        details: brochureUrl ? `Updated brochure: ${brochureUrl}` : 'Cleared brochure URL'
      }
    });

    return res.json({ success: true, brochureUrl, brochureLabel });
  } catch (err) {
    return next(err);
  }
}

async function updateSocialLinks(req, res, next) {
  try {
    const body = req.body || {};
    const existing = await getSiteContentSafe();
    const prevCalc = existing?.calcConfig && typeof existing.calcConfig === 'object' ? existing.calcConfig : {};

    const socialLinks = {};
    for (const meta of SOCIAL_META) {
      const check = sanitizeSocialUrl(body[meta.key]);
      if (!check.valid) {
        return res.status(400).json({ error: `${meta.label} link must be a valid https:// or http:// URL (or leave blank to hide).` });
      }
      socialLinks[meta.key] = check.url;
    }

    const updated = await prisma.websiteContent.upsert({
      where: { key: 'main' },
      update: { calcConfig: { ...prevCalc, socialLinks } },
      create: { key: 'main', ...DEFAULT_CONTENT, calcConfig: { ...prevCalc, socialLinks } }
    });

    clearContentCache();

    await prisma.adminActivity.create({
      data: {
        adminId: req.session.adminId,
        action: 'UPDATE_SOCIAL_LINKS',
        entity: 'WebsiteContent',
        details: `Updated social links (${Object.values(socialLinks).filter(Boolean).length} active)`
      }
    });

    return res.json({
      success: true,
      socialLinks: buildSocialLinksConfig(updated.calcConfig)
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  DEFAULT_CONTENT,
  stripRemovedPhone,
  getSiteContentSafe,
  getContent,
  updateContent,
  updateSeoSxo,
  updateSocialLinks,
  uploadBrochure,
  clearContentCache
};
