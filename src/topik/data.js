// TOPIK content: the small catalog is bundled with the TOPIK pages; each lesson and test
// file loads only when it is opened, so the section stays light.
import catalog from '../data/ko/topik/catalog.json';

const lessonFiles = import.meta.glob('../data/ko/topik/lessons/*.json', { import: 'default' });
const testFiles = import.meta.glob('../data/ko/topik/tests/*.json', { import: 'default' });
const fileFor = (files, dir, slug) => files[`../data/ko/topik/${dir}/${slug}.json`];

export const SKILLS = catalog.skills;
export const LEVEL_NAME = { I: 'TOPIK I', II: 'TOPIK II' };

/** Lessons that have content, in track order. Catalog entries without a file are not listed. */
export const LESSONS = catalog.lessons
  .filter((l) => fileFor(lessonFiles, 'lessons', l.slug))
  .sort((a, b) => (a.level === b.level ? a.order - b.order : a.level === 'I' ? -1 : 1));
export const TESTS = catalog.tests.filter((t) => fileFor(testFiles, 'tests', t.slug));

export const lessonMeta = (slug) => LESSONS.find((l) => l.slug === slug);
export const testMeta = (slug) => TESTS.find((t) => t.slug === slug);
export const lessonsFor = (skill, level) => LESSONS.filter((l) => l.skill === skill && (!level || l.level === level));

/** Lesson id used in progress and notebook records. */
export const lessonId = (slug) => `lesson:${slug}`;

export async function loadLesson(slug) {
  const load = fileFor(lessonFiles, 'lessons', slug);
  return load ? { ...(await load()), meta: lessonMeta(slug) } : null;
}

export async function loadTest(slug) {
  const load = fileFor(testFiles, 'tests', slug);
  return load ? { ...(await load()), meta: testMeta(slug) } : null;
}

/** Find an item by id in a lesson or test, for the notebook. */
export async function loadItem(source, itemId) {
  const data = source.kind === 'test' ? await loadTest(source.slug) : await loadLesson(source.slug);
  if (!data) return null;
  const items = data.items ?? data.sections.flatMap((s) => s.items);
  return items.find((i) => i.id === itemId) ?? null;
}

/** The lesson after this one in the same skill track, or null. */
export function nextLesson(slug) {
  const meta = lessonMeta(slug);
  const track = lessonsFor(meta.skill);
  return track[track.indexOf(meta) + 1] ?? null;
}

export const audioUrl = (itemId) => `${import.meta.env.BASE_URL}audio/topik/${itemId}.mp3`;
export const imageUrl = (file) => `${import.meta.env.BASE_URL}images/topik/${file}`;
