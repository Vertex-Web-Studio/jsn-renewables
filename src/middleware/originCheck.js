function verifySameOrigin(req, res, next) {
  const origin = req.headers.origin;
  const referer = req.headers.referer;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim().toLowerCase();

  if (!host) return next();

  const checkUrlHost = (rawUrl) => {
    try {
      const parsed = new URL(rawUrl);
      return parsed.host.toLowerCase() === host;
    } catch (_) {
      return false;
    }
  };

  if (origin) {
    if (!checkUrlHost(origin)) {
      return res.status(403).json({ error: 'Request origin not permitted.' });
    }
  } else if (referer) {
    if (!checkUrlHost(referer)) {
      return res.status(403).json({ error: 'Request referer not permitted.' });
    }
  }

  return next();
}

module.exports = { verifySameOrigin };
