import { loadAll, put, uid } from '../db.js';
import { layout, h, avatarSrc, fullName, years } from '../ui.js';
import { t } from '../i18n.js';

const app = layout();
const { people, media } = await loadAll();
people.sort((a, b) => fullName(a).localeCompare(fullName(b)));
const list = h('div', { className: 'block' });
const search = h('input', { placeholder: t('search'), oninput: () => draw() });
function draw() {
  const q = search.value.toLowerCase();
  const found = people.filter(p => fullName(p).toLowerCase().includes(q));
  list.replaceChildren(...(found.length ? found.map(p =>
    h('a', { className: 'person', href: `person.html?id=${p.id}` },
      h('img', { className: 'ava', src: avatarSrc(p, media), alt: '' }),
      h('div', {}, h('b', {}, fullName(p)), h('div', {}, years(p))))) : [people.length ? '—' : t('empty')]));
}
draw();
app.append(search,
  h('button', { onclick: async () => {
    const id = uid();
    await put('people', { id, name: '', surname: '', sex: '', stories: [] });
    location.href = `person.html?id=${id}&new=1`;
  } }, '+ ' + t('addPerson')),
  h('div', { style: 'height:14px' }), list);
