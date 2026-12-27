const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');
const env = require('../config/env');
const { clearAdminCache } = require('../middleware/auth');
const { validateLogin } = require('../validators/authValidator');

// Constant-cost dummy hash to prevent user-enumeration timing leaks on unknown admin email
const DUMMY_HASH = '$2a$12$C6UzMDM.H6dfI/f/IKcEeO9hF8qQ4jE2sN6N4F1aX7s8K3R2u1q5W';

async function login(req, res, next) {
  try {
    const check = validateLogin(req.body);
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }

    const { email, password } = check.data;
    if (!process.env.DATABASE_URL) {
      return res.status(503).json({
        error: 'Database is not configured yet. Add DATABASE_URL to .env and run "npm run setup".'
      });
    }

    if (String(password || '').length > 128) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const admin = await prisma.admin.findUnique({ where: { email } });
    if (!admin) {
      await bcrypt.compare(password, DUMMY_HASH).catch(() => {});
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const ok = await bcrypt.compare(password, admin.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    req.session.regenerate(async (err) => {
      if (err) return next(err);
      req.session.adminId = admin.id;
      req.session.adminEmail = admin.email;
      req.session.adminName = admin.name;
      req.session.csrfToken = crypto.randomBytes(32).toString('hex');

      try {
        await prisma.admin.update({ where: { id: admin.id }, data: { lastLogin: new Date() } });
        await prisma.adminActivity.create({
          data: { adminId: admin.id, action: 'LOGIN', entity: 'Admin', details: `${admin.email} signed in` }
        });
      } catch (_) {}

      return res.json({
        success: true,
        admin: { id: admin.id, email: admin.email, name: admin.name }
      });
    });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res) {
  const adminId = req.session?.adminId;
  if (adminId && process.env.DATABASE_URL) {
    try {
      await prisma.adminActivity.create({
        data: { adminId, action: 'LOGOUT', entity: 'Admin', details: 'Signed out' }
      });
    } catch (_) {}
  }

  req.session.destroy(() => {
    res.clearCookie('jsn.sid', { httpOnly: true, sameSite: 'lax', secure: env.cookieSecure, path: '/' });
    if (req.originalUrl.startsWith('/api/')) {
      return res.json({ success: true });
    }
    return res.redirect('/admin/login');
  });
}

async function me(req, res, next) {
  try {
    const admin = await prisma.admin.findUnique({
      where: { id: req.admin.id },
      select: { id: true, email: true, name: true, lastLogin: true, createdAt: true }
    });
    if (!admin) return res.status(401).json({ error: 'Session expired' });
    return res.json({ admin });
  } catch (err) {
    return next(err);
  }
}

async function changeCredentials(req, res, next) {
  try {
    const currentPassword = String(req.body.currentPassword || '');
    const newEmail = String(req.body.newEmail || '').trim().toLowerCase();
    const newName = String(req.body.newName || '').trim();
    const newPassword = String(req.body.newPassword || '');

    if (!currentPassword || currentPassword.length > 128) {
      return res.status(400).json({ error: 'Current password is required to update credentials.' });
    }
    if (!newEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      return res.status(400).json({ error: 'Please provide a valid new admin email.' });
    }
    if (!newName || newName.length < 2) {
      return res.status(400).json({ error: 'Admin name must be at least 2 characters.' });
    }
    if (newPassword && (newPassword.length < 8 || newPassword.length > 128)) {
      return res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
    }

    const admin = await prisma.admin.findUnique({ where: { id: req.admin.id } });
    if (!admin) return res.status(401).json({ error: 'Admin account not found.' });

    const ok = await bcrypt.compare(currentPassword, admin.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    if (newEmail !== admin.email) {
      const taken = await prisma.admin.findUnique({ where: { email: newEmail } });
      if (taken) return res.status(409).json({ error: 'That email is already in use.' });
    }

    const updateData = {
      email: newEmail,
      name: newName,
      ...(newPassword ? { passwordHash: await bcrypt.hash(newPassword, 12) } : {})
    };

    const updated = await prisma.admin.update({
      where: { id: admin.id },
      data: updateData,
      select: { id: true, email: true, name: true }
    });

    clearAdminCache(admin.id);
    req.session.adminEmail = updated.email;
    req.session.adminName = updated.name;
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');

    await prisma.adminActivity.create({
      data: {
        adminId: admin.id,
        action: 'CHANGE_CREDENTIALS',
        entity: 'Admin',
        details: `Updated admin email/name${newPassword ? ' and password' : ''}`
      }
    });

    return res.json({ success: true, admin: updated });
  } catch (err) {
    return next(err);
  }
}

module.exports = { login, logout, me, changeCredentials };
