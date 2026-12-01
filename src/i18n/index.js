// Interface languages. English pages keep their addresses; Uzbek repeats every page under /uz.
// Strings are written in English in the code, `t('Start practice')`, and looked up in the
// Uzbek dictionary; anything not translated yet stays in English.
import { cloneElement, isValidElement } from 'react';
import uz from './uz.js';

const BASE = import.meta.env?.BASE_URL ?? '/inkday/';
const STORED = 'kv.locale';

export const LOCALES = {
  en: { id: 'en', name: 'English', native: 'English', prefix: '', tag: 'en-GB', og: 'en_GB' },
  uz: { id: 'uz', name: 'Uzbek', native: 'Oʻzbekcha', prefix: '/uz', tag: 'uz-Latn-UZ', og: 'uz_UZ' },
};
export const LOCALE_LIST = [LOCALES.en, LOCALES.uz];
/** While off, nothing links or sends visitors to /uz and the static builder writes English pages only. */
export const UZBEK_LIVE = true;
const DICTIONARIES = { uz };

/** The interface language an address belongs to: /inkday/uz/... is Uzbek. */
export function localeFromPath(pathname = '/') {
  const rest = pathname.startsWith(BASE) ? pathname.slice(BASE.length - 1) : pathname;
  return rest === '/uz' || rest.startsWith('/uz/') ? 'uz' : 'en';
}

let current = typeof location === 'undefined' ? 'en' : localeFromPath(location.pathname);

export const locale = () => current;
export const localeInfo = () => LOCALES[current];
/** For the static page builder and tests. The app takes its language from the address. */
export function setLocale(id) {
  current = LOCALES[id] ? id : 'en';
}

const fill = (text, vars) => (vars ? text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : text);

/** Translate an English interface string. `{name}` placeholders take values from `vars`. */
export function t(text, vars) {
  return fill((current !== 'en' && DICTIONARIES[current]?.[text]) || text, vars);
}

/**
 * Like t(), for sentences with icons or emphasis inside: `{name}` placeholders take React elements,
 * so each language can put them where its word order needs them. Returns an array for JSX.
 */
export function tx(text, nodes) {
  const s = (current !== 'en' && DICTIONARIES[current]?.[text]) || text;
  return s.split(/(\{\w+\})/).filter(Boolean).map((part, i) => {
    const m = /^\{(\w+)\}$/.exec(part);
    if (!m || !(m[1] in nodes)) return part;
    const node = nodes[m[1]];
    return isValidElement(node) ? cloneElement(node, { key: i }) : node;
  });
}

/**
 * For an English word with two meanings in the app: `tc('skill', 'Listening')` looks up
 * "skill|Listening" first, so a TOPIK skill and a practice mode can read differently in Uzbek.
 */
export function tc(context, text, vars) {
  const dict = DICTIONARIES[current];
  return fill((current !== 'en' && (dict?.[`${context}|${text}`] || dict?.[text])) || text, vars);
}

/** Count-aware text: English picks `one` or `other`, then the result is translated. */
export function tn(n, one, other, vars = {}) {
  return t(n === 1 ? one : other, { n, ...vars });
}

/** Has this English string been translated into the current language? */
export const translated = (text) => current === 'en' || Boolean(DICTIONARIES[current]?.[text]);

/** A word's meaning in the interface language; English until a translation exists. */
export const meaningOf = (word) => (current === 'uz' && word.uzbek) || word.english;
/** "Day 07" in English, "7-kun" in Uzbek. */
export const dayName = (n) => (current === 'uz' ? `${Number(n)}-kun` : `Day ${String(n).padStart(2, '0')}`);
/** A day's title in the interface language. */
export const titleOf = (day) => (current === 'uz' && day.titleUz) || day.title;

export function formatDate(value, options = { day: 'numeric', month: 'long', year: 'numeric' }) {
  return new Date(value).toLocaleDateString(LOCALES[current].tag, options);
}

/** An app path in a given interface language, e.g. ('/topik', 'uz') -> '/uz/topik'. */
export function localePath(path, id = current) {
  const prefix = LOCALES[id].prefix;
  if (!prefix) return path;
  return path === '/' ? prefix : prefix + path;
}

/** The same page in another interface language, as a full address. */
export function localeHref(appPath, to, { search = '', hash = '' } = {}) {
  const path = localePath(appPath, to);
  return (path === '/' ? BASE : BASE.replace(/\/$/, '') + path) + search + hash;
}

/** Remember the interface language the learner picked, for the next time the app opens. */
export function rememberLocale(id) {
  try {
    localStorage.setItem(STORED, id);
  } catch {
    /* Private mode: the address still carries the language. */
  }
}

/**
 * On opening the app at its start address, go to the interface language chosen before
 * (or, on a first visit, the device language). Deep links are left as they are.
 */
export function preferredLocaleRedirect(pathname, { storage = globalThis.localStorage, languages = globalThis.navigator?.languages ?? [] } = {}) {
  if (pathname !== BASE && pathname !== BASE.replace(/\/$/, '')) return null;
  let saved = null;
  try {
    saved = storage?.getItem(STORED);
  } catch {
    /* No storage: fall back to the device language. */
  }
  const wanted = saved ?? (languages.some((l) => /^uz\b/i.test(l)) ? 'uz' : 'en');
  return wanted === 'uz' ? BASE + 'uz' : null;
}
