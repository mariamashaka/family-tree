import { parentsOf, childrenOf, partnersOf } from './relations.js';

export const W = 130, H = 146, GX = 16, GY = 70;

// returns positions of everyone connected to focus, one row per generation
export function place(people, links, focus, closed) {
  const known = new Set(people.map(p => p.id));
  const hidden = c => parentsOf(links, c).some(x => closed.has(x));
  const gen = new Map([[focus, 0]]);
  const queue = [focus];
  while (queue.length) {
    const id = queue.shift(), g = gen.get(id);
    const next = [
      ...parentsOf(links, id).map(x => [x, g - 1]),
      ...childrenOf(links, id).filter(c => !hidden(c)).map(x => [x, g + 1]),
      ...partnersOf(links, id).map(x => [x, g]),
      ...links.filter(l => l.type === 'sibling' && (l.a === id || l.b === id)).map(l => [l.a === id ? l.b : l.a, g])
    ];
    for (const [x, gx] of next) if (known.has(x) && !gen.has(x)) { gen.set(x, gx); queue.push(x); }
  }
  const min = Math.min(...gen.values());
  const rows = [];
  for (const [id, g] of gen) (rows[g - min] ||= []).push(id);

  // partners and unlinked siblings stand side by side as one group
  const groups = rows.filter(Boolean).map(row => {
    const left = new Set(row);
    const out = [];
    for (const start of row) {
      if (!left.delete(start)) continue;
      const group = [start];
      for (let i = 0; i < group.length; i++) for (const x of partnersOf(links, group[i])) if (left.delete(x)) group.push(x);
      out.push(group);
    }
    return out;
  });

  const x = new Map();
  groups.forEach(row => { let cur = 0; row.forEach(g => g.forEach(id => { x.set(id, cur); cur += W + GX; })); });

  const avg = a => a.reduce((s, v) => s + v, 0) / a.length;
  const arrange = (row, related) => {
    const wanted = row.map(g => {
      const offs = [];
      g.forEach((id, i) => {
        const near = related(id).filter(r => x.has(r));
        if (near.length) offs.push(avg(near.map(r => x.get(r))) - i * (W + GX));
      });
      return { g, at: offs.length ? avg(offs) : x.get(g[0]) };
    }).sort((a, b) => a.at - b.at);
    // overlapping groups merge into one block centred on what its members want
    const blocks = [];
    for (const { g, at } of wanted) {
      let b = { ids: [...g], at, sum: at, n: 1 };
      while (blocks.length) {
        const prev = blocks[blocks.length - 1];
        if (prev.at + prev.ids.length * (W + GX) <= b.at) break;
        blocks.pop();
        const shift = prev.ids.length * (W + GX);
        const sum = prev.sum + b.sum - b.n * shift, n = prev.n + b.n;
        b = { ids: [...prev.ids, ...b.ids], sum, n, at: sum / n };
      }
      blocks.push(b);
    }
    blocks.forEach(b => b.ids.forEach((id, i) => x.set(id, b.at + i * (W + GX))));
  };
  for (let pass = 0; pass < 4; pass++) {
    for (let r = 1; r < groups.length; r++) arrange(groups[r], id => parentsOf(links, id));
    for (let r = groups.length - 2; r >= 0; r--) arrange(groups[r], id => childrenOf(links, id));
  }
  for (let r = 1; r < groups.length; r++) arrange(groups[r], id => parentsOf(links, id));

  const left = Math.min(...x.values()) - 20;
  const pos = new Map();
  groups.forEach((row, r) => row.flat().forEach(id => pos.set(id, { x: x.get(id) - left, y: 20 + r * (H + GY) })));
  return pos;
}
