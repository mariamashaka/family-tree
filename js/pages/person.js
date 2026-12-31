import { loadAll, put, del, uid, removePerson } from '../db.js';
import { layout, h, avatarSrc, fullName, years, field, toast } from '../ui.js';
import { parentsOf, childrenOf, partnersOf, siblingsOf, isAncestor } from '../relations.js';
import { uploader, mediaCard } from '../media-view.js';
import { t } from '../i18n.js';
import { crop } from '../cropper.js';
import { mediaUrl } from '../ui.js';
import { dateInput } from '../date-picker.js';

const app = layout();
const params = new URLSearchParams(location.search);
const id = params.get('id');
let data, p;
let tab = params.get('tab') || 'about';

async function load() {
  data = await loadAll();
  p = data.people.find(x => x.id === id);
  if (!p) { location.href = 'people.html'; return; }
  draw();
}
const byId = i => data.people.find(x => x.id === i);

function draw() {
  app.replaceChildren(
    h('div', { className: 'block row' },
      h('img', { className: 'ava big', src: avatarSrc(p, data.media), alt: '', onclick: async () => {
        const m = data.media.find(x => x.id === p.avatar);
        if (!m) { tab = 'media'; draw(); return; }
        const face = await crop(mediaUrl(m));
        if (face) { await put('people', { ...p, face }); load(); }
      } }),
      h('div', {}, h('h2', {}, fullName(p)), years(p)),
      h('a', { className: 'btn', href: `index.html?focus=${id}` }, t('center'))),
    h('div', { className: 'tabs' }, ['about', 'family', 'stories', 'media'].map(k =>
      h('button', { className: tab === k ? 'on' : '', onclick: () => { tab = k; draw(); } }, t(k)))),
    h('div', { style: 'height:14px' }),
    ({ about, family, stories, media: gallery })[tab]());
}

function about() {
  const inputs = {};
  const text = (k, extra = {}) => field(t(k), inputs[k] = h('input', { value: p[k] || '', ...extra }));
  const date = k => {
    const d = dateInput(p[k], t('dateHint'));
    inputs[k] = d.input;
    return field(t(k), d.el);
  };
  const sex = h('select', {}, [['', 'unknown'], ['m', 'male'], ['f', 'female']].map(([v, k]) => h('option', { value: v }, t(k))));
  sex.value = p.sex || '';
  const dead = h('input', { type: 'checkbox', checked: !!p.deceased, onchange: () => death.hidden = !dead.checked });
  const death = h('div', { hidden: !p.deceased }, date('deathDate'), text('deathPlace'));
  return h('div', { className: 'block' },
    text('name'), text('middle'), text('surname'), field(t('sex'), sex),
    date('birthDate'), text('birthPlace'), text('lived'), text('job'),
    h('label', {}, dead, t('deceased')), death,
    h('button', { className: 'green', onclick: async () => {
      for (const [k, i] of Object.entries(inputs)) p[k] = i.value.trim();
      p.sex = sex.value;
      p.deceased = dead.checked;
      if (!p.deceased) p.deathDate = p.deathPlace = '';
      await put('people', p);
      draw();
      toast(t('saved'));
    } }, t('save')),
    h('button', { className: 'red', onclick: async () => {
      if (!confirm(t('confirmDelete'))) return;
      await removePerson(id);
      location.href = 'people.html';
    } }, t('delete')));
}

const linkBetween = (type, x) => data.links.find(l => l.type === type && ((l.a === id && l.b === x) || (l.b === id && l.a === x)));
const addLink = (type, a, b) => data.links.some(l => l.type === type && ((l.a === a && l.b === b) || (type !== 'parent' && l.a === b && l.b === a)))
  ? null : put('links', { id: uid(), type, a, b });

function family() {
  const row = (x, type) => {
    const link = linkBetween(type, x);
    return h('div', { className: 'person' },
      h('a', { href: `person.html?id=${x}&tab=family` }, h('img', { className: 'ava', src: avatarSrc(byId(x), data.media), alt: '' })),
      h('a', { href: `person.html?id=${x}&tab=family`, style: 'color:inherit;flex:1' }, fullName(byId(x)) + (link?.former ? ` (${t('former')})` : '')),
      type === 'partner' && h('button', { className: 'plain', onclick: async () => { await put('links', { ...link, former: !link.former }); load(); } }, t('makeFormer')),
      link && h('button', { className: 'plain', onclick: async () => { if (confirm(t('unlink') + '?')) { await del('links', link.id); load(); } } }, '✕'));
  };
  const groups = [['parent', parentsOf], ['partner', partnersOf], ['child', childrenOf], ['sibling', siblingsOf]].map(([k, fn]) => {
    const ids = fn(data.links, id);
    return ids.length ? [h('h3', {}, t(k)), ids.map(x => row(x, k === 'child' ? 'parent' : k))] : null;
  });
  return h('div', {}, h('div', { className: 'block' }, groups), relativeForm());
}

function relativeForm() {
  const rel = h('select', { onchange: () => options() }, ['parent', 'partner', 'child', 'sibling'].map(k => h('option', { value: k }, t(k))));
  const who = h('select', { onchange: () => newBox.hidden = !!who.value },
    h('option', { value: '' }, t('newPerson')),
    data.people.filter(x => x.id !== id).map(x => h('option', { value: x.id }, `${t('existing')}: ${fullName(x)} ${years(x)}`)));
  const name = h('input'), middle = h('input'), surname = h('input', { value: p.surname || '' });
  const sex = h('select', {}, [['', 'unknown'], ['m', 'male'], ['f', 'female']].map(([v, k]) => h('option', { value: v }, t(k))));
  const newBox = h('div', {}, field(t('name'), name), field(t('middle'), middle), field(t('surname'), surname), field(t('sex'), sex));
  const extra = h('div');
  const check = (pid, on) => h('label', {}, h('input', { type: 'checkbox', value: pid, checked: on }), fullName(byId(pid)));
  function options() {
    extra.replaceChildren();
    if (rel.value === 'child') {
      const partners = partnersOf(data.links, id);
      // tick automatically only when there is one possible other parent
      if (partners.length) extra.append(h('label', {}, t('otherParents')), ...partners.map(x => check(x, partners.length === 1)));
    }
    if (rel.value === 'sibling') {
      const parents = parentsOf(data.links, id);
      if (parents.length) extra.append(h('label', {}, t('sharedParents')), ...parents.map(x => check(x, true)), h('small', {}, t('noParents')));
    }
  }
  options();
  return h('div', { className: 'block' }, h('h3', {}, t('addRelative')), field(t('relation'), rel), who, newBox, extra,
    h('button', { className: 'green', onclick: async () => {
      let other = who.value;
      if (!other) {
        if (!name.value.trim()) { name.focus(); return; }
        other = uid();
        await put('people', { id: other, name: name.value.trim(), middle: middle.value.trim(), surname: surname.value.trim(), sex: sex.value, stories: [] });
      }
      const ticked = [...extra.querySelectorAll('input:checked')].map(c => c.value).filter(x => x !== other);
      const r = rel.value;
      // nobody can be their own ancestor
      if ((r === 'parent' && isAncestor(data.links, id, other)) || (r === 'child' && isAncestor(data.links, other, id))) return;
      if (r === 'parent') await addLink('parent', other, id);
      if (r === 'partner') await addLink('partner', id, other);
      if (r === 'child') for (const par of [id, ...ticked]) await addLink('parent', par, other);
      if (r === 'sibling') {
        if (ticked.length) for (const par of ticked) await addLink('parent', par, other);
        else await addLink('sibling', id, other);
      }
      load();
    } }, t('add')));
}

function stories() {
  const form = (s) => {
    const title = h('input', { value: s?.title || '' }), text = h('textarea', { value: s?.text || '' }), teller = h('input', { value: s?.teller || '' });
    return h('div', {}, field(t('title'), title), field(t('storyText'), text), field(t('teller'), teller),
      h('button', { className: 'green', onclick: async () => {
        if (!text.value.trim() && !title.value.trim()) return;
        const v = { id: s?.id || uid(), title: title.value.trim(), text: text.value.trim(), teller: teller.value.trim() };
        p.stories = s ? p.stories.map(x => x.id === s.id ? v : x) : [...(p.stories || []), v];
        await put('people', p);
        draw();
      } }, t('save')));
  };
  return h('div', {}, (p.stories || []).map(s => {
    const box = h('div', { className: 'block' }, h('h3', {}, s.title), h('p', { style: 'white-space:pre-wrap' }, s.text),
      s.teller && h('i', {}, `${t('teller')}: ${s.teller}`), h('br'),
      h('button', { className: 'plain', onclick: () => box.replaceChildren(form(s)) }, t('edit')),
      h('button', { className: 'red', onclick: async () => {
        if (!confirm(t('confirmDelete'))) return;
        p.stories = p.stories.filter(x => x.id !== s.id);
        await put('people', p);
        draw();
      } }, t('delete')));
    return box;
  }), h('div', { className: 'block' }, h('h3', {}, t('addStory')), form()));
}

function gallery() {
  const mine = data.media.filter(m => m.people.includes(id));
  return h('div', {}, uploader(id, load), mine.map(m => mediaCard(m, data.people, p, load)));
}

await load();
