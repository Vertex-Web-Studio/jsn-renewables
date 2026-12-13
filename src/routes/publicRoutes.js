const express = require('express');
const publicController = require('../controllers/publicController');

const router = express.Router();

router.use((req, res, next) => {
  res.set('Cache-Control', 'public, s-maxage=15, stale-while-revalidate=60');
  next();
});

router.get('/robots.txt', publicController.renderRobotsTxt);
router.get('/sitemap.xml', publicController.renderSitemapXml);
router.get(['/', '/index.html'], publicController.renderHome);
router.get(['/about', '/about.html'], publicController.renderAbout);
router.get(['/services', '/services.html'], publicController.renderServices);
router.get(['/projects', '/projects.html'], publicController.renderProjects);
router.get('/projects/:slug', publicController.renderProjectDetail);
router.get(['/contact', '/contact.html'], publicController.renderContact);
router.get(['/thank-you', '/thank-you.html'], publicController.renderThankYou);
router.get('/brochure', publicController.renderBrochure);
router.get('/privacy-policy', publicController.renderPrivacyPolicy);
router.get('/terms', publicController.renderTerms);

module.exports = router;
