// How much does the finished skill tree help? Same betting bots, with and without permanent skills.
// Not modelled: rerolls, the fourth shop item, slot, VIP and event skills (these bots only bet red at roulette).
import { SKILLS } from '../js/skills.js';
const half = SKILLS.filter(k => k.slot !== 'last' && !/2$/.test(k.slot)), sets = { none: [], half, full: SKILLS };
globalThis.localStorage = { getItem: () => null, setItem() { }, removeItem() { } };
const st = await import('../js/state.js'), R = await import('../js/rules.js'), N = +process.argv[2] || 3000;
const pref = ['red', 'tongue', 'streak', 'table', 'haggle', 'friend', 'insure', 'zero', 'dog', 'last', 'round'];
function run(buffer) {
  st.newRun();
  for (let g = 0; g < 5e4; g++) {
    const S = st.S;
    if (S.money >= S.quota * (1 + buffer) || S.level === 1 && S.money >= S.quota || S.left <= 0 && S.money >= S.quota) { st.payQuota(); st.takeOffer(S.offer.sort((a, b) => pref.indexOf(b) - pref.indexOf(a))[0]); continue; }
    if (st.isBust()) break;
    const b = Math.floor(Math.min(S.money, st.maxBet('roulette'), Math.max(5, Math.ceil((S.quota * (1 + buffer) - S.money) / 5) * 5)) / 5) * 5; if (st.canPlay('roulette', b)) break;
    st.stake('roulette', b); st.passTime(9); st.settle(st.reckon('roulette', b, R.scoreRoulette({ red: b }, R.rnd(37), st.mod).gross));
  }
  return st.S.level;
}
for (const [name, list] of Object.entries(sets)) {
  st.skills.owned = Object.fromEntries(list.map(k => [k.id, 1]));
  for (const buffer of [0, .3]) { const a = Array.from({ length: N }, () => run(buffer)).sort((x, y) => x - y), q = p => a[Math.min(N - 1, Math.floor(N * p))]; console.log(`${name.padEnd(5)} cushion ${buffer}  median ${q(.5)}  p75 ${q(.75)}  p90 ${q(.9)}  p99 ${q(.99)}  best ${a.at(-1)}  reach 10: ${(a.filter(l => l >= 10).length / N * 100).toFixed(1)}%`); }
}
