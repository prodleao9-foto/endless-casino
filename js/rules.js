// Pure game maths. No rendering here, so every rule can be tested on its own.
import { CONFIG } from './config.js';
export const rnd = n => Math.floor(Math.random() * n);
export const pick = a => a[rnd(a.length)];
export function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------- Slots ---------- */
const strip = s => s.split('');
// C cherry  L lemon  P plum  B bell  R bar  7 seven  W wild comet  V vault  K key  D dice
export const SLOTS = {
  fruit: {
    name: 'Orchard Boulevard', lines: 1, blurb: 'One line across the middle. Cherries pay even alone.',
    reels: [strip('LCPLBPLCRPLB7PLCPLRP'), strip('PLCPLBPRLCPLB7LPLCPR'), strip('LPBLPCLPRLPBLP7LPCLP')],
    pays: { '777': 120, RRR: 40, BBB: 20, PPP: 10, LLL: 8, CCC: 20, CC: 4, C: 1 },
  },
  neon: {
    name: 'Neon Nights', lines: 5, blurb: 'Five lines: three rows and both diagonals. Your bet is shared between them.',
    reels: [strip('LPBLDPLRPLBP7LDPLRPB'), strip('PLDBLPRLPBLDP7LPRLBP'), strip('BLPDLRPLBPLD7PLPRLBL')],
    pays: { '777': 200, DDD: 90, RRR: 50, BBB: 25, PPP: 14, LLL: 10, '7': 1.5 },
  },
  comet: {
    name: 'Brass Comet', lines: 1, blurb: 'Comets are wild. Each comet in a win doubles it.',
    reels: [strip('LPBLPRLPWLBPL7PLRPBL'), strip('PLBPWLRPLPBL7PLPRLBP'), strip('LPBLPRLPWLBPL7PLRPBL')],
    pays: { WWW: 300, '777': 60, RRR: 16, BBB: 8, PPP: 4, LLL: 3 },
  },
  vault: {
    name: 'The Vault', lines: 1, vip: true, blurb: 'Three vaults win the growing jackpot. A pair on the line re-spins the odd reel once, free.',
    reels: [strip('KRBKPBRKPV7BKPRBKPBR'), strip('RKBPKRBKPVBK7PRKBPKB'), strip('BKPRKBPKRVBPK7BKRPKB')],
    pays: { VVV: 'jackpot', '777': 60, RRR: 10, BBB: 6, PPP: 5, KKK: 4 },
  },
};
export const SYMBOL_NAMES = { C: 'Cherry', L: 'Lemon', P: 'Plum', B: 'Bell', R: 'Bar', 7: 'Seven', W: 'Comet', V: 'Vault', K: 'Key', D: 'Dice' };
export const LINES = [[1, 1, 1], [0, 0, 0], [2, 2, 2], [0, 1, 2], [2, 1, 0]];

// Upgrades can swap the commonest fruit for wilds or sevens on every reel.
export function buildReels(type, mod = () => 0) {
  return SLOTS[type].reels.map(r => {
    const s = r.slice(), swap = (sym, n) => {
      for (let k = 0; k < n; k++) {
        const c = {}; s.forEach(x => c[x] = (c[x] || 0) + 1);
        const top = Object.keys(c).filter(x => x !== '7' && x !== 'W' && x !== 'V').sort((a, b) => c[b] - c[a])[0];
        const spots = s.map((x, i) => x === top ? i : -1).filter(i => i >= 0);
        s[spots[Math.floor(spots.length / 2)]] = sym;
      }
    };
    swap('W', mod('wild')); swap('7', mod('sevens'));
    return s;
  });
}
export function windowAt(reels, stops) { // 3 reels x 3 rows, row 1 is the pay line
  return reels.map((r, i) => [-1, 0, 1].map(o => r[(stops[i] + o + r.length) % r.length]));
}
export function lineWin(type, syms, o = {}) {
  const pays = SLOTS[type].pays, wilds = syms.filter(s => s === 'W').length;
  const three = s => syms.every(x => x === s || x === 'W');
  if (wilds === 3) return { pays: pays.WWW || 100, combo: 'Three comets' };
  for (const k of Object.keys(pays)) {
    if (k.length !== 3 || k === 'WWW' || !three(k[0])) continue;
    let v = pays[k] === 'jackpot' ? (o.jackpot || CONFIG.jackpot.base) : pays[k];
    const jack = pays[k] === 'jackpot';
    if (wilds && type === 'comet') v *= 2 ** wilds;
    if (o.golden) v *= 1.5;
    return { pays: v, combo: jack ? 'JACKPOT' : 'Three ' + SYMBOL_NAMES[k[0]].toLowerCase() + 's', jackpot: jack };
  }
  if (type === 'fruit') {
    const c = syms.filter(s => s === 'C').length;
    if (c === 2) return { pays: pays.CC, combo: 'Two cherries' };
    if (c === 1 && syms[0] === 'C') return { pays: pays.C, combo: 'Cherry on the first reel' };
  }
  if (type === 'neon' && syms[1] === '7') return { pays: pays['7'], combo: 'Seven in the middle' };
  if (o.pair && (syms[0] === syms[1] || syms[1] === syms[2] || syms[0] === syms[2] || wilds))
    return { pays: o.pair, combo: 'Any pair' };
  return null;
}
// Returns total multiple of the whole bet, plus which lines won.
export function scoreSlot(type, win, o = {}) {
  const n = SLOTS[type].lines, wins = [];
  let total = 0;
  for (let i = 0; i < n; i++) {
    const w = lineWin(type, LINES[i].map((row, r) => win[r][row]), o);
    if (w) { wins.push({ ...w, line: i }); total += w.pays / n; }
  }
  if (o.lucky7 && total < 1 && win.some(r => r[1] === '7')) { total = 1; wins.push({ pays: 1, combo: 'Lucky Seven returns the bet', line: 0 }); }
  return { total, wins };
}
export const spinStops = reels => reels.map(r => rnd(r.length));
export function pairReel(syms) { // Vault: which reel is the odd one out?
  const [a, b, c] = syms;
  if (a === b && b === c) return -1;
  if (a === b) return 2; if (b === c) return 0; if (a === c) return 1;
  return -1;
}

/* ---------- Roulette (single zero) ---------- */
export const WHEEL_ORDER = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
export const REDS = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
export const colorOf = n => n === 0 ? 'green' : REDS.has(n) ? 'red' : 'black';
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const OUTSIDE = {
  red: { label: 'Red', odds: 1, nums: [...REDS] },
  black: { label: 'Black', odds: 1, nums: range(1, 36).filter(n => !REDS.has(n)) },
  odd: { label: 'Odd', odds: 1, nums: range(1, 36).filter(n => n % 2) },
  even: { label: 'Even', odds: 1, nums: range(1, 36).filter(n => n % 2 === 0) },
  low: { label: '1 to 18', odds: 1, nums: range(1, 18) },
  high: { label: '19 to 36', odds: 1, nums: range(19, 36) },
  d1: { label: 'First dozen', odds: 2, nums: range(1, 12) },
  d2: { label: 'Second dozen', odds: 2, nums: range(13, 24) },
  d3: { label: 'Third dozen', odds: 2, nums: range(25, 36) },
  c1: { label: 'Bottom column', odds: 2, nums: range(1, 36).filter(n => n % 3 === 1) },
  c2: { label: 'Middle column', odds: 2, nums: range(1, 36).filter(n => n % 3 === 2) },
  c3: { label: 'Top column', odds: 2, nums: range(1, 36).filter(n => n % 3 === 0) },
};
export function betInfo(key) { // 'red' or 'n17' or 'n17-20' or 'n17-18-20-21'
  if (OUTSIDE[key]) return OUTSIDE[key];
  const nums = key.slice(1).split('-').map(Number);
  return { nums, odds: 36 / nums.length - 1, label: (nums.length === 1 ? 'Number ' : nums.length === 2 ? 'Split ' : 'Corner ') + nums.join('/') };
}
export function scoreRoulette(bets, n, mod = () => 0, o = {}) {
  let gross = 0; const lines = [];
  for (const [key, amt] of Object.entries(bets)) {
    const b = betInfo(key), straight = b.nums.length === 1;
    if (b.nums.includes(n)) {
      let odds = b.odds;
      if (straight) odds += 5 * mod('straight');
      if (straight && n === 7 && o.lucky7) odds = Math.max(odds, 50);
      if (key === 'red') odds += 0.15 * mod('red');
      const g = amt * (odds + 1); gross += g;
      lines.push({ label: b.label, amt, odds, gross: g });
    } else if (n === 0 && b.odds === 1 && mod('zero') && !straight) {
      gross += amt; lines.push({ label: b.label + ' saved from zero', amt, odds: 0, gross: amt });
    } else if (straight && mod('neighbour')) {
      const i = WHEEL_ORDER.indexOf(n), j = WHEEL_ORDER.indexOf(b.nums[0]), d = Math.abs(i - j);
      if (d === 1 || d === 36) { gross += amt * 2; lines.push({ label: b.label + ' missed by one', amt, odds: 1, gross: amt * 2 }); }
    }
  }
  return { gross, lines };
}

/* ---------- Cards ---------- */
export const SUITS = ['spade', 'heart', 'diamond', 'club'];
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export function deck(n = 1) { const d = []; for (let k = 0; k < n; k++) for (let s = 0; s < 4; s++) for (let r = 0; r < 13; r++) d.push({ r, s }); return shuffle(d); }
export function handValue(cards) {
  let t = 0, aces = 0;
  for (const c of cards) { t += c.r === 0 ? 11 : Math.min(10, c.r + 1); if (c.r === 0) aces++; }
  while (t > 21 && aces) { t -= 10; aces--; }
  return { total: t, soft: aces > 0 };
}
export const isBlackjack = c => c.length === 2 && handValue(c).total === 21;
// hands: [{cards, stake, doubled, split}]
export function scoreBlackjack(hands, dealer, mod = () => 0, bjPays = 1.5) {
  const d = handValue(dealer).total, dBJ = isBlackjack(dealer);
  let gross = 0; const lines = [];
  hands.forEach((h, i) => {
    const v = handValue(h.cards).total, bj = isBlackjack(h.cards) && !h.split;
    const pays = Math.max(bjPays, mod('bj') ? 2 : 0);
    let g = 0, t;
    if (v === 22 && mod('soft22')) { g = h.stake; t = '22 pushes'; }
    else if (v > 21) t = 'Bust';
    else if (bj && !dBJ) { g = h.stake * (1 + pays); t = `Blackjack pays ${pays === 2 ? '2 to 1' : '3 to 2'}`; }
    else if (bj && dBJ) { g = h.stake; t = 'Both blackjack, push'; }
    else if (dBJ) t = 'Dealer blackjack';
    else if (h.cards.length >= 5 && mod('charlie')) { g = h.stake * 2; t = 'Five cards wins'; }
    else if (d > 21) { g = h.stake * 2; t = `Dealer busts, ${v} wins`; }
    else if (v > d) { g = h.stake * 2; t = `${v} beats ${d}`; }
    else if (v === d) { g = h.stake; t = `Push on ${v}`; }
    else t = `${d} beats ${v}`;
    if (!g && h.doubled && mod('doubleBack')) { g = h.stake / 2; t += ', half the double back'; }
    gross += g; lines.push({ label: (hands.length > 1 ? `Hand ${i + 1}: ` : '') + t, gross: g, stake: h.stake });
  });
  return { gross, lines };
}

/* ---------- Baccarat ---------- */
export const BACCARAT = { player: { pays: 1, label: '1 to 1' }, tie: { pays: 9, label: '9 to 1' }, banker: { pays: .95, label: '0.95 to 1' } };
export const baccaratValue = cards => cards.reduce((t, c) => t + (c.r > 8 ? 0 : c.r + 1), 0) % 10;
// Deals a whole round from the end of `d`: Player, Banker, Player, Banker, then the third cards.
export function playBaccarat(d) {
  const player = [d.pop()], banker = [d.pop()]; player.push(d.pop()); banker.push(d.pop());
  const p = baccaratValue(player), b = baccaratValue(banker); if (p >= 8 || b >= 8) return { player, banker };
  if (p > 5) { if (b <= 5) banker.push(d.pop()); return { player, banker }; }
  player.push(d.pop()); const t = baccaratValue([player[2]]);
  if (b <= 2 || b === 3 && t !== 8 || b === 4 && t >= 2 && t <= 7 || b === 5 && t >= 4 && t <= 7 || b === 6 && (t === 6 || t === 7)) banker.push(d.pop());
  return { player, banker };
}
// `cents` is what earlier Banker wins left over. Payouts are whole dollars, and the rest waits for the next win.
export function scoreBaccarat(side, player, banker, stake, cents = 0) {
  const p = baccaratValue(player), b = baccaratValue(banker), winner = p > b ? 'player' : b > p ? 'banker' : 'tie';
  if (side !== winner) return { gross: winner === 'tie' ? stake : 0, winner, cents };
  const due = Math.round(stake * BACCARAT[side].pays * 100) + cents, whole = Math.floor(due / 100);
  return { gross: stake + whole, winner, cents: due - whole * 100 };
}

/* ---------- High or Low ---------- */
export function highLowOdds(card, rest, mod = () => 0) {
  const f = CONFIG.highLowFactor + 0.05 * mod('hlFactor'), hi = rest.filter(c => c.r > card.r).length, lo = rest.filter(c => c.r < card.r).length;
  const m = n => n ? Math.max(1.01, f * rest.length / n) : 0;
  return { hi: m(hi), lo: m(lo), pHi: hi / rest.length, pLo: lo / rest.length };
}
export const callRight = (prev, next, up, mod = () => 0) => next.r === prev.r ? !!mod('ties') : up ? next.r > prev.r : next.r < prev.r;

/* ---------- Wheel of Fortune ---------- */
export function wheelWedges(mod = () => 0) {
  const w = [0, 2, 0, 1, 0, 3, 0, 1, 0, 2, 0, 1, 0, 5, 0, 1, 0, 'A', 0, 2, 0, 3, 0, 1];
  const swap = [4, 12, 18, 22]; // these blanks can be greased into x2
  for (let i = 0; i < 2 * mod('grease'); i++) w[swap[i]] = 2;
  return w;
}
