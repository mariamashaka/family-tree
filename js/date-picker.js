import { h, pixel } from './ui.js';
import { t } from './i18n.js';

const pad = n => String(n).padStart(2, '0');

// a text field (typing by hand) plus a pop-up calendar
export function dateInput(value, hint) {
  const input = h('input', { value: value || '', placeholder: hint });
  const open = h('button', { type: 'button', className: 'cal-open', title: t('pickDate'), onclick: () => picker(input) },
    h('img', { src: pixel('calendar'), alt: t('pickDate') }));
  return { input, el: h('div', { className: 'date-row' }, input, open) };
}

function picker(input) {
  const m = input.value.match(/^(?:(?:(\d{1,2})[./])?(\d{1,2})[./])?(\d{4})$/);
  const day = m && m[1] ? +m[1] : null;
  let year = m ? +m[3] : null;
  let month = m && m[2] >= 1 && m[2] <= 12 ? m[2] - 1 : 0;
  let view = year ? 'days' : 'years';
  let from = Math.floor((year || 1980) / 20) * 20;
  const box = h('div', { className: 'block cal' });
  const back = h('div', { className: 'overlay', onclick: e => { if (e.target === back) back.remove(); } }, box);
  const done = v => { input.value = v; back.remove(); };
  const btn = (label, onclick, className = 'plain') => h('button', { type: 'button', className, onclick }, label);

  function draw() {
    const head = h('div', { className: 'cal-head' },
      btn(year || '—', () => { view = 'years'; draw(); }, view === 'years' ? '' : 'plain'),
      year && btn(t('months')[month], () => { view = 'months'; draw(); }, view === 'months' ? '' : 'plain'));
    let body;
    if (view === 'years') {
      body = [
        h('div', { className: 'cal-head' },
          btn('◀', () => { from -= 20; draw(); }), h('b', {}, `${from} – ${from + 19}`), btn('▶', () => { from += 20; draw(); })),
        h('div', { className: 'grid g4' }, Array.from({ length: 20 }, (_, i) => from + i).map(y =>
          btn(y, () => { year = y; view = 'months'; draw(); }, y === year ? '' : 'plain')))
      ];
    } else if (view === 'months') {
      body = h('div', { className: 'grid g3' }, t('months').map((name, i) =>
        btn(name, () => { month = i; view = 'days'; draw(); }, i === month ? '' : 'plain')));
    } else {
      const first = new Date(2000, 0, 1);
      first.setFullYear(year, month, 1);
      const last = new Date(first);
      last.setFullYear(year, month + 1, 0);
      body = h('div', { className: 'grid g7' },
        t('week').map(w => h('b', {}, w)),
        Array.from({ length: (first.getDay() + 6) % 7 }, () => h('span')),
        Array.from({ length: last.getDate() }, (_, i) => i + 1).map(d =>
          btn(d, () => done(`${pad(d)}.${pad(month + 1)}.${year}`), d === day ? '' : 'plain')));
    }
    box.replaceChildren(head, ...[body].flat(),
      h('div', {},
        year && btn(t('yearOnly'), () => done(String(year)), 'green'),
        btn(t('noDate'), () => done('')),
        btn(t('cancel'), () => back.remove())));
  }
  draw();
  document.body.append(back);
}
