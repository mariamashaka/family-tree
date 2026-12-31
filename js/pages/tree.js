import { loadAll } from '../db.js';
import { layout, h, avatarSrc, fullName, years } from '../ui.js';
import { childrenOf } from '../relations.js';
import { place, W, H, GY } from '../tree-layout.js';
import { t } from '../i18n.js';

const app = layout();
const { people, links, media } = await loadAll();
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const closed = new Set(store.get('ft-closed', []));
let zoom = store.get('ft-zoom', 1);
let focus = new URLSearchParams(location.search).get('focus') || store.get('ft-focus');
if (!people.some(p => p.id === focus)) focus = people[0]?.id;
store.set('ft-focus', focus);

const NS = 'http://www.w3.org/2000/svg';
function s(tag, attrs, text) {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  if (text) el.textContent = text;
  return el;
}
const cut = (v, n) => v && v.length > n ? v.slice(0, n - 1) + '…' : v || '';
const box = h('div', { className: 'scroll' });

function draw(center) {
  const pos = place(people, links, focus, closed);
  const width = Math.max(...[...pos.values()].map(v => v.x)) + W + 20;
  const height = Math.max(...[...pos.values()].map(v => v.y)) + H + 40;
  const svg = s('svg', { viewBox: `0 0 ${width} ${height}`, width: width * zoom, height: height * zoom });
  const line = (d, color, dash) => svg.append(s('path', { d, fill: 'none', stroke: color, 'stroke-width': 4, 'stroke-dasharray': dash || 'none' }));
  for (const l of links) {
    const a = pos.get(l.a), b = pos.get(l.b);
    if (!a || !b) continue;
    if (l.type === 'parent') {
      const mid = b.y - GY / 2;
      line(`M${a.x + W / 2} ${a.y + H}V${mid}H${b.x + W / 2}V${b.y}`, '#fff6dc');
    } else if (l.type === 'partner') {
      // partners who are not neighbours are joined under the cards, so the line is not read as someone else's
      const far = a.y !== b.y || Math.abs(a.x - b.x) > W * 1.5;
      const low = Math.max(a.y, b.y) + H + 18;
      line(far ? `M${a.x + W / 2 - 24} ${a.y + H}V${low}H${b.x + W / 2 - 24}V${b.y + H}`
        : `M${a.x + W / 2} ${a.y + 40}L${b.x + W / 2} ${b.y + 40}`, '#e8702a', l.former ? '8 8' : '');
    } else {
      line(`M${a.x + W / 2} ${a.y}V${a.y - 16}H${b.x + W / 2}V${b.y}`, '#ffb000', '4 4');
    }
  }
  for (const p of people) {
    const v = pos.get(p.id);
    if (!v) continue;
    const g = s('g', { transform: `translate(${v.x} ${v.y})`, style: 'cursor:pointer' });
    g.append(s('rect', { width: W, height: H, fill: p.id === focus ? '#ffb000' : '#fff6dc', stroke: '#000', 'stroke-width': 4 }));
    g.append(s('circle', { cx: W / 2, cy: 40, r: 34, fill: '#fff', stroke: '#000', 'stroke-width': 3 }));
    g.append(s('image', { href: avatarSrc(p, media), x: (W - 64) / 2, y: 8, width: 64, height: 64, preserveAspectRatio: 'xMidYMid slice', 'clip-path': 'circle(50%)', style: avatarSrc(p, media).startsWith('img/') ? 'image-rendering:pixelated' : '' }));
    const label = (txt, y, size, bold) => g.append(s('text', { x: W / 2, y, 'text-anchor': 'middle', 'font-size': size, 'font-weight': bold, fill: '#000' }, txt));
    label(cut(p.name || '?', 14), 90, 16, 700);
    label(cut(p.middle, 16), 106, 14, 400);
    label(cut(p.surname, 16), p.middle ? 122 : 107, 14, 400);
    label(years(p), p.middle ? 139 : 124, 13, 400);
    g.addEventListener('click', () => location.href = `person.html?id=${p.id}`);
    svg.append(g);
    if (childrenOf(links, p.id).length) {
      const b = s('g', { transform: `translate(${v.x + W - 14} ${v.y + H - 14})`, style: 'cursor:pointer' });
      b.append(s('rect', { width: 28, height: 28, fill: '#1f7a4d', stroke: '#000', 'stroke-width': 3 }),
        s('text', { x: 14, y: 21, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 700, fill: '#fff' }, closed.has(p.id) ? '+' : '−'));
      b.addEventListener('click', () => {
        closed.has(p.id) ? closed.delete(p.id) : closed.add(p.id);
        store.set('ft-closed', [...closed]);
        draw();
      });
      svg.append(b);
    }
  }
  box.replaceChildren(svg);
  if (center) {
    const f = pos.get(focus);
    box.scrollLeft = (f.x + W / 2) * zoom - box.clientWidth / 2;
    box.scrollTop = (f.y + H / 2) * zoom - box.clientHeight / 2;
  }
}

const setZoom = k => { zoom = Math.min(2, Math.max(0.4, zoom * k)); store.set('ft-zoom', zoom); draw(true); };
if (!people.length) {
  app.append(h('div', { className: 'block' }, h('p', {}, t('empty')), h('a', { className: 'btn', href: 'people.html' }, t('addPerson'))));
} else {
  app.append(box, h('button', { onclick: () => setZoom(1.25) }, '+'), h('button', { onclick: () => setZoom(0.8) }, '−'), h('p', {}, t('branchHint')));
  draw(true);
}
