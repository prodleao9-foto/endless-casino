// First-person controller and the camera rig that glides into each playing position.
import * as T from './three.js';
import { camera, view } from './render.js';
import { world } from './world.js';
import { settings } from './state.js';
import { sfx } from './audio.js';
export const player = { x: 0, z: 17.6, yaw: 0, pitch: -.04, vx: 0, vz: 0, bob: 0, keys: {}, stick: { x: 0, y: 0 }, on: false };
const P = player, RAD = .3, look = new T.Matrix4(), up = new T.Vector3(0, 1, 0);
export function turn(dx, dy, k = 1) { P.yaw -= dx * .0022 * settings.sens * k; P.pitch = Math.max(-1.35, Math.min(1.35, P.pitch - dy * .0022 * settings.sens * k * (settings.invert ? -1 : 1))); }
export function spawn() { Object.assign(P, { x: 0, z: 17.6, yaw: 0, pitch: -.04, vx: 0, vz: 0 }); }
function collide() { for (let n = 0; n < 3; n++) for (const s of world.solid) { if (s.off) continue; const cx = Math.max(s.x0, Math.min(P.x, s.x1)), cz = Math.max(s.z0, Math.min(P.z, s.z1)), dx = P.x - cx, dz = P.z - cz, d = dx * dx + dz * dz; if (d >= RAD * RAD) continue; if (d > 1e-9) { const l = Math.sqrt(d); P.x = cx + dx / l * RAD; P.z = cz + dz / l * RAD; } else { const m = [P.x - s.x0, s.x1 - P.x, P.z - s.z0, s.z1 - P.z], i = m.indexOf(Math.min(...m)); if (i === 0) P.x = s.x0 - RAD; if (i === 1) P.x = s.x1 + RAD; if (i === 2) P.z = s.z0 - RAD; if (i === 3) P.z = s.z1 + RAD; } } }
export function move(dt) {
  const k = P.keys, st = P.stick; let f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) - st.y, r = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + st.x; if (!P.on) f = r = 0; const l = Math.hypot(f, r); if (l > 1) { f /= l; r /= l; }
  const v = k.ShiftLeft ? 4.6 : 3.3, s = Math.sin(P.yaw), c = Math.cos(P.yaw), tx = (-s * f + c * r) * v, tz = (-c * f - s * r) * v, a = 1 - Math.exp(-dt * 10); P.vx += (tx - P.vx) * a; P.vz += (tz - P.vz) * a; const ox = P.x, oz = P.z, n = Math.ceil(Math.hypot(P.vx, P.vz) * dt / .2) || 1; for (let i = 0; i < n; i++) { P.x += P.vx * dt / n; P.z += P.vz * dt / n; collide(); }
  const d = Math.hypot(P.x - ox, P.z - oz), b = P.bob; P.bob += d * 1.9; P.amp = (P.amp || 0) + (Math.min(1, d / Math.max(dt, .001) / 3) - (P.amp || 0)) * Math.min(1, dt * 7); if (Math.floor(b / Math.PI) !== Math.floor(P.bob / Math.PI)) sfx('step');
}
/* camera rig */
const rig = { mode: 'walk', k: 1, sec: .9, p: new T.Vector3(), q: new T.Quaternion(), fov: 66 }, tp = new T.Vector3(), tq = new T.Quaternion(), eu = new T.Euler(0, 0, 0, 'YXZ'); export { rig };
export function go(mode, target, sec = .9) { rig.p.copy(camera.position); rig.q.copy(camera.quaternion); rig.fov = camera.fov; rig.mode = mode; rig.target = target; rig.k = 0; rig.sec = sec; }
export function cam(dt, t, panel = 0) {
  let fov = view.portrait ? 78 : 66; rig.k = Math.min(1, rig.k + dt / rig.sec);
  if (rig.mode === 'walk') { const m = settings.bob ? P.amp || 0 : 0; tp.set(P.x + Math.cos(P.yaw) * Math.cos(P.bob) * .018 * m, 1.66 + Math.abs(Math.sin(P.bob)) * -.035 * m + (settings.bob ? Math.sin(t * 1.5) * .004 : 0), P.z - Math.sin(P.yaw) * Math.cos(P.bob) * .018 * m); tq.setFromEuler(eu.set(P.pitch, P.yaw, Math.cos(P.bob) * .0035 * m)); }
  else { const v = rig.target(t); tp.copy(v.p); tq.setFromRotationMatrix(look.lookAt(v.p, v.l, up)); if (v.fov) fov = v.fov; else { const d = v.p.distanceTo(v.l), eff = Math.max(.35, (view.h - (view.h < 480 ? 0 : panel) - 70) / view.h); fov = Math.max(2 * Math.atan(v.hw / d / camera.aspect / (view.h < 480 ? .54 : 1)), 2 * Math.atan(v.hh / d / eff)) * 180 / Math.PI; fov = Math.max(30, Math.min(104, fov)); } if (settings.bob) { tp.y += Math.sin(t * 1.1) * .004; } }
  const e = rig.k < 1 ? rig.k * rig.k * (3 - 2 * rig.k) : 1; camera.position.lerpVectors(rig.p, tp, e); camera.quaternion.slerpQuaternions(rig.q, tq, e); const nf = rig.fov + (fov - rig.fov) * e; if (rig.k >= 1) rig.fov = camera.fov + (fov - camera.fov) * Math.min(1, dt * 6); const F = rig.k >= 1 ? rig.fov : nf; if (Math.abs(F - camera.fov) > .001) { camera.fov = F; camera.updateProjectionMatrix(); }
}
