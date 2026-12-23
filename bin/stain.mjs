#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { BLOCKS, FABRICS, LABELS, LANGS, findStain, getAdvice, stains } from '../lib/index.mjs';

const HELP = `Usage: stain <what you spilled> [--fabric <fabric>] [--lang en|ru|id] [--json]
       stain --list [--lang en|ru|id]

Fabrics: ${FABRICS.join(', ')}

Examples:
  stain red wine
  stain "красное вино" --lang ru
  stain darah --fabric silk_wool --lang id`;

function fail(message) {
  console.error(message);
  process.exit(2);
}

let args;
try {
  args = parseArgs({
    allowPositionals: true,
    options: {
      fabric: { type: 'string', short: 'f', default: 'general' },
      lang: { type: 'string', short: 'l', default: 'en' },
      list: { type: 'boolean' },
      json: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });
} catch (e) {
  fail(`${e.message}\n\n${HELP}`);
}
const { values, positionals } = args;
const query = positionals.join(' ');

if (!LANGS.includes(values.lang)) fail(`Unknown language "${values.lang}". Use one of: ${LANGS.join(', ')}`);
if (!FABRICS.includes(values.fabric)) fail(`Unknown fabric "${values.fabric}". Use one of: ${FABRICS.join(', ')}`);

const t = LABELS[values.lang];

if (values.list) {
  const width = Math.max(...stains.map((s) => s.id.length));
  for (const s of stains) console.log(`${s.id.padEnd(width)}  ${s.name[values.lang]}`);
} else if (values.help || !query) {
  console.log(HELP);
  process.exitCode = values.help ? 0 : 2;
} else {
  const [best, ...others] = findStain(query, { limit: 4 });
  if (!best) {
    if (values.json) console.log('null');
    else console.error(`"${query}": ${t.noData}`);
    process.exit(1);
  }
  const advice = getAdvice(best.id, values);
  if (values.json) console.log(JSON.stringify(advice, null, 2));
  else print(advice, others);
}

function print(advice, others) {
  const sources = [];
  const number = ({ url }) => {
    const known = sources.findIndex((s) => s.url === url);
    return known < 0 ? sources.length + 1 : known + 1;
  };
  const cite = (list) => {
    const numbers = list.map((s) => {
      const n = number(s);
      if (n > sources.length) sources.push(s);
      return n;
    });
    return [...new Set(numbers)].map((n) => `[${n}]`).join('');
  };
  const line = (i) => {
    const notes = [i.scope !== 'general' && t.fabrics[i.scope], i.confidence === 'conflict' && t.conflict].filter(Boolean);
    return `  - ${i.text} ${cite(i.sources)}${notes.length ? ` (${notes.join('; ')})` : ''}`;
  };

  console.log(`${advice.name} · ${t.fabrics[advice.fabric]}\n\n${advice.answer}`);
  if (advice.notice) console.log(`\n${advice.notice} ${t.generalFollows}${advice.checkLabelFirst ? ` ${t.labelFirst}` : ''}`);
  for (const block of BLOCKS) {
    console.log(`\n${t.blocks[block]}`);
    console.log(advice[block].length ? advice[block].map(line).join('\n') : `  ${t.noData}`);
  }
  console.log(`\n${t.safety}\n${advice.safety.map(line).join('\n')}\n`);
  sources.forEach((s, i) => console.log(`[${i + 1}] ${s.publisher}: ${s.title}\n    ${s.url} (${t.checked} ${s.checked})`));
  if (others.length) console.log(`\n? ${others.map((s) => `${s.name[advice.lang]} (${s.id})`).join(', ')}`);
}
