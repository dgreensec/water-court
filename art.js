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

const cup = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-10-11H10L7 10Q0 14-7 10Z" fill="#d99a3d" stroke="${INK}" stroke-width="2.4"/>`;
function oldDrawing(small) {
  let cups = '';
  for (let r = 0; r < 12; r++) for (let c = 0; c < 10; c++) cups += cup(48 + c * 29, 92 + r * 27, .95);
  const ticks = Array.from({ length: 12 }, (_, i) => `<path d="M0-78V-66" transform="translate(478 205) rotate(${i * 30})" stroke="#4b2d2a" stroke-width="6"/>`).join('');
  return `<rect width="600" height="450" rx="8" fill="#dcc096"/><path d="M0 60q40-30 30-60M600 380q-50 10-40 70" stroke="#a9855e" stroke-width="5" fill="none"/>
  <path d="M22 62V424H336V62" fill="#8fb6bd" fill-opacity=".55" stroke="#4b2d2a" stroke-width="8"/>${cups}
  <path d="M336 400H400V360" fill="none" stroke="#38808c" stroke-width="12"/><path d="M382 366L400 336L418 366Z" fill="#38808c"/>
  <circle cx="478" cy="205" r="88" fill="#f0dfba" stroke="#4b2d2a" stroke-width="8"/><path d="M478 205V127A78 78 0 0 1 517 137.500Z" fill="#c4573f"/>${ticks}<circle cx="478" cy="205" r="9" fill="#4b2d2a"/>
  ${small ? '' : `<path d="M430 424V368Q430 330 478 322Q526 330 526 368V424Z" fill="#7a5a86" stroke="#4b2d2a" stroke-width="7"/><path d="M478 326V424" stroke="#4b2d2a" stroke-width="5"/>`}`;
}
const clockHand = (s = 1) => `<g transform="scale(${s})"><path d="M-7 12L-5-46H5L7 12Z" fill="${GOLD}" stroke="${INK}" stroke-width="4"/><path d="M-16-50A20 20 0 1 0 16-50A16 16 0 1 1-16-50Z" transform="translate(0 -16)" fill="${LIT}" stroke="${INK}" stroke-width="4"/></g>`;

const ICON = {
  hand: `<g transform="translate(20 28) scale(.42)">${clockHand()}</g>`,
  cat: '<image href="pictures/cuddlez-face.webp" width="40" height="40"/>',
  rope: `<g fill="none" stroke-linecap="round"><ellipse cx="20" cy="20" rx="10" ry="15" stroke="${INK}" stroke-width="10"/><ellipse cx="20" cy="20" rx="10" ry="15" stroke="#d9ae62" stroke-width="6"/><ellipse cx="20" cy="20" rx="10" ry="15" stroke="#8a642f" stroke-width="6" stroke-dasharray="1.500 6"/></g>`,
  bottle: `<path d="M13 14Q13 9 17 8V3H23V8Q27 9 27 14V36H13Z" fill="#c3c7cf" stroke="${INK}" stroke-width="2.500"/><path d="M17 14V32" stroke="#fff" stroke-width="3"/>`,
  lunch: `<path d="M5 26Q8 8 20 8Q33 9 35 26Z" fill="#e0a55a" stroke="${INK}" stroke-width="2.500"/><path d="M4 26H36L33 33H7Z" fill="#7cae62" stroke="${INK}" stroke-width="2.500"/><path d="M13 16l3-3M20 14l3-2M25 19l3-2" stroke="#fff1cf" stroke-width="2"/>`,
};
const lunchArt = `<g transform="translate(100 700) scale(1.700)">${ICON.lunch}</g>`;
