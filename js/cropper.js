import { h } from './ui.js';
import { t } from './i18n.js';

const SIZE = 320;

// choose the face inside a round frame; resolves with a small square picture, the original stays untouched
export function crop(src) {
  return new Promise(resolve => {
    const canvas = h('canvas', { width: SIZE, height: SIZE, className: 'crop' });
    const ctx = canvas.getContext('2d');
    const zoom = h('input', { type: 'range', min: 1, max: 8, step: 0.01, value: 1, oninput: () => setZoom(+zoom.value) });
    const img = new Image();
    let k = 1, x = 0, y = 0, base = 1;
    const size = () => [img.naturalWidth * base * k, img.naturalHeight * base * k];
    function draw() {
      const [w, hh] = size();
      x = Math.min(0, Math.max(SIZE - w, x));
      y = Math.min(0, Math.max(SIZE - hh, y));
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.drawImage(img, x, y, w, hh);
    }
    function setZoom(next) {
      next = Math.min(8, Math.max(1, next));
      const f = next / k, c = SIZE / 2;
      x = c - (c - x) * f;
      y = c - (c - y) * f;
      k = next;
      zoom.value = k;
      draw();
    }
    const fingers = new Map();
    const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); };
    canvas.onpointerup = canvas.onpointercancel = e => fingers.delete(e.pointerId);
    canvas.onpointermove = e => {
      const last = fingers.get(e.pointerId);
      if (!last) return;
      const before = fingers.size === 2 ? spread() : 0;
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (fingers.size === 2) { if (before) setZoom(k * spread() / before); return; }
      const ratio = SIZE / canvas.getBoundingClientRect().width;
      x += (e.clientX - last.x) * ratio;
      y += (e.clientY - last.y) * ratio;
      draw();
    };
    const close = value => { back.remove(); resolve(value); };
    const back = h('div', { className: 'overlay' }, h('div', { className: 'block cal' },
      h('p', {}, t('cropHint')),
      h('div', { className: 'crop-frame' }, canvas),
      zoom,
      h('button', { type: 'button', className: 'green', onclick: () => {
        const out = h('canvas', { width: 400, height: 400 });
        out.getContext('2d').drawImage(canvas, 0, 0, 400, 400);
        close(out.toDataURL('image/jpeg', 0.9));
      } }, t('save')),
      h('button', { type: 'button', className: 'plain', onclick: () => close(null) }, t('cancel'))));
    img.onload = () => {
      base = SIZE / Math.min(img.naturalWidth, img.naturalHeight);
      const [w, hh] = size();
      x = (SIZE - w) / 2;
      y = (SIZE - hh) / 2;
      document.body.append(back);
      draw();
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
