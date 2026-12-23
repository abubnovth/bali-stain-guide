// Draws assets/icons/*.svg: a blot in the colour of the stain with a line drawing on top.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Four blot outlines on a 64 px grid, each with its own splashes.
const BLOTS = [
  'M31 5c9-1 13 4 19 8s9 9 8 18c-1 8 1 13-5 19s-13 7-21 8-15 0-20-6-7-11-7-20 0-13 5-19S22 6 31 5Z M57.5 6.500a3 3 0 1 1-.1 0Z M6 52.500a2.2 2.2 0 1 1-.1 0Z',
  'M34 6c8 0 11 6 16 11s9 8 8 16-4 11-9 17-10 9-18 8-14-2-19-8-8-11-7-19 3-12 8-17S26 6 34 6Z M8.5 8.500a3.2 3.2 0 1 1-.1 0Z M58 51.500a2.3 2.3 0 1 1-.1 0Z',
  'M30 6c8-2 15 0 20 5s7 11 8 18-1 14-7 19-11 10-19 10-14-4-19-9S6 39 6 31s4-12 9-17S23 7 30 6Z M58.5 50a2.8 2.8 0 1 1-.1 0Z M53.5 3.500a2 2 0 1 1-.1 0Z',
  'M33 5c9 0 15 3 19 9s7 11 6 19-5 12-10 18-11 7-18 7-13-3-18-8S5 39 5 31s5-12 10-18S24 5 33 5Z M5.5 7.500a2.6 2.6 0 1 1-.1 0Z M57.5 53a3 3 0 1 1-.1 0Z',
];
const LIGHT = '#fff';
const DARK = '#101c2e';

// id: [colour of the stain, line colour, drawing on a 24 px grid]
const DRAWINGS = {
  sunscreen: ['#f4b63f', DARK, 'M8 9h8l-1 12H9L8 9Z M9.5 9V5.500h5V9 M12 12.700v.1 M12 17.500a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.600Z M4 3l1.2 1.2 M2.5 7H4 M20 3l-1.2 1.2 M21.5 7H20'],
  blood: ['#c3272f', LIGHT, 'M12 3c3.5 4.5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 2.5-6.5 6-11Z M9 14.500a3 3 0 0 0 2.5 2.8'],
  'red-wine': ['#7d1d3c', LIGHT, 'M7.5 3h9l.5 5a5 5 0 0 1-10 0l.5-5Z M7.2 7.500h9.6 M12 13v7 M8.5 21h7'],
  mildew: ['#5d6d54', LIGHT, 'M9 11.500a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z M16.5 14.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z M10 20a2.8 2.8 0 1 0 0-5.600A2.8 2.8 0 0 0 10 20Z M17 5.500v.1 M4.5 14.500v.1 M17.5 18.500v.1 M9 8v.1 M10 17.200v.1'],
  'cooking-oil': ['#e0a526', DARK, 'M10 3h4v4l2.5 3.500V20a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-9.500L10 7V3Z M12 12c1.3 1.7 2 2.6 2 3.700a2 2 0 0 1-4 0c0-1.1.7-2 2-3.700Z'],
  'coffee-tea': ['#7b4a28', LIGHT, 'M5 10h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5v-5Z M17 11.500h1.500a2.5 2.5 0 0 1 0 5H17 M9 3.500c-1 1.2 1 2.2 0 3.5 M13 3.500c-1 1.2 1 2.2 0 3.5'],
  chocolate: ['#56301f', LIGHT, 'M6 3.500h8.500c-.3 1.5.7 2 1.7 2 0 1.3.8 1.8 1.8 1.700V20.500H6v-17Z M12 5.500v15 M6 9.200h12 M6 14.800h12'],
  grass: ['#4a9638', LIGHT, 'M12 21c0-6 0-11 1.5-17 1 6 .5 11 .5 17 M10 21c0-5-1.5-9-5-12 .5 5 1.5 8.5 3 12 M16 21c.5-4 1.5-7 4-9.5 0 4-.5 6.5-2 9.5 M4 21h16'],
  'chewing-gum': ['#f08fb5', DARK, 'M4 14.5 13.5 5l5.5 5.500L9.5 20 4 14.500Z M8.5 10l5.5 5.5 M13.5 5c1-1.8 2.3-.2 3.5-1.200s2.6 1.2 1.8 2.3 1.3 2.7.2 4.4'],
  'candle-wax': ['#e9d29a', DARK, 'M8 11h8v10H8V11Z M12 11V8.5 M12 2.500c1.5 1.8 2 2.6 2 3.700a2 2 0 0 1-4 0c0-1.1.5-1.9 2-3.700Z M8 14c1.2 0 1 2.5 2 2.500s.8-2.5 2-2.5'],
  sweat: ['#cfd36c', DARK, 'M8.5 4 3 7l1.8 4.200L7 10.300V20h10v-9.700l2.2.9L21 7l-5.5-3a3.5 3.5 0 0 1-7 0Z M9.8 12v2 M14.2 12v2 M9.8 16.500v.1 M14.2 16.500v.1'],
  deodorant: ['#9db7d1', DARK, 'M7.5 11h9v9a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-9Z M8.5 11V7.500a3.5 3.5 0 0 1 7 0V11 M7.5 15h9'],
  rust: ['#b8541f', LIGHT, 'M12 3l7.8 4.500v9L12 21l-7.8-4.500v-9L12 3Z M12 15.500a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z'],
  'fruit-juice': ['#ee7d2d', LIGHT, 'M12 20.500a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z M12 4.500v16 M5.1 8.500l13.8 8 M18.9 8.500l-13.8 8'],
  'tomato-sauce': ['#d93a26', LIGHT, 'M12 8c5-2.5 8.5.5 8.5 5 0 4.3-3.5 7.5-8.5 7.500S3.5 17.3 3.5 13c0-4.5 3.5-7.5 8.5-5Z M12 8c-1.5 1.8-3 2-4.5 1.5 M12 8c1.5 1.8 3 2 4.5 1.5 M12 8c0-2 .5-3.5 2-4.5'],
  'soy-sauce': ['#3d251a', LIGHT, 'M10 3h4v3.500c0 2 3.5 3 3.5 7V20a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-6.500c0-4 3.5-5 3.5-7V3Z M6.5 13.500h11 M6.5 17.500h11'],
  urine: ['#ecd650', DARK, 'M4 6h16v3.500a8 8 0 0 1-5 7.500l-3 1.500L9 17a8 8 0 0 1-5-7.500V6Z M4 9.500c3 0 5 2.5 5.5 7 M20 9.500c-3 0-5 2.5-5.5 7 M6.5 7.700h1 M16.5 7.700h1'],
  'acne-cream': ['#d9e3ee', DARK, 'M6 3.500h12L15.5 16h-7L6 3.500Z M9.5 16h5v4.500h-5V16Z M8 7.500h8'],
  egg: ['#f6c94c', DARK, 'M11 4c4-1 6.5 1.5 8 4.500s2.5 6-.5 8.5-5 1-7.5 3-6 .5-7-3 1.5-4.5 1.5-7S7.5 5 11 4Z M12 15.500a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z'],
  'milk-dairy': ['#cfdeec', DARK, 'M7 9.5 9.5 5h5L17 9.500V20a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V9.500Z M9.5 5V3h5v2 M7 9.500h10 M7 16h10'],
  'paint-water-based': ['#2f7fd0', LIGHT, 'M5 4h12v5H5V4Z M17 6.500h3v5h-8.500V15 M10 15h3v6h-3v-6Z'],
  'smoke-odor': ['#737f8d', LIGHT, 'M7 21c-3-3.5 3-5.5 0-9s3-5.5 0-9 M12 21c-3-3.5 3-5.5 0-9s3-5.5 0-9 M17 21c-3-3.5 3-5.5 0-9s3-5.5 0-9'],
  crayon: ['#8651cc', LIGHT, 'M14.5 4.500l5 5L9 20H4v-5L14.5 4.500Z M12 7l5 5 M6.5 12.500l5 5 M17 2.5 21.5 7'],
  'nail-polish': ['#dd3a80', LIGHT, 'M9.5 3h5l.5 7H9l.5-7Z M9 10h6c2 1.5 3 3 3 5.500V20a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-4.500C6 13 7 11.5 9 10Z M9 17h6'],
  'soft-drink': ['#9a3524', LIGHT, 'M6.5 8h11L16 21H8L6.5 8Z M5 8h14 M12 8l1.5-5H17 M7.2 13h9.6'],
  mustard: ['#dcae17', DARK, 'M12 2.5 13.5 7h-3L12 2.500Z M9.5 7h5v2.500h-5V7Z M9.5 9.500C7.8 10.5 7 11.5 7 13v7a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-7c0-1.5-.8-2.5-2.5-3.5 M7 14.500h10 M7 18h10'],
  makeup: ['#cf4467', LIGHT, 'M9 12V6.500L15 3v9 M8 12h8v4H8v-4Z M7 16h10v5H7v-5Z'],
  'baby-food': ['#f0ab72', DARK, 'M7.5 3.500h9V7h-9V3.500Z M6 9.500A2.5 2.5 0 0 1 8.5 7h7A2.5 2.5 0 0 1 18 9.500V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9.500Z M9.5 13v.1 M14.5 13v.1 M9.5 16c1.5 1.5 3.5 1.5 5 0'],
  perfume: ['#b8a2e0', DARK, 'M6 11h10v9a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-9Z M9 11V8h4v3 M9 8V5h4v3 M13 6.500h2.5 M18.5 4v.1 M18.5 6.500v.1 M18.5 9v.1 M21 5.200v.1 M21 7.800v.1 M6 15.500h10'],
  'shoe-polish': ['#33333b', LIGHT, 'M3.5 7c1.5 1 3.5 1 5 0 1.5 4 4.5 5.5 8.5 6 2.5.4 3.5 2 3.5 4.500h-17V7Z M3.5 17.500V20h4v-2.5 M10.5 10.500l-1.5 1 M12.8 12.300l-1.3 1.2'],
  'mud-clay': ['#a4542f', LIGHT, 'M4 16l4-7 3 4 3-7 6 10 M3 20h18 M8 20v.1'],
  ink: ['#27418f', LIGHT, 'M12 3l5 9-3 5h-4l-3-5 5-9Z M12 3v8 M12 12.500a1 1 0 1 0 0-.1 M9.5 20.500h5'],
};

// Used until a new stain gets its own drawing.
const BY_GROUP = {
  protein: ['#c06a55', LIGHT],
  oil: ['#e0a526', DARK],
  tannin: ['#8a5530', LIGHT],
  dye: ['#c9a01a', DARK],
  combination: ['#c9683f', LIGHT],
  mineral: ['#a8623a', LIGHT],
  mold: ['#5d6d54', LIGHT],
  other: ['#71809a', LIGHT],
};
const DROP = 'M12 3c3.5 4.5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 2.5-6.5 6-11Z';

export const hasDrawing = (id) => id in DRAWINGS;

/** Inner markup of an icon, 64 x 64. */
export function iconBody({ id, group }, position) {
  const [colour, line, drawing] = DRAWINGS[id] ?? [...BY_GROUP[group], DROP];
  return (
    `<path fill="${colour}" stroke="#fff" stroke-opacity=".28" d="${BLOTS[position % BLOTS.length]}"/>` +
    `<path transform="translate(16.5 16.5) scale(1.3)" fill="none" stroke="${line}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="${drawing}"/>`
  );
}

/** The project mark: a clean blue blot with a plus. */
export const markBody = `<path fill="#1f45c4" d="${BLOTS[1]}"/><path fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" d="M32 20v24 M20 32h24"/>`;

export const icon = (stain, position) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${iconBody(stain, position)}</svg>\n`;

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const stains = JSON.parse(readFileSync(new URL('../data/stains.json', import.meta.url), 'utf8'));
  const dir = new URL('../assets/icons/', import.meta.url);
  mkdirSync(dir, { recursive: true });
  for (const f of readdirSync(dir)) rmSync(new URL(f, dir));
  stains.forEach((s, i) => writeFileSync(new URL(`${s.id}.svg`, dir), icon(s, i)));
  const plain = stains.filter((s) => !hasDrawing(s.id)).map((s) => s.id);
  console.log(`assets/icons: ${stains.length}${plain.length ? `, no own drawing yet: ${plain.join(', ')}` : ''}`);
}
