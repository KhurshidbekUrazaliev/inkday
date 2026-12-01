// Runs after `vite build`. For every public route it writes dist/<route>.html
// with its own title, description, canonical URL, Open Graph/Twitter tags, JSON-LD,
// and a plain-HTML version of the content inside #root, so crawlers and link
// previews get real content and a 200 status. React replaces that markup on load.
// Every page is written once per interface language: English at its address, Uzbek under /uz.
// Also writes 404.html, sitemap.xml, robots.txt, llms.txt and the service worker (sw.js).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { LOCALE_LIST, UZBEK_LIVE, dayName, localeInfo, meaningOf, setLocale, t, tc, titleOf } from '../src/i18n/index.js';
import { overlay } from '../src/i18n/overlay.js';
import { SITE, NAME, alternates, pageMetadata, pageUrl, socialTags } from '../src/lib/pageMetadata.js';
import { MODE_TITLES, modeTitle } from '../src/lib/stats.js';

const DIST = 'dist';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function loadCourse(id) {
  const dir = join('src/data', id);
  const days = readdirSync(dir)
    .filter((f) => /^day\d+\.json$/.test(f))
    .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')))
    .sort((a, b) => a.number - b.number);
  const base = id === 'ar' ? '/ar' : '';
  return { id, base, days, lang: id, dir: id === 'ar' ? 'rtl' : 'ltr', name: id === 'ar' ? 'Arabic' : 'Korean', words: days.reduce((n, d) => n + d.words.length, 0) };
}
const COURSES = { ko: loadCourse('ko'), ar: loadCourse('ar') };
const shell = readFileSync(join(DIST, 'index.html'), 'utf8');
const LOCALES = UZBEK_LIVE ? LOCALE_LIST : LOCALE_LIST.slice(0, 1);

const BASE = '/inkday/';

// A day's cover is its largest element, but React only adds it after the scripts run.
// Preloading it from the static HTML lets the browser fetch it right away.
function coverPreload(path) {
  for (const c of Object.values(COURSES)) {
    const day = c.days.find((d) => path === `${c.base}/day/${d.number}`);
    if (day?.cover) return `<link rel="preload" as="image" href="${BASE}${esc(day.cover)}" fetchpriority="high" />`;
  }
  return '';
}

// Every sharing card a page names must exist, or link previews show a grey box.
const missingCards = new Set();

/** A static page for an app path in the current interface language. */
function page(path, body = '') {
  const info = pageMetadata(path, COURSES);
  if (info.image.startsWith(SITE + '/') && !existsSync(join(DIST, info.image.slice(SITE.length + 1)))) missingCards.add(info.image);
  const head = [
    coverPreload(path),
    `<title>${esc(info.title)}</title>`,
    `<meta name="description" content="${esc(info.description)}" />`,
    info.noindex ? '<meta data-route-head name="robots" content="noindex" />' : `<link data-route-head rel="canonical" href="${esc(info.url)}" />`,
    ...(UZBEK_LIVE ? alternates(info) : []).map(([lang, href]) => `<link data-route-head rel="alternate" hreflang="${lang}" href="${esc(href)}" />`),
    ...Object.entries(socialTags(info)).map(([key, value]) =>
      `<meta data-route-head ${key.startsWith('og:') ? 'property' : 'name'}="${key}" content="${esc(value)}" />`),
    info.jsonLd ? `<script data-route-head type="application/ld+json">${JSON.stringify(info.jsonLd).replace(/</g, '\\u003c')}</script>` : '',
  ].filter(Boolean).join('\n    ');
  return shell
    .replace('<html lang="en"', `<html lang="${localeInfo().id}"`)
    .replace(/<title>[\s\S]*?<\/title>\s*/, '')
    .replace(/<meta name="description"[^>]*>\s*/, '')
    .replace('</head>', `    ${head}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${body ? `<div class="prerender">${body}</div>` : ''}</div>`);
}

// GitHub Pages serves /day/7 from day/7.html with a 200 (a day/7/index.html would 301 to /day/7/).
// The app path '/' is the language's start page: index.html in English, uz.html in Uzbek.
function write(path, html) {
  const prefix = localeInfo().prefix.slice(1);
  const name = path === '/' ? (prefix || 'index') : `${prefix ? prefix + '/' : ''}${path.replace(/^\//, '')}`;
  const file = join(DIST, `${name}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

const link = (path, text) => `<a href="${pageUrl(path)}">${esc(text)}</a>`;
const native = (c, text) => `<span lang="${c.lang}" dir="${c.dir}">${esc(text)}</span>`;
const pathList = new Set();
const urls = [];
const addUrl = (path) => {
  if (!pathList.has(path)) urls.push(path);
  pathList.add(path);
};
let practiceRoutes = 0;
let topikLessons = 0;

// TOPIK data in English; each language lays its overlay over it (see src/i18n/overlay.js).
const TOPIK_DIR = 'src/data/ko/topik';
const readJson = (file) => JSON.parse(readFileSync(join(TOPIK_DIR, file), 'utf8'));
const localized = (file) => {
  const english = readJson(file);
  const translation = join(TOPIK_DIR, localeInfo().id, file);
  return localeInfo().id !== 'en' && existsSync(translation) ? overlay(english, JSON.parse(readFileSync(translation, 'utf8'))) : english;
};
const LEVEL = { I: 'TOPIK I', II: 'TOPIK II' };
const SKILL = { listening: 'Listening', reading: 'Reading', writing: 'Writing', speaking: 'Speaking' };
const skillName = (id) => tc('skill', SKILL[id]);
const MODE = { Paper: () => t('Paper'), Computer: () => t('Computer'), 'Computer (IBT)': () => t('Computer (IBT)') };
const TEST_NAME = { PBT: () => t('Paper TOPIK'), IBT: () => t('Computer TOPIK (IBT)'), Speaking: () => t('TOPIK Speaking') };
const ko = (text) => `<span lang="ko">${esc(text)}</span>`;
const list = (items, tag = 'ul') => `<${tag}>${items.map((i) => `<li>${i}</li>`).join('')}</${tag}>`;

function buildCourses() {
  const nav = (c) => `<nav>${link('/', t('Korean'))} ${link('/ar', t('Arabic'))} ${link(`${c.base}/course`, t('{course} course', { course: t(c.name) }))} ${link(`${c.base}/letters`, c.id === 'ar' ? t('The Arabic alphabet') : t('Hangul letters'))} ${link(`${c.base}/review`, t('Review'))} ${link('/privacy', t('Privacy'))} ${link('/terms', t('Terms'))}</nav>`;
  const dayList = (c) => `<ol>${c.days.map((d) => `<li>${link(`${c.base}/day/${d.number}`, `${dayName(d.number)}: ${titleOf(d)}`)} (${native(c, d.titleNative)})</li>`).join('')}</ol>`;
  const MODES = Object.keys(MODE_TITLES);

  for (const c of Object.values(COURSES)) {
    const home = c.base || '/';
    const { title, description } = pageMetadata(home, COURSES);
    write(home, page(home, `${nav(c)}<main><h1>${esc(title.split(' |')[0])}</h1><p>${esc(description)}</p>${dayList(c)}</main>`));
    addUrl(home);

    for (const d of c.days) {
      const path = `${c.base}/day/${d.number}`;
      const { description: about } = pageMetadata(path, COURSES);
      const practice = MODES.map((m) => link(`${path}/practice/${m}`, modeTitle(m))).join(' · ');
      write(path, page(path,
        `${nav(c)}<main><h1>${esc(`${dayName(d.number)}: ${titleOf(d)}`)} ${native(c, d.titleNative)}</h1><p>${esc(about)}</p><ol>${d.words
          .map((w) => `<li>${native(c, w.term)} (${esc(w.romanization)}): ${esc(meaningOf(w))}</li>`)
          .join('')}</ol><p>${practice}</p></main>`));
      addUrl(path);
      for (const m of MODES) write(`${path}/practice/${m}`, page(`${path}/practice/${m}`));
      practiceRoutes += MODES.length;
    }

    write(`${c.base}/course`, page(`${c.base}/course`,
      `${nav(c)}<main><h1>${esc(t('{course} course: {n} days, {words} words', { course: t(c.name), n: c.days.length, words: c.words }))}</h1>${dayList(c)}</main>`));
    addUrl(`${c.base}/course`);

    for (const sub of ['review', 'letters']) {
      const path = `${c.base}/${sub}`;
      const meta = pageMetadata(path, COURSES);
      write(path, page(path, `${nav(c)}<main><h1>${esc(meta.title.split(' |')[0])}</h1><p>${esc(meta.description)}</p></main>`));
      addUrl(path);
    }
    write(`${c.base}/progress`, page(`${c.base}/progress`));
    write(`${c.base}/welcome`, page(`${c.base}/welcome`));
  }

  for (const path of ['/install', '/privacy', '/terms']) {
    const { title, description } = pageMetadata(path, COURSES);
    write(path, page(path, `${nav(COURSES.ko)}<main><h1>${esc(title.split(' |')[0])}</h1><p>${esc(description)}</p></main>`));
    addUrl(path);
  }
}

// TOPIK section (Korean course): real HTML for every lesson, with the method, traps, phrases and the worked example.
function buildTopik() {
  const topik = localized('catalog.json');
  const exam = localized('exam.json');
  const resources = localized('resources.json');
  const tnav = `<nav>${[
    ['/topik', t('TOPIK preparation')], ['/topik/listening', skillName('listening')], ['/topik/reading', skillName('reading')],
    ['/topik/writing', skillName('writing')], ['/topik/tests', t('Mock tests')], ['/topik/plan', t('Study plan')],
    ['/topik/guide', t('Exam guide')], ['/topik/resources', t('Resources')], ['/topik/wongoji', t('원고지 practice')], ['/', t('Korean course')],
  ].map(([path, text]) => link(path, text)).join(' ')}</nav>`;
  const lessonLink = (l) => `${link(`/topik/lesson/${l.slug}`, l.title)} (${LEVEL[l.level]} ${esc(l.types)}): ${esc(l.summary)}`;
  const testLink = (x) => link(`/topik/test/${x.slug}`, x.title);
  const topikPage = (path, body) => {
    const meta = pageMetadata(path, COURSES);
    write(path, page(path, `${tnav}<main><h1>${esc(meta.title.split(' |')[0])}</h1><p>${esc(meta.description)}</p>${body}</main>`));
    addUrl(path);
  };
  const NOTE = `<p>${esc(t('Original practice in the TOPIK format, not official TOPIK questions.'))}</p>`;
  const minutes = (n) => esc(t('{n} min', { n }));

  topikPage('/topik', `<h2>${esc(t('Lessons'))}</h2>${list(topik.lessons.map(lessonLink))}<h2>${esc(t('Mock tests'))}</h2>${list(topik.tests.map((x) => `${testLink(x)}: ${esc(x.summary)}`))}${NOTE}`);
  for (const s of topik.skills) topikPage(`/topik/${s.id}`, list(topik.lessons.filter((l) => l.skill === s.id).map(lessonLink)) + NOTE);
  topikPage('/topik/guide', exam.formats.map((f) =>
    `<h2>${esc(f.name)} (${esc(MODE[f.mode]?.() ?? f.mode)})</h2><p>${esc(f.levels)}, ${minutes(f.minutes)}, ${esc(t('out of {max}', { max: f.max }))}.</p>`
    + list(f.sections.map((x) => esc(t('{skill}: {questions} questions, {minutes} minutes, {points} points', { skill: skillName(x.skill), questions: x.questions, minutes: x.minutes, points: x.points }))))
    + `<p>${esc(t('Levels: {list}.', { list: f.thresholds.map((x) => t('Level {n} from {min}', { n: x.level, min: x.min })).join(', ') }))}</p>`).join('')
    + `<h2>${esc(t('Facts'))}</h2>${list(exam.facts.map(esc))}<h2>${esc(t('2027 dates in Korea'))}</h2>`
    + list(exam.schedule.sittings.map((x) => esc(t('{name}: test on {date}, registration {register}, results {results}', { name: `${TEST_NAME[x.test]()} ${x.round}`, date: x.date, register: x.register, results: x.results }))))
    + `<p>${esc(exam.schedule.note)}</p>`);
  topikPage('/topik/tests', list(topik.tests.map((x) => `${testLink(x)} (${minutes(x.minutes)}): ${esc(x.summary)}`)) + NOTE);
  topikPage('/topik/plan', `<p>${esc(t('Choose your current level, the level you need and your test date to see the work for each step, a daily routine and how often to test.'))}</p>`);
  topikPage('/topik/resources', resources.groups.map((g) =>
    `<h2>${esc(g.title)}</h2><p>${esc(g.intro)}</p>${list(resources.items.filter((r) => r.group === g.id).map((r) => `<a href="${esc(r.url)}">${esc(r.name)}</a> (${esc(r.official ? t('Official') : t('Unofficial'))}, ${esc(r.cost)}): ${esc(r.bestFor)}`))}`).join(''));
  topikPage('/topik/wongoji', `<p>${esc(t('Type a Q53 or Q54 answer and see it laid out on manuscript paper with the spacing rules applied.'))}</p>`);

  for (const l of topik.lessons) {
    if (!existsSync(join(TOPIK_DIR, 'lessons', `${l.slug}.json`))) continue;
    const { teach, items } = localized(`lessons/${l.slug}.json`);
    const ex = teach.example?.item;
    const exText = ex ? [ex.passage, ex.notice && [ex.notice.title, ex.notice.body, ...(ex.notice.lines ?? [])].filter(Boolean).join(' '), ex.given].filter(Boolean) : [];
    const exOptions = ex?.options && typeof ex.options[0] === 'string' ? list(ex.options.map((o, i) => `${'①②③④'[i]} ${ko(o)}`), 'ol') : '';
    const h2 = (text) => `<h2>${esc(text)}</h2>`;
    topikPage(`/topik/lesson/${l.slug}`, `<p>${ko(l.titleKo)}</p>${h2(t('What it tests'))}<p>${esc(teach.tests)}</p>${h2(t('How to answer'))}${list(teach.method.map(esc), 'ol')}`
      + (teach.traps?.length ? `${h2(t('Traps in the wrong options'))}${list(teach.traps.map(esc))}` : '')
      + (teach.phrases?.length ? `${h2(t('Words and phrases to know'))}${list(teach.phrases.map((p) => `${ko(p.ko)}: ${esc(p.en)}`))}` : '')
      + (ex ? `${h2(t('Worked example'))}<p>${ko(ex.prompt)}</p>${exText.map((x) => `<p>${ko(x)}</p>`).join('')}${exOptions}${list(teach.example.walkthrough.map(esc), 'ol')}` : '')
      + `<p>${esc(t('{n} practice questions with explanations.', { n: items.length }))}</p>${NOTE}`);
    if (localeInfo().id === 'en') topikLessons += 1;
  }
  for (const x of topik.tests) write(`/topik/test/${x.slug}`, page(`/topik/test/${x.slug}`));
  write('/topik/notebook', page('/topik/notebook'));
}

for (const { id } of LOCALES) {
  setLocale(id);
  buildCourses();
  buildTopik();
}
setLocale('en');
if (missingCards.size) throw new Error(`Missing sharing cards:\n${[...missingCards].join('\n')}`);
const topik = readJson('catalog.json');

// One 404 page for every address; the app shows it in the language of the address.
writeFileSync(join(DIST, '404.html'), page('/404'));

// sitemap.xml: every page in every language, each listing its translations.
const today = new Date().toISOString().slice(0, 10);
const entry = (path, id) => {
  const links = LOCALES.length > 1
    ? [...LOCALES.map((l) => [l.id, pageUrl(path, l.id)]), ['x-default', pageUrl(path, 'en')]]
      .map(([lang, href]) => `\n    <xhtml:link rel="alternate" hreflang="${lang}" href="${href}"/>`).join('')
    : '';
  return `  <url><loc>${pageUrl(path, id)}</loc><lastmod>${today}</lastmod>${links}${links ? '\n  ' : ''}</url>`;
};
writeFileSync(
  join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${LOCALES
    .flatMap((l) => urls.map((u) => entry(u, l.id)))
    .join('\n')}\n</urlset>\n`,
);

// robots.txt (note: GitHub Pages project sites only serve /inkday/robots.txt;
// crawlers read robots.txt at the domain root, so this file matters once a custom domain is used)
const bots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended'];
writeFileSync(
  join(DIST, 'robots.txt'),
  `User-agent: *\nAllow: /\n\n${bots.map((b) => `User-agent: ${b}\nAllow: /`).join('\n\n')}\n\nSitemap: ${SITE}/sitemap.xml\n`,
);

// llms.txt
const pad = (n) => String(n).padStart(2, '0');
const courseBlock = (c) => {
  const drafts = c.days.filter((d) => d.status === 'draft').length;
  return `## ${c.name} (${c.days.length} days, ${c.words} words)
${drafts ? `${drafts === c.days.length ? 'All' : drafts} ${c.name} lists are drafts awaiting language review.\n` : ''}- [${c.name} course index](${SITE}${c.base}/course)
- [${c.name} letters](${SITE}${c.base}/letters)
${c.days.map((d) => `- [Day ${pad(d.number)}: ${d.title} (${d.titleNative})](${SITE}${c.base}/day/${d.number})`).join('\n')}
`;
};
const uzbekBlock = UZBEK_LIVE ? `
## Uzbek interface (Oʻzbekcha)
Every page above is also available with an Uzbek (Latin script) interface under ${SITE}/uz: the same address with /uz after /inkday. Word meanings, day titles, the TOPIK guide and the TOPIK lesson pages are shown in Uzbek; TOPIK lesson text that has not been translated yet appears in English.
- [Inkday in Uzbek](${SITE}/uz)
- [Korean course in Uzbek](${SITE}/uz/course)
- [Arabic course in Uzbek](${SITE}/uz/ar/course)
- [TOPIK preparation in Uzbek](${SITE}/uz/topik)
- [TOPIK exam guide in Uzbek](${SITE}/uz/topik/guide)
` : '';
writeFileSync(
  join(DIST, 'llms.txt'),
  `# ${NAME}

> A free website for learning Korean and Arabic vocabulary in daily sets of 10 words: ${COURSES.ko.words} Korean words and ${COURSES.ar.words} Arabic (Modern Standard) words, 50 days each. Every word has the native script, a romanization, an English meaning${UZBEK_LIVE ? ', an Uzbek meaning' : ''} and a recorded pronunciation. Learners sign in with a name on their own device, practice with flashcards, multiple choice (both directions), typing, listening and a match game, and missed words come back through spaced review (Leitner boxes: 1, 3, 7 and 16 days). No account or server; progress stays in the browser. The interface is in English${UZBEK_LIVE ? ' and Uzbek' : ''}. The Arabic word selection comes from Collins Arabic: 3000 Words and Phrases.

${courseBlock(COURSES.ko)}
${courseBlock(COURSES.ar)}
## TOPIK preparation (Korean)
Lessons for every TOPIK I and TOPIK II listening, reading and writing question type, with original practice questions in the TOPIK format (not official TOPIK questions), timed mock tests scaled to the official score, an exam guide with the 2027 dates and a study plan.
- [TOPIK preparation](${SITE}/topik)
- [Exam guide](${SITE}/topik/guide)
- [Mock tests](${SITE}/topik/tests)
- [Study plan](${SITE}/topik/plan)
- [Resources](${SITE}/topik/resources)
${topik.lessons.map((l) => `- [${l.title}: ${LEVEL[l.level]} ${l.skill} ${l.types}](${SITE}/topik/lesson/${l.slug})`).join('\n')}
${uzbekBlock}
## Other pages
- [Privacy](${SITE}/privacy)
- [Terms](${SITE}/terms)
`,
);

console.log(`postbuild: ${urls.length} public routes (${topikLessons} TOPIK lessons) + ${practiceRoutes / LOCALES.length} practice routes, in ${LOCALES.length} language${LOCALES.length > 1 ? 's' : ''}, sitemap, robots.txt, llms.txt, 404.html`);

// Service worker: installable web app, faster repeat visits, offline use.
// Cache the vocabulary shell, including its lazy components. TOPIK routes cache their
// modules and data when visited. Follow the build graph so shared dependencies stay offline.
const buildManifest = JSON.parse(readFileSync(join(DIST, '.vite/manifest.json'), 'utf8'));
const shellAssets = new Set();
const visited = new Set();
function collectShell(key) {
  if (visited.has(key) || key.startsWith('src/topik/') || key === 'src/lib/pageMetadata.js') return;
  visited.add(key);
  const chunk = buildManifest[key];
  for (const file of [chunk.file, ...(chunk.css ?? []), ...(chunk.assets ?? [])]) shellAssets.add(file);
  for (const child of [...(chunk.imports ?? []), ...(chunk.dynamicImports ?? [])]) collectShell(child);
}
collectShell('index.html');
const precache = ['', 'manifest.json', 'favicon.svg', 'favicon-32.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png',
  'apple-touch-icon.png', ...shellAssets];
const version = createHash('sha256');
for (const f of precache) version.update(f ? readFileSync(join(DIST, f)) : readFileSync(join(DIST, 'index.html')));
writeFileSync(join(DIST, 'sw.js'), `// Generated by scripts/postbuild.js. Do not edit.
const BASE = '${BASE}';
const SHELL = 'ev-shell-${version.digest('hex').slice(0, 12)}';
const PAGES = 'ev-pages';
const MEDIA = 'ev-media';
const PRECACHE = ${JSON.stringify(precache.map((f) => BASE + f))};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

// On a first deep link the browser can load optional modules before activation.
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'cache-opened-assets' || !Array.isArray(event.data.paths)) return;
  const prefix = BASE + 'assets/';
  const paths = [...new Set(event.data.paths)].filter((path) =>
    typeof path === 'string' && path.startsWith(prefix) && /^[\\w.-]+\\.(js|css)$/.test(path.slice(prefix.length)) && !PRECACHE.includes(path));
  event.waitUntil(caches.open(SHELL).then((cache) => Promise.allSettled(paths.map(async (path) => {
    if (!await cache.match(path, { ignoreVary: true })) await cache.add(path);
  }))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ev-shell-') && k !== SHELL).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const cacheable = (response) => response && response.ok && (response.type === 'basic' || response.type === 'cors');\n// Asset names carry a content hash, so a Vary header (Origin, Accept-Encoding) must not block a match.\nconst match = (request, options) => caches.match(request, { ignoreVary: true, ...options });

// Pages always ask the server first, revalidating past the browser's copy (GitHub Pages lets it
// keep pages for ten minutes), so a new release shows the next time the app opens online.
async function networkFirst(request) {
  try {
    const response = await fetch(request, { cache: 'no-cache' }).catch(() => fetch(request));
    if (cacheable(response)) (await caches.open(PAGES)).put(request, response.clone());
    return response;
  } catch {
    return (await match(request)) || (await match(BASE)) || Response.error();
  }
}

async function cacheFirst(request) {
  const cached = await match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (cacheable(response)) (await caches.open(SHELL)).put(request, response.clone());
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(MEDIA);
  const cached = await cache.match(request, { ignoreVary: true });
  const fresh = fetch(request)
    .then((response) => {
      if (cacheable(response)) cache.put(request, response.clone());
      return response;
    })
    .catch(() => cached);
  return cached || fresh;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (request.mode === 'navigate') return event.respondWith(networkFirst(request));
  if (url.origin === location.origin) {
    if (url.pathname.startsWith(BASE + 'assets/')) return event.respondWith(cacheFirst(request));
    if (/\\/(audio|images|og)\\//.test(url.pathname) || /\\.(png|jpe?g|webp|mp3|woff2)$/.test(url.pathname)) {
      return event.respondWith(staleWhileRevalidate(request));
    }
    return;
  }
  // Web fonts from their CDNs (CORS responses only; opaque ones are not stored).
  if (/(fonts\\.gstatic\\.com|cdn\\.jsdelivr\\.net)$/.test(url.hostname) && request.destination === 'font') {
    event.respondWith(staleWhileRevalidate(request));
  }
});
`);
console.log(`postbuild: service worker precaches ${precache.length} files`);

