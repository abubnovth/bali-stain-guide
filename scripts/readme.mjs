// Fills the generated parts of README.md, README.ru.md and README.id.md between the markers.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LANGS } from '../lib/labels.mjs';
import { CHOOSING, readPage } from './content.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const COLUMNS = 5;
const read = (file) => JSON.parse(readFileSync(join(root, file), 'utf8'));

export const readmeFile = (lang) => (lang === 'en' ? 'README.md' : `README.${lang}.md`);

export function renderReadme(lang, { contentDir = join(root, 'content') } = {}) {
  const site = `${read('site.config.json').siteUrl}${lang === 'en' ? '' : `${lang}/`}`;
  const stains = read('data/stains.json');
  const cited = read('data/sources.json').map((s) => s.publisher);
  const count = (p) => cited.filter((c) => c === p).length;
  const publishers = [...new Set(cited)].sort((a, b) => count(b) - count(a));
  const guide = readPage(CHOOSING, contentDir);

  const cell = (s) =>
    `<td align="center" width="${100 / COLUMNS}%"><a href="${site}stains/${s.id}/"><img src="assets/icons/${s.id}.svg" width="72" height="72" alt=""><br>${s.name[lang]}</a></td>`;
  const rows = [];
  for (let i = 0; i < stains.length; i += COLUMNS) rows.push(`<tr>\n${stains.slice(i, i + COLUMNS).map(cell).join('\n')}\n</tr>`);

  const parts = {
    stains: `<table>\n${rows.join('\n')}\n</table>`,
    sources: publishers.map((p) => `- ${p}`).join('\n'),
    guide: guide ? `[${guide[lang].heading}](${site}${CHOOSING}/): ${guide[lang].description}` : '',
  };
  let text = readFileSync(join(root, readmeFile(lang)), 'utf8');
  for (const [name, body] of Object.entries(parts)) {
    const marked = new RegExp(`(<!-- ${name}:start -->\\n)[\\s\\S]*?(<!-- ${name}:end -->)`);
    if (!marked.test(text)) throw new Error(`${readmeFile(lang)}: no markers for "${name}"`);
    text = text.replace(marked, (_, start, end) => `${start}${body ? `${body}\n` : ''}${end}`);
  }
  return text;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const lang of LANGS) writeFileSync(join(root, readmeFile(lang)), renderReadme(lang));
  console.log('README: 3 languages');
}
