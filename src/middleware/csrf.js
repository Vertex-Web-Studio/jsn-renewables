const crypto = require('crypto');

function ensureCsrfToken(req, res, next) {
  if (req.session && !req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }
  res.locals.csrfToken = req.session?.csrfToken || '';
  next();
}

function verifyCsrf(req, res, next) {
  const sessionToken = req.session?.csrfToken;
  const submitted = req.headers['x-csrf-token'] || req.body?._csrf;

  if (!sessionToken || !submitted || typeof submitted !== 'string') {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(403).json({ error: 'Invalid or missing CSRF token.' });
    }
    return res.status(403).send('Invalid or missing CSRF token.');
  }

  const a = Buffer.from(sessionToken);
  const b = Buffer.from(submitted);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(403).json({ error: 'CSRF token mismatch.' });
    }
    return res.status(403).send('CSRF token mismatch.');
  }

  return next();
}

module.exports = { ensureCsrfToken, verifyCsrf };
