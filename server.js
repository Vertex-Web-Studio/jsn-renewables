const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const session = require('express-session');

const env = require('./src/config/env');
const { ensureCsrfToken } = require('./src/middleware/csrf');
const { trackPageView } = require('./src/middleware/visitorTracker');
const { errorHandler } = require('./src/middleware/errorHandler');

const publicRoutes = require('./src/routes/publicRoutes');
const apiRoutes = require('./src/routes/apiRoutes');
const adminRoutes = require('./src/routes/adminRoutes');

const app = express();

app.set('trust proxy', 1);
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
  session({
    name: 'jsn.sid',
    secret: env.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.isProd,
      maxAge: 24 * 60 * 60 * 1000
    }
  })
);

app.use(ensureCsrfToken);
app.use(express.static(path.join(__dirname, 'public'), { maxAge: (env.isProd || process.env.VERCEL) ? '7d' : 0 }));
app.use(trackPageView);

app.use('/api', apiRoutes);
app.use('/admin', adminRoutes);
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
