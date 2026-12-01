// Every release gives the entry script a new hashed name, so comparing the script this page
// runs with the one in the latest index.html tells whether a newer release has been deployed.
const RELOADED_KEY = 'kv.updateReloadedFor';

/** The entry script's absolute URL in an HTML document, or null. */
export function entryFrom(html, baseUrl) {
  const src = new DOMParser().parseFromString(html, 'text/html')
    .querySelector('script[type="module"][src]')?.getAttribute('src');
  return src ? new URL(src, baseUrl).href : null;
}

export const runningEntry = (doc = globalThis.document) => doc?.querySelector('script[type="module"][src]')?.src ?? null;

/**
 * The entry script of the deployed release if it differs from the running one, else null.
 * `no-store` skips the browser's copy, which GitHub Pages lets it keep for ten minutes.
 */
export async function newerEntry({ fetchImpl = globalThis.fetch, base = import.meta.env.BASE_URL, current = runningEntry() } = {}) {
  if (!current) return null;
  const response = await fetchImpl(base, { cache: 'no-store' });
  if (!response.ok) return null;
  const next = entryFrom(await response.text(), response.url || new URL(base, globalThis.location?.href).href);
  return next && next !== current ? next : null;
}

/**
 * Reload into a newer release, at most once per release on its own: if the reload still
 * shows the old version (a cached page), the caller falls back to asking, not a reload loop.
 * `force` is for an explicit request from the learner.
 */
export function reloadInto(next, { force = false, storage = globalThis.sessionStorage, reload = () => globalThis.location.reload() } = {}) {
  try {
    if (!force && storage.getItem(RELOADED_KEY) === next) return false;
    storage.setItem(RELOADED_KEY, next);
  } catch {
    if (!force) return false;
  }
  reload();
  return true;
}

// Pages where a reload would throw away work in progress: practice and review sessions,
// timed tests, lesson practice, notebook re-tests, the manuscript-paper tool and the profile form.
export const isBusyRoute = (path) => /\/(practice|review|test|lesson|notebook|wongoji|welcome)(\/|$)/.test(path);
