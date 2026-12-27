import test from 'node:test';
import assert from 'node:assert/strict';
import { installDom, loadApp } from './dom-stub.js';

const COLLECTIONS_KEY = 'open-access-uk:legal-templates:collections';

test('collections render nothing when storage is missing', async () => {
  const dom = installDom();
  await loadApp('collections-missing');

  assert.deepEqual(dom.query('#collections').replaced, []);
});

test('collections fall back to empty state on invalid JSON', async () => {
  const dom = installDom({ storage: { [COLLECTIONS_KEY]: 'not json' } });
  await loadApp('collections-invalid');

  assert.deepEqual(dom.query('#collections').replaced, []);
});

test('collections ignore non-array entries and non-string ids', async () => {
  const dom = installDom({
    storage: { [COLLECTIONS_KEY]: JSON.stringify({ Mixed: ['refund-request', 7, null], Junk: 'x' }) },
  });
  await loadApp('collections-shape');

  const cards = dom.query('#collections').replaced;
  assert.equal(cards.length, 1);
  assert.equal(cards[0].children[0].textContent, 'Mixed');
  assert.equal(cards[0].children[1].textContent, '1 template(s): refund-request');
});

test('collections render one card per saved collection', async () => {
  const dom = installDom({
    storage: {
      [COLLECTIONS_KEY]: JSON.stringify({
        Pack: ['refund-request', 'council-escalation'],
        Other: ['subject-access-request'],
      }),
    },
  });
  await loadApp('collections-render');

  const cards = dom.query('#collections').replaced;
  assert.deepEqual(
    cards.map((card) => card.children[0].textContent),
    ['Pack', 'Other'],
  );
  assert.equal(cards[0].children[1].textContent, '2 template(s): refund-request, council-escalation');
});

test('adding to a collection stores the template once and is idempotent', async () => {
  const formValues = { template: 'refund-request' };
  const dom = installDom({ formValues });
  await loadApp('collections-add');

  dom.query('#collectionName').value = 'My pack';
  const addButton = dom.query('#addToCollection');

  addButton.dispatch('click');
  assert.deepEqual(JSON.parse(dom.storage.get(COLLECTIONS_KEY)), {
    'My pack': ['refund-request'],
  });
  assert.match(dom.query('#status').textContent, /Added "refund-request" to collection "My pack"/);
  assert.equal(dom.query('#collections').replaced.length, 1);

  addButton.dispatch('click');
  assert.deepEqual(JSON.parse(dom.storage.get(COLLECTIONS_KEY)), {
    'My pack': ['refund-request'],
  });
});

test('adding without a collection name leaves storage unchanged', async () => {
  const formValues = { template: 'refund-request' };
  const dom = installDom({ formValues });
  await loadApp('collections-add-empty');

  dom.query('#collectionName').value = '   ';
  dom.query('#addToCollection').dispatch('click');

  assert.equal(dom.storage.get(COLLECTIONS_KEY), undefined);
  assert.equal(
    dom.query('#status').textContent,
    'Enter a collection name and choose a template first.',
  );
});

test('a saved collection can be removed from the browser', async () => {
  const dom = installDom({
    storage: {
      [COLLECTIONS_KEY]: JSON.stringify({
        Pack: ['refund-request'],
        Other: ['subject-access-request'],
      }),
    },
  });
  await loadApp('collections-remove');

  const card = dom.query('#collections').replaced[0];
  const remove = card.children[2];
  assert.equal(remove.textContent, 'Remove collection');

  remove.dispatch('click');

  assert.deepEqual(JSON.parse(dom.storage.get(COLLECTIONS_KEY)), {
    Other: ['subject-access-request'],
  });
  assert.match(dom.query('#status').textContent, /Removed collection "Pack"/);
  assert.equal(dom.query('#collections').replaced.length, 1);
});
