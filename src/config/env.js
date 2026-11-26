require('dotenv').config();

const isProd = process.env.NODE_ENV === 'production';

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  port: parseInt(process.env.PORT || '3000', 10),
  sessionSecret: process.env.SESSION_SECRET || (isProd ? (() => { throw new Error('SESSION_SECRET is required in production'); })() : 'dev-only-change-in-production'),
  analyticsRetentionDays: parseInt(process.env.ANALYTICS_RETENTION_DAYS || '90', 10),
  activeVisitorWindowMinutes: parseInt(process.env.ACTIVE_VISITOR_WINDOW_MINUTES || '15', 10)
};
