import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { tables, toCsv } from '../scripts/csv.mjs';
import { validate } from '../scripts/validate.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const load = () => Object.fromEntries(['stains', 'sources', 'safety'].map((n) => [n, JSON.parse(read(`data/${n}.json`))]));
const errorsAfter = (change) => {
  const data = load();
  change(data);
  return validate(data).errors.join('\n');
};

test('the base is valid', () => assert.deepEqual(validate(load()).errors, []));

test('the check catches broken data', () => {
  assert.match(errorsAfter((d) => (d.stains[0].fabrics.general.wash[0].sources = [])), /fewer than 1/);
  assert.match(errorsAfter((d) => (d.stains[0].fabrics.general.wash[0].sources = ['nope'])), /"nope" is not in sources/);
  assert.match(errorsAfter((d) => delete d.stains[0].name.id), /required property 'id'/);
  assert.match(errorsAfter((d) => (d.stains[0].answer.ru = ' ')), /pattern/);
  assert.match(errorsAfter((d) => (d.stains[0].fabrics.velvet = {})), /additional properties/);
  assert.match(errorsAfter((d) => (d.stains[1].id = d.stains[0].id)), /used twice/);
  assert.match(errorsAfter((d) => delete d.sources[0].quote), /required property 'quote'/);
  assert.match(errorsAfter((d) => (d.stains[0].safety = ['nope'])), /safety rule "nope"/);
});

test('CSV files hold the same base', () => {
  for (const [name, rows] of Object.entries(tables(load()))) assert.equal(read(`data/csv/${name}.csv`), toCsv(rows), name);
});
