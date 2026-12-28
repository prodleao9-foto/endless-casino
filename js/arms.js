// Jointed arms for the people who work or sit at a table. Each hand has a place to be; a spring carries it there, the
// elbow follows, and the torso leans and turns to help. Places are in the person's own space, feet at the origin, facing +z.
import * as T from './three.js';
import { Builder, C, MAT } from './build.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Z = V(0, 0, 1), UP = .29, LOW = .27, REACH = UP + LOW - .004;
const a = V(), b = V(), c = V(), d = V(), e = V(), m = new T.Matrix4(), inv = new T.Matrix4(), q = new T.Quaternion(), qb = new T.Quaternion();
const R = (lo, hi) => lo + Math.random() * (hi - lo), soft = (from, to, dt, rate) => from + (to - from) * (1 - Math.exp(-dt * rate));
function hand(b, k, skin) { // palm down, fingers along +z, thumb on the inside
  b.sph(.044, 0, 0, .045, skin, { sy: .5, sz: 1.15 }); b.sph(.03, 0, 0, .004, skin, { sy: .8 });
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .0205, l = [.036, .046, .042, .028][k > 0 ? i : 3 - i]; b.cap(.0115, l, x, -.003, .088 + l * .42, skin, { rx: Math.PI / 2 + .16 }); }
  b.cap(.0125, .034, -k * .046, -.004, .052, skin, { ry: -k * .55, rx: Math.PI / 2 });
}
export function giveArms(P, o) { // o: lady, sleeve, skin, cuff, table (height of the edge), edge (how far in front), wide
  const mk = f => { const b = new Builder(); f(b); const M = b.mesh(MAT.paint); P.body.add(M); return M; }, t = o.lady ? .85 : 1, S = o.sleeve;
  P.hands = [1, -1].map(k => ({ k, at: V(k * .27, P.hip - .06, .06), v: V(), to: V(), turn: new T.Quaternion(), want: new T.Quaternion(), S: V(k * (o.lady ? .175 : .222), .47, 0),
    up: mk(b => b.cap(.05 * t, UP, 0, 0, UP / 2, S, { rx: Math.PI / 2 })), low: mk(b => { b.cyl(.036 * t, .046 * t, LOW, 0, 0, LOW / 2, S, { rx: Math.PI / 2, seg: 14 }); b.sph(.046 * t, 0, 0, 0, S); if (!o.lady) b.cyl(.041, .041, .028, 0, 0, LOW - .012, o.cuff, { rx: Math.PI / 2, seg: 14 }); }), hand: mk(b => hand(b, k, o.skin)) }));
  Object.assign(P, { table: o.table, edge: o.edge, wide: o.wide || .36, pose: 'rest', poseT: R(1, 5), lean: 0, twist: 0, pitch: 0, look: V(), gazeT: 0, gaze: 'eye', job: null });
  P.shoe = null;
  // Follow a card or a stack of chips for as long as it is within reach. Called with nothing, just a small move of the hand.
  P.deal = x => { const g = x?.o || (x?.isObject3D ? x : null); if (!g) return; if (P.job?.kind === 'spin') return; const p = P.root.worldToLocal(g.getWorldPosition(V())); P.job = { kind: 'follow', g, t: 0, h: p.x > -.08 ? 0 : 1, p }; };
  P.ready = (sec = .8) => { if (P.shoe) P.job = { kind: 'wait', t: 0, sec, h: 0, p: P.shoe.clone() }; };
  // Push a wheel: `x, z` is the rim in the parent's space.
  P.spin = (x, y, z) => { P.job = { kind: 'spin', t: 0, sec: .85, h: x < P.root.position.x ? 1 : 0, p: V(x, y, z).sub(P.root.position) }; };
  P.point = (x, y, z, sec = 2) => { P.job = { kind: 'point', t: 0, sec, h: x < 0 ? 1 : 0, p: V(x, y, z) }; };
}
// Where a hand should be: position of the wrist, the way the fingers point, the way the back of the hand faces.
function put(h, x, y, z, fx, fy, fz, ux, uy, uz) { h.to.set(x, y, z); c.set(fx, fy, fz).normalize(); a.set(ux, uy, uz).cross(c).normalize(); b.copy(c).cross(a); h.want.setFromRotationMatrix(m.makeBasis(a, b, c)); }
function pose(P, h, name) {
  const k = h.k, y = P.table, z = P.edge, t = P.t;
  if (P.table === undefined) { // standing free
    if (name === 'clasp') return put(h, k * .085, P.hip + .04 + (k > 0 ? .03 : 0), .21 + (k > 0 ? .022 : 0), -k * .9, -.35, .3, 0, .35, 1);
    return put(h, k * (.27 + .008 * Math.sin(t * .9 + k)), P.hip - .06, .05 + .012 * Math.sin(t * .7 + k), 0, -1, .16, k, 0, .15);
  }
  if (name === 'clasp') return put(h, k * .1, y + (P.shoe ? .075 : .035) + (k > 0 ? .03 : 0), z - .03, -k * .8, -.06, .6, k * .12, 1, 0);
  if (name === 'tie' && k > 0) return put(h, .075, P.hip + .4 + .012 * Math.sin(t * 7), .215, -.75, .45, -.12, .1, .25, 1);
  if (name === 'invite' && k > 0) return put(h, P.wide - .04, y + .13, z + .1, .3, .02, 1, .12, -1, .1);
  const tap = name === 'tap' && k > 0 ? Math.max(0, Math.sin(t * 9)) * .16 : 0; return put(h, k * P.wide, y + .02, z, -k * .16, -.02 + tap, 1, k * .05, 1, 0);
}
const GESTURES = { rest: [5, 10], clasp: [5, 9], tap: [1.4, 2.2], invite: [1.6, 2.2], tie: [1.5, 1.9] };
export function live(P, dt, eye) {
  dt = Math.min(dt, .1); P.t += dt; const t = P.t, [hr, hl] = P.hands, m0 = P.mood, sh = P.hip + .47, tabled = P.table !== undefined; let speed = 6.5, lean = tabled ? .07 : 0, twist = Math.sin(t * .31) * .05, roll = Math.sin(t * .47) * .012, lift = 0, shift = 0, see = null, shake = 0, nod = 0;
  // small habits between hands
  if (!P.job && !m0 && (P.poseT -= dt) < 0) { P.pose = P.pose === 'rest' ? ['clasp', 'tap', 'clasp', 'invite', 'tie'][Math.floor(Math.random() * (tabled ? P.sit ? 3 : 5 : 1))] : 'rest'; P.poseT = R(...GESTURES[P.pose]); }
  for (const h of P.hands) { pose(P, h, P.job || m0 ? 'rest' : P.pose); h.speed = speed; }
  const j = P.job; if (j) {
    j.t += dt; const h = P.hands[j.h], k = h.k; let p = j.p;
    if (j.kind === 'follow') {
      if (j.g.parent && !j.off) { const n = P.root.worldToLocal(j.g.getWorldPosition(d)); const far = Math.hypot(n.x, n.z); see = p; if (far > .82) { n.x *= .82 / far; n.z *= .82 / far; j.off = j.t; } if (n.z > .1) p.copy(n); else j.off = j.t; } else j.off ||= j.t;
      if (j.t > .42) j.off ||= j.t; if (j.off && j.t - j.off > .16) { if (P.shoe && j.h === 0) P.ready(.55); else P.job = null; }
      put(h, p.x * .86, Math.max(p.y, P.table) + .05 + (j.off ? .03 : 0), p.z - .105, p.x * .5, -.3, .9, 0, 1, .3); h.speed = 24; lean += .2 * Math.min(1, p.z / .5); twist -= k * .22; shift = Math.max(-.08, Math.min(.08, p.x * .14)); roll -= shift * 1.5;
    } else if (j.kind === 'wait') { put(h, p.x * .86, p.y + .07, p.z - .1, .35, -.3, .9, 0, 1, .3); h.speed = 13; lean += .19; twist -= .24; shift = .08; roll -= .12; if (j.t > j.sec) P.job = null; }
    else if (j.kind === 'spin') { // lay the fingers on the rim, push it round, let go
      const s = Math.max(0, Math.min(1, (j.t - .28) / .3)), w = s * s * (3 - 2 * s); put(h, p.x * .86 + w * .2, p.y + .035 + w * .05, p.z - .1 - w * .05, p.x, -.25, p.z, 0, 1, .2); h.speed = s ? 20 : 13; lean += .2; twist += .2 - w * .35; shift = -.08; roll += .1; see = p; if (j.t > j.sec) P.job = null; }
    else { put(h, p.x, p.y, p.z, p.x, .12, .25, k * .1, -1, .5); twist += p.x * .35; see = a.set(p.x * 3, p.y + .2, p.z).clone(); if (j.t > j.sec) P.job = null; }
  }
  if (m0) { // how the last hand went
    m0.t += dt; const s = Math.sin(m0.t * 14); if (m0.t > m0.sec) P.mood = null;
    else if (!j) for (const h of P.hands) { const k = h.k; h.speed = 14;
      if (m0.k === 'big') { put(h, k * .34, sh + .36 + s * .035 * k, .16, k * .12, 1, .12, 0, .1, -1); lift = Math.abs(Math.sin(m0.t * 7)) * .025; lean = -.03; nod = -.14; }
      else if (m0.k === 'win') { put(h, k * (.075 + .032 * (1 + s)), sh - .17, .29, -k * .25, .5, .8, k, .25, .1); h.speed = 26; nod = Math.sin(m0.t * 8) * .07; }
      else { h.speed = 8; put(h, k * .35, (tabled ? P.table : P.hip + .05) + .13, (P.edge ?? .16) + .06, k * .5, .1, 1, k * .1, -1, .15); shake = Math.sin(m0.t * 7) * .22 * Math.min(1, (m0.sec - m0.t) * 3); nod = .08; } }
  }
  // the torso moves first and everything hangs from it
  P.lean = soft(P.lean, lean, dt, 7); P.twist = soft(P.twist, twist, dt, 7); P.lift = soft(P.lift || 0, lift, dt, 18); P.shift = soft(P.shift || 0, shift, dt, 7); P.roll = soft(P.roll || 0, roll, dt, 7);
  const B = P.body; B.rotation.set(P.lean + Math.sin(t * 1.6) * .006, P.twist, P.roll); B.position.x = P.shift; B.position.y = P.hip + P.lift; B.scale.y = 1 + Math.sin(t * 1.6) * .006; B.updateMatrix(); inv.copy(B.matrix).invert(); qb.copy(B.quaternion).invert();
  for (const h of P.hands) {
    // a critically damped spring: quick to start, no wobble at the end, the same at any frame rate
    h.w = soft(h.w || h.speed, h.speed, dt, 10); const w = h.w, ex = Math.exp(-w * dt); for (const i of ['x', 'y', 'z']) { const x = h.at[i] - h.to[i], n = (h.v[i] + w * x) * dt; h.v[i] = (h.v[i] - w * n) * ex; h.at[i] = h.to[i] + (x + n) * ex; }
    if (tabled && h.at.z > P.edge - .06) h.at.y = Math.max(h.at.y, P.table + .018); // never through the table
    h.turn.slerp(h.want, 1 - Math.exp(-dt * w * .9));
    const W = a.copy(h.at).applyMatrix4(inv), dir = b.copy(W).sub(h.S), l = Math.max(.12, Math.min(REACH, dir.length())); dir.normalize(); W.copy(h.S).addScaledVector(dir, l);
    const n = (UP * UP - LOW * LOW + l * l) / (2 * l), up = Math.sqrt(Math.max(0, UP * UP - n * n)), pole = c.set(h.k * .62, -.6, -.55); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const E = d.copy(h.S).addScaledVector(dir, n).addScaledVector(pole, up); h.up.position.copy(h.S); h.up.quaternion.setFromUnitVectors(Z, e.copy(E).sub(h.S).normalize()); h.low.position.copy(E); h.low.quaternion.setFromUnitVectors(Z, e.copy(W).sub(E).normalize()); h.hand.position.copy(W); h.hand.quaternion.copy(q.copy(qb).multiply(h.turn));
  }
  // eyes: on the work while the hands are busy, otherwise shared between the player, the table and the room
  if ((P.gazeT -= dt) < 0) { P.gazeT = R(1.6, 4.5); P.gaze = Math.random() < .62 ? 'eye' : tabled && Math.random() < .6 ? 'table' : 'room'; P.side = R(-.7, .7); }
  let yaw = P.side * .8, tip = .02; const g = P.root.worldToLocal(a.set(eye.x, eye.y ?? 1.6, eye.z)), near = Math.hypot(g.x, g.z) < 3.4; if (!see && near && P.gaze === 'eye' || m0 && near) see = g;
  if (see) { yaw = Math.atan2(see.x, see.z); tip = Math.atan2(P.hip + .77 - see.y, Math.hypot(see.x, see.z)); if (Math.abs(yaw) > 1.7) { yaw = P.side; tip = 0; } } else if (tabled && P.gaze === 'table') { yaw = P.side * .4; tip = .42; }
  P.yaw = soft(P.yaw, Math.max(-1.15, Math.min(1.15, yaw)) - P.twist, dt, 5.5); P.pitch = soft(P.pitch, Math.max(-.3, Math.min(.5, tip)) - P.lean, dt, 5.5); P.shake = soft(P.shake || 0, shake, dt, 14); P.nod = soft(P.nod || 0, nod, dt, 12);
  P.head.rotation.set(P.pitch + P.nod, P.yaw + P.shake, Math.sin(t * .43) * .03 - P.yaw * .06);
}
