import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const SKIP = /^(node_modules|_site|\.git)(\/|$)/;
const TEXT = /\.(mjs|js|ts|json|md|css|svg|yml|csv|txt|webmanifest)$|LICENSE$|\.gitignore$/;
const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile())
  .map((d) => join(d.parentPath, d.name).slice(root.length))
  .filter((f) => !SKIP.test(f) && TEXT.test(f));
const own = files.filter((f) => !/^(package-lock\.json|data\/LICENSE|site\/fonts\/OFL\.txt|test\/repo\.test\.mjs)$/.test(f));

const scan = (list, pattern) =>
  list.flatMap((f) => [...readFileSync(join(root, f), 'utf8').matchAll(pattern)].map((m) => `${f}: ${m[0].slice(0, 60)}`));

test('no emails, local paths or keys in the repository', () => {
  assert.ok(own.length > 60);
  assert.deepEqual(scan(own, /[\w.+-]+@[\w-]+\.[a-z]{2,}\b/gi), []);
  assert.deepEqual(scan(own, /(?<![\w.:/])\/(home|agents|root|Users)\/|[A-Z]:\\Users/g), []);
  assert.deepEqual(scan(own, /gh[pousr]_\w{20,}|github_pat_\w+|AKIA[0-9A-Z]{16}|AIza[\w-]{30,}|sk-[\w-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY/g), []);
});

test('no emoji', () => {
  assert.deepEqual(scan(own, /\p{Extended_Pictographic}(?<![©®™])/gu), []);
});
