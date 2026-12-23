// Writes the same base as flat tables to data/csv/.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { BLOCKS, LANGS } from '../lib/labels.mjs';

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));
const out = new URL('../data/csv/', import.meta.url);

const cell = (value) => {
  const s = String(value ?? '');
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
const each = (value) => LANGS.map((l) => value[l]);

export function tables({ stains, sources, safety }) {
  const urls = new Map(sources.map((s) => [s.id, s.url]));
  const refs = (item) => [item.confidence, item.sources.join(' '), [...new Set(item.sources.map((id) => urls.get(id)))].join(' ')];
  const refHeader = ['confidence', 'source_ids', 'source_urls'];
  return {
    stains: [
      ['id', 'group', ...['name', 'aliases', 'question', 'answer'].flatMap((f) => LANGS.map((l) => `${f}_${l}`)), 'safety_ids', 'reviewed_by_master'],
      ...stains.map((s) => [
        s.id,
        s.group,
        ...each(s.name),
        ...each(s.aliases).map((a) => a.join('; ')),
        ...each(s.question),
        ...each(s.answer),
        (s.safety ?? []).join(' '),
        s.reviewed_by_master,
      ]),
    ],
    advice: [
      ['stain_id', 'fabric', 'block', 'position', ...LANGS.map((l) => `text_${l}`), ...refHeader],
      ...stains.flatMap((s) => [
        ...Object.entries(s.fabrics).flatMap(([fabric, blocks]) =>
          BLOCKS.flatMap((b) => (blocks[b] ?? []).map((item, i) => [s.id, fabric, b, i + 1, ...each(item.text), ...refs(item)])),
        ),
        ...(s.why ?? []).map((item, i) => [s.id, 'general', 'why', i + 1, ...each(item.text), ...refs(item)]),
      ]),
    ],
    safety: [['id', ...LANGS.map((l) => `text_${l}`), ...refHeader], ...safety.map((r) => [r.id, ...each(r.text), ...refs(r)])],
    sources: [['id', 'publisher', 'title', 'url', 'checked', 'quote'], ...sources.map((s) => [s.id, s.publisher, s.title, s.url, s.checked, s.quote])],
  };
}

export const toCsv = (rows) => rows.map((r) => r.map(cell).join(',')).join('\n') + '\n';

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync(out, { recursive: true });
  for (const [name, rows] of Object.entries(tables({ stains: read('stains'), sources: read('sources'), safety: read('safety') }))) {
    writeFileSync(new URL(`${name}.csv`, out), toCsv(rows));
    console.log(`data/csv/${name}.csv: ${rows.length - 1} rows`);
  }
}
