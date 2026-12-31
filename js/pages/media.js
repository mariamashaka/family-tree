import { loadAll } from '../db.js';
import { layout, h, fullName } from '../ui.js';
import { uploader, mediaCard } from '../media-view.js';
import { t } from '../i18n.js';

const app = layout();
async function load() {
  const { people, media } = await loadAll();
  people.sort((a, b) => fullName(a).localeCompare(fullName(b)));
  media.sort((a, b) => (a.year || '9999').localeCompare(b.year || '9999'));
  app.replaceChildren(uploader(null, load),
    ...(media.length ? media.map(m => mediaCard(m, people, null, load)) : [h('p', {}, t('noMedia'))]));
}
await load();
