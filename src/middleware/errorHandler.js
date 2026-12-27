const multer = require('multer');
const env = require('../config/env');

async function reportErrorAsync(payload) {
  const hookUrl = String(process.env.ERROR_TRACKING_WEBHOOK_URL || '').trim();
  if (!hookUrl || !/^https:\/\//i.test(hookUrl)) return;
  try {
    await fetch(hookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(3000)
    });
  } catch (_) {
    // Never let error reporting break request handling
  }
}

function errorHandler(err, req, res, next) {
  const requestId = req.requestId || 'unknown';

  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'File too large. Maximum size is 5MB per image.' : err.message;
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(400).json({ error: msg, requestId });
    }
    return res.status(400).send(msg);
  }

  if (err && err.message && err.message.includes('Invalid file type')) {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(400).json({ error: err.message, requestId });
    }
    return res.status(400).send(err.message);
  }

  const status = err.status || 500;
  const structured = {
    level: status >= 500 ? 'error' : 'warn',
    service: 'jsn-renewable-energy',
    requestId,
    method: req.method,
    path: String(req.originalUrl || '').split('?')[0].slice(0, 160),
    status,
    name: err?.name || 'Error',
    message: String(err?.message || 'Internal server error').slice(0, 300),
    timestamp: new Date().toISOString()
  };

  console.error(JSON.stringify(structured));
  if (status >= 500) {
    reportErrorAsync(structured).catch(() => {});
  }

  const hideDetails = env.isProd || Boolean(process.env.VERCEL);
  const payload = {
    error: hideDetails ? 'Internal server error' : (err.message || 'Internal server error'),
    requestId
  };

  if (req.originalUrl.startsWith('/api/')) {
    return res.status(status).json(payload);
  }
  return res.status(status).send(payload.error);
}

module.exports = { errorHandler };
