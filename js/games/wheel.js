import * as T from '../three.js';
import { Game } from './base.js';
import { Builder, C, MAT, plane, texture, tween, ease, wait } from '../build.js';
import { chase } from '../fx.js';
import { wheelWedges, rnd } from '../rules.js';
import { S, mod, money, on, addActions } from '../state.js';
import { sfx } from '../audio.js';
import { ui } from '../ui.js';
import { person } from '../people.js';
const TAU = Math.PI * 2, CY = 1.98, R = 1.3, COL = { 0: ['#241620', '#3a2430'], 1: ['#17877c'], 2: ['#e07a2a'], 3: ['#7a35a8'], 5: ['#d22b35'], A: ['#f2b43a'] };
export class Wheel extends Game {
  constructor(o) {
    super({ id: 'wheel', name: 'Wheel of Fortune', r: 2.2, ...o }); this.front = 2.1; const G = this.group, b = new Builder(), a = new Builder({ grad: 0, ph: 1 }), c = a;
    b.box(3.2, .3, 1.1, 0, .15, -.1, C.dark); b.box(3.3, .06, 1.2, 0, .31, -.1, C.gold); for (const s of [-1, 1]) b.shape(q => { q.moveTo(s * 1.15, 0); q.lineTo(s * .9, 0); q.lineTo(s * .06, 1.75); q.lineTo(s * .22, 1.75); }, .12, 0, .33, -.32, C.wood);
    b.tor(R + .06, .07, 0, CY, -.02, C.burg, { seg: 64 }); b.tor(R + .12, .02, 0, CY, .03, C.gold, { seg: 64 }); b.cyl(R + .04, R + .04, .06, 0, CY, -.07, C.dark, { rx: Math.PI / 2, seg: 64 }); for (let i = 0; i < 32; i++) (i % 2 ? a : c).sph(.024, Math.cos(i * TAU / 32) * (R + .06), CY + Math.sin(i * TAU / 32) * (R + .06), .055, 0xffe9a8); this.lights = chase(); G.add(b.mesh(), a.mesh(this.lights, false));
    this.wh = new T.Group(); this.wh.position.set(0, CY, .0); this.tex = texture(1024, 1024, g => this.paint(g)); const f = plane(1, 1, this.tex); f.geometry = new T.CircleGeometry(R, 72); this.wh.add(f);
    const p = new Builder(); for (let i = 0; i < 24; i++) { const q = (i + .5) * TAU / 24; p.cyl(.014, .014, .07, Math.cos(q) * (R - .05), Math.sin(q) * (R - .05), .035, C.gold, { rx: Math.PI / 2, seg: 10 }); } p.lathe([[.17, 0], [.15, .05], [.07, .08], [0, .1]], 0, 0, 0, C.gold, { rx: Math.PI / 2 }); this.wh.add(p.mesh()); G.add(this.wh); this.hot = new T.Mesh(new T.CircleGeometry(R - .02, 10, -TAU / 48, TAU / 24), new T.MeshBasicMaterial({ color: 0xffe27a, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); this.hot.position.z = .006; this.hot.visible = false; this.wh.add(this.hot);
    this.flap = new T.Group(); this.flap.position.set(0, CY + R + .16, .06); const k = new Builder(); k.shape(q => { q.moveTo(-.07, .06); q.lineTo(.07, .06); q.lineTo(.012, -.21); q.lineTo(-.012, -.21); }, .03, 0, 0, -.01, C.red); k.sph(.04, 0, .03, .03, C.gold); this.flap.add(k.mesh()); G.add(this.flap);
    this.host = person({ lady: true, suit: C.teal, kind: 'idle' }); this.host.root.position.set(1.95, 0, .5); this.host.root.rotation.y = -.35; G.add(this.host.root); this.stops = 0; this.vel = 0; on('level', () => this.tex.redraw(g => this.paint(g))); on('bought', () => this.tex.redraw(g => this.paint(g)));
  }
  paint(g) { const w = this.w = wheelWedges(mod); g.setTransform(1, 0, 0, 1, 512, 512); w.forEach((v, i) => { const a = -i * TAU / 24 - Math.PI / 2, h = TAU / 48, c = COL[v]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 512, a - h, a + h); g.closePath(); g.fillStyle = c[(i >> 1) % c.length]; g.fill(); g.lineWidth = 7; g.strokeStyle = '#160a10'; g.stroke(); g.save(); g.rotate(a); g.translate(385, 0); g.rotate(Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = v === 0 ? '#8a6a6e' : v === 'A' ? '#231820' : '#fff3dc'; g.font = '78px "Bowlby One", Impact'; if (v === 'A') { g.font = '58px "Bowlby One", Impact'; g.fillText('+2', 0, -40); g.font = '30px "Barlow Condensed", Impact'; g.fillText('ACTIONS', 0, 2, 96); } else g.fillText(v ? '×' + v : '0', 0, 0, 104); g.restore(); }); g.setTransform(1, 0, 0, 1, 0, 0); }
  view() { return { p: this.world(0, 1.75, 4.1), l: this.world(0, 1.92, 0), hw: 1.55, hh: 1.6 }; }
  coinAt() { return this.world(0, 1.4, .5); }
  desc() { return { sub: `Eleven of 24 wedges are blank${mod('grease') ? `, minus ${2 * mod('grease')} you have oiled` : ''}. Gold gives your bet back and 2 more actions.`, bet: this.betRow(), buttons: this.busy ? [] : [{ t: this.goLabel('Spin the wheel'), go: () => this.spin(), main: true }] }; }
  rules() { const n = {}; this.w.forEach(v => n[v] = (n[v] || 0) + 1); return `<p>Twenty-four equal wedges, so each has the same chance. The number is what your bet is multiplied by, stake included.</p><table>${[0, 1, 2, 3, 5, 'A'].map(v => `<tr><td>${v === 'A' ? 'Bet back and +2 actions' : v === 0 ? 'Blank, lose the bet' : v === 1 ? '×1, bet back' : '×' + v}</td><td>${n[v] || 0} in 24</td></tr>`).join('')}</table><p>One spin uses one action.</p>`; }
  leave() { this.hot.visible = false; }
  tap(hit, ray, on) { if (on('wh')) this.spin(); }
  async spin() {
    if (this.busy) return; this.clamp(); const bet = this.bet; if (!this.take(bet)) return; const i = rnd(24), v = this.w[i], r = this.lock(bet, bet * (v === 'A' ? 1 : v)); this.refresh(); sfx('whoosh'); this.lights.set(1); this.hot.visible = false;
    const a0 = this.wh.rotation.z, edge = (Math.random() - .5) * .78 * TAU / 24, goal = -i * TAU / 24 + edge; let end = goal; while (end > a0 - TAU * 4) end -= TAU; let last = 0;
    await tween(.35, k => this.wh.rotation.z = a0 + .22 * k, ease.out); const s = a0 + .22;
    await tween(6.2, (e, k) => { this.wh.rotation.z = s + (end - s) * (1 - Math.pow(1 - k, 2.6)); const q = Math.floor(this.wh.rotation.z / (TAU / 24) + .5); if (q !== last) { last = q; sfx('tick'); this.kick = 1; } }, ease.lin);
    this.lights.set(v && v !== 1 ? 2 : v ? 0 : 3); setTimeout(() => !this.busy && this.lights.set(0), 4000); if (v) { this.hot.rotation.z = i * TAU / 24 + Math.PI / 2; this.hot.visible = true; }
    await wait(.35); if (v === 'A') addActions(2); this.pay(r, [v === 'A' ? 'Bet returned, and 2 more actions' : `${money(bet)} × ${v} = ${money(bet * v)}`], { title: v === 'A' ? '+2 actions' : v === 0 ? 'Blank' : '×' + v, shout: v === 5 ? 'TOP WEDGE!' : null }); if (v === 'A') { ui.burst('+2 ACTIONS', 'and your bet back', 'win'); sfx('sting', ['wheel', 0]); }
  }
  update(dt) { this.host.update(dt, ui.eye); this.kick = (this.kick || 0) * Math.pow(.0005, dt); this.flap.rotation.z = this.kick * .5; this.pt = (this.pt || 0) + dt; this.hot.material.opacity = .28 + .2 * Math.sin(this.pt * 6); }
}
