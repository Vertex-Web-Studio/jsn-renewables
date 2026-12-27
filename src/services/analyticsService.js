const prisma = require('../config/prisma');
const env = require('../config/env');

const ANALYTICS_CACHE_TTL_MS = 20 * 1000;
const cache = {
  overview: { data: null, expiresAt: 0 },
  daily: new Map(),
  popular: new Map()
};

function clearAnalyticsCache() {
  cache.overview = { data: null, expiresAt: 0 };
  cache.daily.clear();
  cache.popular.clear();
}

async function getAnalyticsOverview() {
  const nowMs = Date.now();
  if (cache.overview.data && nowMs < cache.overview.expiresAt) {
    return cache.overview.data;
  }

  const now = new Date(nowMs);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const sevenDaysAgo = new Date(nowMs - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(nowMs - 30 * 24 * 60 * 60 * 1000);
  const activeSince = new Date(nowMs - env.activeVisitorWindowMinutes * 60 * 1000);

  // Use single aggregated SQL query instead of 4 separate groupBy round-trips pulling all visitorIds
  const [totalVisits, activeVisitors, pvAggRows] = await Promise.all([
    prisma.visitor.count(),
    prisma.visitor.count({ where: { lastSeen: { gte: activeSince } } }),
    prisma.$queryRaw`
      SELECT
        COUNT(*)::int AS "totalPageViews",
        COUNT(*) FILTER (WHERE "createdAt" >= ${startOfToday})::int AS "todayPageViews",
        COUNT(DISTINCT "visitorId") FILTER (WHERE "createdAt" >= ${startOfToday})::int AS "todayVisitors",
        COUNT(DISTINCT "visitorId") FILTER (WHERE "createdAt" >= ${sevenDaysAgo})::int AS "last7Days",
        COUNT(DISTINCT "visitorId") FILTER (WHERE "createdAt" >= ${thirtyDaysAgo})::int AS "last30Days",
        COUNT(DISTINCT "visitorId") FILTER (WHERE "createdAt" >= ${startOfMonth})::int AS "monthlyVisitors"
      FROM "PageView"
    `
  ]);

  const agg = (Array.isArray(pvAggRows) && pvAggRows[0]) || {};
  const result = {
    totalVisits,
    uniqueVisitors: totalVisits,
    totalPageViews: Number(agg.totalPageViews || 0),
    todayVisitors: Number(agg.todayVisitors || 0),
    todayPageViews: Number(agg.todayPageViews || 0),
    last7Days: Number(agg.last7Days || 0),
    last30Days: Number(agg.last30Days || 0),
    monthlyVisitors: Number(agg.monthlyVisitors || 0),
    activeVisitors
  };

  cache.overview = { data: result, expiresAt: nowMs + ANALYTICS_CACHE_TTL_MS };
  return result;
}

async function getDailySeries(days = 14) {
  const safeDays = Math.max(1, Math.min(90, parseInt(days, 10) || 14));
  const nowMs = Date.now();
  const cached = cache.daily.get(safeDays);
  if (cached && nowMs < cached.expiresAt) return cached.data;

  const since = new Date(nowMs - safeDays * 24 * 60 * 60 * 1000);
  const rows = await prisma.$queryRaw`
    SELECT
      TO_CHAR(DATE_TRUNC('day', "createdAt"), 'YYYY-MM-DD') AS "day",
      COUNT(*)::int AS "pageViews",
      COUNT(DISTINCT "visitorId")::int AS "uniqueVisitors"
    FROM "PageView"
    WHERE "createdAt" >= ${since}
    GROUP BY 1
    ORDER BY 1 ASC
  `;

  const result = (Array.isArray(rows) ? rows : []).map((r) => ({
    day: r.day,
    pageViews: Number(r.pageViews || 0),
    uniqueVisitors: Number(r.uniqueVisitors || 0)
  }));

  cache.daily.set(safeDays, { data: result, expiresAt: nowMs + ANALYTICS_CACHE_TTL_MS });
  return result;
}

async function getPopularPages(limit = 8) {
  const safeLimit = Math.max(1, Math.min(50, parseInt(limit, 10) || 8));
  const nowMs = Date.now();
  const cached = cache.popular.get(safeLimit);
  if (cached && nowMs < cached.expiresAt) return cached.data;

  const grouped = await prisma.pageView.groupBy({
    by: ['path'],
    _count: { id: true },
    orderBy: { _count: { id: 'desc' } },
    take: safeLimit
  });
  const result = grouped.map((g) => ({ path: g.path, views: g._count.id }));
  cache.popular.set(safeLimit, { data: result, expiresAt: nowMs + ANALYTICS_CACHE_TTL_MS });
  return result;
}

async function getRecentActivity(limit = 50) {
  return prisma.pageView.findMany({
    orderBy: { createdAt: 'desc' },
    take: limit,
    select: {
      id: true,
      ipAddress: true,
      city: true,
      region: true,
      country: true,
      path: true,
      referrer: true,
      browser: true,
      os: true,
      device: true,
      createdAt: true
    }
  });
}

module.exports = {
  getAnalyticsOverview,
  getDailySeries,
  getPopularPages,
  getRecentActivity,
  clearAnalyticsCache
};
