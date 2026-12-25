// Minimal DOM stub so the generated browser bundle (src/app.js) can be exercised in node:test.
// Only the members the bundle touches are implemented; nothing here is a browser.

export function makeElement(tag = 'div') {
  const element = {
    tagName: tag.toUpperCase(),
    children: [],
    listeners: new Map(),
    attributes: new Map(),
    replaced: [],
    value: '',
    checked: false,
    className: '',
    href: '',
    download: '',
    rel: '',
    type: '',
    name: '',
    textContent: '',
    addEventListener(type, handler) {
      const handlers = element.listeners.get(type) ?? [];
      handlers.push(handler);
      element.listeners.set(type, handlers);
    },
    dispatch(type, event = {}) {
      for (const handler of element.listeners.get(type) ?? []) handler(event);
    },
    append(...nodes) {
      element.children.push(...nodes);
    },
    replaceChildren(...nodes) {
      element.replaced = nodes;
      element.children = [...nodes];
    },
    setAttribute(key, value) {
      element.attributes.set(key, String(value));
    },
    getAttribute(key) {
      return element.attributes.get(key) ?? null;
    },
    classList: { toggle() {} },
    querySelectorAll() {
      return [];
    },
    click() {
      element.clicked = true;
    },
  };
  return element;
}

export function installDom({ prefersDark = false, storage = {}, formValues = {} } = {}) {
  const elements = new Map();
  const store = new Map(Object.entries(storage));

  const query = (selector) => {
    if (!elements.has(selector)) elements.set(selector, makeElement('div'));
    return elements.get(selector);
  };

  // Defaults a real browser would give the controls once the options are rendered.
  query('#category').value = 'All';
  query('#showFavourites').checked = false;

  const documentElement = makeElement('html');

  globalThis.document = {
    documentElement,
    querySelector: query,
    createElement: (tag) => makeElement(tag),
    createTextNode: (text) => ({ text }),
  };

  const localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  };

  globalThis.localStorage = localStorage;
  globalThis.window = {
    localStorage,
    matchMedia: () => ({ matches: prefersDark }),
    print() {},
  };
  globalThis.FormData = class {
    entries() {
      return Object.entries(formValues);
    }
  };

  return { elements, query, storage: store, documentElement };
}

/** Import the bundle fresh, so its top-level code runs again against the current stubs. */
export async function loadApp(version) {
  await import(`../src/app.js?${version}`);
}
