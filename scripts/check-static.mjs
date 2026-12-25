import fs from 'node:fs';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const html = fs.readFileSync('index.html', 'utf8');
const failures = [];

if (!html.includes('<main')) failures.push('Missing <main landmark');
if (!html.includes('<label') && !html.includes('aria-label') && !html.includes('aria-labelledby')) {
  failures.push('Missing accessible labelling marker');
}
if (!html.includes('aria-')) failures.push('Missing ARIA marker for dynamic UI');

// Every element id the bundled script looks up must exist in the page, and no id should repeat.
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
const idCounts = new Map();
for (const id of ids) idCounts.set(id, (idCounts.get(id) ?? 0) + 1);
for (const [id, count] of idCounts) {
  if (count > 1) failures.push(`Duplicate id="${id}" in index.html`);
}
const idSet = new Set(ids);

const scriptPath = resolve('src/app.js');
if (existsSync(scriptPath)) {
  const js = fs.readFileSync(scriptPath, 'utf8');
  const selectors = new Set([...js.matchAll(/querySelector\('#([^']+)'\)/g)].map((m) => m[1]));
  for (const selector of selectors) {
    if (!idSet.has(selector)) {
      failures.push(`src/app.js looks up #${selector} but index.html has no such id`);
    }
  }

  // The bundle must stay self-contained: no un-inlined relative imports from shared modules.
  if (/^\s*import\s+/m.test(js)) failures.push('src/app.js still has a bare import statement');
}

// Local scripts and styles referenced by the page must exist on disk.
const assets = [...html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+)"/g)]
  .map((match) => match[1])
  .filter((url) => !/^(?:https?:)?\/\//.test(url) && !url.startsWith('data:'));
for (const asset of assets) {
  if (!existsSync(resolve(asset))) failures.push(`index.html references missing asset: ${asset}`);
}

if (failures.length) {
  for (const failure of failures) console.error(failure);
  process.exit(1);
}

console.log(
  `Static checks passed (${idSet.size} ids, ${assets.length} local assets, bundle scanned)`,
);
