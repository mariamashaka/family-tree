import { put, del, get, uid, all } from './db.js';
import { h, mediaUrl, fullName, field, toast } from './ui.js';
import { t } from './i18n.js';
import { crop } from './cropper.js';

async function save(blob, name, personId) {
  await put('media', { id: uid(), blob, type: blob.type, name, caption: '', year: '', people: personId ? [personId] : [], star: false, added: Date.now() });
}

export function uploader(personId, done) {
  const file = h('input', { type: 'file', multiple: true, accept: 'image/*,video/*,audio/*', onchange: async () => {
    for (const f of file.files) await save(f, f.name, personId);
    done();
  } });
  let rec;
  const btn = h('button', { onclick: async () => {
    if (rec) { rec.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const parts = [];
      rec = new MediaRecorder(stream);
      rec.ondataavailable = e => parts.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach(x => x.stop());
        await save(new Blob(parts, { type: rec.mimeType }), 'voice', personId);
        rec = null;
        done();
      };
      rec.start();
      btn.textContent = t('stop');
      btn.className = 'red';
    } catch { toast(t('noMic')); }
  } }, t('record'));
  return h('div', { className: 'block' }, field(t('upload'), file), btn);
}

export function mediaCard(m, people, person, done) {
  const kind = m.type.split('/')[0];
  const src = mediaUrl(m);
  const view = kind === 'image' ? h('img', { className: 'thumb', src, alt: m.caption })
    : h(kind === 'video' ? 'video' : 'audio', { src, controls: true, style: 'width:100%' });
  const caption = h('input', { value: m.caption });
  const year = h('input', { value: m.year, inputMode: 'numeric' });
  const checks = people.map(p => {
    const c = h('input', { type: 'checkbox', checked: m.people.includes(p.id), value: p.id });
    return h('label', {}, c, fullName(p));
  });
  const update = async extra => {
    const who = checks.map(l => l.firstChild).filter(c => c.checked).map(c => c.value);
    await put('media', { ...m, caption: caption.value.trim(), year: year.value.trim(), people: who, ...extra });
    done();
  };
  return h('div', { className: 'block' }, view,
    field(t('caption'), caption), field(t('year'), year),
    h('details', {}, h('summary', {}, t('onPhoto')), checks),
    h('button', { className: 'green', onclick: async () => { await update(); toast(t('saved')); } }, t('save')),
    h('button', { className: m.star ? '' : 'plain', onclick: () => update({ star: !m.star }) }, (m.star ? '★ ' : '☆ ') + t('best')),
    person && kind === 'image' && h('button', { className: person.avatar === m.id ? '' : 'plain', onclick: async () => {
      const face = await crop(src);
      if (!face) return;
      await put('people', { ...await get('people', person.id), avatar: m.id, face });
      done();
    } }, t(person.avatar === m.id ? 'cropAgain' : 'avatar')),
    h('button', { className: 'red', onclick: async () => {
      if (!confirm(t('confirmDelete'))) return;
      for (const p of await all('people')) if (p.avatar === m.id) await put('people', { ...p, avatar: '', face: '' });
      await del('media', m.id);
      done();
    } }, t('delete')));
}
