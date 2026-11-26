const multer = require('multer');
const env = require('../config/env');

function errorHandler(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'File too large. Maximum size is 5MB per image.' : err.message;
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(400).json({ error: msg });
    }
    return res.status(400).send(msg);
  }

  if (err && err.message && err.message.includes('Invalid file type')) {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(400).json({ error: err.message });
    }
    return res.status(400).send(err.message);
  }

  console.error('[Server Error]', err);
  const hideDetails = env.isProd || Boolean(process.env.VERCEL);
  const status = err.status || 500;
  const payload = { error: hideDetails ? 'Internal server error' : (err.message || 'Internal server error') };

  if (req.originalUrl.startsWith('/api/')) {
    return res.status(status).json(payload);
  }
  return res.status(status).send(payload.error);
}

module.exports = { errorHandler };
