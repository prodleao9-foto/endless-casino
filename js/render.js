// Renderer and the ink pass: cel banding, thick black outlines, shadow dots, paper grain.
import * as T from './three.js';
import { settings } from './state.js';
export let renderer, scene, camera;
export const juice = { punch: 0, tint: new T.Color(0x8a2440) }; // comic impact, 0 to 1, and the colour of the room you are in
let rt, inked, post, smooth, postMesh, postScene, postCam;
export const view = { shift: 0, shiftTo: 0, sx: 0, sxTo: 0, w: 1, h: 1, portrait: false };
const VS = `varying vec2 v0; void main(){ v0 = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const FS = `
precision highp float; varying vec2 v0;
uniform sampler2D tC, tD; uniform vec2 px; uniform float near, far, pix, scale, time, hush, punch; uniform vec3 tint;
float iz(vec2 p){ return 1./near - texture2D(tD, p).r * (1./near - 1./far); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
void main(){
  vec2 v = (v0 - .5) * (1. - .035*punch) + .5, sp = v / px;
  // slightly shaky pen: nudge where the edge is sampled
  vec2 wob = (vec2(noise(sp*.035/scale), noise(sp*.035/scale+40.)) - .5) * 1.6 * scale * px;
  vec3 col = texture2D(tC, v).rgb;
  vec2 p = (floor((v + wob) / px) + .5) * px; // whole texels only, or flat floors grow false edges
  float c = iz(p), z = 1./c;
  float o = max(1., floor(clamp(2.5/sqrt(z), .9, 2.1) * scale + .5)); vec2 q = px * o;
  // 1/z is flat across any plane on screen, so its second difference is zero except at real edges and creases
  float a = abs(iz(p+vec2(q.x,0.)) + iz(p-vec2(q.x,0.)) - 2.*c), b = abs(iz(p+vec2(0.,q.y)) + iz(p-vec2(0.,q.y)) - 2.*c);
  float d1 = .7 * abs(iz(p+q) + iz(p-q) - 2.*c);
  float e = smoothstep(.75, 1.7, max(max(a,b),d1) * z / (pix * o));
  e *= mix(1., .45, smoothstep(9., 30., z));
  col = 1. - exp(-col * 1.55);
  col = pow(col, vec3(1./2.2));
  float L = max(.001, dot(col, vec3(.3,.59,.11)));
  col = max(vec3(0.), mix(vec3(L), col, 1.34));
  float n = 7., s = L*n, Lq = (floor(s) + smoothstep(.3,.7,fract(s))) / n;
  col *= mix(1., (Lq+.02)/L, .55);
  // printed dots in the shadows
  mat2 r = mat2(.7071,-.7071,.7071,.7071); vec2 g = fract(r*sp/(4.6*scale)) - .5;
  float dark = smoothstep(.36, .08, L);
  col *= 1. - .3*dark*smoothstep(.12, -.04, length(g) - .42*dark);
  col = mix(col, vec3(.045,.02,.035), e*.96);
  col *= 1. + (noise(sp*.8/scale)-.5)*.06;
  vec2 u = v0-.5; float rim = dot(u,u); col = mix(col * (1. - rim*.5), tint * (.35 + L), smoothstep(.12, .62, rim) * .5); // corners fall into the room's colour, not black
  if (punch > .01) { float an = atan(u.y, u.x) * 26., ray = smoothstep(.62, .7, noise(vec2(an, floor(time*12.)*7.))) * smoothstep(.62 - .22*punch, .8, length(u*vec2(1.25,1.4))); col = mix(col, vec3(1.,.93,.7), ray * min(1., punch*1.4)); }
  col = mix(col, vec3(L)*vec3(.5,.22,.28), hush);
  gl_FragColor = vec4(col, 1.);
}`;
// Second pass, at the screen's own resolution: smooths the stair-steps off every ink line (FXAA, following each edge
// to its ends), then puts back a little crispness inside surfaces.
const FS2 = `
precision highp float; varying vec2 v0; uniform sampler2D tC; uniform vec2 px; uniform float crisp;
float lum(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
vec3 at(vec2 p){ return texture2D(tC, p).rgb; }
void main(){
  vec3 c = at(v0); float m = lum(c);
  vec3 cn = at(v0+vec2(0.,px.y)), cs = at(v0-vec2(0.,px.y)), ce = at(v0+vec2(px.x,0.)), cw = at(v0-vec2(px.x,0.));
  float n = lum(cn), s = lum(cs), e = lum(ce), w = lum(cw), hi = max(m, max(max(n,s),max(e,w))), lo = min(m, min(min(n,s),min(e,w))), range = hi - lo;
  if (range < max(.045, hi*.11)) { gl_FragColor = vec4(clamp(c + (c - (cn+cs+ce+cw)*.25)*crisp, 0., 1.), 1.); return; }
  float nw = lum(at(v0+px*vec2(-1.,1.))), ne = lum(at(v0+px)), sw = lum(at(v0-px)), se = lum(at(v0+px*vec2(1.,-1.)));
  float eh = abs(nw+sw-2.*w) + 2.*abs(n+s-2.*m) + abs(ne+se-2.*e), ev = abs(nw+ne-2.*n) + 2.*abs(w+e-2.*m) + abs(sw+se-2.*s);
  bool h = eh >= ev; float a = h ? s : w, b = h ? n : e, ga = abs(a-m), gb = abs(b-m), g = .25*max(ga,gb), st = h ? px.y : px.x, mean;
  if (ga >= gb) { st = -st; mean = .5*(a+m); } else mean = .5*(b+m);
  vec2 q = v0, o = h ? vec2(px.x,0.) : vec2(0.,px.y); if (h) q.y += st*.5; else q.x += st*.5;
  vec2 p1 = q - o, p2 = q + o; float l1 = lum(at(p1))-mean, l2 = lum(at(p2))-mean; bool d1 = abs(l1) >= g, d2 = abs(l2) >= g;
  for (int i = 0; i < 9; i++) { if (d1 && d2) break; float k = i < 4 ? 1. : i < 7 ? 2. : 4.;
    if (!d1) { p1 -= o*k; l1 = lum(at(p1))-mean; d1 = abs(l1) >= g; } if (!d2) { p2 += o*k; l2 = lum(at(p2))-mean; d2 = abs(l2) >= g; } }
  float t1 = h ? v0.x-p1.x : v0.y-p1.y, t2 = h ? p2.x-v0.x : p2.y-v0.y; bool one = t1 < t2;
  float off = ((one ? l1 : l2) < 0.) != (m < mean) ? .5 - min(t1,t2)/(t1+t2) : 0.;
  float sub = clamp(abs((2.*(n+s+e+w)+nw+ne+sw+se)/12. - m)/range, 0., 1.); sub = sub*sub*(3.-2.*sub); off = max(off, sub*sub*.6);
  vec2 r = v0; if (h) r.y += off*st; else r.x += off*st; gl_FragColor = vec4(at(r), 1.);
}`;
export function initRender(canvas) {
  renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__test });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace;
  scene = new T.Scene(); scene.background = new T.Color(0x0a0408);
  camera = new T.PerspectiveCamera(66, 1, .06, 70); camera.rotation.order = 'YXZ'; scene.add(camera);
  post = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, depthTest: false, depthWrite: false,
    uniforms: { tC: { value: null }, tD: { value: null }, px: { value: new T.Vector2() }, near: { value: .06 }, far: { value: 70 }, pix: { value: .001 }, scale: { value: 1 }, time: { value: 0 }, hush: { value: 0 }, punch: { value: 0 }, tint: { value: juice.tint } } });
  smooth = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS2, depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, px: { value: new T.Vector2() }, crisp: { value: .22 } } });
  postScene = new T.Scene(); postCam = new T.Camera();
  postMesh = new T.Mesh(new T.PlaneGeometry(2, 2), post); postMesh.frustumCulled = false; postScene.add(postMesh);
  resize(); addEventListener('resize', resize);
}
let autoScale = 1, key = '';
export function resize() {
  if (view.w === innerWidth && view.h === innerHeight && key === settings.quality + autoScale + devicePixelRatio) return; key = settings.quality + autoScale + devicePixelRatio;
  const w = view.w = innerWidth, h = view.h = innerHeight; view.portrait = w < h * .9;
  // [sharpest pixel ratio, most pixels to draw]. The canvas itself always matches the screen, up to 2 pixels per point.
  const q = settings.quality, [top, budget] = { low: [1, 1.2e6], medium: [1.5, 2.4e6], high: [2, 9e6], auto: [2, 4.2e6] }[q] || [2, 4.2e6], own = devicePixelRatio || 1;
  const dpr = Math.max(.7, Math.min(own, top, Math.max(1, Math.sqrt(budget / (w * h)))) * (q === 'auto' ? autoScale : 1));
  renderer.setPixelRatio(q === 'low' ? dpr : Math.max(dpr, Math.min(own, 2))); renderer.setSize(w, h, false);
  const W = Math.floor(w * dpr), H = Math.floor(h * dpr);
  rt?.dispose(); rt?.depthTexture?.dispose();
  rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: q === 'low' ? 0 : 4, depthTexture: new T.DepthTexture(W, H, T.UnsignedIntType) });
  inked?.dispose(); inked = new T.WebGLRenderTarget(W, H, { depthBuffer: false }); smooth.uniforms.tC.value = inked.texture; smooth.uniforms.px.value.set(1 / W, 1 / H);
  post.uniforms.tC.value = rt.texture; post.uniforms.tD.value = rt.depthTexture;
  post.uniforms.px.value.set(1 / W, 1 / H); post.uniforms.scale.value = Math.max(.75, H / (view.portrait ? 1100 : 900));
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
// If a device struggles, quietly draw fewer pixels.
// If fewer pixels do not make it faster, the pixels were not the problem (battery savers hold phones at 30), so go back.
let acc = 0, cnt = 0, slow = 0, before = null;
export function watchFps(dt) {
  if (settings.quality !== 'auto' || dt > .5) return;
  acc += dt; if (++cnt < 90) return;
  const f = cnt / acc; acc = cnt = 0;
  if (before) { const b = before; before = null; if (f < b.f * 1.12) { autoScale = b.scale; slow = -1e9; return resize(); } }
  slow = f < 36 ? slow + 1 : Math.min(slow, 0); // two slow spells in a row, so a hiccup while loading does not count
  if (slow > 1 && autoScale > .5) { before = { f, scale: autoScale }; slow = 0; autoScale *= .75; resize(); }
}
// Drains the colour out of the room. With `soft` it eases there instead of jumping.
let hushTo = 0; export const hush = (v, soft) => { hushTo = v; if (!soft) post.uniforms.hush.value = v; };
// Draw everything once behind the loading screen, seen or not, so nothing stalls the picture the first time you look at it.
export function warm() {
  const off = []; scene.traverse(o => { if (o.frustumCulled && (o.isMesh || o.isPoints || o.isSprite)) { off.push(o); o.frustumCulled = false; } });
  renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); off.forEach(o => { o.frustumCulled = true; });
}
export function draw(t) {
  view.shift += (view.shiftTo - view.shift) * .12;
  view.sx += (view.sxTo - view.sx) * .12;
  if (Math.abs(view.shift) > .5 || view.sx > .5) camera.setViewOffset(view.w, view.h, view.sx, view.shift, view.w, view.h); else if (camera.view?.enabled) camera.clearViewOffset();
  const hs = post.uniforms.hush; hs.value += (hushTo - hs.value) * .05; if (Math.abs(hushTo - hs.value) < .004) hs.value = hushTo;
  post.uniforms.time.value = t; post.uniforms.punch.value = juice.punch; post.uniforms.pix.value = 2 * Math.tan(camera.fov * Math.PI / 360) / rt.height;
  renderer.setRenderTarget(rt); renderer.render(scene, camera);
  postMesh.material = post; renderer.setRenderTarget(inked); renderer.render(postScene, postCam);
  postMesh.material = smooth; renderer.setRenderTarget(null); renderer.render(postScene, postCam);
}
