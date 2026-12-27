import test from 'node:test';
import assert from 'node:assert/strict';
import { installDom, loadApp } from './dom-stub.js';

const baseValues = { template: 'refund-request', trader: 'Example Shop', item: 'faulty kettle', date: '2026-06-01' };

test('source guidance cards render on first load', async () => {
  const dom = installDom({ formValues: baseValues });
  await loadApp('ui-guidance');

  const cards = dom.query('#current-guidance').replaced;
  assert.equal(cards.length, 4);
  assert.equal(cards[0].children[0].textContent, 'Consumer refunds and remedies');
  const link = cards[0].children[2];
  assert.match(link.href, /^https:\/\/www\.gov\.uk\//);
  assert.equal(link.rel, 'noreferrer');
});

test('catalogue cards and bundle options start populated', async () => {
  const dom = installDom({ formValues: baseValues });
  await loadApp('ui-catalogue');

  assert.equal(dom.query('#catalogue-cards').replaced.length, 8);
  assert.equal(dom.query('#bundle-options').replaced.length, 8);
  const counter = dom.query('#category');
  assert.equal(counter.replaced[0].value, 'All');
  assert.match(counter.replaced[0].textContent, /All categories/);
  assert.ok(counter.replaced.some((option) => /Travel \(2\)/.test(option.textContent)));
});

test('the preview uses the selected template and formats an ISO date', async () => {
  const dom = installDom({ formValues: baseValues });
  await loadApp('ui-preview');

  const preview = dom.query('#output').textContent;
  assert.match(preview, /Dear Example Shop,/);
  assert.match(preview, /on 1 June 2026/);
  assert.match(preview, /Consumer Rights Act 2015/);
  assert.match(preview, /not legal advice/i);
});

test('download refuses politely when no template matches the filter', async () => {
  const dom = installDom({ formValues: { ...baseValues, template: '' } });
  await loadApp('ui-no-template');

  dom.query('#downloadTemplate').dispatch('click');
  assert.equal(dom.query('#status').textContent, 'Choose a template before downloading.');
  assert.equal(dom.query('#template-summary').textContent, 'No templates match the current filter.');
  assert.equal(dom.query('#output').textContent, '');
});

test('the mobile nav toggle flips aria-expanded and the open class', async () => {
  const dom = installDom({ formValues: baseValues });
  await loadApp('ui-nav');

  const toggle = dom.query('.nav-toggle');
  const classes = [];
  dom.query('#primary-nav').classList = { toggle: (name, on) => classes.push([name, on]) };

  toggle.dispatch('click');
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  toggle.dispatch('click');
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  assert.deepEqual(classes, [['is-open', true], ['is-open', false]]);
});
