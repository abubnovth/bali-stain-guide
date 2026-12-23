// Optional pages written in Markdown: content/<slug>/{en,ru,id}.md.
// A page appears on the site and in the README only when all three languages are there.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { marked } from 'marked';
import { LANGS } from '../lib/labels.mjs';

export const CHOOSING = 'choosing-a-laundry-in-bali';

const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// Repeats the column name in every cell, so that a phone can show each row as a card.
const labelCells = (html) =>
  html.replace(/<table>[\s\S]*?<\/table>/g, (table) => {
    const heads = [...table.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => plain(m[1]).replace(/"/g, '&quot;'));
    return table.replace(/<tbody>[\s\S]*<\/tbody>/, (body) =>
      body.replace(/<tr>[\s\S]*?<\/tr>/g, (row) => {
        let i = 0;
        return row.replace(/<td/g, () => `<td data-label="${heads[i++]}"`);
      }),
    );
  });

function parse(text) {
  const meta = {};
  const front = text.match(/^---\n([\s\S]*?)\n---\n/);
  for (const line of front?.[1].split('\n') ?? []) {
    const m = line.match(/^(\w+):\s*(.*)$/);
    if (m) meta[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2');
  }
  let body = front ? text.slice(front[0].length) : text;
  const h1 = body.match(/^\s*#\s+(.+)\n/);
  if (h1) body = body.replace(h1[0], '');
  const html = labelCells(marked.parse(body));
  const first = html.match(/<p>([\s\S]*?)<\/p>/);
  return {
    heading: h1?.[1].trim() ?? meta.title,
    title: meta.title ?? h1?.[1].trim(),
    description: meta.description ?? plain(first?.[1] ?? '').slice(0, 300),
    html,
  };
}

export function readPage(slug, dir) {
  const files = LANGS.map((l) => join(dir, slug, `${l}.md`));
  if (!files.every(existsSync)) return null;
  const page = Object.fromEntries(LANGS.map((l, i) => [l, parse(readFileSync(files[i], 'utf8'))]));
  for (const l of LANGS) if (!page[l].title || !page[l].description) throw new Error(`${slug}/${l}.md needs a title and a first paragraph`);
  return page;
}
