import test from 'node:test';
import assert from 'node:assert/strict';
import { installDom, loadApp } from './dom-stub.js';

test('the result count reports how many templates match', async () => {
  const dom = installDom({ formValues: { template: 'refund-request' } });
  await loadApp('count-all');

  assert.equal(dom.query('#result-count').textContent, '8 of 8 templates shown.');
});

test('the result count updates when a search narrows the catalogue', async () => {
  const dom = installDom({ formValues: { template: 'refund-request' } });
  await loadApp('count-search');

  const search = dom.query('#search');
  search.value = 'travel';
  dom.query('form').dispatch('input', { target: search });

  assert.equal(dom.query('#result-count').textContent, '2 of 8 templates shown.');
});

test('the result count drops to zero for an unmatched query', async () => {
  const dom = installDom({ formValues: { template: '' } });
  await loadApp('count-empty');

  const search = dom.query('#search');
  search.value = 'zzzz';
  dom.query('form').dispatch('input', { target: search });

  assert.equal(dom.query('#result-count').textContent, '0 of 8 templates shown.');
  assert.equal(dom.query('#template-summary').textContent, 'No templates match the current filter.');
});
