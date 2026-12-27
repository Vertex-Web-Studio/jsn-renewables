const express = require('express');
const prisma = require('../config/prisma');
const { getFeatureFlags } = require('../config/featureFlags');
const authController = require('../controllers/authController');
const projectController = require('../controllers/projectController');
const contentController = require('../controllers/contentController');
const analyticsController = require('../controllers/analyticsController');
const leadController = require('../controllers/leadController');
const publicController = require('../controllers/publicController');
const faqController = require('../controllers/faqController');
const { requireAdminApi } = require('../middleware/auth');
const { verifyCsrf } = require('../middleware/csrf');
const { loginLimiter, leadLimiter, questionLimiter, adminActionLimiter } = require('../middleware/rateLimit');
const { verifySameOrigin } = require('../middleware/originCheck');
const { upload, brochureUpload, verifyUploadedFiles } = require('../middleware/upload');

const router = express.Router();

// Health & Readiness check endpoints (liveness + DB readiness for auto-restart monitoring)
router.get('/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({
    status: 'ok',
    service: 'jsn-renewable-energy',
    uptimeSeconds: Math.round(process.uptime()),
    requestId: req.requestId || null,
    timestamp: new Date().toISOString()
  });
});

router.get('/health/ready', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const start = Date.now();
  let db = 'skipped';
  let dbLatencyMs = null;

  if (process.env.DATABASE_URL && process.env.DATABASE_URL !== 'skip') {
    try {
      await Promise.race([
        prisma.$queryRaw`SELECT 1`,
        new Promise((_, reject) => setTimeout(() => reject(new Error('DB ping timeout')), 2000))
      ]);
      db = 'ok';
      dbLatencyMs = Date.now() - start;
    } catch (_) {
      db = 'error';
      dbLatencyMs = Date.now() - start;
      return res.status(503).json({
        status: 'degraded',
        service: 'jsn-renewable-energy',
        db,
        dbLatencyMs,
        requestId: req.requestId || null
      });
    }
  }

  return res.json({
    status: 'ready',
    service: 'jsn-renewable-energy',
    db,
    dbLatencyMs,
    flags: getFeatureFlags(),
    requestId: req.requestId || null
  });
});

// Public Content, Stats, Calculator & Lead Submission APIs
router.get('/content', contentController.getContent);
router.get('/stats', publicController.getPublicStats);
router.post('/calculator/estimate', verifySameOrigin, publicController.estimateSolarApi);
router.post('/faq/ask', verifySameOrigin, questionLimiter, faqController.askQuestion);
router.get('/projects', projectController.listPublicProjects);
router.get('/projects/:slug', projectController.getPublicProjectBySlug);
router.post('/leads', verifySameOrigin, leadLimiter, leadController.createLead);

// Admin Auth & Credentials APIs
router.post('/admin/login', loginLimiter, verifyCsrf, authController.login);
router.post('/admin/logout', requireAdminApi, verifyCsrf, authController.logout);
router.get('/admin/me', requireAdminApi, authController.me);
router.put('/admin/settings/credentials', requireAdminApi, verifyCsrf, adminActionLimiter, authController.changeCredentials);

// Admin Projects & Gallery APIs
router.get('/admin/projects', requireAdminApi, projectController.listAdminProjects);
router.post(
  '/admin/projects',
  requireAdminApi,
  verifyCsrf,
  upload.fields([
    { name: 'coverImage', maxCount: 1 },
    { name: 'galleryImages', maxCount: 10 }
  ]),
  verifyUploadedFiles('image'),
  projectController.createProject
);
router.put(
  '/admin/projects/:id',
  requireAdminApi,
  verifyCsrf,
  upload.fields([
    { name: 'coverImage', maxCount: 1 },
    { name: 'galleryImages', maxCount: 10 }
  ]),
  verifyUploadedFiles('image'),
  projectController.updateProject
);
router.delete('/admin/projects/:id', requireAdminApi, verifyCsrf, projectController.deleteProject);

router.post(
  '/admin/projects/:id/images',
  requireAdminApi,
  verifyCsrf,
  upload.array('galleryImages', 10),
  verifyUploadedFiles('image'),
  projectController.addGalleryImages
);
router.put('/admin/projects/:id/images/reorder', requireAdminApi, verifyCsrf, projectController.reorderGalleryImages);
router.delete('/admin/projects/:id/images/:imageId', requireAdminApi, verifyCsrf, projectController.deleteGalleryImage);

// Admin Content, Brochure, SEO/SXO & Notification Settings API
router.put('/admin/content', requireAdminApi, verifyCsrf, contentController.updateContent);
router.put('/admin/content/social', requireAdminApi, verifyCsrf, contentController.updateSocialLinks);
router.post('/admin/content/brochure', requireAdminApi, verifyCsrf, adminActionLimiter, brochureUpload.single('brochureFile'), verifyUploadedFiles('pdf'), contentController.uploadBrochure);
router.put('/admin/seo-sxo', requireAdminApi, verifyCsrf, contentController.updateSeoSxo);
router.put('/admin/settings/notifications', requireAdminApi, verifyCsrf, leadController.saveNotificationSettings);
router.post('/admin/settings/notifications/test', requireAdminApi, verifyCsrf, adminActionLimiter, leadController.sendTestNotification);

// Admin Leads & Visitor Questions APIs
router.get('/admin/leads', requireAdminApi, leadController.listAdminLeads);
router.get('/admin/questions', requireAdminApi, faqController.listAdminQuestions);
router.patch('/admin/leads/:id', requireAdminApi, verifyCsrf, leadController.updateLeadStatus);
router.delete('/admin/leads/:id', requireAdminApi, verifyCsrf, leadController.deleteLead);

// Admin Analytics APIs
router.get('/admin/analytics/overview', requireAdminApi, analyticsController.overview);
router.get('/admin/analytics/visitors', requireAdminApi, analyticsController.visitors);
router.get('/admin/analytics/pageviews', requireAdminApi, analyticsController.pageviews);
router.get('/admin/analytics/popular-pages', requireAdminApi, analyticsController.popularPages);
router.get('/admin/analytics/recent-activity', requireAdminApi, analyticsController.recentActivity);

module.exports = router;
