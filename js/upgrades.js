// Each upgrade is data: `fx` keys are summed by state.mod(key). Add an entry and it works everywhere.
export const UPGRADES = [
  { id: 'round', name: 'One More Round', icon: 'clock', rar: 'common', max: 5, game: 'All', fx: { seconds: 30 }, desc: '30 more seconds every level.' },
  { id: 'friend', name: 'Friend of the House', icon: 'hand', rar: 'common', max: 3, game: 'All', fx: { credit: .10 }, desc: 'House credit after each quota grows by 10% of the next quota.' },
  { id: 'haggle', name: 'Hard Bargain', icon: 'cut', rar: 'uncommon', max: 3, game: 'All', fx: { quotaCut: .06 }, desc: 'Every future quota is 6% lower.' },
  { id: 'table', name: 'Bigger Table', icon: 'chip', rar: 'common', max: 3, game: 'All', fx: { maxBet: .5 }, desc: 'Maximum bet is raised by half in every game.' },
  { id: 'tongue', name: 'Silver Tongue', icon: 'coin', rar: 'uncommon', max: 5, game: 'All', fx: { profit: .08 }, desc: 'Profit on every win is 8% bigger.' },
  { id: 'streak', name: 'Hot Streak', icon: 'fire', rar: 'uncommon', max: 2, game: 'All', fx: { streak: .06 }, desc: 'Each win in a row adds 6% to your profit, up to five wins. A loss resets it.' },
  { id: 'last', name: 'Last Call', icon: 'glass', rar: 'common', max: 2, game: 'All', fx: { lastCall: .35 }, desc: 'Wins in the last 30 seconds of a level earn 35% more profit.' },
  { id: 'dog', name: 'Underdog', icon: 'dog', rar: 'common', max: 2, game: 'All', fx: { underdog: .25 }, desc: 'Win 25% more profit while your money is under a quarter of the quota.' },
  { id: 'insure', name: 'Insurance Policy', icon: 'umbrella', rar: 'uncommon', max: 2, game: 'All', fx: { insure: 1 }, desc: 'Your first losing bet each level comes back, up to 20% of the quota.' },
  { id: 'variety', name: 'Variety Act', icon: 'mask', rar: 'uncommon', max: 1, game: 'All', fx: { variety: 8 }, desc: 'Your first play of each different game every level adds 8 seconds.' },
  { id: 'broker', name: 'Quiet Broker', icon: 'case', rar: 'common', max: 2, game: 'Shop', fx: { shopCut: .25 }, desc: 'Shop and black market prices drop 25%.' },
  { id: 'vip', name: 'Gold Key', icon: 'key', rar: 'uncommon', max: 1, game: 'VIP', fx: { vip: 1, vipProfit: .06 }, desc: 'Wins in the VIP room earn 6% more profit, and inspections never close it to you.' },
  { id: 'coin', name: 'Loose Coin Return', icon: 'slot', rar: 'common', max: 3, game: 'Slots', fx: { slotRefund: .12 }, desc: 'Losing slot spins give back 12% of the bet.' },
  { id: 'wild', name: 'Comet Dust', icon: 'comet', rar: 'rare', max: 2, game: 'Slots', fx: { wild: 1 }, desc: 'One common symbol on every reel becomes a wild comet.' },
  { id: 'sevens', name: 'Extra Sevens', icon: 'seven', rar: 'uncommon', max: 2, game: 'Slots', fx: { sevens: 1 }, desc: 'One common symbol on every reel becomes a seven.' },
  { id: 'pair', name: 'Two of a Kind', icon: 'pair', rar: 'rare', max: 1, game: 'Slots', fx: { pair: .4 }, desc: 'New combination: any pair on a slot line pays 0.4 times that line’s bet.' },
  { id: 'fifth', name: 'Greased Lever', icon: 'lever', rar: 'common', max: 1, game: 'Slots', fx: { freePull: 3 }, desc: 'Every third slot spin adds 3 seconds.' },
  { id: 'zero', name: 'Zero Hour', icon: 'zero', rar: 'common', max: 1, game: 'Roulette', fx: { zero: 1 }, desc: 'When zero hits, even-money bets are returned in full.' },
  { id: 'straight', name: 'Straight Shooter', icon: 'target', rar: 'rare', max: 2, game: 'Roulette', fx: { straight: 1 }, desc: 'Single numbers pay 5 to 1 more: 40 to 1 instead of 35 to 1.' },
  { id: 'neigh', name: 'Good Neighbours', icon: 'house', rar: 'uncommon', max: 1, game: 'Roulette', fx: { neighbour: 1 }, desc: 'A single number that misses by one pocket on the wheel returns double its chips.' },
  { id: 'red', name: 'Crimson Tie', icon: 'tie', rar: 'uncommon', max: 2, game: 'Roulette', fx: { red: 1 }, desc: 'Red pays an extra 15%: 1.15 to 1.' },
  { id: 'bj', name: 'Two to One', icon: 'ace', rar: 'common', max: 1, game: 'Blackjack', fx: { bj: 1 }, desc: 'Blackjack pays 2 to 1 instead of 3 to 2.' },
  { id: 'soft', name: 'Soft Landing', icon: 'feather', rar: 'rare', max: 1, game: 'Blackjack', fx: { soft22: 1 }, desc: 'Busting with exactly 22 is a push.' },
  { id: 'charlie', name: 'Full Hand', icon: 'five', rar: 'uncommon', max: 1, game: 'Blackjack', fx: { charlie: 1 }, desc: 'Five cards without busting wins, unless the dealer has blackjack.' },
  { id: 'dback', name: 'Safety Net', icon: 'net', rar: 'common', max: 1, game: 'Blackjack', fx: { doubleBack: 1 }, desc: 'Lose a doubled hand and half its stake comes back.' },
  { id: 'ties', name: 'Friendly Ties', icon: 'link', rar: 'rare', max: 1, game: 'High or Low', fx: { ties: 1 }, desc: 'A matching card counts as a correct call.' },
  { id: 'hlf', name: 'Steady Nerve', icon: 'eye', rar: 'uncommon', max: 2, game: 'High or Low', fx: { hlFactor: 1 }, desc: 'Every correct call multiplies 5% closer to, and past, fair odds.' },
  { id: 'grease', name: 'Oiled Axle', icon: 'wheel', rar: 'uncommon', max: 2, game: 'Wheel', fx: { grease: 1 }, desc: 'Two blank wedges on the Wheel of Fortune become ×2.' },
  { id: 'padded', name: 'Padded Pegs', icon: 'peg', rar: 'common', max: 2, game: 'Wheel', fx: { wheelRefund: .2 }, desc: 'Blank wedges on the Wheel of Fortune give back 20% of the bet.' },
];
export const byId = Object.fromEntries(UPGRADES.map(u => [u.id, u]));
const W = { common: 6, uncommon: 4, rare: 1.6 };
export function rollUpgrades(owned, n = 3, rareOnly = false, exclude = []) {
  let pool = UPGRADES.filter(u => (owned[u.id] || 0) < u.max && !exclude.includes(u.id));
  if (rareOnly) { const r = pool.filter(u => u.rar === 'rare'); pool = r.length >= n ? r : r.concat(pool.filter(u => u.rar === 'uncommon')); }
  const out = [];
  while (out.length < n && pool.length) {
    let t = Math.random() * pool.reduce((s, u) => s + W[u.rar], 0), i = 0;
    while ((t -= W[pool[i].rar]) > 0 && i < pool.length - 1) i++;
    out.push(pool.splice(i, 1)[0].id);
  }
  return out;
}
