# Contributing

New stains, fabrics, translations and corrections are welcome. One rule has no exceptions: **advice is accepted only with a source**.

## What counts as a source

- university extension services;
- manufacturers of fabrics, garments and cleaning products, on their own sites;
- public health and safety agencies;
- textile care standards.

Blogs, forums, videos, answers of chat bots and "it worked for me" are not sources. The page has to be public and has to say what your tip says.

## Add a source

Append a record to `data/sources.json`:

```json
{
  "id": "s200",
  "title": "Title of the page",
  "publisher": "Who published it",
  "url": "https://example.org/page",
  "checked": "2026-12-23",
  "quote": "The exact words from the page that support the tip."
}
```

Copy the quote as it is, in the original language. `checked` is the day you opened the page.

## Add a stain

Append a record to `data/stains.json`. The fields are described in `data/schema/stains.schema.json`; the quickest start is to copy a similar stain.

- Fill `name`, `aliases`, `question`, `answer` and every `text` in `en`, `ru` and `id`. If you do not speak one of them, say so in the pull request.
- Put advice under the fabric the source names: `cotton_linen`, `synthetic`, `silk_wool`, `denim`, `white`, `colored`. If the source speaks about washable fabrics in general, use `general`.
- If the source says nothing about a fabric, leave the fabric out. Do not carry advice over from a similar one: the app will show that there is no verified data.
- If sources disagree, write what each of them says and set `"confidence": "conflict"`.
- `reviewed_by_master` stays `null` until a stain removal professional has checked the record.

A new stain gets a plain drop icon. To draw your own, add a line to `DRAWINGS` in `scripts/icons.mjs`.

## Check your change

```sh
npm ci
npm run validate
npm run build
npm test
```

`npm run build` also refreshes the CSV tables, the icons and the stain grid in the README files. Commit them together with the data.

The browser tests need Chromium:

```sh
npx playwright install chromium
npm run test:browser
```

By contributing you agree that code is published under MIT and data under CC BY 4.0.
