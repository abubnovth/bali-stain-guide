import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const bin = fileURLToPath(new URL('../bin/stain.mjs', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8' });

test('prints advice with numbered sources', () => {
  const { status, stdout } = run('red', 'wine');
  assert.equal(status, 0);
  assert.match(stdout, /Red wine · Any washable fabric/);
  assert.match(stdout, /Right now\n  - .+ \[1\]/);
  assert.match(stdout, /\[1\] .+\n    https:/);
});

test('answers in Russian and Indonesian', () => {
  assert.match(run('кровь', '--lang', 'ru').stdout, /Сразу\n/);
  assert.match(run('darah', '-l', 'id').stdout, /Lakukan sekarang\n/);
});

test('warns about silk', () => {
  assert.match(run('blood', '-f', 'silk_wool').stdout, /only if the care label allows washing/);
});

test('--json gives the library result', () => {
  assert.equal(JSON.parse(run('blood', '--json').stdout).id, 'blood');
});

test('exit codes: 1 when nothing is found, 2 on a wrong call', () => {
  assert.equal(run('uranium').status, 1);
  assert.equal(run().status, 2);
  assert.equal(run('blood', '--fabric', 'leather').status, 2);
  assert.equal(run('blood', '--nope').status, 2);
  assert.equal(run('--help').status, 0);
});
