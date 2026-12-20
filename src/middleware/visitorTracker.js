const crypto = require('crypto');
const prisma = require('../config/prisma');
const env = require('../config/env');
const { getClientIp, maskIp, lookupGeoLocation } = require('../utils/ipPrivacy');
const { parseUserAgent } = require('../utils/uaParser');

const SKIP_PREFIXES = ['/admin', '/api', '/assets', '/css', '/js', '/uploads', '/favicon', '/robots.txt', '/sitemap.xml', '/thank-you'];
const STATIC_EXT_RE = /\.(css|js|png|jpg|jpeg|webp|svg|ico|woff2?|ttf|map|xml|txt)$/i;

async function trackPageView(req, res, next) {
  if (req.method !== 'GET') return next();
  if (SKIP_PREFIXES.some((p) => req.path.startsWith(p))) return next();
  if (STATIC_EXT_RE.test(req.path || '')) return next();
  if (!process.env.DATABASE_URL) return next();
  if (req.cookies?.jsn_consent === 'rejected') return next();

  try {
    let visitorId = req.cookies?.jsn_vid;
    if (!visitorId || typeof visitorId !== 'string' || visitorId.length > 64) {
      visitorId = crypto.randomBytes(16).toString('hex');
      res.cookie('jsn_vid', visitorId, {
        httpOnly: true,
        sameSite: 'lax',
        secure: env.cookieSecure,
        maxAge: 30 * 24 * 60 * 60 * 1000
      });
    }

    const rawIp = getClientIp(req);
    const ipMasked = maskIp(rawIp);
    const geo = lookupGeoLocation(rawIp, req);
    const ua = req.headers['user-agent'] || '';
    const { browser, os, device } = parseUserAgent(ua);
    const referrer = (req.headers['referer'] || '').slice(0, 255) || null;
    const visitPath = (req.path || '/').slice(0, 255);

    if (!process.env.DATABASE_URL) return next();

    setImmediate(async () => {
      try {
        await prisma.visitor.upsert({
          where: { visitorId },
          update: {
            lastSeen: new Date(),
            browser,
            os,
            device,
            ipMasked,
            city: geo.city,
            region: geo.region,
            country: geo.country
          },
          create: {
            visitorId,
            ipMasked,
            city: geo.city,
            region: geo.region,
            country: geo.country,
            browser,
            os,
            device
          }
        });

        const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
        const recentHit = await prisma.pageView.findFirst({
          where: { visitorId, path: visitPath, createdAt: { gte: fiveMinAgo } },
          select: { id: true }
        });

        if (!recentHit) {
          await prisma.pageView.create({
            data: {
              visitorId,
              path: visitPath,
              referrer,
              ipAddress: ipMasked,
              city: geo.city,
              region: geo.region,
              country: geo.country,
              browser,
              os,
              device
            }
          });
        }

        if (Math.random() < 0.01) {
          const cutoff = new Date(Date.now() - env.analyticsRetentionDays * 24 * 60 * 60 * 1000);
          await prisma.pageView.deleteMany({ where: { createdAt: { lt: cutoff } } });
        }
      } catch (_) {}
    });
  } catch (_) {}

  return next();
}

module.exports = { trackPageView };
