// schema.org markup. Every type and property used here is listed in test/fixtures/schemaorg-subset.json.
import { UI } from './strings.mjs';
import { LABELS } from '../lib/labels.mjs';

const CC_BY = 'https://creativecommons.org/licenses/by/4.0/';
const context = (graph) => ({ '@context': 'https://schema.org', '@graph': graph });

const breadcrumbs = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
});

export function homeData({ lang, url, base, repoUrl, count, modified, maintainer }) {
  const t = UI[lang];
  const file = (path, encodingFormat) => ({ '@type': 'DataDownload', contentUrl: `${base}data/${path}`, encodingFormat });
  return context([
    { '@type': 'WebSite', name: t.brand, url, inLanguage: lang, description: t.homeDescription },
    {
      '@type': 'Dataset',
      name: t.homeTitle(count),
      description: `${t.homeDescription} ${t.dataText}`,
      url,
      sameAs: repoUrl,
      license: CC_BY,
      isAccessibleForFree: true,
      inLanguage: ['en', 'ru', 'id'],
      dateModified: modified,
      maintainer: { '@type': 'Organization', name: maintainer.name, url: maintainer.url },
      distribution: [file('stains.json', 'application/json'), file('sources.json', 'application/json'), file('safety.json', 'application/json'), file('csv/advice.csv', 'text/csv')],
    },
  ]);
}

export function stainData({ stain, lang, url, home, sourceById, modified }) {
  const t = UI[lang];
  const general = stain.fabrics.general ?? {};
  const section = (block) => ({
    '@type': 'HowToSection',
    name: LABELS[lang].blocks[block],
    itemListElement: general[block].map((i) => ({ '@type': 'HowToStep', text: i.text[lang] })),
  });
  const sections = ['first_aid', 'wash'].filter((b) => general[b]?.length).map(section);
  const used = [...new Set(Object.values(stain.fabrics).flatMap((f) => Object.values(f).flat()).flatMap((i) => i.sources))];
  const common = {
    name: stain.question[lang],
    description: stain.answer[lang],
    url,
    inLanguage: lang,
    license: CC_BY,
    dateModified: modified,
    citation: used.map((id) => sourceById.get(id)).map((s) => ({ '@type': 'CreativeWork', name: s.title, url: s.url })),
  };
  return context([
    sections.length ? { '@type': 'HowTo', ...common, step: sections } : { '@type': 'WebPage', ...common },
    breadcrumbs([[t.brand, home], [stain.name[lang], url]]),
  ]);
}

export function articleData({ page, lang, url, home, maintainer }) {
  return context([
    {
      '@type': 'Article',
      headline: page.heading,
      description: page.description,
      url,
      inLanguage: lang,
      author: { '@type': 'Organization', name: maintainer.name, url: maintainer.url },
    },
    breadcrumbs([[UI[lang].brand, home], [page.heading, url]]),
  ]);
}
