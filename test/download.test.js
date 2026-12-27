import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { installDom, loadApp } from './dom-stub.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const appSource = fs.readFileSync(path.join(repoRoot, 'src', 'app.js'), 'utf8');

test('downloads attach the anchor and revoke the object URL asynchronously', () => {
  // Firefox ignores click() on a detached anchor; revoking synchronously can
  // cancel the download before the browser has read the blob.
  const block = appSource.slice(appSource.indexOf('function download('), appSource.indexOf('function downloadTemplate('));
  assert.match(block, /document\.body\?\.append\(link\)/);
  assert.match(block, /setTimeout\(\(\) => URL\.revokeObjectURL\(url\), 1000\)/);
  assert.doesNotMatch(block, /\n\s*URL\.revokeObjectURL\(url\);\n/, 'revoke must not be synchronous');
});

test('downloading after a successful render reports the filename', async () => {
  const dom = installDom({
    formValues: { template: 'refund-request', trader: 'Example Shop', item: 'faulty kettle' },
  });
  await loadApp('download-ok');

  // Stub the browser APIs the download path needs.
  const created = [];
  globalThis.URL.createObjectURL = (blob) => {
    created.push(blob);
    return 'blob:stub';
  };
  globalThis.URL.revokeObjectURL = () => {};
  const clickSpy = [];
  dom.documentElement.click = () => {};
  const originalCreate = globalThis.document.createElement;
  globalThis.document.createElement = (tag) => {
    const element = originalCreate(tag);
    if (tag === 'a') element.click = () => clickSpy.push(element.download);
    return element;
  };

  await dom.query('#downloadTemplate').dispatch('click');

  assert.equal(created.length, 1);
  assert.deepEqual(clickSpy, ['refund-request-faulty-kettle.txt']);
  assert.equal(
    dom.query('#status').textContent,
    'Downloaded refund-request-faulty-kettle.txt. Nothing was sent to a server.',
  );
});
