const path = require('path');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');

const env = require('./src/config/env');
const { createCookieSession } = require('./src/middleware/cookieSession');
const { ensureCsrfToken } = require('./src/middleware/csrf');
const { trackPageView } = require('./src/middleware/visitorTracker');
const { errorHandler } = require('./src/middleware/errorHandler');

const publicRoutes = require('./src/routes/publicRoutes');
const publicController = require('./src/controllers/publicController');
const apiRoutes = require('./src/routes/apiRoutes');
const adminRoutes = require('./src/routes/adminRoutes');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(compression({ threshold: 512 }));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Block sensitive dotfiles, source/database directories, and backup/env extensions
app.use((req, res, next) => {
  let reqPath = req.path || '';
  try {
    reqPath = decodeURIComponent(reqPath);
  } catch (_) {
    return res.status(400).send('Bad request');
  }
  const normalizedPath = reqPath.replace(/\\/g, '/').replace(/\/+/g, '/');
  if (
    /^\/(\.(?!well-known\/)[^/]+|prisma|src|scripts|tests|node_modules)(\/|$)/i.test(normalizedPath) ||
    /^\/api\/index\.js(\/|$)/i.test(normalizedPath) ||
    /^\/(package\.json|package-lock\.json|server\.js|vercel\.json|tailwind\.config\.js|README\.md|Dockerfile|docker-compose\.yml)$/i.test(normalizedPath) ||
    /\.(sql|bak|old|orig|swp|tmp|log|env|map|yml|yaml|toml|sh|ps1|md|sqlite\d*|db|ini|conf)$/i.test(normalizedPath) ||
    normalizedPath.includes('..')
  ) {
    return res.status(404).send('Not found');
  }
  return next();
});

const { getFeatureFlags } = require('./src/config/featureFlags');

// Per-request CSP nonce, Request ID, Feature Flags & template security locals
app.use((req, res, next) => {
  const reqId = (req.get('x-request-id') || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || crypto.randomBytes(8).toString('hex');
  req.requestId = reqId;
  res.setHeader('X-Request-Id', reqId);
  res.locals.cspNonce = crypto.randomBytes(16).toString('base64');
  res.locals.featureFlags = getFeatureFlags();
  res.locals.turnstileSiteKey = env.turnstileSiteKey;
  res.locals.grievanceOfficer = {
    name: env.grievanceOfficerName,
    email: env.grievanceOfficerEmail
  };
  res.locals.companyRegistration = {
    cin: env.companyCin,
    gstin: env.companyGstin,
    vendorId: env.discomVendorId
  };
  next();
});

app.use(
  helmet({
    hsts: { maxAge: 63072000, includeSubDomains: true, preload: true },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    frameguard: { action: 'sameorigin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          (req, res) => `'nonce-${res.locals.cspNonce}'`,
          'https://www.googletagmanager.com',
          'https://www.google-analytics.com',
          'https://connect.facebook.net',
          'https://challenges.cloudflare.com',
          'https://cdn.jsdelivr.net'
        ],
        scriptSrcAttr: ["'none'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://cdnjs.cloudflare.com', 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://cdnjs.cloudflare.com', 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'https:'],
        frameSrc: [
          "'self'",
          'https://maps.google.com',
          'https://www.google.com',
          'https://challenges.cloudflare.com',
          'https://www.googletagmanager.com'
        ],
        connectSrc: [
          "'self'",
          'https://www.google-analytics.com',
          'https://region1.google-analytics.com',
          'https://analytics.google.com',
          'https://www.googletagmanager.com',
          'https://connect.facebook.net',
          'https://challenges.cloudflare.com'
        ],
        frameAncestors: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"]
      }
    }
  })
);

app.use((req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase();
  if (host.includes('.vercel.app')) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  }
  next();
});

app.use(express.json({ limit: '256kb' }));
app.use(express.urlencoded({ extended: true, limit: '256kb' }));
app.use(cookieParser());
app.use(
  createCookieSession({
    secret: env.sessionSecret,
    secure: env.cookieSecure
  })
);

app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: (env.isProd || process.env.VERCEL) ? '30d' : 0,
  etag: true,
  lastModified: true,
  dotfiles: 'deny',
  index: false
}));
app.use(trackPageView);

app.use('/api', ensureCsrfToken, apiRoutes);
app.use('/admin', ensureCsrfToken, adminRoutes);
app.use('/', publicRoutes);

app.use((req, res, next) => {
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({ error: 'Not found' });
  }
  return publicController.renderNotFound(req, res);
});

app.use(errorHandler);

if (require.main === module) {
  app.listen(env.port, () => {
    console.log(`JSN Renewable Energy server running on http://localhost:${env.port}`);
  });
}

module.exports = app;
