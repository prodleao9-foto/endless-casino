import * as T from '../three.js';
import { Game, Card, chips, slide, clean } from './base.js';
import { cardTable, arcText, SHOE, TY } from './blackjack.js';
import { C, tween, wait } from '../build.js';
import { deck, highLowOdds, callRight, RANKS } from '../rules.js';
import { S, mod, money, CONFIG } from '../state.js';
import { sfx } from '../audio.js';
import { ui } from '../ui.js';
import { fx } from '../fx.js';
import { person } from '../people.js';
// `gauntlet: true` turns it into the Private Table challenge: fixed number of calls, no cashing out.
export class HighLow extends Game {
  constructor(o) {
    super({ id: 'highlow', name: o.gauntlet ? 'the Private Table' : 'High or Low', ...o }); this.front = 1.45; const G = this.group;
    cardTable(G, g => { g.clearRect(0, 0, 1024, 640); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = 'rgba(255,238,196,.85)'; g.beginPath(); g.roundRect(512 - 62, 224, 124, 168, 14); g.stroke(); for (const [x, t, d] of [[290, 'LOW', 1], [734, 'HIGH', -1]]) { g.save(); g.translate(x, 306); g.beginPath(); g.moveTo(0, d * 54); g.lineTo(50, -d * 8); g.lineTo(22, -d * 8); g.lineTo(22, -d * 46); g.lineTo(-22, -d * 46); g.lineTo(-22, -d * 8); g.lineTo(-50, -d * 8); g.closePath(); g.fillStyle = d > 0 ? '#2f8fd8' : '#e8483f'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#160a10'; g.stroke(); g.restore(); g.fillStyle = '#ffeec4'; g.font = '40px "Bowlby One", Impact'; g.textAlign = 'center'; g.fillText(t, x, 412); } arcText(g, o.gauntlet ? 'Four calls. No way out.' : 'High or Low', 512, -140, 690, 52, 'Shrikhand, Georgia', '#ffd36b'); }, o.gauntlet ? C.deep : 0x1a56a8);
    this.dealer = person({ kind: 'dealer', lady: !!o.gauntlet, suit: o.gauntlet ? C.red : 0x2a4d6e, shirt: C.cream, tie: C.gold, hat: false }); this.dealer.root.position.set(0, 0, -.82); G.add(this.dealer.root); this.tray = true; this.cards = []; this.stacks = []; this.live = false;
  }
  why() { if (this.gauntlet && S?.gauntletDone) return 'One try per level'; return super.why(); }
  gauntletPays() { return S?.event?.id === 'private' ? CONFIG.gauntlet.eventPays : CONFIG.gauntlet.pays; }
  prompt() { return this.gauntlet ? 'Sit at the Private Table' : 'Play High or Low'; }
  view() { return { p: this.world(0, 1.86, 1.0), l: this.world(0, .87, .12), hw: .66, hh: .62 }; }
  enter() { this.reset(); super.enter(); } leave() { this.reset(); }
  reset() { clean(this.cards); clean(this.stacks); this.live = false; this.mult = 0; this.n = 0; this.now = null; }
  coinAt() { return this.world(0, 1, .4); }
  async start() {
    if (this.busy) return; if (this.gauntlet && S.gauntletDone) return ui.toast('One try per level'); this.clamp(); if (!this.take(this.bet)) return; if (this.gauntlet) S.gauntletDone = true; const bet = this.bet; this.reset(); this.staked = bet; this.stacks.push(chips(bet, this.group, 0, TY + .004, .5)); this.mult = 1; this.refresh(); sfx('shuffle'); this.deck = deck(); await wait(.5);
    this.now = await this.draw(); this.live = true; this.refresh();
  }
  async draw() { const k = new Card(this.deck.pop(), this.group, SHOE()); this.cards.push(k); this.dealer.deal(); await k.to(0, TY + .01, .24, { spin: 1 }); return k.show(.34).then(() => k); }
  async call(up) {
    if (!this.live) return; this.live = false; const od = highLowOdds(this.now.c, this.deck, mod), m = up ? od.hi : od.lo; this.refresh(); sfx('click'); const old = this.now, i = this.n; old.to(-.66 + Math.min(i, 10) * .115, TY + .006 + i * .002, -.13, { scale: .62, t: .3 }); await wait(.34); await wait(this.gauntlet || i > 2 ? .35 : 0);
    const k = await this.draw(), ok = callRight(old.c, k.c, up, mod); this.now = k; this.n++;
    if (!ok) return this.done(0, k.c.r === old.c.r ? 'SAME!' : 'WRONG!');
    this.mult *= m; ui.burst('RIGHT!', this.gauntlet ? `${this.n} of ${CONFIG.gauntlet.calls}` : '×' + this.mult.toFixed(2), 'win'); sfx('bell', 1 + this.n); k.hop(); fx.flare(this.world(0, 1, .24), this.theme.a, .7 + this.n * .12, .4);
    if (this.gauntlet) { if (this.n >= CONFIG.gauntlet.calls) return this.done(this.gauntletPays(), 'NERVES!'); } else if (this.n >= CONFIG.highLowMaxSteps) return this.done(this.mult, 'PERFECT!');
    this.live = true; this.refresh();
  }
  cash() { if (this.live && this.n) { this.live = false; this.done(this.mult); } }
  async done(m, shout) { this.live = false; const r = this.lock(this.staked, this.staked * m); await wait(.4); await Promise.all(this.stacks.map(s => slide(s, 0, TY + .03, m ? .95 : -.4))); this.pay(r, [m ? `${money(this.staked)} × ${m.toFixed(2)} after ${this.n} correct` : `Wrong on call ${this.n}`], { shout, title: m ? null : shout === 'SAME!' ? 'Same card loses' : 'Wrong call' }); }
  desc() {
    if (!this.busy) return { sub: this.gauntlet ? `Four calls in a row pays ${this.gauntletPays()} times your stake.` : 'Call the next card. Ride your multiplier or cash out.', bet: this.betRow(), buttons: [{ t: this.goLabel('Deal'), go: () => this.start(), main: true }] };
    const o = this.live && highLowOdds(this.now.c, this.deck, mod), pc = p => Math.round(p * 100) + '%', g = this.gauntlet;
    return { score: this.now ? [['Card', RANKS[this.now.c.r]], g ? ['Correct', `${this.n} of ${CONFIG.gauntlet.calls}`] : ['Worth', money(this.staked * this.mult)]] : null,
      buttons: !o ? [] : [{ t: 'Lower', small: `${pc(o.pLo)}${g ? '' : ', ×' + o.lo.toFixed(2)}`, go: () => this.call(false), off: !o.lo }, { t: 'Higher', small: `${pc(o.pHi)}${g ? '' : ', ×' + o.hi.toFixed(2)}`, go: () => this.call(true), off: !o.hi }, ...(g ? [] : [{ t: 'Cash out', small: money(this.staked * this.mult), go: () => this.cash(), off: !this.n, main: true }])] };
  }
  rules() { return this.gauntlet ? `<p>Call four cards in a row, higher or lower. Get all four and you are paid ${this.gauntletPays()} times your stake. One mistake${mod('ties') ? '' : ' or one matching card'} loses it. One attempt per level, one action.</p>` : `<p>A card is dealt from a freshly shuffled deck. Call whether the next one is higher or lower. Aces are low, kings are high.</p><p>Each correct call multiplies your stake by ${Math.round((CONFIG.highLowFactor + .05 * mod('hlFactor')) * 100)}% of the true odds. The exact chance and multiplier are printed on each button. ${mod('ties') ? 'Your Friendly Ties upgrade makes a matching card count as correct.' : 'A matching card loses.'}</p><p>Cash out after any correct call, or ride up to ${CONFIG.highLowMaxSteps}. The whole round uses one action.</p>`; }
  update(dt) { this.dealer.update(dt, ui.eye); }
}
