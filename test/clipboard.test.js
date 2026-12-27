import test from 'node:test';
import assert from 'node:assert/strict';
import { installDom, loadApp } from './dom-stub.js';

const formValues = { template: 'refund-request', trader: 'Example Shop', item: 'faulty kettle' };

test('copy uses the Clipboard API when it is available', async () => {
  const dom = installDom({ formValues, clipboard: 'ok' });
  await loadApp('copy-clipboard');

  await dom.query('#copyTemplate').dispatch('click');
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(dom.copied.length, 1);
  assert.match(dom.query('#status').textContent, /Template copied locally/);
});

test('copy falls back to execCommand when the Clipboard API is missing', async () => {
  const dom = installDom({ formValues, clipboard: null });
  await loadApp('copy-fallback-missing');

  await dom.query('#copyTemplate').dispatch('click');
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(dom.copied.length, 1);
  assert.match(dom.copied[0], /Dear Example Shop/);
  assert.match(dom.query('#status').textContent, /Template copied locally/);
});

test('copy falls back when the Clipboard API rejects', async () => {
  const dom = installDom({ formValues, clipboard: 'reject' });
  await loadApp('copy-fallback-reject');

  await dom.query('#copyTemplate').dispatch('click');
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(dom.copied.length, 1);
  assert.match(dom.query('#status').textContent, /Template copied locally/);
});

test('copy reports a clear message when every copy route fails', async () => {
  const dom = installDom({ formValues, clipboard: null });
  dom.setFallbackCopyWorks(false);
  await loadApp('copy-failure');

  await dom.query('#copyTemplate').dispatch('click');
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(
    dom.query('#status').textContent,
    'Copy failed. You can still select and copy the preview manually.',
  );
});

test('the temporary copy textarea is removed from the page afterwards', async () => {
  const dom = installDom({ formValues, clipboard: null });
  await loadApp('copy-cleanup');

  await dom.query('#copyTemplate').dispatch('click');
  await new Promise((resolve) => setImmediate(resolve));

  const area = dom.body.appended.at(-1);
  assert.equal(area.removed, true);
  assert.equal(area.className, 'sr-only clipboard-fallback');
});


test('copy reports failure when neither clipboard API nor execCommand exists', async () => {
  const dom = installDom({ formValues: { template: 'refund-request' } });
  await loadApp('clipboard-no-exec-command');
  delete globalThis.document.execCommand;
  await dom.query('#copyTemplate').dispatch('click');
  assert.match(dom.query('#status').textContent, /Copy failed/);
});
