// Translation checks for the Uzbek interface.
//   node scripts/check-i18n.mjs              interface strings without Uzbek, and TOPIK coverage per file
//   node scripts/check-i18n.mjs --missing    also list every untranslated TOPIK string
//   node scripts/check-i18n.mjs --skeleton   write overlay files that do not exist yet, with the
//                                            English text in place, ready to be replaced by Uzbek
// Exits with 1 when an interface string has no Uzbek, so CI can enforce it once the UI is done.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

const args = new Set(process.argv.slice(2));
const SRC = 'src';
const TOPIK = 'src/data/ko/topik';

// ---------- Interface strings: t('...'), tn(n, '...', '...') ----------
function files(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (name !== '__tests__') files(path, out);
    } else if (/\.(jsx?|mjs)$/.test(name) && !path.startsWith(join(SRC, 'i18n'))) out.push(path);
  }
  return out;
}
const literal = String.raw`'((?:[^'\\]|\\.)*)'`;
const callT = new RegExp(String.raw`\bt[x]?\(\s*${literal}`, 'g');
const callTn = new RegExp(String.raw`\btn\([^,]+,\s*${literal}\s*,\s*${literal}`, 'g');
const callTc = new RegExp(String.raw`\btc\(\s*${literal}\s*,\s*${literal}`, 'g');
const unescape = (s) => s.replace(/\\'/g, "'").replace(/\\\\/g, '\\');

const keys = new Map();
for (const file of [...files(SRC), 'scripts/postbuild.js']) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(callT)) keys.set(unescape(m[1]), file);
  for (const m of text.matchAll(callTc)) keys.set(`${unescape(m[1])}|${unescape(m[2])}`, file);
  for (const m of text.matchAll(callTn)) {
    keys.set(unescape(m[1]), file);
    keys.set(unescape(m[2]), file);
  }
}
const { default: uz } = await import('../src/i18n/uz.js');
const missing = [...keys].filter(([k]) => !uz[k]);
const unused = Object.keys(uz).filter((k) => !keys.has(k));
console.log(`Interface: ${keys.size} strings, ${keys.size - missing.length} in Uzbek, ${missing.length} missing, ${unused.length} unused`);
for (const [k, file] of missing) console.log(`  missing  ${relative('.', file)}: ${JSON.stringify(k)}`);
if (args.has('--unused')) for (const k of unused) console.log(`  unused   ${JSON.stringify(k)}`);

// ---------- TOPIK content overlays ----------
// Fields that hold codes, Korean or numbers, never English prose.
const SKIP = new Set(['id', 'slug', 'type', 'skill', 'skillTag', 'kind', 'level', 'img', 'url', 'who', 'style', 'clip',
  'group', 'checked', 'date', 'round', 'test', 'mode', 'ko', 'term', 'prompt', 'passage', 'notice', 'audio', 'options', 'answer',
  'model', 'given', 'chart', 'title_ko', 'titleKo', 'native', 'sources', 'fee', 'minutes', 'points', 'max', 'min', 'questions',
  'limits', 'no', 'plays', 'band', 'order', 'types', 'official', 'name']);
// Prose: two words in Latin letters, or one ordinary English word ("Beginners", "Free").
const ENGLISH = /[A-Za-z]{2,}\s+[A-Za-z]{2,}|^[A-Z]?[a-z]{3,}$/;

/** Paths of English prose in a source file, with the overlay key path used for each. */
function prose(value, path = [], out = []) {
  if (typeof value === 'string') {
    if (ENGLISH.test(value) && !/^https?:\/\//.test(value)) out.push({ path, text: value });
  } else if (Array.isArray(value)) {
    value.forEach((item, i) => {
      const key = item && typeof item === 'object' && !Array.isArray(item) ? item.id ?? item.slug : undefined;
      prose(item, [...path, key ?? i], out);
    });
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      // A resource's `skills` lists skill ids; a catalog's `skills` holds records with prose.
      const ids = k === 'skills' && Array.isArray(v) && v.every((s) => typeof s === 'string');
      if (!SKIP.has(k) && !ids) prose(v, [...path, k], out);
    }
  }
  return out;
}
const get = (obj, path) => path.reduce((o, k) => (o == null ? undefined : o[k]), obj);
function set(obj, path, value) {
  let o = obj;
  path.forEach((k, i) => {
    if (i === path.length - 1) o[k] = value;
    else o = o[k] ??= typeof path[i + 1] === 'number' ? [] : {};
  });
}

// Lessons and tests: the fields the translation contract names (AGENTS.md), listed explicitly so
// short glosses and explanations that open with Korean are counted too.
function itemFields(item, path, out) {
  const add = (value, at) => typeof value === 'string' && value.trim() && out.push({ path: at, text: value });
  add(item.promptEn, [...path, 'promptEn']);
  add(item.explain, [...path, 'explain']);
  (item.vocab ?? []).forEach((v, i) => add(v.en, [...path, 'vocab', i, 'en']));
  (Array.isArray(item.outline) ? item.outline : [item.outline]).forEach((o, i) =>
    add(o, Array.isArray(item.outline) ? [...path, 'outline', i] : [...path, 'outline']));
}
function contracted(file, kind) {
  const out = [];
  const add = (value, path) => typeof value === 'string' && value.trim() && out.push({ path, text: value });
  if (kind === 'lesson') {
    const { teach = {} } = file;
    add(teach.tests, ['teach', 'tests']);
    for (const key of ['method', 'traps']) (teach[key] ?? []).forEach((v, i) => add(v, ['teach', key, i]));
    (teach.phrases ?? []).forEach((p, i) => add(p.en, ['teach', 'phrases', i, 'en']));
    if (teach.example) {
      add(teach.example.item?.promptEn, ['teach', 'example', 'item', 'promptEn']);
      add(teach.example.item?.explain, ['teach', 'example', 'item', 'explain']);
      (teach.example.walkthrough ?? []).forEach((v, i) => add(v, ['teach', 'example', 'walkthrough', i]));
    }
  }
  // Tests list their questions by id once for all sections.
  const items = kind === 'lesson' ? file.items ?? [] : (file.sections ?? []).flatMap((s) => s.items);
  for (const item of items) itemFields(item, ['items', item.id], out);
  return out;
}

const sources = [
  ...['catalog', 'exam', 'resources'].map((f) => [`${f}.json`, `uz/${f}.json`, prose]),
  ...readdirSync(join(TOPIK, 'lessons')).map((f) => [`lessons/${f}`, `uz/lessons/${f}`, (file) => contracted(file, 'lesson')]),
  ...readdirSync(join(TOPIK, 'tests')).map((f) => [`tests/${f}`, `uz/tests/${f}`, (file) => contracted(file, 'test')]),
];
let total = 0;
let done = 0;
const report = [];
for (const [src, uzFile, fields] of sources) {
  const english = JSON.parse(readFileSync(join(TOPIK, src), 'utf8'));
  const strings = fields(english);
  const target = join(TOPIK, uzFile);
  if (args.has('--skeleton') && !existsSync(target)) {
    const skeleton = {};
    for (const s of strings) set(skeleton, s.path, s.text);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, JSON.stringify(skeleton, null, 2) + '\n');
  }
  const overlay = existsSync(target) ? JSON.parse(readFileSync(target, 'utf8')) : {};
  // A string counts as translated when the overlay has text there that differs from the English.
  const left = strings.filter((s) => {
    const v = get(overlay, s.path);
    // A copy of the English counts as untranslated, unless the text is not English prose ("TV", a name).
    return typeof v !== 'string' || !v.trim() || (v === s.text && ENGLISH.test(s.text));
  });
  total += strings.length;
  done += strings.length - left.length;
  report.push([src, strings.length, strings.length - left.length]);
  if (args.has('--missing')) for (const s of left) console.log(`  ${uzFile} ${s.path.join('.')}: ${s.text.slice(0, 80)}`);
}
console.log(`TOPIK content: ${done} of ${total} strings in Uzbek (${total ? Math.round((done / total) * 100) : 100}%)`);
for (const [src, n, ok] of report) if (ok < n) console.log(`  ${src.padEnd(42)} ${String(ok).padStart(3)} / ${n}`);
process.exitCode = missing.length ? 1 : 0;
