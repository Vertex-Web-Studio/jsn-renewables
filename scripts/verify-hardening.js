/**
 * Read-only production hardening audit check.
 * Run: npm run verify:hardening
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PUBLIC_JS = path.join(ROOT, 'public', 'js');
const PUBLIC_DIR = path.join(ROOT, 'public');

const issues = [];

// 1. Check for stray .map / backup / env files under public/
function walk(dir) {
  let results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results = results.concat(walk(full));
    else results.push(full);
  }
  return results;
}

for (const file of walk(PUBLIC_DIR)) {
  if (/\.(map|bak|old|orig|sql|env|log)$/i.test(file)) {
    issues.push(`Disallowed public file: ${path.relative(ROOT, file)}`);
  }
}

// 2. Scan public JS for console.log/debug, debugger traps, or secret patterns
const secretRe = /(AIza[0-9A-Za-z_-]{20,}|sk-[a-zA-Z0-9]{20,}|ghp_[a-zA-Z0-9]{20,}|xoxb-|pk_live_|sk_live_|rzp_live_|DATABASE_URL|SESSION_SECRET)/;
const trapRe = /\bdebugger\b|console\.(log|debug)\(/;
for (const file of fs.readdirSync(PUBLIC_JS)) {
  if (!file.endsWith('.js')) continue;
  const full = path.join(PUBLIC_JS, file);
  const src = fs.readFileSync(full, 'utf8');
  if (secretRe.test(src)) issues.push(`Potential secret pattern in public/js/${file}`);
  if (trapRe.test(src)) issues.push(`Debug statement or trap found in public/js/${file}`);
}

if (issues.length) {
  console.error('Hardening check FAILED:\n- ' + issues.join('\n- '));
  process.exit(1);
}

console.log('Hardening check PASSED: 0 source maps/backups in public/, 0 secrets or debug traps in public/js/.');
