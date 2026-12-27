import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(fs.readFileSync(path.join(repoRoot, 'vercel.json'), 'utf8'));
const headers = new Map(
  (config.headers?.[0]?.headers ?? []).map((header) => [header.key.toLowerCase(), header.value]),
);

test('vercel.json sets the baseline security headers', () => {
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
  assert.equal(headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(headers.get('x-frame-options'), 'DENY');
  assert.match(headers.get('permissions-policy') ?? '', /camera=\(\)/);
});

test('vercel.json ships a strict, self-only Content-Security-Policy', () => {
  const csp = headers.get('content-security-policy');
  assert.ok(csp, 'no CSP header');
  const directives = new Map(
    csp.split(';').map((part) => part.trim().split(/\s+/)).map(([name, ...values]) => [name, values.join(' ')]),
  );

  assert.equal(directives.get('default-src'), "'self'");
  assert.equal(directives.get('script-src'), "'self'");
  assert.equal(directives.get('style-src'), "'self'");
  // The app never talks to a server; connect-src must stay locked down.
  assert.equal(directives.get('connect-src'), "'none'");
  assert.equal(directives.get('object-src'), "'none'");
  assert.equal(directives.get('base-uri'), "'self'");
  assert.equal(directives.get('form-action'), "'none'");
  assert.equal(directives.get('frame-ancestors'), "'none'");
  // No unsafe-inline / unsafe-eval escapes anywhere in the policy.
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
});

test('vercel.json keeps the static build configuration', () => {
  assert.equal(config.buildCommand, 'npm run build');
  assert.equal(config.outputDirectory, '.');
});
