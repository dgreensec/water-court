// The two backgrounds, and everything Claude draws in code on top of them.
const PICTURES = { gallery: 'pictures/gallery.webp', court: 'pictures/court.webp' }; // both 3:2
const INK = '#17131f', GOLD = '#f2b04c', LIT = '#ffcf7a';

const backdrop = name => `<image href="${PICTURES[name]}" width="1200" height="800" preserveAspectRatio="xMidYMid slice"/>`;

// The star wall: one 400x400 design, cut into 16 tiles.
function starDesign() {
  const pt = (r, a) => { const t = a * Math.PI / 180; return [200 + r * Math.sin(t), 200 - r * Math.cos(t)].map(n => n.toFixed(1)).join(' '); };
  const star = (r1, r2, n, o = 0) => 'M' + Array.from({ length: n * 2 }, (_, i) => pt(i % 2 ? r2 : r1, o + i * 180 / n)).join('L') + 'Z';
  let corners = '';
  for (const [x, y] of [[0, 0], [400, 0], [0, 400], [400, 400]]) corners += `<circle cx="${x}" cy="${y}" r="112" fill="#7b2f55"/><circle cx="${x}" cy="${y}" r="74" fill="#d99a3d"/><circle cx="${x}" cy="${y}" r="38" fill="#24344f"/>`;
  return `<rect width="400" height="400" fill="#24344f"/>${corners}
  <path d="${star(205, 118, 8)}" fill="#2f7f86" stroke="#f0d9a8" stroke-width="9" stroke-linejoin="round"/>
  <path d="${star(150, 84, 8, 22.5)}" fill="#1f4f6a" stroke="#d99a3d" stroke-width="8" stroke-linejoin="round"/>
  <path d="${star(92, 50, 8)}" fill="#d99a3d" stroke="#f0d9a8" stroke-width="7" stroke-linejoin="round"/>
  <circle cx="200" cy="200" r="26" fill="#7b2f55" stroke="#f0d9a8" stroke-width="6"/>`;
}
const tileArt = (i) => `<svg viewBox="${i % 4 * 100} ${Math.floor(i / 4) * 100} 100 100" aria-hidden="true">${starDesign()}</svg>`;

const pic = (name, x, y, w, h) => `<image href="pictures/${name}.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
const cup = (x, y, s) => pic('cup', x - 11 * s, y - 11.5 * s, 22 * s, 23 * s);
function oldDrawing(small) {
  const cups = [0, 1, 2, 3, 4, 5].map(i => cup(72 + i % 3 * 74, 190 + Math.floor(i / 3) * 130, 2.8)).join('');
  const ticks = Array.from({ length: 12 }, (_, i) => `<path d="M0-74V-62" transform="translate(490 165) rotate(${i * 30})" stroke="#4b2d2a" stroke-width="6"/>`).join('');
  return `<rect width="600" height="450" rx="8" fill="#dcc096"/><path d="M0 60q40-30 30-60M600 380q-50 10-40 70" stroke="#a9855e" stroke-width="5" fill="none"/>
  <path d="M22 100V424H270V100" fill="#8fb6bd" fill-opacity=".55" stroke="#4b2d2a" stroke-width="8"/>${cups}
  ${pic('sandglass', 296, 190, 86, 132)}
  <path d="M270 400H412V300" fill="none" stroke="#38808c" stroke-width="12"/><path d="M394 304L412 272L430 304Z" fill="#38808c"/>
  <circle cx="490" cy="165" r="84" fill="#f0dfba" stroke="#4b2d2a" stroke-width="8"/><path d="M490 165V91A74 74 0 0 1 527 100.900Z" fill="#c4573f"/>${ticks}<path d="M490 165L521 111" stroke="#4b2d2a" stroke-width="8" stroke-linecap="round"/><circle cx="490" cy="165" r="9" fill="#4b2d2a"/>
  ${small ? '' : `<path d="M446 424V368Q446 330 494 322Q542 330 542 368V424Z" fill="#7a5a86" stroke="#4b2d2a" stroke-width="7"/><path d="M494 326V424" stroke="#4b2d2a" stroke-width="5"/>`}`;
}
// The pointer, with its square hole at 0,0.
const clockHand = (s = 1) => `<g transform="scale(${s})">${pic('pointer', -13, -91, 26, 103)}</g>`;

const ICON = {
  hand: `<g transform="translate(8 33) rotate(42) scale(.42)">${clockHand()}</g>`,
  rope: pic('rope-coil', 2, 1, 36, 38),
  bottle: pic('bottle', 13, 0, 14.5, 40),
  lunch: pic('lunch', 0, 1, 40, 38),
};
const lunchArt = pic('treats', 84, 700, 88, 70);
