import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { isBusyRoute, newerEntry, reloadInto } from '../lib/appUpdate.js';
import { t } from '../i18n/index.js';

const CHECK_EVERY = 30 * 60_000;
const MIN_GAP = 60_000;

/**
 * Keeps the app on the latest release. It checks when the app opens, when it comes back to the
 * foreground and every half hour. A newer release loads straight away when the app is reopened on
 * a page with nothing in progress; otherwise it loads with the next page change, and a notice
 * offers to load it now.
 */
export function AppUpdate({ enabled = import.meta.env.PROD, check = newerEntry, reload = reloadInto }) {
  const { pathname } = useLocation();
  const [next, setNext] = useState(null);
  const busy = useRef(isBusyRoute(pathname));
  const shownPath = useRef(pathname);
  busy.current = isBusyRoute(pathname);

  useEffect(() => {
    if (!enabled) return undefined;
    let last = 0;
    let stopped = false;
    async function look(opened) {
      if (stopped || !navigator.onLine || Date.now() - last < MIN_GAP) return;
      last = Date.now();
      let found = null;
      try {
        found = await check();
      } catch {
        return; // Offline or the site is unreachable: try again later.
      }
      if (!found || stopped) return;
      if (opened && !busy.current && reload(found)) return;
      setNext(found);
    }
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {});
      look(true);
    };
    const first = setTimeout(() => look(true), 3000);
    const timer = setInterval(() => document.visibilityState === 'visible' && look(false), CHECK_EVERY);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onVisible);
    return () => {
      stopped = true;
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onVisible);
    };
  }, [enabled, check, reload]);

  // Moving to another page leaves nothing behind, so the waiting release loads then.
  useEffect(() => {
    if (next && pathname !== shownPath.current) reload(next);
    shownPath.current = pathname;
  }, [pathname, next, reload]);

  return (
    <div className="update-note-region" role="status">
      {next && (
        <div className="update-note card">
          <p>{t('A new version of Inkday is ready. It loads when you open another page.')}</p>
          <button type="button" className="btn btn--sm btn--accent" onClick={() => reload(next, { force: true })}>{t('Load it now')}</button>
        </div>
      )}
    </div>
  );
}
