// Level-long events. `when(state)` decides eligibility; the flags are read by the games.
export const EVENTS = {
  vip:      { name: 'VIP Night', desc: 'The VIP room is open to everyone, and wins inside pay 10% more profit.', when: () => true },
  blackout: { name: 'Blackout', desc: 'Two games have lost power. They come back once you have used 6 actions.', when: () => true },
  golden:   { name: 'Golden Night', desc: 'Three of a kind pays half as much again on every slot machine.', when: () => true },
  private:  { name: 'Private Table', desc: 'The office is open. Call four cards in a row there, once, for five times your stake.', when: () => true },
  market:   { name: 'Black Market', desc: 'The office is open, and there are rare upgrades in the case on the desk.', when: () => true },
  inspect:  { name: 'Inspection', desc: 'The VIP room, the office and one game are closed for this level.', when: s => s.level >= 3 },
  lucky7:   { name: 'Lucky Seven', desc: 'A seven on a slot pay line always returns your bet. Roulette’s 7 pays 50 to 1.', when: () => true },
};
export const GAMES = ['slots', 'roulette', 'blackjack', 'highlow', 'wheel'];
export const GAME_NAMES = { slots: 'Slots', roulette: 'Roulette', blackjack: 'Blackjack', highlow: 'High or Low', wheel: 'Wheel of Fortune' };
