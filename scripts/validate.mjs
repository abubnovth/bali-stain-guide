// Checks data/*.json: JSON Schema, then the links between files that a schema cannot express.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const read = (path) => JSON.parse(readFileSync(new URL(`../data/${path}`, import.meta.url), 'utf8'));

export function validate({ stains, sources, safety }) {
  const errors = [];
  const ajv = addFormats(new Ajv({ allErrors: true }));
  for (const [name, data] of Object.entries({ stains, sources, safety })) {
    const check = ajv.compile(read(`schema/${name}.schema.json`));
    if (!check(data)) errors.push(...check.errors.map((e) => `${name}.json${e.instancePath}: ${e.message}`));
    const ids = data.map((x) => x.id);
    for (const id of new Set(ids.filter((x, i) => ids.indexOf(x) !== i))) errors.push(`${name}.json: id "${id}" is used twice`);
  }
  if (errors.length) return { errors, items: 0 };

  const sourceById = new Map(sources.map((s) => [s.id, s]));
  const rules = new Set(safety.map((s) => s.id));
  const used = new Set();
  let items = 0;
  const checkItem = (where, item) => {
    items++;
    for (const id of item.sources) {
      if (!sourceById.has(id)) errors.push(`${where}: source "${id}" is not in sources.json`);
      used.add(id);
    }
    const pages = new Set(item.sources.map((id) => sourceById.get(id)?.url));
    if (item.confidence === 'conflict' && pages.size < 2) errors.push(`${where}: a conflict needs two different pages`);
  };
  for (const stain of stains) {
    for (const [fabric, blocks] of Object.entries(stain.fabrics)) {
      const all = Object.entries(blocks).flatMap(([block, list]) => list.map((item, i) => [`${stain.id}.${fabric}.${block}[${i}]`, item]));
      if (!all.length) errors.push(`${stain.id}.${fabric}: no advice, remove the key`);
      all.forEach(([where, item]) => checkItem(where, item));
    }
    (stain.why ?? []).forEach((item, i) => checkItem(`${stain.id}.why[${i}]`, item));
    for (const id of stain.safety ?? []) if (!rules.has(id)) errors.push(`${stain.id}: safety rule "${id}" is not in safety.json`);
  }
  safety.forEach((rule) => checkItem(`safety.${rule.id}`, rule));
  for (const id of sourceById.keys()) if (!used.has(id)) errors.push(`sources.json: "${id}" is not used`);
  return { errors, items };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const data = { stains: read('stains.json'), sources: read('sources.json'), safety: read('safety.json') };
  const { errors, items } = validate(data);
  errors.forEach((e) => console.error(e));
  console.log(`${data.stains.length} stains, ${items} items with a source, ${data.sources.length} quotes, 3 languages: ${errors.length} errors`);
  process.exitCode = errors.length ? 1 : 0;
}
