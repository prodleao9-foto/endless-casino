// Flying coins, marquee bulbs, light glows.
import * as T from './three.js';
import { toon, MAT } from './build.js';
import { settings } from './state.js';
const N = 110, coinsA = []; let inst, d = new T.Object3D(), next = 0;
export const bulbA = new T.MeshBasicMaterial({ vertexColors: true }), bulbB = new T.MeshBasicMaterial({ vertexColors: true });
export const fx = {
  init(scene) { inst = new T.InstancedMesh(new T.CylinderGeometry(.03, .03, .009, 14), toon({ color: 0xffc83d, emissive: 0x5a3000 }), N); inst.frustumCulled = false; for (let i = 0; i < N; i++) { coinsA.push({ life: 0 }); d.scale.setScalar(0); d.updateMatrix(); inst.setMatrixAt(i, d.matrix); } scene.add(inst); },
  coins(p, n, ry = 0) { for (let i = 0; i < n; i++) setTimeout(() => { const c = coinsA[next++ % N], a = ry + (Math.random() - .5) * 1.5, s = .5 + Math.random() * 1.1; Object.assign(c, { x: p.x, y: p.y, z: p.z, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: 1.6 + Math.random() * 1.9, r: Math.random() * 6, w: 6 + Math.random() * 12, life: 2.6 }); }, i * 26); },
  update(dt, t) {
    let live = false; for (let i = 0; i < N; i++) { const c = coinsA[i]; if (c.life <= 0) continue; live = true; c.life -= dt; c.vy -= 8.5 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.r += c.w * dt; if (c.y < .02 && c.vy < 0) { c.y = .02; c.vy *= -.42; c.vx *= .6; c.vz *= .6; c.w *= .6; if (Math.abs(c.vy) < .3) { c.vy = 0; c.r = 0; c.w = 0; } } d.position.set(c.x, c.y, c.z); d.rotation.set(c.r, c.r * .7, 0); d.scale.setScalar(Math.max(0, Math.min(1, c.life * 3))); d.updateMatrix(); inst.setMatrixAt(i, d.matrix); }
    if (live || this.was) inst.instanceMatrix.needsUpdate = true; this.was = live;
    const k = settings.flash ? (Math.floor(t * 2.6) % 2 ? 1 : .35) : .85; bulbA.color.setScalar(k * 1.5); bulbB.color.setScalar((settings.flash ? 1.35 - k : .85) * 1.5);
  },
};
export function glow(tex, color, size, o = .5) { const s = new T.Sprite(new T.SpriteMaterial({ map: tex, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: o })); s.scale.setScalar(size); return s; }
