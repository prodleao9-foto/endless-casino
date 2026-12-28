import * as T from '../three.js';
import { Game, Card, chips, slide, clean } from './base.js';
import { cardTable, SHOE, TY } from './blackjack.js';
import { wait } from '../build.js';
import { deck, baccaratValue, playBaccarat, scoreBaccarat, BACCARAT } from '../rules.js';
import { S, money } from '../state.js';
import { sfx } from '../audio.js';
import { ui } from '../ui.js';
import { person } from '../people.js';
// Where things lie on the felt, in metres from the middle of the table.
const SIDES = ['player', 'tie', 'banker'], NAME = { player: 'Player', tie: 'Tie', banker: 'Banker' }, INK = { player: '#2f8fd8', tie: '#17a05a', banker: '#d22b35' };
const HAND = { player: -.3, banker: .3 }, HZ = -.015, BIG = 1.25, BOX = { player: [-.62, -.17], tie: [-.15, .15], banker: [.17, .62] }, BZ = [.24, .66];
const mid = s => (BOX[s][0] + BOX[s][1]) / 2, px = x => 512 + x * 569, pz = z => 320 + (z - .26) * 569;
export class Baccarat extends Game {
  constructor(o) {
    super({ id: 'baccarat', name: 'Baccarat', ...o }); this.front = 1.45; this.side = 'player'; this.dealt = []; this.stacks = []; this.tray = true; this.hands = null;
    this.felt = cardTable(this.group, g => this.paint(g), 0x0d6470);
    this.dealer = person({ kind: 'dealer', lady: true, suit: 0xf0e2c4, shirt: 0x231820, tie: 0xd22b35, hat: false }); this.dealer.root.position.set(0, 0, -.655); this.dealer.shoe = SHOE().sub(this.dealer.root.position); this.group.add(this.dealer.root);
  }
  paint(g) {
    g.clearRect(0, 0, 1024, 640); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const s of ['player', 'banker']) { g.lineWidth = 5; g.strokeStyle = 'rgba(255,238,196,.75)'; g.beginPath(); g.roundRect(px(HAND[s] - .18), pz(HZ - .13), .36 * 569, .26 * 569, 14); g.stroke(); }
    for (const s of SIDES) {
      const [a, b] = BOX[s], on = s === this.side, x = px(mid(s)); g.beginPath(); g.roundRect(px(a), pz(BZ[0]), (b - a) * 569, (BZ[1] - BZ[0]) * 569, 20); g.fillStyle = INK[s]; g.globalAlpha = on ? 1 : .55; g.fill(); g.globalAlpha = 1; g.lineWidth = on ? 15 : 9; g.strokeStyle = '#160a10'; g.stroke(); g.lineWidth = on ? 8 : 4; g.strokeStyle = on ? '#ffd36b' : 'rgba(255,238,196,.8)'; g.stroke();
      g.fillStyle = '#fff3dc'; g.font = `${s === 'tie' ? 52 : 46}px "Bowlby One", Impact`; g.fillText(NAME[s].toUpperCase(), x, pz(.325), (b - a) * 569 - 34); g.font = '30px "Barlow Condensed", Impact'; g.fillText(BACCARAT[s].label, x, pz(.4));
    }
  }
  view() { return { p: this.world(0, 1.88, 1.06), l: this.world(0, .87, .2), hw: .72, hh: .56 }; }
  coinAt() { return this.world(0, 1, .4); }
  enter() { this.reset(); super.enter(); this.place(); } leave() { this.reset(); }
  reset() { clean(this.dealt); clean(this.stacks); this.hands = null; }
  place() { clean(this.stacks); this.stacks.push(chips(this.bet, this.group, mid(this.side), TY + .004, .55)); }
  onBet() { this.reset(); this.place(); }
  choose(s) { if (this.busy) return; this.side = s; this.felt.redraw(g => this.paint(g)); this.result = null; this.reset(); this.clamp(); this.place(); sfx('chip'); this.refresh(); }
  tap(hit, ray) {
    const o = this.group.worldToLocal(ray.origin.clone()), d = this.group.worldToLocal(ray.origin.clone().add(ray.direction)).sub(o), k = (TY - o.y) / d.y, x = o.x + d.x * k, z = o.z + d.z * k;
    const s = k > 0 && z > BZ[0] && z < BZ[1] && SIDES.find(n => x > BOX[n][0] && x < BOX[n][1]); if (s) this.choose(s);
  }
  async card(s, c) {
    const i = this.hands[s].length, third = i === 2, way = s === 'player' ? -1 : 1, k = new Card(c, this.group, SHOE()); this.dealt.push(k); this.dealer.deal(k);
    await k.to(HAND[s] + (third ? way * .295 : (i - .5) * .172), TY + .008, HZ, { spin: 1, scale: BIG, ry: third ? Math.PI / 2 : 0 }); await k.show(.24); this.hands[s].push(c); this.refresh(); return k;
  }
  async start() {
    if (this.busy) return; this.clamp(); const bet = this.bet, side = this.side; if (!this.take(bet)) return;
    // no choices after the deal, so the whole round is settled first and then shown
    const { player, banker } = playBaccarat(deck(8)), sc = scoreBaccarat(side, player, banker, bet, S.cents); S.cents = sc.cents; const r = this.lock(bet, sc.gross);
    this.reset(); this.place(); this.hands = { player: [], banker: [] }; const obj = { player: [], banker: [] }; sfx('shuffle'); this.dealer.ready(); this.refresh(); await wait(.45);
    for (let i = 0; i < 3; i++) for (const s of ['player', 'banker']) { const c = { player, banker }[s][i]; if (!c) continue; if (i === 2) await wait(.3); obj[s].push(await this.card(s, c)); }
    await wait(.35); (sc.winner === 'tie' ? [...obj.player, ...obj.banker] : obj[sc.winner]).forEach((c, j) => c.hop(j * .07)); await wait(.4);
    const back = sc.gross > 0; await Promise.all(this.stacks.map(s => slide(s, s.position.x, TY + .03, back ? .95 : -.4, .4))); clean(this.stacks);
    const [p, b] = [player, banker].map(baccaratValue), title = sc.winner === 'tie' ? `Tie at ${p}` : `${NAME[sc.winner]} wins, ${Math.max(p, b)} to ${Math.min(p, b)}`;
    this.pay(r, [`${money(bet)} on ${NAME[side]}, ${money(sc.gross)} back`], { title, shout: side === 'tie' && sc.winner === 'tie' ? 'TIE!' : null });
  }
  score() { const h = this.hands; return h && ['player', 'banker'].map(s => [NAME[s], h[s].length ? String(baccaratValue(h[s])) : '', s === this.side || this.side === 'tie']); }
  desc() {
    const base = { score: this.score() }; if (this.busy) return { ...base, buttons: [] };
    return { ...base, bet: this.betRow(), buttons: [{ t: 'Deal', go: () => this.start(), main: true }, ...SIDES.map(s => ({ t: NAME[s], small: BACCARAT[s].label, on: s === this.side, go: () => this.choose(s) }))] };
  }
  rules() {
    return `<p>Two hands are dealt, called Player and Banker. Bet on which one finishes closer to 9, or on a tie. You can back either hand: Player is only a name.</p><table>${SIDES.map(s => `<tr><td>${NAME[s]}</td><td>${BACCARAT[s].label}</td></tr>`).join('')}</table><p>Aces count 1, tens and face cards count 0, and only the last digit of the sum matters, so 7 and 8 make 5. On a tie, Player and Banker bets are returned. The Banker pays 5% less because it wins slightly more often. Payouts are in whole dollars, and any cents are added to your next Banker win.</p><p>Third cards follow fixed rules. If either hand has 8 or 9 after two cards, nobody draws. Otherwise Player draws on 0 to 5. Banker draws on 0 to 5 if Player stood. If Player drew, Banker always draws on 0 to 2, always stands on 7, and in between it depends on Player’s third card. Eight decks, shuffled before every round.</p>`;
  }
  update(dt) { this.dealer.update(dt, ui.eye); }
}
