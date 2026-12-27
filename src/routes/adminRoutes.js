const express = require('express');
const prisma = require('../config/prisma');
const { requireAdminPage } = require('../middleware/auth');
const authController = require('../controllers/authController');
const analyticsService = require('../services/analyticsService');
const { buildQuestionAnalytics } = require('../controllers/faqController');
const { getSiteContentSafe } = require('../controllers/contentController');
const { buildSeoSxoConfig, buildTrackingConfig, buildBrochureConfig, buildSocialLinksConfig, SOCIAL_META } = require('../config/seoConfig');

const router = express.Router();

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  res.set('X-Robots-Tag', 'noindex, nofollow');
  res.locals.isAdminPage = true;
  next();
});

router.get('/login', (req, res) => {
  if (req.session && req.session.adminId) return res.redirect('/admin');
  res.render('admin/login', { title: 'Admin Login | JSN Renewable Energy' });
});

router.get('/logout', authController.logout);

router.get('/', requireAdminPage, async (req, res, next) => {
  try {
    const [
      totalProjects,
      publishedProjects,
      draftProjects,
      recentProjects,
      recentAdminActivity,
      analytics,
      recentLeads,
      newLeadsCount,
      recentVisitors,
      dailySeries
    ] = await Promise.all([
      prisma.project.count(),
      prisma.project.count({ where: { status: 'PUBLISHED' } }),
      prisma.project.count({ where: { status: 'DRAFT' } }),
      prisma.project.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: { id: true, title: true, location: true, state: true, capacity: true, capacityUnit: true, status: true }
      }),
      prisma.adminActivity.findMany({
        orderBy: { createdAt: 'desc' },
        take: 6,
        select: { id: true, action: true, entity: true, details: true, createdAt: true }
      }),
      analyticsService.getAnalyticsOverview(),
      prisma.lead.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: { id: true, name: true, phone: true, requirement: true, cityState: true, geoCity: true, status: true }
      }).catch(() => []),
      prisma.lead.count({ where: { status: 'NEW' } }).catch(() => 0),
      analyticsService.getRecentActivity(10),
      analyticsService.getDailySeries(7)
    ]);

    res.render('admin/dashboard', {
      title: 'Dashboard | JSN Admin Panel',
      adminSection: 'dashboard',
      adminName: req.session.adminName || req.session.adminEmail,
      stats: { totalProjects, publishedProjects, draftProjects, newLeadsCount, ...analytics },
      recentProjects,
      recentLeads,
      recentVisitors,
      recentAdminActivity,
      dailySeries
    });
  } catch (err) {
    next(err);
  }
});

router.get('/projects', requireAdminPage, async (req, res, next) => {
  try {
    const projects = await prisma.project.findMany({
      select: {
        id: true,
        title: true,
        slug: true,
        location: true,
        state: true,
        capacity: true,
        capacityUnit: true,
        coverImage: true,
        status: true,
        createdAt: true,
        _count: { select: { images: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.render('admin/projects', {
      title: 'Projects Management | JSN Admin Panel',
      adminSection: 'projects',
      adminName: req.session.adminName || req.session.adminEmail,
      projects
    });
  } catch (err) {
    next(err);
  }
});

router.get('/projects/new', requireAdminPage, (req, res) => {
  res.render('admin/project-form', {
    title: 'Add Project | JSN Admin Panel',
    adminSection: 'projects',
    adminName: req.session.adminName || req.session.adminEmail,
    project: null
  });
});

router.get('/projects/:id/edit', requireAdminPage, async (req, res, next) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.redirect('/admin/projects');
    const project = await prisma.project.findUnique({
      where: { id },
      include: { images: { orderBy: { sortOrder: 'asc' } } }
    });
    if (!project) return res.redirect('/admin/projects');
    res.render('admin/project-form', {
      title: `Edit ${project.title} | JSN Admin Panel`,
      adminSection: 'projects',
      adminName: req.session.adminName || req.session.adminEmail,
      project
    });
  } catch (err) {
    next(err);
  }
});

router.get('/content', requireAdminPage, async (req, res) => {
  const content = await getSiteContentSafe();
  res.render('admin/content', {
    title: 'Website Content | JSN Admin Panel',
    adminSection: 'content',
    adminName: req.session.adminName || req.session.adminEmail,
    content,
    brochureConfig: buildBrochureConfig(content?.calcConfig)
  });
});

router.get('/seo-sxo', requireAdminPage, async (req, res) => {
  const content = await getSiteContentSafe();
  res.render('admin/seo-sxo', {
    title: 'SEO / AEO / GEO / SXO & Tracking | JSN Admin Panel',
    adminSection: 'seo-sxo',
    adminName: req.session.adminName || req.session.adminEmail,
    content,
    seoSxo: buildSeoSxoConfig(content?.calcConfig),
    trackingConfig: buildTrackingConfig(content?.calcConfig)
  });
});

router.get('/analytics', requireAdminPage, async (req, res, next) => {
  try {
    const [overview, dailySeries, popularPages, recentActivity] = await Promise.all([
      analyticsService.getAnalyticsOverview(),
      analyticsService.getDailySeries(14),
      analyticsService.getPopularPages(10),
      analyticsService.getRecentActivity(50)
    ]);
    res.render('admin/analytics', {
      title: 'Visitor Analytics | JSN Admin Panel',
      adminSection: 'analytics',
      adminName: req.session.adminName || req.session.adminEmail,
      overview,
      dailySeries,
      popularPages,
      recentActivity
    });
  } catch (err) {
    next(err);
  }
});

router.get('/leads', requireAdminPage, async (req, res, next) => {
  try {
    const leads = await prisma.lead.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
    res.render('admin/leads', {
      title: 'Leads & Quotes | JSN Admin Panel',
      adminSection: 'leads',
      adminName: req.session.adminName || req.session.adminEmail,
      leads
    });
  } catch (err) {
    next(err);
  }
});

router.get('/questions', requireAdminPage, async (req, res, next) => {
  try {
    const questions = await prisma.visitorQuestion.findMany({
      orderBy: { createdAt: 'desc' },
      take: 300,
      select: {
        id: true,
        question: true,
        normalizedTopic: true,
        matchedKeywords: true,
        isSupported: true,
        answerGiven: true,
        geoCity: true,
        geoRegion: true,
        createdAt: true
      }
    });
    const { topicClusters, topKeywords } = buildQuestionAnalytics(questions);
    res.render('admin/questions', {
      title: 'Visitor Questions | JSN Admin Panel',
      adminSection: 'questions',
      adminName: req.session.adminName || req.session.adminEmail,
      questions,
      topicClusters,
      topKeywords
    });
  } catch (err) {
    next(err);
  }
});

router.get('/settings', requireAdminPage, async (req, res) => {
  const content = await getSiteContentSafe();
  res.render('admin/settings', {
    title: 'Settings | JSN Admin Panel',
    adminSection: 'settings',
    adminName: req.session.adminName || req.session.adminEmail,
    adminEmail: req.session.adminEmail,
    content,
    socialLinks: buildSocialLinksConfig(content?.calcConfig),
    socialMeta: SOCIAL_META
  });
});

module.exports = router;
