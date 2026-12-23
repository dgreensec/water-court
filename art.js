// The two backgrounds, and everything Claude draws in code on top of them.
const PICTURES = { gallery: 'pictures/gallery.webp', court: 'pictures/court.webp' }; // both 3:2
const INK = '#17131f';

const backdrop = name => `<image href="${PICTURES[name]}" width="1200" height="800" preserveAspectRatio="xMidYMid slice"/>`;

// The star wall: one 400x400 picture, cut into 16 tiles.
const starDesign = () => '<image href="pictures/star.webp" width="400" height="400"/>';
const tileArt = (i) => `<svg viewBox="${i % 4 * 100} ${Math.floor(i / 4) * 100} 100 100" aria-hidden="true">${starDesign()}</svg>`;

const pic = (name, x, y, w, h) => `<image href="pictures/${name}.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
const cup = (x, y, s) => pic('cup', x - 11 * s, y - 11.5 * s, 22 * s, 23 * s);
// The old drawing, 3:2, at any width. Its corner is only there once it has been put back.
const page = (x, y, w) => pic('page', x, y, w, w / 1.5) + (trip.at === 'fixed' ? pic('page-corner', x + w * .70313, y + w * .35156, w * .29687, w * .3151) : '');
// The pointer, with its square hole at 0,0.
const clockHand = (s = 1) => `<g transform="scale(${s})">${pic('pointer', -13, -91, 26, 103)}</g>`;

const ICON = {
  hand: `<g transform="translate(8 33) rotate(42) scale(.42)">${clockHand()}</g>`,
  rope: pic('rope-coil', 2, 1, 36, 38),
  bottle: pic('bottle', 13, 0, 14.5, 40),
  lunch: pic('lunch', 0, 1, 40, 38),
  scrap: pic('scrap', 1, 4, 38, 32),
  bread: pic('bread', 0, 7, 40, 26),
  chips: pic('chips', 3, 0, 35, 39),
};
