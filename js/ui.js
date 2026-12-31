import { t, lang, setLang } from './i18n.js';
import { age } from './age.js';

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

export const pixel = name => `img/${name}.png`;

const urls = new Map();
export function mediaUrl(m) {
  if (!urls.has(m.id)) urls.set(m.id, URL.createObjectURL(m.blob));
  return urls.get(m.id);
}
export function avatarSrc(p, media) {
  const m = media.find(x => x.id === p.avatar);
  return m ? p.face || mediaUrl(m) : pixel(p.sex === 'm' ? 'male' : p.sex === 'f' ? 'female' : 'unknown');
}
export const fullName = p => [p.name, p.middle, p.surname].filter(Boolean).join(' ') || '?';
export const years = p => {
  const y = d => (String(d || '').match(/\d{4}/) || [''])[0];
  const a = y(p.birthDate), b = y(p.deathDate);
  const span = p.deceased || b ? `${a || '?'} – ${b || '?'}` : a;
  const n = age(p);
  return n ? `${span} (${n})` : span;
};

export function layout() {
  document.documentElement.lang = lang();
  const page = document.body.dataset.page;
  const items = [['index.html', 'tree', 'tree'], ['people.html', 'people', 'people'], ['media.html', 'media', 'media'], ['settings.html', 'settings', 'settings']];
  const switcher = h('div', { className: 'langs' }, Object.entries({ sw: 'SW', en: 'EN', ru: 'RU' }).map(([code, label]) =>
    h('button', { className: lang() === code ? 'on' : '', onclick: () => { setLang(code); location.reload(); } }, label)));
  const menu = h('nav', {}, items.map(([href, key, p]) =>
    h('a', { href, className: page === p ? 'on' : '' }, h('img', { className: 'px', src: pixel(key), alt: '' }), t(key))));
  document.getElementById('nav').replaceChildren(switcher, menu);
  navigator.storage?.persist?.();
  return document.getElementById('app');
}
export function toast(msg) {
  const el = h('div', { className: 'toast' }, msg);
  document.body.append(el);
  setTimeout(() => el.remove(), 2500);
}
export function field(label, input) { return h('div', {}, h('label', {}, label), input); }
