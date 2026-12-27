const projectService = require('../services/projectService');
const { getSiteContentSafe } = require('./contentController');
const { buildClientSolarConfig } = require('../config/solarConfig');
const { calculateSolarEstimate, fetchPvWattsMonthly } = require('../services/solarCalculatorService');
const { buildSeoSxoConfig, buildTrackingConfig, buildBrochureConfig, buildSocialLinksConfig, getBaseUrl, buildStructuredData } = require('../config/seoConfig');
const { normalizeIndianPhone } = require('../utils/phoneUtils');
const { SEO_LANDING_PAGES } = require('../data/seoLandingPages');
const { slugify } = require('../utils/slugify');

const STATE_SLUG_MAP = {
  'haryana': 'Haryana',
  'uttar-pradesh': 'Uttar Pradesh',
  'delhi-ncr': 'Uttar Pradesh',
  'rajasthan': 'Rajasthan',
  'maharashtra': 'Maharashtra'
};

const HOME_FAQS = [
  { q: '1. What is solar energy?', a: 'Solar energy is clean, renewable electricity generated from sunlight using photovoltaic (PV) solar panels. It lowers monthly electricity bills and reduces dependence on conventional grid or diesel power.' },
  { q: '2. How does a solar power system work?', a: 'Solar panels convert sunlight into DC (direct current) electricity. A solar inverter then converts that DC power into usable AC (alternating current) electricity for your home, office, or industrial load.' },
  { q: '3. How much can I save by installing solar panels?', a: 'Your savings depend on installed capacity, daytime self-consumption, local solar irradiance, electricity tariff, and applicable net-metering or net-billing rules. Use our Solar Calculator above for a location-specific estimate.' },
  { q: '4. How many solar panels do I need for my home?', a: 'Panel count depends on your monthly electricity consumption, desired bill offset, panel wattage (e.g., 550 Wp), and shade-free rooftop area. A 3 kW system typically uses ~6 panels of 550 Wp.' },
  { q: '5. Does a solar system work on cloudy days?', a: 'Yes. Solar panels continue generating electricity from diffused sunlight during cloudy weather, though output is lower than on clear sunny days.' },
  { q: '6. Will solar panels work at night?', a: 'Solar panels do not generate electricity at night. On-grid homes draw power from the utility grid at night, while hybrid or off-grid systems use stored battery power.' },
  { q: '7. What is the difference between On-Grid, Off-Grid and Hybrid Solar Systems?', a: 'On-Grid connects to the utility grid for net-metering without batteries; Off-Grid operates independently using battery storage; Hybrid combines grid connectivity with battery backup for outage protection.' },
  { q: '8. How long do solar panels last?', a: 'Quality Tier-1 solar panels are engineered to operate for 25 years or more with gradual output degradation (~0.5%/year). Actual longevity depends on component quality, installation standards, and maintenance.' },
  { q: '9. Do solar panels require regular maintenance?', a: 'Solar systems require minimal maintenance. Periodic module cleaning (to remove dust/soiling) and annual electrical inspection help sustain optimal generation.' },
  { q: '10. Is government subsidy available for solar installation?', a: 'Eligible residential consumers and RWAs may receive Central Financial Assistance (CFA) under PM Surya Ghar: Muft Bijli Yojana, subject to MNRE guidelines, DCR module compliance, National Portal registration, and DISCOM approval.' },
  { q: '11. How much rooftop space is required for solar installation?', a: 'Space depends on system capacity, panel dimensions, tilt/row spacing, and roof obstructions—typically ~95–100 sq.ft per kW. Our engineers verify exact layout during a free site inspection.' },
  { q: '12. Can I install solar panels for commercial or industrial use?', a: 'Yes. JSN Renewable Energy designs and executes turnkey rooftop and ground-mounted solar plants for commercial buildings, factories, hospitals, schools, and industrial facilities under CAPEX or OPEX/RESCO models.' },
  { q: '13. What happens during a power cut?', a: 'Standard on-grid systems automatically shut down during a grid outage for anti-islanding safety. Hybrid or off-grid systems with battery backup continue supplying power to connected backup loads.' },
  { q: '14. How long does solar installation take?', a: 'Timeline depends on plant capacity, roof structure, equipment availability, and DISCOM/CEIG approvals—typically a few days for residential rooftops and a few weeks for larger commercial/industrial plants.' },
  { q: '15. Why should I choose JSN Renewable Energy?', a: 'JSN Renewable Energy delivers end-to-end solar EPC backed by 3D PVSyst engineering, ALMM Tier-1 components, complete DISCOM net-metering & CEIG approvals, and 25-year performance-focused execution.' }
];

async function getPublicStats(req, res, next) {
  try {
    const [stats, content] = await Promise.all([
      projectService.getProjectStats().catch(() => projectService.aggregateProjectStats([])),
      getSiteContentSafe()
    ]);
    const solarConfig = buildClientSolarConfig(content?.calcConfig);
    return res.json({ stats, solarConfig });
  } catch (err) {
    return next(err);
  }
}

async function estimateSolarApi(req, res, next) {
  try {
    const content = await getSiteContentSafe();
    const dbCalc = content?.calcConfig || {};
    const config = buildClientSolarConfig(dbCalc);
    const input = req.body || {};
    const stateName = config.stateSolarResource[input.state] ? input.state : 'Uttar Pradesh';
    const resource = config.stateSolarResource[stateName];

    let pvWattsMonthly = null;
    if (process.env.NREL_API_KEY && Number(input.capacityKw) > 0) {
      const lossesPct = (1 - config.performanceRatio) * 100;
      const pv = await fetchPvWattsMonthly(resource.lat, resource.lon, Number(input.capacityKw), lossesPct);
      if (pv) pvWattsMonthly = pv.acMonthly;
    }

    const estimate = calculateSolarEstimate({ ...input, pvWattsMonthly }, dbCalc);
    return res.json({ estimate });
  } catch (err) {
    return next(err);
  }
}

function extractPrimaryContact(content = {}) {
  const raw = String(content?.phone || '+91 92890 44454');
  const segments = raw.split(/[,/|;\n]+/).map((s) => s.trim()).filter(Boolean);
  // Prefer direct Call/WhatsApp number 9289044454 when listed, otherwise first valid Indian mobile
  const preferred = segments.find((s) => normalizeIndianPhone(s).digits10 === '9289044454');
  const firstValid = segments.map((s) => normalizeIndianPhone(s)).find((n) => n.valid);
  const norm = preferred ? normalizeIndianPhone(preferred) : (firstValid || { valid: false });
  const e164 = norm.valid ? norm.e164 : '+919289044454';
  const waDigits = norm.valid ? norm.waDigits : '919289044454';
  const display = norm.valid ? `+91 ${norm.digits10.slice(0, 5)} ${norm.digits10.slice(5)}` : '+91 92890 44454';
  return { e164, waDigits, display, rawPhone: raw };
}

function mapProjectsBySolution(projects = []) {
  const match = (fn) => projects.filter(fn).slice(0, 2);
  const byCat = (substr) => match((p) => String(p.category || '').toLowerCase().includes(substr));
  const byText = (re) => match((p) => re.test(`${p.title || ''} ${p.category || ''} ${p.description || ''}`.toLowerCase()));

  return {
    rooftop: match((p) => /residential|housing|rooftop/i.test(`${p.category} ${p.title}`)),
    pmSuryaGhar: match((p) => /residential|housing/i.test(`${p.category} ${p.title}`)),
    rwa: byCat('housing'),
    commercial: byCat('commercial'),
    industrial: byCat('industrial'),
    hospital: byText(/hospital|clinic|health/).length ? byText(/hospital|clinic|health/) : byCat('commercial'),
    education: byText(/school|college|institutional|university/).length ? byText(/school|college|institutional|university/) : byCat('commercial'),
    government: byText(/government|psu|municipal|institutional/).length ? byText(/government|psu|municipal|institutional/) : byCat('commercial'),
    kusum: byCat('kusum'),
    engineering: projects.slice(0, 2)
  };
}

function buildPageSeo(req, content, projectStats, opts = {}) {
  const seoSxo = buildSeoSxoConfig(content?.calcConfig);
  const trackingConfig = buildTrackingConfig(content?.calcConfig);
  const brochureConfig = buildBrochureConfig(content?.calcConfig);
  const socialLinks = buildSocialLinksConfig(content?.calcConfig);
  const primaryContact = extractPrimaryContact(content);
  const baseUrl = getBaseUrl(req, seoSxo);
  const currentPath = opts.canonicalPath || ((req && req.originalUrl ? req.originalUrl.split('?')[0] : '/') || '/');
  const canonicalUrl = `${baseUrl}${currentPath}`;
  const ogImageUrl = seoSxo.ogImage && seoSxo.ogImage.startsWith('http')
    ? seoSxo.ogImage
    : `${baseUrl}${seoSxo.ogImage || '/assets/hero-daylight-bg.jpg'}`;
  const structuredData = buildStructuredData({
    req,
    seo: seoSxo,
    content,
    projectStats,
    faqs: opts.faqs || [],
    project: opts.project || null,
    pageTitle: opts.pageTitle || '',
    breadcrumbs: opts.breadcrumbs || null,
    serviceSchema: opts.serviceSchema || null,
    canonicalUrl,
    socialLinks
  });
  return { seoSxo, trackingConfig, brochureConfig, socialLinks, primaryContact, canonicalUrl, ogImageUrl, structuredData };
}

async function renderHome(req, res) {
  const [content, allProjects, projectStats] = await Promise.all([
    getSiteContentSafe(),
    projectService.getPublishedProjects().catch(() => []),
    projectService.getProjectStats().catch(() => projectService.aggregateProjectStats([]))
  ]);
  const featuredProjects = allProjects.slice(0, 6);
  const solutionProjects = mapProjectsBySolution(allProjects);
  const defaultEstimate = calculateSolarEstimate(
    { categoryKey: 'residential', state: 'Uttar Pradesh', capacityKw: 3, monthlyBill: 3250 },
    content.calcConfig
  );
  const seo = buildPageSeo(req, content, projectStats, { faqs: HOME_FAQS, pageTitle: 'Home', canonicalPath: '/' });
  const homeTitle =
    seo.seoSxo.metaTitle && seo.seoSxo.metaTitle !== 'JSN Renewable Energy'
      ? seo.seoSxo.metaTitle
      : 'Commercial & Industrial Solar EPC in Delhi NCR, Haryana | JSN Renewable';
  res.render('pages/index', {
    title: homeTitle,
    activePage: 'home',
    content,
    solarConfig: buildClientSolarConfig(content.calcConfig),
    defaultEstimate,
    projects: featuredProjects,
    solutionProjects,
    projectStats,
    faqs: HOME_FAQS,
    ...seo
  });
}

async function renderAbout(req, res) {
  const [content, projectStats] = await Promise.all([
    getSiteContentSafe(),
    projectService.getProjectStats().catch(() => projectService.aggregateProjectStats([]))
  ]);
  const seo = buildPageSeo(req, content, projectStats, {
    pageTitle: 'About Us',
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'About Us', url: '/about' }
    ]
  });
  res.render('pages/about', {
    title: 'About JSN Renewable Energy | Solar EPC Ghaziabad',
    metaDescription: 'Meet the leadership and engineering team behind JSN Renewable Energy Private Limited — turnkey rooftop & utility solar EPC across North & West India.',
    activePage: 'about',
    content,
    projectStats,
    ...seo
  });
}

async function renderServices(req, res) {
  const [content, allProjects, projectStats] = await Promise.all([
    getSiteContentSafe(),
    projectService.getPublishedProjects().catch(() => []),
    projectService.getProjectStats().catch(() => projectService.aggregateProjectStats([]))
  ]);
  const solutionProjects = mapProjectsBySolution(allProjects);
  const seo = buildPageSeo(req, content, projectStats, {
    pageTitle: 'Solar EPC Services',
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Solar EPC Services', url: '/services' }
    ],
    serviceSchema: {
      name: 'Turnkey Solar EPC & Engineering Services',
      description: 'Commercial, industrial, residential PM Surya Ghar, RWA, and PM-KUSUM ground-mounted solar EPC services with DISCOM net-metering and CEIG approvals.',
      serviceType: 'Solar EPC Contractor'
    }
  });
  res.render('pages/services', {
    title: 'Solar EPC & Engineering Services | JSN Renewable',
    metaDescription: '10 turnkey solar EPC solutions: residential PM Surya Ghar, RWA, commercial rooftop, industrial sheds, PM-KUSUM ground-mounted, DISCOM & O&M.',
    activePage: 'services',
    content,
    solarConfig: buildClientSolarConfig(content.calcConfig),
    solutionProjects,
    projectStats,
    ...seo
  });
}

async function renderProjects(req, res) {
  const rawStateSlug = req.params.state ? String(req.params.state).toLowerCase() : '';
  if (rawStateSlug && !STATE_SLUG_MAP[rawStateSlug]) {
    return renderNotFound(req, res);
  }
  const category = String(req.query.category || '').trim();
  const stateParam = rawStateSlug ? STATE_SLUG_MAP[rawStateSlug] : '';
  const state = stateParam || String(req.query.state || '').trim();
  const [content, projectStats, projects] = await Promise.all([
    getSiteContentSafe(),
    projectService.getProjectStats().catch(() => projectService.aggregateProjectStats([])),
    projectService.getPublishedProjects(category, state).catch(() => [])
  ]);
  const stateSlug = state ? slugify(state) : '';
  const canonicalPath = state && STATE_SLUG_MAP[stateSlug] ? `/projects/state/${stateSlug}` : '/projects';
  const pageTitle = state ? `Solar Projects in ${state}` : 'Commissioned Projects';
  const seo = buildPageSeo(req, content, projectStats, {
    pageTitle,
    canonicalPath,
    breadcrumbs: state
      ? [
          { name: 'Home', url: '/' },
          { name: 'Projects', url: '/projects' },
          { name: state, url: canonicalPath }
        ]
      : [
          { name: 'Home', url: '/' },
          { name: 'Projects', url: '/projects' }
        ]
  });
  res.render('pages/projects', {
    title: state ? `Solar Projects in ${state} | JSN Renewable` : 'Commissioned Solar Projects | JSN Renewable',
    metaDescription: state
      ? `Executed rooftop, industrial, and PM-KUSUM solar installations by JSN Renewable Energy in ${state}.`
      : 'Explore commissioned commercial, industrial, residential, and PM-KUSUM solar power plants delivered by JSN Renewable Energy.',
    activePage: 'projects',
    content,
    projects,
    projectStats,
    selectedCategory: category,
    selectedState: state,
    ...seo
  });
}

async function renderProjectDetail(req, res) {
  const [content, projectStats] = await Promise.all([
    getSiteContentSafe(),
    projectService.getProjectStats().catch(() => projectService.aggregateProjectStats([]))
  ]);
  let project = null;
  try {
    project = await projectService.getPublishedProjectBySlug(req.params.slug);
  } catch (_) {}
  if (!project) {
    const seo = buildPageSeo(req, content, projectStats, { pageTitle: 'Project Not Found' });
    return res.status(404).render('pages/project-detail', {
      title: 'Project Not Found | JSN Renewable Energy',
      activePage: 'projects',
      content,
      projectStats,
      project: null,
      ...seo
    });
  }
  const seo = buildPageSeo(req, content, projectStats, { project, pageTitle: project.title });
  return res.render('pages/project-detail', {
    title: `${project.title} | JSN Renewable Energy`,
    metaDescription: project.description,
    activePage: 'projects',
    content,
    projectStats,
    project,
    ...seo
  });
}

async function renderContact(req, res) {
  const [content, projectStats] = await Promise.all([
    getSiteContentSafe(),
    projectService.getProjectStats().catch(() => projectService.aggregateProjectStats([]))
  ]);
  const seo = buildPageSeo(req, content, projectStats, { pageTitle: 'Contact Us' });
  res.render('pages/contact', {
    title: 'Contact Us | JSN Renewable Energy',
    metaDescription: 'Request a free rooftop or industrial solar site survey, PM Surya Ghar subsidy consultation, or CAPEX/OPEX quote from JSN Renewable Energy in Ghaziabad & Delhi NCR.',
    activePage: 'contact',
    content,
    solarConfig: buildClientSolarConfig(content.calcConfig),
    projectStats,
    ...seo
  });
}

async function renderRobotsTxt(req, res) {
  const content = await getSiteContentSafe();
  const seo = buildSeoSxoConfig(content?.calcConfig);
  const baseUrl = getBaseUrl(req, seo);
  res.type('text/plain');
  if (!seo.robotsIndex) {
    return res.send(`User-agent: *\nDisallow: /\n`);
  }
  return res.send(`User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/admin/\nSitemap: ${baseUrl}/sitemap.xml\n`);
}

async function renderSitemapXml(req, res) {
  const [content, projects] = await Promise.all([
    getSiteContentSafe(),
    projectService.getPublishedProjects().catch(() => [])
  ]);
  const seo = buildSeoSxoConfig(content?.calcConfig);
  const baseUrl = getBaseUrl(req, seo);
  const todayIso = new Date().toISOString().slice(0, 10);
  const staticPaths = [
    '/',
    '/about',
    '/services',
    '/projects',
    '/contact',
    '/brochure',
    '/privacy-policy',
    '/terms',
    '/projects/state/haryana',
    '/projects/state/uttar-pradesh',
    '/projects/state/rajasthan',
    '/projects/state/maharashtra',
    ...Object.keys(SEO_LANDING_PAGES).map((s) => `/${s}`)
  ];
  const urls = [
    ...staticPaths.map((p) => ({
      loc: `${baseUrl}${p}`,
      lastmod: todayIso,
      priority: p === '/' ? '1.0' : Object.prototype.hasOwnProperty.call(SEO_LANDING_PAGES, p.slice(1)) ? '0.85' : '0.8'
    })),
    ...projects.map((p) => ({
      loc: `${baseUrl}/projects/${p.slug}`,
      lastmod: p.updatedAt ? new Date(p.updatedAt).toISOString().slice(0, 10) : todayIso,
      priority: '0.7'
    }))
  ];
  const escXml = (s) =>
    String(s || '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[ch]));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(
      (u) =>
        `  <url><loc>${escXml(u.loc)}</loc>${u.lastmod ? `<lastmod>${escXml(u.lastmod)}</lastmod>` : ''}<priority>${u.priority}</priority></url>`
    )
    .join('\n')}\n</urlset>`;
  res.type('application/xml');
  return res.send(xml);
}

function renderLandingPage(slug) {
  return async function handleLandingPage(req, res) {
    const page = SEO_LANDING_PAGES[slug];
    if (!page) return renderNotFound(req, res);

    const [content, allProjects, projectStats] = await Promise.all([
      getSiteContentSafe(),
      projectService.getPublishedProjects().catch(() => []),
      projectService.getProjectStats().catch(() => projectService.aggregateProjectStats([]))
    ]);

    let matchedProjects = allProjects;
    if (page.projectFilter?.state) {
      matchedProjects = allProjects.filter((p) => String(p.state || '').toLowerCase() === page.projectFilter.state.toLowerCase());
    } else if (page.projectFilter?.category) {
      matchedProjects = allProjects.filter((p) => String(p.category || '').toLowerCase().includes(page.projectFilter.category.toLowerCase()));
    } else if (page.projectFilter?.keyword) {
      const re = new RegExp(page.projectFilter.keyword, 'i');
      matchedProjects = allProjects.filter((p) => re.test(`${p.category || ''} ${p.title || ''}`));
    }
    matchedProjects = matchedProjects.slice(0, 3);

    const seo = buildPageSeo(req, content, projectStats, {
      pageTitle: page.h1,
      canonicalPath: `/${page.slug}`,
      faqs: page.faqs || [],
      breadcrumbs: [
        { name: 'Home', url: '/' },
        { name: 'Solutions', url: '/services' },
        { name: page.h1, url: `/${page.slug}` }
      ],
      serviceSchema: {
        name: page.h1,
        description: page.metaDescription,
        serviceType: page.serviceType
      }
    });

    return res.render('pages/landing', {
      title: page.title,
      metaDescription: page.metaDescription,
      activePage: page.activeNav || 'services',
      page,
      matchedProjects,
      content,
      projectStats,
      ...seo
    });
  };
}

async function renderNotFound(req, res) {
  const [content, projectStats] = await Promise.all([
    getSiteContentSafe(),
    projectService.getProjectStats().catch(() => projectService.aggregateProjectStats([]))
  ]);
  const seo = buildPageSeo(req, content, projectStats, { pageTitle: 'Page Not Found' });
  seo.seoSxo = { ...seo.seoSxo, robotsIndex: false };
  return res.status(404).render('pages/404', {
    title: 'Page Not Found | JSN Renewable Energy',
    metaDescription: 'The requested page could not be found on JSN Renewable Energy.',
    activePage: '',
    content,
    projectStats,
    ...seo
  });
}

async function renderThankYou(req, res) {
  const [content, projectStats] = await Promise.all([
    getSiteContentSafe(),
    projectService.getProjectStats().catch(() => projectService.aggregateProjectStats([]))
  ]);
  const seo = buildPageSeo(req, content, projectStats, { pageTitle: 'Thank You' });
  seo.seoSxo = { ...seo.seoSxo, robotsIndex: false };
  const rawLeadId = String(req.query.leadId || '').trim();
  const safeLeadId = /^\d{1,12}$/.test(rawLeadId) ? rawLeadId : '';
  return res.render('pages/thank-you', {
    title: 'Thank You | JSN Renewable Energy',
    activePage: 'contact',
    content,
    projectStats,
    leadSource: String(req.query.source || 'website').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'website',
    leadId: safeLeadId,
    leadCategory: String(req.query.category || '').slice(0, 120),
    ...seo
  });
}

async function renderBrochure(req, res) {
  const [content, projectStats] = await Promise.all([
    getSiteContentSafe(),
    projectService.getProjectStats().catch(() => projectService.aggregateProjectStats([]))
  ]);
  const brochureConfig = buildBrochureConfig(content?.calcConfig);
  if (
    brochureConfig.isConfigured &&
    brochureConfig.url &&
    (/^(\/uploads\/|https?:\/\/)/i.test(brochureConfig.url) && !/^\/\//.test(brochureConfig.url))
  ) {
    return res.redirect(brochureConfig.url);
  }
  const seo = buildPageSeo(req, content, projectStats, { pageTitle: 'Company Brochure' });
  return res.render('pages/brochure', {
    title: 'Solar EPC Brochure | JSN Renewable Energy',
    activePage: 'services',
    content,
    projectStats,
    ...seo
  });
}

async function renderPrivacyPolicy(req, res) {
  const [content, projectStats] = await Promise.all([
    getSiteContentSafe(),
    projectService.getProjectStats().catch(() => projectService.aggregateProjectStats([]))
  ]);
  const seo = buildPageSeo(req, content, projectStats, { pageTitle: 'Privacy Policy' });
  return res.render('pages/privacy-policy', {
    title: 'Privacy Policy | JSN Renewable Energy',
    metaDescription: 'Privacy Policy and DPDP Act 2023 disclosures for JSN Renewable Energy Private Limited — data collection, 90-day retention, consent, and grievance officer.',
    activePage: 'privacy',
    content,
    projectStats,
    ...seo
  });
}

async function renderTerms(req, res) {
  const [content, projectStats] = await Promise.all([
    getSiteContentSafe(),
    projectService.getProjectStats().catch(() => projectService.aggregateProjectStats([]))
  ]);
  const seo = buildPageSeo(req, content, projectStats, { pageTitle: 'Terms of Use' });
  return res.render('pages/terms', {
    title: 'Terms of Use | JSN Renewable Energy',
    metaDescription: 'Terms of Use, solar calculator disclosures, and PM Surya Ghar / DISCOM terms for JSN Renewable Energy Private Limited.',
    activePage: 'terms',
    content,
    projectStats,
    ...seo
  });
}

module.exports = {
  HOME_FAQS,
  getPublicStats,
  estimateSolarApi,
  renderHome,
  renderAbout,
  renderServices,
  renderProjects,
  renderProjectDetail,
  renderContact,
  renderThankYou,
  renderBrochure,
  renderPrivacyPolicy,
  renderTerms,
  renderLandingPage,
  renderNotFound,
  renderRobotsTxt,
  renderSitemapXml
};
