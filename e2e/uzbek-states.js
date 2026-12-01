import assert from 'node:assert/strict';
import uz from '../src/i18n/uz.js';
import koDay from '../src/data/ko/day01.json' with { type: 'json' };
import arDay from '../src/data/ar/day01.json' with { type: 'json' };
import catalog from '../src/data/ko/topik/uz/catalog.json' with { type: 'json' };

// Read the expected wording directly from the Uzbek copy. A fallback to English on
// either the page or in the dictionary must not count as a translated landmark.
function label(english) {
  assert.ok(uz[english] && uz[english] !== english, `Missing Uzbek label for "${english}"`);
  return uz[english];
}

const pages = [
  ['uz/welcome', '.signin__title', label('Your profile.')],
  ...[['uz', koDay, 'Korean', 'Hangul in one page.'], ['uz/ar', arDay, 'Arabic', 'The Arabic alphabet.']].flatMap(([base, day, course, letters]) => [
    [base + '/course', 'a.lesson', day.titleUz],
    [base, '#streak-tile-title', label('Streak')],
    [base + '/day/1', '.day-hero__en', day.titleUz],
    [base + '/day/1/practice/typing', '.quiz__label', label('Type the meaning in English')],
    [base + '/letters', 'h1', label(letters)],
    [base + '/review', '.review-page .eyebrow', label('{course} review').replace('{course}', label(course))],
    [base + '/progress', '#backup', label('Download backup')],
  ]),
  ['uz/topik', '#tracks-title', label('Practise by skill')],
  ...Object.entries(catalog.skills).map(([skill, data]) => ['uz/topik/' + skill, '.topik h1', data.title]),
  ['uz/topik/lesson/topik1-reading-topic', '.practice-start', label('Start practice')],
  ['uz/topik/tests', '.topik h1', label('Mock tests')],
  ['uz/topik/test/topik2-reading-sprint', '.test-intro', label('Start the test')],
  ['uz/topik/guide', '.topik h1', label('The TOPIK exam guide')],
  ['uz/topik/plan', '.topik h1', label('Study plan')],
  ['uz/topik/notebook', '.topik h1', label('Wrong-answer notebook')],
  ['uz/topik/resources', '.topik h1', label('Resources')],
  ['uz/topik/wongoji', '#rules-title', label('The rules')],
  ['uz/install', '#install-steps', label('Steps by device')],
  ['uz/privacy', 'h1', 'Maxfiylik'],
  ['uz/terms', 'h1', 'Foydalanish shartlari'],
];
export const uzbekStates = pages.map(([path]) => path);

export async function visitUzbek(page, open, scan) {
  for (const [path, selector, text] of pages) {
    await open(path, selector);
    assert.equal(await page.locator('html').getAttribute('lang'), 'uz', path);
    const main = page.locator('main#main');
    await main.locator(selector).filter({ hasText: text }).first().waitFor();
    if (path === 'uz/day/1' || path === 'uz/ar/day/1') {
      const day = path.startsWith('uz/ar/') ? arDay : koDay;
      assert.deepEqual(await main.locator('.word-row__en').allTextContents(), day.words.map(word => word.uzbek), path);
    }
    await scan(path);
  }
}
