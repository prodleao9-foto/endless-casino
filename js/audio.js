// All sound is synthesised here: an endless jazz-funk band, a murmuring room and mechanical effects.
import { settings } from './state.js';
let ac, music, sfxBus, amb, noiseBuf, verb;
const now = () => ac.currentTime, R = (a, b) => a + Math.random() * (b - a);
export function startAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ac = new A(); const out = ac.createDynamicsCompressor(); out.connect(ac.destination);
  music = ac.createGain(); sfxBus = ac.createGain(); amb = ac.createGain(); [music, sfxBus, amb].forEach(n => n.connect(out));
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ir = ac.createBuffer(2, ac.sampleRate * 1.1, ac.sampleRate); for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 3.2); }
  verb = ac.createConvolver(); verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = .22; verb.connect(vg); vg.connect(out); sfxBus.connect(verb);
  levels(); room(); band();
  document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume());
}
export function levels() { if (!ac) return; const t = now(); music.gain.setTargetAtTime(settings.music * .5, t, .1); sfxBus.gain.setTargetAtTime(settings.sfx, t, .05); amb.gain.setTargetAtTime(settings.ambient * .6, t, .1); }
function tone(f, t, len, o = {}) {
  const os = ac.createOscillator(), g = ac.createGain(); os.type = o.type || 'sine'; os.frequency.setValueAtTime(f, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + len);
  const v = o.v ?? .2; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.a || .004)); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  let n = os; if (o.lp) { const f2 = ac.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.setValueAtTime(o.lp, t); if (o.lpTo) f2.frequency.exponentialRampToValueAtTime(o.lpTo, t + len); f2.Q.value = o.q || 1; os.connect(f2); n = f2; }
  n.connect(g); g.connect(o.bus || sfxBus); os.start(t); os.stop(t + len + .03);
}
function hiss(t, len, o = {}) {
  const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = noiseBuf; f.type = o.ft || 'bandpass'; f.frequency.setValueAtTime(o.f || 2000, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + len); f.Q.value = o.q || 1;
  g.gain.setValueAtTime(o.a ? .0001 : (o.v ?? .2), t); if (o.a) g.gain.exponentialRampToValueAtTime(o.v ?? .2, t + o.a); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f); f.connect(g); g.connect(o.bus || sfxBus); s.start(t, Math.random()); s.stop(t + len + .02);
}
const coin = (t, v = .1) => { const f = R(2300, 3600); tone(f, t, .22, { v, type: 'triangle' }); tone(f * 1.51, t, .14, { v: v * .6 }); hiss(t, .03, { f: 5000, v: v * .6 }); };
const FX = {
  click: t => { hiss(t, .03, { f: 2400, v: .3, q: 2 }); tone(320, t, .05, { v: .12, type: 'square', lp: 900 }); },
  lever: t => { hiss(t, .28, { f: 500, to: 1500, v: .3, q: 4 }); for (let i = 0; i < 7; i++) hiss(t + i * .035, .02, { f: 3000, v: .16 }); tone(95, t + .28, .16, { v: .5, to: 50 }); hiss(t + .28, .07, { f: 900, v: .5 }); },
  reelTick: t => hiss(t, .018, { f: 1800, v: .09, q: 3 }),
  reelStop: t => { tone(130, t, .11, { v: .45, to: 60 }); hiss(t, .05, { f: 1300, v: .45, q: 1.5 }); },
  coin: t => coin(t), coins: (t, n = 12) => { for (let i = 0; i < Math.min(50, n); i++) coin(t + i * .055 + R(0, .03), R(.05, .11)); },
  bell: (t, n = 6) => { for (let i = 0; i < n; i++) for (const [m, v] of [[1, .16], [2.76, .08], [5.4, .04]]) tone(1180 * m, t + i * .13, .5, { v }); },
  jackpot: t => { FX.bell(t, 18); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, t + i * .11, .5, { type: 'square', lp: 3000, v: .1 })); FX.coins(t + .5, 45); },
  win: t => [523, 659, 784].forEach((f, i) => tone(f, t + i * .09, .4, { type: 'triangle', v: .2 })),
  bigwin: t => { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * .08, .55, { type: 'sawtooth', lp: 2600, v: .11 })); FX.bell(t + .3, 4); },
  lose: t => { tone(196, t, .3, { type: 'triangle', v: .2, to: 180 }); tone(147, t + .2, .5, { type: 'triangle', v: .2, to: 120 }); },
  chip: t => { hiss(t, .025, { f: 3400, v: .35, q: 3 }); tone(1500, t, .04, { v: .12, type: 'triangle' }); hiss(t + .045, .02, { f: 3900, v: .18, q: 3 }); },
  card: t => { hiss(t, .11, { f: 1600, to: 4200, v: .26, q: .8 }); hiss(t + .1, .03, { f: 900, v: .22 }); },
  shuffle: t => { for (let i = 0; i < 22; i++) hiss(t + i * .024, .02, { f: 2200 + i * 40, v: .15 }); hiss(t + .56, .2, { f: 1300, to: 3200, v: .2 }); },
  roll: (t, len = 5) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(1150, t); f.frequency.exponentialRampToValueAtTime(420, t + len); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.24, t + .3); g.gain.linearRampToValueAtTime(.09, t + len); g.gain.linearRampToValueAtTime(0, t + len + .1); s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + len + .2); },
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
export const sfx = (n, a) => { if (ac && ac.state === 'running' && FX[n]) FX[n](now() + .005, a); };
/* the room: talk made of filtered noise syllables, glasses, distant bells */
function room() {
  const bed = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); bed.buffer = noiseBuf; bed.loop = true; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .6; g.gain.value = .05; bed.connect(f); f.connect(g); g.connect(amb); bed.start();
  const talk = () => { if (ac.state === 'running') { const p = R(95, 210), n = 3 + Math.random() * 7, v = R(.012, .035); let t = now(); for (let i = 0; i < n; i++) { const l = R(.08, .2), s = ac.createOscillator(), b = ac.createBiquadFilter(), g2 = ac.createGain(); s.type = 'sawtooth'; s.frequency.setValueAtTime(p * R(.9, 1.15), t); s.frequency.linearRampToValueAtTime(p * R(.85, 1.1), t + l); b.type = 'bandpass'; b.frequency.value = R(350, 1300); b.Q.value = 5; g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(v * 3, t + l * .3); g2.gain.linearRampToValueAtTime(0, t + l); s.connect(b); b.connect(g2); g2.connect(amb); s.start(t); s.stop(t + l); t += l + R(.01, .07); } } setTimeout(talk, R(140, 800)); };
  talk(); setTimeout(talk, 300); setTimeout(talk, 700);
  const bits = () => { if (ac.state === 'running') { const t = now(), k = Math.random(); if (k < .35) tone(R(2400, 3400), t, .4, { v: .03, bus: amb }); else if (k < .7) for (let i = 0; i < 6; i++) tone(R(2300, 3500), t + i * .07, .12, { v: .02, bus: amb, type: 'triangle' }); else for (let i = 0; i < 5; i++) tone(1180, t + i * .13, .3, { v: .018, bus: amb }); } setTimeout(bits, R(1500, 6000)); }; bits();
}
/* the band: original changes, walking-funk bass, electric piano, drums, vibraphone lines made up as it goes */
const hz = m => 440 * 2 ** ((m - 69) / 12);
const SONGS = [
  { bpm: 98, ch: [[38, [0, 3, 7, 10, 14]], [43, [0, 4, 7, 10, 14]], [36, [0, 4, 7, 11, 14]], [41, [0, 4, 7, 11]], [34, [0, 4, 7, 11]], [40, [0, 3, 6, 10]], [33, [0, 4, 7, 10]], [38, [0, 3, 7, 10]]], sc: [62, 64, 65, 67, 69, 72, 74, 76, 77, 79] },
  { bpm: 112, ch: [[40, [0, 3, 7, 10, 14]], [40, [0, 3, 7, 10]], [45, [0, 4, 7, 10, 14]], [45, [0, 4, 7, 10]], [36, [0, 4, 7, 11]], [38, [0, 4, 7, 10]], [40, [0, 3, 7, 10]], [35, [0, 4, 7, 10]]], sc: [64, 67, 69, 70, 71, 74, 76, 79, 81] },
  { bpm: 84, ch: [[41, [0, 3, 7, 10, 14]], [34, [0, 4, 7, 10, 14]], [39, [0, 4, 7, 11, 14]], [44, [0, 4, 7, 11]], [37, [0, 4, 7, 11]], [43, [0, 3, 6, 10]], [36, [0, 4, 7, 10]], [41, [0, 3, 7, 10]]], sc: [65, 67, 68, 70, 72, 75, 77, 79, 80] },
];
function band() {
  let song = SONGS[0], step = 0, t = ac.currentTime + .2, mel = 4, rest = 0, sn = 0;
  const keys = (n, at, len, v) => { tone(hz(n), at, len, { v, bus: music, type: 'triangle' }); tone(hz(n) * 2.01, at, len * .5, { v: v * .35, bus: music }); };
  setInterval(() => {
    if (ac.state !== 'running') { t = Math.max(t, ac.currentTime + .1); return; }
    while (t < ac.currentTime + .25) {
      const s16 = 60 / song.bpm / 4, i = step % 16, bar = Math.floor(step / 16), c = song.ch[bar % 8], at = t + (step % 2 ? s16 * .18 : 0), section = Math.floor(bar / 8) % 4;
      const bass = { 0: 0, 3: 0, 6: 7, 8: 12, 10: 10, 11: 7, 14: 5 }[i]; if (bass !== undefined && (i % 8 === 0 || Math.random() < .8)) tone(hz(c[0] + bass), at, s16 * 2.2, { v: .5, bus: music, type: 'sawtooth', lp: 700, lpTo: 160, q: 4 });
      if (i === 0 || i === 7 || i === 10) tone(120, at, .16, { v: .7, to: 42, bus: music }); if (i === 4 || i === 12) { hiss(at, .15, { f: 1900, v: .3, bus: music, q: .6 }); tone(190, at, .08, { v: .2, bus: music }); }
      if (section || bar > 1) hiss(at, i % 4 === 2 ? .09 : .03, { ft: 'highpass', f: 8000, v: i % 4 === 2 ? .12 : .07, bus: music });
      if (i === 2 || i === 7 || (i === 13 && Math.random() < .5)) c[1].slice(1).forEach(n => keys(c[0] + 24 + n, at, s16 * (i === 2 ? 3 : 2), .075));
      if ((section === 1 || section === 2) && [4, 12].includes(i)) for (const n of c[1].slice(1, 3)) tone(hz(c[0] + 24 + n), at, .06, { v: .06, type: 'square', lp: 2200, bus: music });
      if (section !== 0 && step % 2 === 0) { if (rest > 0) rest--; else if (Math.random() < .55) { mel = Math.max(0, Math.min(song.sc.length - 1, mel + Math.round(R(-2.4, 2.4)))); const f = hz(song.sc[mel] + (section === 3 ? 0 : 12)); if (section === 3) tone(f, at, s16 * 3.4, { v: .1, type: 'sawtooth', lp: 1900, a: .03, bus: music }); else { tone(f, at, .9, { v: .11, bus: music }); tone(f * 4, at, .2, { v: .025, bus: music }); } if (Math.random() < .22) rest = 3; } }
      step++; t += s16; if (step >= 16 * 48) { step = 0; song = SONGS[++sn % SONGS.length]; }
    }
  }, 60);
}
