require('dotenv').config();
const crypto = require('crypto');

if (!process.env.DATABASE_URL || (process.env.VERCEL && process.env.DATABASE_URL.includes('.supabase.co:5432'))) {
  const poolerUrl = process.env.POSTGRES_PRISMA_URL || process.env.POSTGRES_URL;
  if (poolerUrl) process.env.DATABASE_URL = poolerUrl;
}

if (process.env.VERCEL && process.env.DATABASE_URL && process.env.DATABASE_URL.includes('.pooler.supabase.com')) {
  try {
    const parsed = new URL(process.env.DATABASE_URL);
    if (parsed.port === '5432' || !parsed.port) parsed.port = '6543';
    if (!parsed.searchParams.has('pgbouncer')) parsed.searchParams.set('pgbouncer', 'true');
    parsed.searchParams.set('connection_limit', '5');
    parsed.searchParams.set('pool_timeout', '20');
    process.env.DATABASE_URL = parsed.toString();
  } catch (_) {}
}

const isProd = process.env.NODE_ENV === 'production';

function resolveSessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (isProd) {
    console.warn('[env] SESSION_SECRET is not set; using derived fallback secret. Set SESSION_SECRET in environment variables for production.');
    return crypto
      .createHash('sha256')
      .update(process.env.DATABASE_URL || process.env.VERCEL_PROJECT_ID || 'jsn-renewable-prod-fallback')
      .digest('hex');
  }
  return 'dev-only-change-in-production';
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  port: parseInt(process.env.PORT || '3000', 10),
  sessionSecret: resolveSessionSecret(),
  analyticsRetentionDays: parseInt(process.env.ANALYTICS_RETENTION_DAYS || '90', 10),
  activeVisitorWindowMinutes: parseInt(process.env.ACTIVE_VISITOR_WINDOW_MINUTES || '15', 10)
};
