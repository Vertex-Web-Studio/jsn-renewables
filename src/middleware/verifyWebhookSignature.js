const crypto = require('crypto');

/**
 * Reusable timing-safe HMAC-SHA256 webhook signature verifier.
 * Ready to plug into incoming payment/event hooks (Razorpay, Stripe-style, Meta, custom).
 */
function computeHmacSha256(rawBody, secret) {
  return crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
}

function timingSafeHexEqual(a, b) {
  const cleanA = String(a || '').trim().replace(/^sha256=/i, '').toLowerCase();
  const cleanB = String(b || '').trim().replace(/^sha256=/i, '').toLowerCase();
  if (!/^[a-f0-9]+$/.test(cleanA) || cleanA.length !== cleanB.length) return false;
  return crypto.timingSafeEqual(Buffer.from(cleanA, 'hex'), Buffer.from(cleanB, 'hex'));
}

function verifyWebhookSignature({ secretEnv = 'WEBHOOK_SECRET', headerName = 'x-webhook-signature', maxSkewSeconds = 300 } = {}) {
  return function webhookSignatureMiddleware(req, res, next) {
    const secret = String(process.env[secretEnv] || '').trim();
    if (!secret) {
      return res.status(503).json({ error: 'Webhook secret not configured.' });
    }

    const signature =
      req.get(headerName) ||
      req.get('x-razorpay-signature') ||
      req.get('x-hub-signature-256') ||
      '';
    if (!signature) {
      return res.status(401).json({ error: 'Missing webhook signature.' });
    }

    // Optional replay-attack protection when timestamp header is supplied
    const tsHeader = req.get('x-webhook-timestamp');
    if (tsHeader) {
      const ts = Number(tsHeader);
      const nowSec = Math.floor(Date.now() / 1000);
      if (!Number.isFinite(ts) || Math.abs(nowSec - ts) > maxSkewSeconds) {
        return res.status(401).json({ error: 'Webhook timestamp expired or invalid.' });
      }
    }

    const rawBody = req.rawBody ? req.rawBody : Buffer.from(JSON.stringify(req.body || {}), 'utf8');
    const expected = computeHmacSha256(rawBody, secret);
    if (!timingSafeHexEqual(signature, expected)) {
      return res.status(401).json({ error: 'Invalid webhook signature.' });
    }

    return next();
  };
}

module.exports = { computeHmacSha256, timingSafeHexEqual, verifyWebhookSignature };
