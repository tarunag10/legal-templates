// Deterministic eval runner for the legal template catalogue.
// Reads evals/cases/content-invariants.json and asserts the catalogue still
// satisfies its content, disclaimer, provenance and formatting invariants.
// No network, no LLM calls, no dependencies.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  buildMarkdownExport,
  buildTemplateBundle,
  buildTemplateExportMetadata,
  currentGuidance,
  formatDateOrPeriod,
  getTemplate,
  renderTemplate,
  templateCatalogue
} from '../src/templates.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const caseFile = path.join(here, 'cases', 'content-invariants.json');
const spec = JSON.parse(fs.readFileSync(caseFile, 'utf8'));

const results = [];
function check(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (error) {
    results.push({ name, ok: false, error: error.message });
  }
}

const sampleFacts = {
  organisation: 'Example Org',
  trader: 'Example Shop',
  property: '12 Example Street',
  item: 'faulty kettle',
  date: '2026-06-01',
  amount: 'GBP 49.99',
  outcome: 'a refund',
  evidence: 'I can provide the receipt',
  name: 'T. Buyer'
};

check('catalogue exposes every evaluated template', () => {
  for (const id of Object.keys(spec.templates)) {
    assert.ok(templateCatalogue[id], `missing template: ${id}`);
  }
});

for (const [id, expectations] of Object.entries(spec.templates)) {
  check(`${id}: renders required wording`, () => {
    const text = renderTemplate(id, {});
    for (const needle of expectations.mustContain) {
      assert.ok(text.includes(needle), `${id} output is missing "${needle}"`);
    }
  });

  check(`${id}: carries the not-legal-advice notice`, () => {
    const text = renderTemplate(id, sampleFacts);
    assert.match(text, new RegExp(spec.disclaimer, 'i'));
    assert.ok(getTemplate(id).safety, `${id} has no safety note`);
  });

  check(`${id}: category matches the published catalogue`, () => {
    assert.equal(getTemplate(id).category, expectations.category);
  });

  check(`${id}: renders cleanly with fully populated facts`, () => {
    const text = renderTemplate(id, sampleFacts);
    for (const token of spec.forbiddenInOutput) {
      assert.ok(!text.includes(token), `${id} output contains "${token}"`);
    }
    assert.match(text, /1 June 2026/, `${id} did not normalise an ISO date`);
    assert.ok(!/\bDear\s*[,\n]/.test(text), `${id} rendered an empty addressee`);
    assert.ok(!/:\s*\./.test(text), `${id} rendered an empty slot`);
  });

  check(`${id}: export filename is safe and lowercase`, () => {
    const metadata = buildTemplateExportMetadata(id, sampleFacts);
    assert.match(metadata.filename, new RegExp(spec.filenamePattern));
    assert.ok(!metadata.filename.includes('..'));
  });

  check(`${id}: markdown export stays self-contained`, () => {
    const markdown = buildMarkdownExport(id, sampleFacts);
    assert.match(markdown, /^# /);
    assert.match(markdown, /Safety note/);
    assert.match(markdown, /not legal advice/i);
  });
}

check('guidance sources use https and known official hosts', () => {
  assert.ok(currentGuidance.length >= spec.guidance.minCount);
  for (const item of currentGuidance) {
    assert.match(item.url, /^https:\/\//, `insecure source: ${item.url}`);
    const host = new URL(item.url).hostname;
    assert.ok(
      spec.guidance.requireKnownHosts.some((known) => host === known || host.endsWith(`.${known}`)),
      `unexpected guidance host: ${host}`
    );
  }
});

check('every declared template field appears in its rendered letter', () => {
  const facts = {
    trader: 'TRADERX', organisation: 'ORGX', property: 'PROPX', item: 'ITEMX',
    date: '1 June 2026', amount: 'AMOUNTX', outcome: 'OUTCOMEX',
    evidence: 'EVIDX', name: 'NAMEX'
  };
  for (const [id, template] of Object.entries(templateCatalogue)) {
    const text = renderTemplate(id, facts);
    for (const field of template.fields) {
      assert.ok(text.includes(facts[field]), `${id} declares "${field}" but never uses it`);
    }
  }
});

check('date formatting matches the recorded cases', () => {
  for (const { input, expected } of spec.dateCases) {
    assert.equal(formatDateOrPeriod(input), expected, `bad formatting for ${input}`);
  }
});

check('bundles never emit placeholder artefacts', () => {
  const ids = Object.keys(spec.templates);
  for (const format of ['text', 'markdown']) {
    const bundle = buildTemplateBundle(ids, sampleFacts, { format });
    assert.equal(bundle.count, ids.length);
    for (const token of spec.forbiddenInOutput) {
      assert.ok(!bundle.content.includes(token), `bundle contains "${token}"`);
    }
  }
});

const failed = results.filter((result) => !result.ok);
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ total: results.length, failed: failed.length, results }, null, 2));
}

if (failed.length) {
  for (const failure of failed) console.error(`FAIL ${failure.name}: ${failure.error}`);
  console.error(`${failed.length} of ${results.length} eval checks failed`);
  process.exit(1);
}

console.log(`All ${results.length} template eval checks passed`);
