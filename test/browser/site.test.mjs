// Opens the built site in Chromium. Run "npm run build" first.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { serve } from '../../scripts/serve.mjs';

const dir = process.env.OUT_DIR ?? fileURLToPath(new URL('../../_site', import.meta.url));
const pages = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('index.html')).map((f) => f.slice(0, -'index.html'.length)).sort();
let site;
let browser;

before(async () => {
  assert.ok(existsSync(dir), 'run "npm run build" first');
  site = await serve({ dir });
  browser = await chromium.launch();
});
after(async () => {
  await browser.close();
  site.close();
});

/** A page that collects console messages, failed requests and requests to other sites. */
async function open(options = {}) {
  const context = await browser.newContext({ serviceWorkers: 'block', ...options });
  const page = await context.newPage();
  const problems = [];
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && !m.text().includes('blocked by Playwright')) problems.push(`${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`exception: ${e.message}`));
  page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
  page.on('request', (r) => !r.url().startsWith(site.url) && problems.push(`outside request: ${r.url()}`));
  return { context, page, problems };
}

for (const width of [390, 1280]) {
  for (const colorScheme of ['light', 'dark']) {
    test(`every page at ${width} px, ${colorScheme}: no console errors, no outside requests, no sideways scroll`, { timeout: 180000 }, async () => {
      const { context, page, problems } = await open({ viewport: { width, height: 844 }, colorScheme });
      for (const path of pages) {
        await page.goto(site.url + path, { waitUntil: 'load' });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        if (overflow > 0) problems.push(`${path}: ${overflow} px wider than the screen`);
        if (problems.length) problems.push(`on ${path}`);
      }
      assert.deepEqual(problems, []);
      await context.close();
    });
  }
}

test('search: a word in any language leads to the stain, an unknown one says there is no data', async () => {
  const { context, page, problems } = await open({ viewport: { width: 390, height: 844 } });
  await page.goto(site.url);
  const shown = () => page.locator('.tiles li:visible').evaluateAll((l) => l.map((li) => li.dataset.id));
  for (const [query, id] of [['wine', 'red-wine'], ['кровь', 'blood'], ['kopi', 'coffee-tea'], ['choclate', 'chocolate']]) {
    await page.fill('#q', query);
    assert.equal((await shown())[0], id, query);
  }
  await page.fill('#q', 'uranium');
  assert.deepEqual(await shown(), []);
  assert.ok(await page.locator('.nothing').isVisible());
  await page.click('.nothing button');
  assert.ok((await shown()).length >= 30);
  await page.fill('#q', 'red wine');
  await page.press('#q', 'Enter');
  await page.waitForURL(/stains\/red-wine\//);
  await page.goto(`${site.url}ru/?q=${encodeURIComponent('кофе')}`);
  assert.equal((await shown())[0], 'coffee-tea');
  assert.deepEqual(problems, []);
  await context.close();
});

test('silk and wool: washing steps wait for the care label', async () => {
  const { context, page, problems } = await open({ viewport: { width: 390, height: 844 } });
  await page.goto(`${site.url}stains/red-wine/`);
  const steps = page.locator('.first_aid li:visible, .wash li:visible');
  assert.ok((await steps.count()) > 0);
  await page.check('[value="silk_wool"]', { force: true });
  assert.equal(await steps.count(), 0);
  assert.match(await page.locator('.notice').innerText(), /No verified steps for this fabric/);
  assert.match(await page.locator('.never li:visible').first().innerText(), /Do not bleach silk or wool/);
  await page.check('.gate input');
  assert.ok((await steps.count()) > 0);
  assert.match(page.url(), /#silk_wool$/);
  await page.reload();
  assert.ok(await page.locator('[value="silk_wool"]').isChecked());
  await page.check('[value="denim"]', { force: true });
  assert.ok(await page.locator('.gate').isHidden());
  assert.ok(await page.locator('.never').getByText('silk or wool').isHidden());
  assert.deepEqual(problems, []);
  await context.close();
});

test('the theme button works and is remembered', async () => {
  const { context, page } = await open({ colorScheme: 'light' });
  await page.goto(site.url);
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const light = await background();
  await page.click('.theme');
  const dark = await background();
  assert.notEqual(dark, light);
  await page.goto(`${site.url}ru/stains/blood/`);
  assert.equal(await background(), dark);
  await context.close();
});

test('text contrast is at least 4.5 in both themes', () => {
  const css = readFileSync(new URL('../../site/styles.css', import.meta.url), 'utf8');
  const themes = [css.match(/:root \{([^}]+)\}/)[1], css.match(/:root\[data-theme='dark'\] \{([^}]+)\}/)[1]];
  const luminance = (hex) => {
    const full = hex.length === 4 ? hex.replace(/[^#]/g, '$&$&') : hex;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(full.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  for (const theme of themes) {
    const c = Object.fromEntries([...theme.matchAll(/--([\w-]+): (#\w+)/g)].map((m) => [m[1], m[2]]));
    for (const [a, b] of [['ink', 'bg'], ['ink', 'surface'], ['muted', 'bg'], ['muted', 'surface'], ['accent', 'bg'], ['accent', 'surface'], ['never', 'surface'], ['on-accent', 'accent']]) {
      const [hi, lo] = [luminance(c[a]), luminance(c[b])].sort((x, y) => y - x);
      const ratio = (hi + 0.05) / (lo + 0.05);
      assert.ok(ratio >= 4.5, `${a} on ${b}: ${ratio.toFixed(2)}`);
    }
  }
});

test('without JavaScript every tip is still readable', async () => {
  const { context, page } = await open({ javaScriptEnabled: false });
  await page.goto(`${site.url}id/stains/red-wine/`);
  assert.equal(await page.locator('.care .advice > li:visible').count(), await page.locator('.care .advice > li').count());
  await context.close();
});

test('after the first visit the app works without a network', { timeout: 60000 }, async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(site.url);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  for (const path of ['', 'ru/', 'stains/rust/', 'ru/stains/blood/', 'id/stains/red-wine/']) {
    await page.goto(site.url + path);
    assert.ok(await page.locator('h1').first().isVisible(), path);
    assert.equal(await page.evaluate(() => document.fonts.ready.then(() => document.fonts.check('16px Onest'))), true, path);
  }
  await page.goto(`${site.url}ru/?q=${encodeURIComponent('вино')}`);
  assert.equal(await page.locator('.tiles li:visible').first().getAttribute('data-id'), 'red-wine');
  await page.goto(`${site.url}no-such-page/`);
  assert.match(await page.locator('h1').first().innerText(), /no such page/i);
  await context.close();
});
