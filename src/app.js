const $ = id => document.getElementById(id);
const all = selector => document.querySelectorAll(selector);
const copy = value => JSON.parse(JSON.stringify(value));
const escapeHtml = text => String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const slot = key => Number(key[1]);

let saved = {};
let ready = false;
let mode = 'm';
let view = 'home';
let opened = null;
let masteryMode = 'm';
let otherTab = 0;
let undo = null;
let toastTimer;


const weaponDoc = id => ({ m: 0, s: [0, 0, 0], g: 0, p: 0, h: 0, y: 0, ws: 0, n: {}, ...saved[id] });
const listDoc = id => ({ x: {}, n: {}, ...saved[id] });
const isList = id => id === 'mastery' || id === 'other';
const getDoc = id => copy(isList(id) ? listDoc(id) : weaponDoc(id));

const NINE = Object.keys(MASTERY).flatMap(m => [0, 1, 2].map(i => m + i));
const harmonicCount = () => WEAPONS.filter(w => weaponDoc(w.id).h).length;
const specialCount = doc => doc.s.filter(Boolean).length;
const hasDivergence = () => Boolean(listDoc('mastery').x.dv) || harmonicCount() >= 33;
const hasFlashpoint = () => {
  const { x } = listDoc('mastery');
  return x.ff !== 0 && NINE.every(key => x[key]);
};

function isEarned(id, key) {
  if (id === 'x') return key === 'ff' ? hasFlashpoint() : Boolean(listDoc('mastery').x[key]);
  if (id === 'o') return Boolean(listDoc('other').x[key]);
  const doc = weaponDoc(id);
  switch (key[0]) {
    case 'W': return doc.ws >= 3;
    case 'w': return slot(key) < doc.ws;
    case 'm': return slot(key) < doc.m;
    case 's': return Boolean(doc.s[slot(key)]);
    case 'y': return slot(key) < doc.y;
    case 'v': return hasDivergence();
    default: return Boolean(doc[key]);
  }
}


const waiting = {};
const writing = {};
const timers = {};
let statusTimer;

function setStatus(text, stay = false) {
  $('save').textContent = text;
  $('save').classList.add('show');
  clearTimeout(statusTimer);
  if (!stay) statusTimer = setTimeout(() => $('save').classList.remove('show'), 3000);
}

async function flush(id) {
  if (writing[id] || !waiting[id]) return;
  const doc = waiting[id];
  delete waiting[id];
  writing[id] = true;
  try {
    await storage.save(id, doc);
    if (!Object.keys(waiting).length) setStatus('Progress saved');
  } catch {
    waiting[id] ??= doc;
    setStatus('Not saved. Retrying…', true);
    setTimeout(flush, 4000, id);
    return;
  } finally {
    delete writing[id];
  }
  flush(id);
}

function put(id, doc) {
  saved[id] = doc;
  waiting[id] = copy(doc);
  setStatus('Saving…', true);
  clearTimeout(timers[id]);
  timers[id] = setTimeout(flush, 350, id);
}

function receive(docs) {
  for (const id of [...Object.keys(waiting), ...Object.keys(writing)]) if (saved[id]) docs[id] = saved[id];
  const first = !ready;
  if (!first && JSON.stringify(docs) === JSON.stringify(saved)) return;
  saved = docs;
  ready = true;
  if (first) {
    $('save').classList.remove('show');
    const last = storage.getSetting('mode', docs);
    if (MODES[last]) mode = masteryMode = last;
    render();
    showWelcome(docs);
  } else paint();
}


function showToast(text, canUndo = false) {
  $('toast').firstElementChild.textContent = text;
  $('undo').hidden = !canUndo;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 5000);
}

const camoCount = (id, doc) => isList(id)
  ? Object.values(doc.x).filter(Boolean).length
  : doc.m + specialCount(doc) + doc.g + doc.p + doc.h + doc.y;

function applyToWeapon(weapon, doc, key, earned) {
  const i = slot(key);
  const lockCompletionist = () => { doc.g = doc.p = doc.h = 0; };
  switch (key[0]) {
    case 'W':
      doc.ws = earned ? 3 : 0;
      break;
    case 'w':
      doc.ws = earned ? i + 1 : i;
      break;
    case 'm':
      doc.m = earned ? i + 1 : i;
      if (!earned) lockCompletionist();
      break;
    case 's':
      doc.s[i] = earned ? 1 : 0;
      if (earned) doc.m = Math.max(doc.m, weapon.levels.filter(level => level <= weapon.specials[i][1]).length);
      else lockCompletionist();
      break;
    case 'y':
      doc.y = earned ? i + 1 : i;
      if (earned) doc.m = 8;
      break;
    default: {
      const order = ['g', 'p', 'h'];
      const at = key === 'v' ? 2 : order.indexOf(key);
      if (earned) {
        doc.m = 8;
        doc.s = [1, 1, 1];
        for (const step of order.slice(0, at + 1)) doc[step] = 1;
      } else for (const step of order.slice(at)) doc[step] = 0;
    }
  }
}

function applyToMastery(doc, key, earned) {
  if (key === 'ff') {
    if (earned) {
      doc.filled = NINE.filter(camo => !doc.x[camo]);
      for (const camo of doc.filled) doc.x[camo] = 1;
      delete doc.x.ff;
    } else {
      for (const camo of doc.filled ?? []) doc.x[camo] = 0;
      delete doc.filled;
      if (NINE.every(camo => doc.x[camo])) doc.x.ff = 0;
    }
    return;
  }
  const at = slot(key);
  for (let i = 0; i < 3; i++) if (earned ? i <= at : i >= at) doc.x[key[0] + i] = earned ? 1 : 0;
  delete doc.x.ff;
  delete doc.filled;
}

function changesFor(id, key, earned) {
  if (id === 'o') return [['other', doc => { doc.x[key] = earned ? 1 : 0; }]];
  if (id === 'x') return [['mastery', doc => applyToMastery(doc, key, earned)]];
  if (key === 'v' && !earned) return [['mastery', doc => { doc.x.dv = 0; }]];
  const changes = [[id, doc => applyToWeapon(byId[id], doc, key, earned)]];
  if (key === 'v') changes.push(['mastery', doc => { doc.x.dv = 1; }]);
  return changes;
}

function camoName(id, key) {
  if (key === 'ff') return 'Flashpoint';
  if (id === 'x') return MASTERY[key[0]][slot(key)][0];
  if (id === 'o') return OTHER.flatMap(([, camos]) => camos).find(([name]) => slug(name) === key)[0];
  return camoInfo(byId[id], key).name;
}

function changeText(id, key, earned, difference) {
  if (key[0].toLowerCase() === 'w' && id !== 'x' && id !== 'o') return `War Spoils: ${weaponDoc(id).ws} of 3.`;
  if (Math.abs(difference) > 1) return `${Math.abs(difference)} camos ${earned ? 'earned' : 'greyed out'}.`;
  return `${camoName(id, key)} ${earned ? 'earned' : 'greyed out'}.`;
}

function toggleCamo(id, key) {
  if (!ready) return showToast('Still loading your progress. Try again in a moment.');
  const earned = !isEarned(id, key);
  if (key === 'v' && id !== 'x' && !earned && harmonicCount() >= 33) {
    return showToast('Divergence stays on while 33 weapons have Harmonic Break.');
  }
  let difference = 0;
  undo = changesFor(id, key, earned).map(([docId, change]) => {
    const before = getDoc(docId);
    const after = copy(before);
    change(after);
    difference += camoCount(docId, after) - camoCount(docId, before);
    put(docId, after);
    return [docId, before];
  });
  paint();
  showToast(changeText(id, key, earned, difference), true);
}

function undoLast() {
  if (!undo) return;
  for (const [id, doc] of undo) put(id, doc);
  undo = null;
  paint();
  showToast('Change undone.');
}


function camoInfo(weapon, key) {
  const i = slot(key);
  const modeIndex = 'mdw'.indexOf(mode);
  const group = CLASSES[weapon.group];
  switch (key[0]) {
    case 'm':
      return { name: `Military camo ${i + 1}`, how: `Reach weapon level ${weapon.levels[i]}`, art: key };
    case 's': {
      const [name, , how] = weapon.specials[i];
      return { name, how: how[modeIndex], art: `s-${slug(name)}` };
    }
    case 'y': {
      const level = [null, TERMINUS[weapon.id], 150, 250][i];
      return { name: PRESTIGE[i], how: i ? `Reach Prestige Master ${level}` : 'Prestige this weapon', art: key };
    }
    case 'g': {
      const kills = { m: 15, d: weapon.group === 'l' ? 50 : 100, w: 8 }[mode];
      return { name: 'Gold', how: `${kills} kills in a single match`, needs: 'All Military and Special camos', art: 'gg' };
    }
    case 'p':
      return { name: 'Platinum', how: group.platinum[modeIndex], needs: `Gold on ${group.launchCount} ${group.plural}`, art: 'pp' };
    case 'h':
      return { name: 'Harmonic Break', how: group.harmonic[modeIndex], needs: 'Platinum on 33 weapons', art: 'hh' };
    default:
      return { name: 'Divergence', how: 'Harmonic Break on 33 weapons', art: 'dd' };
  }
}


const LOCK = '<svg class="lk" viewBox="0 0 18 22" aria-hidden="true"><path d="M4 9V6a5 5 0 0 1 10 0v3h2v12H2V9zm3 0h4V6a2 2 0 0 0-4 0z"/></svg>';

function tile(id, key, { name, how, needs = '', art }, extraClass = '') {
  return `<button class="t ${extraClass}" id="${id}-${key}" data-w="${id}" data-k="${key}"><i class="${art}"></i>${LOCK}`
    + `<b>${escapeHtml(name)}</b><span>${escapeHtml(how)}</span>${needs && `<small>${escapeHtml(needs)}</small>`}</button>`;
}

function plainTile(id, key, { name, how, art }, note = '') {
  return `<button class="t" id="${id}-${key}" data-w="${id}" data-k="${key}" aria-label="${escapeHtml(`${name}, ${how}`)}">`
    + `<i class="${art}"></i>${LOCK}${note && `<small class="lv">${escapeHtml(note)}</small>`}</button>`;
}

const gunPicture = id => pictures.gun(id)
  ? `<img src="${pictures.gun(id)}" alt="" width="1000" height="563">`
  : '<span class="ph"></span>';

const tabs = (names, current, kind) => Object.entries(names).map(([key, name]) =>
  `<button data-${kind}="${key}" id="${kind}-${key}" aria-pressed="${key === String(current)}">${name}</button>`).join('');

const heading = (title, kind, id) => `<h3>${title} <span data-count="${kind}:${id}"></span></h3>`;

function warSpoils(weapon) {
  const buttons = [0, 1, 2].map(i =>
    `<button id="${weapon.id}-w${i}" data-w="${weapon.id}" data-k="w${i}" aria-label="Extraction ${i + 1} of 3">${i + 1}</button>`).join('');
  return `<section>${heading('War Spoils', 'w', weapon.id)}<div class="spoil">`
    + plainTile(weapon.id, 'W', { name: 'War Spoils', how: WAR_SPOILS, art: 'o-war-spoils' })
    + `<div><b class="big">War Spoils</b><p>${WAR_SPOILS}</p><div class="pips">${buttons}</div></div></div></section>`;
}

function weaponPanel(weapon) {
  const tiles = keys => keys.map(key => tile(weapon.id, key, camoInfo(weapon, key))).join('');
  const military = weapon.levels.map((level, i) =>
    plainTile(weapon.id, `m${i}`, camoInfo(weapon, `m${i}`), `Lv ${level}`)).join('');
  return `<div class="in"><div class="lft"><div class="two a">
<section>${heading('Military', 'm', weapon.id)}<div class="g mil">${military}</div></section>
<section>${heading('Special', 's', weapon.id)}<div class="g s3">${tiles(['s0', 's1', 's2'])}</div></section></div>
<div class="two ${mode}"><section>${heading('Mastery', 'g', weapon.id)}<div class="g">${tiles(['g', 'p', 'h', 'v'])}</div></section>
<section>${heading('Prestige', 'y', weapon.id)}<div class="g">${tiles(['y0', 'y1', 'y2', 'y3'])}</div></section>
${mode === 'd' ? warSpoils(weapon) : ''}</div></div></div>`;
}

const SWATCHES = [['g', 'gg', 'Gold'], ['p', 'pp', 'Platinum'], ['h', 'hh', 'Harmonic'], ['v', 'dd', 'Divergence']];

function weaponRow(weapon, animate) {
  const { id } = weapon;
  const isOpen = opened === id;
  const swatches = SWATCHES.map(([key, art, name]) => `<span><i class="${art}" data-w="${id}" data-k="${key}"></i>${name}</span>`).join('');
  return `<div class="item" id="i-${id}"><button class="row" id="r-${id}" data-open="${id}" aria-expanded="${isOpen}">${gunPicture(id)}`
    + `<span class="nm">${escapeHtml(weapon.name)}${weapon.season ? '<small>Season 1</small>' : ''}</span>`
    + `<span class="cn"><span><b data-count="m:${id}"></b>Military</span><span><b data-count="s:${id}"></b>Special</span></span>`
    + `<span class="mi">${swatches}</span><span class="ar"></span></button>`
    + `${isOpen ? `<div class="pan${animate ? ' anim' : ''}">${weaponPanel(weapon)}</div>` : ''}</div>`;
}

function masterySection() {
  const tiles = MASTERY[masteryMode].map(([name, how], i) =>
    tile('x', masteryMode + i, { name, how, needs: i ? '' : 'Divergence', art: `x-${slug(name)}` })).join('');
  return `<div class="band mast" id="mast" data-scheme="${masteryMode}"><div class="hd"><h2>Mastery camos</h2>`
    + `<div class="seg" role="group" aria-label="Mastery camos for">${tabs(MODES, masteryMode, 'mastery')}</div></div>`
    + `<div class="g3">${tiles}</div>${tile('x', 'ff', { name: 'Flashpoint', how: 'Earn all nine mastery camos', art: 'ff' }, 'flash')}</div>`;
}

function homeView() {
  const cards = Object.entries(CLASSES).map(([key, group]) =>
    `<button class="card" id="go-${key}" data-go="${key}">${gunPicture(WEAPONS.find(w => w.group === key).id)}<span class="bar"><i data-bar="a:${key}"></i></span>`
    + `<div><b>${group.name}</b><em data-count="pa:${key}"></em></div></button>`).join('');
  const six = HOME_CAMOS.map(name => `<i class="o-${name}"></i>`).join('');
  return `<div class="band"><div class="cards">${cards}<button class="card oth" id="go-other" data-go="other"><span class="six">${six}</span>`
    + `<span class="bar"><i data-bar="o"></i></span><div><b>Other camos</b><em data-count="po"></em></div></button></div></div>${masterySection()}`;
}

const BACK = '<button class="back" id="back" data-go="home">← Classes</button>';

function otherView() {
  const tiles = OTHER[otherTab][1].map(([name, how]) => {
    const seasonal = typeof how === 'object';
    return tile('o', slug(name), {
      name,
      how: seasonal ? how[mode] ?? `${MODES[mode]} challenge not listed yet` : how,
      needs: seasonal ? 'Season 1 BlackCell' : '',
      art: `o-${slug(name)}`,
    });
  }).join('');
  return `<div class="band">${BACK}<h2 tabindex="-1" id="ttl">Other camos</h2>`
    + `<div class="seg cats" role="group" aria-label="Camo category">${tabs(OTHER.map(([name]) => name), otherTab, 'other')}</div>`
    + `<div class="oc">${tiles}</div></div>`;
}

function classView(key) {
  const stats = [['g', 'Mastery'], ['m', 'Military'], ['s', 'Special']].map(([kind, name]) =>
    `<div><b data-count="p${kind}:${key}"></b><span>${name}</span><span class="bar"><i data-bar="${kind}:${key}"></i></span></div>`).join('');
  const rows = WEAPONS.filter(w => w.group === key).map(w => weaponRow(w)).join('');
  return `<div class="band">${BACK}<div class="top2"><h2 tabindex="-1" id="ttl">${CLASSES[key].name}</h2><div class="st">${stats}</div></div>${rows}</div>`;
}


const OTHER_KEYS = OTHER.flatMap(([, camos]) => camos.map(([name]) => slug(name)));
const percent = share => `${share >= 1 ? 100 : Math.floor(share * 100 + 1e-9)}%`;

function otherShare() {
  const { x } = listDoc('other');
  return OTHER_KEYS.filter(key => x[key]).length / OTHER_KEYS.length;
}

function classShare(kind, key) {
  const docs = WEAPONS.filter(w => w.group === key).map(w => weaponDoc(w.id));
  const total = count => docs.reduce((sum, doc) => sum + count(doc), 0);
  const divergence = hasDivergence() ? 1 : 0;
  const military = () => total(doc => doc.m);
  const special = () => total(specialCount);
  const mastery = () => total(doc => doc.g + doc.p + doc.h + divergence);
  switch (kind) {
    case 'm': return military() / 8 / docs.length;
    case 's': return special() / 3 / docs.length;
    case 'g': return mastery() / 4 / docs.length;
    default: return (military() + special() + mastery()) / 15 / docs.length;
  }
}

function countText(kind, id) {
  if (kind === 'po') return percent(otherShare());
  if (kind[0] === 'p') return percent(classShare(kind[1], id));
  const doc = weaponDoc(id);
  switch (kind) {
    case 'm': return `${doc.m}/8`;
    case 's': return `${specialCount(doc)}/3`;
    case 'g': return `${doc.g + doc.p + doc.h + (hasDivergence() ? 1 : 0)}/4`;
    case 'y': return `${doc.y}/4`;
    default: return `${doc.ws}/3`;
  }
}


function paint() {
  for (const element of all('[data-k]')) {
    const earned = isEarned(element.dataset.w, element.dataset.k);
    element.classList.toggle('on', earned);
    if (element.tagName === 'BUTTON') element.setAttribute('aria-pressed', earned);
  }
  for (const element of all('[data-count]')) element.textContent = countText(...element.dataset.count.split(':'));
  for (const element of all('[data-bar]')) {
    const [kind, key] = element.dataset.bar.split(':');
    element.style.width = `${(kind === 'o' ? otherShare() : classShare(kind, key)) * 100}%`;
  }
}

function render() {
  pictures.load(view, otherTab);
  const focused = document.activeElement?.id;
  document.body.dataset.scheme = mode;
  $('tools').hidden = view !== 'home' || !storage.canBackup;
  $('modes').innerHTML = tabs(MODES, mode, 'mode');
  $('app').innerHTML = view === 'home' ? homeView() : view === 'other' ? otherView() : classView(view);
  paint();
  if (focused && document.activeElement?.id !== focused) $(focused)?.focus({ preventScroll: true });
}

function go(target, remember = true) {
  view = CLASSES[target] || target === 'other' ? target : 'home';
  opened = null;
  render();
  scrollTo(0, 0);
  $('ttl')?.focus({ preventScroll: true });
  if (remember) try { history.pushState({ view }, ''); } catch {}
}

function toggleWeapon(id, button) {
  const top = button.getBoundingClientRect().top;
  const previous = opened;
  opened = previous === id ? null : id;
  for (const changed of new Set([previous, opened])) {
    if (changed) $(`i-${changed}`).outerHTML = weaponRow(byId[changed], changed === opened);
  }
  paint();
  const row = $(`r-${id}`);
  row.focus({ preventScroll: true });
  scrollBy(0, row.getBoundingClientRect().top - top);
}

function setMode(next) {
  mode = masteryMode = next;
  storage.setSetting('mode', next);
  render();
}

function setMasteryMode(next) {
  masteryMode = next;
  $('mast').outerHTML = masterySection();
  paint();
  $(`mastery-${next}`).focus({ preventScroll: true });
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { k, w, go: target, mode: nextMode, mastery, other, open } = button.dataset;
  if (k) toggleCamo(w, k);
  else if (target) go(target);
  else if (nextMode) setMode(nextMode);
  else if (mastery) setMasteryMode(mastery);
  else if (other) { otherTab = Number(other); render(); }
  else if (open) toggleWeapon(open, button);
  else if (button.id === 'undo') undoLast();
});
addEventListener('popstate', event => go(event.state?.view, false));
document.addEventListener('visibilitychange', () => { if (document.hidden) Object.keys(waiting).forEach(flush); });
