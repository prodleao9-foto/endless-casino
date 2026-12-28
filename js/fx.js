// Everything that flies, flashes or glows: marquee lights, coins, confetti, flares, smoke and dust.
import * as T from './three.js';
import { toon, texture } from './build.js';
import { settings } from './state.js';
import { sfx } from './audio.js';
import { juice } from './render.js';
const N = 150, M = 240, coinsA = [], bitsA = [], flares = [], puffs = [], d = new T.Object3D(), col = new T.Color();
let inst, bits, next = 0, nb = 0, nf = 0, dust, smokeTex, lastCoin = 0;
export const bulbA = new T.MeshBasicMaterial({ vertexColors: true }), bulbB = new T.MeshBasicMaterial({ vertexColors: true });
/* Marquee bulbs with a life of their own. mode 0: lazy chase, 1: racing while a game runs, 2: a win, 3: resting after a loss.
   Lights travel along the row; the whole panel never flashes at once. */
const lamps = [];
export function chase(mode = 0) {
  const m = new T.ShaderMaterial({ vertexColors: true, transparent: true, depthWrite: false, // no depth, so the ink pass leaves lights unoutlined
     uniforms: { t: { value: 0 }, mode: { value: mode }, calm: { value: 0 } },
    vertexShader: 'attribute float ph; varying vec3 c; varying float p; void main(){ c = color; p = ph; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 c; varying float p; uniform float t, mode, calm;
      void main(){ float k = mode < .5 ? .3 + 1.5*pow(.5+.5*sin(p*.7 - t*2.2), 3.) : mode < 1.5 ? .25 + 1.9*step(.6, fract(p/6. - t*1.7)) : mode < 2.5 ? .7 + 1.3*(.5+.5*sin(p*1.57 + t*7.)) : .45;
      gl_FragColor = vec4(c * mix(k, 1.1, calm), 1.); }` });
  lamps.push(m); m.set = v => m.uniforms.mode.value = v; return m;
}
export const fx = {
  init(scene, tex) {
    const im = (g, m, n) => { const i = new T.InstancedMesh(g, m, n); i.layers.enable(1); i.frustumCulled = false; d.scale.setScalar(0); d.updateMatrix(); for (let k = 0; k < n; k++) i.setMatrixAt(k, d.matrix); scene.add(i); return i; };
    inst = im(new T.CylinderGeometry(.032, .032, .009, 14), toon({ color: 0xffc83d, emissive: 0x6a3a00 }), N); for (let i = 0; i < N; i++) coinsA.push({ life: 0 });
    bits = im(new T.BoxGeometry(.05, .032, .003), new T.MeshBasicMaterial(), M); for (let i = 0; i < M; i++) { bitsA.push({ life: 0 }); bits.setColorAt(i, col.set(0xffffff)); }
    for (let i = 0; i < 8; i++) { const s = glow(tex, 0xffffff, 1, 0); s.visible = false; s.layers.enable(1); scene.add(s); flares.push({ s, life: 0 }); }
    const p = new Float32Array(180 * 3); for (let i = 0; i < 180; i++) { p[i * 3] = Math.random() * 44 - 21; p[i * 3 + 1] = .6 + Math.random() * 3.4; p[i * 3 + 2] = Math.random() * 30 - 11; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); dust = new T.Points(g, new T.PointsMaterial({ map: tex, color: 0xffc878, size: .05, transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending })); dust.frustumCulled = false; scene.add(dust);
  },
  coins(p, n, ry = 0, rain = 0) { for (let i = 0; i < n; i++) setTimeout(() => { const c = coinsA[next++ % N], a = ry + (Math.random() - .5) * 1.5, s = .5 + Math.random() * 1.1; Object.assign(c, { x: p.x + (rain ? (Math.random() - .5) * 2.4 : 0), y: p.y + rain, z: p.z + (rain ? (Math.random() - .5) * 1.6 : 0), vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: rain ? 0 : 1.6 + Math.random() * 1.9, r: Math.random() * 6, w: 6 + Math.random() * 12, life: 2.8, hits: 0 }); }, i * 26); },
  confetti(p, colors, n = 60, up = 2.6) { for (let i = 0; i < n; i++) { const c = bitsA[nb % M], a = Math.random() * 6.3, s = Math.random() * 1.7; Object.assign(c, { x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: up * (.5 + Math.random() * .7), r: Math.random() * 6, w: 3 + Math.random() * 9, life: 2.2 + Math.random() }); bits.setColorAt(nb % M, col.set(colors[i % colors.length])); nb++; } bits.instanceColor.needsUpdate = true; },
  flare(p, color, size = 1, sec = .5) { const f = flares[nf++ % flares.length]; f.s.position.copy(p); f.s.material.color.set(color); f.size = size; f.sec = f.life = sec; f.s.visible = true; },
  punch(k) { juice.punch = settings.flash ? Math.max(juice.punch, k) : 0; },
  smoke(parent, x, y, z) { smokeTex ||= texture(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.55, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }); for (let i = 0; i < 4; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: smokeTex, color: 0xd8c8d0, transparent: true, depthWrite: false, opacity: 0 })); parent.add(s); puffs.push({ s, x, y, z, k: i / 4 }); } },
  update(dt, t) {
    let live = false;
    for (let i = 0; i < N; i++) { const c = coinsA[i]; if (c.life <= 0) continue; live = true; c.life -= dt; c.vy -= 8.5 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.r += c.w * dt;
      if (c.y < .02 && c.vy < 0) { if (c.hits++ < 2 && t - lastCoin > .035) { lastCoin = t; sfx('coin', .14 / c.hits); } c.y = .02; c.vy *= -.42; c.vx *= .6; c.vz *= .6; c.w *= .6; if (Math.abs(c.vy) < .3) { c.vy = 0; c.r = 0; c.w = 0; } } // you hear each coin when it lands
      put(inst, i, c, 1); }
    if (live || this.was) inst.instanceMatrix.needsUpdate = true; this.was = live;
    let lb = false; for (let i = 0; i < M; i++) { const c = bitsA[i]; if (c.life <= 0) continue; lb = true; c.life -= dt; c.vy = Math.max(-.9, c.vy - 5 * dt); c.vx *= 1 - dt; c.vz *= 1 - dt; c.x += (c.vx + Math.sin(t * 5 + i) * .25) * dt; c.y = Math.max(.02, c.y + c.vy * dt); c.z += c.vz * dt; if (c.y > .02) c.r += c.w * dt; put(bits, i, c, 1); }
    if (lb || this.wasB) bits.instanceMatrix.needsUpdate = true; this.wasB = lb;
    for (const f of flares) if (f.life > 0) { f.life -= dt; const k = 1 - f.life / f.sec; f.s.scale.setScalar(f.size * (.4 + 1.2 * k)); f.s.material.opacity = Math.max(0, 1 - k) * .8; f.s.visible = f.life > 0; }
    for (const p of puffs) { p.k = (p.k + dt * .16) % 1; const k = p.k; p.s.position.set(p.x + Math.sin(k * 7 + p.x) * .08 * k, p.y + k * .75, p.z); p.s.scale.setScalar(.07 + k * .36); p.s.material.opacity = .3 * Math.sin(Math.PI * Math.min(1, k * 1.05)); }
    dust.position.y = Math.sin(t * .13) * .25; dust.position.x = Math.sin(t * .07) * .5;
    for (const m of lamps) { m.uniforms.t.value = t; m.uniforms.calm.value = settings.flash ? 0 : 1; }
    const k = settings.flash ? (Math.floor(t * 2.6) % 2 ? 1 : .35) : .85; bulbA.color.setScalar(k * 1.5); bulbB.color.setScalar((settings.flash ? 1.35 - k : .85) * 1.5);
    juice.punch = Math.max(0, juice.punch - dt * 1.5);
  },
};
function put(m, i, c, s) { d.position.set(c.x, c.y, c.z); d.rotation.set(c.r, c.r * .7, 0); d.scale.setScalar(Math.max(0, Math.min(s, c.life * 3))); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }
export function glow(tex, color, size, o = .5) { const s = new T.Sprite(new T.SpriteMaterial({ map: tex, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: o })); s.scale.setScalar(size); return s; }
