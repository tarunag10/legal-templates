import test from 'node:test';
import assert from 'node:assert/strict';
import { installDom, loadApp } from './dom-stub.js';

const THEME_KEY = 'open-access-uk:theme';

test('theme defaults to light when nothing is stored and the system is light', async () => {
  const dom = installDom({ prefersDark: false });
  await loadApp('theme-light');

  assert.equal(dom.documentElement.getAttribute('data-theme'), 'light');
  const toggle = dom.query('#theme-toggle');
  assert.equal(toggle.getAttribute('aria-pressed'), 'false');
  assert.equal(toggle.textContent, 'Dark theme');
});

test('theme falls back to prefers-dark when the stored value is missing or invalid', async () => {
  const dom = installDom({ prefersDark: true, storage: { [THEME_KEY]: 'nonsense' } });
  await loadApp('theme-prefers-dark');

  assert.equal(dom.documentElement.getAttribute('data-theme'), 'dark');
  const toggle = dom.query('#theme-toggle');
  assert.equal(toggle.getAttribute('aria-pressed'), 'true');
  assert.equal(toggle.textContent, 'Light theme');
});

test('a valid stored theme wins over the system preference', async () => {
  const dom = installDom({ prefersDark: true, storage: { [THEME_KEY]: 'light' } });
  await loadApp('theme-stored-light');

  assert.equal(dom.documentElement.getAttribute('data-theme'), 'light');
});

test('the toggle cycles light -> dark -> light and persists each choice', async () => {
  const dom = installDom({ prefersDark: false });
  await loadApp('theme-toggle');

  const toggle = dom.query('#theme-toggle');

  toggle.dispatch('click');
  assert.equal(dom.documentElement.getAttribute('data-theme'), 'dark');
  assert.equal(dom.storage.get(THEME_KEY), 'dark');
  assert.equal(toggle.getAttribute('aria-pressed'), 'true');
  assert.equal(toggle.textContent, 'Light theme');

  toggle.dispatch('click');
  assert.equal(dom.documentElement.getAttribute('data-theme'), 'light');
  assert.equal(dom.storage.get(THEME_KEY), 'light');
  assert.equal(toggle.getAttribute('aria-pressed'), 'false');
  assert.equal(toggle.textContent, 'Dark theme');
});
