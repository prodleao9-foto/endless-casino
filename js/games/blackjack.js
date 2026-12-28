import { Game, Card, chips, slide, clean, CARD } from './base.js';
import * as T from '../three.js';
import { Builder, C, plane, texture, wait } from '../build.js';
import { deck, handValue, isBlackjack, scoreBlackjack } from '../rules.js';
import { S, mod, money, raise } from '../state.js';
import { sfx } from '../audio.js';
import { ui } from '../ui.js';
import { person } from '../people.js';
export const TY = .9;
export function cardTable(G, paint, felt = C.felt, R = 1.05) { // half-moon table used by the card games
  const b = new Builder(), half = r => s => { s.moveTo(-r, .42); s.lineTo(r, .42); s.absarc(0, .0, r, 0, -Math.PI, true); s.lineTo(-r, .42); };
  b.shape(half(R), .09, 0, TY - .1, 0, C.wood, { rx: -Math.PI / 2, curve: 40 }); b.shape(half(R - .07), .012, 0, TY - .012, 0, felt, { rx: -Math.PI / 2, curve: 40 }); b.tor(R - .02, .045, 0, TY - .005, 0, C.leather, { rx: Math.PI / 2, arc: Math.PI, seg: 40 });
  b.lathe([[.4, 0], [.4, .06], [.16, .14], [.12, .34], [.24, .55], [.16, .7], [.4, .8]], 0, 0, .1, C.dark); b.tor(.16, .02, 0, .34, .1, C.gold, { rx: Math.PI / 2 });
  b.box(.17, .11, .26, .78, TY + .05, -.24, C.black, { ry: .35 }); b.box(.15, .02, .1, .74, TY + .03, -.08, C.steel, { ry: .35 }); b.box(.62, .035, .15, 0, TY + .012, -.335, C.dark); // shoe and chip tray
  [C.red, C.felt, C.black, C.plum, C.gold, C.cream].forEach((c, i) => b.cyl(.032, .032, .12, -.25 + i * .1, TY + .035, -.335, c, { rx: Math.PI / 2, seg: 16 }));
  G.add(b.mesh()); const t = texture(1024, 640, paint), f = plane(1.8, 1.125, t, { alpha: true }); f.rotation.x = -Math.PI / 2; f.position.set(0, TY + .003, .26); G.add(f); return t;
}
export function arcText(g, txt, cx, cy, r, size, font, color, spread = 1) { g.save(); g.translate(cx, cy); g.font = `${size}px ${font}`; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(txt).width * spread; let a = w / r / 2; for (const ch of txt) { const cw = g.measureText(ch).width * spread; a -= cw / r / 2; g.save(); g.rotate(a); g.fillText(ch, 0, r); g.restore(); a -= cw / r / 2; } g.restore(); }
export const SHOE = () => new T.Vector3(.72, TY + .06, -.1);
export class Blackjack extends Game {
  constructor(o) {
    super({ id: 'blackjack', name: o.vip ? 'High-limit Blackjack' : 'Blackjack', ...o }); this.front = 1.45; const G = this.group;
    cardTable(G, g => { g.clearRect(0, 0, 1024, 640); arcText(g, `Blackjack pays ${this.bjPays() === 2 ? '2 to 1' : '3 to 2'}`, 512, -140, 470, 58, 'Shrikhand, Georgia', '#ffd36b'); arcText(g, 'Dealer stands on all 17s', 512, -140, 408, 34, '"Barlow Condensed", Impact', '#d9f0d2', 1.05); g.lineWidth = 6; g.strokeStyle = 'rgba(255,238,196,.8)'; g.beginPath(); g.arc(512, 590, 34, 0, 7); g.stroke(); }, o.vip ? C.plum : C.felt);
    this.dealer = person({ kind: 'dealer', lady: !o.vip, suit: o.vip ? C.black : C.burg, shirt: C.white, tie: C.gold, hat: false }); this.dealer.root.position.set(0, 0, -.82); G.add(this.dealer.root); this.tray = true; this.hands = []; this.dealt = []; this.D = []; this.stacks = []; this.turn = -1;
  }
  bjPays() { return this.vip ? 2 : 1.5; }
  view() { return { p: this.world(0, 1.86, 1.02), l: this.world(0, .87, .17), hw: .66, hh: .6 }; }
  enter() { this.reset(); super.enter(); }
  leave() { this.reset(); }
  reset() { clean(this.dealt); clean(this.stacks); this.hands = []; this.D = []; this.turn = -1; }
  coinAt() { return this.world(0, 1.0, .4); }
  hx(i) { return this.hands.length > 1 ? (i ? .3 : -.3) : 0; }
  async deal1(c, x, z, up = true, i = 0) { const k = new Card(c, this.group, SHOE()); this.dealt.push(k); this.dealer.deal(); await k.to(x, TY + .008 + i * .0022, z, { spin: 1 }); if (up) await k.show(.22); return k; }
  async hit(h) { const i = h.cards.length, c = this.deck.pop(); h.cards.push(c); const x = this.hx(this.hands.indexOf(h)) + (i - .5) * .052; h.obj.push(await this.deal1(c, x, .43 + i * .012, true, i)); this.refresh(); }
  async dhit(up = true) { const i = this.D.length, c = this.deck.pop(); this.D.push(c); this.dobj.push(await this.deal1(c, -.075 + i * .15 - (i > 3 ? 0 : 0), -.1, up, i)); }
  async start() {
    if (this.busy) return; this.clamp(); const bet = this.bet; if (!this.take(bet)) return; this.reset(); this.hole = true; this.deck = deck(6); sfx('shuffle'); this.stacks.push(chips(bet, this.group, 0, TY + .004, .68)); const h = { cards: [], obj: [], stake: bet }; this.hands = [h]; this.dobj = []; this.refresh(); await wait(.45);
    await this.hit(h); await this.dhit(); await this.hit(h); await this.dhit(false);
    if (isBlackjack(h.cards) || isBlackjack(this.D)) return this.end(); this.turn = 0; this.refresh();
  }
  cur() { return this.hands[this.turn]; }
  async act(f) { if (this.acting || this.turn < 0) return; this.acting = true; this.refresh(); await f(this.cur()); this.acting = false; this.refresh(); }
  next() { this.turn++; if (this.turn >= this.hands.length) { this.turn = -1; return this.end(); } }
  hitMe() { return this.act(async h => { await this.hit(h); const v = handValue(h.cards).total; if (v >= 21 || (mod('charlie') && h.cards.length >= 5)) { await wait(.25); await this.next(); } }); }
  stand() { return this.act(async () => { sfx('click'); await this.next(); }); }
  dbl() { return this.act(async h => { raise(h.stake); this.stacks.push(chips(h.stake, this.group, this.hx(this.turn) + .075, TY + .004, .68)); sfx('chip'); h.stake *= 2; h.doubled = true; await this.hit(h); await wait(.3); await this.next(); }); }
  split() { return this.act(async h => { raise(h.stake); const c = h.cards.pop(), k = h.obj.pop(), n = { cards: [c], obj: [k], stake: h.stake, split: true }; h.split = true; this.hands.push(n); sfx('chip'); slide(this.stacks[0], -.3, TY + .004, .68); this.stacks.push(chips(h.stake, this.group, .3, TY + .004, .68)); await Promise.all([h.obj[0].to(-.326, TY + .008, .43), k.to(.274, TY + .008, .43)]); await this.hit(h); await this.hit(n); if (h.cards[0].r === 0) { await wait(.3); this.turn = 1; await this.next(); } else if (handValue(h.cards).total === 21) await this.next(); }); }
  async end() {
    this.turn = -1; this.refresh(); const live = this.hands.some(h => { const v = handValue(h.cards).total; return v <= 21 && !(isBlackjack(h.cards) && !h.split); });
    this.dealer.deal(); await this.dobj[1].show(.35); this.hole = false; this.refresh(); await wait(.35); if (live) while (handValue(this.D).total < 17) { await this.dhit(); this.refresh(); await wait(.25); }
    const st = this.hands.reduce((s, h) => s + h.stake, 0), sc = scoreBlackjack(this.hands, this.D, mod, this.bjPays()), r = this.lock(st, sc.gross); sc.lines.forEach((l, i) => l.gross > l.stake && this.hands[i].obj.forEach((c, j) => c.hop(j * .07))); await wait(.45); const won = sc.gross > 0; await Promise.all(this.stacks.map(s => slide(s, s.position.x, TY + .03, won ? .95 : -.4, .4)));
    const h = this.hands[0], bj = this.hands.length === 1 && isBlackjack(h.cards) && sc.gross > st, bust = this.hands.every(h => handValue(h.cards).total > 21) && !sc.gross;
    this.pay(r, sc.lines.map(l => `${sc.lines.length > 1 ? l.label + ': ' : ''}${money(l.stake)} bet, ${money(l.gross)} back`), { shout: bj ? 'BLACKJACK!' : bust ? 'BUST!' : null, title: sc.lines.length === 1 ? sc.lines[0].label : null });
  }
  score() { if (!this.hands.length) return null; const s = c => { const v = handValue(c); return (v.soft && v.total < 21 ? 'soft ' : '') + v.total; }; return [['Dealer', this.hole ? (this.D.length ? (this.D[0].r === 0 ? 'Ace' : s(this.D.slice(0, 1))) + ' + ?' : '') : s(this.D)], ...this.hands.map((h, i) => [this.hands.length > 1 ? `Hand ${i + 1}` : 'You', h.cards.length ? s(h.cards) : '', this.hands.length > 1 && this.turn === i])]; }
  desc() {
    const h = this.cur(), base = { score: this.score(), sub: this.busy ? '' : 'Closest to 21 wins. Dealer stands on 17.' };
    if (!this.busy) return { ...base, bet: this.betRow(), buttons: [{ t: this.goLabel('Deal'), go: () => this.start(), main: true }] };
    if (!h || this.acting) return { ...base, buttons: [] }; const two = h.cards.length === 2, rich = S.money >= h.stake, v = c => c.r === 0 ? 1 : Math.min(10, c.r + 1);
    return { ...base, buttons: [{ t: 'Hit', go: () => this.hitMe(), main: true }, { t: 'Stand', go: () => this.stand() }, { t: `Double +${money(h.stake)}`, go: () => this.dbl(), off: !two || !rich }, { t: `Split +${money(h.stake)}`, go: () => this.split(), off: !two || this.hands.length > 1 || v(h.cards[0]) !== v(h.cards[1]) || !rich }] };
  }
  rules() { const p = Math.max(this.bjPays(), mod('bj') ? 2 : 0); return `<p>Get closer to 21 than the dealer without going over. Face cards are 10, aces are 1 or 11. Six decks, shuffled before every hand. A whole hand, splits and doubles included, uses one action.</p><table><tr><td>Win</td><td>1 to 1</td></tr><tr><td>Blackjack (ace and a ten card)</td><td>${p === 2 ? '2 to 1' : '3 to 2'}</td></tr><tr><td>Tie</td><td>Bet returned</td></tr></table><p>The dealer draws to 16 and stands on every 17. Double: match your bet, take exactly one card. Split: two cards of equal value become two hands, once per round. Split aces get one card each. Doubling and splitting may go past the table limit.${mod('soft22') ? ' Your 22 pushes.' : ''}${mod('charlie') ? ' Your five-card hands win.' : ''}</p>`; }
  update(dt) { this.dealer.update(dt, ui.eye); }
}
