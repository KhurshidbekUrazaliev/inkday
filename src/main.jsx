import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import './styles/base.css';
import { installBundleRecovery } from './lib/recoverBundle.js';
import { UZBEK_LIVE, localeInfo, preferredLocaleRedirect } from './i18n/index.js';
import { Layout } from './App.jsx';
import Home from './pages/Home.jsx';
import Day from './pages/Day.jsx';
import Practice from './pages/Practice.jsx';
import Review from './pages/Review.jsx';
import Course from './pages/Course.jsx';
import Progress from './pages/Progress.jsx';
import Letters from './pages/Letters.jsx';
import Welcome from './pages/Welcome.jsx';
import { Privacy, Terms } from './pages/Legal.jsx';
import Install from './pages/Install.jsx';
import NotFound from './pages/NotFound.jsx';

// Opening the app at its start address goes to the interface language chosen before.
const redirect = UZBEK_LIVE ? preferredLocaleRedirect(location.pathname) : null;
if (redirect) location.replace(redirect + location.search + location.hash);
document.documentElement.lang = localeInfo().id;

installBundleRecovery();

// Korean keeps the original URLs; the Arabic course repeats them under /ar.
// Course pages carry the course as a key, so switching language builds the page afresh
// instead of reusing state from the other course (Review keeps a snapshot of due words).
// The sign-in page is shared on purpose: switching there keeps what the visitor typed.
const coursePages = (prefix) => {
  const key = prefix || 'ko';
  return [
    { path: prefix || '/', element: <Home key={key} /> },
    { path: `${prefix}/day/:n`, element: <Day key={key} /> },
    { path: `${prefix}/course`, element: <Course key={key} /> },
    { path: `${prefix}/review`, element: <Review key={key} /> },
    { path: `${prefix}/progress`, element: <Progress key={key} /> },
    { path: `${prefix}/letters`, element: <Letters key={key} /> },
    { path: `${prefix}/welcome`, element: <Welcome /> },
  ];
};

// The TOPIK section (Korean course) loads only when one of its pages is opened.
const topik = (load) => async () => {
  const [page, metadata] = await Promise.all([load(), import('./lib/pageMetadata.js')]);
  return { Component: page.default, handle: { getMetadata: metadata.pageMetadata } };
};
const TOPIK_PAGES = [
  { path: '/topik', lazy: topik(() => import('./topik/Hub.jsx')) },
  { path: '/topik/guide', lazy: topik(() => import('./topik/Guide.jsx')) },
  { path: '/topik/tests', lazy: topik(() => import('./topik/Tests.jsx')) },
  { path: '/topik/notebook', lazy: topik(() => import('./topik/Notebook.jsx')) },
  { path: '/topik/plan', lazy: topik(() => import('./topik/Plan.jsx')) },
  { path: '/topik/resources', lazy: topik(() => import('./topik/Resources.jsx')) },
  { path: '/topik/wongoji', lazy: topik(() => import('./topik/WongojiPage.jsx')) },
  { path: '/topik/lesson/:slug', lazy: topik(() => import('./topik/Lesson.jsx')) },
  { path: '/topik/:skill', lazy: topik(() => import('./topik/Track.jsx')) },
];

const router = createBrowserRouter(
  [
    {
      element: <Layout />,
      children: [
        ...coursePages(''),
        ...coursePages('/ar'),
        ...TOPIK_PAGES,
        { path: '/install', element: <Install /> },
        { path: '/privacy', element: <Privacy /> },
        { path: '/terms', element: <Terms /> },
        { path: '*', element: <NotFound /> },
      ],
    },
    {
      element: <Layout bare />,
      children: [
        { path: '/day/:n/practice/:mode', element: <Practice key="ko" /> },
        { path: '/ar/day/:n/practice/:mode', element: <Practice key="ar" /> },
        { path: '/topik/test/:slug', lazy: topik(() => import('./topik/TestRun.jsx')) },
      ],
    },
  ],
  // Uzbek pages run the same routes under /uz, so every link inside them stays in Uzbek.
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') + localeInfo().prefix },
);

// PageHead takes ownership of the prerendered metadata on startup.
document.head.querySelectorAll('title, meta[name="description"], [data-route-head]').forEach(el => el.remove());

if (!redirect) createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);

// Offline support and installability: the service worker is written by scripts/postbuild.js.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  if (!navigator.serviceWorker.controller && 'PerformanceObserver' in window) {
    // Requests made before the first worker takes control bypass its fetch handler.
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      const worker = navigator.serviceWorker.controller;
      if (!worker) return;
      const controlledAt = performance.now();
      const assetBase = new URL(import.meta.env.BASE_URL + 'assets/', location.origin).href;
      const observer = new PerformanceObserver((entries) => {
        const paths = entries.getEntries()
          .filter((r) => r.startTime <= controlledAt && r.name.startsWith(assetBase))
          .map((r) => new URL(r.name).pathname);
        if (paths.length) worker.postMessage({ type: 'cache-opened-assets', paths });
      });
      observer.observe({ type: 'resource', buffered: true });
      window.addEventListener('pagehide', () => observer.disconnect(), { once: true });
    }, { once: true });
  }
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: 'none' }).catch(() => {
      /* The site works without it; it only adds offline pages and faster repeat visits. */
    });
  });
}
