import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMarkdownExport,
  buildTemplateLocalActionPack,
  buildTemplateBundle,
  buildTemplateBundleMetadata,
  buildTemplateCasePack,
  buildTemplateExportMetadata,
  currentGuidance,
  filterTemplates,
  formatDateOrPeriod,
  getTemplate,
  getTemplateCategories,
  normalizeFavouriteTemplates,
  sortTemplatesWithFavourites,
  renderTemplate,
  templateCatalogue
} from '../src/templates.js';

test('renders selected legal template with provided facts', () => {
  const text = renderTemplate('refund-request', { trader: 'Example Shop', item: 'faulty kettle', name: 'T. Buyer' });
  assert.match(text, /Example Shop/);
  assert.match(text, /faulty kettle/);
  assert.match(text, /Consumer Rights Act 2015/);
});

test('catalogue includes the required starter templates', () => {
  const expected = [
    'refund-request',
    'chargeback-bank-complaint',
    'landlord-repair-notice',
    'subject-access-request',
    'university-adjustment-request',
    'rail-delay-compensation',
    'airline-accessibility-complaint',
    'council-escalation'
  ];

  for (const id of expected) {
    assert.ok(templateCatalogue[id], `missing ${id}`);
    assert.ok(templateCatalogue[id].safety, `missing safety note for ${id}`);
  }
});

test('renders travel and data templates with relevant escalation language', () => {
  const rail = renderTemplate('rail-delay-compensation', {
    organisation: 'Example Rail',
    item: 'London to York',
    date: '1 June 2026',
    amount: 'GBP 80',
    name: 'T. Passenger'
  });
  const sar = renderTemplate('subject-access-request', { organisation: 'Example Council', name: 'T. Resident' });

  assert.match(rail, /Delay Repay/);
  assert.match(rail, /National Rail Conditions of Travel/);
  assert.match(sar, /within one month/);
  assert.match(sar, /UK data protection law/);
});

test('filters templates by category and search text', () => {
  const travelTemplates = filterTemplates({ category: 'Travel' });
  assert.deepEqual(travelTemplates.map((template) => template.id), [
    'rail-delay-compensation',
    'airline-accessibility-complaint'
  ]);

  const results = filterTemplates({ query: 'ombudsman council' });
  assert.deepEqual(results.map((template) => template.id), ['council-escalation']);
});

test('lists category metadata with counts', () => {
  const categories = getTemplateCategories();
  const travel = categories.find((category) => category.name === 'Travel');

  assert.deepEqual(categories.map((category) => category.name).sort(), [
    'Consumer',
    'Data protection',
    'Education',
    'Housing',
    'Money',
    'Public services',
    'Travel'
  ]);
  assert.equal(travel.count, 2);
});

test('builds template export metadata with a safe filename', () => {
  const metadata = buildTemplateExportMetadata('landlord-repair-notice', {
    organisation: 'Example Agent',
    item: 'Damp + broken heater'
  });

  assert.equal(metadata.mimeType, 'text/plain;charset=utf-8');
  assert.equal(metadata.filename, 'landlord-repair-notice-damp-broken-heater.txt');
  assert.match(metadata.title, /Landlord repair notice/);
});

test('normalizes favourite template ids and sorts favourites first', () => {
  const favourites = normalizeFavouriteTemplates([
    'rail-delay-compensation',
    'unknown-template',
    'refund-request',
    'refund-request'
  ]);
  assert.deepEqual(favourites, ['rail-delay-compensation', 'refund-request']);

  const sorted = sortTemplatesWithFavourites(filterTemplates({ category: 'Travel' }), favourites);
  assert.deepEqual(sorted.map((template) => template.id), [
    'rail-delay-compensation',
    'airline-accessibility-complaint'
  ]);
});

test('builds markdown export for a rendered template', () => {
  const markdown = buildMarkdownExport('subject-access-request', {
    organisation: 'Example Council',
    item: 'housing records',
    name: 'T. Resident'
  });

  assert.match(markdown, /^# Subject access request/);
  assert.match(markdown, /Dear Example Council/);
  assert.match(markdown, /Safety note/);
});

test('builds a combined markdown bundle for selected templates', () => {
  const bundle = buildTemplateBundle(['refund-request', 'subject-access-request', 'unknown-template'], {
    organisation: 'Example Council',
    trader: 'Example Shop',
    item: 'faulty kettle',
    name: 'T. Buyer'
  });

  assert.equal(bundle.count, 2);
  assert.match(bundle.content, /^# Open Access UK template pack/);
  assert.match(bundle.content, /## Refund request/);
  assert.match(bundle.content, /## Subject access request/);
  assert.match(bundle.content, /faulty kettle/);
  assert.match(bundle.content, /Safety notes/);
  assert.match(bundle.content, /not legal advice/i);
});

test('builds bundle export metadata with a safe filename', () => {
  const metadata = buildTemplateBundleMetadata(['refund-request', 'subject-access-request'], {
    organisation: 'Example Council / Housing Team'
  });

  assert.equal(metadata.mimeType, 'text/markdown;charset=utf-8');
  assert.equal(metadata.filename, 'open-access-uk-template-pack-example-council-housing-team.md');
  assert.equal(metadata.title, 'Template pack (2 templates)');
});

test('builds case packs with safety checklist and template bundle', () => {
  const pack = buildTemplateCasePack(['refund-request', 'subject-access-request'], {
    organisation: 'Example Council',
    trader: 'Example Shop',
    item: 'faulty kettle',
    name: 'T. Buyer'
  });

  assert.equal(pack.title, 'Template case pack');
  assert.match(pack.filename, /^open-access-uk-template-pack-/);
  assert.match(pack.markdown, /^# Template case pack/m);
  assert.match(pack.markdown, /## Before sending/);
  assert.match(pack.markdown, /Remove unnecessary account numbers/);
  assert.match(pack.markdown, /Current source notes/);
  assert.match(pack.markdown, /20 working days/);
  assert.match(pack.markdown, /## Templates/);
  assert.match(pack.markdown, /Refund request/);
});

test('builds a local action pack for selected legal templates', () => {
  const pack = buildTemplateLocalActionPack(['chargeback-bank-complaint', 'subject-access-request'], {
    organisation: 'Example Bank',
    item: 'disputed card payment',
    date: '1 June 2026'
  });

  assert.equal(pack.title, 'Local action pack');
  assert.equal(pack.templateCount, 2);
  assert.equal(pack.contextLabel, 'Chargeback or bank complaint + Subject access request');
  assert.ok(pack.evidence.some((item) => /receipts/i.test(item)));
  assert.ok(pack.evidence.some((item) => /identity checks/i.test(item)));
  assert.ok(pack.safety.some((item) => /full card numbers/i.test(item)));
  assert.ok(pack.nextSteps.some((item) => /calendar/i.test(item)));
  assert.ok(pack.escalation.some((item) => /Financial Ombudsman/i.test(item)));
  assert.match(pack.markdown, /^# Local action pack/m);
  assert.match(pack.markdown, /Example Bank/);
  assert.match(pack.markdown, /Nothing was sent to a server/);
});

test('exposes current source-backed legal template guidance', () => {
  assert.equal(currentGuidance.length, 4);
  assert.ok(currentGuidance.some((item) => item.title.includes('Consumer')));
  assert.ok(currentGuidance.some((item) => item.detail.includes('one month')));
  assert.ok(currentGuidance.every((item) => item.url.startsWith('https://')));
});

test('blank facts fall back to template defaults instead of rendering gaps', () => {
  const text = renderTemplate('refund-request', {
    trader: '   ',
    item: '',
    date: '',
    outcome: null,
    evidence: undefined,
    name: ''
  });

  assert.match(text, /^Dear the trader,/);
  assert.match(text, /about the item or service/);
  assert.match(text, /purchased or ordered on the purchase date/);
  assert.match(text, /I am asking for: a refund\./);
  assert.doesNotMatch(text, /Dear\s*,/);
});

test('search also matches the wording inside the letter body', () => {
  const section75 = filterTemplates({ query: 'section 75' }).map((template) => template.id);
  const delayRepay = filterTemplates({ query: 'delay repay' }).map((template) => template.id);
  const sar = filterTemplates({ query: 'uk data protection law' }).map((template) => template.id);

  assert.deepEqual(section75, ['chargeback-bank-complaint']);
  assert.deepEqual(delayRepay, ['rail-delay-compensation']);
  assert.deepEqual(sar, ['subject-access-request']);
});

test('ISO dates in the date field are rewritten to UK long form', () => {
  assert.equal(formatDateOrPeriod('2026-06-01'), '1 June 2026');
  assert.equal(formatDateOrPeriod('2024-02-29'), '29 February 2024');
  // Not a real date, so keep what the user typed rather than guessing.
  assert.equal(formatDateOrPeriod('2026-02-30'), '2026-02-30');
  assert.equal(formatDateOrPeriod('2026-13-01'), '2026-13-01');
  // Free-text periods stay untouched.
  assert.equal(formatDateOrPeriod('March 2026 to June 2026'), 'March 2026 to June 2026');
  assert.equal(formatDateOrPeriod('1 June 2026'), '1 June 2026');
  assert.equal(formatDateOrPeriod(''), '');
});

test('rendered templates rewrite an ISO date supplied by the form', () => {
  const text = renderTemplate('rail-delay-compensation', {
    organisation: 'Example Rail',
    item: 'London to York',
    date: '2026-06-01',
    amount: 'GBP 80',
    name: 'T. Passenger'
  });

  assert.match(text, /on 1 June 2026/);
  assert.doesNotMatch(text, /2026-06-01/);
});

test('every template renders with no facts at all', () => {
  for (const id of Object.keys(templateCatalogue)) {
    const text = renderTemplate(id, undefined);
    assert.ok(text.length > 200, `${id} rendered too little text`);
    assert.match(text, /Safety note:/, `${id} is missing its safety note`);
    assert.match(text, /not legal advice/i, `${id} is missing the disclaimer`);
    assert.ok(!text.includes('undefined'), `${id} leaked "undefined"`);
  }
});

test('unknown template ids raise a clear error', () => {
  assert.throws(() => renderTemplate('does-not-exist'), /Unknown template/);
  assert.throws(() => getTemplate('does-not-exist'), /Unknown template/);
});

test('template output is plain text, never HTML markup from user facts', () => {
  const text = renderTemplate('refund-request', {
    trader: '<img src=x onerror=alert(1)>',
    item: '<script>alert(1)</script> kettle',
    name: 'T. Buyer'
  });

  // The raw string is preserved verbatim; the UI assigns it via textContent,
  // so the payload is shown as text rather than executed.
  assert.ok(text.includes('<img src=x onerror=alert(1)>'));
  assert.doesNotMatch(text, /<script>[\s\S]*<\/script><\/script>/);
});
