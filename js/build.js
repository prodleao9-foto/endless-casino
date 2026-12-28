// Geometry helpers. A Builder gathers many painted shapes into one mesh, so a whole room is one draw call.
import * as T from './three.js';
const steps = new T.DataTexture(new Uint8Array([95, 170, 255]), 3, 1, T.RedFormat); steps.needsUpdate = true;
export const toon = (o = {}) => new T.MeshToonMaterial({ gradientMap: steps, ...o });
export const MAT = {
  paint: toon({ vertexColors: true }),
  glow: new T.MeshBasicMaterial({ vertexColors: true }),
};
export const C = { ink: 0x140a10, burg: 0x7a1530, deep: 0x4a0d22, gold: 0xe0a02f, brass: 0xb87a22, pale: 0xffd36b, wood: 0x6b3318, dark: 0x3c1a10, cream: 0xf6e2b8,
  felt: 0x0f6a42, leather: 0x74251a, red: 0xd22b35, teal: 0x17a99c, pink: 0xff4f86, blue: 0x2a4d9e, plum: 0x5a2560, black: 0x231820, white: 0xfff3dc, steel: 0x9aa3ad, marble: 0xe9d9c4 };
const col = new T.Color(), v3 = new T.Vector3();
const cache = {};
const geo = (k, f) => cache[k] ||= f();
export class Builder {
  constructor(o = {}) { this.pos = []; this.nor = []; this.col = []; this.uv = o.uv ? [] : null; this.uvs = o.uv; this.m = new T.Matrix4(); this.st = []; this.grad = o.grad ?? .16; this.ph = o.ph ? [] : null; this.n = 0; }
  at(x, y, z, ry, fn, rx = 0, rz = 0, s = 1) {
    this.st.push(this.m.clone());
    this.m.multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(s, s, s)));
    fn(this); this.m = this.st.pop(); return this;
  }
  add(g, x, y, z, color, o = {}) {
    if (g.index) g = g.toNonIndexed();
    const M = this.m.clone().multiply(new T.Matrix4().compose(v3.set(x, y, z).clone(), new T.Quaternion().setFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), new T.Vector3(o.sx || 1, o.sy || 1, o.sz || 1)));
    const N = new T.Matrix3().getNormalMatrix(M), P = g.attributes.position, Q = g.attributes.normal, s = this.pos.length;
    let lo = 1e9, hi = -1e9;
    for (let i = 0; i < P.count; i++) { v3.fromBufferAttribute(P, i).applyMatrix4(M); this.pos.push(v3.x, v3.y, v3.z); lo = Math.min(lo, v3.y); hi = Math.max(hi, v3.y); }
    for (let i = 0; i < P.count; i++) {
      v3.fromBufferAttribute(Q, i).applyMatrix3(N).normalize(); this.nor.push(v3.x, v3.y, v3.z);
      if (this.uv) { const X = this.pos[s + i * 3], Y = this.pos[s + i * 3 + 1], Z = this.pos[s + i * 3 + 2], u = this.uvs, ax = Math.abs(v3.x), ay = Math.abs(v3.y), az = Math.abs(v3.z);
        if (ay > ax && ay > az) this.uv.push(X / u, -Z / u); else if (ax > az) this.uv.push(-Math.sign(v3.x) * Z / u, Y / u); else this.uv.push(Math.sign(v3.z) * X / u, Y / u); }
    }
    col.set(color); const gr = o.flat ? 0 : this.grad;
    for (let i = 0; i < P.count; i++) { const k = 1 - gr * (1 - (this.pos[s + i * 3 + 1] - lo) / Math.max(.001, hi - lo)); const m = (o.glow || 1) * k; this.col.push(col.r * m, col.g * m, col.b * m); }
    if (this.ph) { for (let i = 0; i < P.count; i++) this.ph.push(this.n); this.n++; } // one number per bulb, for chase()
    return this;
  }
  box(w, h, d, x, y, z, c, o) { return this.add(geo('b', () => new T.BoxGeometry(1, 1, 1)), x, y, z, c, { ...o, sx: w, sy: h, sz: d }); }
  cyl(r1, r2, h, x, y, z, c, o = {}) { const s = o.seg || 24, k = (r1 / (r2 || 1)).toFixed(3); return r2 ? this.add(geo('c' + k + s, () => new T.CylinderGeometry(r1 / r2, 1, 1, s)), x, y, z, c, { ...o, sx: r2, sy: h, sz: r2 }) : this.add(new T.CylinderGeometry(r1, 0, h, s), x, y, z, c, o); }
  sph(r, x, y, z, c, o = {}) { return this.add(geo('s', () => new T.SphereGeometry(1, 20, 14)), x, y, z, c, { ...o, sx: r * (o.sx || 1), sy: r * (o.sy || 1), sz: r * (o.sz || 1) }); }
  tor(r, t, x, y, z, c, o = {}) { return this.add(new T.TorusGeometry(r, t, o.t || 8, o.seg || 28, o.arc || Math.PI * 2), x, y, z, c, o); }
  cap(r, h, x, y, z, c, o) { return this.add(new T.CapsuleGeometry(r, h, 5, 14), x, y, z, c, o); }
  lathe(pts, x, y, z, c, o = {}) { return this.add(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), o.seg || 28), x, y, z, c, o); }
  shape(fn, depth, x, y, z, c, o = {}) { const s = new T.Shape(); fn(s); return this.add(new T.ExtrudeGeometry(s, { depth, bevelEnabled: !!o.bevel, bevelSize: o.bevel || 0, bevelThickness: o.bevel || 0, bevelSegments: 2, curveSegments: o.curve || 20 }), x, y, z, c, o); }
  geometry() {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3)); if (this.uv) g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2)); if (this.ph) g.setAttribute('ph', new T.Float32BufferAttribute(this.ph, 1)); return g;
  }
  mesh(mat = MAT.paint, cast = true) { const m = new T.Mesh(this.geometry(), mat); m.castShadow = cast; m.receiveShadow = true; return m; }
}
export const B = fn => { const b = new Builder(); fn(b); return b.mesh(); };
export function plane(w, h, tex, o = {}) {
  const lit = o.lit !== false, mat = lit ? toon({ map: tex, transparent: !!o.alpha, side: o.side || T.FrontSide }) : new T.MeshBasicMaterial({ map: tex, transparent: !!o.alpha, side: o.side || T.FrontSide });
  if (o.alpha) mat.depthWrite = false; if (o.add) mat.blending = T.AdditiveBlending; if (o.glow) mat.color.setScalar(o.glow);
  const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.receiveShadow = lit; return m;
}
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function texture(w, h, draw, o = {}) {
  const c = canvas(w, h), g = c.getContext('2d'); draw(g, w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; // sharp floors and felt at a slant; three.js lowers it to what the device has
  if (o.repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.redraw = f => { (f || draw)(g, w, h); t.needsUpdate = true; }; t.g = g; return t;
}
/* small animation helpers, driven by the main loop */
const tweens = new Set();
export const ease = { io: k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, out: k => 1 - Math.pow(1 - k, 3), in: k => k * k, lin: k => k, back: k => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2) };
export function tween(sec, fn, e = ease.io) { return new Promise(r => tweens.add({ t: 0, sec, fn, e, r })); }
export const wait = s => tween(s, () => {});
export function tick(dt) { for (const t of [...tweens]) { t.t += dt; const k = Math.min(1, t.t / t.sec); t.fn(t.e(k), k); if (k >= 1) { tweens.delete(t); t.r(); } } }
export const lerp = (a, b, k) => a + (b - a) * k;
