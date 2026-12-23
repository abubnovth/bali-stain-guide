import { readFileSync } from 'node:fs';
import { createGuide } from './core.mjs';

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), 'utf8'));

const guide = createGuide({ stains: read('stains'), sources: read('sources'), safety: read('safety') });

export const { stains, findStain, getAdvice } = guide;
export { createGuide } from './core.mjs';
export { BLOCKS, FABRICS, LABELS, LANGS } from './labels.mjs';
