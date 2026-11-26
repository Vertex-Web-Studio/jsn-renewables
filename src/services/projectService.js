const prisma = require('../config/prisma');

async function getPublishedProjects(category = '') {
  if (!process.env.DATABASE_URL) return [];
  return prisma.project.findMany({
    where: {
      status: 'PUBLISHED',
      ...(category ? { category } : {})
    },
    include: {
      images: { orderBy: { sortOrder: 'asc' } }
    },
    orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }]
  });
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
  ensureUniqueSlug
};
