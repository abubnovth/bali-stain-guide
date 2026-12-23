import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { LANGS } from '../lib/labels.mjs';
import { readmeFile, renderReadme } from '../scripts/readme.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const fixtures = join(root, 'test', 'fixtures');

for (const lang of LANGS) {
  const file = readmeFile(lang);
  const text = readFileSync(join(root, file), 'utf8');

  test(`${file} is up to date with the data`, () => {
    assert.equal(text, renderReadme(lang), 'run "npm run build" and commit the README');
  });

  test(`${file}: every local link and picture exists`, () => {
    const links = [...text.matchAll(/(?:src|srcset|href)="([^"]+)"|\]\(([^)]+)\)/g)].map((m) => m[1] ?? m[2]).filter((l) => !/^https?:/.test(l));
    assert.ok(links.length > 30);
    for (const link of links) assert.ok(existsSync(join(root, link)), link);
  });

  test(`${file}: the code example prints what the comments say`, async () => {
    const code = text.match(/```js\n([\s\S]*?)```/)[1];
    const { name } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    assert.ok(code.includes(`from '${name}'`), name);
    const { findStain, getAdvice } = await import('../lib/index.mjs');
    const expected = [...code.matchAll(/^(advice\..+);\n\/\/ '(.+)'$/gm)];
    assert.equal(expected.length, 3);
    const body = code.replace(/^import .*$/m, '');
    const values = new Function('findStain', 'getAdvice', `${body}\nreturn [${expected.map((m) => m[1]).join(',')}];`)(findStain, getAdvice);
    assert.deepEqual(values, expected.map((m) => m[2]));
  });

  test(`${file}: the laundry guide is linked only when its text is ready`, () => {
    assert.match(renderReadme(lang, { contentDir: fixtures }), new RegExp(`\\[Sample heading ${lang}\\]\\(https://[^)]+/choosing-a-laundry-in-bali/\\)`));
    assert.doesNotMatch(renderReadme(lang, { contentDir: join(fixtures, 'none') }), /choosing-a-laundry/);
  });
}

test('animations stay under 3 MB', () => {
  for (const lang of LANGS)
    for (const theme of ['light', 'dark']) assert.ok(statSync(join(root, 'assets', `demo-${lang}-${theme}.webp`)).size < 3 * 1024 * 1024);
});
