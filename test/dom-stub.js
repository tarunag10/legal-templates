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
    querySelectorAll(selector) {
      // Minimal support for the two selectors the bundle code uses.
      const wantsName = /\[name="([^"]+)"\]/.exec(selector)?.[1];
      const checkedOnly = selector.includes(':checked');
      const found = [];
      const visit = (node) => {
        if (node.tagName === 'INPUT' && wantsName && node.name === wantsName) {
          if (!checkedOnly || node.checked) found.push(node);
        }
        for (const child of node.children ?? []) visit(child);
      };
      for (const child of element.children) visit(child);
      // A static, iterable NodeList-like snapshot, intentionally without Array methods.
      return Object.assign(Object.create({
        item(index) { return this[index] ?? null; },
        forEach(callback, thisArg) { Array.prototype.forEach.call(this, callback, thisArg); },
        [Symbol.iterator]: Array.prototype[Symbol.iterator],
      }), found, { length: found.length });
    },
    select() {
      element.selected = true;
    },
    remove() {
      element.removed = true;
    },
    click() {
      element.clicked = true;
    },
  };
  return element;
}

export function installDom({ prefersDark = false, storage = {}, formValues = {}, clipboard = null, storageFails = false } = {}) {
  const elements = new Map();
  const store = new Map(Object.entries(storage));
  const copied = [];

  const query = (selector) => {
    if (!elements.has(selector)) elements.set(selector, makeElement('div'));
    return elements.get(selector);
  };

  // Defaults a real browser would give the controls once the options are rendered.
  query('#category').value = 'All';
  query('#showFavourites').checked = false;

  const documentElement = makeElement('html');
  const body = makeElement('body');
  body.append = (...nodes) => {
    body.children.push(...nodes);
    body.appended = [...(body.appended ?? []), ...nodes];
  };

  let fallbackCopyWorks = true;

  globalThis.document = {
    documentElement,
    body,
    querySelector: query,
    createElement: (tag) => makeElement(tag),
    createTextNode: (text) => ({ text }),
    execCommand: (command) => {
      if (command !== 'copy') return false;
      const area = body.appended?.at(-1);
      if (area) copied.push(area.value);
      return fallbackCopyWorks;
    },
  };

  const localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => {
      if (storageFails) throw new Error('QuotaExceededError');
      store.set(key, String(value));
    },
    removeItem: (key) => store.delete(key),
  };

  globalThis.localStorage = localStorage;
  globalThis.window = {
    localStorage,
    matchMedia: () => ({ matches: prefersDark }),
    print() {},
  };
  const clipboardImpl = clipboard
    ? {
        writeText: async (text) => {
          if (clipboard === 'reject') throw new Error('NotAllowedError');
          copied.push(text);
        },
      }
    : undefined;
  // Node exposes a read-only global `navigator`; redefine it for the stub.
  Object.defineProperty(globalThis, 'navigator', {
    value: clipboardImpl ? { clipboard: clipboardImpl } : {},
    configurable: true,
    writable: true,
  });
  globalThis.FormData = class {
    entries() {
      return Object.entries(formValues);
    }
  };

  return {
    elements,
    query,
    storage: store,
    documentElement,
    body,
    copied,
    setFallbackCopyWorks: (value) => {
      fallbackCopyWorks = value;
    },
  };
}

/** Import the bundle fresh, so its top-level code runs again against the current stubs. */
export async function loadApp(version) {
  await import(`../src/app.js?${version}`);
}
