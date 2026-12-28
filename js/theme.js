// Each game's own colours and words. Looks only: nothing here touches odds or payouts.
export const THEME = {
  fruit: { a: '#e3263b', b: '#ffc23d', panel: '#8a1626', big: 'JUICY!', bits: [0xe3263b, 0xffc23d, 0x3fae4a, 0xffe9b0] },
  neon: { a: '#2f6bff', b: '#ff4f9a', panel: '#1b2a86', big: 'ELECTRIC!', bits: [0x2f8bff, 0xff4f9a, 0x32e0d0, 0xffffff] },
  comet: { a: '#0f9a5c', b: '#ffd34a', panel: '#0a5a3a', big: 'BLAST OFF!', bits: [0x19c27a, 0xffd34a, 0xf08030, 0xfff3dc] },
  vault: { a: '#7a3cc0', b: '#ffc23d', panel: '#43206e', big: 'CRACKED IT!', bits: [0x9a5cf0, 0xffc23d, 0xc9d3de, 0xffe7a8] },
  roulette: { a: '#d22b35', b: '#12a060', panel: '#0e5a38', big: 'RIGHT ON IT!', bits: [0xd22b35, 0x12a060, 0x2a1a28, 0xffd36b] },
  blackjack: { a: '#12a060', b: '#ffd36b', panel: '#0c5238', big: 'CLASS ACT!', bits: [0x12a060, 0xffd36b, 0xfff3dc, 0xd22b35] },
  vip: { a: '#8a3fc0', b: '#ffd36b', panel: '#4d1f63', big: 'HIGH ROLLER!', bits: [0x9a5cf0, 0xffd36b, 0xfff3dc, 0x5a2560] },
  baccarat: { a: '#17a0b0', b: '#ffd36b', panel: '#0b4d58', big: 'BRAVO!', bits: [0x17a0b0, 0xffd36b, 0xfff3dc, 0xd22b35] },
  highlow: { a: '#2f8fd8', b: '#ff6a3c', panel: '#16477a', big: 'COLD NERVE!', bits: [0x2f8fd8, 0xff6a3c, 0xfff3dc, 0xffd36b] },
  wheel: { a: '#ff8a2a', b: '#8a4fe0', panel: '#7a3a10', big: 'BIG SPIN!', bits: [0xff8a2a, 0x8a4fe0, 0x17b5a4, 0xffd34a, 0xe3263b] },
};
// Rooms: the colour that gathers at the edge of the picture, and which band mix plays.
export const zoneOf = (x, z) => x < -14 ? z > 2 ? 'shop' : 'office' : x > 14 ? z > 1 ? 'vip' : 'lounge' : z > 12 ? 'foyer' : x < -7 && z < 6 ? 'slots' : 'hall';
export const TINT = { hall: 0x8a2440, slots: 0x7a2a8a, foyer: 0x8a4a20, lounge: 0x146a78, vip: 0x5a2aa0, shop: 0x9a4a1a, office: 0x2a5a40 };
