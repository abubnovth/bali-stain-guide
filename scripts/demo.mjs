// Records assets/demo-<lang>-<theme>.webp from the real pages: search, pick a fabric, read the source.
import { chromium } from 'playwright';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import { LANGS } from '../lib/labels.mjs';
import { serve } from './serve.mjs';

const SIZE = { width: 1000, height: 700 };
const FRAME = 80;
const QUERY = { en: 'red wine', ru: 'красное вино', id: 'anggur merah' };
const assets = fileURLToPath(new URL('../assets/', import.meta.url));
const site = await serve();
const browser = await chromium.launch();

async function record(lang, theme) {
  const context = await browser.newContext({ viewport: SIZE, colorScheme: theme, bypassCSP: true, serviceWorkers: 'block' });
  const page = await context.newPage();
  const frames = [];
  const delays = [];
  const shot = async (delay = FRAME) => {
    frames.push(await page.screenshot());
    delays.push(delay);
  };
  // A pointer drawn on top, because screenshots do not include one.
  const pointer = { x: 760, y: 560 };
  const draw = (pressed = false) =>
    page.evaluate(
      ({ x, y, pressed }) => {
        let dot = document.getElementById('demo-pointer');
        if (!dot) {
          dot = document.body.appendChild(document.createElement('div'));
          dot.id = 'demo-pointer';
          dot.style.cssText = 'position:fixed;z-index:9;width:26px;height:26px;margin:-13px;border-radius:50%;border:2px solid #fff;box-shadow:0 1px 6px #0008;pointer-events:none';
        }
        Object.assign(dot.style, { left: `${x}px`, top: `${y}px`, background: pressed ? '#1f45c4' : '#1f45c499', scale: pressed ? '0.75' : '1' });
      },
      { ...pointer, pressed },
    );
  const moveTo = async (target, dx = 0.5) => {
    const box = await target.boundingBox();
    const to = { x: box.x + box.width * dx, y: box.y + box.height / 2 };
    const from = { ...pointer };
    for (let i = 1; i <= 7; i++) {
      const k = 1 - (1 - i / 7) ** 3;
      pointer.x = from.x + (to.x - from.x) * k;
      pointer.y = from.y + (to.y - from.y) * k;
      await draw();
      await shot();
    }
    await draw(true);
    await shot(120);
  };
  const scrollTo = async (top) => {
    const from = await page.evaluate(() => scrollY);
    for (let i = 1; i <= 9; i++) {
      const k = i / 9;
      await page.evaluate((y) => scrollTo(0, y), from + (top - from) * (k * k * (3 - 2 * k)));
      await shot();
    }
  };

  await page.goto(site.url + (lang === 'en' ? '' : `${lang}/`));
  await page.evaluate(() => document.fonts.ready);
  await draw();
  await shot(900);
  const input = page.locator('#q');
  await moveTo(input, 0.3);
  await input.focus();
  for (const char of QUERY[lang]) {
    await page.keyboard.type(char);
    await shot(90);
  }
  await shot(500);
  const tile = page.locator('.tiles li[data-id="red-wine"] a');
  await moveTo(tile);
  await Promise.all([page.waitForURL(/red-wine/), tile.click()]);
  await page.evaluate(() => document.fonts.ready);
  await draw();
  await shot(1300);
  const silk = page.locator('.fabrics label', { has: page.locator('[value="silk_wool"]') });
  await moveTo(silk);
  await silk.click();
  await draw();
  await shot(1700);
  const gate = page.locator('.gate');
  await moveTo(gate, 0.05);
  await gate.locator('input').check();
  await draw();
  await shot(1400);
  await scrollTo(230);
  const source = page.locator('.first_aid li:not([hidden]) summary').first();
  await moveTo(source, 0.1);
  await source.click();
  await draw();
  await shot(1900);
  await scrollTo(await page.evaluate(() => document.querySelector('.never').getBoundingClientRect().top + scrollY - 40));
  await shot(1900);
  await context.close();

  const file = `${assets}demo-${lang}-${theme}.webp`;
  const { size } = await sharp(frames, { join: { animated: true } }).webp({ quality: 72, effort: 6, loop: 0, delay: delays, mixed: true }).toFile(file);
  console.log(`demo-${lang}-${theme}.webp: ${frames.length} frames, ${(delays.reduce((a, b) => a + b) / 1000).toFixed(1)} s, ${Math.round(size / 1024)} KB`);
}

for (const lang of LANGS) for (const theme of ['light', 'dark']) await record(lang, theme);
await browser.close();
site.close();
