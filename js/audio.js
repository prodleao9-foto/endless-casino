// All sound is synthesised here: a calm 1970s jazz piano with soft bass and brushes, a murmuring room, mechanical effects,
// and one instrument per game for its wins. Stingers use the chord the piano is on, so they always fit the music.
import { settings } from './state.js';
let ac, music, sfxBus, amb, noiseBuf, verb, duck, cur; const part = {};
const now = () => ac.currentTime, R = (a, b) => a + Math.random() * (b - a);
export function startAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ac = new A(); const out = ac.createDynamicsCompressor(); out.connect(ac.destination);
  music = ac.createGain(); sfxBus = ac.createGain(); amb = ac.createGain(); duck = ac.createGain(); duck.connect(out); music.connect(duck); sfxBus.connect(out); amb.connect(out); cur = sfxBus;
  for (const k of ['piano', 'electric', 'bass', 'brush']) { part[k] = ac.createGain(); part[k].connect(music); }
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ir = ac.createBuffer(2, ac.sampleRate * 1.1, ac.sampleRate); for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 3.2); }
  verb = ac.createConvolver(); verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = .22; verb.connect(vg); vg.connect(out); sfxBus.connect(verb); const mv = ac.createGain(); mv.gain.value = .8; part.piano.connect(mv); part.electric.connect(mv); mv.connect(verb);
  levels(); room(); band();
  document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume());
}
export function levels() { if (!ac) return; const t = now(); music.gain.setTargetAtTime(settings.music * .65, t, .1); sfxBus.gain.setTargetAtTime(settings.sfx, t, .05); amb.gain.setTargetAtTime(settings.ambient * .6, t, .1); }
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
// coins ring on notes of the chord, so a shower of them is a tune and not a clatter
const coin = (t, v = .1) => { const f = note(9 + Math.floor(R(0, 5))) * R(.997, 1.003); tone(f, t, .22, { v, type: 'triangle' }); tone(f * 1.51, t, .14, { v: v * .6 }); hiss(t, .03, { f: 5000, v: v * .6 }); };
const FX = {
  click: t => { hiss(t, .02, { f: 2400, v: .22, q: 2 }); tone(330, t, .07, { v: .2, to: 640 }); },
  key: (t, n = 0) => { hiss(t, .02, { f: 2900, v: .22, q: 3 }); tone(note(2 + n), t, .16, { type: 'triangle', v: .12 }); tone(180, t, .05, { v: .2, to: 90 }); },
  // every bet starts with the same short lift, whatever the result will be
  go: t => { tone(90, t, .14, { v: .3, to: 55 }); [0, 2, 4].forEach((n, i) => tone(note(n + 2), t + i * .05, .2, { type: 'triangle', v: .07 })); hiss(t, .26, { f: 700, to: 3800, v: .09, a: .14 }); },
  // Under every real win: a thump, a run of notes going up, and a warm chord. A streak adds one more bell each time and lifts the run.
  win: (t, [size, streak] = [0, 1]) => {
    const up = Math.min(4, streak - 1), n = 6 + size * 5; tone(125, t, .28, { v: .5, to: 44 }); hiss(t, .09, { f: 1900, v: .22, q: .7 });
    for (let i = 0; i < n; i++) { const f = note(2 + up + i - Math.floor(i / 6) * 3), a = t + .05 + i * .047; tone(f, a, .34, { type: 'triangle', v: .06 }); tone(f * 2, a, .16, { v: .022 }); }
    const at = t + .05 + n * .047; [0, 2, 3, 5].forEach((k, i) => tone(note(k + 1 + up), at + i * .012, .9 + size * .5, { type: 'triangle', a: .02, v: .055 })); tone(note(0) / 2, at, .7, { v: .2, a: .01 });
    for (let i = 0; i < up; i++) for (const [m, v] of [[1, .085], [2.76, .035]]) tone(note(6 + i) * m, at + .1 + i * .1, .55, { v });
    if (size) { hiss(t, n * .047, { ft: 'highpass', f: 2500, to: 8000, v: .11, a: n * .04 }); tone(95, at, .5, { v: .6, to: 38 }); hiss(at, 1.3, { ft: 'highpass', f: 6000, v: .1 }); }
    if (size > 1) for (let i = 0; i < 18; i++) tone(note(6 + i % 9), at + .5 + i * .075, .3, { type: 'triangle', v: .05 });
  },
  // the money counting up, and the clink when it lands
  count: (t, k = 0) => { const f = note(3 + Math.floor(k * 8)); tone(f, t, .09, { type: 'triangle', v: .06 + k * .03 }); hiss(t, .012, { f: 5200, v: .07 }); },
  counted: (t, size = 0) => { hiss(t, .04, { f: 1500, v: .22 }); for (const [n, d, v] of [[8, .03, .1], [10, .1, .12]]) for (const [m, w] of [[1, 1], [2.01, .4]]) tone(note(n) * m, t + d, .7 + size * .2, { v: v * w }); tone(105, t + .03, .16, { v: .3, to: 55 }); if (size) FX.coins(t + .12, 6 + size * 8); },
  quota: t => { [2, 3, 4].forEach((n, i) => { brass(note(n), t + i * .12, .2, .075); tone(note(n + 4), t + i * .12, .4, { type: 'triangle', v: .08 }); }); const a = t + .38; [2, 4, 5, 7].forEach(n => brass(note(n), a, 1.1, .05)); tone(80, a, .5, { v: .55, to: 40 }); hiss(a, 1.1, { ft: 'highpass', f: 5500, v: .11 }); for (let i = 0; i < 6; i++) tone(note(6 + i), a + .08 + i * .06, .5, { v: .05 }); dip(1.6); },
  levelup: t => { for (let i = 0; i < 12; i++) tone(note(1 + i), t + i * .05, .3, { type: 'triangle', v: .08 }); hiss(t, .62, { ft: 'highpass', f: 1500, to: 7000, v: .12, a: .55 }); const a = t + .62; [1, 3, 4, 6].forEach(n => { brass(note(n), a, 1.3, .055); tone(note(n + 4), a, 1.2, { v: .05 }); }); tone(85, a, .6, { v: .65, to: 36 }); hiss(a, 1.4, { ft: 'highpass', f: 5500, v: .13 }); dip(2); },
  learn: t => { tone(70, t, .25, { v: .5, to: 38 }); [0, 2, 4, 5, 7, 9].forEach((n, i) => { for (const [m, v] of [[1, .1], [2.76, .035]]) tone(note(n + 2) * m, t + .06 + i * .07, .8, { v }); }); },
  lever: t => { hiss(t, .28, { f: 500, to: 1500, v: .3, q: 4 }); for (let i = 0; i < 7; i++) hiss(t + i * .035, .02, { f: 3000, v: .16 }); tone(95, t + .28, .16, { v: .5, to: 50 }); hiss(t + .28, .07, { f: 900, v: .5 }); },
  reelTick: (t, k = 'fruit') => hiss(t, .018, { f: { fruit: 1800, neon: 3000, comet: 1300, vault: 750 }[k], v: .1, q: 3 }),
  reelStop: (t, [k, i] = ['fruit', 0]) => { tone(140, t, .15, { v: .6, to: 48 }); hiss(t, .045, { f: 1300, v: .42, q: 1.5 }); hiss(t, .015, { f: 4200, v: .2 }); VOICE[k](note(i + 1), t + .01, .32, .5); if (k === 'vault') hiss(t + .05, .09, { f: 420, v: .5, q: 6 }); },
  coin: t => coin(t), coins: (t, n = 12) => { for (let i = 0; i < Math.min(50, n); i++) coin(t + i * .055 + R(0, .03), R(.05, .11)); },
  bell: (t, n = 6) => { for (let i = 0; i < n; i++) for (const [m, v] of [[1, .16], [2.76, .08], [5.4, .04]]) tone(1180 * m, t + i * .13, .5, { v }); },
  // A game's own win: its instrument plays its phrase. size 0 is a win, 1 a big one, 2 a jackpot.
  sting: (t, [k, size, streak = 1] = ['fruit', 0]) => {
    const [s0, gap] = PHRASE[k], up = Math.min(2, streak - 1), seq = s0.map(n => n + up), v = VOICE[k]; let at = t;
    for (let rep = 0; rep <= size; rep++) for (const n of size ? seq : seq.slice(0, 5)) { v(note(n + rep * 2), at, .42, 1); at += gap; }
    v(note(seq.at(-1) + size * 2 + 1), at, .9, 1.1);
    if (size) { [0, 1, 2, 3].forEach(n => brass(note(n + 2) / 2, at, size > 1 ? 1.5 : .7, .07)); tone(80, at, .4, { v: .6, to: 42 }); hiss(at, 1, { ft: 'highpass', f: 5000, v: .16 }); dip(size > 1 ? 4 : 1.6); }
    if (size > 1) { for (let i = 0; i < 14; i++) tone(74, t + i * .055, .1, { v: .16 + i * .02 }); FX.bell(at + .15, 12); [2, 3, 4, 5, 6, 7].forEach((n, i) => { brass(note(n), at + .7 + i * .13, .3, .08); v(note(n + 1), at + .7 + i * .13, .5, .9); }); [3, 5, 7].forEach(n => brass(note(n) / 2, at + 1.6, 1.4, .08)); }
  },
  lose: t => { tone(note(1) / 2, t, .22, { type: 'triangle', v: .15 }); tone(note(0) / 2, t + .15, .4, { type: 'triangle', v: .15 }); },
  chip: (t, k) => { if (k !== undefined) tone(note(3 + Math.round(k * 7)), t, .2, { type: 'triangle', v: .1 }); hiss(t, .025, { f: 3400, v: .35, q: 3 }); tone(1500, t, .04, { v: .12, type: 'triangle' }); hiss(t + .045, .02, { f: 3900, v: .18, q: 3 }); },
  card: t => { hiss(t, .11, { f: 1600, to: 4200, v: .26, q: .8 }); hiss(t + .1, .03, { f: 900, v: .22 }); },
  shuffle: t => { for (let i = 0; i < 22; i++) hiss(t + i * .024, .02, { f: 2200 + i * 40, v: .15 }); hiss(t + .56, .2, { f: 1300, to: 3200, v: .2 }); },
  // one more right call in High or Low: each step plays one more note and starts higher
  rise: (t, n = 1) => { tone(120, t, .18, { v: .35, to: 50 }); for (let i = 0; i < Math.min(6, n + 1); i++) for (const [m, v] of [[1, .13], [2.76, .045]]) tone(note(2 + Math.min(5, n) + i) * m, t + i * .07, .6, { v }); },
  sparkle: t => { for (let i = 0; i < 5; i++) tone(note(5 + i), t + i * .035, .3, { v: .05 }); },
  snap: t => { hiss(t, .035, { f: 2600, v: .5, q: 5 }); tone(1700, t, .03, { v: .1 }); },
  cheer: t => { for (let i = 0; i < 26; i++) hiss(t + R(0, .9) * R(.3, 1), .03, { f: R(1100, 2400), v: R(.05, .13), q: 1.2 }); for (let i = 0; i < 4; i++) { const p = R(190, 330); tone(p, t + R(0, .2), R(.4, .7), { type: 'sawtooth', to: p * 1.35, lp: 1300, v: .035, a: .06 }); } },
  latch: t => { hiss(t, .05, { f: 700, v: .6, q: 4 }); tone(62, t + .04, .5, { v: .5, to: 38 }); hiss(t + .12, .5, { f: 300, to: 900, v: .2, q: 6 }); },
  roll: (t, len = 5) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(1150, t); f.frequency.exponentialRampToValueAtTime(420, t + len); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.24, t + .3); g.gain.linearRampToValueAtTime(.09, t + len); g.gain.linearRampToValueAtTime(0, t + len + .1); s.connect(f); f.connect(g); g.connect(cur); s.start(t); s.stop(t + len + .2); },
  tick: t => { tone(1900, t, .025, { v: .22, type: 'square', lp: 3500 }); hiss(t, .02, { f: 3300, v: .18 }); },
  bounce: t => { tone(2100, t, .05, { v: .22, type: 'triangle' }); hiss(t, .02, { f: 4200, v: .2 }); },
  step: t => { tone(82, t, .09, { v: .13, to: 45 }); hiss(t, .06, { f: 480, v: .07 }); },
  register: t => { hiss(t, .05, { f: 1500, v: .4 }); hiss(t + .09, .05, { f: 1100, v: .4 }); for (const [n, d] of [[8, .2], [10, .29]]) { tone(note(n), t + d, 1, { v: .17 }); tone(note(n) * 2.01, t + d, .7, { v: .08 }); } hiss(t + .24, .25, { f: 700, v: .2 }); tone(100, t + .2, .2, { v: .35, to: 50 }); },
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
// A short buzz on phones that can (Android browsers). Real wins and milestones only.
export const buzz = p => { if (settings.buzz) try { navigator.vibrate?.(p); } catch {} };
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
  baccarat: (f, t, l, v) => { tone(f, t, l * 1.4, { type: 'triangle', v: .15 * v }); tone(f * 3, t, l * .8, { v: .05 * v }); tone(f * 5.4, t, .08, { v: .03 * v }); }, // celesta
  highlow: (f, t, l, v) => { tone(f, t, l * .7, { type: 'sawtooth', lp: 3800, lpTo: 350, q: 5, v: .15 * v }); hiss(t, .012, { f: 3000, v: .12 * v }); }, // plucked guitar
  wheel: (f, t, l, v) => { for (const [m, a] of [[1, .1], [2, .07], [3, .03]]) tone(f * m, t, l, { a: .015, vib: .006, v: a * v }); hiss(t, .06, { f: f * 2, v: .05 * v, q: 8 }); }, // fairground organ
};
const PHRASE = { fruit: [[0, 1, 2, 3, 4, 5], .075], neon: [[0, 2, 1, 3, 2, 4, 3, 5], .06], comet: [[0, 0, 2, 3, 4], .1], vault: [[0, 2, 4], .17], roulette: [[0, 1, 2, 3, 4, 5, 6], .055], blackjack: [[2, 1, 2, 4], .11], vip: [[1, 2, 4, 3], .15], baccarat: [[4, 2, 3, 5], .12], highlow: [[0, 2, 3, 5], .085], wheel: [[0, 2, 1, 2, 3, 2, 4], .085] };
/* the mix follows you: the trio on the floor, almost only piano in the back rooms. Order: piano, electric piano, bass, brushes */
const MIX = { hall: [1, 1, .8, .8], slots: [.9, .9, .8, .8], foyer: [.9, .9, .7, .5], lounge: [1.2, 1.2, 1, 1], vip: [1.1, 1, .8, .4], shop: [.9, 1, .7, .4], office: [1, .8, .6, .1] };
let where = ''; export function setZone(z) { if (!ac || z === where) return; where = z; ['piano', 'electric', 'bass', 'brush'].forEach((k, i) => part[k].gain.setTargetAtTime(MIX[z][i], now(), .8)); }
let beatAt = 0, beatLen = .55; export const beat = () => ac ? Math.max(0, (now() - beatAt) / beatLen) : performance.now() / 550; // for people who dance
/* the room: talk made of filtered noise syllables, glasses, distant bells */
function room() {
  const bed = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); bed.buffer = noiseBuf; bed.loop = true; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .6; g.gain.value = .05; bed.connect(f); f.connect(g); g.connect(amb); bed.start();
  const talk = () => { if (ac.state === 'running') { const p = R(95, 210), n = 3 + Math.random() * 7, v = R(.012, .035); let t = now(); for (let i = 0; i < n; i++) { const l = R(.08, .2), s = ac.createOscillator(), b = ac.createBiquadFilter(), g2 = ac.createGain(); s.type = 'sawtooth'; s.frequency.setValueAtTime(p * R(.9, 1.15), t); s.frequency.linearRampToValueAtTime(p * R(.85, 1.1), t + l); b.type = 'bandpass'; b.frequency.value = R(350, 1300); b.Q.value = 5; g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(v * 3, t + l * .3); g2.gain.linearRampToValueAtTime(0, t + l); s.connect(b); b.connect(g2); g2.connect(amb); s.start(t); s.stop(t + l); t += l + R(.01, .07); } } setTimeout(talk, R(140, 800)); };
  talk(); setTimeout(talk, 300); setTimeout(talk, 700);
  const bits = () => { if (ac.state === 'running') { const t = now(), k = Math.random(); if (k < .35) tone(R(2400, 3400), t, .4, { v: .03, bus: amb }); else if (k < .7) for (let i = 0; i < 6; i++) tone(R(2300, 3500), t + i * .07, .12, { v: .02, bus: amb, type: 'triangle' }); else for (let i = 0; i < 5; i++) tone(1180, t + i * .13, .3, { v: .018, bus: amb }); } setTimeout(bits, R(1500, 6000)); }; bits();
}
/* The trio. Three original ballads, sixteen bars each. A tune is a list of bars; a note is beat, midi pitch, length in beats. */
const hz = m => 440 * 2 ** ((m - 69) / 12);
const CH = { m9: [0, 3, 7, 10, 14], M9: [0, 4, 7, 11, 14], 13: [0, 4, 9, 10, 14], b9: [0, 4, 7, 10, 13], h: [0, 3, 6, 10], m6: [0, 3, 7, 9, 14], m7: [0, 3, 7, 10] };
const SONGS = [
  { bpm: 66, swing: 1, ch: '43m9 36.13 41M9 38m9 43m9 36.13 45m7 38b9 34M9 34m6 45m7 38m9 43m9 36.13 41M9 38b9',
    tune: '0 74 1.5,1.5 70 .5,2 69 2|1 72 .5,1.5 69 .5,2 64 2|0 67 1.5,1.5 69 .5,2 72 2|2 76 1,3 74 1|0 74 1,1 72 .5,1.5 70 .5,2 69 2|1 69 1,2 67 1,3 64 1|0 67 1,1 72 3|1 75 .5,1.5 74 .5,2 72 1,3 66 1|0 77 1.5,1.5 74 .5,2 72 2|0 77 1,1 73 1,2 72 2|0 76 1.5,1.5 72 .5,2 67 2|1 69 .5,1.5 72 .5,2 76 2|0 74 1,1 70 1,2 69 1,3 67 1|0 69 1.5,1.5 67 .5,2 64 2|0 67 1,1 69 3|' },
  { bpm: 80, swing: 0, electric: 1, ch: '39M9 36m9 41m9 34.13 43m7 36b9 41m9 34.13 44M9 44m6 43m7 36m9 41.13 34.13 39M9 34.13',
    tune: '0 67 1,1 70 1,2 74 2|1 75 .5,1.5 74 .5,2 70 2|0 68 1,1 72 1,2 75 1.5,3.5 72 .5|0 74 1,1 72 1,2 67 2|0 70 1,1 74 1,2 77 2|1 76 1,2 73 1,3 70 1|0 72 1.5,1.5 68 .5,2 67 2|2 65 1,3 68 1|0 72 1,1 75 1,2 79 2|0 77 1,1 75 1,2 71 2|0 74 1,1 70 1,2 77 2|1 75 1,2 74 1,3 70 1|0 69 1,1 74 1,2 72 2|0 68 1,1 67 1,2 65 1,3 62 1|0 67 4|' },
  { bpm: 60, swing: 1, ch: '38m9 40h 33b9 38m9 43m9 36.13 41M9 34M9 40h 33b9 38m9 38b9 43m9 33b9 38m9 33b9',
    tune: '0 69 1.5,1.5 72 .5,2 76 2|0 74 1,1 70 1,2 67 2|1 70 .5,1.5 69 .5,2 73 2|0 76 1,1 74 1,2 69 2|0 70 1.5,1.5 74 .5,2 77 2|0 76 1,1 74 1,2 69 2|0 67 1,1 69 1,2 72 2|1 74 1,2 72 1,3 69 1|0 70 2,2 67 1,3 64 1|0 67 1,1 70 1,2 69 2|0 65 1,1 69 1,2 76 2|0 75 1,1 72 1,2 69 1,3 66 1|0 70 1,1 69 1,2 67 2|0 64 1,1 67 1,2 73 2|0 74 4|' },
].map(s => ({ ...s, ch: s.ch.split(' ').map(c => [+c.slice(0, 2), CH[c.slice(2).replace('.', '')]]), tune: s.tune.split('|').map(b => b ? b.split(',').map(n => n.split(' ').map(Number)) : []) }));
/* Struck strings, computed once per pitch and then played back. Each harmonic is a decaying resonator; two slightly
   mistuned strings per note give the slow shimmer of a real piano. Every third semitone is made, the rest are bent. */
const made = {};
function struck(kind, m) {
  const key = kind + m; if (made[key]) return made[key];
  const sr = ac.sampleRate, n = Math.floor(sr * 4.5), buf = ac.createBuffer(1, n, sr), x = buf.getChannelData(0), f = hz(m);
  const ring = (fr, amp, tau) => { if (fr > 9500) return; const w = 2 * Math.PI * fr / sr, d = Math.exp(-1 / (tau * sr)), a = 2 * d * Math.cos(w), b = d * d; let y2 = 0, y1 = amp * Math.sin(w) * d; for (let i = 1; i < n; i++) { x[i] += y1; const y = a * y1 - b * y2; y2 = y1; y1 = y; } };
  if (kind === 'p') { const T = 1.9 * Math.sqrt(262 / f); for (let k = 1; k <= 12; k++) { const fk = k * f * Math.sqrt(1 + .0004 * k * k), a = Math.pow(k, -1.45) * (.25 + Math.abs(Math.sin(Math.PI * k / 7.6))); ring(fk, a * .65, T / (1 + .4 * k)); ring(fk * 1.0004 + .12, a * .35, T * 2.6 / (1 + .3 * k)); } }
  else { ring(f, 1, 1.7); ring(f * 2.003, .22, .9); ring(f * 3.01, .07, .4); ring(f * 7.1, .1, .09); }
  let soft = 0; for (let i = 0; i < sr * .03; i++) { soft += (Math.random() * 2 - 1 - soft) * .08; x[i] += soft * .35 * (1 - i / (sr * .03)); } // felt on string
  let top = 0; for (let i = 0; i < n; i++) { x[i] *= Math.min(1, i / (sr * .003), (n - i) / (sr * .3)); top = Math.max(top, Math.abs(x[i])); } for (let i = 0; i < n; i++) x[i] /= top;
  return made[key] = buf;
}
const strike = (kind, m, at, len, v) => {
  const base = Math.round(m / 3) * 3, s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(), p = ac.createStereoPanner?.(); s.buffer = struck(kind, base); s.playbackRate.value = 2 ** ((m - base) / 12);
  f.type = 'lowpass'; f.frequency.value = 900 + 9000 * v; g.gain.setValueAtTime(v, at); g.gain.setTargetAtTime(0, at + len, .16); s.connect(f); f.connect(g); const bus = part[kind === 'p' ? 'piano' : 'electric']; if (p) { p.pan.value = Math.max(-.35, Math.min(.35, (m - 64) / 40)); g.connect(p); p.connect(bus); } else g.connect(bus);
  s.start(at); s.stop(at + len + 1);
};
function band() {
  const { bass, brush } = part; let song = SONGS[0], sn = 0, bar = 0, t = ac.currentTime + .8, pos = 4;
  let w = 48; const warm = () => { struck('p', w); if (w < 73) struck('e', w); w += 3; if (w <= 84) setTimeout(warm, 40); }; warm();
  const touch = () => R(-.012, .014);
  setInterval(() => {
    if (ac.state !== 'running') return; if (t < ac.currentTime) t = ac.currentTime + .1; if (t > ac.currentTime + .35) return;
    const q = 60 / song.bpm, i = bar % 16, chorus = Math.floor(bar / 16), c = song.ch[i], next = song.ch[(i + 1) % 16], end = chorus === 2 && i === 15, at = b => t + q * (Math.floor(b) + (b % 1 === .5 && song.swing ? .62 : b % 1)); chord = c; beatAt = t; beatLen = q;
    // left hand: the colours of the chord without its root, always in the same warm octave, so the hand barely moves
    const lh = [...new Set(c[1].slice(1).map(n => 52 + (c[0] + n - 52 + 120) % 12))].sort((a, b) => a - b), kind = song.electric ? 'e' : 'p';
    lh.forEach((n, k) => strike(kind, n, t + .015 + k * (end ? .09 : .012) + R(0, .008), q * 3.7, R(.1, .13))); if (!end && Math.random() < .45) lh.slice(-3).forEach(n => strike(kind, n, at(2.5) + touch(), q * 1.2, .07));
    // right hand: tune, a quiet improvised chorus, tune again
    const tune = song.tune[i];
    if (chorus !== 1) { for (const [b, n, l] of tune) { const v = R(.25, .31) + (b === 2 ? .03 : 0), a = at(b) + touch(); strike('p', n, a, q * l * 1.05, v); if (chorus === 2 && l >= 2) { strike('p', n - 12, a + .01, q * l, v * .4); if (Math.random() < .3) strike('p', n - 1, a - .07, .06, .1); } } }
    else if (i % 4 !== 3) { // short phrases from the chord, moving by neighbours, with room to breathe
      const sc = []; for (let n = 62; n <= 82; n++) if (c[1].some(k => (n - c[0] - k + 120) % 12 === 0)) sc.push(n); pos = Math.max(0, Math.min(sc.length - 1, pos));
      for (const b of [[0, 1, 1.5, 2], [.5, 1, 2], [0, .5, 1, 2, 3], [1, 1.5, 2]][Math.floor(Math.random() * 4)]) { strike('p', sc[pos], at(b) + touch(), q * (b === 2 ? 1.8 : .9), R(.2, .28)); const d = Math.random() < .75 ? 1 : 2; pos += pos + d >= sc.length ? -d : pos - d < 0 ? d : Math.random() < .5 ? d : -d; }
    }
    if (chorus !== 1 && !tune.length || chorus === 1 && i % 4 === 3) { const up = lh.concat(lh.map(n => n + 12)).slice(1, 7); up.forEach((n, k) => strike('p', n + 12, at(end ? 0 : 1) + q * k * (end ? .22 : .5), q * 1.6, .16 - k * .012)); }
    // bass in two, now and then leaning into the next root; brushes stay under everything
    const pluck = (n, a, l, v) => { tone(hz(n), a, l, { v, bus: bass, type: 'triangle', a: .012, lp: 700, lpTo: 180 }); tone(hz(n), a, l * .8, { v: v * .7, bus: bass, a: .012 }); }; pluck(c[0], t, q * (end ? 3.6 : 1.9), .26);
    if (!end) { pluck(c[0] + (c[1] === CH.h ? 6 : 7), at(2), q * 1.4, .2); if (Math.random() < .35) pluck(next[0] + (next[0] > c[0] ? -1 : 1), at(3.5), q * .4, .14);
      for (let b = 0; b < 4; b++) { hiss(at(b), q * .7, { f: 2600, to: 3600, v: .028, a: q * .25, bus: brush, q: .5 }); if (b % 2) hiss(at(b), .05, { ft: 'highpass', f: 6500, v: .035, bus: brush }); if (b % 2 && Math.random() < .5) hiss(at(b + .5), .04, { ft: 'highpass', f: 7000, v: .016, bus: brush }); } }
    t += q * 4; if (end) { t += q * 1.5; bar = 0; song = SONGS[++sn % SONGS.length]; } else bar++;
  }, 60);
}
