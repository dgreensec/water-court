const $ = (q, el = document) => el.querySelector(q);
const SAVE = 'water-court-1', RATE = [4, 3, 2], WANT = 6, K = .9; // bottles a minute from each spout, and what the clock needs
const fresh = () => ({
  who: 'glitter', tiles: [1, 3, 2, 1, 2, 1, 3, 2, 3, 2, 1, 3, 1, 2, 3, 1], star: false, drawing: false, cup: false,
  sluice: false, taps: [0, 0, 0], lunch: 'bag', hand: 'wall', measured: 0, done: false,
});
function valid(o) {
  const f = fresh();
  return o && typeof o === 'object' && Object.keys(f).every(k => typeof o[k] === typeof f[k]) && o.tiles.length === 16 && o.taps.length === 3;
}
let s = fresh();
try { const o = JSON.parse(localStorage.getItem(SAVE)); if (valid(o)) s = o; } catch { }
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch { } saveTrip(); };

let held = null, ringOn = null, ringTimer = 0, busy = false;
const flow = () => s.taps.reduce((t, on, i) => t + (on ? RATE[i] : 0), 0);
const flowing = () => s.sluice && s.taps.some(Boolean);
// Coffee's chalk marks: how many bottles a minute each spout gave when it was timed alone. Kept apart from the save, which must not change shape.
let chalk = [0, 0, 0];
try { const o = JSON.parse(localStorage.getItem(SAVE + '-chalk')); if (Array.isArray(o) && o.length === 3) chalk = o.map((n, i) => n ? RATE[i] : 0); } catch { }
// Snax's delivery, also kept apart from the save. at is where the torn corner is: floor, coffee, snax, glitter or fixed. bread is whether it is by the pipe.
// Someone who had already read the whole drawing in an older version starts with it whole.
const TRIP = { at: 'floor', bread: false };
let trip = s.drawing || s.measured || s.done ? { at: 'fixed', bread: true } : { ...TRIP };
try { const o = JSON.parse(localStorage.getItem(SAVE + '-trip')); if (o && ['floor', 'coffee', 'snax', 'glitter', 'fixed'].includes(o.at) && typeof o.bread === 'boolean') trip = o; } catch { }
const saveTrip = () => { try { localStorage.setItem(SAVE + '-trip', JSON.stringify(trip)); } catch { } };
const back = () => trip.at === 'glitter' || trip.at === 'fixed'; // Snax has been down and come up again
const saveChalk = () => { try { localStorage.setItem(SAVE + '-chalk', JSON.stringify(chalk)); } catch { } };
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---------- sound ----------
let audio, quiet = false;
try { quiet = localStorage.getItem(SAVE + '-quiet') === '1'; } catch { }
function tone(notes, type = 'triangle', gap = .09, len = .22, vol = .09) {
  if (quiet) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume();
    notes.forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * gap;
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
    });
  } catch { }
}
const SND = {
  tap: () => tone([330], 'triangle', 0, .08, .05), stone: () => tone([92, 78], 'square', .07, .16, .05), turn: () => tone([240, 300], 'triangle', .05, .1, .06),
  purr: () => tone([62, 70, 62, 70, 62], 'sawtooth', .13, .15, .05), good: () => tone([392, 494, 587, 784], 'triangle', .1, .5), bad: () => tone([196, 147], 'triangle', .14, .3), water: () => tone([620, 540, 700, 580], 'sine', .06, .12, .05),
  win: () => tone([392, 494, 587, 784, 988, 1175], 'triangle', .14, .9),
};

// ---------- talk ----------
let lines = [];
const NAME = { g: 'Glitter', c: 'Coffee' };
function say(...l) { lines = l; nextLine(); }
function nextLine() {
  if (!lines.length) return;
  const l = lines.shift(), who = l[0];
  $('#face').src = `pictures/${who === 'g' ? 'glitter' : 'coffee'}-face.webp`;
  $('#who').textContent = NAME[who]; $('#words').textContent = l.slice(2);
  $('#talk').classList.toggle('last', !lines.length);
  clearTimeout(nextLine.turn); nextLine.turn = setTimeout(() => pose(who === 'g' ? 'glitter' : 'coffee', 'front'), 900);
}
$('#talk').onclick = nextLine;

// ---------- heroes and cats ----------
// k is the size on screen, pace is how far a step of the 12-frame walk carries them. Pictures face left.
const cat = (n, o) => ({ k: .6, sit: .5, pace: 5.4, speed: .2, drop: 5, shade: [104, 16], dir: -1, strips: { '-1': n + '-walk', 1: n + '-walk' }, sw: 414, sh: 256, ...o });
// Cuddlez loafs upstairs until she carries the pointer down, then stays by the strawberries.
const LOAF = { x: 965, y: 752, level: 'up', pose: 'loaf' }, BELOW = { x: 118, y: 765, level: 'down', pose: 'eat' };
// Snax admires the view, goes down for bread and butter, and comes back up for chips.
const SEAT = 530, VIEW = { x: SEAT, y: 745, level: 'up', pose: 'back' }, CHIPS = { ...VIEW, pose: 'loaf' }, BUTTER = { x: 284, y: 768, level: 'down', pose: 'eat' };
const home = n => n === 'cuddlez' ? (['coffee', 'clock'].includes(s.hand) ? BELOW : LOAF) : back() ? CHIPS : trip.bread ? BUTTER : VIEW;
const heroes = {
  snax: cat('snax', { ...VIEW, cx: 188, loaf: [246, 220], grumpy: [181, 298], eat: [328, 201], front: [149, 278], back: [143, 275], side: [178, 271] }),
  cuddlez: cat('cuddlez', { ...LOAF, cx: 195, loaf: [241, 223], happy: [235, 240], eat: [318, 183], front: [152, 278], back: [145, 275], side: [175, 271] }),
  glitter: { k: K, pace: 21, speed: .36, drop: 5, shade: [190, 26], x: 700, y: 755, level: 'up', dir: -1, strips: { '-1': 'glitter-walk', 1: 'glitter-walk' }, sw: 340, sh: 557, cx: 160,
    front: [431 * .43, 1231 * .43], back: [422 * .43, 1227 * .43], side: [274 * .43, 1233 * .43] },
  coffee: { k: K, pace: 21, speed: .36, drop: 5, shade: [190, 26], x: 1010, y: 770, level: 'down', dir: 1, strips: { '-1': 'coffee-walk-left', 1: 'coffee-walk-right' }, sw: 400, sh: 600, cx: 183,
    front: [517 * .43, 1299 * .43], back: [527 * .43, 1295 * .43], side: [343 * .43, 1298 * .43] },
};
const CATS = ['snax', 'cuddlez'];
const world = l => $(`[data-level=${l}] .world`);
function makeHeroes() {
  for (const [n, h] of Object.entries(heroes)) {
    h.shadow = document.createElement('div'); h.shadow.className = 'shadow'; h.el = document.createElement('div'); h.el.className = 'who';
    if (CATS.includes(n)) { h.el.classList.add('cat'); Object.assign(h.el.dataset, { h: n }); h.el.tabIndex = 0; h.el.setAttribute('role', 'button'); h.el.setAttribute('aria-label', n === 'snax' ? 'Snax' : 'Cuddlez'); }
    place(n);
  }
}
function place(n) { const h = heroes[n]; world(h.level).append(h.shadow, h.el); drawHero(n); }
// dist >= 0 is a walk; otherwise a pose: front, back, side, loaf, happy, grumpy and eat (cats) or rope (Coffee only).
function drawHero(n, dist = -1, pose = heroes[n].pose || 'front') {
  const h = heroes[n]; let w, t, cx, src, tf = '', pos = '0 0', size = '100% 100%', drop = 0, k = h.k;
  h.el.hidden = h.shadow.hidden = !!h.hidden;
  if (dist >= 0) {
    [w, t, cx] = [h.sw, h.sh, h.dir > 0 ? h.sw - h.cx : h.cx]; src = h.strips[h.dir]; size = '1200% 100%'; drop = h.drop;
    pos = `${Math.floor(dist / h.pace) % 12 / 11 * 100}% 0`; if (h.dir > 0) tf = 'scaleX(-1)';
  } else if (pose === 'rope') [w, t, cx, src] = [493, 539, 246, 'coffee-rope'];
  else { [w, t] = h[pose]; cx = w / 2; src = `${n}-${pose}`; k = h.sit || k; if (pose === 'side' && h.dir > 0) tf = 'scaleX(-1)'; }
  Object.assign(h.el.style, { width: w * k + 'px', height: t * k + 'px', left: h.x - cx * k + 'px', top: h.y + drop - t * k + 'px', backgroundImage: `url(pictures/${src}.webp)`, backgroundPosition: pos, backgroundSize: size, transform: tf });
  const [sw, sh] = dist < 0 && ['loaf', 'happy', 'eat'].includes(pose) ? [150, 18] : h.shade; Object.assign(h.shadow.style, { left: h.x - sw / 2 + 'px', top: h.y - sh * .65 + 'px', width: sw + 'px', height: sh + 'px' });
  if (CATS.includes(n)) food();
}
// A cat who is eating has the food in her own picture, so hide the one on the floor.
function food() {
  for (const [id, n] of [['treats', 'cuddlez'], ['bread', 'snax']]) { const h = heroes[n]; $('#' + id)?.setAttribute('visibility', h.level === 'down' && h.pose === 'eat' && !h.walking && !h.hidden ? 'hidden' : 'visible'); }
}
function pose(n, p, dir) { const h = heroes[n]; h.pose = p; if (h.walking) return; if (dir) h.dir = dir; drawHero(n); }
// Have every picture ready before it is first needed, so nobody blinks out mid-step.
const ready = ['cuddlez-loaf', 'cuddlez-happy', 'cuddlez-eat', 'snax-loaf', 'snax-grumpy', 'snax-eat', 'scrap', 'bread', 'chips', 'niche', 'page-corner', 'stream', 'water', 'heart', 'chalk', 'watch', 'watch-hand', 'gear', 'rope', 'treats', 'bottle-open', 'coffee-rope', 'wheel', 'wheel-open', 'door-open', ...Object.entries(heroes).flatMap(([n, h]) => [...new Set(Object.values(h.strips)), n + '-front', n + '-back', n + '-side'])].map(n => { const i = new Image(); i.fetchPriority = 'low'; i.src = `pictures/${n}.webp`; return i; });
function stop(n) { const h = heroes[n]; h.walkId = (h.walkId || 0) + 1; h.walking = false; }
// Resolves true on arrival, or false if something else has moved them since.
function walk(n, x) {
  const h = heroes[n]; stop(n);
  const id = h.walkId, from = h.x, d = Math.abs(x - from);
  if (d < 6) { drawHero(n); return Promise.resolve(true); }
  h.dir = Math.sign(x - from); h.walking = true;
  return new Promise(res => {
    let t0;
    const step = t => {
      if (id !== h.walkId) return res(false);
      t0 ??= t; const g = Math.min(d, (t - t0) * h.speed); h.x = from + h.dir * g;
      if (g < d) { drawHero(n, g); requestAnimationFrame(step); } else { h.walking = false; drawHero(n); res(true); }
    };
    requestAnimationFrame(step);
  });
}
// Slide a cat to a place and size, for squeezing in and out of pipes. arc lifts the middle of the move.
function squeeze(h, n, to, ms, arc = 0) {
  const a = { x: h.x, y: h.y, k: h.k };
  return new Promise(res => {
    let t0;
    const step = t => {
      t0 ??= t; const p = Math.min(1, (t - t0) / ms), m = (u, v) => u + (v - u) * p;
      h.x = m(a.x, to.x); h.k = m(a.k, to.k); h.y = m(a.y, to.y) - arc * 4 * p * (1 - p); drawHero(n, p * ms * h.speed);
      if (p < 1) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });
}

// Little hearts over a cat who is pleased.
function hearts(n) {
  const h = heroes[n], e = document.createElement('div'); e.className = 'hearts'; e.innerHTML = '<i></i><i></i><i></i>';
  e.style.left = h.x - 60 + 'px'; e.style.top = h.y - 190 + 'px'; world(h.level).append(e); setTimeout(() => e.remove(), 1900);
}

// ---------- the two rooms ----------
const hot = (id, label, body, x, y, w, h) => `<g data-h="${id}" role="button" tabindex="0" aria-label="${label}">${body}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/>${ringOn === id ? `<rect class="ring" x="${x}" y="${y}" width="${w}" height="${h}" rx="24"/>` : ''}</g>`;

const part = (name, x, y, w, h) => `<image href="pictures/${name}.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
// Bronze pipes. pipe is plain and upright; pipeUp joins left to up, pipeDown joins left to down, and flip makes that right. x and y are where the centre lines cross.
const pipe = (x, y1, y2, k) => part('pipe', x - 37 * k, y1, 74 * k, y2 - y1);
const bend = (name, cx, cy, w, h) => (x, y, k, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -k : k} ${k}) translate(${-cx} ${-cy})">${part(name, 0, 0, w, h)}</g>`;
const pipeUp = bend('pipe-up', 109, 195, 159, 243), pipeDown = bend('pipe-down', 117, 50, 165, 162);
const mouth = (x, y) => part('pipe-mouth', x - 60, y - 51, 74, 102);
// Falling water from y1 to y2, w wide. The picture repeats, so sliding it by one length runs for ever.
const stream = (x, y1, y2, w, id = '') => { const t = w * 3.07, n = Math.ceil((y2 - y1) / t) + 1; return `<svg ${id} x="${x - w / 2}" y="${y1}" width="${w}" height="${y2 - y1}" viewBox="0 0 ${w} ${y2 - y1}"><g class="pour" style="--t:${t}px">${Array.from({ length: n }, (_, i) => part('stream', 0, i * t - .3, w, t + .6)).join('')}</g></svg>`; };
// The cats' pipe leaves the upper room and enters the lower one at the same PIPE, so the two halves meet when the rooms are stacked.
// #joint in index.html covers the gap between the rooms.
const PIPE = 95, BIG = 1.05, SMALL = .4;
// A chain hanging from y1 to y2, w wide.
const chain = (x, y1, y2, w) => { const n = Math.max(1, Math.round((y2 - y1) / (w * 1.47))), h = (y2 - y1) / n; return Array.from({ length: n }, (_, i) => part('chain', x - w / 2, y1 + i * h - .3, w, h + .6)).join(''); };
function upSVG() {
  const tiles = s.tiles.map((r, i) => `<g transform="translate(${i % 4 * 100} ${Math.floor(i / 4) * 100}) rotate(${r * 90} 50 50)"><svg width="100" height="100" viewBox="${i % 4 * 100} ${Math.floor(i / 4) * 100} 100 100"><use href="#star"/></svg></g>`).join('');
  return `<svg viewBox="0 0 1200 800"><defs><g id="star">${starDesign()}</g></defs>${backdrop('gallery')}
  ${hot('star', 'Star-pattern wall', `<g transform="translate(40 232) scale(.6)">${tiles}${part('frame-star', -26, -26, 452, 452)}${s.star ? `${part('niche', 122, 130, 156, 197)}${s.hand === 'niche' ? `<g transform="translate(200 300)">${clockHand(1.2)}</g>` : ''}` : ''}</g>`, 24, 216, 272, 272)}
  ${hot('arch', 'Archway view', '', 390, 130, 410, 540)}
  ${hot('drawing', 'Old drawing', `<rect x="900" y="212" width="280" height="188" fill="#3d2a3a"/>${page(905, 216, 270)}${part('frame-page', 891, 202, 298, 208)}`, 893, 193, 294, 226)}
${hot('drain', 'Pipe going down', `${pipe(PIPE, 750, 800, BIG * .97)}${pipeDown(PIPE, 636, BIG, true)}${mouth(212, 636)}`, 24, 565, 210, 170)}
  ${back() ? part('chips', 424, 690, 62, 69) : ''}</svg>`;
}
function downSVG() {
  const run = s.sluice, T = [430, 560, 690], f = flowing(), wide = f ? 6 + 2.6 * flow() : 0;
  const spout = (x, i) => hot('tap' + i, `${['Left', 'Middle', 'Right'][i]} spout, ${s.taps[i] ? 'open' : 'closed'}`,
    `${run && s.taps[i] ? stream(x, 380, 484, [26, 20, 14][i]) : ''}
    ${part('spout', x - 35, 306, 70, 78)}
    <g transform="translate(${x} 278) rotate(${s.taps[i] ? 45 : 0})">${part(s.taps[i] ? 'wheel-open' : 'wheel', -44, -44, 88, 88)}</g>
    ${Array.from({ length: chalk[i] }, (_, n) => part('chalk', x + 23 + n * 14, 396, 11, 50)).join('')}`, x - 64, 230, 128, 185);
  return `<svg viewBox="0 0 1200 800"><defs><clipPath id="gate"><rect x="415" y="90" width="291" height="109"/></clipPath></defs>${backdrop('court')}
  ${part('tank', 372, 62, 376, 166)}
  ${run ? part('water', 415, 122, 291, 78) : ''}
  <g clip-path="url(#gate)"><g class="move" id="slab" style="transform:translateY(${run ? -84 : 0}px)">${part('gate', 415, 90, 291, 109)}<rect x="415" y="90" width="291" height="109" fill="none" stroke="${INK}" stroke-width="8"/><path d="M488 100V190M560 100V190M633 100V190" stroke="#4d3040" stroke-width="6"/></g></g>
  ${chain(560, 62, 92, 22)}<g transform="translate(588 34) rotate(-90)">${chain(0, 0, 199, 22)}</g>${chain(815, 62, run ? 280 : 240, 22)}${part('pulley', 558, 6, 60, 88)}${part('pulley', 757, 6, 60, 88)}
  ${hot('weight', 'Hanging stone weight', `<g transform="translate(0 ${run ? 40 : 0})">${part('weight', 772, 232, 86, 243)}</g>`, 757, 225, 128, 250)}
  ${hot('pipe', 'Pipe opening', `${pipe(PIPE, 0, 330, BIG)}${pipeUp(PIPE, 512, BIG, true)}${mouth(204, 512)}`, 38, 390, 174, 185)}
  ${s.lunch !== 'bag' ? `<g id="treats">${pic('treats', 34, 704, 88, 70)}</g>` : ''}
  ${trip.bread && !back() ? `<g id="bread">${part('bread', 196, 728, 80, 50)}</g>` : ''}
  ${trip.at === 'floor' ? hot('scrap', 'Scrap of old paper', part('scrap', 590, 716, 66, 56), 558, 664, 130, 130) : ''}
  ${hot('cup', 'Bronze cup on a chain', `${part('channel', 220, 558, 120, 32)}${chain(280, 424, 512, 15)}<circle cx="280" cy="424" r="9" fill="#c98f3c" stroke="${INK}" stroke-width="4"/>${cup(280, 530, 2.9)}`, 214, 440, 134, 160)}
  ${T.map(spout).join('')}
  ${part('channel', 376, 466, 374, 62)}${f ? part('water', 388, 474, 356, 16) : '<path d="M392 482H746" stroke="#2a2543" stroke-width="13"/>'}
  ${hot('trough', 'End of the channel', `${f ? stream(744 + wide / 2, 477, 624, wide) : ''}${part('trough', 694, 606, 156, 86)}${f ? part('water', 712, 614, 120, 13) : ''}`, 698, 490, 146, 205)}
  ${pipe(878, 203, 580, SMALL)}${pipeDown(878, 160, SMALL, true)}${pipeUp(878, 650, SMALL)}
  ${hot('door', 'Stone door', `${s.done ? `<path d="M900 690V420Q900 345 1010 294Q1119 345 1119 420V690Z" fill="#fff3c4"/>` : ''}${s.done ? part('door-open', 848, 278, 323, 414) : part('door', 892, 278, 235, 414)}`, 890, 280, 240, 412)}
  ${hot('clock', 'Water clock', `${part('clock', 906, 56, 208, 208)}<path d="M1010 160V75A85 85 0 0 1 1052.500 86.400Z" fill="#d8402a" style="mix-blend-mode:multiply"/>
  <g transform="translate(1010 160)"><g id="dial" style="transform:rotate(${s.done ? 30 : 0}deg)">${s.hand === 'clock' ? clockHand('1.5 .88') : ''}</g><rect x="-10" y="-10" width="20" height="20" fill="#7a4a24" stroke="${INK}" stroke-width="4"/></g>`, 908, 55, 204, 210)}</svg>`;
}
function draw() {
  for (const [l, f] of [['up', upSVG], ['down', downSVG]]) { const w = world(l); w.querySelector('svg')?.remove(); w.insertAdjacentHTML('afterbegin', f()); }
  if (!busy) for (const n of CATS) { const c = heroes[n], h = home(n); if (c.level !== h.level) { clearTimeout(c.timer); stop(n); Object.assign(c, h, { k: .6, hidden: false }); place(n); } }
  food();
  document.querySelectorAll('.level').forEach(e => e.classList.toggle('on', e.dataset.level === heroes[s.who].level));
  bar(); save();
}

// ---------- items ----------
const ITEMS = { hand: 'Pointer', rope: 'Rope', bottle: 'Bottle', lunch: 'Lunch', scrap: 'Scrap', bread: 'Bread', chips: 'Chips' };
function items() {
  if (s.who === 'glitter') return [...(s.hand === 'glitter' ? ['hand'] : []), ...(trip.at === 'glitter' ? ['scrap'] : []), ...(back() ? [] : ['chips'])];
  return [...(s.sluice ? [] : ['rope']), 'bottle', ...(s.lunch === 'bag' ? ['lunch'] : trip.bread ? [] : ['bread']), ...(trip.at === 'coffee' ? ['scrap'] : []), ...(s.hand === 'coffee' ? ['hand'] : [])];
}
function bar() {
  if (!items().includes(held)) held = null;
  $('#bar').innerHTML = ['glitter', 'coffee'].map(n => `<button class="hero" type="button" data-hero="${n}" aria-pressed="${s.who === n}" aria-label="Play as ${n === 'glitter' ? 'Glitter' : 'Coffee'}"><img src="pictures/${n}-face.webp" alt=""></button>`).join('') + '<hr>' +
    items().map(i => `<button class="item" type="button" data-item="${i}" aria-pressed="${held === i}"><svg viewBox="0 0 40 40" aria-hidden="true">${ICON[i]}</svg>${ITEMS[i]}</button>`).join('');
}
$('#bar').onclick = e => {
  const b = e.target.closest('button'); if (!b || busy) return; SND.tap();
  if (b.dataset.hero) { s.who = b.dataset.hero; held = null; draw(); }
  else { held = held === b.dataset.item ? null : b.dataset.item; bar(); }
};

// ---------- things you can touch ----------
const STAND = { star: 395, arch: 660, drain: 370, drawing: 780, pipe: 440, cup: 440, scrap: 740, weight: 545, tap0: 325, tap1: 325, tap2: 830, trough: 880, door: 830, clock: 850 };
// Which way they turn once there. Anything not listed is straight ahead of them.
const FACE = { star: -1, drain: -1, drawing: 1, pipe: -1, cup: -1, scrap: -1, weight: 1, tap0: 1, tap1: 1, tap2: -1, trough: -1, door: 1 };
const UP = ['star', 'arch', 'drain', 'drawing'], upstairs = id => heroes[id] ? heroes[id].level === 'up' : UP.includes(id);
let touchId = 0;
async function touch(id) {
  if (busy) return;
  const n = upstairs(id) ? 'glitter' : 'coffee';
  if (s.who !== n) { s.who = n; held = null; draw(); }
  const item = held, me = ++touchId, pal = CATS.includes(id) && heroes[id];
  if (ringOn) { clearRing(); draw(); }
  const side = pal && (heroes[n].x < pal.x && pal.x > 350 ? -1 : 1);
  if (!await walk(n, pal ? pal.x + side * (['loaf', 'happy', 'eat'].includes(pal.pose) ? 150 : 115) : STAND[id]) || me !== touchId) return;
  const dir = pal ? -side : FACE[id];
  pose(n, dir ? 'side' : 'back', dir);
  if (item) { held = null; bar(); if (await use(item, id)) return; }
  else look(id);
}
const NO = {
  rope: ['c:I could tie something to that. I would then have something tied to that.'], bottle: ['c:Not everything needs watering.'],
  lunch: ['c:I am not feeding that. I packed it for us.'], hand: ['g:It does not fit there.'],
  bread: ['c:I would rather not butter that.'], chips: ['g:That is not a problem chips can solve.'],
};
async function use(item, id) {
  if (item === 'rope' && id === 'weight') { await pull(); return true; }
  if (item === 'bottle' && id === 'cup') { s.cup = true; SND.water(); draw(); say('c:I dip the cup in a puddle and tip it into my bottle.', 'c:One cup fills the bottle right to the neck. Exactly.'); return true; }
  if (item === 'bottle' && id === 'trough') { measure(); return true; }
  if (item === 'bottle' && id.startsWith('tap')) { say('c:The spouts are too high for the bottle. I can reach the end of the channel.'); return true; }
  if (item === 'lunch' && id === 'pipe') { s.lunch = 'floor'; SND.good(); draw(); say('c:There. Strawberries and asparagus, by the pipe.', 'g:Cuddlez just opened one eye.', 'c:The bread and butter stays with me. Not a word to Snax.'); return true; }
  if (item === 'hand' && id === 'clock') { s.hand = 'clock'; SND.good(); draw(); say('c:Square peg, square hole. The pointer is on.', 'g:Now it needs water. The right amount of water.'); return true; }
  if (item === 'hand' && id === 'drain') { say('g:I could just drop it. I could also never see it again.', 'g:It needs someone small to carry it.'); return true; }
  if (item === 'hand' && id === 'cuddlez' && s.who === 'glitter') { await sendCat(); return true; }
  if (item === 'hand' && s.who === 'coffee' && !PET[id]) { say('c:It does not fit there.'); return true; }
  if (item === 'bread' && id === 'pipe') { await snaxDown(); return true; }
  if (item === 'bread' && id === 'cuddlez') { say('c:She looked at the butter as if it had insulted her family.'); return true; }
  if (item === 'chips' && id === 'drain') { await snaxUp(); return true; }
  if (item === 'chips' && PET[id]) { say(...(id === 'snax' ? ['g:One chip. She is now looking at the bag, not at me.', 'g:Good to know. That bag could call her from anywhere.'] : ['g:Too salty for Cuddlez. She has standards. Green ones.'])); return true; }
  if (item === 'scrap' && id === 'pipe') { say('c:It will not climb up by itself.', trip.bread ? 'c:Somebody with paws might take it.' : 'c:I need somebody small down here who is not already busy.'); return true; }
  if (item === 'scrap' && id === 'cuddlez') { say('c:Cuddlez does not do return trips. She has made that clear.'); return true; }
  if (item === 'scrap' && id === 'snax') {
    if (s.who === 'glitter') { say('g:No, you brought it to me. Good girl.'); return true; }
    trip.at = 'snax'; SND.good(); draw(); say('c:Hold this for me. Gently.', 'c:It is tucked under her paw.', 'c:She will not move while there is butter, though.', 'g:Then I need something better than butter.'); return true;
  }
  if (item === 'scrap' && id === 'drawing') { trip.at = 'fixed'; SND.good(); draw(); drawing(true); return true; }
  if (item === 'scrap') { say(s.who[0] + ':That is not where it belongs.'); return true; }
  if (PET[id]) { look(id); return true; }
  say(...NO[item]); return true;
}
const PET = {
  snax: ['g:One pat. That was the whole allowance.', 'g:Snax has moved exactly one arm\u2019s length away. My arm. She measured.', 'g:She heard the chips in my satchel. She did not hear her own name.', 'g:No fries, no petting. Snax has been very clear.'],
  cuddlez: ['g:Cuddlez leans her whole head into my hand. We live here now.', 'g:That purr is coming up through the floor.', 'g:Who is the softest colleague? She knows who.'],
  fed: ['g:She is a loaf now. A loaf full of chips.', 'g:One pat. She allowed it, for services rendered.'],
  butter: ['c:I tried to pet her. She moved the bread, not herself.', 'c:She is not to be disturbed. There is butter.'],
  below: ['c:She leans in so hard she nearly falls over.', 'c:All that contempt, and she purrs like a kettle.', 'c:She ate the asparagus first. Who does that?'],
};
let petted = false; // Cuddlez works for affection. Not saved: a cat likes to be asked again.
function pet(id) {
  const up = upstairs(id), h = heroes[id], l = PET[id === 'cuddlez' ? (up ? id : 'below') : !up ? 'butter' : back() ? 'fed' : id]; l.push(l.shift()); say(l.at(-1)); clearTimeout(h.timer);
  if (id === 'cuddlez') {
    petted = true; SND.purr(); hearts(id);
    if (up) { pose(id, 'happy'); h.timer = setTimeout(() => pose(id, 'loaf'), 2600); }
    return;
  }
  SND.tap(); if (!up) return;
  // Offended: a look, then a few steps away, then back to her seat when it is safe.
  const away = h.x < heroes.glitter.x ? -1 : 1; stop(id); pose(id, 'grumpy');
  h.timer = setTimeout(async () => {
    if (back()) return pose(id, 'loaf');
    h.timer = setTimeout(async () => { if (await walk('snax', SEAT)) pose('snax', home('snax').pose); }, 7000);
    if (await walk('snax', Math.max(380, Math.min(680, h.x + away * 90)))) pose('snax', 'back');
  }, 1300);
}
function look(id) {
  if (PET[id]) return pet(id);
  if (id === 'star') {
    if (!s.star) return starWall();
    if (s.hand === 'niche') { s.hand = 'glitter'; SND.good(); draw(); return say('g:A bronze pointer, as sharp as a needle. It has a square hole in the end.', 'c:The clock down here has a square peg and no pointer.'); }
    return say('g:Every line meets now. I could look at it all evening.');
  }
  if (id === 'scrap') { trip.at = 'coffee'; SND.good(); draw(); return say('c:A scrap of old paper, folded small. It is so dry that it crackles.', 'g:Do not unfold it! You will have two scraps.', 'g:Send it up to me. I am good with old paper.'); }
  if (id === 'arch') return say('g:The whole city, going gold. Worth the climb.', 'c:Describe it to me. I have a wall.');
  if (id === 'drain') return s.hand !== 'glitter' && !upstairs('snax') ? say('g:I can hear Snax chewing from here.', 'g:She would hear me, too. If I had something worth hearing.') : s.hand === 'glitter' ? say('g:It comes out by Coffee. Too narrow for my arm.', 'g:Not too narrow for a cat, though.') : say('g:An old pipe. It goes all the way down to Coffee.', 'c:I can hear you breathing.');
  if (id === 'drawing') return drawing();
  if (id === 'pipe') return s.lunch === 'bag' ? say('c:A pipe, just wide enough for something small.', 'c:It comes straight down from Glitter.', 'c:Anyone who came through it would want a snack at the end.') : say(s.hand === 'coffee' || s.hand === 'clock' ? 'c:Delivery complete. The driver is eating.' : 'c:The strawberries are still there. For now.');
  if (id === 'cup') return say('c:A bronze cup on a chain. Somebody wanted this one kept.', 'g:It looks like the cups in the drawing up here.');
  if (id === 'weight') return s.sluice ? say('c:The gate is open, and the weight is staying put.') : say('c:A stone weight, chained to that gate up there. There is a ring to pull on.', 'c:It is much too heavy to pull by hand.');
  if (id.startsWith('tap')) { const i = +id[3]; s.taps[i] = s.taps[i] ? 0 : 1; SND.turn(); if (s.sluice && s.taps[i]) SND.water(); draw(); if (!s.sluice) say('c:It turns easily, but nothing comes out.'); else if (s.done) say('c:The clock does not mind any more.'); return; }
  if (id === 'trough') return flowing() ? say('c:All the open spouts run together here, then on to the clock.', 'c:Good height for filling something.') : say('c:The spouts empty into this channel, and it feeds the clock. Dry just now.');
  if (id === 'door') return s.done ? ending() : say('c:Solid stone. No handle and no keyhole.', 'g:Then the clock is the key.');
  if (id === 'clock') return s.done ? say('c:Still keeping time.') : s.hand === 'clock' ? runClock() : say('c:A water clock, and it is missing its pointer.', 'c:There is just a square peg in the middle.');
}

async function pull() {
  busy = true; const h = heroes.coffee; h.x = 545; pose('coffee', 'rope');
  const svg = $('[data-level=down] svg'), y = h.y - 539 * K + 176 * K;
  svg.insertAdjacentHTML('beforeend', part('rope', 736, y - 11, 80, 18));
  say('c:And... heave!'); clearTimeout(nextLine.turn); SND.stone(); await wait(700);
  $('#slab').style.transform = 'translateY(-84px)'; SND.stone(); await wait(1500);
  s.sluice = true; busy = false; draw(); pose('coffee', 'front'); SND.water();
  say('c:The gate is up! There is water behind those spouts now.', 'g:I heard that from here. Well pulled.');
}
// A cat going into one end of the pipe and out of the other.
async function intoPipe(n, up) {
  const c = heroes[n]; clearTimeout(c.timer); stop(n); c.pose = 'side';
  if (up) { await walk(n, 290); await squeeze(c, n, { x: 225, y: 688, k: .36 }, 600); }
  else { await walk(n, 300); c.dir = -1; await squeeze(c, n, { x: 215, y: 556, k: .34 }, 560, 30); }
  c.hidden = true; drawHero(n); SND.tap(); await wait(900);
}
async function outOfPipe(n, up) {
  const c = heroes[n], y = up ? VIEW.y : BELOW.y;
  Object.assign(c, up ? { level: 'up', x: 225, y: 688, k: .36 } : { level: 'down', x: 190, y: 556, k: .34 }, { hidden: false, dir: 1 }); place(n); SND.tap();
  await squeeze(c, n, { x: up ? 290 : 265, y, k: .6 }, 520, 30);
}
const carry = (n, art) => { heroes[n].el.innerHTML = `<svg viewBox="0 0 414 256">${art}</svg>`; };
async function snaxDown() {
  trip.bread = true; busy = true; draw(); say('c:Fine. Bread and butter, by the pipe.', 'g:Snax has left. She did not say goodbye.');
  await intoPipe('snax', true); await outOfPipe('snax'); await walk('snax', BUTTER.x);
  busy = false; pose('snax', 'eat', -1); draw(); SND.good();
  say('c:She came out of that pipe like a train.', 'c:The butter never had a chance.', ...(trip.at === 'coffee' ? ['c:Now I have a cat and a scrap of paper. This could work.'] : []));
}
async function snaxUp() {
  if (upstairs('snax')) return say('g:Snax is already up here, and now she is sitting on my foot.');
  if (trip.at !== 'snax') return say('g:I rustle the bag down the pipe.', 'c:Her ears went straight up. Wait!', trip.at === 'coffee' ? 'c:Let me give her the scrap to carry first.' : 'c:If she is going back up, she should bring you something.');
  busy = true; say('g:I rustle the bag down the pipe. Snax? Chips.', 'c:She is gone. The bread is still warm.');
  carry('snax', part('scrap', 2, 84, 78, 66));
  await intoPipe('snax', false); trip.at = 'glitter'; await outOfPipe('snax', true); await walk('snax', SEAT);
  heroes.snax.el.innerHTML = ''; busy = false; pose('snax', 'loaf'); draw(); SND.good();
  say('g:One scrap of old paper, hardly chewed at all.', 'g:And one open bag of chips. A deal is a deal.');
}
async function sendCat() {
  if (s.lunch === 'bag') return say('g:Cuddlez looks at the pointer, then at the pipe, then shuts her eyes.', 'g:There would have to be something good at the other end.', 'g:Something healthy. She is strange like that.');
  if (!petted) return say('g:She can smell the strawberries.', 'g:She is also waiting to be asked nicely.', 'g:Business later. Affection first.');
  busy = true; say('g:Take this to Coffee, please. Yes, the strawberries are for you.');
  carry('cuddlez', `<g transform="translate(50 98) rotate(100) scale(1.300)">${clockHand()}</g>`);
  await intoPipe('cuddlez', true); await outOfPipe('cuddlez'); await walk('cuddlez', BELOW.x);
  heroes.cuddlez.el.innerHTML = ''; pose('cuddlez', 'eat', -1);
  s.hand = 'coffee'; busy = false; draw(); SND.good();
  say('c:A cat has come out of the wall with a clock pointer.', 'c:The pointer is mine now. The strawberries are not.');
}

// ---------- close-ups ----------
const dlg = $('#close'), body = $('#closeBody');
function open(html, id = '') { body.innerHTML = html; body.className = id; if (!dlg.open) dlg.showModal(); }
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
dlg.addEventListener('close', () => { clearInterval(open.timer); draw(); });
const DONE = '<div class="row"><button type="button" class="go" data-close>Step back</button></div>';

function starWall() {
  open(`<h2>The star wall</h2><div id="tiles">${s.tiles.map((r, i) => `<button type="button" data-i="${i}" aria-label="Tile ${i + 1}">${tileArt(i).replace('<svg', `<svg style="transform:rotate(${r * 90}deg)"`)}</button>`).join('')}</div><p>The tiles turn when you tap them.</p>${DONE}`);
  const paint = () => body.querySelectorAll('[data-i] svg').forEach((e, i) => e.style.transform = `rotate(${s.tiles[i] * 90}deg)`); paint();
  $('#tiles').onclick = async e => {
    const b = e.target.closest('[data-i]'); if (!b || s.star) return;
    s.tiles[b.dataset.i]++; SND.turn(); paint(); save();
    if (s.tiles.every(r => r % 4 === 0)) {
      s.star = true; s.hand = 'niche'; s.tiles = s.tiles.map(() => 0); save(); $('#tiles').classList.add('done'); SND.good();
      await wait(1100); if (dlg.open) dlg.close(); say('g:It fits! And something behind the wall just clicked.', 'c:Good click or bad click?', 'g:There is a little door in it. Good click.');
    }
  };
}
function drawing(mended) {
  s.drawing = true; save(); const whole = trip.at === 'fixed';
  open(`<h2>The old drawing</h2><svg class="pic" viewBox="0 0 600 400" role="img" aria-label="A tank holding six cups, an arrow to a clock face with its pointer on the red mark, and a closed door. ${whole ? 'In the mended corner, one small sandglass' : 'The bottom right corner is torn off'}"><rect width="600" height="400" fill="#3d2a3a"/>${page(0, 0, 600)}</svg>${DONE}`);
  if (!whole) return say('g:A tank of full cups, a clock with its pointer on the red mark, and a door.', 'g:One corner is torn off. It would be the important corner.', ...(trip.at === 'glitter' ? ['g:I have a scrap that might fit.'] : []));
  say(mended ? 'g:It fits! The missing corner is one little sandglass.' : 'g:Full cups, one little sandglass, and a pointer on the red mark.', 'c:A sandglass that small runs for one minute.', 'g:Then whoever drew this was counting cups by the minute.');
}
function measure() {
  if (!flowing()) return say('c:Bone dry. Nothing to fill it with.');
  const F = flow(), alone = s.taps.filter(Boolean).length === 1;
  open(`<h2>Bottle and watch</h2><svg class="pic" viewBox="0 0 500 290" role="img" aria-label="Coffee's bottle filling beside his watch"><rect width="500" height="290" rx="10" fill="#4f4d80"/>${stream(120, 0, 64, 6 + 2 * F, 'id="jet"')}
  <clipPath id="bot"><path d="M76 130Q76 108 97 96V66H144V96Q164 108 164 130V248Q164 261 150 261H90Q76 261 76 248Z"/></clipPath>${part('bottle-open', 69, 62, 102, 205)}<ellipse cx="120" cy="64" rx="27" ry="7" fill="#2b2a33" stroke="${INK}" stroke-width="4"/><g clip-path="url(#bot)"><rect id="fill" x="70" y="262" width="100" height="220" fill="#3f9cc4" opacity=".82"/></g>
  <g transform="translate(345 130)">${part('watch', -108, -155, 234, 310)}<g id="sec">${part('watch-hand', -9, -72, 18, 82)}</g><rect x="-42" y="26" width="84" height="34" rx="6" fill="#bcd6b6"/><text id="time" y="52" text-anchor="middle" font-family="monospace" font-weight="700" font-size="27" fill="#15151d">0:00</text></g></svg><p id="res">Filling and emptying the bottle for one minute...</p><p id="tally" aria-hidden="true"></p>${DONE}`);
  const t0 = performance.now(), dur = 5200, BOTTLE = `<svg viewBox="8 0 24 40" width="22" height="37">${ICON.bottle}</svg>`; SND.water();
  let full = 0; clearInterval(open.timer);
  open.timer = setInterval(() => {
    const p = Math.min(1, (performance.now() - t0) / dur), n = Math.floor(p * F + 1e-6); if (!$('#sec')) return clearInterval(open.timer);
    $('#sec').setAttribute('transform', `rotate(${p * 360})`); $('#time').textContent = p === 1 ? '1:00' : '0:' + String(Math.floor(p * 60)).padStart(2, '0');
    $('#fill').setAttribute('y', 262 - 204 * (p === 1 ? 1 : p * F - n));
    while (full < n) { full++; $('#tally').insertAdjacentHTML('beforeend', BOTTLE); SND.tap(); }
    if (p < 1) return;
    clearInterval(open.timer); $('#jet').remove(); $('#res').textContent = `${F} full bottles in one minute.`; s.measured = F; save(); SND.good();
    if (alone) { chalk[s.taps.findIndex(Boolean)] = F; saveChalk(); }
    say(`c:${F} bottles in one minute, with the spouts set like this.`, ...(alone ? ['c:I will chalk that on the wall beside the spout.'] : []));
  }, 40);
}
async function runClock() {
  if (!flowing()) return say('c:The pointer is on, but there is no water reaching the clock.');
  busy = true; const F = flow(), right = F === WANT, fast = F > WANT, dial = $('#dial');
  const goal = right ? 30 : fast ? 74 : 13; say('c:Here comes the water. Watch the pointer.'); SND.water();
  dial.style.transition = `transform ${right ? 2.4 : fast ? .9 : 3}s ${fast ? 'ease-in' : 'linear'}`; dial.style.transform = `rotate(${goal}deg)`; await wait(right ? 2600 : fast ? 1200 : 3200);
  if (!right) {
    SND.bad(); dial.style.transition = 'transform .5s'; dial.style.transform = 'rotate(0deg)'; await wait(550); busy = false;
    return say(...(fast ? ['c:Too fast. It flew past the red mark and the clock reset itself.'] : ['c:Too slow. It ran out before the red mark and the clock reset itself.']), trip.at === 'fixed' ? 'g:So it wants an exact flow. I would trust the drawing up here.' : 'g:So it wants an exact flow. The drawing might say, if it had all its corners.');
  }
  s.done = true; SND.win(); busy = false; draw(); say('c:Right on the mark. The door is opening!', 'g:And there are steps folding out of the wall up here. I am coming down.');
  await wait(3600); if (s.done && !dlg.open) ending();
}
function ending() {
  open(`<div id="end"><h2>The water clock is running</h2><div class="pair"><img class="cat" src="pictures/snax-back.webp" alt="Snax, seen from behind"><img src="pictures/glitter-back.webp" alt="Glitter, seen from behind"><img src="pictures/coffee-back.webp" alt="Coffee, seen from behind"><img class="cat" src="pictures/cuddlez-back.webp" alt="Cuddlez, seen from behind"></div><p><img class="gear" src="pictures/gear.webp" alt="">Behind the door is a single brass gear, wrapped in a note: <b>&ldquo;For her. It takes two.&rdquo;</b></p><p>To be continued.</p><div class="row"><button type="button" data-close>Look around</button><button type="button" class="go" id="again">Play again</button></div></div>`);
  $('#again').onclick = reset;
}
function reset() { s = fresh(); chalk = [0, 0, 0]; saveChalk(); trip = { ...TRIP }; petted = false; held = null; ringOn = null; touchId++; busy = false; Object.keys(heroes).forEach(n => { stop(n); clearTimeout(heroes[n].timer); }); heroes.glitter.x = 700; heroes.coffee.x = 1010; Object.assign(heroes.snax, VIEW); place('snax'); Object.assign(heroes.cuddlez, LOAF); place('cuddlez'); if (dlg.open) dlg.close(); draw(); pose('glitter', 'front'); pose('coffee', 'front'); pose('snax', 'back'); intro(); }
$('#restart').onclick = () => {
  if (busy) return;
  open(`<h2>Start over?</h2><p>This clears everything you have solved.</p><div class="row"><button type="button" data-close>Keep playing</button><button type="button" class="go" id="yes">Start over</button></div>`); $('#yes').onclick = reset;
};

// ---------- the cats' hints: where to look, never what to do ----------
const STARE = { star: [300, -1], drawing: [880, 1], drain: [310, -1] };
// Whichever cat is on that level stares at it.
async function stare(id) {
  const x = heroes.snax, c = heroes.cuddlez;
  if (STARE[id]) {
    if (!upstairs('snax')) return;
    clearTimeout(x.timer); x.timer = setTimeout(async () => { if (await walk('snax', SEAT)) pose('snax', home('snax').pose); }, 9000);
    if (await walk('snax', STARE[id][0])) pose('snax', 'side', STARE[id][1]);
  } else for (const n of ['cuddlez', 'snax']) if (!upstairs(n)) {
    pose(n, id === 'cup' ? 'back' : 'side', id === 'pipe' ? -1 : 1); clearTimeout(heroes[n].timer); heroes[n].timer = setTimeout(() => pose(n, home(n).pose, -1), 6000); return;
  }
}
const watching = id => STARE[id] ? (upstairs('snax') ? 'g:Snax is staring very hard at something.' : `c:${upstairs('cuddlez') ? 'Snax is' : 'Both cats are'} staring up the pipe. It must be something near you.`)
  : !upstairs('cuddlez') ? 'c:Cuddlez is staring very hard at something.' : !upstairs('snax') ? 'c:Snax has stopped chewing to stare at something.' : 'g:Both cats are staring at the floor. It must be something near you.';
function clearRing() { ringOn = null; clearTimeout(ringTimer); }
function hint() {
  if (busy) return;
  const right = flow() === WANT;
  const id = s.done ? 'door' : !s.star || s.hand === 'niche' ? 'star' : s.lunch === 'bag' ? 'pipe' : s.hand === 'glitter' ? 'drain' : s.hand === 'coffee' ? 'clock' : !s.sluice ? 'weight' : trip.at === 'floor' ? 'scrap' : trip.at === 'coffee' ? 'pipe' : trip.at === 'snax' ? 'drain' : trip.at === 'glitter' || !s.drawing ? 'drawing' : !s.cup ? 'cup' : !s.measured || !right ? (hint.n = !hint.n) ? 'trough' : 'drawing' : 'clock';
  s.who = upstairs(id) ? 'glitter' : 'coffee'; held = null; clearRing(); ringOn = id; draw(); SND.tap();
  say(watching(id)); stare(id);
  ringTimer = setTimeout(() => { ringOn = null; draw(); }, 5000);
}
$('#hint').onclick = hint;
const soundLabel = () => { $('#sound').textContent = quiet ? 'Sound off' : 'Sound on'; $('#sound').setAttribute('aria-pressed', !quiet); };
$('#sound').onclick = () => { quiet = !quiet; try { localStorage.setItem(SAVE + '-quiet', quiet ? '1' : '0'); } catch { } soundLabel(); SND.tap(); };

// ---------- start ----------
$('#stage').addEventListener('click', e => { const h = e.target.closest('[data-h]'); if (h) touch(h.dataset.h); });
$('#stage').addEventListener('keydown', e => { const h = e.target.closest?.('[data-h]'); if (h && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); touch(h.dataset.h); } });
function fit() {
  // Some iPhones start the page below the status bar and still report its height, so don't leave that room twice.
  const tall = innerHeight > innerWidth, full = Math[tall ? 'max' : 'min'](screen.width, screen.height);
  document.documentElement.style.setProperty('--lost', Math.max(0, full - innerHeight) + 'px');
  const st = $('#stage'), W = st.clientWidth, H = st.clientHeight, side = Math.min((W - 8) / 2400, H / 800), stack = Math.min(W / 1200, (H - 8) / 1600), k = Math.max(side, stack);
  $('#stage').classList.toggle('stacked', stack > side); $('#joint').style.setProperty('--k', k);
  document.querySelectorAll('.level').forEach(l => { l.style.width = Math.floor(1200 * k) + 'px'; l.style.height = Math.floor(800 * k) + 'px'; $('.world', l).style.transform = `scale(${k})`; });
  const [a, b] = [...document.querySelectorAll('.level')], j = $('#joint'); j.style.left = a.offsetLeft + PIPE * k + 'px'; j.style.top = (a.offsetTop + a.offsetHeight + b.offsetTop) / 2 + 'px';
}
const intro = () => say('g:The stairs fell in behind me. I am fine! I am just up here now.', 'c:And I am down here, with a door that will not open.', 'g:Tap anything to look at it. Tap an item first to use it on something.', 'c:Who are you talking to?');
const stageSize = new ResizeObserver(fit); stageSize.observe($('#stage'));
for (const n of CATS) Object.assign(heroes[n], home(n));
makeHeroes(); draw(); fit(); soundLabel();
if (JSON.stringify(s) === JSON.stringify(fresh())) intro(); else say(s.done ? 'c:The clock is running and the door is open.' : 'g:Right. Where were we?');
