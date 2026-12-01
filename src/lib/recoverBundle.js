import { newerEntry, reloadInto } from './appUpdate.js';

// Kept bundles cover the previous release. A much older tab verifies a new entry
// is available before recovering a missing dynamic import by reloading its route.
export function installBundleRecovery() {
  let checking = false;
  window.addEventListener('vite:preloadError', async () => {
    if (checking || !navigator.onLine) return;
    checking = true;
    try {
      const next = await newerEntry();
      if (next) reloadInto(next);
    } catch {
      // Keep the current route if connectivity or browser storage is unavailable.
    } finally {
      checking = false;
    }
  });
}
