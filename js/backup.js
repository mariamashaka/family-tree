import { loadAll, put } from './db.js';

const toData = blob => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
export function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const stamp = () => new Date().toLocaleDateString('en-CA');

export async function exportAll() {
  const { people, links, media } = await loadAll();
  // built as parts so large media do not make one giant string
  const parts = ['{"app":"family-tree","version":1,"people":', JSON.stringify(people), ',"links":', JSON.stringify(links), ',"media":['];
  for (let i = 0; i < media.length; i++) {
    const { blob, ...m } = media[i];
    parts.push(i ? ',' : '', JSON.stringify({ ...m, data: await toData(blob) }));
  }
  parts.push(']}');
  download(new Blob(parts, { type: 'application/json' }), `family-tree-${stamp()}.json`);
}

export async function importAll(file) {
  const d = JSON.parse(await file.text());
  if (d.app !== 'family-tree') throw new Error('not a backup');
  for (const p of d.people) await put('people', p);
  for (const l of d.links) await put('links', l);
  for (const { data, ...m } of d.media) {
    if (!data.startsWith('data:')) continue;
    await put('media', { ...m, blob: await (await fetch(data)).blob() });
  }
}
