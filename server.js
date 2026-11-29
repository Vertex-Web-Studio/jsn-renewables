const path = require('path');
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
const apiRoutes = require('./src/routes/apiRoutes');
const adminRoutes = require('./src/routes/adminRoutes');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(compression());
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(
  helmet({
    contentSecurityPolicy: false
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());
app.use(
  createCookieSession({
    secret: env.sessionSecret,
    secure: env.isProd
  })
);

app.use(express.static(path.join(__dirname, 'public'), { maxAge: (env.isProd || process.env.VERCEL) ? '7d' : 0 }));
app.use(trackPageView);

app.use('/api', ensureCsrfToken, apiRoutes);
app.use('/admin', ensureCsrfToken, adminRoutes);
app.use('/', publicRoutes);

app.use((req, res) => {
  res.status(404).send('Page not found');
});

app.use(errorHandler);

if (require.main === module) {
  app.listen(env.port, () => {
    console.log(`JSN Renewable Energy server running on http://localhost:${env.port}`);
  });
}

module.exports = app;
