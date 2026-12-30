// Every balance number lives here. Change values freely; nothing else needs touching.
export const CONFIG = {
  startMoney: 500,
  levelSeconds: 300,           // time to reach each quota; stands still while a menu is open
  wheelSeconds: 15,            // what the gold wedge on the Wheel of Fortune adds
  minBet: 5,
  // Quotas for the opening levels. After the table runs out the curve below takes over for ever.
  quotaTable: [500, 750, 1200, 1800, 2500],
  quotaGrowth: 1.431,          // per level, gives $15,000 at level 10
  quotaAccelFrom: 10,          // past this level growth itself creeps up...
  quotaAccel: 0.012,           // ...by this much per level
  houseCredit: 0.65,           // share of the next quota the house advances after you pay
  tableMax: 0.5,               // biggest table bet, as a share of the quota
  slotMax: 0.12,               // biggest slot bet, as a share of the quota
  tighten: { from: 8, table: 0.08, credit: 0.05 }, // past this level limits and credit shrink a little each time
  eventChance: 0.55,           // chance that a level (from 2 on) has an event
  shopPrice: { common: 0.10, uncommon: 0.16, rare: 0.26 }, // share of the quota
  highLowFactor: 0.97,         // share of fair odds paid per High or Low call
  highLowMaxSteps: 10,
  gauntlet: { calls: 4, pays: 4, eventPays: 5 }, // the Private Table; eventPays on Private Table nights
  blackoutSeconds: 60,
  skillPointsPerQuota: 1,      // skill costs and effects are in js/skills.js
  jackpot: { base: 150, step: 3 }, // Vault jackpot multiplier, grows with every slot spin
};
export const nice = v => { // round to a tidy money figure
  if (v <= 0) return 0;
  const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1));
  return Math.round(v / (p >= 10 ? p : 5)) * (p >= 10 ? p : 5);
};
export function quotaFor(level) {
  const t = CONFIG.quotaTable;
  if (level <= t.length) return t[level - 1];
  let q = t[t.length - 1];
  for (let l = t.length + 1; l <= level; l++)
    q *= CONFIG.quotaGrowth + Math.max(0, l - CONFIG.quotaAccelFrom) * CONFIG.quotaAccel;
  return nice(q);
}
export const money = v => (v < 0 ? '-$' : '$') + Math.abs(Math.round(v)).toLocaleString('en-US');
