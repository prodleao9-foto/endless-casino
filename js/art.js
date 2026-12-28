// Everything painted by hand in code: carpets, wallpaper, posters, neon, slot symbols, playing cards.
import * as T from './three.js';
import { texture, canvas } from './build.js';
import { RANKS } from './rules.js';
const INK = '#160a10', TAU = Math.PI * 2;
const R = (a, b) => a + Math.random() * (b - a);
export function ink(g, w = 5, fill, stroke = INK) { g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = stroke; if (fill) { g.fillStyle = fill; g.fill(); } g.stroke(); }
const poly = (g, p) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
export function star(g, x, y, R1, R2, n, rot = -Math.PI / 2) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? R2 : R1, a = rot + i * Math.PI / n; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); }
function rays(g, x, y, r, n, c, rot = 0) { g.fillStyle = c; for (let i = 0; i < n; i++) { const a = rot + i * TAU / n; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a, a + TAU / n / 2); g.fill(); } }
function grain(g, w, h, a = .05, n = 500) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,230,190'},${a * Math.random()})`; g.fillRect(R(0, w), R(0, h), R(2, 30), R(1, 4)); } }
export function fit(g, txt, x, y, max, size, font) { g.font = `${size}px ${font}`; const w = g.measureText(txt).width; if (w > max) g.font = `${size * max / w}px ${font}`; g.fillText(txt, x, y); }

export function makeTextures() {
  const tx = {};
  tx.carpet = texture(512, 512, (g, w) => { // seventies hexagon-in-hexagon weave
    g.fillStyle = '#6a1029'; g.fillRect(0, 0, w, w);
    const hex = (x, y, r, c, lw) => { g.beginPath(); for (let i = 0; i < 6; i++) g[i ? 'lineTo' : 'moveTo'](x + Math.cos(i * TAU / 6) * r, y + Math.sin(i * TAU / 6) * r * 1.1547 * .8660); g.closePath(); g.fillStyle = c; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = '#2c0713'; g.stroke(); } };
    for (let i = -1; i < 4; i++) for (let j = -1; j < 4; j++) { const x = i * w / 2, y = j * w / 2; for (const [ox, oy] of [[0, 0], [w / 4, w / 4]]) { hex(x + ox, y + oy, 158, '#7d1731', 7); hex(x + ox, y + oy, 118, '#4a0a1e', 5); hex(x + ox, y + oy, 84, '#b5702a', 5); hex(x + ox, y + oy, 56, '#7d1731', 5); hex(x + ox, y + oy, 24, '#d99b3c', 4); } }
    grain(g, w, w, .1, 1600);
  }, { repeat: true });
  tx.vip = texture(512, 512, (g, w) => { g.fillStyle = '#2b1238'; g.fillRect(0, 0, w, w); for (let i = 0; i <= 2; i++) for (let j = 0; j <= 4; j++) { const x = (i + (j % 2) / 2) * w / 2, y = j * w / 4; for (let k = 5; k > 0; k--) { g.beginPath(); g.arc(x, y + 64, k * 25, Math.PI, 0); g.closePath(); ink(g, 4, k % 2 ? '#4a1f5c' : '#c8922f', '#180820'); } } grain(g, w, w, .08, 1200); }, { repeat: true });
  tx.marble = texture(512, 512, (g, w) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#e8d3b4' : '#5b1a2a'; g.fillRect(i * 256, j * 256, 256, 256); g.strokeStyle = (i + j) % 2 ? 'rgba(150,100,60,.4)' : 'rgba(230,150,120,.25)'; for (let k = 0; k < 5; k++) { g.lineWidth = R(1, 4); g.beginPath(); let x = i * 256 + R(0, 256), y = j * 256; g.moveTo(x, y); for (let n = 0; n < 8; n++) { x = Math.max(i * 256, Math.min(i * 256 + 256, x + R(-40, 40))); y += 32; g.lineTo(x, y); } g.stroke(); } g.lineWidth = 6; g.strokeStyle = INK; g.strokeRect(i * 256, j * 256, 256, 256); } }, { repeat: true });
  const damask = (a, b, c, line) => texture(512, 512, (g, w) => { // damask with metallic ink
    g.fillStyle = a; g.fillRect(0, 0, w, w); g.fillStyle = b; for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 64, w);
    const m = (x, y) => { g.save(); g.translate(x, y); g.strokeStyle = line; g.fillStyle = c; g.lineWidth = 4; for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.beginPath(); g.moveTo(0, -82); g.bezierCurveTo(14, -58, 44, -52, 40, -28); g.bezierCurveTo(36, -8, 14, -14, 16, -28); g.moveTo(0, -30); g.bezierCurveTo(8, -4, 58, -16, 56, 18); g.bezierCurveTo(54, 40, 26, 36, 30, 18); g.moveTo(0, 74); g.bezierCurveTo(8, 50, 34, 56, 40, 40); g.stroke(); g.restore(); } g.beginPath(); g.moveTo(0, -74); g.quadraticCurveTo(22, 0, 0, 66); g.quadraticCurveTo(-22, 0, 0, -74); g.fill(); g.stroke(); circ(g, 0, 84, 6); g.fillStyle = line; g.fill(); g.restore(); };
    for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) { m(i * 256, j * 256); m(i * 256 + 128, j * 256 + 128); } grain(g, w, w, .08, 900);
  }, { repeat: true });
  tx.paper = damask('#74152c', '#651025', '#8c1f36', '#b8782c'); tx.paperTeal = damask('#0f4448', '#0b383d', '#17595a', '#b8883a'); tx.paperPlum = damask('#3b1a4a', '#31143f', '#50255f', '#c08a35'); tx.paperGreen = damask('#1c3f2e', '#163426', '#27533a', '#a87a32');
  tx.wood = texture(512, 512, (g, w) => {
    g.fillStyle = '#5e2c15'; g.fillRect(0, 0, w, w); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${Math.random() < .5 ? '30,10,5' : '170,90,40'},${R(.12, .4)})`; g.lineWidth = R(1, 5); let x = R(0, w); g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= w; y += 32) g.lineTo(x + Math.sin(y / 60 + x) * 5, y); g.stroke(); }
    for (let i = 0; i < 2; i++) { g.lineWidth = 8; g.strokeStyle = '#24100a'; g.strokeRect(i * 256, 0, 256, 512); g.lineWidth = 6; g.strokeRect(i * 256 + 34, 50, 188, 412); g.lineWidth = 4; g.strokeStyle = '#a5642e'; g.strokeRect(i * 256 + 42, 58, 172, 396); }
  }, { repeat: true });
  tx.ceil = texture(512, 512, (g, w) => { g.fillStyle = '#4b1a1c'; g.fillRect(0, 0, w, w); for (const [k, c] of [[0, '#2a0e10'], [26, '#8a5522'], [40, '#5a2020'], [110, '#451518']]) { g.fillStyle = c; g.fillRect(k, k, w - 2 * k, w - 2 * k); g.lineWidth = 5; g.strokeStyle = INK; g.strokeRect(k, k, w - 2 * k, w - 2 * k); } star(g, w / 2, w / 2, 110, 60, 8); ink(g, 6, '#c08a35'); circ(g, w / 2, w / 2, 40); ink(g, 5, '#7a2a28'); }, { repeat: true });
  tx.glow = texture(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.38)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  tx.shade = texture(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(20,4,12,.75)'); r.addColorStop(.6, 'rgba(20,4,12,.5)'); r.addColorStop(1, 'rgba(20,4,12,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  return tx;
}

/* ---------- signs ---------- */
export function neonTex(text, color, o = {}) {
  const w = o.w || 1024, h = o.h || 256;
  return texture(w, h, g => {
    g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
    const lines = text.split('\n'), size = (o.size || .62) * h / lines.length, f = o.font || 'Monoton, Impact';
    lines.forEach((l, i) => { const y = h * (i + .5) / lines.length + size * .04;
      g.shadowColor = color; g.shadowBlur = 38; g.fillStyle = color; fit(g, l, w / 2, y, w * .9, size, f); g.shadowBlur = 16; fit(g, l, w / 2, y, w * .9, size, f);
      g.shadowBlur = 0; g.globalAlpha = .75; g.fillStyle = '#fff3e0'; fit(g, l, w / 2, y, w * .9, size, f); g.globalAlpha = 1; });
    if (o.frame) { g.shadowColor = color; g.shadowBlur = 24; g.strokeStyle = color; g.lineWidth = 9; g.beginPath(); g.roundRect(20, 20, w - 40, h - 40, h * .25); g.stroke(); g.stroke(); }
  });
}
export function plaque(lines, o = {}) {
  const w = o.w || 512, h = o.h || 256;
  return texture(w, h, g => paintPlaque(g, w, h, lines, o));
}
export function paintPlaque(g, w, h, lines, o = {}) {
  g.fillStyle = o.bg || '#2a0c16'; g.fillRect(0, 0, w, h); g.lineWidth = 10; g.strokeStyle = o.rim || '#e0a02f'; g.strokeRect(12, 12, w - 24, h - 24); g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(2, 2, w - 4, h - 4); g.strokeRect(20, 20, w - 40, h - 40);
  g.textAlign = 'center'; g.textBaseline = 'middle'; const tot = lines.reduce((s, l) => s + (l.s || 40) * 1.2, 0); let y = (h - tot) / 2;
  for (const l of lines) { const s = l.s || 40; g.fillStyle = l.c || '#ffdf9a'; fit(g, l.t, w / 2, y + s * .62, w - 60, s, l.f || '"Barlow Condensed", Impact'); y += s * 1.2; }
}
/* ---------- posters: original house advertising ---------- */
const head = (g, t, x, y, m, s, c, f = 'Shrikhand, Georgia') => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${s}px ${f}`; const w = g.measureText(t).width; if (w > m) g.font = `${s * m / w}px ${f}`; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = INK; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };
export const POSTERS = [
  g => { g.fillStyle = '#0d5c5c'; g.fillRect(0, 0, 384, 576); rays(g, 192, 250, 520, 14, '#13807a', .1); circ(g, 192, 235, 130); ink(g, 7, '#ffb52e'); // martini
    poly(g, [[92, 150], [292, 150], [198, 270]]); ink(g, 8, '#fbe9c4'); poly(g, [[116, 172], [268, 172], [196, 258]]); g.fillStyle = '#e8483f'; g.fill(); g.fillStyle = '#fbe9c4'; g.fillRect(187, 262, 18, 120); g.lineWidth = 7; g.strokeRect(187, 262, 18, 120); g.beginPath(); g.ellipse(196, 388, 66, 15, 0, 0, TAU); ink(g, 7, '#fbe9c4'); g.beginPath(); g.moveTo(236, 120); g.lineTo(176, 214); ink(g, 7); circ(g, 204, 172, 20); ink(g, 6, '#7c9a2d'); circ(g, 198, 168, 6); g.fillStyle = '#c62f2a'; g.fill(); head(g, 'The Lounge', 192, 462, 340, 66, '#ffd36b'); head(g, 'Stay for one more', 192, 524, 320, 32, '#fbe9c4'); },
  g => { g.fillStyle = '#c4222f'; g.fillRect(0, 0, 384, 576); rays(g, 192, 240, 560, 18, '#e2552f'); star(g, 192, 235, 172, 118, 16); ink(g, 8, '#ffcf45'); g.font = '260px Shrikhand, Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 22; g.lineJoin = 'round'; g.strokeStyle = INK; g.strokeText('7', 190, 245); g.fillStyle = '#fff1d0'; g.fillText('7', 190, 245); head(g, 'Lucky?', 192, 470, 330, 84, '#ffcf45'); head(g, 'Prove it at the slots', 192, 530, 330, 32, '#fff1d0'); },
  g => { g.fillStyle = '#f0c667'; g.fillRect(0, 0, 384, 576); circ(g, 192, 230, 160); g.fillStyle = '#e2662f'; g.fill(); circ(g, 192, 230, 122); g.fillStyle = '#c4222f'; g.fill(); // man in a hat
    poly(g, [[70, 420], [110, 330], [170, 306], [214, 306], [274, 330], [314, 420]]); ink(g, 8, '#231820'); poly(g, [[168, 306], [192, 372], [216, 306]]); ink(g, 6, '#fff1d0'); poly(g, [[184, 322], [200, 322], [204, 392], [192, 408], [180, 392]]); ink(g, 5, '#c4222f'); g.beginPath(); g.ellipse(192, 246, 50, 66, 0, 0, TAU); ink(g, 8, '#d79a6a'); g.beginPath(); g.ellipse(192, 206, 104, 22, -.06, 0, TAU); ink(g, 8, '#3a2530'); g.beginPath(); g.moveTo(134, 202); g.bezierCurveTo(136, 118, 176, 146, 192, 142); g.bezierCurveTo(212, 146, 246, 118, 250, 198); g.closePath(); ink(g, 8, '#3a2530'); g.fillStyle = '#c4222f'; g.fillRect(139, 180, 108, 17); g.fillStyle = INK; g.fillRect(148, 212, 88, 26); g.beginPath(); g.moveTo(204, 284); g.lineTo(258, 296); g.lineWidth = 12; g.strokeStyle = '#6b3318'; g.stroke(); head(g, 'Play it close', 192, 468, 350, 60, '#fff1d0'); head(g, 'Cards dealt all night', 192, 528, 320, 32, '#c4222f'); },
  g => { g.fillStyle = '#2b1550'; g.fillRect(0, 0, 384, 576); circ(g, 192, 200, 118); g.fillStyle = '#ff6a4d'; g.fill(); g.fillStyle = '#ffb347'; for (let i = 0; i < 6; i++) g.fillRect(70, 190 + i * 22, 244, 6 + i); g.fillStyle = '#12092a'; g.fillRect(0, 320, 384, 256); // car under palms
    for (const [x, s] of [[62, 1], [326, -1]]) { g.beginPath(); g.moveTo(x, 372); g.quadraticCurveTo(x + 14 * s, 230, x + 4 * s, 128); ink(g, 12, null, '#160a10'); for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(x + 4 * s, 128); const a = k / 7 * TAU; g.quadraticCurveTo(x + Math.cos(a) * 44, 98 + Math.sin(a) * 26, x + Math.cos(a) * 82, 138 + Math.sin(a) * 46); g.lineWidth = 13; g.strokeStyle = '#0f3d3a'; g.stroke(); } }
    g.beginPath(); g.moveTo(40, 392); g.lineTo(52, 350); g.lineTo(130, 342); g.lineTo(164, 304); g.lineTo(250, 304); g.lineTo(282, 342); g.lineTo(344, 352); g.lineTo(346, 392); g.closePath(); ink(g, 8, '#17a99c'); poly(g, [[146, 340], [172, 314], [204, 314], [204, 340]]); ink(g, 5, '#ffe2a8'); poly(g, [[212, 340], [212, 314], [246, 314], [266, 340]]); ink(g, 5, '#ffe2a8'); for (const x of [104, 286]) { circ(g, x, 392, 28); ink(g, 8, '#231820'); circ(g, x, 392, 11); ink(g, 5, '#ffe2a8'); } circ(g, 334, 366, 9); g.fillStyle = '#fff1a0'; g.fill(); head(g, 'Win tonight', 192, 470, 340, 66, '#ffb347'); head(g, 'Drive home in style', 192, 530, 320, 32, '#fff1d0'); },
  g => { g.fillStyle = '#126b46'; g.fillRect(0, 0, 384, 576); rays(g, 192, 230, 560, 12, '#1b8558'); // dice
    const die = (x, y, a, c, p) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.roundRect(-64, -64, 128, 128, 22); ink(g, 9, c); g.fillStyle = INK; for (const [u, v] of p) { circ(g, u * 34, v * 34, 12); g.fill(); } g.restore(); }; die(140, 196, -.3, '#fff1d0', [[-1, -1], [1, 1], [1, -1], [-1, 1], [0, 0]]); die(248, 292, .35, '#e8483f', [[-1, -1], [1, 1]]); head(g, 'Double or', 192, 448, 340, 62, '#ffcf45'); head(g, 'nothing', 192, 514, 330, 62, '#fff1d0'); },
  g => { g.fillStyle = '#e2662f'; g.fillRect(0, 0, 384, 576); g.fillStyle = '#7a1530'; g.fillRect(0, 398, 384, 178); circ(g, 192, 220, 160); ink(g, 10, '#6b3318'); for (let i = 0; i < 18; i++) { g.beginPath(); g.moveTo(192, 220); g.arc(192, 220, 138, i * TAU / 18, (i + 1) * TAU / 18); g.closePath(); ink(g, 4, i ? (i % 2 ? '#c4222f' : '#231820') : '#12724a'); } circ(g, 192, 220, 82); ink(g, 7, '#e0a02f'); star(g, 192, 220, 76, 26, 4); ink(g, 6, '#ffdf8f'); circ(g, 286, 136, 15); ink(g, 6, '#fff'); head(g, 'Round & round', 192, 458, 350, 58, '#ffcf45'); head(g, 'Roulette, centre floor', 192, 522, 320, 32, '#fff1d0'); },
];
export const poster = i => texture(384, 576, (g, w, h) => { POSTERS[i % POSTERS.length](g); grain(g, w, h, .1, 260); g.lineWidth = 16; g.strokeStyle = '#d99b3c'; g.strokeRect(8, 8, w - 16, h - 16); g.lineWidth = 5; g.strokeStyle = INK; g.strokeRect(18, 18, w - 36, h - 36); });

/* ---------- slot symbols, drawn in a 100-unit box ---------- */
export function symbol(g, s, x, y, size) {
  g.save(); g.translate(x, y); g.scale(size / 100, size / 100); const lw = 5;
  if (s === 'C') { g.beginPath(); g.moveTo(-18, 18); g.quadraticCurveTo(-8, -20, 22, -36); g.quadraticCurveTo(24, -6, 20, 14); ink(g, 6, null, '#2c5a1c'); g.beginPath(); g.ellipse(32, -32, 16, 8, .4, 0, TAU); ink(g, 4, '#4f9a2f'); for (const [a, b] of [[-20, 24], [20, 20]]) { circ(g, a, b, 19); ink(g, lw, '#d8202f'); circ(g, a - 6, b - 7, 5); g.fillStyle = '#ffd9d0'; g.fill(); } }
  if (s === 'L') { g.rotate(-.5); g.beginPath(); g.moveTo(-42, 0); g.quadraticCurveTo(-28, -28, 0, -28); g.quadraticCurveTo(28, -28, 42, 0); g.quadraticCurveTo(28, 28, 0, 28); g.quadraticCurveTo(-28, 28, -42, 0); ink(g, lw, '#ffd22e'); g.beginPath(); g.ellipse(-10, -12, 15, 6, -.3, 0, TAU); g.fillStyle = '#fff3a8'; g.fill(); }
  if (s === 'P') { g.beginPath(); g.moveTo(4, -26); g.lineTo(12, -42); ink(g, 6, null, '#4a2a12'); g.beginPath(); g.ellipse(0, 6, 29, 33, 0, 0, TAU); ink(g, lw, '#7a35a8'); g.beginPath(); g.moveTo(4, -24); g.quadraticCurveTo(-12, 0, 2, 34); ink(g, 3, null, '#451862'); g.beginPath(); g.ellipse(-13, -4, 6, 13, .3, 0, TAU); g.fillStyle = '#c79be4'; g.fill(); }
  if (s === 'B') { circ(g, 0, 30, 9); ink(g, lw, '#8a4a12'); g.beginPath(); g.moveTo(-36, 26); g.quadraticCurveTo(-24, 14, -24, -8); g.quadraticCurveTo(-22, -36, 0, -36); g.quadraticCurveTo(22, -36, 24, -8); g.quadraticCurveTo(24, 14, 36, 26); g.closePath(); ink(g, lw, '#f2ab27'); g.beginPath(); g.moveTo(-12, -20); g.quadraticCurveTo(-16, 0, -18, 12); ink(g, 5, null, '#ffe79a'); }
  if (s === 'R') { g.beginPath(); g.roundRect(-44, -20, 88, 40, 7); ink(g, lw, '#231820'); g.fillStyle = '#ffcf45'; g.font = '34px "Bowlby One", Impact'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BAR', 0, 2); }
  if (s === '7') { poly(g, [[-30, -38], [34, -38], [34, -22], [6, 40], [-20, 40], [6, -14], [-14, -14], [-18, -6], [-30, -6]]); ink(g, 6, '#e0232f'); poly(g, [[-24, -32], [27, -32], [27, -27], [-24, -27]]); g.fillStyle = '#ffb39a'; g.fill(); }
  if (s === 'W') { g.save(); g.rotate(-.6); for (const [k, c] of [[24, '#e8483f'], [15, '#ffb52e'], [7, '#fff3c0']]) { g.beginPath(); g.moveTo(46, -k * .2); g.quadraticCurveTo(20, -k, -18, -k); g.lineTo(-18, k); g.quadraticCurveTo(20, k, 46, k * .2); g.closePath(); ink(g, 3, c); } g.restore(); star(g, -16, 12, 30, 14, 5, -.4); ink(g, lw, '#ffd34a'); }
  if (s === 'V') { circ(g, 0, 0, 40); ink(g, 6, '#7f8b99'); circ(g, 0, 0, 30); ink(g, 4, '#b9c4cf'); for (let i = 0; i < 8; i++) { circ(g, Math.cos(i * TAU / 8) * 35, Math.sin(i * TAU / 8) * 35, 3); g.fillStyle = INK; g.fill(); } for (let i = 0; i < 3; i++) { const a = i * TAU / 6; g.beginPath(); g.moveTo(-Math.cos(a) * 24, -Math.sin(a) * 24); g.lineTo(Math.cos(a) * 24, Math.sin(a) * 24); g.lineWidth = 11; g.strokeStyle = INK; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#f2ab27'; g.stroke(); } circ(g, 0, 0, 10); ink(g, 4, '#f2ab27'); }
  if (s === 'K') { g.rotate(-.7); g.beginPath(); g.rect(-8, -6, 48, 12); g.rect(22, 4, 8, 15); g.rect(33, 4, 7, 11); ink(g, 8); g.fillStyle = '#e9b23c'; g.fill(); circ(g, -22, 0, 20); ink(g, lw, '#e9b23c'); circ(g, -22, 0, 8); ink(g, 4, '#fff1d0'); }
  if (s === 'D') { g.rotate(.25); g.beginPath(); g.roundRect(-31, -31, 62, 62, 11); ink(g, lw, '#17a99c'); g.fillStyle = '#fff3dc'; for (const [a, b] of [[-1, -1], [1, 1], [0, 0], [1, -1], [-1, 1]]) { circ(g, a * 17, b * 17, 6.5); g.fill(); } }
  g.restore();
}
export const CELL = 128;
export function reelTexture(reel) { return texture(CELL * 1.25, CELL * reel.length, g => paintReel(g, reel), { repeat: true }); }
export function paintReel(g, reel) {
  const w = CELL * 1.25; g.fillStyle = '#fdf0d3'; g.fillRect(0, 0, w, CELL * reel.length);
  reel.forEach((s, i) => { const y = (i + .5) * CELL; g.fillStyle = i % 2 ? '#f7e3bb' : '#fdf0d3'; g.fillRect(0, i * CELL, w, CELL); g.fillStyle = 'rgba(20,10,16,.35)'; g.fillRect(0, i * CELL - 1.5, w, 3); symbol(g, s, w / 2, y, 116); });
}

/* ---------- playing cards ---------- */
export function suitPath(g, s, x, y, k) {
  g.save(); g.translate(x, y); g.scale(k, k); g.beginPath();
  if (s === 0) { g.moveTo(0, -1); g.bezierCurveTo(.3, -.55, 1, -.25, .9, .3); g.bezierCurveTo(.8, .75, .25, .7, .1, .35); g.lineTo(.3, 1); g.lineTo(-.3, 1); g.lineTo(-.1, .35); g.bezierCurveTo(-.25, .7, -.8, .75, -.9, .3); g.bezierCurveTo(-1, -.25, -.3, -.55, 0, -1); }
  if (s === 1) { g.moveTo(0, .95); g.bezierCurveTo(-.35, .5, -1.05, .1, -.95, -.4); g.bezierCurveTo(-.85, -1, -.15, -.95, 0, -.4); g.bezierCurveTo(.15, -.95, .85, -1, .95, -.4); g.bezierCurveTo(1.05, .1, .35, .5, 0, .95); }
  if (s === 2) { g.moveTo(0, -1); g.quadraticCurveTo(.3, -.35, .75, 0); g.quadraticCurveTo(.3, .35, 0, 1); g.quadraticCurveTo(-.3, .35, -.75, 0); g.quadraticCurveTo(-.3, -.35, 0, -1); }
  if (s === 3) { for (const [a, b] of [[0, -.5], [-.52, .18], [.52, .18]]) { g.moveTo(a + .43, b); g.arc(a, b, .43, 0, TAU); } g.moveTo(0, -.2); g.lineTo(.3, 1); g.lineTo(-.3, 1); g.closePath(); }
  g.closePath(); g.restore();
}
const PIPS = { 1: [[0, 0]], 2: [[0, -1], [0, 1]], 3: [[0, -1], [0, 0], [0, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]], 6: [[-1, -1], [1, -1], [-1, 1], [1, 1], [-1, 0], [1, 0]], 7: [[-1, -1], [1, -1], [-1, 1], [1, 1], [-1, 0], [1, 0], [0, -.5]], 8: [[-1, -1], [1, -1], [-1, 1], [1, 1], [-1, 0], [1, 0], [0, -.5], [0, .5]], 9: [[-1, -1], [1, -1], [-1, 1], [1, 1], [-1, -.33], [1, -.33], [-1, .33], [1, .33], [0, 0]], 10: [[-1, -1], [1, -1], [-1, 1], [1, 1], [-1, -.33], [1, -.33], [-1, .33], [1, .33], [0, -.66], [0, .66]] };
const cardCache = {};
export function cardFace(c) {
  return cardCache[c.r + '-' + c.s] ||= texture(200, 280, (g, w, h) => {
    const red = c.s === 1 || c.s === 2, k = red ? '#cf1f2e' : '#1d1219';
    g.fillStyle = '#fff6e2'; g.fillRect(0, 0, w, h); g.lineWidth = 7; g.strokeStyle = INK; g.strokeRect(3, 3, w - 6, h - 6);
    const corner = () => { g.fillStyle = k; g.font = '56px "Bowlby One", Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; const t = RANKS[c.r]; g.save(); g.translate(35, 38); if (t === '10') g.scale(.66, 1); g.fillText(t, 0, 0); g.restore(); suitPath(g, c.s, 35, 84, 16); g.fill(); };
    corner(); g.save(); g.translate(w, h); g.rotate(Math.PI); corner(); g.restore();
    if (c.r < 10) { const n = c.r + 1; for (const [a, b] of PIPS[n]) { g.save(); g.translate(w / 2 + a * 27 + (n > 1 ? 0 : 0), h / 2 + b * 82); if (b > 0) g.rotate(Math.PI); suitPath(g, c.s, 0, 0, n === 1 ? 52 : 18); ink(g, n === 1 ? 5 : 0.1, k, n === 1 ? INK : k); g.restore(); } }
    else face(g, c, k, w, h);
  });
}
function face(g, c, k, w, h) { // jack: gangster in a cap, queen: lounge singer, king: the boss
  g.save(); g.beginPath(); g.rect(56, 34, w - 112, h - 68); g.fillStyle = red(c) ? '#f3b63f' : '#17a99c'; g.fill(); g.clip(); const x = w / 2; rays(g, x, 120, 200, 10, 'rgba(255,255,255,.25)');
  poly(g, [[x - 60, h], [x - 44, 196], [x, 176], [x + 44, 196], [x + 60, h]]); ink(g, 5, c.r === 11 ? '#c4222f' : '#2a1a26'); if (c.r !== 11) { poly(g, [[x - 13, 182], [x, 222], [x + 13, 182]]); ink(g, 4, '#fff6e2'); }
  if (c.r === 11) { g.beginPath(); g.ellipse(x, 120, 46, 60, 0, 0, TAU); ink(g, 5, '#7a2a14'); }
  g.beginPath(); g.ellipse(x, 132, 27, 38, 0, 0, TAU); ink(g, 5, '#eab98a'); g.fillStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * 11, 126, 4, 5, 0, 0, TAU); g.fill(); g.fillRect(x + s * 11 - 7, 114, 14, 4); }
  if (c.r === 10) { g.beginPath(); g.ellipse(x, 104, 38, 11, 0, 0, TAU); ink(g, 5, '#5a3a2a'); g.beginPath(); g.arc(x, 102, 29, Math.PI, 0); ink(g, 5, '#5a3a2a'); }
  if (c.r === 11) { g.beginPath(); g.ellipse(x, 154, 8, 4, 0, 0, TAU); g.fillStyle = '#c4222f'; g.fill(); }
  if (c.r === 12) { g.fillRect(x - 13, 144, 26, 7); poly(g, [[x - 32, 104], [x - 34, 64], [x - 15, 84], [x, 56], [x + 15, 84], [x + 34, 64], [x + 32, 104]]); ink(g, 5, '#ffd34a'); }
  g.restore(); g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(56, 34, w - 112, h - 68); suitPath(g, c.s, w - 76, 58, 13); ink(g, 3, k, '#fff6e2');
}
const red = c => c.s === 1 || c.s === 2;
let back; export const cardBack = () => back ||= texture(200, 280, (g, w, h) => { g.fillStyle = '#fff6e2'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a1a34'; g.fillRect(14, 14, w - 28, h - 28); g.save(); g.beginPath(); g.rect(14, 14, w - 28, h - 28); g.clip(); for (let i = -2; i < 7; i++) for (let j = -2; j < 9; j++) { poly(g, [[i * 40 + (j % 2) * 20, j * 40 - 16], [i * 40 + (j % 2) * 20 + 14, j * 40], [i * 40 + (j % 2) * 20, j * 40 + 16], [i * 40 + (j % 2) * 20 - 14, j * 40]]); g.fillStyle = '#d99b3c'; g.fill(); } g.restore(); circ(g, w / 2, h / 2, 40); ink(g, 6, '#231820'); suitPath(g, 0, w / 2, h / 2, 24); g.fillStyle = '#ffd36b'; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.strokeRect(3, 3, w - 6, h - 6); g.lineWidth = 4; g.strokeRect(14, 14, w - 28, h - 28); });

/* ---------- upgrade icons for the printed cards ---------- */
export function icon(name, size = 120) {
  const c = canvas(size, size), g = c.getContext('2d'); g.scale(size / 100, size / 100); g.translate(50, 50);
  const P = '#ffd34a', Rr = '#d8202f', W = '#fff3dc', K = '#231820', Tt = '#17a99c'; const rr = (x, y, w, h, r, f, l = 5) => { g.beginPath(); g.roundRect(x, y, w, h, r); ink(g, l, f); };
  const seg = (a, l = 6, s = INK) => { g.beginPath(); a.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); ink(g, l, null, s); };
  const f = {
    clock: () => { circ(g, 0, 0, 36); ink(g, 6, W); seg([[0, -22], [0, 0], [16, 10]], 7, Rr); for (let i = 0; i < 12; i++) { circ(g, Math.cos(i * TAU / 12) * 29, Math.sin(i * TAU / 12) * 29, 2); g.fillStyle = INK; g.fill(); } },
    hand: () => { rr(-44, -10, 34, 26, 5, K); rr(10, -10, 34, 26, 5, Rr); g.beginPath(); g.ellipse(0, 3, 24, 15, 0, 0, TAU); ink(g, 5, '#eab98a'); seg([[-6, -8], [6, 2]], 4); seg([[2, -9], [12, 0]], 4); },
    cut: () => { rr(-34, -36, 60, 72, 4, W); for (let i = 0; i < 4; i++) seg([[-22, -22 + i * 12], [i % 2 ? 6 : 14, -22 + i * 12]], 3); seg([[-10, 34], [38, -20]], 8, Rr); },
    chip: () => { for (const y of [22, 8, -6]) { g.beginPath(); g.ellipse(0, y, 36, 17, 0, 0, TAU); ink(g, 5, y === 8 ? W : Rr); } g.beginPath(); g.ellipse(0, -6, 20, 9, 0, 0, TAU); ink(g, 4, P); },
    coin: () => { circ(g, 0, 0, 36); ink(g, 6, P); circ(g, 0, 0, 27); ink(g, 3); g.fillStyle = INK; g.font = '44px "Bowlby One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 0, 3); },
    fire: () => { g.beginPath(); g.moveTo(0, 38); g.bezierCurveTo(-44, 34, -30, -8, -12, -14); g.bezierCurveTo(-10, -30, 0, -36, 6, -44); g.bezierCurveTo(10, -18, 40, -6, 30, 18); g.bezierCurveTo(26, 34, 12, 38, 0, 38); ink(g, 6, '#e8582a'); g.beginPath(); g.moveTo(0, 34); g.bezierCurveTo(-20, 28, -14, 8, 2, -8); g.bezierCurveTo(6, 8, 22, 14, 14, 28); g.closePath(); g.fillStyle = P; g.fill(); },
    glass: () => { poly(g, [[-36, -34], [36, -34], [0, 6]]); ink(g, 5, W); poly(g, [[-24, -26], [24, -26], [0, 0]]); g.fillStyle = Rr; g.fill(); seg([[0, 6], [0, 34]]); seg([[-18, 36], [18, 36]], 7); circ(g, 8, -24, 8); ink(g, 4, '#7c9a2d'); },
    dog: () => { g.beginPath(); g.ellipse(0, 6, 28, 30, 0, 0, TAU); ink(g, 5, '#c58a4a'); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 28, -6, 10, 24, s * -.3, 0, TAU); ink(g, 5, '#6b3318'); circ(g, s * 11, 0, 4); g.fillStyle = INK; g.fill(); } g.beginPath(); g.ellipse(0, 16, 9, 7, 0, 0, TAU); g.fill(); seg([[-10, 26], [0, 30], [10, 26]], 4); },
    umbrella: () => { seg([[0, -34], [0, 28], [10, 36], [18, 28]]); g.beginPath(); g.arc(0, 0, 40, Math.PI, 0); g.quadraticCurveTo(30, -12, 20, 0); g.quadraticCurveTo(10, -12, 0, 0); g.quadraticCurveTo(-10, -12, -20, 0); g.quadraticCurveTo(-30, -12, -40, 0); ink(g, 5, Rr); },
    mask: () => { g.beginPath(); g.moveTo(-42, -14); g.quadraticCurveTo(0, -30, 42, -14); g.quadraticCurveTo(38, 24, 14, 16); g.quadraticCurveTo(0, 4, -14, 16); g.quadraticCurveTo(-38, 24, -42, -14); ink(g, 5, Tt); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 19, -4, 10, 6, s * .2, 0, TAU); ink(g, 4, W); } },
    case: () => { rr(-14, -32, 28, 18, 5, null, 6); rr(-40, -20, 80, 52, 6, '#8a4a22'); seg([[-40, 4], [40, 4]], 4); rr(-7, -2, 14, 12, 2, P, 4); },
    key: () => symbol(g, 'K', 0, 0, 100), comet: () => symbol(g, 'W', 0, 0, 100), seven: () => symbol(g, '7', 0, 0, 100),
    slot: () => { rr(-34, -38, 60, 76, 8, Rr); rr(-26, -22, 44, 24, 3, W); for (const x of [-12, 4]) seg([[x, -22], [x, 2]], 3); seg([[30, 6], [38, 6], [38, -24]]); circ(g, 38, -28, 7); ink(g, 4, P); rr(-20, 14, 32, 12, 4, K); },
    pair: () => { for (const [x, a] of [[-14, -.2], [14, .2]]) { g.save(); g.translate(x, 0); g.rotate(a); rr(-20, -30, 40, 60, 5, W); suitPath(g, 1, 0, 0, 12); g.fillStyle = Rr; g.fill(); g.restore(); } },
    lever: () => { rr(-30, 20, 60, 18, 5, K); seg([[0, 20], [16, -20]], 9); circ(g, 18, -26, 13); ink(g, 5, Rr); },
    zero: () => { circ(g, 0, 0, 38); ink(g, 6, '#12824f'); g.beginPath(); g.ellipse(0, 0, 14, 21, 0, 0, TAU); ink(g, 9, null, W); },
    target: () => { for (const [r, f2] of [[38, Rr], [26, W], [14, Rr]]) { circ(g, 0, 0, r); ink(g, 5, f2); } seg([[0, 0], [34, -34]], 6); },
    house: () => { rr(-26, -6, 52, 40, 2, W); poly(g, [[-38, -4], [0, -38], [38, -4]]); ink(g, 5, Rr); rr(-8, 10, 16, 24, 1, '#6b3318', 4); },
    tie: () => { poly(g, [[-10, -40], [10, -40], [7, -24], [-7, -24]]); ink(g, 5, Rr); poly(g, [[-7, -24], [7, -24], [18, 24], [0, 42], [-18, 24]]); ink(g, 5, Rr); seg([[-10, -4], [6, -14]], 4, P); seg([[-14, 14], [11, 0]], 4, P); },
    ace: () => { rr(-27, -38, 54, 76, 6, W); suitPath(g, 0, 0, 0, 22); g.fillStyle = INK; g.fill(); },
    feather: () => { g.rotate(.6); g.beginPath(); g.moveTo(0, 40); g.quadraticCurveTo(-26, 0, 0, -42); g.quadraticCurveTo(26, 0, 0, 40); ink(g, 5, Tt); seg([[0, 44], [0, -30]], 4); },
    five: () => { for (let i = 0; i < 5; i++) { g.save(); g.translate(0, 34); g.rotate((i - 2) * .3); rr(-13, -72, 26, 42, 4, i % 2 ? W : P, 4); g.restore(); } },
    net: () => { seg([[-40, -20], [40, -20]], 7, Rr); for (let i = -3; i <= 3; i++) { seg([[i * 12, -20], [i * 7 + 8, 28]], 3); seg([[i * 12, -20], [i * 7 - 8, 28]], 3); } seg([[-26, 28], [26, 28]], 5); },
    link: () => { for (const x of [-14, 14]) { g.beginPath(); g.ellipse(x, 0, 24, 15, 0, 0, TAU); g.lineWidth = 15; g.strokeStyle = INK; g.stroke(); g.lineWidth = 7; g.strokeStyle = P; g.stroke(); } },
    eye: () => { g.beginPath(); g.moveTo(-42, 0); g.quadraticCurveTo(0, -38, 42, 0); g.quadraticCurveTo(0, 38, -42, 0); ink(g, 6, W); circ(g, 0, 0, 16); ink(g, 5, Tt); circ(g, 0, 0, 7); g.fillStyle = INK; g.fill(); },
    wheel: () => { for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 37, i * TAU / 8, (i + 1) * TAU / 8); g.closePath(); ink(g, 4, [Rr, W, Tt, P][i % 4]); } circ(g, 0, 0, 9); ink(g, 4, K); },
    peg: () => { circ(g, 0, 8, 28); ink(g, 5, Rr); circ(g, -9, 0, 7); g.fillStyle = '#ffb39a'; g.fill(); rr(-8, -44, 16, 26, 3, P); },
    // skill tree
    dice: () => symbol(g, 'D', 0, 0, 100),
    clover: () => { seg([[2, 8], [12, 42]], 8); seg([[2, 8], [12, 42]], 3, '#2f9a4c'); for (let i = 0; i < 4; i++) { g.save(); g.translate(0, -6); g.rotate(i * TAU / 4 + TAU / 8); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-30, -12, -18, -40, 0, -28); g.bezierCurveTo(18, -40, 30, -12, 0, 0); ink(g, 5, '#2f9a4c'); g.restore(); } },
    horseshoe: () => { g.beginPath(); g.arc(0, -4, 28, Math.PI * .8, Math.PI * .2); g.lineTo(20, 34); g.moveTo(-23, 12); g.lineTo(-20, 34); for (const [w, c] of [[24, INK], [14, P]]) ink(g, w, null, c); for (const a of [-2.7, -2, -1.15, -.45]) { circ(g, Math.cos(a) * 28, -4 + Math.sin(a) * 28, 3); g.fillStyle = INK; g.fill(); } },
    crown: () => { poly(g, [[-36, 26], [-42, -18], [-20, 2], [0, -34], [20, 2], [42, -18], [36, 26]]); ink(g, 6, P); rr(-36, 20, 72, 14, 3, Rr); for (const [x, y] of [[-42, -20], [0, -36], [42, -20]]) { circ(g, x, y, 6); ink(g, 4, Rr); } },
    envelope: () => { rr(-18, -36, 40, 40, 2, '#7fb58a', 4); rr(-12, -30, 28, 6, 1, W, 3); rr(-42, -18, 84, 54, 4, W); seg([[-40, -16], [0, 14], [40, -16]], 5); circ(g, 0, 14, 9); ink(g, 4, Rr); },
    ledger: () => { rr(-32, -38, 64, 76, 5, '#8a1c2e'); rr(-20, -38, 52, 76, 3, W); for (let i = 0; i < 5; i++) seg([[-10, -22 + i * 12], [i % 2 ? 14 : 22, -22 + i * 12]], 3); seg([[-32, -20], [-22, -20]], 5, P); seg([[-32, 20], [-22, 20]], 5, P); },
    tag: () => { g.rotate(-.5); poly(g, [[-40, 0], [-20, -24], [38, -24], [38, 24], [-20, 24]]); ink(g, 6, P); circ(g, -20, 0, 6); ink(g, 4, W); g.fillStyle = INK; g.font = '34px "Bowlby One", Impact'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('%', 12, 2); },
    safe: () => { rr(-28, 30, 14, 12, 1, K); rr(14, 30, 14, 12, 1, K); rr(-38, -38, 76, 72, 6, '#6f7f8c'); rr(-28, -28, 56, 52, 4, '#9fb0bb', 4); for (let i = 0; i < 3; i++) { const a = i * TAU / 6; seg([[Math.cos(a) * 19, -2 + Math.sin(a) * 19], [-Math.cos(a) * 19, -2 - Math.sin(a) * 19]], 5); } circ(g, 0, -2, 11); ink(g, 5, P); },
    parachute: () => { for (const x of [-38, -14, 14, 38]) seg([[x, -8], [0, 28]], 3); g.beginPath(); g.moveTo(-42, -6); g.bezierCurveTo(-40, -54, 40, -54, 42, -6); g.quadraticCurveTo(28, -16, 14, -6); g.quadraticCurveTo(0, -16, -14, -6); g.quadraticCurveTo(-28, -16, -42, -6); ink(g, 6, P); g.beginPath(); g.moveTo(-14, -6); g.quadraticCurveTo(-14, -34, 0, -41); g.quadraticCurveTo(14, -34, 14, -6); g.quadraticCurveTo(0, -16, -14, -6); ink(g, 4, Rr); rr(-13, 22, 26, 20, 3, '#8a4a22'); },
    moon: () => { circ(g, 0, 0, 40); ink(g, 5, '#1d2c55'); g.beginPath(); g.arc(-2, 0, 27, -1.1, 1.1, true); g.quadraticCurveTo(-8, 0, 10.2, -24); ink(g, 5, P); for (const [x, y] of [[20, -14], [26, 8], [14, 6]]) { circ(g, x, y, 2.6); g.fillStyle = W; g.fill(); } },
    hourglass: () => { poly(g, [[-22, -32], [22, -32], [3, 0], [22, 32], [-22, 32], [-3, 0]]); ink(g, 5, W); poly(g, [[-12, -16], [12, -16], [0, 0]]); g.fillStyle = Rr; g.fill(); poly(g, [[-17, 29], [17, 29], [0, 10]]); g.fill(); rr(-30, -42, 60, 11, 3, '#8a4a22'); rr(-30, 31, 60, 11, 3, '#8a4a22'); },
    news: () => { g.rotate(-.12); rr(-34, -38, 68, 76, 2, W); g.fillStyle = INK; g.font = '19px "Bowlby One", Impact'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EXTRA', 0, -25); rr(-26, -12, 26, 24, 1, Rr, 3); for (let i = 0; i < 3; i++) seg([[8, -10 + i * 10], [26, -10 + i * 10]], 3); for (let i = 0; i < 2; i++) seg([[-24, 21 + i * 9], [26, 21 + i * 9]], 3); },
    lamp: () => { poly(g, [[-10, -20], [10, -20], [36, 34], [-36, 34]]); g.fillStyle = 'rgba(255,211,74,.55)'; g.fill(); rr(-6, -44, 12, 14, 2, K); poly(g, [[-12, -32], [12, -32], [32, -2], [-32, -2]]); ink(g, 6, '#12824f'); g.beginPath(); g.arc(0, -1, 13, 0, Math.PI); g.closePath(); ink(g, 5, P); },
    badge: () => { g.beginPath(); g.moveTo(0, -42); g.quadraticCurveTo(18, -28, 36, -30); g.quadraticCurveTo(40, 20, 0, 42); g.quadraticCurveTo(-40, 20, -36, -30); g.quadraticCurveTo(-18, -28, 0, -42); ink(g, 6, P); g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 9 : 20, a = i * TAU / 10 - TAU / 4; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, -2 + Math.sin(a) * r); } g.closePath(); ink(g, 4, Rr); },
    hat: () => { g.beginPath(); g.ellipse(0, 20, 45, 13, 0, 0, TAU); ink(g, 6, '#4a4050'); g.beginPath(); g.moveTo(-27, 16); g.quadraticCurveTo(-30, -30, -14, -32); g.quadraticCurveTo(0, -20, 14, -32); g.quadraticCurveTo(30, -30, 27, 16); g.quadraticCurveTo(0, 26, -27, 16); ink(g, 6, '#6a5c70'); g.beginPath(); g.moveTo(-28, 4); g.quadraticCurveTo(0, 14, 28, 4); g.lineTo(27, 16); g.quadraticCurveTo(0, 26, -27, 16); g.closePath(); ink(g, 4, Rr); },
  }; (f[name] || f.coin)(); return c;
}
