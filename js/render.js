// Renderer and the ink pass: cel banding, thick black outlines, shadow dots, paper grain.
import * as T from './three.js';
import { settings } from './state.js';
export let renderer, scene, camera;
let rt, post, postScene, postCam, dpr = 1;
export const view = { shift: 0, shiftTo: 0, sx: 0, sxTo: 0, w: 1, h: 1, portrait: false };
const VS = `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const FS = `
precision highp float; varying vec2 v;
uniform sampler2D tC, tD; uniform vec2 px; uniform float near, far, pix, scale, time, hush;
float iz(vec2 p){ return 1./near - texture2D(tD, p).r * (1./near - 1./far); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
void main(){
  vec2 sp = v / px;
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
  col = mix(vec3(L), col, 1.22);
  float n = 7., s = L*n, Lq = (floor(s) + smoothstep(.3,.7,fract(s))) / n;
  col *= mix(1., (Lq+.02)/L, .55);
  // printed dots in the shadows
  mat2 r = mat2(.7071,-.7071,.7071,.7071); vec2 g = fract(r*sp/(4.6*scale)) - .5;
  float dark = smoothstep(.36, .08, L);
  col *= 1. - .3*dark*smoothstep(.12, -.04, length(g) - .42*dark);
  col = mix(col, vec3(.045,.02,.035), e*.96);
  col *= 1. + (noise(sp*.8/scale)-.5)*.06;
  vec2 u = v-.5; col *= 1. - dot(u,u)*.62;
  col = mix(col, vec3(L)*vec3(.5,.22,.28), hush);
  gl_FragColor = vec4(col, 1.);
}`;
export function initRender(canvas) {
  renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__test });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace;
  scene = new T.Scene(); scene.background = new T.Color(0x0a0408);
  camera = new T.PerspectiveCamera(66, 1, .06, 70); camera.rotation.order = 'YXZ'; scene.add(camera);
  post = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, depthTest: false, depthWrite: false,
    uniforms: { tC: { value: null }, tD: { value: null }, px: { value: new T.Vector2() }, near: { value: .06 }, far: { value: 70 }, pix: { value: .001 }, scale: { value: 1 }, time: { value: 0 }, hush: { value: 0 } } });
  postScene = new T.Scene(); postCam = new T.Camera();
  const m = new T.Mesh(new T.PlaneGeometry(2, 2), post); m.frustumCulled = false; postScene.add(m);
  resize(); addEventListener('resize', resize);
}
let autoScale = 1;
export function resize() {
  const w = view.w = innerWidth, h = view.h = innerHeight; view.portrait = w < h * .9;
  const q = settings.quality, small = Math.min(w, h) < 600;
  const base = q === 'low' ? .85 : q === 'medium' ? 1.15 : q === 'high' ? 2 : (small ? 1.5 : 1.35);
  dpr = Math.min(devicePixelRatio || 1, base) * (q === 'auto' ? autoScale : 1);
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
  const W = Math.floor(w * dpr), H = Math.floor(h * dpr);
  rt?.dispose(); rt?.depthTexture?.dispose();
  rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, samples: q === 'low' ? 0 : 4, depthTexture: new T.DepthTexture(W, H, T.UnsignedIntType) });
  post.uniforms.tC.value = rt.texture; post.uniforms.tD.value = rt.depthTexture;
  post.uniforms.px.value.set(1 / W, 1 / H); post.uniforms.scale.value = Math.max(.75, H / (view.portrait ? 1100 : 900));
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
// If a device struggles, quietly draw fewer pixels.
let acc = 0, cnt = 0;
export function watchFps(dt) {
  if (settings.quality !== 'auto' || dt > .5) return;
  acc += dt; if (++cnt < 90) return;
  const f = cnt / acc; acc = cnt = 0;
  if (f < 34 && autoScale > .55) { autoScale *= .85; resize(); }
}
export const hush = v => post.uniforms.hush.value = v;
export function draw(t) {
  view.shift += (view.shiftTo - view.shift) * .12;
  view.sx += (view.sxTo - view.sx) * .12;
  if (Math.abs(view.shift) > .5 || view.sx > .5) camera.setViewOffset(view.w, view.h, view.sx, view.shift, view.w, view.h); else if (camera.view?.enabled) camera.clearViewOffset();
  post.uniforms.time.value = t; post.uniforms.pix.value = 2 * Math.tan(camera.fov * Math.PI / 360) / rt.height;
  renderer.setRenderTarget(rt); renderer.render(scene, camera);
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
}
