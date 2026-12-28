const BACKUP_NAME = 'mw4-camo-tracker';

function saveBackup() {
  const progress = {};
  for (const id of [...Object.keys(byId), 'mastery', 'other']) if (saved[id]) progress[id] = getDoc(id);
  const today = new Date();
  const date = [today.getFullYear(), today.getMonth() + 1, today.getDate()].map(part => String(part).padStart(2, '0')).join('-');
  const url = URL.createObjectURL(new Blob([JSON.stringify({ app: BACKUP_NAME, version: 1, progress })], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: `mw4-camo-backup-${date}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  showToast('Backup saved to your downloads.');
}

const whole = (value, max) => Number.isInteger(value) ? Math.min(Math.max(value, 0), max) : 0;

function weaponFromBackup(doc) {
  return {
    m: whole(doc?.m, 8),
    s: [0, 1, 2].map(i => whole(doc?.s?.[i], 1)),
    g: whole(doc?.g, 1),
    p: whole(doc?.p, 1),
    h: whole(doc?.h, 1),
    y: whole(doc?.y, 4),
    ws: whole(doc?.ws, 3),
    n: {},
  };
}

function listFromBackup(doc, keys) {
  const x = Object.fromEntries(keys.filter(key => doc?.x?.[key] === 1).map(key => [key, 1]));
  if (doc?.x?.ff === 0) x.ff = 0;
  return { x, n: {} };
}

async function loadBackup(file) {
  let backup;
  try {
    backup = JSON.parse(await file.text());
  } catch {}
  const progress = backup?.app === BACKUP_NAME ? backup.progress : null;
  if (!ready || !progress || typeof progress !== 'object') {
    showToast('That file is not a camo tracker backup.');
    return;
  }
  const docs = Object.keys(byId).map(id => [id, weaponFromBackup(progress[id])]);
  docs.push(['mastery', listFromBackup(progress.mastery, [...NINE, 'dv'])], ['other', listFromBackup(progress.other, OTHER_KEYS)]);
  undo = docs.map(([id]) => [id, getDoc(id)]);
  for (const [id, doc] of docs) put(id, doc);
  paint();
  showToast('Backup loaded.', true);
}

$('save-backup').addEventListener('click', saveBackup);
$('load-backup').addEventListener('click', () => $('backup-file').click());
$('backup-file').addEventListener('change', event => {
  const [file] = event.target.files;
  event.target.value = '';
  if (file) loadBackup(file);
});
