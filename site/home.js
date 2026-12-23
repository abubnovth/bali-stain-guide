import { createFinder } from './lib/core.mjs';

const find = createFinder(JSON.parse(document.getElementById('index').textContent));
const form = document.querySelector('.search');
const input = form.q;
const status = form.querySelector('.status');
const list = document.querySelector('.tiles');
const nothing = document.querySelector('.nothing');
const tiles = new Map([...list.children].map((li) => [li.dataset.id, li]));

function show() {
  const query = input.value.trim();
  const ids = query ? find(query).map((s) => s.id) : [...tiles.keys()];
  for (const li of tiles.values()) li.hidden = !ids.includes(li.dataset.id);
  list.append(...ids.map((id) => tiles.get(id)));
  nothing.hidden = ids.length > 0;
  status.textContent = query && ids.length ? `${status.dataset.found} ${ids.length}` : '';
  const url = new URL(location);
  if (query) url.searchParams.set('q', query);
  else url.searchParams.delete('q');
  history.replaceState(null, '', url);
}

form.hidden = false;
input.value = new URLSearchParams(location.search).get('q') ?? '';
if (input.value) show();
input.addEventListener('input', show);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const first = [...list.children].find((li) => !li.hidden);
  if (input.value.trim() && first) location.href = first.firstElementChild.href;
});
nothing.querySelector('button').addEventListener('click', () => {
  input.value = '';
  show();
  input.focus();
});
