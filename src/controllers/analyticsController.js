const analyticsService = require('../services/analyticsService');

async function overview(req, res, next) {
  try {
    const data = await analyticsService.getAnalyticsOverview();
    return res.json(data);
  } catch (err) {
    return next(err);
  }
}

async function visitors(req, res, next) {
  try {
    const days = Math.min(90, Math.max(7, parseInt(req.query.days || '14', 10)));
    const series = await analyticsService.getDailySeries(days);
    return res.json({ series });
  } catch (err) {
    return next(err);
  }
}

async function pageviews(req, res, next) {
  try {
    const days = Math.min(90, Math.max(7, parseInt(req.query.days || '14', 10)));
    const series = await analyticsService.getDailySeries(days);
    return res.json({ series });
  } catch (err) {
    return next(err);
  }
}

async function popularPages(req, res, next) {
  try {
    const pages = await analyticsService.getPopularPages(10);
    return res.json({ pages });
  } catch (err) {
    return next(err);
  }
}

async function recentActivity(req, res, next) {
  try {
    const activity = await analyticsService.getRecentActivity(50);
    return res.json({ activity });
  } catch (err) {
    return next(err);
  }
}

module.exports = { overview, visitors, pageviews, popularPages, recentActivity };
