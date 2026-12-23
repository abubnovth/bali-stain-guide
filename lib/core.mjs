import { BLOCKS, DELICATE, FABRICS, LABELS, LANGS } from './labels.mjs';

// Words people type around the stain itself: the question, the garment and its colour.
const FILLER = new Set(
  ('a an the and or on in of off out from to for with my is it do does i can you how what get remove removing removal clean wash take stain stains spots mark marks ' +
    'clothes clothing shirt shirts tshirt dress trousers pants jeans fabric sheet sheets towel towels tablecloth white black coloured colored new old fresh dried ' +
    'как чем и или на с со от из в во для не мой моя можно вывести убрать удалить отстирать очистить снять пятно пятна пятен след следы ' +
    'одежда одежды одежде вещь вещи рубашка рубашки рубашке рубашку футболка футболки футболке футболку платье платья джинсы джинсов джинсах ткань ткани полотенце полотенца простыня простыни скатерть скатерти белый белая белое белой белого черной старое свежее ' +
    'cara menghilangkan membersihkan menghapus noda bekas di pada dari dan atau yang untuk apa bagaimana kena ' +
    'baju kaus kemeja celana kain pakaian handuk seprai sprei taplak putih hitam warna baru lama')
    .split(' '),
);

// Share of the query (by word rarity) a stain has to cover: one of two equally rare words is enough.
const MATCH = 0.46;

export function normalize(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

const tokenize = (text) => normalize(text).split(' ').filter(Boolean);

function withinOneEdit(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const rest = (s, n) => s.slice(i + n);
  if (a.length === b.length) {
    const swapped = a[i] === b[i + 1] && a[i + 1] === b[i] && rest(a, 2) === rest(b, 2);
    return swapped || rest(a, 1) === rest(b, 1);
  }
  return a.length > b.length ? rest(a, 1) === rest(b, 0) : rest(a, 0) === rest(b, 1);
}

/** 1 = same word, 0 = unrelated. Covers typing in progress, Russian endings and one typo. */
function similarity(query, word) {
  if (query === word) return 1;
  if (query.length >= 2 && word.startsWith(query)) return 0.9;
  const longest = Math.max(query.length, word.length);
  if (/\p{Script=Cyrillic}/u.test(query)) {
    let common = 0;
    while (common < query.length && query[common] === word[common]) common++;
    if (common >= 3 && common >= longest - 2) return 0.8;
  } else if (query === `${word}s`) {
    return 0.9;
  }
  if (longest >= 5 && query[0] === word[0] && withinOneEdit(query, word)) return 0.6;
  return 0;
}

/**
 * Search over records that have `id`, `name` and `aliases` in three languages.
 * Rare words weigh more than common ones, so "white shirt" alone does not match everything.
 */
export function createFinder(stains) {
  const index = stains.map((stain) => {
    const phrases = LANGS.flatMap((l) => [stain.name[l], ...(stain.aliases[l] ?? [])]);
    const names = new Set(LANGS.flatMap((l) => tokenize(stain.name[l])).concat(tokenize(stain.id)));
    return { stain, phrases: new Set(phrases.map(normalize)), names, words: new Set([...names, ...phrases.flatMap(tokenize)]) };
  });
  const rarity = (word) => {
    const n = index.filter((e) => [...e.words].some((w) => similarity(word, w) > 0)).length;
    return Math.log((index.length + 1) / (n || 1));
  };

  return function find(query, { limit = Infinity } = {}) {
    const phrase = normalize(query);
    const words = [...new Set(tokenize(query))].filter((w) => !FILLER.has(w));
    if (!words.length && !index.some((e) => e.phrases.has(phrase))) return [];
    const weights = words.map(rarity);
    const total = weights.reduce((a, b) => a + b, 0) || 1;
    return index
      .map((entry) => {
        let score = 0;
        words.forEach((word, i) => {
          let best = 0;
          for (const w of entry.words) best = Math.max(best, similarity(word, w) * (entry.names.has(w) ? 1 : 0.95));
          score += (best * weights[i]) / total;
        });
        if (entry.phrases.has(phrase)) score += 1;
        return { stain: entry.stain, score };
      })
      .filter((r) => r.score > MATCH)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((r) => r.stain);
  };
}

export function createGuide({ stains, sources, safety }) {
  const stainById = new Map(stains.map((s) => [s.id, s]));
  const sourceById = new Map(sources.map((s) => [s.id, s]));
  const safetyById = new Map(safety.map((s) => [s.id, s]));
  const findStain = createFinder(stains);

  function getAdvice(id, { fabric = 'general', lang = 'en' } = {}) {
    if (!FABRICS.includes(fabric)) throw new RangeError(`Unknown fabric "${fabric}". Use one of: ${FABRICS.join(', ')}`);
    if (!LANGS.includes(lang)) throw new RangeError(`Unknown language "${lang}". Use one of: ${LANGS.join(', ')}`);
    const stain = stainById.get(id);
    if (!stain) return null;

    const item = (scope) => (i) => ({
      text: i.text[lang],
      scope,
      confidence: i.confidence,
      sources: i.sources.map((s) => sourceById.get(s)),
    });
    const own = fabric === 'general' ? undefined : stain.fabrics[fabric];
    const general = stain.fabrics.general;
    const advice = {
      id,
      name: stain.name[lang],
      lang,
      fabric,
      question: stain.question[lang],
      answer: stain.answer[lang],
      hasFabricSteps: hasSteps(stain, fabric),
      checkLabelFirst: DELICATE.includes(fabric),
      notice: hasSteps(stain, fabric) ? null : LABELS[lang].noFabricSteps,
    };
    for (const block of BLOCKS) {
      advice[block] = [...(own?.[block] ?? []).map(item(fabric)), ...(general?.[block] ?? []).map(item('general'))];
    }
    advice.safety = safetyFor(stain, fabric, safetyById).map(item('general'));
    return advice;
  }

  return { stains, findStain, getAdvice };
}

/** True when a source says what to do with this fabric, not only what to avoid. */
export function hasSteps(stain, fabric) {
  const own = stain.fabrics[fabric];
  return Boolean(own?.first_aid?.length || own?.wash?.length);
}

/**
 * Safety rules for a stain. Silk and wool always get the bleach and ammonia rules.
 * A rule is left out when the advice already repeats it from the same sources.
 */
export function safetyFor(stain, fabric, safetyById) {
  const extra = fabric === 'silk_wool' ? ['bleach-silk-wool', 'ammonia-silk-wool'] : [];
  const key = (i) => [...i.sources].sort().join();
  const said = new Set(
    ['general', fabric].flatMap((f) => [...(stain.fabrics[f]?.never ?? []), ...(stain.fabrics[f]?.pro_when ?? [])]).map(key),
  );
  return [...new Set([...extra, ...(stain.safety ?? [])])].map((id) => safetyById.get(id)).filter((rule) => !said.has(key(rule)));
}
