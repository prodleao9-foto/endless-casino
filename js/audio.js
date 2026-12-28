// All sound is synthesised here: a jazz-funk band with written riffs, a murmuring room, mechanical effects,
// and one instrument per game for its wins. Stingers use the chord the band is on, so they always fit the music.
import { settings } from './state.js';
let ac, music, sfxBus, amb, noiseBuf, verb, duck, cur; const part = {};
const now = () => ac.currentTime, R = (a, b) => a + Math.random() * (b - a);
export function startAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ac = new A(); const out = ac.createDynamicsCompressor(); out.connect(ac.destination);
  music = ac.createGain(); sfxBus = ac.createGain(); amb = ac.createGain(); duck = ac.createGain(); duck.connect(out); music.connect(duck); sfxBus.connect(out); amb.connect(out); cur = sfxBus;
  for (const k of ['drums', 'bass', 'keys', 'brass', 'noir']) { part[k] = ac.createGain(); part[k].connect(music); } part.noir.gain.value = 0;
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ir = ac.createBuffer(2, ac.sampleRate * 1.1, ac.sampleRate); for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 3.2); }
  verb = ac.createConvolver(); verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = .22; verb.connect(vg); vg.connect(out); sfxBus.connect(verb); const mv = ac.createGain(); mv.gain.value = .5; part.brass.connect(mv); part.noir.connect(mv); part.keys.connect(mv); mv.connect(verb);
  levels(); room(); band();
  document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume());
}
export function levels() { if (!ac) return; const t = now(); music.gain.setTargetAtTime(settings.music * .5, t, .1); sfxBus.gain.setTargetAtTime(settings.sfx, t, .05); amb.gain.setTargetAtTime(settings.ambient * .6, t, .1); }
function tone(f, t, len, o = {}) {
  const os = ac.createOscillator(), g = ac.createGain(); os.type = o.type || 'sine'; os.frequency.setValueAtTime(f, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + len);
  const v = o.v ?? .2; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.a || .004)); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  let n = os; if (o.lp) { const f2 = ac.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.setValueAtTime(o.lp, t); if (o.lpTo) f2.frequency.exponentialRampToValueAtTime(o.lpTo, t + len); f2.Q.value = o.q || 1; os.connect(f2); n = f2; }
  n.connect(g); if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.4; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * o.vib, t + len * .5); l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(t + len + .03); }
  g.connect(o.bus || cur); os.start(t); os.stop(t + len + .03);
}
function hiss(t, len, o = {}) {
  const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = noiseBuf; f.type = o.ft || 'bandpass'; f.frequency.setValueAtTime(o.f || 2000, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + len); f.Q.value = o.q || 1;
  g.gain.setValueAtTime(o.a ? .0001 : (o.v ?? .2), t); if (o.a) g.gain.exponentialRampToValueAtTime(o.v ?? .2, t + o.a); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f); f.connect(g); g.connect(o.bus || cur); s.start(t, Math.random()); s.stop(t + len + .02);
}
const coin = (t, v = .1) => { const f = R(2300, 3600); tone(f, t, .22, { v, type: 'triangle' }); tone(f * 1.51, t, .14, { v: v * .6 }); hiss(t, .03, { f: 5000, v: v * .6 }); };
const FX = {
  click: t => { hiss(t, .03, { f: 2400, v: .3, q: 2 }); tone(320, t, .05, { v: .12, type: 'square', lp: 900 }); },
  lever: t => { hiss(t, .28, { f: 500, to: 1500, v: .3, q: 4 }); for (let i = 0; i < 7; i++) hiss(t + i * .035, .02, { f: 3000, v: .16 }); tone(95, t + .28, .16, { v: .5, to: 50 }); hiss(t + .28, .07, { f: 900, v: .5 }); },
  reelTick: (t, k = 'fruit') => hiss(t, .018, { f: { fruit: 1800, neon: 3000, comet: 1300, vault: 750 }[k], v: .1, q: 3 }),
  reelStop: (t, [k, i] = ['fruit', 0]) => { tone(130, t, .11, { v: .45, to: 60 }); hiss(t, .05, { f: 1300, v: .45, q: 1.5 }); VOICE[k](note(i + 1), t + .01, .32, .5); if (k === 'vault') hiss(t + .05, .09, { f: 420, v: .5, q: 6 }); },
  coin: t => coin(t), coins: (t, n = 12) => { for (let i = 0; i < Math.min(50, n); i++) coin(t + i * .055 + R(0, .03), R(.05, .11)); },
  bell: (t, n = 6) => { for (let i = 0; i < n; i++) for (const [m, v] of [[1, .16], [2.76, .08], [5.4, .04]]) tone(1180 * m, t + i * .13, .5, { v }); },
  // A game's own win: its instrument plays its phrase. size 0 is a win, 1 a big one, 2 a jackpot.
  sting: (t, [k, size] = ['fruit', 0]) => {
    const [seq, gap] = PHRASE[k], v = VOICE[k]; let at = t;
    for (let rep = 0; rep <= size; rep++) for (const n of size ? seq : seq.slice(0, 5)) { v(note(n + rep * 2), at, .42, 1); at += gap; }
    v(note(seq.at(-1) + size * 2 + 1), at, .9, 1.1);
    if (size) { [0, 1, 2, 3].forEach(n => brass(note(n + 2) / 2, at, size > 1 ? 1.5 : .7, .07)); tone(80, at, .4, { v: .6, to: 42 }); hiss(at, 1, { ft: 'highpass', f: 5000, v: .16 }); dip(size > 1 ? 4 : 1.6); }
    if (size > 1) { for (let i = 0; i < 14; i++) tone(74, t + i * .055, .1, { v: .16 + i * .02 }); FX.bell(at + .15, 12); [2, 3, 4, 5, 6, 7].forEach((n, i) => { brass(note(n), at + .7 + i * .13, .3, .08); v(note(n + 1), at + .7 + i * .13, .5, .9); }); [3, 5, 7].forEach(n => brass(note(n) / 2, at + 1.6, 1.4, .08)); }
  },
  lose: t => { tone(196, t, .3, { type: 'triangle', v: .2, to: 180 }); tone(147, t + .2, .5, { type: 'triangle', v: .2, to: 120 }); },
  chip: t => { hiss(t, .025, { f: 3400, v: .35, q: 3 }); tone(1500, t, .04, { v: .12, type: 'triangle' }); hiss(t + .045, .02, { f: 3900, v: .18, q: 3 }); },
  card: t => { hiss(t, .11, { f: 1600, to: 4200, v: .26, q: .8 }); hiss(t + .1, .03, { f: 900, v: .22 }); },
  shuffle: t => { for (let i = 0; i < 22; i++) hiss(t + i * .024, .02, { f: 2200 + i * 40, v: .15 }); hiss(t + .56, .2, { f: 1300, to: 3200, v: .2 }); },
  sparkle: t => { for (let i = 0; i < 5; i++) tone(note(5 + i), t + i * .035, .3, { v: .05 }); },
  snap: t => { hiss(t, .035, { f: 2600, v: .5, q: 5 }); tone(1700, t, .03, { v: .1 }); },
  cheer: t => { for (let i = 0; i < 26; i++) hiss(t + R(0, .9) * R(.3, 1), .03, { f: R(1100, 2400), v: R(.05, .13), q: 1.2 }); for (let i = 0; i < 4; i++) { const p = R(190, 330); tone(p, t + R(0, .2), R(.4, .7), { type: 'sawtooth', to: p * 1.35, lp: 1300, v: .035, a: .06 }); } },
  latch: t => { hiss(t, .05, { f: 700, v: .6, q: 4 }); tone(62, t + .04, .5, { v: .5, to: 38 }); hiss(t + .12, .5, { f: 300, to: 900, v: .2, q: 6 }); },
  roll: (t, len = 5) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(1150, t); f.frequency.exponentialRampToValueAtTime(420, t + len); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.24, t + .3); g.gain.linearRampToValueAtTime(.09, t + len); g.gain.linearRampToValueAtTime(0, t + len + .1); s.connect(f); f.connect(g); g.connect(cur); s.start(t); s.stop(t + len + .2); },
  tick: t => { tone(1900, t, .025, { v: .22, type: 'square', lp: 3500 }); hiss(t, .02, { f: 3300, v: .18 }); },
  bounce: t => { tone(2100, t, .05, { v: .22, type: 'triangle' }); hiss(t, .02, { f: 4200, v: .2 }); },
  step: t => { tone(82, t, .09, { v: .13, to: 45 }); hiss(t, .06, { f: 480, v: .07 }); },
  register: t => { hiss(t, .05, { f: 1500, v: .4 }); hiss(t + .09, .05, { f: 1100, v: .4 }); tone(1568, t + .2, .9, { v: .2 }); tone(3140, t + .2, .7, { v: .1 }); hiss(t + .24, .25, { f: 700, v: .2 }); },
  cash: t => { for (let i = 0; i < 9; i++) hiss(t + i * .06, .045, { f: R(1700, 2600), v: .17, q: .8 }); },
  door: t => { hiss(t, .9, { f: 260, to: 420, v: .3, q: 5 }); tone(75, t + .85, .2, { v: .4, to: 45 }); },
  whoosh: t => hiss(t, .35, { f: 400, to: 2200, v: .16, a: .12 }),
  stamp: t => { tone(70, t, .25, { v: .7, to: 35 }); hiss(t, .1, { f: 600, v: .5 }); },
  end: t => [294, 277, 262, 196].forEach((f, i) => tone(f, t + i * .34, .6, { type: 'sawtooth', lp: 1100, v: .16 })),
  power: t => tone(220, t, 1.1, { type: 'sawtooth', lp: 900, v: .16, to: 28 }),
};
// `at` places a sound in the room: { v: loudness, pan: -1 to 1 }
export const sfx = (n, a, at) => {
  if (!ac || ac.state !== 'running' || !FX[n]) return;
  if (at) { const g = ac.createGain(), p = ac.createStereoPanner?.(); g.gain.value = at.v; if (p) { p.pan.value = Math.max(-1, Math.min(1, at.pan || 0)); g.connect(p); p.connect(sfxBus); } else g.connect(sfxBus); cur = g; }
  try { FX[n](now() + .005, a); } finally { cur = sfxBus; }
};
// The roulette ball: a running sound the animation steers each frame, so it slows exactly when the ball does.
export function rolling() {
  if (!ac || ac.state !== 'running') return { set() { }, stop() { } };
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = 6; f.frequency.value = 1200; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(sfxBus); s.start();
  return { set(k) { const t = now(); f.frequency.setTargetAtTime(380 + 950 * k, t, .04); g.gain.setTargetAtTime(.05 + .2 * k, t, .05); }, stop() { g.gain.setTargetAtTime(0, now(), .03); s.stop(now() + .25); } };
}
const dip = sec => { const t = now(); duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(.35, t, .05); duck.gain.setTargetAtTime(1, t + sec, .5); };
/* one voice per game */
let chord = [38, [0, 3, 7, 10]]; const note = i => { const c = chord[1].slice(0, 4), n = c.length; return 440 * 2 ** ((chord[0] + 24 + c[((i % n) + n) % n] + 12 * Math.floor(i / n) - 69) / 12); };
const brass = (f, t, len, v = .08, bus) => { for (const d of [.996, 1.004]) tone(f * d, t, len, { type: 'sawtooth', lp: 3600, lpTo: 900, a: .025, v, bus }); };
const VOICE = {
  fruit: (f, t, l, v) => { tone(f * 2, t, l, { v: .17 * v }); tone(f * 6.2, t, l * .4, { v: .05 * v }); },                                            // music box
  neon: (f, t, l, v) => { tone(f, t, l * .6, { type: 'square', lp: 4200, lpTo: 700, q: 7, v: .1 * v }); tone(f * 1.006, t, l * .6, { type: 'sawtooth', lp: 3000, lpTo: 600, v: .07 * v }); }, // synthesiser
  comet: (f, t, l, v) => { brass(f, t, l, .09 * v); tone(f * 2, t, l * .7, { type: 'triangle', v: .05 * v, to: f * 2.02 }); },                      // brass section
  vault: (f, t, l, v) => { tone(f / 2, t, l * 1.5, { v: .28 * v }); tone(f * 1.38, t, l, { v: .07 * v }); tone(f * 2.7, t, l * .6, { v: .04 * v }); }, // deep chimes
  roulette: (f, t, l, v) => { tone(f, t, l * 1.8, { v: .18 * v }); tone(f * 4, t, l * .5, { v: .05 * v }); },                                        // vibraphone
  blackjack: (f, t, l, v) => { tone(f, t, l * 1.2, { type: 'triangle', v: .16 * v }); tone(f * 2.01, t, l * .6, { v: .08 * v }); tone(f * 7, t, .05, { v: .03 * v }); }, // electric piano
  vip: (f, t, l, v) => tone(f, t, l * 1.3, { type: 'sawtooth', lp: 1500, q: 6, a: .03, vib: .012, v: .11 * v }),                                     // muted trumpet
  highlow: (f, t, l, v) => { tone(f, t, l * .7, { type: 'sawtooth', lp: 3800, lpTo: 350, q: 5, v: .15 * v }); hiss(t, .012, { f: 3000, v: .12 * v }); }, // plucked guitar
  wheel: (f, t, l, v) => { for (const [m, a] of [[1, .1], [2, .07], [3, .03]]) tone(f * m, t, l, { a: .015, vib: .006, v: a * v }); hiss(t, .06, { f: f * 2, v: .05 * v, q: 8 }); }, // fairground organ
};
const PHRASE = { fruit: [[0, 1, 2, 3, 4, 5], .075], neon: [[0, 2, 1, 3, 2, 4, 3, 5], .06], comet: [[0, 0, 2, 3, 4], .1], vault: [[0, 2, 4], .17], roulette: [[0, 1, 2, 3, 4, 5, 6], .055], blackjack: [[2, 1, 2, 4], .11], vip: [[1, 2, 4, 3], .15], highlow: [[0, 2, 3, 5], .085], wheel: [[0, 2, 1, 2, 3, 2, 4], .085] };
/* the mix follows you: full band on the floor, smoke and a lone trumpet in the back rooms */
const MIX = { hall: [1, 1, 1, 1, 0], slots: [1, 1, .9, 1, 0], foyer: [.6, .8, 1, .5, 0], lounge: [.75, 1, 1.2, .9, .25], vip: [.35, 1, .9, .15, .9], shop: [.4, .8, 1, .2, .4], office: [.08, .9, .5, 0, 1.1] };
let where = ''; export function setZone(z) { if (!ac || z === where) return; where = z; ['drums', 'bass', 'keys', 'brass', 'noir'].forEach((k, i) => part[k].gain.setTargetAtTime(MIX[z][i], now(), .8)); }
let beatAt = 0, beatLen = .55; export const beat = () => ac ? Math.max(0, (now() - beatAt) / beatLen) : performance.now() / 550; // for people who dance
/* the room: talk made of filtered noise syllables, glasses, distant bells */
function room() {
  const bed = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); bed.buffer = noiseBuf; bed.loop = true; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .6; g.gain.value = .05; bed.connect(f); f.connect(g); g.connect(amb); bed.start();
  const talk = () => { if (ac.state === 'running') { const p = R(95, 210), n = 3 + Math.random() * 7, v = R(.012, .035); let t = now(); for (let i = 0; i < n; i++) { const l = R(.08, .2), s = ac.createOscillator(), b = ac.createBiquadFilter(), g2 = ac.createGain(); s.type = 'sawtooth'; s.frequency.setValueAtTime(p * R(.9, 1.15), t); s.frequency.linearRampToValueAtTime(p * R(.85, 1.1), t + l); b.type = 'bandpass'; b.frequency.value = R(350, 1300); b.Q.value = 5; g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(v * 3, t + l * .3); g2.gain.linearRampToValueAtTime(0, t + l); s.connect(b); b.connect(g2); g2.connect(amb); s.start(t); s.stop(t + l); t += l + R(.01, .07); } } setTimeout(talk, R(140, 800)); };
  talk(); setTimeout(talk, 300); setTimeout(talk, 700);
  const bits = () => { if (ac.state === 'running') { const t = now(), k = Math.random(); if (k < .35) tone(R(2400, 3400), t, .4, { v: .03, bus: amb }); else if (k < .7) for (let i = 0; i < 6; i++) tone(R(2300, 3500), t + i * .07, .12, { v: .02, bus: amb, type: 'triangle' }); else for (let i = 0; i < 5; i++) tone(1180, t + i * .13, .3, { v: .018, bus: amb }); } setTimeout(bits, R(1500, 6000)); }; bits();
}
/* The band. Patterns are sixteen steps a bar. Bass: semitones above the root in base 36. Hook: position in the scale. */
const hz = m => 440 * 2 ** ((m - 69) / 12);
const m9 = [0, 3, 7, 10, 14], d9 = [0, 4, 7, 10, 14], M7 = [0, 4, 7, 11, 14], h7 = [0, 3, 6, 10];
const SONGS = [
  { bpm: 104, ch: [[40, m9], [40, m9], [45, d9], [45, d9], [40, m9], [40, m9], [36, M7], [35, d9]], sc: [64, 67, 69, 71, 74, 76, 79, 81],
    bass: ['0..0..a.c..7a.7.', '0..0..a.c.a.7.57'], kick: 'x..x..x...x..x..', clav: 'x.xx..x.xx.x..x.', horn: '......x.....x.x.', hook: ['5.54.3.4..3.1...', '5.54.3.4..6.5...', '5.54.3.1..0.1.3.', '4...3...1.......'] },
  { bpm: 116, ch: [[38, m9], [43, d9], [38, m9], [43, d9], [41, M7], [36, d9], [34, M7], [33, d9]], sc: [62, 65, 67, 69, 72, 74, 77, 79],
    bass: ['0.0...7.a...c.a.', '0..c..0.a.7.4.5.'], kick: 'x.....x.x.x.....', clav: '..x..x.x..x..x.x', horn: 'x..x........x...', hook: ['0.2.3...3.2.0.2.', '4.....3.2...0...', '0.2.3...3.4.5.4.', '7...5...4...3...'] },
  { bpm: 92, ch: [[41, m9], [34, d9], [39, M7], [44, M7], [37, M7], [43, h7], [36, d9], [41, m9]], sc: [65, 68, 70, 72, 75, 77, 80, 82],
    bass: ['0.....0.7..a..c.', '0..0....7.5.3.2.'], kick: 'x......x..x.....', clav: '..x...x...x..x..', horn: '..........x..x..', hook: ['..5.6.5.4...3...', '..3.4.3.2...1...', '..5.6.7.6.5.4.3.', '3.......1...0...'] },
];
function band() {
  let song = SONGS[0], step = 0, t = ac.currentTime + .15, mel = 4, rest = 0, sn = 0; const { drums, bass, keys, brass: horns, noir } = part;
  const rhodes = (n, at, len, v) => { tone(hz(n), at, len, { v, bus: keys, type: 'triangle' }); tone(hz(n) * 2.01, at, len * .5, { v: v * .35, bus: keys }); };
  setInterval(() => {
    if (ac.state !== 'running') { t = Math.max(t, ac.currentTime + .1); return; }
    while (t < ac.currentTime + .25) {
      const s16 = 60 / song.bpm / 4, i = step % 16, bar = Math.floor(step / 16), c = song.ch[bar % 8], at = t + (step % 2 ? s16 * .16 : 0), sec = Math.floor(bar / 8) % 6, fill = bar % 8 === 7 && i >= 12, hook = sec === 1 || sec === 3 || sec === 5, thin = sec === 4;
      if (i === 0) chord = c; if (i % 4 === 0) { beatAt = at; beatLen = s16 * 4; }
      // bass: round body plus a slapped edge on the accents
      const b = song.bass[bar % 2][i]; if (b !== '.') { const f = hz(c[0] + parseInt(b, 36)); tone(f, at, s16 * (i % 4 ? 1.3 : 2.3), { v: .5, bus: bass, type: 'sawtooth', lp: 1100, lpTo: 170, q: 5 }); tone(f, at, s16 * 2, { v: .3, bus: bass }); if (parseInt(b, 36) >= 10) hiss(at, .018, { f: 2400, v: .16, bus: bass, q: 2 }); }
      // drums
      if (song.kick[i] === 'x' && !(thin && i > 8)) tone(125, at, .17, { v: .75, to: 42, bus: drums });
      if (i === 4 || i === 12) { hiss(at, .16, { f: 1900, v: .34, bus: drums, q: .6 }); tone(190, at, .08, { v: .22, bus: drums }); if (thin || hook) for (const d of [0, .012, .024]) hiss(at + d, .05, { f: 1300, v: .12, bus: drums, q: 1.5 }); }
      else if ((i === 7 || i === 9 || i === 15) && Math.random() < .6) hiss(at, .05, { f: 2100, v: .07, bus: drums, q: .7 });
      if (!thin) hiss(at, i === 14 ? .16 : .035, { ft: 'highpass', f: 8000, v: i % 4 === 2 ? .13 : i % 2 ? .045 : .08, bus: drums });
      if ((sec || bar > 3) && 'l..h.hl...h.h.l.'[i] !== '.') { const hi = 'l..h.hl...h.h.l.'[i] === 'h'; tone(hi ? 330 : 215, at, hi ? .09 : .16, { v: thin ? .2 : .09, to: hi ? 300 : 190, bus: drums }); }
      if (fill) tone([240, 200, 160, 120][i - 12], at, .2, { v: .4, to: 70, bus: drums }); if (i === 0 && bar % 8 === 0 && step) hiss(at, 1.3, { ft: 'highpass', f: 4500, v: .2, bus: drums });
      // clavinet with a wah that opens through the bar, electric piano underneath
      if (song.clav[i] === 'x' && !thin) for (const n of c[1].slice(1, 3)) tone(hz(c[0] + 24 + n), at, .075, { v: .06, type: 'square', lp: 900 + 2200 * Math.abs(Math.sin(i * .4)), q: 6, bus: keys });
      if (i === 2 || i === 10) c[1].slice(1).forEach(n => rhodes(c[0] + 24 + n, at, s16 * (i === 2 ? 5 : 3), .06));
      // horns answer; in the hook they carry the tune in octaves
      if (sec && !thin && song.horn[i] === 'x' && bar % 2) c[1].slice(1, 4).forEach(n => brass(hz(c[0] + 24 + n), at, i === 12 ? .3 : .13, .045, horns));
      if (hook) { const h = song.hook[bar % 4][i]; if (h !== '.') { const n = song.sc[+h], len = s16 * (song.hook[bar % 4].slice(i + 1).search(/[^.]/) + 1 || 4) * .9; brass(hz(n), at, Math.max(.12, len), .05, horns); if (sec > 1) brass(hz(n + 12), at, Math.max(.12, len), .025, horns); } }
      if (sec === 2 && step % 2 === 0) { if (rest > 0) rest--; else if (Math.random() < .6) { mel = Math.max(0, Math.min(song.sc.length - 1, mel + Math.round(R(-2.4, 2.4)))); const f = hz(song.sc[mel] + 12); tone(f, at, .9, { v: .11, bus: keys }); tone(f * 4, at, .2, { v: .025, bus: keys }); if (Math.random() < .22) rest = 3; } }
      // the back rooms: a slow muted trumpet and a brushed snare
      if ((i === 0 || i === 6 && bar % 2) && bar % 4 !== 3) tone(hz(c[0] + 24 + c[1][(bar * 3 + (i ? 2 : 1)) % 4]), at, s16 * (i ? 9 : 5.5), { type: 'sawtooth', lp: 1300, q: 7, a: .07, vib: .012, v: .1, bus: noir }); if (i % 4 === 0) hiss(at, .2, { f: 3200, v: .035, a: .06, bus: noir, q: .5 });
      step++; t += s16; if (step >= 16 * 48) { step = 0; song = SONGS[++sn % SONGS.length]; }
    }
  }, 60);
}
