import fs from 'node:fs';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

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

// The CSP in vercel.json forbids inline scripts/styles and inline event handlers,
// so the page must not rely on any of them.
if (/\son[a-z]+\s*=\s*["']/i.test(html)) {
  failures.push('index.html uses an inline event handler, which the Content-Security-Policy blocks');
}
if (/<style\b/i.test(html) || /\sstyle\s*=\s*["']/i.test(html)) {
  failures.push('index.html uses inline CSS, which the Content-Security-Policy blocks');
}
if (/<script(?![^>]*\bsrc=)[^>]*>/i.test(html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/gi, ''))) {
  failures.push('index.html has an inline executable <script>, which the Content-Security-Policy blocks');
}

const scriptPath = resolve('src/app.js');
if (existsSync(scriptPath)) {
  const js = fs.readFileSync(scriptPath, 'utf8');
  const selectors = new Set([...js.matchAll(/querySelector\('#([^']+)'\)/g)].map((m) => m[1]));
  for (const selector of selectors) {
    if (!idSet.has(selector)) {
      failures.push(`src/app.js looks up #${selector} but index.html has no such id`);
    }
  }

  // Relative imports are fine (the browser loads them as ES modules), but every one
  // must resolve on disk or the page breaks at runtime.
  const importRegex = /\bimport\s+(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g;
  let match;
  while ((match = importRegex.exec(js)) !== null) {
    const specifier = match[1];
    if (specifier.startsWith('node:') || specifier.startsWith('http')) continue;
    if (!specifier.startsWith('.')) {
      failures.push(`src/app.js imports bare specifier "${specifier}" that a browser cannot resolve`);
      continue;
    }
    const target = resolve(dirname(scriptPath), specifier);
    if (!existsSync(target)) {
      failures.push(`src/app.js imports missing module: ${specifier}`);
    }
  }

  if (/document\.write\s*\(|\.innerHTML\s*=|\.outerHTML\s*=/.test(js)) {
    failures.push('src/app.js writes HTML strings (document.write/innerHTML); textContent only');
  }
}

// The template catalogue must keep its "not legal advice" notice visible in the UI.
if (!/not legal advice/i.test(html)) {
  failures.push('index.html is missing the "not legal advice" disclaimer');
}
const templatesPath = resolve('src/templates.js');
if (existsSync(templatesPath)) {
  const templates = fs.readFileSync(templatesPath, 'utf8');
  if (!/not legal advice/i.test(templates)) {
    failures.push('src/templates.js is missing the shared "not legal advice" safety note');
  }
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
  `Static checks passed (${idSet.size} ids, ${assets.length} local assets, CSP-safe markup, disclaimer present)`,
);
