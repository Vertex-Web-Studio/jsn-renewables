const prisma = require('../config/prisma');
const env = require('../config/env');

async function getAnalyticsOverview() {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const activeSince = new Date(now.getTime() - env.activeVisitorWindowMinutes * 60 * 1000);

  const [
    totalVisits,
    totalPageViews,
    todayVisitorsGroup,
    todayPageViews,
    last7DaysGroup,
    last30DaysGroup,
    monthlyGroup,
    activeVisitors
  ] = await Promise.all([
    prisma.visitor.count(),
    prisma.pageView.count(),
    prisma.pageView.groupBy({ by: ['visitorId'], where: { createdAt: { gte: startOfToday } } }),
    prisma.pageView.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.pageView.groupBy({ by: ['visitorId'], where: { createdAt: { gte: sevenDaysAgo } } }),
    prisma.pageView.groupBy({ by: ['visitorId'], where: { createdAt: { gte: thirtyDaysAgo } } }),
    prisma.pageView.groupBy({ by: ['visitorId'], where: { createdAt: { gte: startOfMonth } } }),
    prisma.visitor.count({ where: { lastSeen: { gte: activeSince } } })
  ]);

  return {
    totalVisits,
    uniqueVisitors: totalVisits,
    totalPageViews,
    todayVisitors: todayVisitorsGroup.length,
    todayPageViews,
    last7Days: last7DaysGroup.length,
    last30Days: last30DaysGroup.length,
    monthlyVisitors: monthlyGroup.length,
    activeVisitors
  };
}

async function getDailySeries(days = 14) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const rows = await prisma.pageView.findMany({
    where: { createdAt: { gte: since } },
    select: { visitorId: true, createdAt: true },
    orderBy: { createdAt: 'asc' }
  });

  const byDay = new Map();
  for (const r of rows) {
    const day = r.createdAt.toISOString().slice(0, 10);
    if (!byDay.has(day)) byDay.set(day, { day, pageViews: 0, visitors: new Set() });
    const entry = byDay.get(day);
    entry.pageViews += 1;
    entry.visitors.add(r.visitorId);
  }

  return Array.from(byDay.values()).map((d) => ({
    day: d.day,
    pageViews: d.pageViews,
    uniqueVisitors: d.visitors.size
  }));
}

async function getPopularPages(limit = 8) {
  const grouped = await prisma.pageView.groupBy({
    by: ['path'],
    _count: { id: true },
    orderBy: { _count: { id: 'desc' } },
    take: limit
  });
  return grouped.map((g) => ({ path: g.path, views: g._count.id }));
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
  getRecentActivity
};
