import { loadAll } from './db.js';
import { parentsOf } from './relations.js';
import { download } from './backup.js';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
function date(v) {
  const m = v.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/);
  if (m && MONTHS[m[2] - 1]) return `${+m[1]} ${MONTHS[m[2] - 1]} ${m[3]}`;
  const my = v.match(/^(\d{1,2})[./](\d{4})$/);
  if (my && MONTHS[my[1] - 1]) return `${MONTHS[my[1] - 1]} ${my[2]}`;
  return /^\d{4}$/.test(v) ? v : `(${v})`;
}
function long(out, level, tag, text) {
  text.split(/\r?\n/).forEach((para, i) => {
    const chunks = para.match(/.{1,200}/gsu) || [''];
    chunks.forEach((c, j) => out.push(i === 0 && j === 0 ? `${level} ${tag} ${c}` : `${level + 1} ${j ? 'CONC' : 'CONT'} ${c}`));
  });
}

export function toGedcom({ people, links }) {
  const ref = new Map(people.map((p, i) => [p.id, `@I${i + 1}@`]));
  const fams = new Map();
  const fam = (ids, key = [...ids].sort().join('+')) => {
    if (!fams.has(key)) fams.set(key, { id: `@F${fams.size + 1}@`, parents: ids, children: [] });
    return fams.get(key);
  };
  for (const p of people) {
    const par = parentsOf(links, p.id);
    for (let i = 0; i < par.length; i += 2) fam(par.slice(i, i + 2)).children.push(p.id);
  }
  links.filter(l => l.type === 'partner').forEach(l => fam([l.a, l.b]).former = l.former);
  links.filter(l => l.type === 'sibling').forEach(l => fam([], 's' + l.id).children.push(l.a, l.b));

  const out = ['0 HEAD', '1 SOUR FAMILYTREE', '1 GEDC', '2 VERS 5.5.1', '2 FORM LINEAGE-LINKED', '1 CHAR UTF-8', '1 SUBM @U1@', '0 @U1@ SUBM', '1 NAME Family Tree'];
  const list = [...fams.values()];
  for (const p of people) {
    out.push(`0 ${ref.get(p.id)} INDI`, `1 NAME ${[p.name, p.middle].filter(Boolean).join(' ')} /${p.surname || ''}/`);
    if (p.sex) out.push(`1 SEX ${p.sex.toUpperCase()}`);
    if (p.birthDate || p.birthPlace) {
      out.push('1 BIRT');
      if (p.birthDate) out.push(`2 DATE ${date(p.birthDate)}`);
      if (p.birthPlace) out.push(`2 PLAC ${p.birthPlace}`);
    }
    if (p.deceased) {
      out.push('1 DEAT Y');
      if (p.deathDate) out.push(`2 DATE ${date(p.deathDate)}`);
      if (p.deathPlace) out.push(`2 PLAC ${p.deathPlace}`);
    }
    if (p.job) out.push(`1 OCCU ${p.job}`);
    if (p.lived) out.push('1 RESI', `2 PLAC ${p.lived}`);
    for (const s of p.stories || []) long(out, 1, 'NOTE', [s.title, s.text, s.teller].filter(Boolean).join('\n'));
    list.forEach(f => {
      if (f.parents.includes(p.id)) out.push(`1 FAMS ${f.id}`);
      if (f.children.includes(p.id)) out.push(`1 FAMC ${f.id}`);
    });
  }
  const byId = new Map(people.map(p => [p.id, p]));
  for (const f of list) {
    out.push(`0 ${f.id} FAM`);
    // HUSB/WIFE by sex; the second slot takes whoever is left
    const [a, b] = [...f.parents].sort((x, y) => (byId.get(x)?.sex === 'f') - (byId.get(y)?.sex === 'f'));
    if (a) out.push(`1 ${!b && byId.get(a)?.sex === 'f' ? 'WIFE' : 'HUSB'} ${ref.get(a)}`);
    if (b) out.push(`1 WIFE ${ref.get(b)}`);
    f.children.forEach(c => out.push(`1 CHIL ${ref.get(c)}`));
    if (f.former) out.push('1 DIV Y');
  }
  out.push('0 TRLR');
  return out.join('\r\n') + '\r\n';
}
export async function exportGedcom() {
  download(new Blob([toGedcom(await loadAll())], { type: 'text/plain' }), 'family-tree.ged');
}
