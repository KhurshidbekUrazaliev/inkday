// Translations of data files are "overlays": the same shape as the English file, holding only the
// translated text. Arrays of records with an `id` or `slug` are keyed by it; other arrays go by
// position. A string missing from the overlay keeps its English text, and an overlay cannot add
// or remove anything, so answer keys, audio and numbers always come from the English file.
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const keyOf = (value) => (isRecord(value) ? value.id ?? value.slug : undefined);

export function overlay(base, patch) {
  if (patch === undefined || patch === null) return base;
  if (typeof base === 'string') return typeof patch === 'string' && patch.trim() ? patch : base;
  if (Array.isArray(base)) {
    if (Array.isArray(patch)) return base.map((item, i) => overlay(item, patch[i]));
    if (isRecord(patch)) return base.map((item) => overlay(item, patch[keyOf(item)]));
    return base;
  }
  if (isRecord(base) && isRecord(patch)) {
    const out = { ...base };
    for (const key of Object.keys(base)) if (key in patch) out[key] = overlay(base[key], patch[key]);
    return out;
  }
  return base;
}

/** Tests keep their questions in sections; their overlay lists items by id once, for all sections. */
export const overlayTest = (test, patch) =>
  patch ? overlay(test, { sections: test.sections.map(() => ({ items: patch.items ?? {} })) }) : test;
