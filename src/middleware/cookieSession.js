const crypto = require('crypto');

const COOKIE_NAME = 'jsn.sid';
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

function signPayload(b64, secret) {
  return crypto.createHmac('sha256', secret).update(b64).digest('base64url');
}

function encodeSession(data, secret) {
  const payload = { ...data, exp: Date.now() + MAX_AGE_MS };
  const b64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signPayload(b64, secret);
  return `${b64}.${sig}`;
}

function decodeSession(token, secret) {
  if (!token || typeof token !== 'string') return {};
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return {};

  const b64 = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expected = signPayload(b64, secret);

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return {};
  }

  try {
    const parsed = JSON.parse(Buffer.from(b64, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed !== 'object' || (parsed.exp && parsed.exp < Date.now())) {
      return {};
    }
    delete parsed.exp;
    return parsed;
  } catch (_) {
    return {};
  }
}

function createCookieSession({ secret, secure = false, maxAgeMs = MAX_AGE_MS } = {}) {
  return function cookieSessionMiddleware(req, res, next) {
    const rawCookie = req.cookies?.[COOKIE_NAME];
    const initialData = decodeSession(rawCookie, secret);
    let initialJson = JSON.stringify(initialData);
    let destroyed = false;

    const attachHelpers = (target) => {
      Object.defineProperty(target, 'regenerate', {
        enumerable: false,
        configurable: true,
        value(cb) {
          destroyed = false;
          for (const k of Object.keys(target)) delete target[k];
          initialJson = '';
          if (typeof cb === 'function') cb(null);
        }
      });

      Object.defineProperty(target, 'destroy', {
        enumerable: false,
        configurable: true,
        value(cb) {
          destroyed = true;
          for (const k of Object.keys(target)) delete target[k];
          initialJson = '';
          if (typeof cb === 'function') cb(null);
        }
      });

      return target;
    };

    req.session = attachHelpers({ ...initialData });

    const origWriteHead = res.writeHead.bind(res);
    res.writeHead = function patchedWriteHead(...args) {
      if (!res.headersSent) {
        if (destroyed) {
          res.clearCookie(COOKIE_NAME, {
            httpOnly: true,
            sameSite: 'lax',
            secure,
            path: '/'
          });
        } else {
          const currentJson = JSON.stringify(req.session);
          if (currentJson !== initialJson) {
            const signed = encodeSession(req.session, secret);
            res.cookie(COOKIE_NAME, signed, {
              httpOnly: true,
              sameSite: 'lax',
              secure,
              path: '/',
              maxAge: maxAgeMs
            });
          }
        }
      }
      return origWriteHead(...args);
    };

    return next();
  };
}

module.exports = { createCookieSession };
