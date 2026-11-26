const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const app = require('../server');
const { slugify } = require('../src/utils/slugify');
const { maskIp, lookupGeoLocation } = require('../src/utils/ipPrivacy');
const { parseUserAgent } = require('../src/utils/uaParser');
const { validateProjectInput } = require('../src/validators/projectValidator');
const { validateLogin } = require('../src/validators/authValidator');

let server;
let baseUrl;

function request(path, options = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(`${baseUrl}${path}`, {
      method: options.method || 'GET',
      headers: options.headers || {}
    }, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on('error', reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Public pages and static assets return 200 OK', async () => {
  for (const p of ['/', '/about', '/services', '/projects', '/contact', '/admin/login', '/css/styles.css', '/assets/jsn-logo.png']) {
    const res = await request(p);
    assert.equal(res.status, 200, `Expected 200 for ${p}, got ${res.status}`);
  }
});

test('Health and public content APIs respond cleanly', async () => {
  const health = await request('/api/health');
  assert.equal(health.status, 200);
  assert.equal(JSON.parse(health.body).status, 'ok');

  const content = await request('/api/content');
  assert.equal(content.status, 200);
  const parsed = JSON.parse(content.body);
  assert.ok(parsed.content.heroHeading);
});

test('Protected admin pages redirect to /admin/login when unauthenticated', async () => {
  for (const p of ['/admin', '/admin/projects', '/admin/content', '/admin/analytics', '/admin/settings']) {
    const res = await request(p);
    assert.equal(res.status, 302, `Expected 302 redirect for ${p}`);
    assert.equal(res.headers.location, '/admin/login');
  }
});

test('Protected admin APIs return 401 when unauthenticated', async () => {
  for (const p of ['/api/admin/me', '/api/admin/projects', '/api/admin/analytics/overview']) {
    const res = await request(p);
    assert.equal(res.status, 401, `Expected 401 for ${p}`);
  }
});

test('Login endpoint enforces CSRF protection', async () => {
  const res = await request('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@jsnrenewable.com', password: 'password123' })
  });
  assert.equal(res.status, 403);
});

test('Utility and validator unit checks', () => {
  assert.equal(slugify('2.55 MW Bhiwani Solar Plant!'), '2-55-mw-bhiwani-solar-plant');
  assert.equal(maskIp('192.168.1.45'), '192.168.x.x');
  assert.equal(lookupGeoLocation('127.0.0.1').region, 'Local Network');
  assert.equal(parseUserAgent('Mozilla/5.0 (Windows NT 10.0) Chrome/120.0.0.0').browser, 'Chrome');
  assert.equal(validateLogin({ email: 'bad', password: '123' }).valid, false);
  assert.equal(validateProjectInput({ title: 'Test Solar', location: 'Noida', state: 'UP', capacity: 100 }).valid, true);
});

test('Credentials update API rejects unauthenticated requests', async () => {
  const res = await request('/api/admin/settings/credentials', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ newEmail: 'hacker@evil.com', currentPassword: 'x' })
  });
  assert.equal(res.status, 401);
});

test('PM Surya Ghar subsidy, RWA limits, category exclusions, and +91 phone normalization', () => {
  const { buildClientSolarConfig } = require('../src/config/solarConfig');
  const { normalizeIndianPhone, buildWhatsAppUrl } = require('../src/utils/phoneUtils');
  const cfg = buildClientSolarConfig();

  assert.equal(cfg.categories.length, 8);
  const calcResCfa = (cap, special) => {
    const t = special ? cfg.subsidy.special : cfg.subsidy.general;
    return Math.min(t.maxCfa, Math.round(t.tier1Rate * Math.min(cap, 2) + t.tier2Rate * Math.min(Math.max(cap - 2, 0), 1)));
  };

  // General states: 1kW=30k, 2kW=60k, 3kW=78k, 4kW=78k, 5kW=78k
  assert.equal(calcResCfa(1, false), 30000);
  assert.equal(calcResCfa(2, false), 60000);
  assert.equal(calcResCfa(3, false), 78000);
  assert.equal(calcResCfa(4, false), 78000);
  assert.equal(calcResCfa(5, false), 78000);

  // Special states: 1kW=33k, 2kW=66k, 3kW=85.8k, 4kW=85.8k
  assert.equal(calcResCfa(1, true), 33000);
  assert.equal(calcResCfa(2, true), 66000);
  assert.equal(calcResCfa(3, true), 85800);
  assert.equal(calcResCfa(4, true), 85800);

  // Commercial / Industrial / Hospital / Education / Gov / KUSUM excluded from residential CFA
  for (const key of ['commercial', 'industrial', 'hospital', 'education', 'government', 'kusum']) {
    const cat = cfg.categories.find((c) => c.key === key);
    assert.equal(Boolean(cat.eligibleForResidentialCfa), false);
  }

  // Phone normalization & duplicate +91 prevention
  assert.equal(normalizeIndianPhone('9876543210').e164, '+919876543210');
  assert.equal(normalizeIndianPhone('+91 91 9876543210').e164, '+919876543210');
  assert.equal(normalizeIndianPhone('09876543210').waDigits, '919876543210');
  assert.equal(normalizeIndianPhone('12345').valid, false);
  assert.equal(normalizeIndianPhone('5123456789').valid, false);
  assert.ok(buildWhatsAppUrl('+91 98765-43210', 'Hi').startsWith('https://wa.me/919876543210?text='));
});
