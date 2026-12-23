import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const SITE = 'https://example.github.io/stain-first-aid/';
const stains = JSON.parse(readFileSync(join(root, 'data/stains.json'), 'utf8'));
const vocabulary = JSON.parse(readFileSync(join(root, 'test/fixtures/schemaorg-subset.json'), 'utf8')).types;
let dir;
let full;

const build = (contentDir) => {
  const out = mkdtempSync(join(tmpdir(), 'site-'));
  execFileSync(process.execPath, [join(root, 'scripts/build.mjs')], { env: { ...process.env, SITE_URL: SITE, OUT_DIR: out, CONTENT_DIR: contentDir } });
  return out;
};
const pagesOf = (d) => readdirSync(d, { recursive: true }).filter((f) => f.endsWith('index.html'));
const read = (d, f) => readFileSync(join(d, f), 'utf8');
const urlOf = (f) => SITE + f.replace(/index\.html$/, '');

before(() => {
  dir = build(join(root, 'test/fixtures/none'));
  full = build(join(root, 'test/fixtures'));
});
after(() => [dir, full].forEach((d) => rmSync(d, { recursive: true, force: true })));

test('there is a page for every stain in every language', () => {
  assert.equal(pagesOf(dir).length, (stains.length + 1) * 3);
  for (const s of stains) for (const l of ['', 'ru/', 'id/']) assert.ok(existsSync(join(dir, l, 'stains', s.id, 'index.html')));
});

test('advice and sources are in the HTML without JavaScript', () => {
  const lang = { '': 'en', 'ru/': 'ru', 'id/': 'id' };
  const plain = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  for (const s of stains)
    for (const [p, l] of Object.entries(lang)) {
      const html = plain(read(dir, `${p}stains/${s.id}/index.html`));
      for (const f of Object.values(s.fabrics)) for (const i of Object.values(f).flat()) assert.ok(html.includes(i.text[l]), `${s.id} ${l}: ${i.text[l]}`);
    }
});

test('title, description, canonical and hreflang are right and unique', () => {
  const titles = new Set();
  for (const f of pagesOf(full)) {
    const html = read(full, f);
    const title = html.match(/<title>(.+?)<\/title>/)[1];
    const description = html.match(/<meta name="description" content="([^"]+)"/)[1];
    assert.ok(!titles.has(title), `repeated title: ${title}`);
    titles.add(title);
    assert.ok(description.length > 10 && description.length < 320, `${f}: description ${description.length}`);
    assert.equal(html.match(/<link rel="canonical" href="([^"]+)"/)[1], urlOf(f));
    const alternates = Object.fromEntries([...html.matchAll(/hreflang="([^"]+)" href="(https[^"]+)"/g)].map((m) => [m[1], m[2]]));
    assert.deepEqual(Object.keys(alternates), ['en', 'ru', 'id', 'x-default']);
    for (const url of Object.values(alternates)) assert.ok(existsSync(join(full, url.slice(SITE.length), 'index.html')), url);
    assert.equal((html.match(/<h1/g) ?? []).length, 1);
  }
});

test('every internal link and file exists', () => {
  for (const f of pagesOf(full)) {
    for (const [, link] of read(full, f).matchAll(/(?:href|src)="([^"#]+)"/g)) {
      if (/^https?:/.test(link)) continue;
      const path = new URL(link, urlOf(f)).href.slice(SITE.length).split('?')[0];
      assert.ok(existsSync(join(full, path.endsWith('/') || !path ? `${path}index.html` : path)), `${f}: ${link}`);
    }
  }
});

test('structured data uses only types and properties known to schema.org', () => {
  const check = (node) => {
    if (Array.isArray(node)) return node.forEach(check);
    if (!node || typeof node !== 'object') return;
    if (node['@type']) {
      assert.ok(vocabulary[node['@type']], `unknown type ${node['@type']}`);
      for (const key of Object.keys(node)) if (key !== '@type') assert.ok(vocabulary[node['@type']].includes(key), `${node['@type']}.${key}`);
    }
    Object.entries(node).forEach(([k, v]) => k !== '@context' && check(v));
  };
  const seen = new Set();
  for (const f of pagesOf(full)) {
    const data = JSON.parse(read(full, f).match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
    data['@graph'].forEach((n) => seen.add(n['@type']));
    check(data['@graph']);
  }
  assert.deepEqual([...seen].sort(), ['Article', 'BreadcrumbList', 'Dataset', 'HowTo', 'WebPage', 'WebSite']);
});

test('sitemap lists every page', () => {
  const urls = [...read(full, 'sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(urls.sort(), pagesOf(full).map(urlOf).sort());
});

test('the laundry guide appears only when its text is ready', () => {
  assert.equal(pagesOf(full).length - pagesOf(dir).length, 3);
  for (const f of pagesOf(dir)) assert.ok(!read(dir, f).includes('choosing-a-laundry'), f);
  for (const f of pagesOf(full)) assert.ok(read(full, f).includes('choosing-a-laundry-in-bali/'), f);
  assert.match(read(full, 'ru/choosing-a-laundry-in-bali/index.html'), /<h1>Sample heading ru<\/h1>\s*<p class="byline">Автор: TRAST Laundry, Bali, коммерческая прачечная<\/p>/);
  assert.match(read(full, 'ru/choosing-a-laundry-in-bali/index.html'), /<td data-label="A">1<\/td>\s*<td data-label="B">2<\/td>/);
});

test('the maintainer is one line in the footer', () => {
  for (const f of [...pagesOf(dir), '404.html']) {
    const page = read(dir, f).replace(/<script type="application\/ld\+json">.+?<\/script>/, '');
    assert.equal(page.split('TRAST').length - 1, 1, f);
  }
  assert.match(read(dir, 'index.html'), /Maintained by <a href="https:\/\/trastlaundry\.com\/">TRAST Laundry, Bali<\/a>, a commercial laundry</);
});

test('the service worker lists files that exist', () => {
  const files = JSON.parse(read(full, 'sw.js').match(/const FILES = (\[.+\]);/)[1]);
  assert.ok(files.length > 100);
  for (const f of files) {
    const path = f.split('?')[0];
    assert.ok(existsSync(join(full, path === './' || path.endsWith('/') ? join(path, 'index.html') : path)), f);
  }
});
