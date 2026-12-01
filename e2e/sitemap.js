import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const dist = new URL('../dist/', import.meta.url);
const { homepage } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const sitemapNS = 'http://www.sitemaps.org/schemas/sitemap/0.9';
const xhtmlNS = 'http://www.w3.org/1999/xhtml';

/** Compare the published XML to the separately emitted, indexable HTML pages. */
export async function checkSitemap() {
  const files = (await readdir(dist, { recursive: true })).filter(name => name.endsWith('.html'));
  const expected = new Set();
  for (const file of files) {
    const html = await readFile(new URL(file, dist), 'utf8');
    if (file === 'uz.html' || file.startsWith('uz/')) {
      assert.match(html, /<html\b[^>]*\slang="uz"/i, file);
    }
    if (!/<link\b[^>]*\srel="canonical"/i.test(html)) continue;
    const path = file === 'index.html' ? '' : file.slice(0, -'.html'.length);
    expected.add(`${homepage}/${path}`);
  }
  assert.ok(expected.has(homepage + '/') && expected.has(homepage + '/uz'), 'Missing indexable home pages');

  const xml = await readFile(new URL('sitemap.xml', dist), 'utf8');
  const doc = new JSDOM(xml, { contentType: 'application/xml' }).window.document;
  assert.equal(doc.documentElement.localName, 'urlset');
  assert.equal(doc.documentElement.namespaceURI, sitemapNS);
  const locations = new Set();
  for (const entry of doc.documentElement.children) {
    assert.equal(entry.localName, 'url');
    assert.equal(entry.namespaceURI, sitemapNS);
    const children = [...entry.children];
    const loc = children.filter(node => node.localName === 'loc' && node.namespaceURI === sitemapNS);
    assert.equal(loc.length, 1, 'Expected one location per sitemap entry');
    const href = loc[0].textContent;
    assert.ok(expected.has(href) && !locations.has(href), `Unexpected or duplicate location ${href}`);
    locations.add(href);
    const path = href.slice(homepage.length);
    const englishPath = path === '/uz' ? '/' : path.replace(/^\/uz\//, '/');
    const en = homepage + englishPath;
    const uz = homepage + '/uz' + (englishPath === '/' ? '' : englishPath);
    assert.ok(expected.has(en) && expected.has(uz), `Missing translated page for ${href}`);
    const links = children.filter(node => node.localName === 'link').map(link => {
      assert.equal(link.namespaceURI, xhtmlNS, href);
      assert.equal(link.getAttribute('rel'), 'alternate', href);
      return [link.getAttribute('hreflang'), link.getAttribute('href')];
    });
    assert.deepEqual(links.sort(), [['en', en], ['uz', uz], ['x-default', en]], href);
  }
  assert.deepEqual(locations, expected, 'Sitemap must list every indexable page in both languages');
  return locations.size / 2;
}
