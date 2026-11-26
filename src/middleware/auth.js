const prisma = require('../config/prisma');

async function verifyAdminSession(req) {
  if (!req.session || !req.session.adminId || !req.session.adminEmail) {
    return null;
  }
  if (!process.env.DATABASE_URL) {
    return null;
  }
  try {
    const admin = await prisma.admin.findUnique({
      where: { id: Number(req.session.adminId) },
      select: { id: true, email: true, name: true }
    });
    if (!admin || admin.email !== req.session.adminEmail) {
      return null;
    }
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

module.exports = { requireAdminPage, requireAdminApi };
