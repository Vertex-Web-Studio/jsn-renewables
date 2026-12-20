const prisma = require('../config/prisma');

const projectsCache = new Map();
let statsCache = null;
let statsCacheExpiresAt = 0;
const PROJECTS_CACHE_TTL_MS = 30 * 1000;

function clearProjectsCache() {
  projectsCache.clear();
  statsCache = null;
  statsCacheExpiresAt = 0;
}

function toCapacityKw(capacity, unit = 'kW') {
  const val = Number(capacity) || 0;
  if (val <= 0) return 0;
  return unit === 'MW' ? val * 1000 : val;
}

function formatCapacity(totalKw) {
  const kw = Number(totalKw) || 0;
  if (kw >= 1000) {
    const mw = Math.round(((kw / 1000) + Number.EPSILON) * 100) / 100;
    return { value: mw, unit: 'MW', kw: Math.round(kw) };
  }
  return { value: Math.round(kw), unit: 'kW', kw: Math.round(kw) };
}

/**
 * Pure aggregation helper (also unit-tested directly) that converts kW/MW
 * into a common kW unit, deduplicates by project id, and separates
 * installed/commissioned (PUBLISHED) from UNDER_CONSTRUCTION and DRAFT.
 */
function aggregateProjectStats(projects = []) {
  const seenIds = new Set();
  let installedKw = 0;
  let installedCount = 0;
  let kusumKw = 0;
  let rooftopKw = 0;
  let underConstructionKw = 0;
  let underConstructionCount = 0;
  const installedStates = new Set();

  for (const p of projects) {
    if (!p) continue;
    if (p.id !== undefined && p.id !== null) {
      if (seenIds.has(p.id)) continue;
      seenIds.add(p.id);
    }

    const kw = toCapacityKw(p.capacity, p.capacityUnit);
    if (p.status === 'PUBLISHED') {
      installedKw += kw;
      installedCount += 1;
      if (p.state) installedStates.add(String(p.state).trim().toLowerCase());
      if (String(p.category || '').toLowerCase().includes('kusum')) {
        kusumKw += kw;
      } else {
        rooftopKw += kw;
      }
    } else if (p.status === 'UNDER_CONSTRUCTION') {
      underConstructionKw += kw;
      underConstructionCount += 1;
    }
    // DRAFT projects are intentionally excluded from both installed and under-construction totals
  }

  return {
    installedCapacityKw: Math.round(installedKw),
    installedCapacityMw: Math.round(((installedKw / 1000) + Number.EPSILON) * 100) / 100,
    installedDisplay: formatCapacity(installedKw),
    installedCount,
    statesCount: installedStates.size,
    kusumKw: Math.round(kusumKw),
    kusumDisplay: formatCapacity(kusumKw),
    rooftopKw: Math.round(rooftopKw),
    rooftopDisplay: formatCapacity(rooftopKw),
    underConstructionKw: Math.round(underConstructionKw),
    underConstructionMw: Math.round(((underConstructionKw / 1000) + Number.EPSILON) * 100) / 100,
    underConstructionDisplay: formatCapacity(underConstructionKw),
    underConstructionCount
  };
}

async function getProjectStats() {
  if (!process.env.DATABASE_URL) {
    return aggregateProjectStats([]);
  }
  const now = Date.now();
  if (statsCache && now < statsCacheExpiresAt) return statsCache;

  const rows = await prisma.project.findMany({
    where: { status: { in: ['PUBLISHED', 'UNDER_CONSTRUCTION'] } },
    select: {
      id: true,
      capacity: true,
      capacityUnit: true,
      status: true,
      category: true,
      state: true
    }
  });

  const stats = aggregateProjectStats(rows);
  statsCache = stats;
  statsCacheExpiresAt = now + 15 * 1000;
  return stats;
}

async function getPublishedProjects(category = '', state = '') {
  if (!process.env.DATABASE_URL) return [];
  const key = `${category || '__all__'}|${state || '__all__'}`;
  const now = Date.now();
  const cached = projectsCache.get(key);
  if (cached && now < cached.expiresAt) return cached.data;

  const data = await prisma.project.findMany({
    where: {
      status: 'PUBLISHED',
      ...(category ? { category } : {}),
      ...(state ? { OR: [{ state: { contains: state, mode: 'insensitive' } }, { location: { contains: state, mode: 'insensitive' } }] } : {})
    },
    include: {
      images: { orderBy: { sortOrder: 'asc' } }
    },
    orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }]
  });
  projectsCache.set(key, { data, expiresAt: now + PROJECTS_CACHE_TTL_MS });
  if (projectsCache.size > 50) {
    const oldestKey = projectsCache.keys().next().value;
    if (oldestKey !== undefined) projectsCache.delete(oldestKey);
  }
  return data;
}

async function getPublishedProjectBySlug(slug) {
  if (!process.env.DATABASE_URL || !slug) return null;
  return prisma.project.findFirst({
    where: { slug, status: 'PUBLISHED' },
    include: {
      images: { orderBy: { sortOrder: 'asc' } }
    }
  });
}

async function ensureUniqueSlug(baseSlug, excludeId = null) {
  let candidate = baseSlug;
  let counter = 1;
  while (true) {
    const existing = await prisma.project.findFirst({
      where: {
        slug: candidate,
        ...(excludeId ? { NOT: { id: excludeId } } : {})
      },
      select: { id: true }
    });
    if (!existing) return candidate;
    candidate = `${baseSlug}-${counter++}`;
  }
}

module.exports = {
  toCapacityKw,
  formatCapacity,
  aggregateProjectStats,
  getProjectStats,
  getPublishedProjects,
  getPublishedProjectBySlug,
  ensureUniqueSlug,
  clearProjectsCache
};
