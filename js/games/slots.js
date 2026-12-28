import * as T from '../three.js';
import { Game } from './base.js';
import { Builder, C, MAT, plane, texture, toon, tween, ease, wait } from '../build.js';
import { bulbA, bulbB } from '../fx.js';
import { reelTexture, paintReel, symbol, fit, CELL } from '../art.js';
import { SLOTS, buildReels, windowAt, scoreSlot, spinStops, pairReel, SYMBOL_NAMES } from '../rules.js';
import { S, mod, money, CONFIG, on } from '../state.js';
import { sfx } from '../audio.js';
import { ui } from '../ui.js';
const LOOK = {
  fruit: { a: 0xc4222f, b: 0xf2b43a, c: 0x7a1424, ink: '#c4222f', bg: '#ffe2a0' }, neon: { a: 0x2a2f7a, b: 0xff4f86, c: 0x171b4a, ink: '#ff4f86', bg: '#1d1550' },
  comet: { a: 0x17877c, b: 0xffc23d, c: 0x0d4a48, ink: '#ffc23d', bg: '#0d4a48' }, vault: { a: 0x3c3f4c, b: 0xe0a02f, c: 0x22222c, ink: '#ffd36b', bg: '#2a1220' },
};
const share = {}, ARC = 40 * Math.PI / 180, RAD = .3, WY = 1.25;
function assets(type) {
  return share[type] ||= (() => {
    const reels = buildReels(type), tex = reels.map(reelTexture), L = LOOK[type], b = new Builder(), ba = new Builder({ grad: 0 }), bb = new Builder({ grad: 0 });
    // cabinet
    b.box(1.02, .84, .66, 0, .42, -.02, L.c); b.box(.9, .5, .03, 0, .46, .32, L.a); b.shape(s => { for (let i = 0; i < 16; i++) { const r = i % 2 ? .1 : .2, a = i * Math.PI / 8; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } }, .02, 0, .47, .335, L.b); b.box(1.06, .08, .72, 0, .04, 0, C.ink);
    b.box(1.04, .1, .34, 0, .88, .36, L.a, { rx: .18 }); b.box(1.06, .03, .03, 0, .85, .53, C.gold); b.box(.5, .07, .16, 0, .7, .4, C.steel); b.box(.44, .02, .12, 0, .74, .41, C.ink); // deck and coin tray
    for (const x of [-.45, .45]) b.box(.12, .56, .66, x, WY, 0, L.a); b.box(1.02, .62, .1, 0, WY, -.33, L.c); b.box(1.02, .13, .66, 0, 1.56, 0, L.a); b.box(1.02, .07, .66, 0, .965, 0, L.a);
    b.box(.8, .025, .03, 0, .995, .34, C.gold); b.box(.8, .025, .03, 0, 1.505, .34, C.gold); for (const x of [-.395, .395]) b.box(.025, .53, .03, x, WY, .34, C.gold); for (const x of [-.13, .13]) b.box(.018, .5, .02, x, WY, .32, C.black);
    for (const s of [-1, 1]) b.shape(q => { q.moveTo(0, .025); q.lineTo(s * -.05, 0); q.lineTo(0, -.025); }, .02, s * .4, WY, .345, C.red);
    b.box(1.02, .5, .5, 0, 1.87, -.08, L.a); b.box(.94, .44, .02, 0, 1.86, .175, C.gold);
    if (type === 'fruit') { b.cyl(.5, .5, .12, 0, 2.12, -.08, L.a, { rx: Math.PI / 2, seg: 30 }); for (const [x, y] of [[-.11, 2.3], [.11, 2.33]]) b.sph(.1, x, y, .04, C.red); b.tor(.12, .012, .02, 2.42, .02, 0x3f7a2a, { arc: 2.4, rz: .3 }); }
    if (type === 'neon') { b.box(.9, .1, .3, 0, 2.17, -.08, L.c); ba.tor(.32, .018, 0, 2.2, -.02, 0xff4f86, { arc: Math.PI }); bb.tor(.24, .018, 0, 2.2, -.02, 0x32e0d0, { arc: Math.PI }); ba.tor(.16, .018, 0, 2.2, -.02, 0xffc23d, { arc: Math.PI }); }
    if (type === 'comet') { b.shape(s => { for (let i = 0; i < 10; i++) { const r = i % 2 ? .12 : .26, a = i * Math.PI / 5 + Math.PI / 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } }, .08, .1, 2.34, -.1, L.b, { bevel: .015 }); for (const [r, y] of [[.05, .1], [.035, 0], [.045, -.1]]) b.cyl(r, .005, .5, -.2, 2.3 + y, -.05, y ? C.red : 0xf08030, { rz: 1.4 }); }
    if (type === 'vault') { b.cyl(.3, .3, .14, 0, 2.34, -.08, C.steel, { rx: Math.PI / 2, seg: 32 }); b.tor(.3, .03, 0, 2.34, .0, C.gold); for (let i = 0; i < 3; i++) b.box(.4, .03, .03, 0, 2.34, .03, C.gold, { rz: i * Math.PI / 3 }); b.sph(.05, 0, 2.34, .04, C.gold); b.box(.9, .1, .3, 0, 2.12, -.08, L.c); }
    for (let i = 0; i < 9; i++) { const y = 1.64 + i * .055; (i % 2 ? ba : bb).sph(.015, -.49, y, .18, 0xffe9a8); (i % 2 ? bb : ba).sph(.015, .49, y, .18, 0xffe9a8); } for (let i = 0; i < 15; i++) { (i % 2 ? ba : bb).sph(.014, -.43 + i * .0614, 1.595, .345, 0xffe9a8); }
    const lever = new Builder(); lever.cyl(.018, .024, .42, 0, .21, 0, C.steel, { seg: 12 }); lever.sph(.055, 0, .45, 0, L.b);
    const hub = new Builder(); hub.cyl(.07, .07, .07, 0, 0, 0, C.steel, { rz: Math.PI / 2 });
    const btn = new Builder(); btn.cyl(.06, .068, .035, 0, 0, 0, C.red); 
    return { reels, tex, L, cab: b.geometry(), ba: ba.geometry(), bb: bb.geometry(), lever: lever.geometry(), hub: hub.geometry(), btn: btn.geometry(), pay: texture(768, 360, g => payArt(g, type)), idle: texture(512, 96, g => screen(g, L, SLOTS[type].name, '')), shade: texture(8, 128, g => { const r = g.createLinearGradient(0, 0, 0, 128); r.addColorStop(0, 'rgba(20,5,12,.85)'); r.addColorStop(.3, 'rgba(20,5,12,0)'); r.addColorStop(.7, 'rgba(20,5,12,0)'); r.addColorStop(1, 'rgba(20,5,12,.75)'); g.fillStyle = r; g.fillRect(0, 0, 8, 128); }) };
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
    super({ id: 'slots', name: SLOTS[o.type].name, need: o.type === 'vault' ? null : o.type, r: 1.35, vip: o.type === 'vault', ...o }); this.front = 1.05; const A = this.A = assets(o.type), G = this.group;
    const cab = new T.Mesh(A.cab, MAT.paint); cab.castShadow = cab.receiveShadow = true; G.add(cab, new T.Mesh(A.ba, bulbA), new T.Mesh(A.bb, bulbB));
    this.reel = A.tex.map((t, i) => { const m = new T.MeshBasicMaterial({ map: t.clone(), color: 0xd8d0c4 }); m.map.needsUpdate = true; const r = new T.Mesh(reelGeo(20), m); r.position.set((i - 1) * .258, WY, 0); G.add(r); return { m, p: [3, 9, 15][i] + (o.x * 7 + o.z * 3 | 0) }; });
    this.src = A.tex; this.reel.forEach(r => this.place(r));
    const sh = plane(.8, .53, A.shade, { alpha: true, lit: false }); sh.position.set(0, WY, .325); G.add(sh);
    const pay = plane(.9, .42, A.pay, { lit: false, glow: .8 }); pay.position.set(0, 1.86, .188); G.add(pay);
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
  leave() { this.lines.forEach(l => l.visible = false); this.scr.material.map = this.A.idle; }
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
    if (this.busy) return; this.clamp(); const bet = this.bet; if (!this.take(bet)) { return; } this.lines.forEach(l => l.visible = false); this.refresh(); this.say('...');
    const reels = this.A.reels, o = this.opts(), stops = spinStops(reels); let first = stops.slice(), re = -1, win = windowAt(reels, stops), sc = scoreSlot(this.type, win, o);
    if (this.type === 'vault' && sc.total < 1) { re = pairReel(win.map(r => r[1])); if (re >= 0) { stops[re] = spinStops(reels)[re]; win = windowAt(reels, stops); sc = scoreSlot(this.type, win, o); } }
    const jack = sc.wins.some(w => w.jackpot), r = this.lock(bet, bet * sc.total); // result is saved before the show starts
    sfx('lever'); await tween(.22, k => { this.lever.rotation.x = -.12 + 1.35 * k; }, ease.in); tween(.5, k => { this.lever.rotation.x = 1.23 - 1.35 * k; }, ease.back); tween(.2, k => this.btn.position.y = .955 - Math.sin(k * Math.PI) * .02);
    const tease = reels[0][first[0]] === reels[1][first[1]] && 'R7BVWD'.includes(reels[0][first[0]]); if (tease) ui.hint('Two of a kind...');
    await Promise.all(this.reel.map((q, i) => this.roll(q, first[i], 1 + i * .5 + (tease && i === 2 ? 1.1 : 0), 2 + i)));
    if (re >= 0) { ui.burst('RE-SPIN!', 'Pair holds', 'win'); await wait(.45); sfx('lever'); await this.roll(this.reel[re], stops[re], 1.5, 3); }
    sc.wins.forEach(w => { this.lines[w.line].visible = true; }); this.say(r.total ? '+' + money(r.total) : '0');
    if (jack) S.jackpot = CONFIG.jackpot.base; const n = SLOTS[this.type].lines;
    this.pay(r, sc.wins.map(w => n > 1 ? `${w.combo}: ${+(w.pays).toFixed(1)} × ${money(bet / n)} line` : `${w.combo}: ${+(w.pays).toFixed(1)} × ${money(bet)}`), { jackpot: jack, title: sc.wins.length ? null : 'Nothing lined up' });
    refreshJackpot();
  }
  roll(q, stop, sec, turns) { const a = ((q.p % 20) + 20) % 20, end = stop - 20 * turns - (stop > a ? 0 : 0); q.p = a; let last = 0; return tween(sec, (k) => { const e = k < .92 ? ease.lin(k / .92) : 1; const s = k < .92 ? 1 - Math.pow(1 - e, 1.7) : 1 + Math.sin((k - .92) / .08 * Math.PI) * .0; q.p = a + (end - a) * s; if (Math.abs(q.p - last) > 2.2) { last = q.p; sfx('reelTick'); } this.place(q); }, ease.lin).then(() => { q.p = stop; this.place(q); sfx('reelStop'); tween(.16, k => { q.p = stop - Math.sin(k * Math.PI) * .12; this.place(q); }); }); }
}
on('level', refreshSlots); on('bought', refreshSlots);
