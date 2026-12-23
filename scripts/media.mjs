// Draws the banners, the button, the app icons and the social image. Text becomes outlines, so it looks the same everywhere.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';
import sharp from 'sharp';
import { LANGS } from '../lib/labels.mjs';
import { iconBody, markBody } from './icons.mjs';
import { UI } from './strings.mjs';

const require = createRequire(import.meta.url);
const load = (subset, weight) => {
  const file = readFileSync(require.resolve(`@fontsource/onest/files/onest-${subset}-${weight}-normal.woff`));
  return opentype.parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
};
const FONTS = Object.fromEntries([500, 800].map((w) => [w, [load('latin', w), load('cyrillic', w)]]));
const stains = JSON.parse(readFileSync(new URL('../data/stains.json', import.meta.url), 'utf8'));
const place = new Map(stains.map((s, i) => [s.id, i]));
const assets = fileURLToPath(new URL('../assets/', import.meta.url));
mkdirSync(`${assets}app`, { recursive: true });

/** Text as an SVG path. Returns the path data and the width. */
function outline(text, x, y, size, weight, tracking = 0) {
  let d = '';
  let at = x;
  let before = null;
  for (const char of text) {
    const font = FONTS[weight].find((f) => f.charToGlyphIndex(char) > 0) ?? FONTS[weight][0];
    const glyph = font.charToGlyph(char);
    if (before?.font === font) at += (font.getKerningValue(before.glyph, glyph) * size) / font.unitsPerEm;
    d += glyph.getPath(at, y, size).toPathData(1);
    at += (glyph.advanceWidth * size) / font.unitsPerEm + tracking * size;
    before = { font, glyph };
  }
  return { d, width: at - x };
}

const TEXT = {
  en: { title: ['Stain', 'First Aid'], lines: ['What to do right now, how to wash', 'and what never to do. With sources.'], button: 'Open the app' },
  ru: { title: ['Первая помощь', 'при пятнах'], lines: ['Что делать сразу, как стирать', 'и чего не делать. С источниками.'], button: 'Открыть приложение' },
  id: { title: ['Pertolongan', 'Pertama Noda'], lines: ['Yang dilakukan sekarang, cara mencuci,', 'dan yang harus dihindari. Ada sumbernya.'], button: 'Buka aplikasi' },
};
const THEMES = {
  light: { bg: '#f3f6fa', ink: '#101c2e', muted: '#51607a', stitch: '#a9b8cb' },
  dark: { bg: '#152033', ink: '#eaf0f8', muted: '#9dadc4', stitch: '#4a5d7c' },
};
// The stains fade out towards the right edge, as if the cloth were being washed.
const BLOTS = [
  ['red-wine', 742, 52, 196, 1],
  ['coffee-tea', 700, 246, 128, 1],
  ['grass', 850, 226, 158, 0.95],
  ['tomato-sauce', 948, 60, 140, 0.8],
  ['sunscreen', 1018, 208, 122, 0.55],
  ['paint-water-based', 1096, 84, 104, 0.32],
  ['perfume', 1144, 216, 84, 0.16],
];

function banner(lang, theme, height = 420) {
  const c = THEMES[theme];
  const t = TEXT[lang];
  const shift = (height - 420) / 2 + 8;
  const size = Math.min(92, (92 * 580) / Math.max(...t.title.map((l) => outline(l, 0, 0, 92, 800, -0.03).width)));
  const title = t.title.map((l, i) => outline(l, 72, 142 + i * size * 1.03, size, 800, -0.03).d).join('');
  const top = 142 + size * 1.03 + 58;
  const lines = t.lines.map((l, i) => outline(l, 74, top + i * 36, 25, 500).d).join('');
  const blots = BLOTS.map(([id, x, y, s, opacity]) => {
    const stain = stains.find((v) => v.id === id);
    return `<g opacity="${opacity}" transform="translate(${x} ${y}) scale(${(s / 64).toFixed(3)})">${iconBody(stain, place.get(stain.id))}</g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 ${height}" role="img" aria-label="${UI[lang].brand}">
<rect width="1280" height="${height}" rx="32" fill="${c.bg}"/>
<rect x="16" y="16" width="1248" height="${height - 32}" rx="22" fill="none" stroke="${c.stitch}" stroke-width="2" stroke-dasharray="10 8"/>
<g transform="translate(0 ${shift})"><path fill="${c.ink}" d="${title}"/><path fill="${c.muted}" d="${lines}"/>${blots}</g>
</svg>
`;
}

for (const lang of LANGS) {
  for (const theme of Object.keys(THEMES)) writeFileSync(`${assets}banner-${lang}-${theme}.svg`, banner(lang, theme));
  const label = outline(TEXT[lang].button, 30, 37.5, 21, 500);
  const width = Math.round(label.width + 60);
  writeFileSync(
    `${assets}button-${lang}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="60" viewBox="0 0 ${width} 60" role="img" aria-label="${TEXT[lang].button}"><rect width="${width}" height="60" rx="16" fill="#1f45c4"/><path fill="#fff" d="${label.d}"/></svg>\n`,
  );
}

const mark = (scale, bg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${bg ? `<rect width="64" height="64" fill="${bg}"/>` : ''}<g transform="translate(${32 - 32 * scale} ${32 - 32 * scale}) scale(${scale})">${markBody}</g></svg>\n`;
writeFileSync(`${assets}app/icon.svg`, mark(1));
const png = (svg, width, file) => sharp(Buffer.from(svg), { density: 600 }).resize({ width }).png({ compressionLevel: 9 }).toFile(`${assets}app/${file}`);
await Promise.all([
  png(mark(1), 192, 'icon-192.png'),
  png(mark(1), 512, 'icon-512.png'),
  png(mark(0.68, '#f3f6fa'), 512, 'icon-512-maskable.png'),
  png(mark(0.86, '#f3f6fa'), 180, 'icon-180.png'),
  sharp(Buffer.from(banner('en', 'light', 640))).flatten({ background: '#f3f6fa' }).png({ palette: true }).toFile(`${assets}app/social.png`),
]);
console.log('assets: banners, buttons, app icons, social image');
