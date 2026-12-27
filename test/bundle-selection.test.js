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
    Array.from(bundleOptions.querySelectorAll('input[name="bundleTemplate"]'));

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
  const checked = Array.from(boxes).filter((input) => input.checked).map((input) => input.value);
  assert.deepEqual(checked, ['council-escalation']);
});


test('querySelectorAll returns a static NodeList-like object, not an Array', () => {
  const dom = installDom();
  const mount = dom.query('#bundle-options');
  const before = mount.querySelectorAll('input[name="bundleTemplate"]');
  const label = document.createElement('label');
  const box = document.createElement('input');
  box.name = 'bundleTemplate';
  label.append(box);
  mount.append(label);
  assert.equal(Array.isArray(before), false);
  assert.equal(before.filter, undefined);
  assert.equal(before.length, 0);
  const after = mount.querySelectorAll('input[name="bundleTemplate"]');
  assert.equal(after.item(0), box);
  assert.deepEqual([...after], [box]);
});

test('pack choices remain selected through a filter that hides them', async () => {
  const dom = installDom({ formValues: { template: 'refund-request' } });
  await loadApp('bundle-hidden');
  const boxes = () => Array.from(dom.query('#bundle-options').querySelectorAll('input[name="bundleTemplate"]'));
  boxes().find(box => box.value === 'refund-request').checked = true;
  const search = dom.query('#search');
  search.value = 'landlord';
  dom.query('form').dispatch('input', { target: search });
  assert.equal(boxes().some(box => box.value === 'refund-request'), false);
  assert.match(dom.query('#bundle-selection-count').textContent, /^1 templates selected/);
  search.value = '';
  dom.query('form').dispatch('input', { target: search });
  assert.equal(boxes().find(box => box.value === 'refund-request').checked, true);
});
