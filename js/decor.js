// Dressing for the finished rooms: neon, light beams, a mirror ball, the band, and the men who own the place.
import * as T from './three.js';
import { Builder, C, plane, texture } from './build.js';
import { glow, chase, fx } from './fx.js';
import { settings } from './state.js';
const NEON = { red: 0xff3048, gold: 0xffb52e, green: 0x1fe08a, blue: 0x3a7bff, purple: 0xa45cff, pink: 0xff4f9a, teal: 0x32e0d0 };
export function buildDecor({ scene, tx, neon, guest, world }) {
  const add = m => (scene.add(m), m), tubes = new Builder({ grad: 0 }), dark = new Builder(), marquee = new Builder({ grad: 0, ph: 1 }), lit = { glow: 1.6 };
  const halo = (c, x, y, z, w, h = w, o = .24) => { const g = glow(tx.glow, c, 1, o); g.scale.set(w, h, 1); g.position.set(x, y, z); add(g); };
  /* bent-tube signs, drawn as outlines */
  const sign = (paths, color, x, y, z, ry, s) => { tubes.at(x, y, z, ry, () => paths.forEach(([p, closed]) => tubes.add(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(([a, b]) => new T.Vector3(a * s, b * s, 0)), !!closed, 'catmullrom', .3), p.length * 5, .042, 6, !!closed), 0, 0, 0, color, lit))); halo(color, x + Math.sin(ry) * .2, y, z + Math.cos(ry) * .2, s * 3.6); };
  const SUIT = {
    heart: [[[[0, -1], [-.9, .1], [-.75, .75], [-.3, .8], [0, .4], [.3, .8], [.75, .75], [.9, .1]], 1]], diamond: [[[[0, 1], [.25, .45], [.7, 0], [.25, -.45], [0, -1], [-.25, -.45], [-.7, 0], [-.25, .45]], 1]],
    spade: [[[[0, 1], [.35, .45], [.85, 0], [.7, -.5], [.15, -.4], [.32, -1], [-.32, -1], [-.15, -.4], [-.7, -.5], [-.85, 0], [-.35, .45]], 1]],
    club: [[[[.12, -.3], [.6, -.55], [.95, -.15], [.6, .2], [.35, .15], [.45, .6], [0, 1], [-.45, .6], [-.35, .15], [-.6, .2], [-.95, -.15], [-.6, -.55], [-.12, -.3], [-.3, -1], [.3, -1]], 1]],
    martini: [[[[-.9, .8], [.9, .8], [.02, -.1], [-.02, -.1]], 1], [[[0, -.1], [0, -.9]]], [[[-.5, -.95], [.5, -.95]]], [[[-.1, .3], [.5, 1.15]]]],
  };
  for (const [k, c, x] of [['spade', NEON.blue, -11.6], ['heart', NEON.red, -5.9], ['diamond', NEON.gold, 5.9], ['club', NEON.green, 11.6]]) sign(SUIT[k], c, x, 4.75, 11.7, Math.PI, .62);
  sign(SUIT.martini, NEON.teal, 13.7, 4.4, -.9, -Math.PI / 2, .6); sign(SUIT.spade, NEON.purple, 13.7, 4.3, 9.5, -Math.PI / 2, .55); sign(SUIT.diamond, NEON.purple, 23.7, 3.1, 6.4, -Math.PI / 2, .6); sign(SUIT.heart, NEON.pink, 23.7, 3.1, 9.6, -Math.PI / 2, .5);
  neon('777', '#ff3048', 2.6, 1, -13.7, 4.5, -8.2, Math.PI / 2, { buzz: 1 }); neon('FORTUNE', '#ff9a3c', 3.4, .85, 9.5, 4.5, -11.75, 0);
  /* a lit name over every table */
  const over = (t, c, x, y, z, w) => { dark.box(w, .56, .12, x, y, z, C.ink); for (const s of [-1, 1]) { dark.box(w + .1, .05, .18, x, y + s * .3, z, C.gold); dark.cyl(.014, .014, 5.8 - y, x + s * w * .4, (5.8 + y) / 2, z, C.brass, { seg: 6 }); } const n = Math.round(w / .14); for (let i = 0; i < n; i++) for (const s of [-1, 1]) marquee.box(.05, .05, .05, x - w / 2 + (i + .5) * w / n, y + s * .3, z + .1, 0xffe9a8); neon(t, c, w * .92, .48, x, y, z + .075); neon(t, c, w * .92, .48, x, y, z - .075, Math.PI); };
  over('ROULETTE', '#ff4a5c', -3.1, 2.95, -2.6, 1.7); over('BLACKJACK', '#2fe08a', 6.8, 2.95, 2.9, 2.3); over('BACCARAT', '#32d0e0', -10, 2.95, 6.4, 2.2); over('HIGH OR LOW', '#4aa0ff', -3.4, 2.95, 3.3, 2.3);
  /* coves of coloured light round the ceiling, and a marquee that runs right round the hall */
  const ring = (w, d, y, c, z = 0) => { for (const s of [-1, 1]) { tubes.box(w, .07, .07, 0, y, z + s * d / 2, c, lit); tubes.box(.07, .07, d, s * w / 2, y, z, c, lit); } }; ring(26.6, 22.8, 5.62, NEON.purple); ring(19, 15.5, 5.93, NEON.blue); ring(12, 9, 5.93, NEON.green);
  for (let i = 0; i < 74; i++) for (const s of [-1, 1]) marquee.box(.1, .1, .1, -13 + i * .356, 5.42, s * 11.62, 0xffd98a);
  for (let i = 0; i < 62; i++) for (const s of [-1, 1]) marquee.box(.1, .1, .1, s * 13.62, 5.42, -11 + i * .356, 0xffd98a);
  for (const [x, z, c] of [[-5.4, -7.2, NEON.green], [5.2, -7.2, NEON.blue], [-5.4, 9, NEON.blue], [5.4, 9, NEON.green]]) for (const y of [1.5, 3.3]) { tubes.tor(.335, .028, x, y, z, c, { rx: Math.PI / 2, seg: 24, t: 6, ...lit }); halo(c, x, y, z, 1.5, 1.1, .2); }
  /* beams falling on the tables */
  const beam = texture(8, 128, g => { const k = g.createLinearGradient(0, 0, 0, 128); k.addColorStop(0, 'rgba(255,255,255,.8)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 8, 128); });
  for (const [x, z, c, r] of [[0, -1, 0xffb35a, 1.7], [6.8, 4.3, 0x6fe0a0, 1.1], [-3.4, 4.8, 0x6fb0ff, 1.1], [-10, 7.9, 0x7fe0e8, 1.1], [9.6, -3, 0xffc070, 1.1], [19, 9, 0xb58aff, 1.1]]) { const h = x > 14 ? 3.3 : 4.2, m = new T.Mesh(new T.CylinderGeometry(.18, r, h, 24, 1, true), new T.MeshBasicMaterial({ map: beam, color: c, transparent: true, opacity: .14, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.position.set(x, .95 + h / 2, z); add(m); }
  /* mirror ball over the lounge floor */
  { const X = 18.2, Z = -4.6, ball = new T.Mesh(new T.IcosahedronGeometry(.34, 3), new T.MeshToonMaterial({ color: 0xdfe8f2, emissive: 0x30384a, flatShading: true })); ball.position.set(X, 3.55, Z); add(ball); dark.cyl(.012, .012, .7, X, 4.1, Z, C.steel, { seg: 6 });
    const n = 54, dots = new T.InstancedMesh(new T.CircleGeometry(.14, 10).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false }), n), o = new T.Object3D(), col = new T.Color(), P = Object.values(NEON); for (let i = 0; i < n; i++) dots.setColorAt(i, col.set(P[i % P.length])); dots.frustumCulled = false; add(dots);
    let placed = false; world.anim.push((t, eye) => { if (placed && eye && eye.x < 5) return; placed = true; const w = settings.flash ? t * .32 : 0; ball.rotation.y = w; for (let i = 0; i < n; i++) { const a = i * 2.4 + w, r = .8 + (Math.abs(Math.sin(i * 91.7) * 43.7) % 1) * 5.2, x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r, ok = x > 14.5 && x < 20.6 && z > -11.6 && z < -2; o.position.set(x, .022, z); o.scale.set(ok ? .8 + r * .16 : 0, 1, ok ? 1 : 0); o.rotation.y = -a; o.updateMatrix(); dots.setMatrixAt(i, o.matrix); } dots.instanceMatrix.needsUpdate = true; }); }
  /* the band on the little stage */
  { const q = Math.PI * .72, bs = guest({ lady: false, hat: true, suit: 0x2f6a9a, shirt: 0xffc23d, glasses: true, groove: 1 }, 15.1, -.35, q), tp = guest({ lady: false, hat: false, suit: C.red, shirt: C.white, tache: true, groove: 1 }, 15.75, -1.35, q);
    for (const p of [bs, tp]) p.root.position.y = .28; bs.rest.r = -.9; bs.rest.l = -1.9; bs.gest = .25; tp.rest.r = tp.rest.l = -1.75; tp.gest = 0; tp.still = true;
    const b = new Builder(); b.sph(.24, 0, .52, .42, 0x9a4a1c, { sz: .45 }); b.sph(.19, 0, .84, .42, 0x9a4a1c, { sz: .45 }); b.box(.05, .85, .04, 0, 1.3, .44, C.ink); b.sph(.045, 0, 1.75, .44, 0x9a4a1c); b.box(.02, .5, .01, 0, .68, .54, C.ink); b.cyl(.01, .01, .28, 0, .14, .42, C.steel, { seg: 6 }); bs.root.add(b.mesh());
    const h = new Builder(); h.cyl(.014, .014, .42, 0, .7, .32, C.gold, { rx: Math.PI / 2, seg: 8 }); h.cyl(.085, .016, .15, 0, .7, .58, C.gold, { rx: Math.PI / 2, seg: 16 }); h.tor(.05, .012, 0, .66, .36, C.gold, { ry: Math.PI / 2 }); tp.body.add(h.mesh()); }
  /* the family: quiet, well dressed, watching */
  const cigar = (p, x, y, z) => { const b = new Builder(); b.cyl(.011, .011, .1, x, y, z, 0x6b3a1c, { rx: Math.PI / 2, seg: 8 }); b.sph(.013, x, y, z + .055, 0xff7a3c, { glow: 1.6, flat: 1 }); p.head.add(b.mesh()); fx.smoke(p.head, x, y + .02, z + .08); };
  const men = { lady: false, hat: true, shirt: C.white, glasses: false, boss: 1 };
  const don = guest({ ...men, sit: 1, seat: .58, suit: C.black, hatC: 0x2a2030, tie: C.red, tache: true }, -19.2, -8.8, 0); cigar(don, .03, .055, .15);
  guest({ ...men, kind: 'guard', hat: false, glasses: true, suit: C.black, tie: C.black }, -21, -9.3, .3); guest({ ...men, kind: 'guard', hat: false, glasses: true, suit: 0x33303c, tie: C.burg }, -17.2, -9.6, -.3);
  const vip = guest({ ...men, sit: 1, seat: .56, suit: 0xf0e2c8, hatC: 0xf0e2c8, tie: C.plum }, 22.75, 7.1, -Math.PI / 2); cigar(vip, -.03, .055, .15); guest({ sit: 1, seat: .56, lady: true, suit: C.gold }, 22.75, 5.9, -Math.PI / 2 + .25);
  const a = guest({ ...men, suit: 0x2b3350, hatC: 0x2b3350, tie: C.gold }, 6.9, -7.6, 1.3); cigar(a, .03, .055, .15); guest({ ...men, suit: 0x5a1c2c, hatC: 0x3a1420, tie: C.black, tache: true }, 7.75, -7.4, -1.6);
  add(tubes.mesh(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }), false)); add(dark.mesh()); add(marquee.mesh(chase(), false));
}
