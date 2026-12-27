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
const isVercel = Boolean(process.env.VERCEL);

function resolveSessionSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 32) {
    return process.env.SESSION_SECRET.trim();
  }
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16) {
    if (isProd || isVercel) {
      console.warn('[SECURITY] SESSION_SECRET is shorter than 32 characters; upgrade to a 64-char random hex secret.');
    }
    return process.env.SESSION_SECRET.trim();
  }
  if (isProd || isVercel) {
    console.error('[SECURITY] SESSION_SECRET is missing or weak in production. Using ephemeral per-process secret; set a 64-char SESSION_SECRET env var.');
    return crypto.randomBytes(32).toString('hex');
  }
  return 'dev-only-change-in-production-jsn';
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  isVercel,
  cookieSecure: isProd || isVercel,
  port: Number.isInteger(parseInt(process.env.PORT || '3000', 10)) ? parseInt(process.env.PORT || '3000', 10) : 3000,
  sessionSecret: resolveSessionSecret(),
  analyticsRetentionDays: Number.isInteger(parseInt(process.env.ANALYTICS_RETENTION_DAYS || '90', 10)) ? parseInt(process.env.ANALYTICS_RETENTION_DAYS || '90', 10) : 90,
  activeVisitorWindowMinutes: Number.isInteger(parseInt(process.env.ACTIVE_VISITOR_WINDOW_MINUTES || '15', 10)) ? parseInt(process.env.ACTIVE_VISITOR_WINDOW_MINUTES || '15', 10) : 15,
  turnstileSiteKey: String(process.env.TURNSTILE_SITE_KEY || '').trim(),
  turnstileSecretKey: String(process.env.TURNSTILE_SECRET_KEY || '').trim(),
  grievanceOfficerName: String(process.env.GRIEVANCE_OFFICER_NAME || 'JSN Renewable Energy Grievance Desk').trim(),
  grievanceOfficerEmail: String(process.env.GRIEVANCE_OFFICER_EMAIL || 'info@jsnrenewable.com').trim(),
  companyCin: String(process.env.COMPANY_CIN || '').trim(),
  companyGstin: String(process.env.COMPANY_GSTIN || '').trim(),
  discomVendorId: String(process.env.DISCOM_VENDOR_ID || '').trim(),
  canonicalDomain: 'https://jsnrenewable.com'
};
