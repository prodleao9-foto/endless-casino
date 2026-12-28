// What every game shares: a station you walk up to, a bet, a settle step and a control strip.
import * as T from '../three.js';
import { S, stake, reckon, hold, settle, maxBet, blocked, canPlay, isFree, money, CONFIG } from '../state.js';
import { ui } from '../ui.js';
import { sfx } from '../audio.js';
import { fx } from '../fx.js';
import { tween, ease } from '../build.js';
export const STEPS = [5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1e6, 2.5e6, 5e6, 1e7, 1e8, 1e9];
export class Game {
  constructor(o) { Object.assign(this, { bet: 25, need: null, boost: 1, vip: false, r: 1.9 }, o); this.group = new T.Group(); this.group.position.set(o.x, 0, o.z); this.group.rotation.y = o.ry || 0; this.busy = false; this.result = null; this.front = 1.4; }
  world(x, y, z) { return this.group.localToWorld(new T.Vector3(x, y, z)); }
  get spot() { return this._spot ||= (this.group.updateMatrixWorld(true), this.world(0, 0, this.front)); }
  why() { return this.taken ? 'This one is taken' : blocked(this.id, this.need); }
  prompt() { return 'Play ' + this.name; }
  cap() { return maxBet(this.id, this.boost); }
  clamp() { const c = Math.min(this.cap(), S.money); this.bet = Math.max(CONFIG.minBet, Math.min(this.bet, Math.floor(c / 5) * 5)); }
  enter() { this.result = null; this.clamp(); this.refresh(); }
  leave() { }
  canLeave() { return !this.busy; }
  refresh() { if (ui.game === this) ui.panel(this); }
  betRow() { return { value: this.bet, max: Math.max(5, Math.min(this.cap(), Math.floor(S.money / 5) * 5)), cap: this.cap(), set: v => { this.bet = v; this.clamp(); this.result = null; sfx('chip'); this.onBet?.(); this.refresh(); } }; }
  step(dir) { const b = this.betRow(), l = STEPS.filter(s => s < b.max).concat(b.max); const n = dir > 0 ? l.find(s => s > this.bet) : l.filter(s => s < this.bet).pop(); if (n) b.set(n); }
  goLabel(verb, amt = this.bet) { const f = isFree(this.id); return f ? `${verb} (free: ${f})` : verb; }
  take(amt, pending) { const no = canPlay(this.id, amt); if (no) { ui.toast(no); return false; } this.result = null; this.busy = true; this.free = stake(this.id, amt, pending); return true; }
  lock(staked, gross) { const r = reckon(this.id, staked, gross, { vip: this.vip }); hold(r); return r; }
  // Pay out, celebrate in proportion, and print the sum.
  pay(r, lines, o = {}) {
    settle(r); this.busy = false; const win = r.total - r.staked;
    this.result = { lines, notes: r.notes, staked: r.staked, total: r.total, title: o.title || (win > 0 ? 'You win' : win === 0 ? 'Bet returned' : 'No win') };
    const x = r.total / Math.max(1, r.staked);
    if (o.jackpot) { ui.burst('JACKPOT!', '+' + money(win), 'big'); sfx('jackpot'); }
    else if (win > 0 && x >= 8) { ui.burst(o.shout || 'KA-CHING!', '+' + money(win), 'big'); sfx('bigwin'); }
    else if (win > 0) { ui.burst(o.shout || 'WIN!', '+' + money(win), 'win'); sfx('win'); }
    else if (win < 0 && o.quiet !== true) { sfx('lose'); if (o.shout) ui.burst(o.shout, money(win), 'bad'); }
    if (win > 0) { const n = Math.min(80, 8 + Math.round(x * 5)); fx.coins(this.coinAt ? this.coinAt() : this.world(0, 1.05, .2), n, this.group.rotation.y); sfx('coins', n / 2); }
    this.refresh(); ui.after(this);
  }
  tap() { } update() { }
}
/* cards as physical objects */
import { cardFace, cardBack } from '../art.js';
import { toon } from '../build.js';
const CW = .135, CH = .189, cg = new T.PlaneGeometry(CW, CH); cg.rotateX(-Math.PI / 2); const cgb = cg.clone().rotateZ(Math.PI).translate(0, -.0012, 0); let bm;
export const CARD = { w: CW, h: CH };
export class Card {
  constructor(c, parent, from) {
    this.c = c; this.o = new T.Group(); this.flip = new T.Group(); bm ||= toon({ map: cardBack() });
    const f = new T.Mesh(cg, toon({ map: cardFace(c) })), b = new T.Mesh(cgb, bm); f.receiveShadow = b.receiveShadow = true; this.flip.add(f, b); this.o.add(this.flip); this.flip.rotation.z = Math.PI; this.up = false; this.o.position.copy(from); parent.add(this.o);
  }
  async to(x, y, z, o = {}) { const p = this.o.position.clone(), s0 = this.o.scale.x, s1 = o.scale || s0, r0 = this.o.rotation.y, r1 = o.ry || 0; if (!o.quiet) sfx('card'); await tween(o.t || .34, k => { this.o.position.set(p.x + (x - p.x) * k, p.y + (y - p.y) * k + Math.sin(k * Math.PI) * (o.arc ?? .08), p.z + (z - p.z) * k); this.o.scale.setScalar(s0 + (s1 - s0) * k); this.o.rotation.y = r0 + (r1 - r0) * k + (o.spin ? (1 - k) * -1.6 : 0); }, ease.out); }
  async show(t = .3) { if (this.up) return; this.up = true; const y = this.o.position.y; sfx('card'); await tween(t, k => { this.flip.rotation.z = Math.PI * (1 - k); this.o.position.y = y + Math.sin(k * Math.PI) * .09; }); this.o.position.y = y; }
  gone() { this.o.removeFromParent(); }
}
/* stacks of chips */
const cy = new T.CylinderGeometry(.032, .032, .011, 20), CHIP = [[1e6, 0xf6e2b8], [1e5, 0xe0a02f], [1e4, 0xe07a2a], [1e3, 0xf0c030], [500, 0x7a35a8], [100, 0x231820], [25, 0x137a4b], [5, 0xd22b35]], mats = {}; const ringG = new T.CylinderGeometry(.0205, .0205, .0118, 16), cream = toon({ color: 0xfff3dc });
export function chips(amt, parent, x, y, z) {
  const g = new T.Group(); g.position.set(x, y, z); g.amt = amt; let n = 0, left = amt;
  for (const [v, c] of CHIP) while (left >= v && n < 9) { const m = new T.Mesh(cy, mats[c] ||= toon({ color: c })), r = new T.Mesh(ringG, cream); m.position.set((n * 7 % 3 - 1) * .0016, .006 + n * .0115, (n * 5 % 3 - 1) * .0016); m.add(r); g.add(m); left -= v; n++; }
  parent.add(g); return g;
}
export async function slide(o, x, y, z, t = .4) { const p = o.position.clone(); await tween(t, k => o.position.set(p.x + (x - p.x) * k, p.y + (y - p.y) * k + Math.sin(k * Math.PI) * .05, p.z + (z - p.z) * k), ease.io); }
export const clean = a => { a.forEach(c => c?.gone ? c.gone() : c?.removeFromParent()); a.length = 0; };
