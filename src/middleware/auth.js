const prisma = require('../config/prisma');

const adminCache = new Map();
const ADMIN_CACHE_TTL_MS = 15 * 1000;

function clearAdminCache(adminId) {
  if (adminId) adminCache.delete(Number(adminId));
  else adminCache.clear();
}

async function verifyAdminSession(req) {
  if (!req.session || !req.session.adminId || !req.session.adminEmail) {
    return null;
  }
  if (!process.env.DATABASE_URL) {
    return null;
  }
  const id = Number(req.session.adminId);
  const now = Date.now();
  const cached = adminCache.get(id);
  if (cached && now < cached.expiresAt) {
    return cached.admin.email === req.session.adminEmail ? cached.admin : null;
  }

  try {
    const admin = await prisma.admin.findUnique({
      where: { id },
      select: { id: true, email: true, name: true }
    });
    if (!admin || admin.email !== req.session.adminEmail) {
      adminCache.delete(id);
      return null;
    }
    adminCache.set(id, { admin, expiresAt: now + ADMIN_CACHE_TTL_MS });
    return admin;
  } catch (_) {
    return null;
  }
}

async function requireAdminPage(req, res, next) {
  const admin = await verifyAdminSession(req);
  if (admin) {
    req.admin = admin;
    return next();
  }
  if (req.session) req.session.destroy(() => {});
  return res.redirect('/admin/login');
}

async function requireAdminApi(req, res, next) {
  const admin = await verifyAdminSession(req);
  if (admin) {
    req.admin = admin;
    return next();
  }
  if (req.session) req.session.destroy(() => {});
  return res.status(401).json({ error: 'Unauthorized. Valid administrator session required.' });
}

module.exports = { requireAdminPage, requireAdminApi, clearAdminCache };
