const DEFAULT_SEO_SXO = {
  siteName: 'JSN Renewable Energy',
  metaTitle: 'Commercial & Industrial Solar EPC in Delhi NCR, Haryana | JSN Renewable',
  metaDescription:
    'DISCOM-approved rooftop, commercial, industrial, RWA & PM-KUSUM solar EPC in Delhi NCR, Ghaziabad, Haryana, UP, Rajasthan & Maharashtra.',
  canonicalBaseUrl: 'https://jsnrenewable.com',
  robotsIndex: true,
  ogImage: '/assets/hero-daylight-bg.jpg',
  // AEO (Answer Engine Optimization)
  aeoSummary:
    'JSN Renewable Energy Private Limited is a Ghaziabad-based solar EPC company delivering turnkey rooftop, industrial shed, RWA housing society, and MW-scale PM-KUSUM solar power plants across North and West India.',
  enableFaqSchema: true,
  enableBreadcrumbSchema: true,
  // GEO (Geographic & Local Entity Optimization)
  hqCity: 'Ghaziabad',
  hqState: 'Uttar Pradesh',
  geoRegionCode: 'IN-UP',
  postalCode: '201001',
  geoLat: '28.7031627',
  geoLon: '77.4403017',
  areaServed: ['Haryana', 'Delhi NCR', 'Uttar Pradesh', 'Rajasthan', 'Maharashtra'],
  // SXO (Search Experience Optimization)
  sxoIntentBadge: 'DISCOM-Approved Solar EPC',
  sxoPrimaryCtaLabel: 'Get Free Site Survey & ROI Quote',
  sxoTrustSignal: '25-Year Performance-Engineered Solar Assets'
};

function buildSeoSxoConfig(dbCalcConfig = {}) {
  const raw = dbCalcConfig && typeof dbCalcConfig === 'object' && dbCalcConfig.seoSxo ? dbCalcConfig.seoSxo : {};
  const areaServed = Array.isArray(raw.areaServed)
    ? raw.areaServed.map((s) => String(s).trim()).filter(Boolean)
    : typeof raw.areaServed === 'string'
      ? raw.areaServed.split(',').map((s) => s.trim()).filter(Boolean)
      : DEFAULT_SEO_SXO.areaServed;

  return {
    ...DEFAULT_SEO_SXO,
    ...raw,
    robotsIndex: raw.robotsIndex !== undefined ? Boolean(raw.robotsIndex) : DEFAULT_SEO_SXO.robotsIndex,
    enableFaqSchema: raw.enableFaqSchema !== undefined ? Boolean(raw.enableFaqSchema) : DEFAULT_SEO_SXO.enableFaqSchema,
    enableBreadcrumbSchema:
      raw.enableBreadcrumbSchema !== undefined ? Boolean(raw.enableBreadcrumbSchema) : DEFAULT_SEO_SXO.enableBreadcrumbSchema,
    areaServed: areaServed.length ? areaServed : DEFAULT_SEO_SXO.areaServed
  };
}

function getBaseUrl(req, seo) {
  const configured = String(seo?.canonicalBaseUrl || '').trim().replace(/\/+$/, '');
  if (configured && /^https?:\/\//i.test(configured) && req?.hostname && !req.hostname.includes('localhost') && !req.hostname.includes('127.0.0.1')) {
    return configured;
  }
  if (req && req.protocol && req.get) {
    return `${req.protocol}://${req.get('host')}`;
  }
  return configured || 'https://jsnrenewable.com';
}

const DEFAULT_SOCIAL_LINKS = {
  linkedin: 'https://www.linkedin.com/company/jsn-renewable-energy-private-limited/',
  facebook: 'https://www.facebook.com/share/1MGiVXJn8t/',
  instagram: 'https://www.instagram.com/jsnrenewable?utm_source=qr&cnvx=MWNmNjNoc25ncWozcA==',
  youtube: '',
  twitter: ''
};

const SOCIAL_META = [
  { key: 'linkedin', label: 'LinkedIn', icon: 'fa-brands fa-linkedin-in', hoverClass: 'hover:bg-[#0A66C2]' },
  { key: 'facebook', label: 'Facebook', icon: 'fa-brands fa-facebook-f', hoverClass: 'hover:bg-[#1877F2]' },
  { key: 'instagram', label: 'Instagram', icon: 'fa-brands fa-instagram', hoverClass: 'hover:bg-[#E4405F]' },
  { key: 'youtube', label: 'YouTube', icon: 'fa-brands fa-youtube', hoverClass: 'hover:bg-[#FF0000]' },
  { key: 'twitter', label: 'X (Twitter)', icon: 'fa-brands fa-x-twitter', hoverClass: 'hover:bg-[#0F172A]' }
];

function sanitizeSocialUrl(raw) {
  const s = String(raw || '').trim().slice(0, 300);
  if (!s) return { valid: true, url: '' };
  if (/^\/\//.test(s)) return { valid: false, url: '' };
  if (!/^https?:\/\//i.test(s)) return { valid: false, url: '' };
  try {
    const parsed = new URL(s);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return { valid: false, url: '' };
    return { valid: true, url: parsed.toString() };
  } catch (_) {
    return { valid: false, url: '' };
  }
}

function buildSocialLinksConfig(dbCalcConfig = {}) {
  const hasSaved = Boolean(dbCalcConfig && typeof dbCalcConfig === 'object' && dbCalcConfig.socialLinks && typeof dbCalcConfig.socialLinks === 'object');
  const raw = hasSaved ? dbCalcConfig.socialLinks : DEFAULT_SOCIAL_LINKS;
  const resolved = {};
  for (const item of SOCIAL_META) {
    const candidate = hasSaved ? raw[item.key] : (raw[item.key] ?? DEFAULT_SOCIAL_LINKS[item.key]);
    const check = sanitizeSocialUrl(candidate);
    resolved[item.key] = check.valid ? check.url : '';
  }
  const list = SOCIAL_META.filter((m) => Boolean(resolved[m.key])).map((m) => ({
    ...m,
    url: resolved[m.key]
  }));
  return { ...resolved, list };
}

function buildStructuredData({ req, seo, content, projectStats, faqs = [], project = null, pageTitle = '', breadcrumbs = null, serviceSchema = null, canonicalUrl = '', socialLinks = null }) {
  const baseUrl = getBaseUrl(req, seo);
  const currentPath = (req && req.originalUrl ? req.originalUrl.split('?')[0] : '/') || '/';
  const currentUrl = canonicalUrl || `${baseUrl}${currentPath}`;
  const ogImageUrl = seo.ogImage && seo.ogImage.startsWith('http') ? seo.ogImage : `${baseUrl}${seo.ogImage || '/assets/hero-daylight-bg.jpg'}`;
  const resolvedSocial = socialLinks || buildSocialLinksConfig(content?.calcConfig);
  const sameAs = resolvedSocial.list.map((s) => s.url);

  const graph = [
    {
      '@type': ['Organization', 'LocalBusiness'],
      '@id': `${baseUrl}/#organization`,
      name: 'JSN Renewable Energy Private Limited',
      alternateName: seo.siteName || 'JSN Renewable Energy',
      url: baseUrl,
      logo: `${baseUrl}/assets/jsn-logo.png`,
      image: ogImageUrl,
      description: seo.aeoSummary,
      telephone: content?.phone || '+91-9289044454',
      email: content?.email || 'info@jsnrenewable.com',
      address: {
        '@type': 'PostalAddress',
        streetAddress: content?.address || 'Plot No - C, Khasra No. 1371, Noor Nagar, Meerut Road Ghaziabad 201001',
        addressLocality: seo.hqCity,
        addressRegion: seo.hqState,
        postalCode: seo.postalCode,
        addressCountry: 'IN'
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: Number(seo.geoLat) || 28.7031627,
        longitude: Number(seo.geoLon) || 77.4403017
      },
      areaServed: (seo.areaServed || []).map((name) => ({ '@type': 'AdministrativeArea', name })),
      founder: [
        { '@type': 'Person', name: 'Vipin Kashyap', jobTitle: 'Managing Director — Strategy & Finance' },
        { '@type': 'Person', name: 'Nishar Alam', jobTitle: 'Managing Director — Engineering & Execution' }
      ],
      ...(sameAs.length ? { sameAs } : {})
    },
    {
      '@type': 'WebSite',
      '@id': `${baseUrl}/#website`,
      url: baseUrl,
      name: seo.siteName || 'JSN Renewable Energy',
      publisher: { '@id': `${baseUrl}/#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: `${baseUrl}/projects?state={search_term_string}`,
        'query-input': 'required name=search_term_string'
      }
    }
  ];

  if (seo.enableBreadcrumbSchema) {
    const items = Array.isArray(breadcrumbs) && breadcrumbs.length
      ? breadcrumbs.map((b, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: b.name,
          item: b.url.startsWith('http') ? b.url : `${baseUrl}${b.url}`
        }))
      : [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
          ...(currentPath !== '/'
            ? [{ '@type': 'ListItem', position: 2, name: pageTitle || currentPath.replace(/^\//, ''), item: currentUrl }]
            : [])
        ];
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: items
    });
  }

  if (serviceSchema && typeof serviceSchema === 'object') {
    graph.push({
      '@type': 'Service',
      name: serviceSchema.name,
      description: serviceSchema.description,
      serviceType: serviceSchema.serviceType || 'Solar EPC Installation',
      provider: { '@id': `${baseUrl}/#organization` },
      areaServed: serviceSchema.areaServed || (seo.areaServed || []).map((name) => ({ '@type': 'AdministrativeArea', name }))
    });
  }

  if (seo.enableFaqSchema && Array.isArray(faqs) && faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.a
        }
      }))
    });
  }

  if (project) {
    graph.push({
      '@type': 'Service',
      name: project.title,
      description: project.description,
      provider: { '@id': `${baseUrl}/#organization` },
      areaServed: `${project.location}, ${project.state}`
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph
  };
}

function buildTrackingConfig(dbCalcConfig = {}) {
  const raw = dbCalcConfig && typeof dbCalcConfig === 'object' && dbCalcConfig.tracking ? dbCalcConfig.tracking : {};
  const cleanId = (val, max = 64) => String(val || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, max);
  return {
    gtmId: cleanId(raw.gtmId || process.env.GTM_ID, 32),
    ga4Id: cleanId(raw.ga4Id || process.env.GA4_MEASUREMENT_ID, 32),
    googleSearchConsoleMeta: String(raw.googleSearchConsoleMeta || process.env.GOOGLE_SEARCH_CONSOLE_META || '')
      .trim()
      .replace(/["<>]/g, '')
      .slice(0, 160),
    googleAdsId: cleanId(raw.googleAdsId || process.env.GOOGLE_ADS_ID, 32),
    googleAdsConversionLabel: String(raw.googleAdsConversionLabel || process.env.GOOGLE_ADS_CONVERSION_LABEL || '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 80),
    metaPixelId: String(raw.metaPixelId || process.env.META_PIXEL_ID || '')
      .trim()
      .replace(/[^0-9]/g, '')
      .slice(0, 32)
  };
}

function buildBrochureConfig(dbCalcConfig = {}) {
  const cfg = dbCalcConfig && typeof dbCalcConfig === 'object' ? dbCalcConfig : {};
  const url = String(cfg.brochureUrl || process.env.BROCHURE_URL || '').trim().slice(0, 400);
  const label = String(cfg.brochureLabel || 'Company Brochure').trim().slice(0, 80) || 'Company Brochure';
  return {
    url,
    label,
    isConfigured: Boolean(url)
  };
}

module.exports = {
  DEFAULT_SEO_SXO,
  DEFAULT_SOCIAL_LINKS,
  SOCIAL_META,
  sanitizeSocialUrl,
  buildSocialLinksConfig,
  buildSeoSxoConfig,
  buildTrackingConfig,
  buildBrochureConfig,
  getBaseUrl,
  buildStructuredData
};
