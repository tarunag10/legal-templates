// Legal Templates UK — browser-only template generator.
// All state stays in localStorage; nothing is sent to a server.
import { initTheme } from './theme.js';
import {
  COLLECTIONS_KEY,
  addToCollection,
  serializeCollections,
  parseCollections
} from './collections.js';
import {
  currentGuidance,
  templateCatalogue,
  getTemplate,
  renderTemplate,
  filterTemplates,
  getTemplateCategories,
  buildTemplateExportMetadata,
  normalizeFavouriteTemplates,
  sortTemplatesWithFavourites,
  buildMarkdownExport,
  buildTemplateBundle,
  buildTemplateBundleMetadata,
  buildTemplateCasePack,
  buildTemplateLocalActionPack
} from './templates.js';

const form = document.querySelector('form');
const output = document.querySelector('#output');
const templateSelect = document.querySelector('#template');
const categorySelect = document.querySelector('#category');
const searchInput = document.querySelector('#search');
const templateSummary = document.querySelector('#template-summary');
const resultCount = document.querySelector('#result-count');
const status = document.querySelector('#status');
const copyButton = document.querySelector('#copyTemplate');
const downloadButton = document.querySelector('#downloadTemplate');
const downloadMarkdownButton = document.querySelector('#downloadMarkdown');
const copyBundleButton = document.querySelector('#copyBundle');
const copyCasePackButton = document.querySelector('#copyCasePack');
const copyLocalActionPackButton = document.querySelector('#copyLocalActionPack');
const downloadBundleMarkdownButton = document.querySelector('#downloadBundleMarkdown');
const downloadBundleTextButton = document.querySelector('#downloadBundleText');
const favouriteButton = document.querySelector('#favouriteTemplate');
const selectFavouritesButton = document.querySelector('#selectFavourites');
const showFavourites = document.querySelector('#showFavourites');
const bundleOptions = document.querySelector('#bundle-options');
const bundleSelectionCount = document.querySelector('#bundle-selection-count');
const catalogueCards = document.querySelector('#catalogue-cards');
const currentGuidanceMount = document.querySelector('#current-guidance');
const favouritesKey = 'open-access-uk:legal-templates:favourites';
let selectedBundle = null;

function getFavourites() {
  try {
    return normalizeFavouriteTemplates(JSON.parse(localStorage.getItem(favouritesKey) || '[]'));
  } catch {
    return [];
  }
}

function setFavourites(ids) {
  try {
    localStorage.setItem(favouritesKey, JSON.stringify(normalizeFavouriteTemplates(ids)));
    return true;
  } catch {
    return false;
  }
}

function option(value, label) {
  const element = document.createElement('option');
  element.value = value;
  element.textContent = label;
  return element;
}

function populateCategories() {
  categorySelect.replaceChildren(
    option('All', 'All categories'),
    ...getTemplateCategories().map((category) => option(category.name, `${category.name} (${category.count})`))
  );
}

function populateTemplates(selectedId = templateSelect.value) {
  const favourites = getFavourites();
  const filtered = filterTemplates({ category: categorySelect.value, query: searchInput.value });
  const templates = showFavourites.checked
    ? sortTemplatesWithFavourites(filtered, favourites)
    : filtered;
  templateSelect.replaceChildren(
    ...templates.map((template) => option(template.id, favourites.includes(template.id) ? `★ ${template.title}` : template.title))
  );
  if (templates.some((template) => template.id === selectedId)) {
    templateSelect.value = selectedId;
  }
  if (!templateSelect.value && templates[0]) {
    templateSelect.value = templates[0].id;
  }
  resultCount.textContent = `${templates.length} of ${Object.keys(templateCatalogue).length} templates shown.`;
  renderCatalogue(templates, favourites);
  renderBundleOptions(templates, favourites);
}

function renderCatalogue(templates, favourites = []) {
  catalogueCards.replaceChildren(
    ...templates.map((template) => {
      const card = document.createElement('article');
      card.className = 'card';
      const heading = document.createElement('h3');
      heading.textContent = template.title;
      const category = document.createElement('p');
      category.className = 'tag';
      category.textContent = favourites.includes(template.id) ? `★ ${template.category}` : template.category;
      const summary = document.createElement('p');
      summary.textContent = template.summary;
      card.append(heading, category, summary);
      return card;
    })
  );
}

function renderBundleOptions(templates, favourites = []) {
  // Keep selections even while their checkboxes are hidden by a filter.
  if (selectedBundle === null) selectedBundle = new Set(favourites);
  else syncBundleSelection();
  const selected = selectedBundle;

  bundleSelectionCount.textContent = `${selected.size} templates selected for the pack, including selections hidden by filters.`;
  bundleOptions.replaceChildren(
    ...templates.map((template) => {
      const label = document.createElement('label');
      label.className = 'checkbox-row';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.name = 'bundleTemplate';
      input.value = template.id;
      input.checked = selected.has(template.id);
      label.append(input, document.createTextNode(` ${template.title}`));
      return label;
    })
  );
}

function renderCurrentGuidance() {
  currentGuidanceMount.replaceChildren(
    ...currentGuidance.map((item) => {
      const card = document.createElement('article');
      card.className = 'card';
      const heading = document.createElement('h3');
      heading.textContent = item.title;
      const detail = document.createElement('p');
      detail.textContent = item.detail;
      const link = document.createElement('a');
      link.href = item.url;
      link.rel = 'noreferrer';
      link.textContent = item.source;
      card.append(heading, detail, link);
      return card;
    })
  );
}

function values() {
  return Object.fromEntries(new FormData(form).entries());
}

function update() {
  const data = values();
  if (!data.template) {
    templateSummary.textContent = 'No templates match the current filter.';
    output.textContent = '';
    return;
  }
  const template = getTemplate(data.template);
  templateSummary.textContent = `${template.category}: ${template.summary} ${template.safety}`;
  output.textContent = renderTemplate(data.template, data);
}

async function copyText(text, okMessage, failMessage) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      status.textContent = okMessage;
      return true;
    }
  } catch {
    /* fall through to the legacy path below */
  }
  // Fallback for insecure contexts or when the Clipboard API is blocked.
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.className = 'sr-only clipboard-fallback';
    document.body?.append(area);
    area.select?.();
    const ok = typeof document.execCommand === 'function' && document.execCommand('copy') !== false;
    area.remove?.();
    if (ok) {
      status.textContent = okMessage;
      return true;
    }
  } catch {
    /* fall through to the error message */
  }
  status.textContent = failMessage;
  return false;
}

async function copyTemplate() {
  await copyText(
    output.textContent,
    'Template copied locally. Nothing was sent to a server.',
    'Copy failed. You can still select and copy the preview manually.'
  );
}

function download(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  // Firefox ignores click() on a detached anchor, and revoking the object URL
  // synchronously can cancel the download, so attach it and revoke afterwards.
  document.body?.append(link);
  link.click();
  link.remove?.();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadTemplate() {
  const data = values();
  if (!data.template) {
    status.textContent = 'Choose a template before downloading.';
    return;
  }
  const metadata = buildTemplateExportMetadata(data.template, data);
  download(metadata.filename, renderTemplate(data.template, data), metadata.mimeType);
  status.textContent = `Downloaded ${metadata.filename}. Nothing was sent to a server.`;
}

function downloadMarkdown() {
  const data = values();
  if (!data.template) {
    status.textContent = 'Choose a template before downloading.';
    return;
  }
  const metadata = buildTemplateExportMetadata(data.template, data);
  const filename = metadata.filename.replace(/\.txt$/, '.md');
  download(filename, buildMarkdownExport(data.template, data), 'text/markdown;charset=utf-8');
  status.textContent = `Downloaded ${filename}. Nothing was sent to a server.`;
}

function syncBundleSelection() {
  for (const input of bundleOptions.querySelectorAll('input[name="bundleTemplate"]')) {
    if (input.checked) selectedBundle.add(input.value);
    else selectedBundle.delete(input.value);
  }
  bundleSelectionCount.textContent = `${selectedBundle.size} templates selected for the pack, including selections hidden by filters.`;
}

function selectedBundleIds() {
  syncBundleSelection();
  return Object.keys(templateCatalogue).filter((id) => selectedBundle.has(id));
}

function buildBundle(format = 'markdown') {
  const ids = selectedBundleIds();
  if (ids.length === 0) {
    status.textContent = 'Choose at least one template for the pack.';
    return null;
  }
  return {
    bundle: buildTemplateBundle(ids, values(), { format }),
    metadata: buildTemplateBundleMetadata(ids, values(), { format })
  };
}

async function copyBundle() {
  const result = buildBundle('text');
  if (!result) return;
  await copyText(
    result.bundle.content,
    `Copied ${result.metadata.title.toLowerCase()} locally. Nothing was sent to a server.`,
    'Copy failed. You can still download the pack or copy each preview manually.'
  );
}

async function copyCasePack() {
  const ids = selectedBundleIds();
  if (ids.length === 0) {
    status.textContent = 'Choose at least one template for the case pack.';
    return;
  }
  await copyText(
    buildTemplateCasePack(ids, values()).markdown,
    'Case pack copied locally. Nothing was sent to a server.',
    'Copy failed. You can still download the pack or copy each preview manually.'
  );
}

async function copyLocalActionPack() {
  const ids = selectedBundleIds();
  const actionIds = ids.length > 0 ? ids : [values().template];
  await copyText(
    buildTemplateLocalActionPack(actionIds, values()).markdown,
    'Local action pack copied locally. Nothing was sent to a server.',
    'Copy failed. You can still download the pack or copy each preview manually.'
  );
}

function downloadBundle(format = 'markdown') {
  const result = buildBundle(format);
  if (!result) return;
  download(result.metadata.filename, result.bundle.content, result.metadata.mimeType);
  status.textContent = `Downloaded ${result.metadata.filename}. Nothing was sent to a server.`;
}

function selectFavouriteTemplates() {
  const favourites = getFavourites();
  selectedBundle = new Set(favourites);
  const boxes = bundleOptions.querySelectorAll('input[name="bundleTemplate"]');
  for (const box of boxes) {
    box.checked = favourites.includes(box.value);
  }
  syncBundleSelection();
  status.textContent = favourites.length > 0 ? 'Selected local favourites for the pack.' : 'No local favourites saved yet.';
}

function toggleFavourite() {
  const data = values();
  if (!data.template) {
    status.textContent = 'Choose a template before saving a favourite.';
    return;
  }
  const favourites = getFavourites();
  const next = favourites.includes(data.template)
    ? favourites.filter((id) => id !== data.template)
    : [...favourites, data.template];
  if (!setFavourites(next)) {
    status.textContent = 'Favourites could not be saved in this browser (storage is unavailable).';
    return;
  }
  populateTemplates(data.template);
  update();
  status.textContent = next.includes(data.template) ? 'Template saved as a local favourite.' : 'Template removed from local favourites.';
}

populateCategories();
populateTemplates('refund-request');
templateSelect.value = 'refund-request';
form.addEventListener('input', (event) => {
  if (event.target.name === 'bundleTemplate') syncBundleSelection();
  if (event.target === categorySelect || event.target === searchInput) {
    populateTemplates();
  }
  update();
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  copyTemplate();
});
copyButton.addEventListener('click', copyTemplate);
downloadButton.addEventListener('click', downloadTemplate);
downloadMarkdownButton.addEventListener('click', downloadMarkdown);
copyBundleButton.addEventListener('click', copyBundle);
copyCasePackButton.addEventListener('click', copyCasePack);
copyLocalActionPackButton.addEventListener('click', copyLocalActionPack);
downloadBundleMarkdownButton.addEventListener('click', () => downloadBundle('markdown'));
downloadBundleTextButton.addEventListener('click', () => downloadBundle('text'));
favouriteButton.addEventListener('click', toggleFavourite);
selectFavouritesButton.addEventListener('click', selectFavouriteTemplates);
showFavourites.addEventListener('change', () => {
  populateTemplates();
  update();
});
update();
renderCurrentGuidance();

initTheme('#theme-toggle');

const collectionNameInput = document.querySelector('#collectionName');
const addToCollectionBtn = document.querySelector('#addToCollection');
const collectionsMount = document.querySelector('#collections');

function loadCollections() {
  try {
    return parseCollections(localStorage.getItem(COLLECTIONS_KEY));
  } catch {
    return {};
  }
}

function saveCollections(state) {
  try {
    localStorage.setItem(COLLECTIONS_KEY, serializeCollections(state));
  } catch {
    /* private mode */
  }
}

function renderCollections() {
  if (!collectionsMount) return;
  const state = loadCollections();
  const names = Object.keys(state);
  if (!names.length) {
    collectionsMount.replaceChildren();
    return;
  }
  collectionsMount.replaceChildren(
    ...names.map((name) => {
      const card = document.createElement('article');
      card.className = 'card';
      const h3 = document.createElement('h3');
      h3.textContent = name;
      const p = document.createElement('p');
      p.textContent = `${state[name].length} template(s): ${state[name].join(', ')}`;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'secondary';
      remove.textContent = 'Remove collection';
      remove.addEventListener('click', () => {
        const next = { ...loadCollections() };
        delete next[name];
        saveCollections(next);
        renderCollections();
        status.textContent = `Removed collection "${name}" from this browser.`;
      });
      card.append(h3, p, remove);
      return card;
    })
  );
}

addToCollectionBtn?.addEventListener('click', () => {
  const name = collectionNameInput?.value?.trim();
  const id = values().template;
  if (!name || !id) {
    status.textContent = 'Enter a collection name and choose a template first.';
    return;
  }
  saveCollections(addToCollection(loadCollections(), name, id));
  renderCollections();
  status.textContent = `Added "${id}" to collection "${name}" locally.`;
});

renderCollections();

document.querySelector('#printTemplate')?.addEventListener('click', () => window.print());

const navToggle = document.querySelector('.nav-toggle');
const primaryNav = document.querySelector('#primary-nav');
navToggle?.addEventListener('click', () => {
  const open = navToggle.getAttribute('aria-expanded') !== 'true';
  navToggle.setAttribute('aria-expanded', String(open));
  primaryNav?.classList.toggle('is-open', open);
});