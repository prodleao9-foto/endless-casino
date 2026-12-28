import * as T from '../three.js';
import { Game } from './base.js';
import { Builder, C, MAT, plane, texture, toon, tween, ease, wait } from '../build.js';
import { chase } from '../fx.js';
import { reelTexture, paintReel, symbol, fit, CELL } from '../art.js';
import { SLOTS, buildReels, windowAt, scoreSlot, spinStops, pairReel, SYMBOL_NAMES, LINES } from '../rules.js';
import { S, mod, money, CONFIG, on, settings } from '../state.js';
import { sfx } from '../audio.js';
import { ui } from '../ui.js';
const LOOK = {
  fruit: { a: 0xc4222f, b: 0xf2b43a, c: 0x7a1424, ink: '#c4222f', bg: '#ffe2a0' }, neon: { a: 0x2450d8, b: 0xff4f86, c: 0x171f6a, ink: '#ff4f86', bg: '#141a66' },
  comet: { a: 0x0f9a5c, b: 0xffc23d, c: 0x085234, ink: '#ffc23d', bg: '#085234' }, vault: { a: 0x6a34a8, b: 0xe0a02f, c: 0x331a58, ink: '#ffd36b', bg: '#331a58' },
};
let cells, stx; const streaks = () => { stx ||= texture(64, 128, g => { for (let i = 0; i < 46; i++) { g.fillStyle = ['rgba(255,244,214,.55)', 'rgba(210,43,53,.5)', 'rgba(255,194,61,.5)', 'rgba(60,20,50,.35)'][i % 4]; g.fillRect(i * 37 % 64, i * 53 % 128 - 20, 3 + i % 5, 40 + i % 40); } }, { repeat: true }); const c = stx.clone(); c.needsUpdate = true; return c; };
const share = {}, ARC = 40 * Math.PI / 180, RAD = .3, WY = 1.25;
function assets(type) {
  return share[type] ||= (() => {
    const reels = buildReels(type), tex = reels.map(reelTexture), L = LOOK[type], b = new Builder(), ba = new Builder({ grad: 0, ph: 1 }), bb = ba, tp = new Builder(), top = { fruit: [0, 2.3, 0], neon: [0, 2, 0], comet: [.1, 2.34, -.1], vault: [0, 2.34, -.08] }[type];
    // cabinet
    b.box(1.02, .84, .66, 0, .42, -.02, L.c); b.box(.9, .5, .03, 0, .46, .32, L.a); b.shape(s => { for (let i = 0; i < 16; i++) { const r = i % 2 ? .1 : .2, a = i * Math.PI / 8; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } }, .02, 0, .47, .335, L.b); b.box(1.06, .08, .72, 0, .04, 0, C.ink);
    b.box(1.04, .1, .34, 0, .88, .36, L.a, { rx: .18 }); b.box(1.06, .03, .03, 0, .85, .53, C.gold); b.box(.5, .07, .16, 0, .7, .4, C.steel); b.box(.44, .02, .12, 0, .74, .41, C.ink); // deck and coin tray
    for (const x of [-.45, .45]) b.box(.12, .56, .66, x, WY, 0, L.a); b.box(1.02, .62, .1, 0, WY, -.33, L.c); b.box(1.02, .13, .66, 0, 1.56, 0, L.a); b.box(1.02, .07, .66, 0, .965, 0, L.a);
    b.box(.8, .025, .03, 0, .995, .34, C.gold); b.box(.8, .025, .03, 0, 1.505, .34, C.gold); for (const x of [-.395, .395]) b.box(.025, .53, .03, x, WY, .34, C.gold); for (const x of [-.13, .13]) b.box(.018, .5, .02, x, WY, .32, C.black);
    for (const s of [-1, 1]) b.shape(q => { q.moveTo(0, .025); q.lineTo(s * -.05, 0); q.lineTo(0, -.025); }, .02, s * .4, WY, .345, C.red);
    b.box(1.02, .5, .5, 0, 1.87, -.08, L.a); b.box(.94, .44, .02, 0, 1.86, .175, C.gold);
    if (type === 'fruit') { b.cyl(.5, .5, .12, 0, 2.12, -.08, L.a, { rx: Math.PI / 2, seg: 30 }); for (const [x, y] of [[-.11, 0], [.11, .03]]) tp.sph(.1, x, y, .04, C.red); tp.tor(.12, .012, .02, .12, .02, 0x3f7a2a, { arc: 2.4, rz: .3 }); }
    if (type === 'neon') { b.box(.9, .1, .3, 0, 2.17, -.08, L.c); ba.tor(.32, .018, 0, 2.2, -.02, 0xff4f86, { arc: Math.PI }); bb.tor(.24, .018, 0, 2.2, -.02, 0x32e0d0, { arc: Math.PI }); ba.tor(.16, .018, 0, 2.2, -.02, 0xffc23d, { arc: Math.PI }); }
    if (type === 'comet') { tp.shape(s => { for (let i = 0; i < 10; i++) { const r = i % 2 ? .12 : .26, a = i * Math.PI / 5 + Math.PI / 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } }, .08, 0, 0, 0, L.b, { bevel: .015 }); for (const [r, y] of [[.05, .1], [.035, 0], [.045, -.1]]) b.cyl(r, .005, .5, -.2, 2.3 + y, -.05, y ? C.red : 0xf08030, { rz: 1.4 }); }
    if (type === 'vault') { b.cyl(.3, .3, .14, 0, 2.34, -.08, C.steel, { rx: Math.PI / 2, seg: 32 }); b.tor(.3, .03, 0, 2.34, .0, C.gold); for (let i = 0; i < 3; i++) tp.box(.4, .03, .03, 0, 0, .11, C.gold, { rz: i * Math.PI / 3 }); tp.sph(.05, 0, 0, .12, C.gold); b.box(.9, .1, .3, 0, 2.12, -.08, L.c); }
    for (let i = 0; i < 9; i++) { const y = 1.64 + i * .055; (i % 2 ? ba : bb).sph(.015, -.49, y, .18, 0xffe9a8); (i % 2 ? bb : ba).sph(.015, .49, y, .18, 0xffe9a8); } for (let i = 0; i < 15; i++) { (i % 2 ? ba : bb).sph(.014, -.43 + i * .0614, 1.595, .345, 0xffe9a8); }
    const lever = new Builder(); lever.cyl(.018, .024, .42, 0, .21, 0, C.steel, { seg: 12 }); lever.sph(.055, 0, .45, 0, L.b);
    const hub = new Builder(); hub.cyl(.07, .07, .07, 0, 0, 0, C.steel, { rz: Math.PI / 2 });
    const btn = new Builder(); btn.cyl(.06, .068, .035, 0, 0, 0, C.red); 
    return { reels, tex, L, cab: b.geometry(), ba: ba.geometry(), top: tp.pos.length ? tp.geometry() : null, at: top, lever: lever.geometry(), hub: hub.geometry(), btn: btn.geometry(), pay: texture(768, 360, g => payArt(g, type)), idle: texture(512, 96, g => screen(g, L, SLOTS[type].name, '')), shade: texture(8, 128, g => { const r = g.createLinearGradient(0, 0, 0, 128); r.addColorStop(0, 'rgba(20,5,12,.85)'); r.addColorStop(.3, 'rgba(20,5,12,0)'); r.addColorStop(.7, 'rgba(20,5,12,0)'); r.addColorStop(1, 'rgba(20,5,12,.75)'); g.fillStyle = r; g.fillRect(0, 0, 8, 128); }) };
  })();
}
let rg; const reelGeo = len => rg ||= (() => { // the front slice of a drum
  const p = [], uv = [], n = [], ix = [], K = 18, w = .118; for (let i = 0; i <= K; i++) { const a = (i / K - .5) * 3.4 * ARC, y = Math.sin(a) * RAD, z = Math.cos(a) * RAD; for (const s of [-1, 1]) { p.push(s * w, y, z); n.push(0, y / RAD, z / RAD); uv.push(s < 0 ? 0 : 1, a / ARC / len); } if (i < K) { const q = i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; })();
function payArt(g, type) {
  const L = LOOK[type], def = SLOTS[type], dark = type !== 'fruit'; g.fillStyle = L.bg; g.fillRect(0, 0, 768, 360); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = L.ink; fit(g, def.name, 384, 44, 720, 62, 'Shrikhand, Georgia');
  const rows = Object.entries(def.pays), extra = !def.pays.WWW && S && mod('wild') ? [['WWW', 100]] : [], all = rows.concat(extra).slice(0, 8), half = Math.ceil(all.length / 2);
  all.forEach(([k, v], i) => { const x = (i < half ? 0 : 384) + 26, y = 112 + (i % half) * (240 / half), z = Math.min(58, 220 / half); [...k].forEach((s, j) => symbol(g, s, x + 26 + j * z * 1.02, y, z)); g.textAlign = 'right'; g.fillStyle = dark ? '#fff1d0' : '#231820'; g.font = '46px "Bowlby One", Impact'; g.fillText(v === 'jackpot' ? '×' + (S?.jackpot || CONFIG.jackpot.base) : '×' + v, x + 336, y + 2); });
  g.lineWidth = 8; g.strokeStyle = '#160a10'; g.strokeRect(4, 4, 760, 352);
}
function screen(g, L, a, b) { g.fillStyle = '#1a0a10'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#ffb52e'; g.textBaseline = 'middle'; g.textAlign = b ? 'left' : 'center'; fit(g, a, b ? 20 : 256, 52, b ? 230 : 470, 50, '"Bowlby One", Impact'); if (b) { g.textAlign = 'right'; g.fillStyle = '#ff5a3c'; fit(g, b, 492, 52, 230, 50, '"Bowlby One", Impact'); } }
export function refreshSlots() { // upgrades can change the strips
  for (const t in share) { const s = share[t]; s.reels = buildReels(t, mod); s.tex.forEach((x, i) => { paintReel(x.g, s.reels[i]); x.needsUpdate = true; }); s.pay.redraw(g => payArt(g, t)); }
}
export const refreshJackpot = () => share.vault?.pay.redraw(g => payArt(g, 'vault'));
export class Slot extends Game {
  constructor(o) {
    super({ id: 'slots', name: SLOTS[o.type].name, r: 1.35, vip: o.type === 'vault', ...o }); this.front = 1.05; const A = this.A = assets(o.type), G = this.group;
    const cab = new T.Mesh(A.cab, MAT.paint); cab.castShadow = cab.receiveShadow = true; this.lights = chase(); this.lt = o.x * 3 + o.z; G.add(cab, new T.Mesh(A.ba, this.lights)); if (A.top) { this.top = new T.Mesh(A.top, MAT.paint); this.top.castShadow = true; this.top.position.set(...A.at); G.add(this.top); } this.spd = [0, 0, 0]; this.twirl = 0; this.idle = 3 + Math.random() * 9;
    this.reel = A.tex.map((t, i) => { const m = new T.MeshBasicMaterial({ map: t.clone(), color: 0xd8d0c4 }); m.map.needsUpdate = true; const r = new T.Mesh(reelGeo(20), m); r.position.set((i - 1) * .258, WY, 0); G.add(r); return { m, p: [3, 9, 15][i] + (o.x * 7 + o.z * 3 | 0) }; });
    this.src = A.tex; this.reel.forEach(r => this.place(r));
    const sh = plane(.8, .53, A.shade, { alpha: true, lit: false }); sh.position.set(0, WY, .325); G.add(sh);
    this.blur = [-1, 0, 1].map(i => { const m = plane(.23, .5, streaks(), { alpha: true, lit: false }); m.position.set(i * .258, WY, .318); m.visible = false; G.add(m); return m; });
    const pay = this.payS = plane(.9, .42, A.pay, { lit: false, glow: .8 }); pay.position.set(0, 1.86, .188); G.add(pay);
    this.scr = plane(.56, .105, A.idle, { lit: false, glow: 1.1 }); this.scr.position.set(0, 1.0 - .055, .5); this.scr.rotation.x = -.95; this.scr.position.set(-.18, .945, .385); G.add(this.scr);
    const hub = new T.Mesh(A.hub, MAT.paint); hub.position.set(.55, 1.12, .05); this.lever = new T.Group(); this.lever.position.set(.6, 1.12, .05); this.lever.rotation.x = -.12; const lv = new T.Mesh(A.lever, MAT.paint); lv.castShadow = true; this.lever.add(lv); this.lever.userData.hit = 'lever'; G.add(hub, this.lever);
    this.btn = new T.Mesh(A.btn, MAT.paint); this.btn.position.set(.3, .955, .38); this.btn.rotation.x = .18; G.add(this.btn);
    this.lines = [0, .21, -.21].map(y => this.line([[-.36, y], [.36, y]])).concat([this.line([[-.36, .21], [.36, -.21]]), this.line([[-.36, -.21], [.36, .21]])]);
  }
  line([[a, b], [c, d]]) { const L = Math.hypot(c - a, d - b), m = new T.Mesh(new T.BoxGeometry(L, .014, .004), new T.MeshBasicMaterial({ color: 0xffe04a })); m.position.set((a + c) / 2, WY + (b + d) / 2, .338); m.rotation.z = Math.atan2(d - b, c - a); m.visible = false; this.group.add(m); return m; }
  place(r) { const n = 20; r.m.map.offset.y = 1 - (((r.p % n) + n) % n + .5) / n; }
  coinAt() { return this.world(0, .78, .45); }
  view() { return { p: this.world(.03, 1.6, 1.6), l: this.world(.03, 1.44, .2), hw: .66, hh: .74 }; }
  enter() { this.reel.forEach((r, i) => { r.m.map.source = this.src[i].source; r.m.map.needsUpdate = true; }); this.own ||= texture(512, 96, () => { }); this.scr.material.map = this.own; this.scr.material.needsUpdate = true; this.say(); super.enter(); this.say(); }
  leave() { this.lines.forEach(l => l.visible = false); if (cells) cells.visible = false; this.scr.material.map = this.A.idle; }
  say(b) { this.own.redraw(g => screen(g, this.A.L, money(this.bet), b || 'PULL')); }
  onBet() { this.say(); }
  desc() { const d = SLOTS[this.type]; return { sub: d.blurb, bet: this.betRow(), buttons: this.busy ? [] : [{ t: this.goLabel('Pull the lever'), go: () => this.spin(), main: true }] }; }
  rules() {
    const d = SLOTS[this.type], w = mod('wild') && !d.pays.WWW ? { WWW: 100 } : {};
    return `<p>${d.blurb}</p><table>${Object.entries({ ...d.pays, ...w }).map(([k, v]) => `<tr><td>${[...k].map(s => SYMBOL_NAMES[s]).join(', ')}</td><td>${v === 'jackpot' ? S.jackpot + ' (growing)' : v}× ${d.lines > 1 ? 'line bet' : 'bet'}</td></tr>`).join('')}</table>` +
      `<p>Payouts include your stake, so 1× is your money back.${d.lines > 1 ? ' Each of the five lines carries a fifth of the bet. A lone 7 pays when it sits on the middle reel of a line.' : ''}${this.type === 'vault' ? ` The jackpot multiplier grows by ${CONFIG.jackpot.step} with every slot spin you make in the casino.` : ''} One pull uses one action.</p>`;
  }
  tap(hit) { if (hit('lever') || hit('btn')) this.spin(); }
  opts() { return { jackpot: S.jackpot, golden: S.event?.id === 'golden', lucky7: S.event?.id === 'lucky7', pair: mod('pair') }; }
  async spin() {
    if (this.busy) return; this.clamp(); const bet = this.bet; if (!this.take(bet)) { return; } this.lines.forEach(l => l.visible = false); if (cells) cells.visible = false; this.lights.set(1); this.refresh(); this.say('...');
    const reels = this.A.reels, o = this.opts(), stops = spinStops(reels); let first = stops.slice(), re = -1, win = windowAt(reels, stops), sc = scoreSlot(this.type, win, o);
    if (this.type === 'vault' && sc.total < 1) { re = pairReel(win.map(r => r[1])); if (re >= 0) { stops[re] = spinStops(reels)[re]; win = windowAt(reels, stops); sc = scoreSlot(this.type, win, o); } }
    const jack = sc.wins.some(w => w.jackpot), r = this.lock(bet, bet * sc.total); // result is saved before the show starts
    sfx('lever'); await tween(.22, k => { this.lever.rotation.x = -.12 + 1.35 * k; }, ease.in); tween(.5, k => { this.lever.rotation.x = 1.23 - 1.35 * k; }, ease.back); tween(.2, k => this.btn.position.y = .955 - Math.sin(k * Math.PI) * .02);
    await Promise.all(this.reel.map((q, i) => this.roll(q, first[i], 1 + i * .5, 2 + i)));
    if (re >= 0) { ui.burst('RE-SPIN!', 'Pair holds', 'win'); await wait(.45); sfx('latch'); await this.roll(this.reel[re], stops[re], 1.5, 3); }
    sc.wins.forEach(w => { this.lines[w.line].visible = true; }); this.lights.set(r.total > bet ? 2 : r.total ? 0 : 3); if (r.total > bet) this.twirl = 1; if (sc.wins.length) this.ringCells(win, sc.wins); setTimeout(() => !this.busy && this.lights.set(0), jack ? 6000 : 3200); this.say(r.total ? '+' + money(r.total) : '0');
    if (jack) S.jackpot = CONFIG.jackpot.base; const n = SLOTS[this.type].lines;
    this.pay(r, sc.wins.map(w => n > 1 ? `${w.combo}: ${+(w.pays).toFixed(1)} × ${money(bet / n)} line` : `${w.combo}: ${+(w.pays).toFixed(1)} × ${money(bet)}`), { jackpot: jack, title: sc.wins.length ? null : 'Nothing lined up' });
    refreshJackpot();
  }
  // Frames round exactly the symbols that paid.
  ringCells(win, wins) {
    cells ||= (() => { const g = new T.Group(), tx = texture(96, 96, c => { c.lineJoin = 'round'; for (const [w, s] of [[18, '#160a10'], [9, '#ffe04a']]) { c.lineWidth = w; c.strokeStyle = s; c.strokeRect(12, 12, 72, 72); } }); for (let i = 0; i < 9; i++) { const m = plane(.2, .175, tx, { alpha: true, lit: false, glow: 1.4 }); m.position.set((i % 3 - 1) * .258, WY + (1 - Math.floor(i / 3)) * -.185, .334); g.add(m); } return g; })();
    this.group.add(cells); cells.visible = true; const on = new Set();
    for (const w of wins) { const row = LINES[w.line], syms = row.map((y, x) => win[x][y]), n = {}; syms.forEach(s => n[s] = (n[s] || 0) + 1); const lucky = /^Lucky/.test(w.combo), one = /first reel/.test(w.combo) ? 0 : /middle/.test(w.combo) ? 1 : -1; syms.forEach((s, x) => { if (lucky ? s === '7' : one >= 0 ? x === one : /^Two cherries/.test(w.combo) ? s === 'C' : /pair/.test(w.combo) ? n[s] > 1 || s === 'W' : true) on.add(row[x] * 3 + x); }); }
    cells.children.forEach((m, i) => { m.visible = on.has(i); });
  }
  // Machines with a guest on them really play: same reels, same rules, somebody else's money.
  async demo() {
    this.demoing = true; const at = { v: Math.min(.4, .9 / (1 + this.far)), pan: this.side }, reels = this.A.reels, st = spinStops(reels), sc = scoreSlot(this.type, windowAt(reels, st), {});
    this.lights.set(1); const pl = this.player, g = pl && tween(.5, k => { pl.armR.rotation.x = pl.rest.r - Math.sin(k * Math.PI) * .9; }); tween(.7, k => { this.lever.rotation.x = -.12 + 1.2 * Math.sin(k * Math.PI); }); sfx('lever', 0, at); await g; await Promise.all(this.reel.map((q, i) => this.roll(q, st[i], .9 + i * .45, 2 + i, at)));
    this.lights.set(sc.total > 1 ? 2 : 3); if (sc.total > 1) { this.twirl = 1; sfx('sting', [this.type, 0], at); this.player?.react(sc.total >= 8 ? 'big' : 'win', 2); } await wait(2.6); this.lights.set(0); this.demoing = false;
  }
  update(dt) {
    this.lt += dt; const t = this.lt; this.twirl = Math.max(0, this.twirl - dt * .45); const k = this.twirl, m = this.top;
    if (m) { if (this.type === 'fruit') { m.rotation.z = Math.sin(t * 2.2) * (.08 + k * .3); m.scale.setScalar(1 + k * .25 * Math.abs(Math.sin(t * 9))); } else m.rotation.z = this.type === 'comet' ? t * .5 + k * k * 9 : Math.sin(t * .4) * .5 + k * k * 12; }
    for (let i = 0; i < 3; i++) { const b = this.blur[i], v = Math.min(1, this.spd[i] / 16); b.visible = v > .12; if (b.visible) { b.material.opacity = v * .8; b.material.map.offset.y = t * 3 % 1; } this.spd[i] *= Math.pow(.001, dt); }
    this.payS.material.color.setScalar(.85 + (settings.flash ? .16 * Math.sin(t * 1.8) + k * .5 * Math.abs(Math.sin(t * 6)) : .1));
    if (cells?.visible && cells.parent === this.group) cells.children.forEach(c => c.scale.setScalar(1 + .07 * Math.sin(t * 8)));
    if (this.taken) { const p = this.group.position, dx = p.x - ui.eye.x, dz = p.z - ui.eye.z; this.far = Math.hypot(dx, dz); if (!this.demoing && (this.idle -= dt) < 0) { this.idle = 5 + Math.random() * 9; if (this.far < 13) { this.side = (dx * Math.cos(ui.yaw || 0) - dz * Math.sin(ui.yaw || 0)) / Math.max(1, this.far); this.demo(); } } }
  }
  roll(q, stop, sec, turns, at) { const ri = this.reel.indexOf(q); const a = ((q.p % 20) + 20) % 20, end = stop - 20 * turns - (stop > a ? 0 : 0); q.p = a; let last = 0; return tween(sec, (k) => { const e = k < .92 ? ease.lin(k / .92) : 1; const s = k < .92 ? 1 - Math.pow(1 - e, 1.7) : 1; q.p = a + (end - a) * s + (k < .1 ? Math.sin(k / .1 * Math.PI) * .4 : 0); this.spd[ri] = Math.max(this.spd[ri], (1 - e) * 26); if (Math.abs(q.p - last) > 2.2) { last = q.p; sfx('reelTick', this.type, at); } this.place(q); }, ease.lin).then(() => { q.p = stop; this.place(q); this.spd[ri] = 0; sfx('reelStop', [this.type, ri], at); tween(.21, k => { q.p = stop - Math.sin(k * Math.PI * 2) * .2 * (1 - k); this.place(q); }, ease.lin); }); }
}
on('level', refreshSlots); on('bought', refreshSlots);
