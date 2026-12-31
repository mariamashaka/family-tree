// dates are "1985", "03.1985" or "12.03.1985"; other text gives only its year
export function parts(v) {
  const m = String(v || '').match(/^(?:(?:(\d{1,2})[./])?(\d{1,2})[./])?(\d{4})$/);
  if (m) return { d: +m[1] || 0, m: +m[2] || 0, y: +m[3] };
  const y = String(v || '').match(/\d{4}/);
  return y ? { d: 0, m: 0, y: +y[0] } : null;
}

// age today, or at death; "~" when a missing day or month makes it uncertain
export function age(p, now = new Date()) {
  const born = parts(p.birthDate);
  const dead = p.deceased || p.deathDate;
  const end = dead ? parts(p.deathDate) : { d: now.getDate(), m: now.getMonth() + 1, y: now.getFullYear() };
  if (!born || !end) return '';
  let n = end.y - born.y;
  let sure = false;
  if (born.m && end.m && born.m !== end.m) {
    if (end.m < born.m) n--;
    sure = true;
  } else if (born.m && born.d && end.d && born.m === end.m) {
    if (end.d < born.d) n--;
    sure = true;
  }
  return n < 0 ? '' : (sure ? '' : '~') + n;
}
