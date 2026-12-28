// Stylised seventies characters. Each is a handful of merged meshes so a full room stays cheap.
import * as T from './three.js';
import { Builder, C, MAT, plane } from './build.js';
import { pick } from './rules.js';
import { beat } from './audio.js';
import { giveArms, live } from './arms.js';
const SKIN = [0xeab98a, 0xd79a6a, 0xb57546, 0x8a5230, 0xf2cba6, 0x6e3f24], HAIR = [0x231820, 0x4a2412, 0x8a4a1c, 0xc98a3a, 0x6a6470], SUIT = [0x2d3a5c, 0x6b2a3a, 0x7a5228, 0x2f5a48, 0x4a3050, 0xc9a86a, 0x3a2b2e, 0xb4552a], SHIRT = [0xf6e2b8, 0xe88a3a, 0xd8485a, 0x5fb0a4, 0xe9c04a], DRESS = [0xd22b4a, 0x17a99c, 0xe07a2a, 0x7a35a8, 0xe0a02f, 0x2a6ea0];
let shade; export const setShade = t => shade = t;
export function person(o = {}) {
  const lady = o.lady ?? Math.random() < .42, skin = o.skin ?? pick(SKIN), hair = o.hair ?? pick(HAIR), suit = o.suit ?? pick(lady ? DRESS : SUIT), shirt = o.shirt ?? pick(SHIRT), sit = o.sit, hat = o.hat ?? (!lady && Math.random() < .35), glasses = o.glasses ?? Math.random() < .25;
  const G = new T.Group(), P = { root: G, body: new T.Group(), t: Math.random() * 20, sit, kind: o.kind || 'idle', busy: 0 }; G.add(P.body);
  const hip = P.hip = sit ? (o.seat || .72) : .92; P.body.position.y = hip;
  const able = o.kind === 'dealer' || o.arms, low = able ? new T.Group() : P.body; if (able) { low.position.y = hip; G.add(low); } // feet stay put while the torso leans
  const mk = (f, parent, x = 0, y = 0, z = 0) => { const b = new Builder(); f(b); const m = b.mesh(MAT.paint); m.position.set(x, y, z); parent.add(m); return m; };
  const pants = lady ? suit : (o.pants ?? suit);
  mk(b => { // torso
    if (lady) { b.lathe([[0, -.06], [.17, -.05], [.19, .04], [.13, .24], [.165, .42], [.15, .5], [.06, .56], [0, .57]], 0, 0, 0, suit, { sz: .72 }); b.cyl(.05, .055, .1, 0, .58, 0, skin, { seg: 12 }); b.tor(.07, .012, 0, .545, .015, C.pale, { rx: 1.35, seg: 16, t: 6 }); }
    else { b.lathe([[0, -.08], [.17, -.07], [.18, .06], [.19, .3], [.235, .44], [.2, .53], [.07, .58], [0, .585]], 0, 0, 0, suit, { sz: .68 }); b.cyl(.058, .062, .1, 0, .59, 0, skin, { seg: 12 });
      b.shape(s => { s.moveTo(0, .02); s.lineTo(.07, .3); s.lineTo(.05, .32); s.lineTo(-.05, .32); s.lineTo(-.07, .3); }, .012, 0, .23, .135, shirt, { rx: -.06 });
      for (const k of [-1, 1]) b.shape(s => { s.moveTo(k * .01, 0); s.lineTo(k * .085, .29); s.lineTo(k * .15, .24); s.lineTo(k * .11, .2); s.lineTo(k * .13, .17); }, .014, 0, .24, .142, suit, { rx: -.06, flat: 1 });
      for (const k of [-1, 1]) b.shape(s => { s.moveTo(0, 0); s.lineTo(k * .035, .05); s.lineTo(k * .12, -.02); s.lineTo(k * .06, -.08); }, .014, 0, .53, .115, shirt, { flat: 1, rx: -.2 }); // wide collar
      if (o.tie !== 0) b.shape(s => { s.moveTo(-.02, .28); s.lineTo(.02, .28); s.lineTo(.034, .05); s.lineTo(0, .01); s.lineTo(-.034, .05); }, .012, 0, .25, .15, o.tie || pick([C.red, C.gold, C.teal, C.black]), { rx: -.06 }); else b.sph(.022, .02, .42, .16, C.pale);
      if (o.vest) b.lathe([[.196, .0], [.2, .28], [.21, .36]], 0, 0, 0, o.vest, { sz: .7 }); }
  }, P.body);
  P.head = mk(b => {
    b.sph(.108, 0, .13, 0, skin, { sy: 1.22, sz: 1.02 }); b.sph(.075, 0, .055, .022, skin, { sy: .8 }); b.cyl(.012, .026, .05, 0, .12, .115, skin, { rx: -.35, seg: 8 }); for (const k of [-1, 1]) b.sph(.024, k * .108, .125, 0, skin, { sx: .5 });
    for (const k of [-1, 1]) { b.sph(.0175, k * .04, .15, .097, 0xfff6e8, { sz: .5, flat: 1 }); b.sph(.0095, k * .04, .149, .1065, C.ink, { sz: .5, flat: 1 }); b.box(.042, lady ? .007 : .012, .012, k * .042, .183, .1, hair, { rz: k * -.12, flat: 1 }); }
    b.sph(lady ? .022 : .02, 0, .055, .092, lady ? 0xc4222f : 0x8a3a2a, { sy: .35, sz: .4 });
    if (lady) { b.sph(.135, 0, .165, -.035, hair, { sy: 1.12, sz: .92 }); const k = Math.random(); if (k < .5) for (const s of [-1, 1]) b.cap(.05, .16, s * .1, .03, -.02, hair, { rz: s * .15 }); else b.sph(.09, 0, .29, -.04, hair, { sy: .8 }); b.sph(.118, 0, .225, .028, hair, { sy: .42, sz: .75, rx: .35 }); for (const s of [-1, 1]) b.tor(.018, .004, s * .11, .07, .02, C.pale, { seg: 12, t: 5 }); }
    else { if (!hat && Math.random() < .3) b.sph(.165, 0, .2, -.02, hair, { sy: .95 }); else b.sph(.117, 0, .175, -.022, hair, { sy: 1.03, sz: 1 }); for (const s of [-1, 1]) b.box(.02, .075, .035, s * .102, .1, .025, hair); if (o.tache ?? Math.random() < .45) b.sph(.032, 0, .082, .104, hair, { sy: .32, sz: .5, sx: 1.25 }); }
    if (hat) { b.sph(.112, 0, .12, -.03, hair, { sy: .95 }); const h = o.hatC ?? suit; b.cyl(.2, .2, .012, 0, .225, 0, h, { sz: 1 }); b.lathe([[.128, 0], [.132, .05], [.115, .12], [.05, .105], [0, .1]], 0, .228, 0, h, { sz: 1.12 }); b.cyl(.134, .134, .032, 0, .25, 0, C.black); }
    if (glasses) { for (const k of [-1, 1]) b.cyl(.029, .029, .012, k * .042, .15, .112, o.kind === 'guard' ? C.black : 0x7a2f12, { rx: 1.57, seg: 12 }); b.box(.03, .006, .01, 0, .155, .114, C.black); }
  }, P.body, 0, .62, 0);
  if (able) giveArms(P, { lady, skin, sleeve: lady ? skin : suit, cuff: shirt, ...(o.kind === 'dealer' ? { table: .9, edge: .235, wide: .39 } : {}), ...o.arms });
  const arm = k => mk(b => { const fore = sit ? 1.35 : .22, L = .25; b.cap(.05, L - .02, 0, -L / 2, 0, lady ? skin : suit); b.at(0, -L - .015, 0, 0, () => { b.cap(.043, .19, 0, -.12, 0, lady ? skin : suit); if (!lady) b.cyl(.044, .044, .025, 0, -.245, 0, shirt, { seg: 12 }); b.sph(.046, 0, -.285, 0, skin, { sy: 1.1, sz: .7 }); b.cap(.012, .035, k * -.035, -.28, .018, skin, { rx: .3 }); if (o.kind === 'cig' && k > 0) { b.cyl(.006, .006, .08, 0, -.31, .05, C.white, { rx: 1.5, seg: 6 }); } if (o.drink && k > 0) { b.cyl(.034, .026, .09, 0, -.3, .05, 0xe89a2a, { rx: 1.4, seg: 12 }); } }, -fore); }, P.body, k * (lady ? .185 : .235), .47, 0);
  if (!able) { P.armR = arm(1); P.armL = arm(-1); P.armR.rotation.z = .1; P.armL.rotation.z = -.1; }
  if (sit) mk(b => { for (const k of [-1, 1]) { b.cap(.075, .3, k * .095, 0, .2, pants, { rx: 1.5 }); b.cap(.056, .3, k * .1, -.22, .38, lady ? skin : pants, { rx: .1 }); b.box(.085, .06, .2, k * .1, -.43, .43, lady ? suit : C.black); } }, low);
  else if (lady && !o.walk) mk(b => { b.lathe([[0, .02], [.17, 0], [.195, -.1], [.2, -.22], [.25, -.44], [.24, -.445], [0, -.4]], 0, 0, 0, suit, { sz: .8 }); for (const k of [-1, 1]) { b.cyl(.058, .04, .46, k * .075, -.62, 0, skin, { seg: 12 }); b.box(.07, .05, .17, k * .075, -.868, .045, C.red); b.box(.03, .05, .03, k * .075, -.895, -.03, C.red); } }, low);
  else { const leg = k => mk(b => { b.cyl(.088, .066, .46, 0, -.2, 0, pants, { seg: 14 }); b.cyl(.066, .115, .42, 0, -.63, 0, pants, { seg: 14 }); b.box(.095, .07, .25, 0, -.875, .045, C.black); }, low, k * .095, 0, 0); P.legR = leg(1); P.legL = leg(-1); }
  if (shade) { const s = plane(.95, .95, shade, { alpha: true, lit: false }); s.rotation.x = -Math.PI / 2; s.position.y = .012; G.add(s); }
  if (sit && !able) { P.armR.rotation.x = -.45; P.armL.rotation.x = -.5; } if (o.kind === 'guard') { P.armR.rotation.set(-.35, 0, -.55); P.armL.rotation.set(-.35, 0, .55); }
  if (!able) P.rest = { r: P.armR.rotation.x, l: P.armL.rotation.x, rz: P.armR.rotation.z, lz: P.armL.rotation.z }; P.yaw = 0; P.boss = o.boss; P.groove = o.groove ?? (P.kind === 'idle' && !o.boss ? .3 + Math.random() * .4 : 0); P.next = 4 + Math.random() * 20;
  // moods: 'win' claps and nods, 'big' throws both arms up, 'lose' shakes the head
  P.react = (k, sec = k === 'big' ? 2.4 : 1.4) => { P.mood = { k, t: 0, sec }; };
  P.update = (dt, eye, reduce) => {
    if (able) { if (P.kind === 'idle' && (P.next -= dt) < 0) { P.next = 9 + Math.random() * 22; P.react(Math.random() < .2 ? 'big' : 'win', 1.3); } return live(P, dt, eye); }
    P.t += dt; const t = P.t; P.body.scale.y = 1 + Math.sin(t * 1.7) * .008; if (P.busy) return;
    if (P.mood && !P.path) return mood(P, dt, hip);
    if (P.groove && !P.path) P.body.position.y = hip - Math.abs(Math.sin(beat() * Math.PI)) * .022 * P.groove; // everyone nods along to the band
    if (P.kind === 'idle' && !P.boss && !P.still && (P.next -= dt) < 0) { P.next = 9 + Math.random() * 22; P.react(Math.random() < .3 ? 'big' : 'win', 1.3); }
    if (P.path) return walk(P, dt);
    // glance around, or at the player when they are near
    G.getWorldPosition(tmp); const dx = eye.x - tmp.x, dz = eye.z - tmp.z, d = Math.hypot(dx, dz); let a = Math.sin(t * .37 + Math.sin(t * .21) * 2) * .55; if (d < (P.boss || P.kind === 'guard' ? 9 : 3)) { const w = Math.atan2(dx, dz) - G.rotation.y - (P.baseYaw || 0); const n = Math.atan2(Math.sin(w), Math.cos(w)); if (Math.abs(n) < 1.3) a = n; }
    P.yaw += (a - P.yaw) * Math.min(1, dt * 3); P.head.rotation.y = P.yaw; P.head.rotation.x = Math.sin(t * .6) * .06; P.head.rotation.z = Math.sin(t * .43) * .05;
    P.body.rotation.y = Math.sin(t * .31) * .09; P.body.rotation.z = Math.sin(t * .8) * .014;
    if (P.kind !== 'guard') { const g = Math.max(0, Math.sin(t * .5 + P.phase)); P.armR.rotation.x = P.rest.r - g * g * (P.gest ?? .5); P.armL.rotation.x = P.rest.l + Math.sin(t * .9) * .05; }
  };
  P.phase = Math.random() * 6; if (o.drink) P.gest = 1.1; if (sit) P.gest = .35;
  return P;
}
const tmp = new T.Vector3();
function mood(P, dt, hip) {
  const m = P.mood, a = P.armR.rotation, b = P.armL.rotation, h = P.head.rotation; m.t += dt; const k = m.t / m.sec, e = Math.min(1, m.t * 6, (1 - k) * 5), q = Math.sin(m.t * 15), mix = (x, y) => x + (y - x) * e;
  if (k >= 1) { P.mood = null; a.x = P.rest.r; b.x = P.rest.l; a.z = P.rest.rz; b.z = P.rest.lz; h.z = 0; P.body.position.y = hip; return; }
  if (m.k === 'big') { a.x = mix(P.rest.r, -2.75 + q * .18); b.x = mix(P.rest.l, -2.75 - q * .18); a.z = mix(P.rest.rz, .3); b.z = mix(P.rest.lz, -.3); P.body.position.y = hip + Math.abs(Math.sin(m.t * 7.5)) * (P.sit ? .035 : .09) * e; h.x = -.18 * e; }
  else if (m.k === 'win') { a.x = mix(P.rest.r, -1.25); b.x = mix(P.rest.l, -1.25); a.z = mix(P.rest.rz, -.42 + q * .13); b.z = mix(P.rest.lz, .42 - q * .13); h.x = Math.sin(m.t * 9) * .13 * e; }
  else { h.y = P.yaw + Math.sin(m.t * 9) * .3 * e; h.x = .16 * e; a.z = mix(P.rest.rz, .35); b.z = mix(P.rest.lz, -.35); }
}
function walk(P, dt) {
  const g = P.root.position, p = P.path[P.leg_ || 0], dx = p[0] - g.x, dz = p[1] - g.z, d = Math.hypot(dx, dz);
  if (P.pause > 0) { P.pause -= dt; for (const l of [P.legR, P.legL]) l.rotation.x *= .85; P.head.rotation.y = Math.sin(P.t * .8) * .7; return; }
  if (d < .12) { P.leg_ = ((P.leg_ || 0) + 1) % P.path.length; if (p[2]) P.pause = p[2]; return; }
  const v = Math.min(d, .85 * dt), a = Math.atan2(dx, dz), w = Math.atan2(Math.sin(a - P.root.rotation.y), Math.cos(a - P.root.rotation.y)); g.x += dx / d * v; g.z += dz / d * v; P.root.rotation.y += w * Math.min(1, dt * 4);
  const s = Math.sin(P.t * 6.2); P.legR.rotation.x = s * .5; P.legL.rotation.x = -s * .5; if (P.kind !== 'guard') { P.armR.rotation.x = -s * .4; P.armL.rotation.x = s * .4; } P.body.position.y = .92 + Math.abs(s) * .02; P.head.rotation.y *= .9;
}
