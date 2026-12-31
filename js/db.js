const open = new Promise((ok, no) => {
  const r = indexedDB.open('family-tree', 1);
  r.onupgradeneeded = () => ['people', 'links', 'media'].forEach(s => r.result.createObjectStore(s, { keyPath: 'id' }));
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
async function run(store, mode, fn) {
  const db = await open;
  return new Promise((ok, no) => {
    const tx = db.transaction(store, mode);
    const req = fn(tx.objectStore(store));
    tx.oncomplete = () => ok(req && req.result);
    tx.onerror = tx.onabort = () => no(tx.error);
  });
}
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const all = s => run(s, 'readonly', o => o.getAll());
export const get = (s, id) => run(s, 'readonly', o => o.get(id));
export const put = (s, v) => run(s, 'readwrite', o => o.put(v));
export const del = (s, id) => run(s, 'readwrite', o => o.delete(id));
export const loadAll = async () => {
  const [people, links, media] = await Promise.all([all('people'), all('links'), all('media')]);
  return { people, links, media };
};
export async function removePerson(id) {
  const { links, media } = await loadAll();
  for (const l of links) if (l.a === id || l.b === id) await del('links', l.id);
  for (const m of media) if (m.people.includes(id)) await put('media', { ...m, people: m.people.filter(p => p !== id) });
  await del('people', id);
}
