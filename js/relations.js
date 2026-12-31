// parent: a is parent of b. partner / sibling: symmetric.
export const parentsOf = (links, id) => links.filter(l => l.type === 'parent' && l.b === id).map(l => l.a);
export const childrenOf = (links, id) => links.filter(l => l.type === 'parent' && l.a === id).map(l => l.b);
export const partnersOf = (links, id) => links.filter(l => l.type === 'partner' && (l.a === id || l.b === id)).map(l => l.a === id ? l.b : l.a);
export function siblingsOf(links, id) {
  const out = new Set();
  parentsOf(links, id).forEach(p => childrenOf(links, p).forEach(c => out.add(c)));
  links.filter(l => l.type === 'sibling' && (l.a === id || l.b === id)).forEach(l => out.add(l.a === id ? l.b : l.a));
  out.delete(id);
  return [...out];
}
export function isAncestor(links, anc, id, seen = new Set()) {
  return parentsOf(links, id).some(p => p === anc || (!seen.has(p) && (seen.add(p), isAncestor(links, anc, p, seen))));
}
