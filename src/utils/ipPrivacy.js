const crypto = require('crypto');
const geoip = require('geoip-lite');

function getClientIp(req) {
  const cf = req.headers['cf-connecting-ip'];
  if (typeof cf === 'string' && cf.trim()) return cf.trim();
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) return xff.split(',')[0].trim();
  return req.ip || req.socket?.remoteAddress || '127.0.0.1';
}

function maskIp(ip = '') {
  const clean = String(ip).replace(/^::ffff:/, '');
  if (clean.includes('.')) {
    const parts = clean.split('.');
    if (parts.length === 4) return `${parts[0]}.${parts[1]}.x.x`;
  }
  if (clean.includes(':')) {
    const parts = clean.split(':');
    return `${parts[0] || '0'}:${parts[1] || '0'}:xxxx:xxxx`;
  }
  return 'xxx.xxx.x.x';
}

function lookupGeoLocation(ip = '') {
  const clean = String(ip).replace(/^::ffff:/, '').trim();
  if (!clean || clean === '127.0.0.1' || clean === '::1' || clean.startsWith('192.168.') || clean.startsWith('10.')) {
    return { city: 'Localhost', region: 'Local Network', country: 'Local' };
  }
  const geo = geoip.lookup(clean);
  if (!geo) {
    return { city: 'Unknown', region: 'Unknown', country: 'Unknown' };
  }
  return {
    city: geo.city || 'Unknown',
    region: geo.region || 'Unknown',
    country: geo.country || 'Unknown'
  };
}

function getVisitorFingerprint(ip, ua) {
  return crypto.createHash('sha256').update(`${ip}|${ua}`).digest('hex').slice(0, 32);
}

module.exports = { getClientIp, maskIp, lookupGeoLocation, getVisitorFingerprint };
