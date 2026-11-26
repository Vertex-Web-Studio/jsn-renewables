const express = require('express');
const authController = require('../controllers/authController');
const projectController = require('../controllers/projectController');
const contentController = require('../controllers/contentController');
const analyticsController = require('../controllers/analyticsController');
const leadController = require('../controllers/leadController');
const { requireAdminApi } = require('../middleware/auth');
const { verifyCsrf } = require('../middleware/csrf');
const { loginLimiter } = require('../middleware/rateLimit');
const { upload } = require('../middleware/upload');

const router = express.Router();

// Health check
router.get('/health', (req, res) => res.json({ status: 'ok', service: 'jsn-renewable-energy' }));

// Public Content, Projects & Lead Submission APIs
router.get('/content', contentController.getContent);
router.get('/projects', projectController.listPublicProjects);
router.get('/projects/:slug', projectController.getPublicProjectBySlug);
router.post('/leads', leadController.createLead);

// Admin Auth & Credentials APIs
router.post('/admin/login', loginLimiter, verifyCsrf, authController.login);
router.post('/admin/logout', requireAdminApi, verifyCsrf, authController.logout);
router.get('/admin/me', requireAdminApi, authController.me);
router.put('/admin/settings/credentials', requireAdminApi, verifyCsrf, authController.changeCredentials);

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
  projectController.updateProject
);
router.delete('/admin/projects/:id', requireAdminApi, verifyCsrf, projectController.deleteProject);

router.post(
  '/admin/projects/:id/images',
  requireAdminApi,
  verifyCsrf,
  upload.array('galleryImages', 10),
  projectController.addGalleryImages
);
router.put('/admin/projects/:id/images/reorder', requireAdminApi, verifyCsrf, projectController.reorderGalleryImages);
router.delete('/admin/projects/:id/images/:imageId', requireAdminApi, verifyCsrf, projectController.deleteGalleryImage);

// Admin Content & Notification Settings API
router.put('/admin/content', requireAdminApi, verifyCsrf, contentController.updateContent);
router.put('/admin/settings/notifications', requireAdminApi, verifyCsrf, leadController.saveNotificationSettings);
router.post('/admin/settings/notifications/test', requireAdminApi, verifyCsrf, leadController.sendTestNotification);

// Admin Leads APIs
router.get('/admin/leads', requireAdminApi, leadController.listAdminLeads);
router.patch('/admin/leads/:id', requireAdminApi, verifyCsrf, leadController.updateLeadStatus);
router.delete('/admin/leads/:id', requireAdminApi, verifyCsrf, leadController.deleteLead);

// Admin Analytics APIs
router.get('/admin/analytics/overview', requireAdminApi, analyticsController.overview);
router.get('/admin/analytics/visitors', requireAdminApi, analyticsController.visitors);
router.get('/admin/analytics/pageviews', requireAdminApi, analyticsController.pageviews);
router.get('/admin/analytics/popular-pages', requireAdminApi, analyticsController.popularPages);
router.get('/admin/analytics/recent-activity', requireAdminApi, analyticsController.recentActivity);

module.exports = router;
