import { layout, h, field, toast } from '../ui.js';
import { t } from '../i18n.js';
import { exportAll, importAll } from '../backup.js';
import { exportGedcom } from '../gedcom.js';

const app = layout();
const file = h('input', { type: 'file', accept: '.json,application/json', onchange: async () => {
  if (file.files[0] && confirm(t('restoreAsk'))) {
    try { await importAll(file.files[0]); toast(t('restored')); } catch { toast(t('badFile')); }
  }
  file.value = '';
} });
app.append(
  h('div', { className: 'block' }, h('h3', {}, t('backup')), h('p', {}, t('warn')),
    h('button', { className: 'green', onclick: exportAll }, t('download')), field(t('restore'), file)),
  h('div', { className: 'block' }, h('button', { onclick: exportGedcom }, t('gedcom'))));
