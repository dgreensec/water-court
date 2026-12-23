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
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch { } };

let held = null, ringOn = null, ringTimer = 0, busy = false;
const flow = () => s.taps.reduce((t, on, i) => t + (on ? RATE[i] : 0), 0);
const flowing = () => s.sluice && s.taps.some(Boolean);
// Coffee's chalk marks: how many bottles a minute each spout gave when it was timed alone. Kept apart from the save, which must not change shape.
let chalk = [0, 0, 0];
try { const o = JSON.parse(localStorage.getItem(SAVE + '-chalk')); if (Array.isArray(o) && o.length === 3) chalk = o.map((n, i) => n ? RATE[i] : 0); } catch { }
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
const LOAF = { x: 965, y: 752, level: 'up', pose: 'loaf' }, BELOW = { x: 215, y: 765, level: 'down', pose: 'front' };
const heroes = {
  snax: cat('snax', { x: 530, y: 745, level: 'up', pose: 'back', cx: 188, front: [149, 278], back: [143, 275], side: [178, 271] }),
  cuddlez: cat('cuddlez', { ...LOAF, cx: 195, loaf: [240, 205], front: [152, 278], back: [145, 275], side: [175, 271] }),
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
// dist >= 0 is a walk; otherwise a pose: front, back, side, loaf (Cuddlez only) or rope (Coffee only).
function drawHero(n, dist = -1, pose = heroes[n].pose || 'front') {
  const h = heroes[n]; let w, t, cx, src, tf = '', pos = '0 0', size = '100% 100%', drop = 0, k = h.k;
  h.el.hidden = h.shadow.hidden = !!h.hidden;
  if (dist >= 0) {
    [w, t, cx] = [h.sw, h.sh, h.dir > 0 ? h.sw - h.cx : h.cx]; src = h.strips[h.dir]; size = '1200% 100%'; drop = h.drop;
    pos = `${Math.floor(dist / h.pace) % 12 / 11 * 100}% 0`; if (h.dir > 0) tf = 'scaleX(-1)';
  } else if (pose === 'rope') [w, t, cx, src] = [493, 539, 246, 'coffee-rope'];
  else { [w, t] = h[pose]; cx = w / 2; src = `${n}-${pose}`; k = h.sit || k; if (pose === 'side' && h.dir > 0) tf = 'scaleX(-1)'; }
  Object.assign(h.el.style, { width: w * k + 'px', height: t * k + 'px', left: h.x - cx * k + 'px', top: h.y + drop - t * k + 'px', backgroundImage: `url(pictures/${src}.webp)`, backgroundPosition: pos, backgroundSize: size, transform: tf });
  const [sw, sh] = dist < 0 && pose === 'loaf' ? [150, 18] : h.shade; Object.assign(h.shadow.style, { left: h.x - sw / 2 + 'px', top: h.y - sh * .65 + 'px', width: sw + 'px', height: sh + 'px' });
}
function pose(n, p, dir) { const h = heroes[n]; h.pose = p; if (h.walking) return; if (dir) h.dir = dir; drawHero(n); }
// Have every picture ready before it is first needed, so nobody blinks out mid-step.
const ready = ['cuddlez-loaf', 'coffee-rope', 'wheel', 'wheel-open', 'door-open', ...Object.entries(heroes).flatMap(([n, h]) => [...new Set(Object.values(h.strips)), n + '-front', n + '-back', n + '-side'])].map(n => { const i = new Image(); i.fetchPriority = 'low'; i.src = `pictures/${n}.webp`; return i; });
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
  const h = heroes[n], e = document.createElement('div'); e.className = 'hearts'; e.innerHTML = '<i>\u2665</i><i>\u2665</i><i>\u2665</i>';
  e.style.left = h.x - 60 + 'px'; e.style.top = h.y - 190 + 'px'; world(h.level).append(e); setTimeout(() => e.remove(), 1900);
}

// ---------- the two rooms ----------
const hot = (id, label, body, x, y, w, h) => `<g data-h="${id}" role="button" tabindex="0" aria-label="${label}">${body}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/>${ringOn === id ? `<rect class="ring" x="${x}" y="${y}" width="${w}" height="${h}" rx="24"/>` : ''}</g>`;

const FRAME = '#a88a8c';
const part = (name, x, y, w, h) => `<image href="pictures/${name}.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
// The cats' pipe. It leaves the upper room and enters the lower one at the same PIPE, so the two halves meet when the rooms are stacked.
// #joint in index.html covers the gap between the rooms. To swap in painted pipes, replace these two functions, the elbow in downSVG and #joint.
const PIPE = 95;
const pipeRun = (x, y1, y2) => `<path d="M${x} ${y1}V${y2}" stroke="${INK}" stroke-width="74"/><path d="M${x} ${y1}V${y2}" stroke="#7a6d72" stroke-width="60"/><path d="M${x - 20} ${y1}V${y2}" stroke="#c9a27f" stroke-width="7"/>`;
const pipeCollar = (x, y) => `<rect x="${x - 50}" y="${y - 15}" width="100" height="30" rx="7" fill="#8d7e82" stroke="${INK}" stroke-width="7"/><path d="M${x - 40} ${y - 6}H${x + 38}" stroke="#c9a27f" stroke-width="5"/>`;
function upSVG() {
  const tiles = s.tiles.map((r, i) => `<g transform="translate(${i % 4 * 100} ${Math.floor(i / 4) * 100}) rotate(${r * 90} 50 50)"><svg width="100" height="100" viewBox="${i % 4 * 100} ${Math.floor(i / 4) * 100} 100 100"><use href="#star"/></svg></g>`).join('');
  return `<svg viewBox="0 0 1200 800"><defs><g id="star">${starDesign()}</g></defs>${backdrop('gallery')}
  ${hot('star', 'Star-pattern wall', `<g transform="translate(40 232) scale(.6)"><rect x="-20" y="-20" width="440" height="440" rx="12" fill="${FRAME}" stroke="${INK}" stroke-width="10"/><path d="M-8 406V-8H404" fill="none" stroke="${LIT}" stroke-width="7"/>${tiles}${s.star ? `<path d="M140 335V213Q140 140 200 122Q260 140 260 213V335Z" fill="#15121f" stroke="${LIT}" stroke-width="9"/>${s.hand === 'niche' ? `<g transform="translate(200 285)">${clockHand(1.500)}</g>` : ''}` : ''}</g>`, 24, 216, 272, 272)}
  ${hot('arch', 'Archway view', '', 390, 130, 410, 540)}
  ${hot('drawing', 'Old drawing', `<g transform="translate(905 205) scale(.45)"><rect x="-22" y="-22" width="644" height="494" rx="14" fill="${FRAME}" stroke="${INK}" stroke-width="13"/><path d="M-8 460V-8H606" fill="none" stroke="${LIT}" stroke-width="9"/>${oldDrawing(true)}</g>`, 893, 193, 294, 226)}
${pipeRun(PIPE, 690, 800)}
  ${hot('drain', 'Drain in the wall', `<g transform="translate(${PIPE - 1042} 0)"><path d="M972 690V642Q972 592 1042 590Q1112 592 1112 642V690Z" fill="#17101c" stroke="${FRAME}" stroke-width="16"/><path d="M963 690V642Q963 584 1042 581Q1121 584 1121 642V690" fill="none" stroke="${INK}" stroke-width="4"/><path d="M968 684V642Q970 588 1042 586" fill="none" stroke="${LIT}" stroke-width="4"/></g>${pipeCollar(PIPE, 700)}`, PIPE - 92, 565, 184, 140)}</svg>`;
}
function downSVG() {
  const run = s.sluice, T = [430, 560, 690], f = flowing(), wide = f ? 6 + 2.6 * flow() : 0;
  const spout = (x, i) => hot('tap' + i, `${['Left', 'Middle', 'Right'][i]} spout, ${s.taps[i] ? 'open' : 'closed'}`,
    `${run && s.taps[i] ? `<path class="flow" d="M${x} 380V482" stroke="#9fdcea" stroke-width="${[20, 15, 10][i]}" fill="none"/><path d="M${x} 380V482" stroke="#4fa3c4" stroke-width="${[24, 19, 14][i]}" opacity=".55"/>` : ''}
    ${part('spout', x - 35, 306, 70, 78)}
    <g transform="translate(${x} 278) rotate(${s.taps[i] ? 45 : 0})">${part(s.taps[i] ? 'wheel-open' : 'wheel', -44, -44, 88, 88)}</g>
    ${chalk[i] ? `<path d="${Array.from({ length: chalk[i] }, (_, n) => `M${x + 30 + n * 14} 398l-3 44`).join('')}" stroke="${INK}" stroke-width="10" stroke-linecap="round" opacity=".45"/><path d="${Array.from({ length: chalk[i] }, (_, n) => `M${x + 30 + n * 14} 398l-3 44`).join('')}" stroke="#fff6e2" stroke-width="6" stroke-linecap="round"/>` : ''}`, x - 64, 230, 128, 185);
  return `<svg viewBox="0 0 1200 800"><defs><clipPath id="gate"><rect x="415" y="90" width="291" height="109"/></clipPath></defs>${backdrop('court')}
  ${part('tank', 372, 62, 376, 166)}
  ${run ? '<rect x="415" y="128" width="291" height="71" fill="#3f8fb0" opacity=".88"/><path class="flow" d="M418 131H703" stroke="#bfeaf0" stroke-width="7"/>' : ''}
  <g clip-path="url(#gate)"><g class="move" id="slab" style="transform:translateY(${run ? -84 : 0}px)">${part('gate', 415, 90, 291, 109)}<rect x="415" y="90" width="291" height="109" fill="none" stroke="${INK}" stroke-width="8"/><path d="M488 100V190M560 100V190M633 100V190" stroke="#4d3040" stroke-width="6"/></g></g>
  <path d="M560 66V34H815V${run ? 278 : 238}" fill="none" stroke="${INK}" stroke-width="13"/><path d="M560 66V34H815V${run ? 278 : 238}" fill="none" stroke="#a48b63" stroke-width="7" stroke-dasharray="12 5"/><circle cx="815" cy="36" r="24" fill="#c98f3c" stroke="${INK}" stroke-width="6"/>
  ${hot('weight', 'Hanging stone weight', `<g transform="translate(0 ${run ? 40 : 0})">${part('weight', 772, 232, 86, 243)}</g>`, 757, 225, 128, 250)}
  ${hot('pipe', 'Pipe opening', `${pipeRun(PIPE, 0, 395)}<path d="M58 390H132V440Q132 470 170 470V555H132Q58 545 58 460Z" fill="#7a6d72" stroke="${INK}" stroke-width="7"/><ellipse cx="172" cy="512" rx="21" ry="46" fill="#0f0d18" stroke="#c9a27f" stroke-width="7"/>${pipeCollar(PIPE, 392)}`, 45, 390, 165, 185)}
  ${s.lunch !== 'bag' ? lunchArt : ''}
  ${hot('cup', 'Bronze cup on a chain', `${part('channel', 220, 558, 120, 32)}<path d="M280 420q24 60 16 100" fill="none" stroke="#b9bcc7" stroke-width="6" stroke-dasharray="9 5"/>${cup(280, 532, 2.700)}`, 214, 440, 134, 160)}
  ${T.map(spout).join('')}
  ${part('channel', 376, 466, 374, 62)}<path d="M392 482H746" stroke="${f ? '#7fcbe0' : '#2a2543'}" stroke-width="13"/>
  ${hot('trough', 'End of the channel', `${f ? `<path d="M742 484Q768 486 768 520V612" fill="none" stroke="#4fa3c4" stroke-width="${wide + 5}" opacity=".6"/><path class="flow" d="M742 484Q768 486 768 520V612" fill="none" stroke="#b5e6f0" stroke-width="${wide}"/>` : ''}${part('basin', 706, 590, 132, 102)}<rect x="706" y="590" width="132" height="102" rx="5" fill="none" stroke="${INK}" stroke-width="6"/><path d="M716 600H828" stroke="${f ? '#7fcbe0' : '#2a2543'}" stroke-width="10"/>`, 698, 490, 146, 205)}
  <path d="M838 618H878V160H930" fill="none" stroke="${INK}" stroke-width="24"/><path d="M838 618H878V160H930" fill="none" stroke="#c98f3c" stroke-width="13"/>
  ${hot('door', 'Stone door', `${s.done ? `<path d="M905 684V420Q905 345 1010 292Q1115 345 1115 420V684Z" fill="#fff3c4"/>` : ''}${part(s.done ? 'door-open' : 'door', 892, 278, 235, 414)}`, 890, 280, 240, 412)}
  ${hot('clock', 'Water clock', `${part('clock', 906, 56, 208, 208)}<path d="M1010 160V75A85 85 0 0 1 1052.500 86.400Z" fill="#d8402a" style="mix-blend-mode:multiply"/>
  <g transform="translate(1010 160)"><g id="dial" style="transform:rotate(${s.done ? 30 : 0}deg)">${s.hand === 'clock' ? clockHand(.85) : ''}</g><rect x="-10" y="-10" width="20" height="20" fill="#7a4a24" stroke="${INK}" stroke-width="4"/></g>`, 908, 55, 204, 210)}</svg>`;
}
function draw() {
  for (const [l, f] of [['up', upSVG], ['down', downSVG]]) { const w = world(l); w.querySelector('svg')?.remove(); w.insertAdjacentHTML('afterbegin', f()); }
  const c = heroes.cuddlez, spot = ['coffee', 'clock'].includes(s.hand) ? BELOW : LOAF;
  if (!busy && c.level !== spot.level) { Object.assign(c, spot, { k: .6, hidden: false }); place('cuddlez'); }
  document.querySelectorAll('.level').forEach(e => e.classList.toggle('on', e.dataset.level === heroes[s.who].level));
  bar(); save();
}

// ---------- items ----------
const ITEMS = { hand: 'Pointer', rope: 'Rope', bottle: 'Bottle', lunch: 'Lunch' };
function items() {
  if (s.who === 'glitter') return s.hand === 'glitter' ? ['hand'] : [];
  return [...(s.sluice ? [] : ['rope']), 'bottle', ...(s.lunch === 'bag' ? ['lunch'] : []), ...(s.hand === 'coffee' ? ['hand'] : [])];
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
const STAND = { star: 395, arch: 660, drain: 330, drawing: 780, pipe: 410, cup: 405, weight: 545, tap0: 325, tap1: 325, tap2: 830, trough: 880, door: 830, clock: 850 };
// Which way they turn once there. Anything not listed is straight ahead of them.
const FACE = { star: -1, drain: -1, drawing: 1, pipe: -1, cup: -1, weight: 1, tap0: 1, tap1: 1, tap2: -1, trough: -1, door: 1 };
const UP = ['star', 'arch', 'drain', 'drawing'], upstairs = id => heroes[id] ? heroes[id].level === 'up' : UP.includes(id);
let touchId = 0;
async function touch(id) {
  if (busy) return;
  const n = upstairs(id) ? 'glitter' : 'coffee';
  if (s.who !== n) { s.who = n; held = null; draw(); }
  const item = held, me = ++touchId, pal = CATS.includes(id) && heroes[id];
  if (ringOn) { clearRing(); draw(); }
  const side = pal && (heroes[n].x < pal.x && pal.x > 300 ? -1 : 1);
  if (!await walk(n, pal ? pal.x + side * (pal.pose === 'loaf' ? 140 : 115) : STAND[id]) || me !== touchId) return;
  const dir = pal ? -side : FACE[id];
  pose(n, dir ? 'side' : 'back', dir);
  if (item) { held = null; bar(); if (await use(item, id)) return; }
  else look(id);
}
const NO = {
  rope: ['c:I could tie something to that. I would then have something tied to that.'], bottle: ['c:Not everything needs watering.'],
  lunch: ['c:I am not feeding that. I packed it for us.'], hand: ['g:It does not fit there.'],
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
  if (PET[id]) { look(id); return true; }
  say(...NO[item]); return true;
}
const PET = {
  snax: ['g:One pat. That was the whole allowance.', 'g:Snax has moved exactly one arm\u2019s length away. My arm. She measured.', 'g:If this were a bag of chips, she would be in my lap.', 'g:No fries, no petting. Snax has been very clear.'],
  cuddlez: ['g:Cuddlez leans her whole head into my hand. We live here now.', 'g:That purr is coming up through the floor.', 'g:Who is the softest colleague? She knows who.'],
  below: ['c:She leans in so hard she nearly falls over.', 'c:All that contempt, and she purrs like a kettle.', 'c:She ate the asparagus first. Who does that?'],
};
let petted = false; // Cuddlez works for affection. Not saved: a cat likes to be asked again.
function pet(id) {
  const l = PET[id === 'cuddlez' && !upstairs(id) ? 'below' : id]; l.push(l.shift()); say(l.at(-1));
  if (id === 'cuddlez') { petted = true; SND.purr(); hearts(id); return; }
  const h = heroes.snax, away = h.x < heroes.glitter.x ? -1 : 1; SND.tap(); clearTimeout(h.timer);
  walk('snax', Math.max(380, Math.min(680, h.x + away * 90))).then(ok => { if (ok) pose('snax', 'back'); });
  h.timer = setTimeout(async () => { if (await walk('snax', SEAT)) pose('snax', 'back'); }, 7000);
}
function look(id) {
  if (PET[id]) return pet(id);
  if (id === 'star') {
    if (!s.star) return starWall();
    if (s.hand === 'niche') { s.hand = 'glitter'; SND.good(); draw(); return say('g:A bronze pointer with a crescent moon on it. It has a square hole in the end.', 'c:The clock down here has a square peg and no pointer.'); }
    return say('g:Every line meets now. I could look at it all evening.');
  }
  if (id === 'arch') return say('g:The whole city, going gold. Worth the climb.', 'c:Describe it to me. I have a wall.');
  if (id === 'drain') return s.hand === 'glitter' ? say('g:It comes out by Coffee. Too narrow for my arm.', 'g:Not too narrow for a cat, though.') : say('g:A drain. It goes all the way down to Coffee.', 'c:I can hear you breathing.');
  if (id === 'drawing') return drawing();
  if (id === 'pipe') return s.lunch === 'bag' ? say('c:A pipe, just wide enough for something small. It comes straight down from Glitter.', 'c:Anyone who came through it would want a snack at the end.') : say(s.hand === 'coffee' || s.hand === 'clock' ? 'c:Delivery complete. The driver is eating.' : 'c:The strawberries are still there. For now.');
  if (id === 'cup') return say('c:A bronze cup on a chain. Somebody wanted this one kept.', 'g:It looks like the cups in the drawing up here.');
  if (id === 'weight') return s.sluice ? say('c:The gate is open, and the weight is staying put.') : say('c:A stone weight, chained to that gate up there. There is a ring to pull on.', 'c:It is much too heavy to pull by hand.');
  if (id.startsWith('tap')) { const i = +id[3]; s.taps[i] = s.taps[i] ? 0 : 1; SND.turn(); if (s.sluice && s.taps[i]) SND.water(); draw(); if (!s.sluice) say('c:It turns easily, but nothing comes out.'); else if (s.done) say('c:The clock does not mind any more.'); return; }
  if (id === 'trough') return flowing() ? say('c:All the open spouts run together here, then on to the clock.', 'c:Good height for filling something.') : say('c:The spouts empty into this channel, and it feeds the clock. Dry just now.');
  if (id === 'door') return s.done ? ending() : say('c:Solid stone. No handle and no keyhole.', 'g:Then the clock is the key.');
  if (id === 'clock') return s.done ? say('c:Still keeping time.') : s.hand === 'clock' ? runClock() : say('c:A water clock, and it is missing its pointer. Just a square peg in the middle.');
}

async function pull() {
  busy = true; const h = heroes.coffee; h.x = 545; pose('coffee', 'rope');
  const svg = $('[data-level=down] svg'), y = h.y - 539 * K + 176 * K;
  svg.insertAdjacentHTML('beforeend', `<path d="M740 ${y}L812 ${y - 4}" stroke="${INK}" stroke-width="15"/><path d="M740 ${y}L812 ${y - 4}" stroke="#d9ae62" stroke-width="10" stroke-dasharray="9 2"/>`);
  say('c:And... heave!'); clearTimeout(nextLine.turn); SND.stone(); await wait(700);
  $('#slab').style.transform = 'translateY(-84px)'; SND.stone(); await wait(1500);
  s.sluice = true; busy = false; draw(); pose('coffee', 'front'); SND.water();
  say('c:The gate is up! There is water behind those spouts now.', 'g:I heard that from here. Well pulled.');
}
async function sendCat() {
  if (s.lunch === 'bag') return say('g:Cuddlez looks at the pointer, then at the drain, then shuts her eyes.', 'g:There would have to be something good at the other end. Something healthy. She is strange like that.');
  if (!petted) return say('g:She can smell the strawberries. She is also waiting to be asked nicely.', 'g:Business later. Affection first.');
  busy = true; say('g:Take this to Coffee, please. Yes, the strawberries are for you.');
  const c = heroes.cuddlez; c.pose = 'side';
  c.el.innerHTML = `<svg viewBox="0 0 414 256"><g transform="translate(50 98) rotate(100) scale(1.300)">${clockHand()}</g></svg>`; place('cuddlez');
  await walk('cuddlez', 165); await squeeze(c, 'cuddlez', { x: PIPE, y: 692, k: .4 }, 700);
  c.hidden = true; drawHero('cuddlez'); SND.tap(); await wait(900);
  Object.assign(c, { hidden: false, level: 'down', x: 190, y: 556, k: .34, dir: 1 }); place('cuddlez'); SND.tap();
  await squeeze(c, 'cuddlez', { x: 265, y: BELOW.y, k: .6 }, 520, 30);
  await wait(250); await walk('cuddlez', BELOW.x);
  c.el.innerHTML = ''; pose('cuddlez', 'front');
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
function drawing() {
  s.drawing = true; save();
  open(`<h2>The old drawing</h2><svg class="pic" viewBox="0 0 600 450" role="img" aria-label="A tank holding six cups, one small sandglass, an arrow to a clock face with its pointer on the red mark, and a door below the clock">${oldDrawing()}</svg>${DONE}`);
  say('g:Full cups, one little sandglass, and a pointer sitting on the red mark.', 'c:A sandglass that small runs for one minute.', 'g:Then whoever drew this was counting cups by the minute.');
}
function measure() {
  if (!flowing()) return say('c:Bone dry. Nothing to fill it with.');
  const F = flow(), alone = s.taps.filter(Boolean).length === 1, ticks = Array.from({ length: 12 }, (_, i) => `<path d="M0-88V-74" transform="rotate(${i * 30})" stroke="#e9e4f2" stroke-width="${i % 3 ? 4 : 8}"/>`).join('');
  open(`<h2>Bottle and watch</h2><svg class="pic" viewBox="0 0 500 290" role="img" aria-label="Coffee's bottle filling beside his watch"><rect width="500" height="290" rx="10" fill="#4f4d80"/><path class="flow" id="jet" d="M120 0V70" stroke="#b5e6f0" stroke-width="${6 + 2 * F}"/>
  <clipPath id="bot"><path d="M78 118Q78 88 100 82V58H140V82Q162 88 162 118V262H78Z"/></clipPath><g clip-path="url(#bot)"><rect x="70" y="50" width="100" height="220" fill="#d5d8e0"/><rect id="fill" x="70" y="262" width="100" height="220" fill="#4fa3c4"/></g><path d="M78 118Q78 88 100 82V58H140V82Q162 88 162 118V262H78Z" fill="none" stroke="${INK}" stroke-width="7"/>
  <g transform="translate(345 130)"><path d="M-44-130H44V150H-44Z" fill="#20202a" stroke="${INK}" stroke-width="6"/><circle r="104" fill="#15151d" stroke="#5a5a6b" stroke-width="9"/>${ticks}<path id="sec" d="M0 14V-70" stroke="${GOLD}" stroke-width="7" stroke-linecap="round"/><circle r="9" fill="${GOLD}"/><rect x="-42" y="26" width="84" height="34" rx="6" fill="#bcd6b6"/><text id="time" y="52" text-anchor="middle" font-family="monospace" font-weight="700" font-size="27" fill="#15151d">0:00</text></g></svg><p id="res">Filling and emptying the bottle for one minute...</p><p id="tally" aria-hidden="true"></p>${DONE}`);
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
    return say(...(fast ? ['c:Too fast. It flew past the red mark and the clock reset itself.'] : ['c:Too slow. It ran out before the red mark and the clock reset itself.']), 'g:So it wants an exact flow. I would trust the drawing up here.');
  }
  s.done = true; SND.win(); busy = false; draw(); say('c:Right on the mark. The door is opening!', 'g:And there are steps folding out of the wall up here. I am coming down.');
  await wait(3600); if (s.done && !dlg.open) ending();
}
function ending() {
  open(`<div id="end"><h2>The water clock is running</h2><div class="pair"><img class="cat" src="pictures/snax-back.webp" alt="Snax, seen from behind"><img src="pictures/glitter-back.webp" alt="Glitter, seen from behind"><img src="pictures/coffee-back.webp" alt="Coffee, seen from behind"><img class="cat" src="pictures/cuddlez-back.webp" alt="Cuddlez, seen from behind"></div><p>Behind the door is a single brass gear, wrapped in a note: <b>&ldquo;For her. It takes two.&rdquo;</b></p><p>To be continued.</p><div class="row"><button type="button" data-close>Look around</button><button type="button" class="go" id="again">Play again</button></div></div>`);
  $('#again').onclick = reset;
}
function reset() { s = fresh(); chalk = [0, 0, 0]; saveChalk(); petted = false; held = null; ringOn = null; touchId++; busy = false; Object.keys(heroes).forEach(n => { stop(n); clearTimeout(heroes[n].timer); }); heroes.glitter.x = 700; heroes.coffee.x = 1010; heroes.snax.x = SEAT; if (dlg.open) dlg.close(); draw(); pose('glitter', 'front'); pose('coffee', 'front'); pose('snax', 'back'); intro(); }
$('#restart').onclick = () => {
  if (busy) return;
  open(`<h2>Start over?</h2><p>This clears everything you have solved.</p><div class="row"><button type="button" data-close>Keep playing</button><button type="button" class="go" id="yes">Start over</button></div>`); $('#yes').onclick = reset;
};

// ---------- the cats' hints: where to look, never what to do ----------
const SEAT = heroes.snax.x, STARE = { star: [300, -1], drawing: [880, 1], drain: [270, -1] };
// Whoever is on that level goes and stares at it. Until Cuddlez is below, both cats stare down from above.
async function stare(id) {
  if (STARE[id]) {
    clearTimeout(heroes.snax.timer); heroes.snax.timer = setTimeout(async () => { if (await walk('snax', SEAT)) pose('snax', 'back'); }, 9000);
    if (await walk('snax', STARE[id][0])) pose('snax', 'side', STARE[id][1]);
  } else if (heroes.cuddlez.level === 'down') {
    pose('cuddlez', id === 'cup' ? 'back' : 'side', 1); clearTimeout(heroes.cuddlez.timer); heroes.cuddlez.timer = setTimeout(() => pose('cuddlez', 'front'), 6000);
  }
}
function clearRing() { ringOn = null; clearTimeout(ringTimer); }
function hint() {
  if (busy) return;
  const right = flow() === WANT;
  const id = s.done ? 'door' : !s.star || s.hand === 'niche' ? 'star' : s.lunch === 'bag' ? 'pipe' : s.hand === 'glitter' ? 'drain' : s.hand === 'coffee' ? 'clock' : !s.sluice ? 'weight' : !s.drawing ? 'drawing' : !s.cup ? 'cup' : !s.measured || !right ? (hint.n = !hint.n) ? 'trough' : 'drawing' : 'clock';
  s.who = upstairs(id) ? 'glitter' : 'coffee'; held = null; clearRing(); ringOn = id; draw(); SND.tap();
  say(STARE[id] ? 'g:Snax is staring very hard at something.' : upstairs('cuddlez') ? 'g:Both cats are staring at the floor. It must be something near you.' : 'c:Cuddlez is staring very hard at something.'); stare(id);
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
makeHeroes(); draw(); fit(); soundLabel();
if (JSON.stringify(s) === JSON.stringify(fresh())) intro(); else say(s.done ? 'c:The clock is running and the door is open.' : 'g:Right. Where were we?');
