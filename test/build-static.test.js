import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const buildScript = path.join(repoRoot, 'scripts', 'build-static.mjs');

function write(file, contents) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, contents);
}

/** Two sibling dirs: shared/ (bundled modules) and app/ (the tool being built). */
function makeLayout() {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'legal-templates-build-'));
  const app = path.join(temp, 'app');

  write(path.join(temp, 'shared', 'greet.mjs'), `export const ANSWER = 42;\nexport function greet(name) {\n  return 'hello ' + name;\n}\n`);
  write(path.join(temp, 'shared', 'base.css'), '.shared { color: rebeccapurple; }\n');
  write(
    path.join(app, 'src', 'helper.js'),
    `export function shout(value) {\n  return String(value).toUpperCase();\n}\n`,
  );
  write(
    path.join(app, 'src', 'app.js'),
    [
      `import { greet, ANSWER } from '../../shared/greet.mjs';`,
      `import { shout } from './helper.js';`,
      `console.log(greet('Ada'), ANSWER, shout('x'));`,
      '',
    ].join('\n'),
  );
  write(path.join(app, 'styles.css'), `@import url('../shared/base.css');\n.app { margin: 0; }\n`);

  return { temp, app };
}

function runBuild(app) {
  return execFileSync(process.execPath, [buildScript], { cwd: app, encoding: 'utf8' });
}

test('bundles imports into a self-contained, runnable app.js', () => {
  const { temp, app } = makeLayout();
  const log = runBuild(app);
  const output = fs.readFileSync(path.join(app, 'src', 'app.js'), 'utf8');

  assert.match(log, /Bundle.*app\.js|Bundled 3 JS files/);
  assert.doesNotMatch(output, /^\s*import\s+/m);
  assert.doesNotMatch(output, /from\s+['"]/);
  assert.match(output, /hello ' \+ name/);
  assert.match(output, /toUpperCase/);
  assert.match(output, /console\.log\(greet\('Ada'\), ANSWER, shout\('x'\)\)/);

  const stdout = execFileSync(process.execPath, [path.join(app, 'src', 'app.js')], {
    encoding: 'utf8',
    cwd: app,
  });
  assert.equal(stdout.trim(), 'hello Ada 42 X');
});

test('inlines CSS imports and keeps local rules', () => {
  const { app } = makeLayout();
  runBuild(app);
  const css = fs.readFileSync(path.join(app, 'styles.css'), 'utf8');

  assert.match(css, /\.shared \{ color: rebeccapurple; \}/);
  assert.match(css, /\.app \{ margin: 0; \}/);
  assert.doesNotMatch(css, /@import/);
});

test('bundling the same input twice produces identical output', () => {
  const first = makeLayout();
  const second = makeLayout();
  runBuild(first.app);
  runBuild(second.app);

  // Module variable names include the source path, so normalise the temp roots first.
  const read = (layout) =>
    fs
      .readFileSync(path.join(layout.app, 'src', 'app.js'), 'utf8')
      .split(layout.temp.replace(/[^a-zA-Z0-9]/g, '_').replace(/_+/g, '_'))
      .join('<tmp>');

  assert.equal(read(first), read(second));
});

test('verify-only mode fails when the committed bundle still imports shared modules', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'legal-templates-verify-'));
  const app = path.join(temp, 'app');
  write(
    path.join(app, 'src', 'app.js'),
    `import { greet } from '../../shared/greet.mjs';\nconsole.log(greet('Ada'));\n`,
  );

  assert.throws(
    () => runBuild(app),
    (error) => error.status === 1 && /un-inlined \.\.\/\.\.\/shared/.test(String(error.stderr)),
  );
});

test('verify-only mode passes for a self-contained bundle', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'legal-templates-verify-ok-'));
  const app = path.join(temp, 'app');
  write(path.join(app, 'src', 'app.js'), `console.log('self contained');\n`);

  const log = runBuild(app);
  assert.match(log, /verified committed bundle/);
});

test('verify-only mode is used when shared/ exists but the app no longer imports it', () => {
  // A standalone clone can have a sibling shared/ dir left over from another
  // tool; bundling then would rewrite tracked files unexpectedly.
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'legal-templates-verify-leftover-'));
  const app = path.join(temp, 'app');
  write(path.join(temp, 'shared', 'greet.mjs'), `export const ANSWER = 42;\n`);
  write(path.join(app, 'src', 'app.js'), `console.log('local only');\n`);

  const log = runBuild(app);
  assert.match(log, /no shared\/ imports - running in verify-only mode/);
  const output = fs.readFileSync(path.join(app, 'src', 'app.js'), 'utf8');
  assert.equal(output, `console.log('local only');\n`);
});
