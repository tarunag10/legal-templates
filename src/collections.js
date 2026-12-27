// Shared collection helpers for Open Access UK tools.
// Kept dependency-free so the static build can inline it.

const COLLECTIONS_KEY = 'open-access-uk:legal-templates:collections';

export function addToCollection(state, name, id) {
  const key = String(name ?? '').trim();
  const value = String(id ?? '').trim();
  if (!key || !value) return state || {};
  const base = state && typeof state === 'object' && !Array.isArray(state) ? state : {};
  const existing = Array.isArray(base[key]) ? base[key] : [];
  if (existing.includes(value)) return base;
  return { ...base, [key]: [...existing, value] };
}

export function removeFromCollection(state, name, id) {
  if (!state || !Array.isArray(state[name])) return state;
  const next = state[name].filter((x) => x !== id);
  const copy = { ...state };
  if (next.length) copy[name] = next;
  else delete copy[name];
  return copy;
}

export function serializeCollections(state) {
  return JSON.stringify(state || {});
}

export function parseCollections(value) {
  try {
    const parsed = JSON.parse(value || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean = {};
    for (const [name, ids] of Object.entries(parsed)) {
      const key = String(name).trim();
      if (!key) continue;
      if (Array.isArray(ids)) {
        const safe = [...new Set(ids.filter((x) => typeof x === 'string' && x.trim()))];
        if (safe.length) clean[key] = safe;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export { COLLECTIONS_KEY };
