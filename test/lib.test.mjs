import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BLOCKS, FABRICS, LANGS, createGuide, findStain, getAdvice, stains } from '../lib/index.mjs';

const first = (q) => findStain(q)[0]?.id;

test('every name and alias in every language finds its own stain first', () => {
  for (const s of stains)
    for (const l of LANGS) for (const q of [s.name[l], ...s.aliases[l]]) assert.equal(first(q), s.id, `${l}: ${q}`);
});

test('finds a stain from a whole question, an ending, a typo or an unfinished word', () => {
  const cases = {
    'how do I get red wine out of my shirt': 'red-wine',
    'RED WINE!': 'red-wine',
    choclate: 'chocolate',
    'red wi': 'red-wine',
    'чем вывести пятно от красного вина': 'red-wine',
    вина: 'red-wine',
    кровью: 'blood',
    'cara menghilangkan noda darah di baju': 'blood',
    'coca cola': 'soft-drink',
    'губная помада': 'makeup',
    'кофе с молоком': 'coffee-tea',
    mold: 'mildew',
    ржавчину: 'rust',
  };
  for (const [q, id] of Object.entries(cases)) assert.equal(first(q), id, q);
});

test('returns nothing for a stain that is not in the base', () => {
  for (const q of ['', '   ', '?', 'zzzz', 'uranium', 'white shirt', 'белая рубашка', 'baju putih', 'stain', 'пятно', 'noda']) assert.deepEqual(findStain(q), [], q);
});

test('limit cuts the list', () => {
  assert.ok(findStain('sauce').length > 1);
  assert.equal(findStain('sauce', { limit: 1 }).length, 1);
});

test('every piece of advice has a source with a quote and a link', () => {
  for (const s of stains)
    for (const fabric of FABRICS)
      for (const lang of LANGS) {
        const advice = getAdvice(s.id, { fabric, lang });
        for (const item of [...BLOCKS, 'safety'].flatMap((b) => advice[b])) {
          assert.ok(item.text.trim());
          assert.ok(item.sources.length);
          for (const src of item.sources) assert.ok(src.quote && /^https?:/.test(src.url) && src.checked);
        }
      }
});

const base = {
  sources: [{ id: 's1', title: 'T', publisher: 'P', url: 'https://example.org/', checked: '2026-01-01', quote: 'Q' }],
  safety: ['bleach-silk-wool', 'ammonia-silk-wool'].map((id) => ({ id, text: { en: id, ru: id, id }, sources: ['s1'], confidence: 'documented' })),
};
const item = (text) => ({ text: { en: text, ru: text, id: text }, sources: ['s1'], confidence: 'documented' });
const l10n = (en) => ({ en, ru: en, id: en });
const guide = createGuide({
  ...base,
  stains: [
    {
      id: 'ink',
      name: l10n('Ink'),
      aliases: { en: [], ru: [], id: [] },
      question: l10n('?'),
      answer: l10n('!'),
      fabrics: { general: { wash: [item('wash it')] }, denim: { first_aid: [item('blot denim')] }, silk_wool: { never: [item('no bleach')] } },
    },
  ],
});

test('general advice is never passed off as advice for the chosen fabric', () => {
  const denim = guide.getAdvice('ink', { fabric: 'denim' });
  assert.equal(denim.hasFabricSteps, true);
  assert.equal(denim.notice, null);
  assert.equal(denim.first_aid[0].scope, 'denim');
  assert.equal(denim.wash[0].scope, 'general');

  const synthetic = guide.getAdvice('ink', { fabric: 'synthetic', lang: 'ru' });
  assert.equal(synthetic.hasFabricSteps, false);
  assert.match(synthetic.notice, /Проверенных шагов для этой ткани нет/);
});

test('silk and wool: a ban alone does not count as steps, bleach and ammonia rules are always there', () => {
  const silk = guide.getAdvice('ink', { fabric: 'silk_wool' });
  assert.equal(silk.hasFabricSteps, false);
  assert.equal(silk.checkLabelFirst, true);
  assert.equal(silk.never[0].scope, 'silk_wool');
  for (const s of stains) {
    const { never, safety } = getAdvice(s.id, { fabric: 'silk_wool' });
    assert.ok([...never, ...safety].some((i) => /bleach silk/i.test(i.text)), s.id);
  }
});

test('unknown stain, fabric and language', () => {
  assert.equal(getAdvice('no-such-stain'), null);
  assert.throws(() => getAdvice('blood', { fabric: 'leather' }), RangeError);
  assert.throws(() => getAdvice('blood', { lang: 'fr' }), RangeError);
});
