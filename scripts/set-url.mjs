// Sets the GitHub owner (and, if needed, the repository name) everywhere: node scripts/set-url.mjs <owner> [name]
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [owner, name] = process.argv.slice(2);
if (!/^[\w-]+$/.test(owner ?? '') || (name && !/^[\w.-]+$/.test(name))) {
  console.error('Usage: node scripts/set-url.mjs <owner> [name]');
  process.exit(2);
}
const root = new URL('../', import.meta.url);
const old = JSON.parse(readFileSync(new URL('site.config.json', root), 'utf8'));
const [oldOwner, oldName] = new URL(old.repoUrl).pathname.slice(1).split('/');
const next = name ?? oldName;
for (const file of ['site.config.json', 'package.json', 'package-lock.json', 'README.md', 'README.ru.md', 'README.id.md', 'CONTRIBUTING.md', 'LICENSE']) {
  const path = fileURLToPath(new URL(file, root));
  const text = readFileSync(path, 'utf8')
    .replaceAll(`${oldOwner}.github.io`, `${owner}.github.io`)
    .replaceAll(`github.com/${oldOwner}/`, `github.com/${owner}/`)
    .replaceAll(`github:${oldOwner}/`, `github:${owner}/`)
    .replaceAll(oldName, next);
  writeFileSync(path, text);
}
console.log(`https://${owner}.github.io/${next}/`);
