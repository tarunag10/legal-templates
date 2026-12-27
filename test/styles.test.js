import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const css = fs.readFileSync(path.join(repoRoot, 'styles.css'), 'utf8');

test('the mobile header lays the brand, menu and theme controls out in one row', () => {
  assert.match(css, /grid-template-areas:\s*"brand menu theme"\s*"nav nav nav"/);
  // The mobile grid must win over the desktop flex header.
  const mobileStart = css.lastIndexOf('@media (max-width: 880px)');
  const flexHeader = css.lastIndexOf('display: flex;\n  align-items: center;\n  gap: var(--space-5)');
  assert.ok(mobileStart > flexHeader, 'mobile header block must come after the desktop header');
});

test('the theme toggle keeps a visible, legible label at every width', () => {
  // A hidden-text icon toggle left the button with no readable label.
  assert.doesNotMatch(css, /#theme-toggle\s*\{[^}]*color:\s*transparent/);
  assert.match(css, /#theme-toggle\s*\{[^}]*min-height:\s*44px/);
});

test('print styles hide the interactive chrome and print only the letter', () => {
  const printBlock = css.slice(css.indexOf('@media print'));
  for (const selector of ['.site-header', '.site-footer', '#tool > form.panel', '#catalogue']) {
    assert.ok(printBlock.includes(selector), `print styles should hide ${selector}`);
  }
  assert.match(css, /@page\s*\{\s*margin:\s*18mm;/);
});

test('reduced-motion users are not given animations', () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
});
