// The run: money, actions, quota, upgrades, events, saving. Emits events; knows nothing about graphics.
import { CONFIG, quotaFor, nice, money } from './config.js';
import { byId, rollUpgrades } from './upgrades.js';
import { EVENTS, GAMES } from './events.js';
import { SKILLS, skillById } from './skills.js';
import { pick, shuffle } from './rules.js';
const SAVE = 'casino.run.v1', REC = 'casino.records.v1', SET = 'casino.settings.v1', SKL = 'casino.skills.v1';
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
const subs = {};
export const on = (e, f) => (subs[e] ||= []).push(f);
export const emit = (e, d) => (subs[e] || []).forEach(f => f(d));

export const settings = Object.assign({ music: .5, sfx: .8, ambient: .5, flash: true, sens: 1, invert: false, bob: true, quality: 'auto' }, store.get(SET) || {});
export const saveSettings = () => { store.set(SET, settings); emit('settings'); };
export const records = Object.assign({ level: 0, earned: 0, payout: 0, quotas: 0, runs: 0, games: 0, longest: 0 }, store.get(REC) || {});

export let S = null; // current run
// Permanent progress. Kept apart from the run, so bankruptcy and new runs never touch it.
export const skills = Object.assign({ points: 0, earned: 0, owned: {} }, store.get(SKL) || {});
const skillMod = key => { let t = 0; for (const id in skills.owned) t += skillById[id]?.fx[key] || 0; return t; };
export const skillState = id => { const k = skillById[id]; return skills.owned[id] ? 'owned' : !k.needs.every(n => skills.owned[n]) ? 'locked' : skills.points < k.cost ? 'short' : 'ready'; };
export function learnSkill(id) {
  if (!skillById[id] || skillState(id) !== 'ready') return false;
  skills.points -= skillById[id].cost; skills.owned[id] = 1; store.set(SKL, skills); emit('skills'); if (S) emit('change'); return true;
}
// Run upgrades and permanent skills add up here, so every game reads both through one call.
export const mod = key => { let t = 0; if (S) { for (const id in S.owned) t += (byId[id]?.fx[key] || 0) * S.owned[id]; t += skillMod(key); } return t; };
// Names whatever is behind a bonus, for the printed sum.
const from = key => [...Object.keys(S.owned).map(id => byId[id]), ...SKILLS.filter(k => skills.owned[k.id])].filter(u => u?.fx[key]).map(u => u.name).join(' + ');
export const hasSave = () => { const s = store.get(SAVE); return s && s.money !== undefined ? s : null; };
export const save = () => { if (S && !S.over) { S.saved = true; store.set(SAVE, S); } };

function rollEvent() {
  if (S.level < 2 || Math.random() > CONFIG.eventChance + mod('eventChance')) return null;
  const ids = Object.keys(EVENTS).filter(k => EVENTS[k].when(S) && k !== S.lastEvent && !(k === 'inspect' && mod('noInspect')));
  const id = pick(ids), e = { id, closed: [] };
  if (id === 'blackout') e.closed = shuffle(GAMES.slice()).slice(0, 2);
  if (id === 'inspect') e.closed = [pick(GAMES)];
  if (id === 'market') e.stock = rollUpgrades(S.owned, 3, true);
  return e;
}
const blackoutFor = () => CONFIG.blackoutActions - mod('blackout');
export const eventDesc = id => EVENTS[id].desc.replace('{blackout}', blackoutFor());
const levelQuota = () => nice(quotaFor(S.level) * (1 - mod('quotaCut')));
function openLevel() {
  S.quota = levelQuota();
  S.actionsMax = S.actions = CONFIG.actionsPerLevel + mod('actions');
  S.used = 0; S.insured = 0; S.seen = {}; S.gauntletDone = S.firstWon = S.cushioned = S.overtime = false;
  S.event = rollEvent(); S.lastEvent = S.event?.id;
  S.shop = rollUpgrades(S.owned, 3 + mod('shopSlots')).map(id => ({ id, sold: false }));
}
export function newRun() {
  S = { money: CONFIG.startMoney + skillMod('startCash'), level: 1, owned: {}, streak: 0, spins: 0, jackpot: CONFIG.jackpot.base, offer: null,
    stats: { earned: 0, payout: 0, quotas: 0, games: 0, time: 0, by: {} }, bets: {}, pending: 0 };
  openLevel(); records.runs++; store.set(REC, records); save(); emit('level'); emit('change');
}
export function continueRun() {
  const s = store.get(SAVE); if (!s) return false;
  S = s; if (S.pending) { S.money += S.pending; S.pending = 0; }
  if (!S.offer) rescue(); save(); emit('level'); emit('change'); return true;
}
export const leaveRun = () => { save(); S = null; };
// Every room and game is open from level 1. Only an Inspection shuts these doors.
export const vipOpen = () => !!S && (S.event?.id !== 'inspect' || mod('vip') > 0);
export const officeOpen = () => !!S && S.event?.id !== 'inspect';
// Why can't I play this? null means you can.
export function blocked(game) {
  if (!S) return 'Closed';
  const c = S.event?.closed || [];
  if (c.includes(game)) {
    if (S.event.id === 'inspect') return 'Closed for inspection this level';
    const left = blackoutFor() - S.used; if (left > 0) return `No power. Back after ${left} more action${left === 1 ? '' : 's'}`;
  }
  return null;
}
export function maxBet(game, boost = 1) {
  const base = game === 'slots' ? CONFIG.slotMax : CONFIG.tableMax;
  const t = 1 + CONFIG.tighten.table * Math.max(0, S.level - CONFIG.tighten.from);
  return Math.max(CONFIG.minBet, Math.floor(nice(quotaFor(S.level) * base * boost * (1 + mod('maxBet')) / t) / 5) * 5);
}
// Will this play use an action?
export function isFree(game) {
  if (mod('variety') && !S.seen[game]) return 'Variety Act';
  if (game === 'slots' && mod('freePull') && S.spins % 3 === 2) return 'Greased Lever';
  return null;
}
export function canPlay(game, amt) {
  if (amt < CONFIG.minBet) return 'Place a bet';
  if (amt > S.money) return 'Not enough money';
  if (S.actions <= 0 && !isFree(game)) return S.money >= S.quota ? 'No actions left. Pay the cashier' : 'No actions left';
  return null;
}
// Take the stake and use an action. `pending` is what a reload would give back.
export function stake(game, amt, pending = amt) {
  const free = isFree(game);
  S.money -= amt;
  if (!free) S.actions--;
  S.used++; S.seen[game] = 1;
  if (game === 'slots') { S.spins++; S.jackpot += CONFIG.jackpot.step; }
  S.stats.games++; S.stats.by[game] = (S.stats.by[game] || 0) + 1;
  S.pending = pending; save(); emit('change');
  return free;
}
export function raise(amt) { S.money -= amt; S.pending += amt; save(); emit('change'); }
// All bonuses are worked out here, and listed so the player can see the sum.
export function reckon(game, staked, gross, o = {}) {
  const notes = [], profit = gross - staked; let total = gross;
  const add = (label, v, k) => { v = Math.round(v); if (v) { total += v; notes.push({ label, v, k }); } };
  if (profit > 0) {
    if (mod('profit')) add(from('profit'), profit * mod('profit'));
    const st = Math.min(5, S.streak); if (mod('streak') && st) add(`${from('streak')}, ${st} in a row`, profit * mod('streak') * st);
    if (mod('lastCall') && S.actions < 3) add('Last Call', profit * mod('lastCall'));
    if (mod('underdog') && S.money < S.quota / 4) add('Underdog', profit * mod('underdog'));
    if (o.vip && S.event?.id === 'vip') add('VIP Night', profit * .1);
    if (o.vip && mod('vipProfit')) add(from('vipProfit'), profit * mod('vipProfit'));
    if (mod('bigWin') && gross >= staked * 8) add(from('bigWin'), profit * mod('bigWin'));
    if (mod('comeback') && S.cold >= 3) add(from('comeback'), profit * mod('comeback'));
    if (mod('firstWin') && !S.firstWon) add(from('firstWin'), profit * mod('firstWin'));
  } else if (gross <= 0) {
    if (S.insured < mod('insure')) add('Insurance Policy', Math.min(staked, S.quota * .2), 'insure');
    else if (game === 'slots' && mod('slotRefund')) add(from('slotRefund'), staked * mod('slotRefund'));
    else if (game === 'wheel' && mod('wheelRefund')) add('Padded Pegs', staked * mod('wheelRefund'));
    if (mod('cushion') && !S.cushioned && S.insured >= mod('insure')) add(from('cushion'), Math.min(staked * mod('cushion'), S.quota * .05), 'cushion');
  }
  return { total: Math.round(total), notes, staked, base: gross };
}
export function hold(r) { S.pending = r.total; save(); } // result known, animation still playing
export function settle(r) {
  const profit = r.total - r.staked;
  if (r.notes.some(n => n.k === 'insure')) S.insured++;
  if (r.notes.some(n => n.k === 'cushion')) S.cushioned = true;
  if (profit > 0) { S.streak++; S.cold = 0; S.firstWon = true; S.stats.earned += profit; } else if (profit < 0) { S.streak = 0; S.cold = (S.cold || 0) + 1; }
  S.stats.payout = Math.max(S.stats.payout, r.total > r.staked ? r.total : 0);
  S.money += r.total; S.pending = 0; rescue(); save(); emit('change');
}
// The two abilities that step in just before a run would end.
function rescue() {
  const extra = mod('overtime') && !S.overtime;
  if (mod('parachute') && !S.bailed && S.money < CONFIG.minBet && (S.actions > 0 || extra)) {
    const v = Math.max(CONFIG.minBet, nice(S.quota * mod('parachute'))); S.bailed = true; S.money += v; emit('rescue', `${from('parachute')}: ${money(v)} to get back on your feet`);
  }
  if (extra && S.actions <= 0 && S.money >= CONFIG.minBet && S.money < S.quota) {
    S.overtime = true; S.actions += mod('overtime'); S.actionsMax = Math.max(S.actionsMax, S.actions); emit('rescue', `${from('overtime')}: ${mod('overtime')} more actions`);
  }
}
export const isBust = () => S && !S.pending && (S.money < CONFIG.minBet || (S.actions <= 0 && S.money < S.quota && !canStillPlay()));
const canStillPlay = () => mod('variety') && GAMES.some(g => !S.seen[g] && !blocked(g));
export const endReason = () => S.money < CONFIG.minBet ? 'You ran out of money.' : 'You ran out of actions before you could pay.';

export const nextCredit = () => nice(quotaFor(S.level + 1) * (CONFIG.houseCredit + mod('credit')) / (1 + CONFIG.tighten.credit * Math.max(0, S.level - CONFIG.tighten.from)));
export function payQuota() {
  if (!S || S.offer || S.money < S.quota) return false; // an open offer means this quota is already paid
  S.money -= S.quota; S.stats.quotas++; S.rerolled = false; S.offer = rollUpgrades(S.owned, 3 + mod('offerSlots'));
  skills.points += CONFIG.skillPointsPerQuota; skills.earned += CONFIG.skillPointsPerQuota; store.set(SKL, skills); emit('skills');
  save(); emit('change'); return true;
}
export const canReroll = () => !!S?.offer?.length && !S.rerolled && mod('reroll') > 0;
export function rerollOffer() {
  if (!canReroll()) return false;
  const next = rollUpgrades(S.owned, S.offer.length, false, S.offer); if (!next.length) return false;
  S.offer = next; S.rerolled = true; save(); return true;
}
// What Money in the Bank adds to `left`, the cash remaining after paying `quota`.
export const interestOn = (left, quota) => Math.round(Math.min(Math.max(0, left) * mod('interest'), quota * .05));
export function takeOffer(id) {
  S.money += interestOn(S.money, S.quota);
  if (id) S.owned[id] = (S.owned[id] || 0) + 1;
  S.offer = null;
  const credit = nextCredit(); S.level++; S.money += credit; S.lastCredit = credit;
  openLevel(); save(); emit('level'); emit('change'); return credit;
}
export const priceOf = id => Math.max(5, nice(quotaFor(S.level) * CONFIG.shopPrice[byId[id].rar] * (1 - mod('shopCut'))));
export function buy(id) {
  const p = priceOf(id); if (S.money - p < CONFIG.minBet) return false;
  const a = mod('actions');
  S.money -= p; S.owned[id] = (S.owned[id] || 0) + 1;
  S.actions += mod('actions') - a; S.actionsMax += mod('actions') - a;
  const it = S.shop.find(x => x.id === id && !x.sold); if (it) it.sold = true;
  save(); emit('change'); emit('bought', id); return true;
}
export function addActions(n) { S.actions += n; S.actionsMax = Math.max(S.actionsMax, S.actions); save(); emit('change'); }
export function endRun() {
  S.over = true; const s = S.stats, best = {};
  const up = (k, v) => { if (v > records[k]) { records[k] = v; best[k] = true; } };
  const prev = records.level;
  up('level', S.level); up('earned', s.earned); up('payout', s.payout); up('quotas', s.quotas); up('longest', s.time);
  records.games += s.games; store.set(REC, records); store.del(SAVE);
  return { best, prev };
}
export { money, CONFIG };
