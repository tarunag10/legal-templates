import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checkScript = path.join(repoRoot, 'scripts', 'check-static.mjs');

function write(root, file, contents) {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  fs.writeFileSync(path.join(root, file), contents);
}

function page(ids = []) {
  return `<main aria-label="Templates"><label for="x">X</label><p>This is a template, not legal advice.</p><div aria-live="polite"></div>${ids
    .map((id) => `<div id="${id}"></div>`)
    .join('')}<script type="module" src="src/app.js"></script></main>`;
}

test('check-static passes when the script only looks up ids present in the page', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'legal-templates-check-ok-'));
  write(root, 'index.html', page(['output']));
  write(root, 'src/app.js', `document.querySelector('#output');\n`);

  const log = execFileSync(process.execPath, [checkScript], { cwd: root, encoding: 'utf8' });
  assert.match(log, /Static checks passed/);
});

test('check-static fails when app.js looks up an id missing from index.html', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'legal-templates-check-missing-'));
  write(root, 'index.html', page(['output']));
  write(root, 'src/app.js', `document.querySelector('#ghost');\n`);

  assert.throws(
    () => execFileSync(process.execPath, [checkScript], { cwd: root, encoding: 'utf8', stdio: 'pipe' }),
    (error) => error.status === 1 && /#ghost/.test(String(error.stderr)),
  );
});

test('check-static fails on duplicate ids and missing local assets', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'legal-templates-check-dupe-'));
  write(root, 'index.html', page(['output', 'output']));
  write(root, 'src/app.js', `document.querySelector('#output');\n`);
  write(root, 'styles.css', '');
  fs.appendFileSync(path.join(root, 'index.html'), '<link rel="stylesheet" href="missing.css">');

  assert.throws(
    () => execFileSync(process.execPath, [checkScript], { cwd: root, encoding: 'utf8', stdio: 'pipe' }),
    (error) =>
      error.status === 1 &&
      /Duplicate id="output"/.test(String(error.stderr)) &&
      /missing asset: missing\.css/.test(String(error.stderr)),
  );
});

test('check-static fails when the bundle still has a bare import', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'legal-templates-check-import-'));
  write(root, 'index.html', page(['output']));
  write(root, 'src/app.js', `import { greet } from '../../shared/greet.mjs';\ndocument.querySelector('#output');\n`);

  assert.throws(
    () => execFileSync(process.execPath, [checkScript], { cwd: root, encoding: 'utf8', stdio: 'pipe' }),
    (error) => error.status === 1 && /missing module/.test(String(error.stderr)),
  );
});

test('check-static rejects inline scripts and event handlers blocked by the CSP', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'legal-templates-check-csp-'));
  write(
    root,
    'index.html',
    page(['output']).replace('</main>', `<button onclick="alert(1)">Go</button><script>alert(1)</script></main>`),
  );
  write(root, 'src/app.js', `document.querySelector('#output');\n`);

  assert.throws(
    () => execFileSync(process.execPath, [checkScript], { cwd: root, encoding: 'utf8', stdio: 'pipe' }),
    (error) =>
      error.status === 1 &&
      /inline event handler/.test(String(error.stderr)) &&
      /inline executable <script>/.test(String(error.stderr)),
  );
});

test('check-static requires the "not legal advice" disclaimer to stay on the page', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'legal-templates-check-disclaimer-'));
  write(
    root,
    'index.html',
    page(['output']).replace('<p>This is a template, not legal advice.</p>', ''),
  );
  write(root, 'src/app.js', `document.querySelector('#output');\n`);

  assert.throws(
    () => execFileSync(process.execPath, [checkScript], { cwd: root, encoding: 'utf8', stdio: 'pipe' }),
    (error) => error.status === 1 && /not legal advice/.test(String(error.stderr)),
  );
});

test('check-static blocks network calls from the local-only app', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'legal-templates-check-net-'));
  write(root, 'index.html', page(['output']));
  write(root, 'src/app.js', `fetch('https://example.test', { method: 'POST' });\ndocument.querySelector('#output');\n`);

  assert.throws(
    () => execFileSync(process.execPath, [checkScript], { cwd: root, encoding: 'utf8', stdio: 'pipe' }),
    (error) => error.status === 1 && /local-only/.test(String(error.stderr)),
  );
});

test('check-static rejects aria-label on a role-less div and unlabelled controls', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'legal-templates-check-a11y-'));
  write(
    root,
    'index.html',
    page(['output'])
      .replace('<label for="x">X</label>', '<input id="x"><div aria-label="Orphan"></div>'),
  );
  write(root, 'src/app.js', `document.querySelector('#output');\n`);

  assert.throws(
    () => execFileSync(process.execPath, [checkScript], { cwd: root, encoding: 'utf8', stdio: 'pipe' }),
    (error) =>
      error.status === 1 &&
      /no <label> association/.test(String(error.stderr)) &&
      /needs a role/.test(String(error.stderr)),
  );
});
