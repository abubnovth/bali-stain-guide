const fabrics = document.querySelector('.fabrics');
const notice = document.querySelector('.notice');
const gate = document.querySelector('.gate');
const allows = gate.querySelector('input');
const answer = document.querySelector('.answer');
const radios = [...fabrics.querySelectorAll('input')];
const order = new Map([...document.querySelectorAll('.advice > li')].map((li, i) => [li, i]));

function show() {
  const chosen = radios.find((r) => r.checked);
  const fabric = chosen.value;
  const any = fabric === 'general';
  const delicate = 'delicate' in chosen.dataset;
  // Washing advice for any fabric stays hidden for silk and wool until the care label is checked.
  const locked = delicate && !allows.checked;
  gate.hidden = !delicate;
  answer.hidden = locked;

  const { none, general } = notice.dataset;
  notice.textContent = [
    any || 'steps' in chosen.dataset ? '' : none,
    any || locked ? '' : general,
  ].filter(Boolean).join(' ');

  for (const list of document.querySelectorAll('.advice')) {
    const section = list.closest('section');
    const steps = section.matches('.first_aid, .wash');
    const items = [...list.children];
    for (const li of items) {
      const own = li.dataset.fabric === fabric;
      li.hidden = !any && !own && (li.dataset.fabric !== 'general' || (steps && locked));
      li.classList.toggle('own', own && !any);
    }
    const first = (li) => (any ? li.dataset.fabric !== 'general' : li.dataset.fabric !== fabric);
    list.append(...items.sort((a, b) => first(a) - first(b) || order.get(a) - order.get(b)));
    const visible = items.some((li) => !li.hidden);
    const empty = section.querySelector('.empty');
    if (empty) {
      empty.hidden = visible;
      section.hidden = !visible && steps && locked;
    }
  }
}

function fromHash() {
  const wanted = radios.find((r) => r.value === location.hash.slice(1));
  if (wanted) wanted.checked = true;
  show();
}

fabrics.hidden = false;
fabrics.addEventListener('change', (event) => {
  history.replaceState(null, '', event.target.value === 'general' ? location.pathname : `#${event.target.value}`);
  show();
});
allows.addEventListener('change', show);
addEventListener('hashchange', fromHash);
fromHash();
