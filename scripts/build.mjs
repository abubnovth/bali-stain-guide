// Builds the static site into _site/. Set SITE_URL to override the address from site.config.json.
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasSteps, safetyFor } from '../lib/core.mjs';
import { BLOCKS, DELICATE, FABRICS, LABELS, LANGS } from '../lib/labels.mjs';
import { CHOOSING, readPage } from './content.mjs';
import { iconBody, markBody } from './icons.mjs';
import { articleData, homeData, stainData } from './jsonld.mjs';
import { AUTHOR, LANG_NAMES, LOCALES, MAINTAINER, UI } from './strings.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = process.env.OUT_DIR ?? join(root, '_site');
const contentDir = process.env.CONTENT_DIR ?? join(root, 'content');
const config = JSON.parse(readFileSync(join(root, 'site.config.json'), 'utf8'));
const base = `${(process.env.SITE_URL || config.siteUrl).replace(/\/+$/, '')}/`;
const basePath = new URL(base).pathname;

const read = (name) => JSON.parse(readFileSync(join(root, 'data', `${name}.json`), 'utf8'));
const stains = read('stains');
const sources = read('sources');
const safety = read('safety');
const sourceById = new Map(sources.map((s) => [s.id, s]));
const safetyById = new Map(safety.map((s) => [s.id, s]));
const choosing = readPage(CHOOSING, contentDir);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const prefix = (lang) => (lang === 'en' ? '' : `${lang}/`);
const hash = (data) => createHash('sha256').update(data).digest('hex').slice(0, 10);
/** Whole sentences up to about 170 characters, for meta description. */
function brief(text) {
  const sentences = text.match(/[^.!?]+[.!?]+/g) ?? [text];
  let result = sentences.shift().trim();
  for (const s of sentences) {
    if (result.length + s.length > 170) break;
    result += ` ${s.trim()}`;
  }
  return result;
}
const position = new Map(stains.map((s, i) => [s.id, i]));
const blot = (stain, cls) => `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true">${iconBody(stain, position.get(stain.id))}</svg>`;

// Pictograms follow the garment care label: a wash tub, a crossed sign, a circle for professional care.
const glyph = (d) => `<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const GLYPHS = {
  first_aid: glyph('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 7v5l3.5 2'),
  wash: glyph('M2.5 6.5 5 19.500h14l2.5-13 M3.3 10.500c1.5-1.3 3-1.3 4.4 0s2.9 1.3 4.3 0 2.9-1.3 4.3 0 2.9 1.3 4.4 0'),
  never: glyph('M12 4 21 19.500H3L12 4Z M4 4l16 17 M20 4 4 21'),
  pro_when: glyph('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M9.5 16.500v-9h3a2.7 2.7 0 0 1 0 5.400h-3'),
};
const SUN = glyph('M12 16.500a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Z M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.4 1.4 M17.6 17.6 19 19 M5 19l1.4-1.4 M17.6 6.4 19 5');

rmSync(out, { recursive: true, force: true });
const write = (path, text) => {
  mkdirSync(dirname(join(out, path)), { recursive: true });
  writeFileSync(join(out, path), text);
};

cpSync(join(root, 'site'), out, { recursive: true });
rmSync(join(out, 'sw.js'));
cpSync(join(root, 'data'), join(out, 'data'), { recursive: true });
for (const f of ['core.mjs', 'labels.mjs']) {
  mkdirSync(join(out, 'lib'), { recursive: true });
  cpSync(join(root, 'lib', f), join(out, 'lib', f));
}
cpSync(join(root, 'assets', 'app'), out, { recursive: true });

const version = (file) => `${file}?v=${hash(readFileSync(join(out, file)))}`;
const CSS = version('styles.css');
const THEME = version('theme.js');
const HOME = version('home.js');
const STAIN = version('stain.js');
const OFFLINE = version('offline.js');

const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'self'";

function layout({ lang, path, title, description, type = 'website', data, body, script, absolute = false, index = true }) {
  const t = UI[lang];
  const up = absolute ? basePath : relative(join('/', prefix(lang), path), '/') ? `${relative(join('/', prefix(lang), path), '/')}/` : './';
  const url = (l) => `${base}${prefix(l)}${path}`;
  const maintained = `${MAINTAINER.before[lang]}<a href="${MAINTAINER.url}">${MAINTAINER.name}</a>${MAINTAINER.after[lang]}`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<title>${esc(title)}</title>
${
  index
    ? `<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url(lang)}">
${LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${url(l)}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${url('en')}">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url(lang)}">
<meta property="og:locale" content="${LOCALES[lang]}">
<meta property="og:image" content="${base}social.png">`
    : '<meta name="robots" content="noindex">'
}
<meta name="theme-color" content="#f3f6fa" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0d1522" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${up}icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${up}icon-180.png">
<link rel="manifest" href="${up}manifest.webmanifest">
<link rel="preload" href="${up}fonts/onest-${lang === 'ru' ? 'cyrillic' : 'latin'}-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<script src="${up}${THEME}"></script>
<link rel="stylesheet" href="${up}${CSS}">
${script ? `<script type="module" src="${up}${script}"></script>\n` : ''}<script type="module" src="${up}${OFFLINE}"></script>
${data ? `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body>
<a class="skip" href="#main">${t.skip}</a>
<header class="top">
<a class="brand" href="${up}${prefix(lang)}"><svg class="mark" viewBox="0 0 64 64" aria-hidden="true">${markBody}</svg><span>${t.brand}</span></a>
${index ? `<nav aria-label="${t.langs}">${LANGS.map((l) => `<a href="${up}${prefix(l)}${path}" hreflang="${l}" lang="${l}" title="${LANG_NAMES[l]}"${l === lang ? ' aria-current="page"' : ''}>${l.toUpperCase()}</a>`).join('')}</nav>` : ''}
<button class="theme" type="button" aria-label="${t.theme}" title="${t.theme}" hidden>${SUN}</button>
</header>
<main id="main">
${body(up)}
</main>
<footer>
${choosing && index ? `<p><a href="${up}${prefix(lang)}${CHOOSING}/">${esc(choosing[lang].heading)}</a></p>\n` : ''}<p><a href="${config.repoUrl}">GitHub</a><span>MIT (${t.codeLicence})</span><a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0 (${t.dataLicence})</a></p>
<p>${maintained}</p>
</footer>
</body>
</html>
`;
}

const lower = (s) => s[0].toLowerCase() + s.slice(1);

function sourceList(item, lang) {
  const list = item.sources.map((id) => sourceById.get(id));
  const names = [...new Set(list.map((s) => s.publisher))].join('; ');
  return `<details><summary>${list.length > 1 ? UI[lang].sourcesMany : UI[lang].sources}: ${esc(names)}</summary>${list
    .map(
      (s) =>
        `<blockquote lang="en"><p>${esc(s.quote)}</p><footer><a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a><span lang="${lang}">${LABELS[lang].checked} <time datetime="${s.checked}">${s.checked}</time></span></footer></blockquote>`,
    )
    .join('')}</details>`;
}

function entry(item, lang, fabric = 'general') {
  const only = fabric === 'general' ? '' : `<span class="tag">${UI[lang].fabricOnly} ${lower(LABELS[lang].fabrics[fabric])}</span>`;
  const conflict = item.confidence === 'conflict' ? `<span class="tag conflict">${LABELS[lang].conflict}</span>` : '';
  return `<li data-fabric="${fabric}">${only}${conflict}<p>${esc(item.text[lang])}</p>${sourceList(item, lang)}</li>`;
}

const tile = (stain, lang, href) =>
  `<li data-id="${stain.id}"><a href="${href}">${blot(stain, 'blot')}<span>${esc(stain.name[lang])}</span></a></li>`;

const lastChecked = (ids) => ids.map((id) => sourceById.get(id).checked).sort().at(-1);
const stainSources = (s) => [...Object.values(s.fabrics).flatMap((f) => Object.values(f).flat()), ...(s.why ?? [])].flatMap((i) => i.sources);
const pages = [];

function add(path, modified, render) {
  for (const lang of LANGS) write(`${prefix(lang)}${path}index.html`, render(lang));
  pages.push({ path, modified });
}

add('', lastChecked(sources.map((s) => s.id)), (lang) => {
  const t = UI[lang];
  const index = stains.map(({ id, name, aliases }) => ({ id, name, aliases }));
  return layout({
    lang,
    path: '',
    title: t.homeTitle(stains.length),
    description: t.homeDescription,
    script: HOME,
    data: homeData({ lang, url: `${base}${prefix(lang)}`, base, repoUrl: config.repoUrl, count: stains.length, modified: lastChecked(sources.map((s) => s.id)), maintainer: MAINTAINER }),
    body: (up) => `<section class="intro">
<h1>${t.homeH1}</h1>
<p class="lead">${t.lead}</p>
<form class="search" role="search" hidden>
<label for="q">${t.searchLabel}</label>
<input id="q" name="q" type="search" placeholder="${t.searchPlaceholder}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">
<p class="status" role="status" data-found="${t.found}"></p>
</form>
</section>
<section aria-labelledby="all">
<h2 id="all" class="quiet">${t.allStains}</h2>
<div class="nothing" hidden><p>${t.notFound}</p><button type="button">${t.showAll}</button></div>
<ul class="tiles">
${stains.map((s) => tile(s, lang, `stains/${s.id}/`)).join('\n')}
</ul>
</section>
<section class="rules" aria-labelledby="safety">
<h2 id="safety">${t.safetyTitle}</h2>
<ul class="advice">
${safety.map((rule) => entry(rule, lang)).join('\n')}
</ul>
</section>
${choosing ? `<section class="guide"><h2><a href="${CHOOSING}/">${esc(choosing[lang].heading)}</a></h2><p>${esc(choosing[lang].description)}</p></section>\n` : ''}<section class="data" aria-labelledby="data">
<h2 id="data">${t.dataTitle}</h2>
<p>${t.dataText}</p>
<p class="files"><a href="${up}data/stains.json">stains.json</a><a href="${up}data/sources.json">sources.json</a><a href="${up}data/csv/advice.csv">advice.csv</a><a href="${config.repoUrl}">${t.source}</a></p>
</section>
<script type="application/json" id="index">${JSON.stringify(index).replace(/</g, '\\u003c')}</script>`,
  });
});

for (const stain of stains) {
  const modified = lastChecked(stainSources(stain));
  const related = stains.filter((s) => s.group === stain.group && s.id !== stain.id).slice(0, 6);
  add(`stains/${stain.id}/`, modified, (lang) => {
    const t = UI[lang];
    const l = LABELS[lang];
    const general = safetyFor(stain, 'general', safetyById);
    const delicate = DELICATE.flatMap((f) => safetyFor(stain, f, safetyById).filter((r) => !general.includes(r)).map((r) => [r, f]));
    const items = (block) => FABRICS.flatMap((f) => (stain.fabrics[f]?.[block] ?? []).map((i) => entry(i, lang, f))).join('\n');
    const chip = (f) =>
      `<label><input type="radio" name="fabric" value="${f}"${f === 'general' ? ' checked' : ''}${hasSteps(stain, f) ? ' data-steps' : ''}${DELICATE.includes(f) ? ' data-delicate' : ''}><span>${l.fabrics[f]}</span></label>`;
    return layout({
      lang,
      path: `stains/${stain.id}/`,
      title: stain.question[lang],
      description: brief(stain.answer[lang]),
      type: 'article',
      script: STAIN,
      data: stainData({ stain, lang, url: `${base}${prefix(lang)}stains/${stain.id}/`, home: `${base}${prefix(lang)}`, sourceById, modified }),
      body: () => `<div class="stain">
<div class="about">
<a class="back" href="../../">${t.back}</a>
${blot(stain, 'big')}
<h1>${esc(stain.question[lang])}</h1>
<p class="answer">${esc(stain.answer[lang])}</p>
</div>
<div>
<fieldset class="fabrics" hidden><legend>${t.fabricTitle}</legend>${FABRICS.map(chip).join('')}</fieldset>
<div class="care">
<div class="notice" role="status" data-none="${esc(l.noFabricSteps)}" data-general="${esc(l.generalFollows)}"></div>
<label class="gate" hidden><input type="checkbox"><span>${t.labelAllows}</span></label>
${BLOCKS.map(
  (block) => `<section class="block ${block}">
<h2>${GLYPHS[block]}${l.blocks[block]}</h2>
<ul class="advice">
${items(block)}
</ul>
<p class="empty"${stain.fabrics.general?.[block]?.length ? ' hidden' : ''}>${l.noData}</p>${
    block === 'pro_when' && choosing ? `\n<p class="more"><a href="../../${CHOOSING}/">${esc(choosing[lang].heading)}</a></p>` : ''
  }
</section>`,
).join('\n')}
${stain.reviewed_by_master ? `<p class="reviewed">${t.reviewed}: <time datetime="${stain.reviewed_by_master}">${stain.reviewed_by_master}</time></p>` : ''}
</div>
</div>
</div>
<section class="rules" aria-labelledby="safety">
<h2 id="safety">${l.safety}</h2>
<ul class="advice">
${[...delicate.map(([r, f]) => entry(r, lang, f)), ...general.map((r) => entry(r, lang))].join('\n')}
</ul>
</section>
${stain.why?.length ? `<section class="rules" aria-labelledby="why">\n<h2 id="why">${t.why}</h2>\n<ul class="advice">\n${stain.why.map((i) => entry(i, lang)).join('\n')}\n</ul>\n</section>\n` : ''}${
        related.length ? `<section aria-labelledby="more">\n<h2 id="more">${t.more}</h2>\n<ul class="tiles few">\n${related.map((s) => tile(s, lang, `../${s.id}/`)).join('\n')}\n</ul>\n</section>` : ''
      }`,
    });
  });
}

if (choosing) {
  add(`${CHOOSING}/`, null, (lang) =>
    layout({
      lang,
      path: `${CHOOSING}/`,
      title: choosing[lang].title,
      description: choosing[lang].description,
      type: 'article',
      data: articleData({ page: choosing[lang], lang, url: `${base}${prefix(lang)}${CHOOSING}/`, home: `${base}${prefix(lang)}`, maintainer: { name: AUTHOR, url: MAINTAINER.url } }),
      body: () => `<article class="text">
<a class="back" href="../">${UI[lang].back}</a>
<h1>${esc(choosing[lang].heading)}</h1>
<p class="byline">${UI[lang].author}: ${AUTHOR}${MAINTAINER.after[lang]}</p>
${choosing[lang].html}</article>`,
    }),
  );
}

write(
  '404.html',
  layout({
    lang: 'en',
    path: '',
    title: UI.en.notFoundTitle,
    absolute: true,
    index: false,
    body: (up) =>
      `<div class="text">${LANGS.map((l) => `<section lang="${l}"><h1>${UI[l].notFoundTitle}</h1><p>${UI[l].notFoundText} <a href="${up}${prefix(l)}">${UI[l].allStains}</a></p></section>`).join('\n')}</div>`,
  }),
);

write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages
  .flatMap(({ path, modified }) =>
    LANGS.map(
      (lang) =>
        `<url><loc>${base}${prefix(lang)}${path}</loc>${modified ? `<lastmod>${modified}</lastmod>` : ''}${LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${base}${prefix(l)}${path}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${base}${path}"/></url>`,
    ),
  )
  .join('\n')}
</urlset>
`,
);

write(
  'manifest.webmanifest',
  `${JSON.stringify(
    {
      name: UI.en.brand,
      short_name: 'Stains',
      description: UI.en.homeDescription,
      start_url: './',
      scope: './',
      display: 'standalone',
      background_color: '#f3f6fa',
      theme_color: '#f3f6fa',
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    null,
    2,
  )}\n`,
);

// The service worker gets the full list of files, so every page opens without a network.
const files = readdirSync(out, { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile())
  .map((d) => relative(out, join(d.parentPath, d.name)))
  .filter((f) => !/^(sitemap\.xml|social\.png|data\/(csv|schema)\/)/.test(f))
  .sort();
const cacheVersion = hash(files.map((f) => f + hash(readFileSync(join(out, f)))).join());
const urls = files.map((f) => ([CSS, THEME, HOME, STAIN, OFFLINE].find((v) => v.startsWith(`${f}?`)) ?? f).replace(/(^|\/)index\.html$/, '$1') || './');
write('sw.js', readFileSync(join(root, 'site', 'sw.js'), 'utf8').replace("'__VERSION__'", JSON.stringify(cacheVersion)).replace("'__FILES__'", JSON.stringify(urls)));

console.log(`_site: ${pages.length * LANGS.length} pages, ${stains.length} stains, ${base}${choosing ? '' : `, no ${CHOOSING} text yet`}`);
