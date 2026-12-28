// The permanent skill tree. Each skill is data: `fx` keys are summed by state.mod(key), the same way upgrades are.
// Every branch has the same shape: a root, two paths of two, and a last skill that needs both paths.
export const BRANCHES = [
  { id: 'fortune', name: 'Fortune', line: 'Make luck pay a little more.', color: '#b3202f' },
  { id: 'finance', name: 'Finance', line: 'Start richer. Owe less.', color: '#0f6b46' },
  { id: 'strategy', name: 'Strategy', line: 'More time, better choices.', color: '#1c5279' },
  { id: 'influence', name: 'Influence', line: 'Know the right people.', color: '#63306f' },
];
// slot: root, a1, b1 (first step of each path), a2, b2 (second step), last
export const SKILLS = [
  { id: 'lapel', branch: 'fortune', slot: 'root', cost: 1, needs: [], icon: 'clover', name: 'Lucky Lapel', fx: { profit: .02 }, desc: 'Profit on every win is 2% bigger.' },
  { id: 'warm', branch: 'fortune', slot: 'a1', cost: 1, needs: ['lapel'], icon: 'slot', name: 'Warm Reels', fx: { slotRefund: .04 }, desc: 'Losing slot spins give back 4% of the bet.' },
  { id: 'roll', branch: 'fortune', slot: 'b1', cost: 1, needs: ['lapel'], icon: 'dice', name: 'On a Roll', fx: { streak: .01 }, desc: 'Each win in a row adds 1% to your profit, up to five wins.' },
  { id: 'shoe', branch: 'fortune', slot: 'a2', cost: 2, needs: ['warm'], icon: 'horseshoe', name: 'Horseshoe', fx: { bigWin: .05 }, desc: 'Wins that pay 8 times the bet or more earn 5% more profit.' },
  { id: 'comeback', branch: 'fortune', slot: 'b2', cost: 2, needs: ['roll'], icon: 'fire', name: 'Comeback', fx: { comeback: .15 }, desc: 'After three losses in a row, your next win earns 15% more profit.' },
  { id: 'crown', branch: 'fortune', slot: 'last', cost: 3, needs: ['shoe', 'comeback'], icon: 'crown', name: 'House Favourite', fx: { firstWin: .2 }, desc: 'Your first win of each level earns 20% more profit.' },

  { id: 'envelope', branch: 'finance', slot: 'root', cost: 1, needs: [], icon: 'envelope', name: 'Starter Envelope', fx: { startCash: 50 }, desc: 'Every new run starts with $50 more.' },
  { id: 'ledger', branch: 'finance', slot: 'a1', cost: 1, needs: ['envelope'], icon: 'ledger', name: 'Good Credit', fx: { credit: .03 }, desc: 'House credit after each quota grows by 3% of the next quota.' },
  { id: 'regular', branch: 'finance', slot: 'b1', cost: 1, needs: ['envelope'], icon: 'tag', name: 'Regular Customer', fx: { shopCut: .1 }, desc: 'Shop and black market prices drop 10%.' },
  { id: 'fine', branch: 'finance', slot: 'a2', cost: 2, needs: ['ledger'], icon: 'cut', name: 'Fine Print', fx: { quotaCut: .03 }, desc: 'Every quota after the current one is 3% lower.' },
  { id: 'safe', branch: 'finance', slot: 'b2', cost: 2, needs: ['regular'], icon: 'safe', name: 'Money in the Bank', fx: { interest: .05 }, desc: 'Money left after paying a quota grows 5%, by at most 5% of that quota.' },
  { id: 'chute', branch: 'finance', slot: 'last', cost: 3, needs: ['fine', 'safe'], icon: 'parachute', name: 'Golden Parachute', fx: { parachute: .1 }, desc: 'Once per run, going broke with actions left hands you 10% of the quota.' },

  { id: 'minute', branch: 'strategy', slot: 'root', cost: 1, needs: [], icon: 'clock', name: 'Extra Minute', fx: { actions: 1 }, desc: '+1 gambling action every level.' },
  { id: 'stock', branch: 'strategy', slot: 'a1', cost: 1, needs: ['minute'], icon: 'case', name: 'Back Room Stock', fx: { shopSlots: 1 }, desc: 'The upgrade shop stocks four upgrades instead of three.' },
  { id: 'cushion', branch: 'strategy', slot: 'b1', cost: 1, needs: ['minute'], icon: 'feather', name: 'Soft Cushion', fx: { cushion: .25 }, desc: 'Your first uninsured losing bet each level gives back 25%, up to 5% of the quota.' },
  { id: 'second', branch: 'strategy', slot: 'a2', cost: 2, needs: ['stock'], icon: 'eye', name: 'Second Opinion', fx: { reroll: 1 }, desc: 'Once after each quota, swap the upgrades on offer for new ones.' },
  { id: 'night', branch: 'strategy', slot: 'b2', cost: 2, needs: ['cushion'], icon: 'moon', name: 'Long Night', fx: { actions: 1 }, desc: '+1 more gambling action every level.' },
  { id: 'overtime', branch: 'strategy', slot: 'last', cost: 3, needs: ['second', 'night'], icon: 'hourglass', name: 'Overtime', fx: { overtime: 2 }, desc: 'Once per level, running out of actions while short of the quota gives you 2 more.' },

  { id: 'face', branch: 'influence', slot: 'root', cost: 1, needs: [], icon: 'hand', name: 'Known Face', fx: { maxBet: .05 }, desc: 'Maximum bet is about 5% higher in every game.' },
  { id: 'word', branch: 'influence', slot: 'a1', cost: 1, needs: ['face'], icon: 'news', name: 'Word on the Street', fx: { eventChance: .1 }, desc: 'Special events are more likely: 65% of levels instead of 55%, from level 2.' },
  { id: 'union', branch: 'influence', slot: 'b1', cost: 1, needs: ['face'], icon: 'lamp', name: 'Union Man', fx: { blackout: 3 }, desc: 'Blackouts end after 3 actions instead of 6.' },
  { id: 'rope', branch: 'influence', slot: 'a2', cost: 2, needs: ['word'], icon: 'key', name: 'Velvet Rope', fx: { vipProfit: .04 }, desc: 'Wins in the VIP room earn 4% more profit.' },
  { id: 'badge', branch: 'influence', slot: 'b2', cost: 2, needs: ['union'], icon: 'badge', name: 'Friend at City Hall', fx: { noInspect: 1 }, desc: 'Inspections never happen on your levels.' },
  { id: 'made', branch: 'influence', slot: 'last', cost: 3, needs: ['rope', 'badge'], icon: 'hat', name: 'Inner Circle', fx: { offerSlots: 1 }, desc: 'Choose from four upgrades after every quota instead of three.' },
];
export const skillById = Object.fromEntries(SKILLS.map(s => [s.id, s]));
