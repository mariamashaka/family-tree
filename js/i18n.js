import ru from './lang/ru.js';
import sw from './lang/sw.js';
import en from './lang/en.js';
const all = { ru, sw, en };
export const langs = { sw: 'Kiswahili', en: 'English', ru: 'Русский' };
export function lang() {
  try { return localStorage.getItem('ft-lang') || 'ru'; } catch { return 'ru'; }
}
export function setLang(l) { try { localStorage.setItem('ft-lang', l); } catch {} }
export const t = k => (all[lang()] || ru)[k] || k;
