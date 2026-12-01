// Runs after `vite build`. For every public route it writes dist/<route>.html
// with its own title, description, canonical URL, Open Graph/Twitter tags, JSON-LD,
// and a plain-HTML version of the content inside #root, so crawlers and link
// previews get real content and a 200 status. React replaces that markup on load.
// Also writes 404.html, sitemap.xml, robots.txt, llms.txt and the service worker (sw.js).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { SITE, NAME, pageMetadata, socialTags } from '../src/lib/pageMetadata.js';
import { MODE_TITLES } from '../src/lib/stats.js';

const DIST = 'dist';
const pad = (n) => String(n).padStart(2, '0');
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

function page(path, body = '') {
  const info = pageMetadata(path, COURSES);
  const head = [
    coverPreload(path),
    `<title>${esc(info.title)}</title>`,
    `<meta name="description" content="${esc(info.description)}" />`,
    info.noindex ? '<meta data-route-head name="robots" content="noindex" />' : `<link data-route-head rel="canonical" href="${esc(info.url)}" />`,
    ...Object.entries(socialTags(info)).map(([key, value]) =>
      `<meta data-route-head ${key.startsWith('og:') ? 'property' : 'name'}="${key}" content="${esc(value)}" />`),
    info.jsonLd ? `<script data-route-head type="application/ld+json">${JSON.stringify(info.jsonLd).replace(/</g, '\\u003c')}</script>` : '',
  ].filter(Boolean).join('\n    ');
  return shell
    .replace(/<title>[\s\S]*?<\/title>\s*/, '')
    .replace(/<meta name="description"[^>]*>\s*/, '')
    .replace('</head>', `    ${head}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${body ? `<div class="prerender">${body}</div>` : ''}</div>`);
}

// GitHub Pages serves /day/7 from day/7.html with a 200 (a day/7/index.html would 301 to /day/7/).
function write(path, html) {
  const file = join(DIST, `${path}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

const nav = (c) =>
  `<nav><a href="${SITE}/">Korean</a> <a href="${SITE}/ar">Arabic</a> <a href="${SITE}${c.base}/course">${c.name} course</a> <a href="${SITE}${c.base}/letters">${c.name} letters</a> <a href="${SITE}${c.base}/review">Review</a> <a href="${SITE}/privacy">Privacy</a> <a href="${SITE}/terms">Terms</a></nav>`;
const native = (c, text) => `<span lang="${c.lang}" dir="${c.dir}">${esc(text)}</span>`;
const dayList = (c) =>
  `<ol>${c.days.map((d) => `<li><a href="${SITE}${c.base}/day/${d.number}">Day ${pad(d.number)}: ${esc(d.title)}</a> (${native(c, d.titleNative)})</li>`).join('')}</ol>`;
const MODES = Object.keys(MODE_TITLES);
const urls = [];
let practiceRoutes = 0;

for (const c of Object.values(COURSES)) {
  const home = c.base || '/';
  const { title, description } = pageMetadata(home, COURSES);
  const html = page(home, `${nav(c)}<main><h1>${esc(title.split(' |')[0])}</h1><p>${esc(description)}</p>${dayList(c)}</main>`);
  if (c.base) write(c.base.slice(1), html);
  else writeFileSync(join(DIST, 'index.html'), html);
  urls.push(home);

  for (const d of c.days) {
    const path = `${c.base}/day/${d.number}`;
    const { description: about } = pageMetadata(path, COURSES);
    const practice = MODES.map((m) => `<a href="${SITE}${path}/practice/${m}">${MODE_TITLES[m]}</a>`).join(' · ');
    write(path.slice(1), page(path,
      `${nav(c)}<main><h1>Day ${pad(d.number)}: ${esc(d.title)} ${native(c, d.titleNative)}</h1><p>${esc(about)}</p><ol>${d.words
        .map((w) => `<li>${native(c, w.term)} (${esc(w.romanization)}): ${esc(w.english)}</li>`)
        .join('')}</ol><p>${practice}</p></main>`));
    urls.push(path);
    for (const m of MODES) write(`${path.slice(1)}/practice/${m}`, page(`${path}/practice/${m}`));
    practiceRoutes += MODES.length;
  }

  write(`${c.base.slice(1) || ''}${c.base ? '/' : ''}course`, page(`${c.base}/course`,
    `${nav(c)}<main><h1>${c.name} course: ${c.days.length} days, ${c.words} words</h1>${dayList(c)}</main>`));
  urls.push(`${c.base}/course`);

  for (const sub of ['review', 'letters']) {
    const path = `${c.base}/${sub}`;
    const meta = pageMetadata(path, COURSES);
    write(path.slice(1), page(path, `${nav(c)}<main><h1>${esc(meta.title.split(' |')[0])}</h1><p>${esc(meta.description)}</p></main>`));
    urls.push(path);
  }
  write(`${c.base ? c.base.slice(1) + '/' : ''}progress`, page(`${c.base}/progress`));
  write(`${c.base ? c.base.slice(1) + '/' : ''}welcome`, page(`${c.base}/welcome`));
}

for (const path of ['install', 'privacy', 'terms']) {
  const { title, description } = pageMetadata('/' + path, COURSES);
  write(path, page('/' + path, `${nav(COURSES.ko)}<main><h1>${esc(title.split(' |')[0])}</h1><p>${esc(description)}</p></main>`));
  urls.push('/' + path);
}
// TOPIK section (Korean course): real HTML for every lesson, with the method, traps, phrases and the worked example.
const TOPIK_DIR = 'src/data/ko/topik';
const readJson = (file) => JSON.parse(readFileSync(join(TOPIK_DIR, file), 'utf8'));
const topik = readJson('catalog.json');
const exam = readJson('exam.json');
const resources = readJson('resources.json');
const LEVEL = { I: 'TOPIK I', II: 'TOPIK II' };
const ko = (text) => `<span lang="ko">${esc(text)}</span>`;
const list = (items, tag = 'ul') => `<${tag}>${items.map((i) => `<li>${i}</li>`).join('')}</${tag}>`;
const tnav = `<nav><a href="${SITE}/topik">TOPIK preparation</a> <a href="${SITE}/topik/listening">Listening</a> <a href="${SITE}/topik/reading">Reading</a> <a href="${SITE}/topik/writing">Writing</a> <a href="${SITE}/topik/tests">Mock tests</a> <a href="${SITE}/topik/plan">Study plan</a> <a href="${SITE}/topik/guide">Exam guide</a> <a href="${SITE}/topik/resources">Resources</a> <a href="${SITE}/topik/wongoji">원고지 practice</a> <a href="${SITE}/">Korean course</a></nav>`;
const lessonLink = (l) => `<a href="${SITE}/topik/lesson/${l.slug}">${esc(l.title)}</a> (${LEVEL[l.level]} ${esc(l.types)}): ${esc(l.summary)}`;
const topikPage = (path, body) => {
  const meta = pageMetadata(path, COURSES);
  write(path.slice(1), page(path, `${tnav}<main><h1>${esc(meta.title.split(' |')[0])}</h1><p>${esc(meta.description)}</p>${body}</main>`));
  urls.push(path);
};
const NOTE = '<p>Original practice in the TOPIK format, not official TOPIK questions.</p>';

topikPage('/topik', `<h2>Lessons</h2>${list(topik.lessons.map(lessonLink))}<h2>Mock tests</h2>${list(topik.tests.map((t) => `<a href="${SITE}/topik/test/${t.slug}">${esc(t.title)}</a>: ${esc(t.summary)}`))}${NOTE}`);
for (const s of topik.skills) topikPage(`/topik/${s.id}`, list(topik.lessons.filter((l) => l.skill === s.id).map(lessonLink)) + NOTE);
topikPage('/topik/guide', exam.formats.map((f) =>
  `<h2>${esc(f.name)} (${esc(f.mode)})</h2><p>${esc(f.levels)}, ${f.minutes} minutes, out of ${f.max}.</p>${list(f.sections.map((x) => `${x.skill}: ${x.questions} questions, ${x.minutes} minutes, ${x.points} points`))}<p>Levels: ${f.thresholds.map((t) => `Level ${t.level} from ${t.min}`).join(', ')}.</p>`).join('')
  + `<h2>Facts</h2>${list(exam.facts.map(esc))}<h2>2027 dates in Korea</h2>${list(exam.schedule.sittings.map((x) => `${x.test} ${x.round}: test ${x.date}, register ${esc(x.register)}, results ${esc(x.results)}`))}<p>${esc(exam.schedule.note)}</p>`);
topikPage('/topik/tests', list(topik.tests.map((t) => `<a href="${SITE}/topik/test/${t.slug}">${esc(t.title)}</a> (${t.minutes} minutes): ${esc(t.summary)}`)) + NOTE);
topikPage('/topik/plan', '<p>Choose your current level, the level you need and your test date to see the work for each step, a daily routine and how often to test.</p>');
topikPage('/topik/resources', resources.groups.map((g) =>
  `<h2>${esc(g.title)}</h2><p>${esc(g.intro)}</p>${list(resources.items.filter((r) => r.group === g.id).map((r) => `<a href="${esc(r.url)}">${esc(r.name)}</a> (${r.official ? 'official' : 'unofficial'}, ${esc(r.cost)}): ${esc(r.bestFor)}`))}`).join(''));
topikPage('/topik/wongoji', '<p>Type a Q53 or Q54 answer and see it laid out on manuscript paper with the spacing rules applied.</p>');

let topikLessons = 0;
for (const l of topik.lessons) {
  if (!existsSync(join(TOPIK_DIR, 'lessons', `${l.slug}.json`))) continue;
  const { teach, items } = readJson(`lessons/${l.slug}.json`);
  const ex = teach.example?.item;
  const exText = ex ? [ex.passage, ex.notice && [ex.notice.title, ex.notice.body, ...(ex.notice.lines ?? [])].filter(Boolean).join(' '), ex.given].filter(Boolean) : [];
  const exOptions = ex?.options && typeof ex.options[0] === 'string' ? list(ex.options.map((o, i) => `${'①②③④'[i]} ${ko(o)}`), 'ol') : '';
  topikPage(`/topik/lesson/${l.slug}`, `<p>${ko(l.titleKo)}</p><h2>What it tests</h2><p>${esc(teach.tests)}</p><h2>How to answer</h2>${list(teach.method.map(esc), 'ol')}`
    + (teach.traps?.length ? `<h2>Traps in the wrong options</h2>${list(teach.traps.map(esc))}` : '')
    + (teach.phrases?.length ? `<h2>Words and phrases</h2>${list(teach.phrases.map((p) => `${ko(p.ko)}: ${esc(p.en)}`))}` : '')
    + (ex ? `<h2>Worked example</h2><p>${ko(ex.prompt)}</p>${exText.map((t) => `<p>${ko(t)}</p>`).join('')}${exOptions}${list(teach.example.walkthrough.map(esc), 'ol')}` : '')
    + `<p>${items.length} practice questions with explanations.</p>${NOTE}`);
  topikLessons += 1;
}
for (const t of topik.tests) write(`topik/test/${t.slug}`, page(`/topik/test/${t.slug}`));
write('topik/notebook', page('/topik/notebook'));

writeFileSync(join(DIST, '404.html'), page('/404'));

// sitemap.xml
const today = new Date().toISOString().slice(0, 10);
writeFileSync(
  join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`)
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
const courseBlock = (c) => {
  const drafts = c.days.filter((d) => d.status === 'draft').length;
  return `## ${c.name} (${c.days.length} days, ${c.words} words)
${drafts ? `${drafts === c.days.length ? 'All' : drafts} ${c.name} lists are drafts awaiting language review.\n` : ''}- [${c.name} course index](${SITE}${c.base}/course)
- [${c.name} letters](${SITE}${c.base}/letters)
${c.days.map((d) => `- [Day ${pad(d.number)}: ${d.title} (${d.titleNative})](${SITE}${c.base}/day/${d.number})`).join('\n')}
`;
};
writeFileSync(
  join(DIST, 'llms.txt'),
  `# ${NAME}

> A free website for learning Korean and Arabic vocabulary in daily sets of 10 words: ${COURSES.ko.words} Korean words and ${COURSES.ar.words} Arabic (Modern Standard) words, 50 days each. Every word has the native script, a romanization, an English meaning and a recorded pronunciation. Learners sign in with a name on their own device, practice with flashcards, multiple choice (both directions), typing, listening and a match game, and missed words come back through spaced review (Leitner boxes: 1, 3, 7 and 16 days). No account or server; progress stays in the browser. The Arabic word selection comes from Collins Arabic: 3000 Words and Phrases.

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

## Other pages
- [Privacy](${SITE}/privacy)
- [Terms](${SITE}/terms)
`,
);

console.log(`postbuild: ${urls.length} public routes (${topikLessons} TOPIK lessons) + ${practiceRoutes} practice routes, sitemap, robots.txt, llms.txt, 404.html`);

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

