const prisma = require('../config/prisma');

const projectsCache = new Map();
const PROJECTS_CACHE_TTL_MS = 30 * 1000;

function clearProjectsCache() {
  projectsCache.clear();
}

async function getPublishedProjects(category = '') {
  if (!process.env.DATABASE_URL) return [];
  const key = category || '__all__';
  const now = Date.now();
  const cached = projectsCache.get(key);
  if (cached && now < cached.expiresAt) return cached.data;

  const data = await prisma.project.findMany({
    where: {
      status: 'PUBLISHED',
      ...(category ? { category } : {})
    },
    include: {
      images: { orderBy: { sortOrder: 'asc' } }
    },
    orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }]
  });
  projectsCache.set(key, { data, expiresAt: now + PROJECTS_CACHE_TTL_MS });
  return data;
}

async function getPublishedProjectBySlug(slug) {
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
  getPublishedProjects,
  getPublishedProjectBySlug,
  ensureUniqueSlug,
  clearProjectsCache
};
