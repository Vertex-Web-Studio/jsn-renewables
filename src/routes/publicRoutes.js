const express = require('express');
const publicController = require('../controllers/publicController');
const { SEO_LANDING_PAGES } = require('../data/seoLandingPages');

const router = express.Router();

router.use((req, res, next) => {
  res.set('Cache-Control', 'public, s-maxage=15, stale-while-revalidate=60');
  next();
});

// 301 redirects for legacy .html extensions to avoid duplicate indexing
const LEGACY_REDIRECTS = {
  '/index.html': '/',
  '/about.html': '/about',
  '/services.html': '/services',
  '/projects.html': '/projects',
  '/contact.html': '/contact',
  '/thank-you.html': '/thank-you'
};
Object.entries(LEGACY_REDIRECTS).forEach(([from, to]) => {
  router.get(from, (req, res) => res.redirect(301, to));
});

router.get('/robots.txt', publicController.renderRobotsTxt);
router.get('/sitemap.xml', publicController.renderSitemapXml);
router.get('/', publicController.renderHome);
router.get('/about', publicController.renderAbout);
router.get('/services', publicController.renderServices);
router.get('/projects', publicController.renderProjects);
router.get('/projects/state/:state', publicController.renderProjects);
router.get('/projects/:slug', publicController.renderProjectDetail);
router.get('/contact', publicController.renderContact);
router.get('/thank-you', publicController.renderThankYou);
router.get('/brochure', publicController.renderBrochure);
router.get('/privacy-policy', publicController.renderPrivacyPolicy);
router.get('/terms', publicController.renderTerms);

// Dedicated SEO landing pages
Object.keys(SEO_LANDING_PAGES).forEach((slug) => {
  router.get(`/${slug}`, publicController.renderLandingPage(slug));
});

module.exports = router;
