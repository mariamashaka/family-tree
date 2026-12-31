import { t, lang } from './i18n.js';

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el[k] = v;
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...kids.flat(Infinity).filter(x => x !== null && x !== undefined && x !== false));
  return el;
}

// pixel art: each letter is a colour, dot is empty
const colors = { k: '#000000', s: '#c98a5a', h: '#3b2415', g: '#1f7a4d', o: '#e8702a', w: '#ffffff', y: '#ffb000', b: '#7a4a22' };
const art = {
  male: ['..hhhh..', '.hhhhhh.', '.hsssss.', '.sksskS.', '.ssssss.', '..sooo..', '.gggggg.', 'gggggggg'],
  female: ['.hhhhhh.', 'hhhhhhhh', 'hhsssshh', 'hsksskSh', 'hssssssh', 'hhsoosh.', '.oooooo.', 'oooooooo'],
  unknown: ['..kkkk..', '.kyyyyk.', '.kk..yk.', '....yyk.', '...yyk..', '...kk...', '...yy...', '...kk...'],
  tree: ['..gggg..', '.gggggg.', 'ggoggggg', 'gggggogg', '.gggggg.', '...bb...', '...bb...', '..bbbb..'],
  people: ['.hh..hh.', '.ss..ss.', '.ss..ss.', 'gggg.ooo', 'ggggoooo', '.gg..oo.', '.kk..kk.', '.kk..kk.'],
  media: ['kkkkkkkk', 'kwwwwwwk', 'kwwwyywk', 'kwwwyywk', 'kwgwwwwk', 'kgggwgwk', 'kggggggk', 'kkkkkkkk'],
  settings: ['...kk...', '.k.kk.k.', '..kkkk..', 'kkk..kkk', 'kkk..kkk', '..kkkk..', '.k.kk.k.', '...kk...']
};
export function pixel(name) {
  let r = '';
  art[name].forEach((row, y) => [...row].forEach((c, x) => {
    const f = colors[c.toLowerCase()];
    if (f) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${f}"/>`;
  }));
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8" shape-rendering="crispEdges">${r}</svg>`);
}

const urls = new Map();
export function mediaUrl(m) {
  if (!urls.has(m.id)) urls.set(m.id, URL.createObjectURL(m.blob));
  return urls.get(m.id);
}
export function avatarSrc(p, media) {
  const m = media.find(x => x.id === p.avatar);
  return m ? mediaUrl(m) : pixel(p.sex === 'm' ? 'male' : p.sex === 'f' ? 'female' : 'unknown');
}
export const fullName = p => [p.name, p.surname].filter(Boolean).join(' ') || '?';
export const years = p => {
  const y = d => (String(d || '').match(/\d{4}/) || [''])[0];
  const a = y(p.birthDate), b = y(p.deathDate);
  return p.deceased || b ? `${a || '?'} – ${b || '?'}` : a;
};

export function layout() {
  document.documentElement.lang = lang();
  const page = document.body.dataset.page;
  const items = [['index.html', 'tree', 'tree'], ['people.html', 'people', 'people'], ['media.html', 'media', 'media'], ['settings.html', 'settings', 'settings']];
  document.getElementById('nav').replaceChildren(...items.map(([href, key, p]) =>
    h('a', { href, className: page === p ? 'on' : '' }, h('img', { className: 'px', src: pixel(key), alt: '' }), t(key))));
  navigator.storage?.persist?.();
  return document.getElementById('app');
}
export function toast(msg) {
  const el = h('div', { className: 'toast' }, msg);
  document.body.append(el);
  setTimeout(() => el.remove(), 2500);
}
export function field(label, input) { return h('div', {}, h('label', {}, label), input); }
