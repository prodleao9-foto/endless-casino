// Level-long events. `when(state)` decides eligibility; the flags are read by the games.
export const EVENTS = {
  vip:      { name: 'VIP Night', desc: 'Wins in the VIP room pay 10% more profit tonight.', when: () => true },
  blackout: { name: 'Blackout', desc: 'Two games have lost power. They come back after {blackout} seconds.', when: () => true },
  golden:   { name: 'Golden Night', desc: 'Three of a kind pays half as much again on every slot machine.', when: () => true },
  private:  { name: 'Private Table', desc: 'The Private Table in the office pays five times your stake tonight instead of four.', when: () => true },
  market:   { name: 'Black Market', desc: 'There are rare upgrades in the case on the office desk.', when: () => true },
  inspect:  { name: 'Inspection', desc: 'The VIP room, the office and one game are closed for this level.', when: s => s.level >= 3 },
  lucky7:   { name: 'Lucky Seven', desc: 'A seven on a slot pay line always returns your bet. Roulette’s 7 pays 50 to 1.', when: () => true },
};
export const GAMES = ['slots', 'roulette', 'blackjack', 'baccarat', 'highlow', 'wheel'];
export const GAME_NAMES = { slots: 'Slots', roulette: 'Roulette', blackjack: 'Blackjack', baccarat: 'Baccarat', highlow: 'High or Low', wheel: 'Wheel of Fortune' };
