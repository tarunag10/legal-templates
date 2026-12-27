import test from 'node:test';
import assert from 'node:assert/strict';
import { installDom, loadApp } from './dom-stub.js';

const FAVOURITES_KEY = 'open-access-uk:legal-templates:favourites';

test('saving a favourite stores the template id locally', async () => {
  const dom = installDom({ formValues: { template: 'refund-request' } });
  await loadApp('fav-save');

  dom.query('#favouriteTemplate').dispatch('click');

  assert.deepEqual(JSON.parse(dom.storage.get(FAVOURITES_KEY)), ['refund-request']);
  assert.equal(dom.query('#status').textContent, 'Template saved as a local favourite.');
});

test('saving a favourite with no template selected explains what to do', async () => {
  const dom = installDom({ formValues: { template: '' } });
  await loadApp('fav-no-template');

  dom.query('#favouriteTemplate').dispatch('click');

  assert.equal(dom.query('#status').textContent, 'Choose a template before saving a favourite.');
  assert.equal(dom.storage.get(FAVOURITES_KEY), undefined);
});

test('a storage failure while saving a favourite is reported, not silent', async () => {
  const dom = installDom({
    formValues: { template: 'refund-request' },
    storageFails: true,
  });
  await loadApp('fav-storage-fails');

  dom.query('#favouriteTemplate').dispatch('click');

  assert.match(dom.query('#status').textContent, /Favourites could not be saved/);
  assert.equal(dom.storage.get(FAVOURITES_KEY), undefined);
});
