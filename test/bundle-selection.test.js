import test from 'node:test';
import assert from 'node:assert/strict';
import { installDom, loadApp } from './dom-stub.js';

test('ticked pack templates survive a filter re-render', async () => {
  const dom = installDom({
    formValues: { template: 'refund-request', trader: 'Example Shop', item: 'faulty kettle' },
  });
  await loadApp('bundle-preserve');

  const bundleOptions = dom.query('#bundle-options');
  const boxes = () =>
    bundleOptions.querySelectorAll('input[name="bundleTemplate"]');

  // Tick one box, as a user would.
  const first = boxes()[0];
  first.checked = true;
  assert.equal(boxes().filter((input) => input.checked).length, 1);

  // A re-render caused by changing a form input must keep that tick.
  const search = dom.query('#search');
  search.value = '';
  dom.query('form').dispatch('input', { target: search });

  const rerendered = boxes();
  assert.equal(rerendered.length, 8);
  assert.equal(rerendered.filter((input) => input.checked).length, 1);
  assert.equal(rerendered.find((input) => input.checked).value, first.value);
});

test('favourites seed the pack selection on first render', async () => {
  const dom = installDom({
    storage: {
      'open-access-uk:legal-templates:favourites': JSON.stringify(['council-escalation']),
    },
    formValues: { template: 'refund-request' },
  });
  await loadApp('bundle-favourites-seed');

  const boxes = dom
    .query('#bundle-options')
    .querySelectorAll('input[name="bundleTemplate"]');
  const checked = boxes.filter((input) => input.checked).map((input) => input.value);
  assert.deepEqual(checked, ['council-escalation']);
});
