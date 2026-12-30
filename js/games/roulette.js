import * as T from '../three.js';
import { Game, chips, slide, clean } from './base.js';
import { Builder, C, MAT, plane, texture, tween, ease, wait } from '../build.js';
import { WHEEL_ORDER, colorOf, betInfo, scoreRoulette, pick } from '../rules.js';
import { S, mod, money, CONFIG } from '../state.js';
import { view } from '../render.js';
import { sfx, rolling } from '../audio.js';
import { fx } from '../fx.js';
import { ui, touch } from '../ui.js';
import { person } from '../people.js';
const TY = .9, CX = .15, CZ = .17, GX = -.55, GZ = -.44, PX = 760, TAU = Math.PI * 2; // felt grid: 12 columns by 3 rows, zero at the wheel end
const W = { x: -1.27, z: 0, r: .43 };
const RED = '#c4222f', BLK = '#1d1520', GRN = '#0f8a52';
const cell = n => ({ x: GX + (Math.floor((n - 1) / 3) + .5) * CX, z: GZ + (2 - (n - 1) % 3 + .5) * CZ });
const D = .15, OUT = [['d1', 0, 4, 0], ['d2', 4, 4, 0], ['d3', 8, 4, 0], ['low', 0, 2, 1], ['even', 2, 2, 1], ['red', 4, 2, 1], ['black', 6, 2, 1], ['odd', 8, 2, 1], ['high', 10, 2, 1]];
const SHORT = { d1: '1st 12', d2: '2nd 12', d3: '3rd 12', low: '1-18', even: 'EVEN', red: '', black: '', odd: 'ODD', high: '19-36' };
export function keyPos(k) {
  if (k === 'n0') return { x: GX - .075, z: GZ + 1.5 * CZ }; if (/^c\d/.test(k)) return { x: GX + 12.5 * CX, z: GZ + (3 - +k[1] + .5) * CZ };
  const o = OUT.find(o => o[0] === k); if (o) return { x: GX + (o[1] + o[2] / 2) * CX, z: GZ + 3 * CZ + D * (o[3] + .5) };
  const ps = betInfo(k).nums.map(cell); return { x: ps.reduce((s, p) => s + p.x, 0) / ps.length, z: ps.reduce((s, p) => s + p.z, 0) / ps.length };
}
export function keyAt(x, z) {
  const u = (x - GX) / CX, v = (z - GZ) / CZ;
  if (v >= 0 && v < 3) {
    if (u < 0) return u > -1.1 ? 'n0' : null; if (u >= 12) return u < 13 ? 'c' + (3 - Math.floor(v)) : null;
    const c = Math.floor(u), r = Math.floor(v), n = c * 3 + (3 - r), fu = u - c, fv = v - r, e = touch ? .12 : .17, ns = [n]; // near a line: split, near a cross: corner
    const dc = fu < e && c > 0 ? -1 : fu > 1 - e && c < 11 ? 1 : 0, dr = fv < e && r > 0 ? 1 : fv > 1 - e && r < 2 ? -1 : 0;
    if (dc) ns.push(n + dc * 3); if (dr) ns.push(n + dr); if (dc && dr) ns.push(n + dc * 3 + dr); return 'n' + ns.sort((a, b) => a - b).join('-');
  }
  const w = z - GZ - 3 * CZ; if (w >= 0 && w < D * 2 && u >= 0 && u < 12) return OUT.find(o => o[3] === Math.floor(w / D) && u >= o[1] && u < o[1] + o[2])[0]; return null;
}
const FX = GX - .2, FZ = GZ - .08, FW = 13 * CX + .4, FH = 3 * CZ + 2 * D + .16;
function felt(g, w, h, side) {
  g.fillStyle = '#0f6a42'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,40,20' : '120,220,150'},.1)`; g.fillRect(Math.random() * w, Math.random() * h, 3, 1.5); }
  const X = x => (x - FX) * PX, Z = z => (z - FZ) * PX, box = (x, z, bw, bh, fill, t, s = 60) => { g.beginPath(); g.rect(X(x), Z(z), bw * PX, bh * PX); if (fill) { g.fillStyle = fill; g.fill(); } g.lineWidth = 6; g.strokeStyle = '#ffeec4'; g.stroke(); if (t) { g.save(); g.translate(X(x) + bw * PX / 2, Z(z) + bh * PX / 2); if (side) g.rotate(-Math.PI / 2); g.fillStyle = '#ffeec4'; g.font = `${s}px "Bowlby One", Impact`; const m = g.measureText(t).width, lim = (side ? bh : bw) * PX * .88; if (m > lim) g.scale(lim / m, lim / m); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 4); g.restore(); } };
  g.beginPath(); g.moveTo(X(GX), Z(GZ)); g.lineTo(X(GX - .1), Z(GZ)); g.lineTo(X(GX - .155), Z(GZ + 1.5 * CZ)); g.lineTo(X(GX - .1), Z(GZ + 3 * CZ)); g.lineTo(X(GX), Z(GZ + 3 * CZ)); g.closePath(); g.fillStyle = GRN; g.fill(); g.lineWidth = 6; g.strokeStyle = '#ffeec4'; g.stroke(); g.save(); g.translate(X(GX - .072), Z(GZ + 1.5 * CZ)); if (side) g.rotate(-Math.PI / 2); g.fillStyle = '#ffeec4'; g.font = '66px "Bowlby One", Impact'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('0', 0, 4); g.restore();
  for (let n = 1; n < 37; n++) { const p = cell(n); box(p.x - CX / 2, p.z - CZ / 2, CX, CZ, colorOf(n) === 'red' ? RED : BLK, '' + n); }
  for (let i = 1; i < 4; i++) box(GX + 12 * CX, GZ + (3 - i) * CZ, CX, CZ, null, '2 to 1', 36);
  for (const [k, u, n, r] of OUT) box(GX + u * CX, GZ + 3 * CZ + r * D, n * CX, D, k === 'red' ? RED : k === 'black' ? BLK : null, SHORT[k] || (k === 'red' ? 'RED' : 'BLACK'), 46);
}
const TIP = () => `${touch ? 'Tap' : 'Click'} a number or colour to bet`;
export class Roulette extends Game {
  constructor(o) {
    super({ id: 'roulette', name: 'Roulette', r: 2.3, ...o }); this.front = 1.35; this.bets = {}; this.stacks = {}; this.last = []; this.order = []; const G = this.group, b = new Builder();
    b.shape(s => { s.absellipse(0, 0, 1.86, .8, 0, TAU); }, .1, 0, TY - .115, 0, C.wood, { rx: -Math.PI / 2, curve: 48 }); b.shape(s => { s.absellipse(0, 0, 1.76, .7, 0, TAU); }, .012, 0, TY - .012, 0, C.felt, { rx: -Math.PI / 2, curve: 48 });
    b.shape(s => { s.absellipse(0, 0, 1.87, .81, 0, TAU); const h = new T.Path(); h.absellipse(0, 0, 1.73, .67, 0, TAU, true); s.holes.push(h); }, .035, 0, TY - .01, 0, C.leather, { rx: -Math.PI / 2, curve: 48, bevel: .015 });
    for (const x of [-1.0, 1.0]) { b.lathe([[.34, 0], [.34, .06], [.13, .14], [.1, .3], [.19, .5], [.13, .68], [.3, .8]], x, 0, 0, C.dark); b.tor(.13, .02, x, .3, 0, C.gold, { rx: Math.PI / 2 }); }
    b.lathe([[.47, -.04], [.52, .02], [.5, .085], [.455, .09], [.44, .045], [.432, .032]], W.x, TY, W.z, C.wood, { seg: 44 }); b.tor(.475, .012, W.x, TY + .092, W.z, C.gold, { rx: Math.PI / 2, seg: 44 }); G.add(b.mesh());
    this.felt = texture(Math.round(FW * PX), Math.round(FH * PX), (g, w, h) => felt(g, w, h, false)); const f = plane(FW, FH, this.felt); f.rotation.x = -Math.PI / 2; f.position.set(FX + FW / 2, TY + .004, FZ + FH / 2); G.add(f);
    this.wheel = new T.Group(); this.wheel.position.set(W.x, TY + .03, W.z); G.add(this.wheel);
    const wt = texture(1024, 1024, g => { g.translate(512, 512); WHEEL_ORDER.forEach((n, i) => { const a = i * TAU / 37, h = TAU / 74, c = { red: RED, black: BLK, green: GRN }[colorOf(n)]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 508, a - h, a + h); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 6; g.strokeStyle = '#e0a02f'; g.stroke(); g.save(); g.rotate(a); g.translate(452, 0); g.rotate(Math.PI / 2); g.fillStyle = '#fff3dc'; g.font = '50px "Bowlby One", Impact'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 0, 0, 60); g.restore(); }); g.beginPath(); g.arc(0, 0, 390, 0, TAU); g.lineWidth = 9; g.strokeStyle = '#e0a02f'; g.stroke(); g.beginPath(); g.arc(0, 0, 250, 0, TAU); g.fillStyle = '#6b3318'; g.fill(); g.stroke(); });
    const top = plane(.86, .86, wt); top.geometry = new T.CircleGeometry(.43, 64); top.rotation.x = -Math.PI / 2; this.wheel.add(top);
    const hub = new Builder(); hub.lathe([[.21, 0], [.12, .035], [.05, .05], [.035, .11], [.05, .125], [.02, .15], [0, .155]], 0, 0, 0, C.brass); for (let i = 0; i < 4; i++) { hub.at(0, .085, 0, i * Math.PI / 2, () => { hub.cyl(.008, .008, .1, .07, 0, 0, C.gold, { rz: Math.PI / 2, seg: 8 }); hub.sph(.014, .12, 0, 0, C.gold); }); } for (let i = 0; i < 37; i++) hub.at(0, .008, 0, (i + .5) * TAU / 37, () => hub.box(.12, .02, .004, .27, 0, 0, C.gold)); this.wheel.add(hub.mesh());
    const bb = new Builder(); bb.sph(.016, 0, 0, 0, 0xffffff, { flat: 1, glow: 1.6 }); this.ball = bb.mesh(MAT.glow); this.ball.castShadow = false; this.ball.position.set(W.x + .3, TY + .05, W.z); G.add(this.ball);
    this.mark = new T.Group(); const mk = new Builder(); mk.lathe([[0, 0], [.03, 0], [.034, .01], [.012, .04], [.018, .07], [0, .085]], 0, 0, 0, 0xfff3dc); this.mark.add(mk.mesh()); this.mark.visible = false; G.add(this.mark);
    this.hov = new T.Mesh(new T.RingGeometry(.026, .036, 24), new T.MeshBasicMaterial({ color: 0xffe04a })); this.hov.rotation.x = -Math.PI / 2; this.hov.visible = false; G.add(this.hov);
    // board of recent numbers
    this.board = texture(256, 640, g => this.paintBoard(g)); const bd = plane(.4, 1, this.board, { lit: false, glow: 1 }); bd.position.set(-1.95, 1.75, -.62); bd.rotation.y = .5; G.add(bd); const st = new Builder(); st.at(-1.95, 0, -.65, .5, () => { st.cyl(.025, .025, 1.3, 0, .65, 0, C.gold); st.cyl(.16, .18, .03, 0, .015, 0, C.gold); st.box(.46, 1.06, .04, 0, 1.75, .002, C.dark); }); G.add(st.mesh());
    this.dealer = person({ kind: 'dealer', arms: { table: .925, edge: .235, wide: .36 }, lady: false, suit: C.black, pants: C.black, shirt: C.white, tie: C.red, vest: C.burg, hat: false, tache: true }); this.dealer.root.position.set(-.5, 0, -.98); G.add(this.dealer.root);
    this.plane = new T.Plane(); this.stage = 'bet'; this.spinV = .5;
  }
  paintBoard(g) { g.fillStyle = '#1a0a10'; g.fillRect(0, 0, 256, 640); g.fillStyle = '#ffb52e'; g.font = '44px Shrikhand, Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Last spins', 128, 42, 230); (this.last.length ? this.last : []).slice(0, 8).forEach((n, i) => { const y = 112 + i * 66; g.beginPath(); g.roundRect(68, y - 28, 120, 56, 10); g.fillStyle = { red: RED, black: '#3a2c3c', green: GRN }[colorOf(n)]; g.fill(); if (!i) { g.lineWidth = 6; g.strokeStyle = '#ffd36b'; g.stroke(); } g.fillStyle = '#fff3dc'; g.font = '44px "Bowlby One", Impact'; g.fillText(n, 128, y + 3); }); }
  view() {
    if (this.stage === 'spin') return { p: this.world(W.x + .12, 1.86, W.z + .62), l: this.world(W.x, TY, W.z - .02), hw: .56, hh: .5 };
    return view.portrait ? { p: this.world(.95, 3.0, -.03), l: this.world(.42, .86, -.03), hw: .54, hh: 1.08 } : { p: this.world(.4, 2.05, .82), l: this.world(.4, .86, -.0), hw: 1.18, hh: .56 };
  }
  enter() { if (this.side !== view.portrait) { this.side = view.portrait; this.felt.redraw((g, w, h) => felt(g, w, h, this.side)); } this.bets = {}; this.order = []; super.enter(); if (!this.told) { this.told = true; ui.toast(TIP()); } }
  leave() { this.clear(); this.mark.visible = this.hov.visible = false; }
  clear() { for (const k in this.stacks) this.stacks[k].removeFromParent(); this.stacks = {}; this.bets = {}; this.order = []; }
  total() { return Object.values(this.bets).reduce((a, b) => a + b, 0); }
  coinAt() { return this.world(.3, 1.1, .3); }
  place(k) {
    if (this.busy) return; const room = Math.min(this.cap(), S.money) - this.total(), amt = Math.min(this.bet, room); if (amt < 5) { ui.toast(this.total() + 5 > S.money ? 'That is all your money' : `Table limit is ${money(this.cap())}`); return; }
    if (this.result) { this.result = null; this.mark.visible = false; } this.bets[k] = (this.bets[k] || 0) + amt; this.order.push([k, amt]); this.draw(k); sfx('chip'); this.refresh();
  }
  draw(k) { this.stacks[k]?.removeFromParent(); delete this.stacks[k]; if (this.bets[k]) { const p = keyPos(k); this.stacks[k] = chips(this.bets[k], this.group, p.x, TY + .004, p.z); } }
  undo() { const l = this.order.pop(); if (!l) return; this.bets[l[0]] -= l[1]; if (this.bets[l[0]] <= 0) delete this.bets[l[0]]; this.draw(l[0]); sfx('chip'); this.refresh(); }
  again() { const want = this.prev || []; this.clear(); let t = 0; const lim = Math.min(this.cap(), S.money); for (const [k, a] of want) if (t + a <= lim) { this.bets[k] = (this.bets[k] || 0) + a; this.order.push([k, a]); t += a; } Object.keys(this.bets).forEach(k => this.draw(k)); this.result = null; this.mark.visible = false; sfx('chip'); this.refresh(); }
  at(ray) { const n = new T.Vector3(0, 1, 0), p = new T.Plane(n, -TY), h = ray.intersectPlane(p, new T.Vector3()); if (!h) return null; this.group.worldToLocal(h); return keyAt(h.x, h.z); }
  hover(ray) { if (this.busy) return; const k = this.at(ray); this.hov.visible = !!k; if (k) { const p = keyPos(k); this.hov.position.set(p.x, TY + .008, p.z); const b = betInfo(k); ui.hint(`${b.label} pays ${b.odds} to 1`); } }
  tap(hit, ray) { const k = this.at(ray); if (k) this.place(k); }
  desc() {
    const t = this.total(), b = this.order.length ? betInfo(this.order.at(-1)[0]) : null;
    return { sub: t ? `${money(t)} on the table. ${b.label} pays ${b.odds} to 1` : this.busy ? '' : TIP(), betLabel: 'Chip', bet: this.betRow(),
      buttons: this.busy ? [] : [{ t: 'Spin', go: () => this.spin(), main: true }, { t: 'Red', go: () => this.place('red') }, { t: 'Black', go: () => this.place('black') }, ...(t ? [{ t: 'Undo', go: () => this.undo() }, { t: 'Clear', go: () => { this.clear(); this.refresh(); } }] : this.prev ? [{ t: 'Same again', go: () => this.again() }] : [])] };
  }
  rules() { return `<p>One zero, 37 pockets. Tap the felt to place as many chips as you like, then spin. Tap a line between numbers for a split or a corner. The table limit covers all your chips together.</p><table><tr><td>Single number</td><td>${35 + 5 * mod('straight')} to 1</td></tr><tr><td>Split (on a line)</td><td>17 to 1</td></tr><tr><td>Corner (on a cross)</td><td>8 to 1</td></tr><tr><td>Dozens, columns</td><td>2 to 1</td></tr><tr><td>Red${mod('red') ? ` (${(1 + .15 * mod('red')).toFixed(2)} to 1 for you)` : ''}, black, odd, even, 1-18, 19-36</td><td>1 to 1</td></tr></table><p>Winning chips also come back. Zero loses every bet except those on 0${mod('zero') ? ', but your Zero Hour upgrade returns even-money bets' : ''}.</p>`; }
  async spin() {
    if (this.busy) return; const t = this.total(); if (!t) { sfx('click'); return ui.toast(`${TIP()}, then spin`); } if (!this.take(t)) return; this.hov.visible = this.mark.visible = false;
    this.prev = this.order.slice(); const n = pick(WHEEL_ORDER), sc = scoreRoulette(this.bets, n, mod, { lucky7: S.event?.id === 'lucky7' }), r = this.lock(t, sc.gross); this.stage = 'spin'; ui.look(this); this.refresh(); this.dealer.spin(W.x + .28, TY + .09, W.z - .37); await wait(.5);
    const idx = WHEEL_ORDER.indexOf(n), rel = idx * TAU / 37, T0 = 5.6, w0 = this.wheel.rotation.y; let lastB = -1; const run = rolling(), tr = this.trail ||= Array.from({ length: 7 }, (_, i) => { const m = new T.Mesh(new T.SphereGeometry(.014 - i * .0014, 8, 6), new T.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: .5 - i * .065, depthWrite: false })); this.group.add(m); return m; }); tr.forEach(m => { m.visible = true; m.position.copy(this.ball.position); });
    await tween(T0, (e, k) => { // the ball runs against the wheel, drops, skips over the frets and settles
      this.wheel.rotation.y = w0 + 6.5 * (1 - Math.pow(1 - k, 1.6)); const q = Math.min(1, k / .86), ang = -this.wheel.rotation.y + rel + (1 - q) * (1 - q) * -TAU * 5.0 * 1;
      const drop = Math.max(0, (k - .6) / .26), rad = k < .6 ? .425 : drop < 1 ? .425 - .15 * ease.io(drop) : .275; let h = k < .6 ? .062 : drop < 1 ? .062 - .02 * drop : .018 + .0; if (k > .6 && k < .97) { const j = (k - .6) / .37 * 5, b = Math.floor(j); h += Math.abs(Math.sin(j * Math.PI)) * .045 * (1 - j / 5); if (b !== lastB) { lastB = b; sfx('bounce'); } }
      this.ball.position.set(W.x + Math.cos(ang) * rad, TY + .025 + h, W.z + Math.sin(ang) * rad); tr.forEach((m, i) => { const a = ang - (1 - q) * .055 * (i + 1); m.position.set(W.x + Math.cos(a) * rad, TY + .025 + h, W.z + Math.sin(a) * rad); m.visible = k < .8; }); run.set(1 - q); if (k > .84 && !run.done) { run.done = 1; run.stop(); } }, ease.lin);
    if (!run.done) run.stop(); tr.forEach(m => { m.visible = false; }); { const p = this.ball.getWorldPosition(new T.Vector3()); p.y += .05; fx.flare(p, { red: 0xff4050, black: 0xb09aff, green: 0x2fe08a }[colorOf(n)], .6, .6); sfx('sparkle'); }
    this.stuck = rel; ui.burst('' + n, colorOf(n), n === 0 ? 'zero' : colorOf(n)); this.last.unshift(n); this.board.redraw(g => this.paintBoard(g)); await wait(1.1); this.stage = 'bet'; ui.look(this); const p = keyPos('n' + n); this.mark.position.set(p.x, TY + .004, p.z); this.mark.visible = true; await wait(.5);
    const win = new Set(); for (const k in this.bets) if (betInfo(k).nums.includes(n)) win.add(k); const lost = Object.keys(this.stacks).filter(k => !win.has(k)).map(k => this.stacks[k]), at = this.dealer.root.position; if (lost.length) { sfx('chip'); this.dealer.deal(lost.reduce((a, b) => a.position.distanceTo(at) < b.position.distanceTo(at) ? a : b)); } const mv = lost.map(s => slide(s, at.x + .1, TY + .05, -.7, .45)); await Promise.all(mv); await Promise.all([...win].map(k => slide(this.stacks[k], this.stacks[k].position.x * .6 + .2, TY + .06, .85, .45)));
    this.clear(); this.pay(r, sc.lines.map(l => `${l.label}: ${money(l.amt)} at ${+l.odds.toFixed(2)} to 1 = ${money(l.gross)}`), { title: `${n} ${colorOf(n)}` });
  }
  update(dt) { this.dealer.update(dt, ui.eye); if (!(this.busy && this.stage === 'spin')) { this.wheel.rotation.y += dt * .25; if (this.stuck !== undefined) { const a = -this.wheel.rotation.y + this.stuck; this.ball.position.set(W.x + Math.cos(a) * .275, TY + .043, W.z + Math.sin(a) * .275); } } }
}
