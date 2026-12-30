import * as T from './three.js';
import { initRender, warm, scene, camera, draw, resize, watchFps, view, hush, renderer, juice } from './render.js';
import { buildWorld, world, refreshWorld, paintQuota, block } from './world.js';
import { tick, tween, wait, ease } from './build.js';
import { fx } from './fx.js';
import { player as P, move, turn, spawn, go, cam, rig } from './player.js';
import { S, on, save, newRun, continueRun, leaveRun, settings, officeOpen, vipOpen, isBust, endReason, money, hasSave, eventDesc, passTime } from './state.js';
import { EVENTS } from './events.js';
import { ui, touch } from './ui.js';
import { startAudio, sfx, setZone } from './audio.js';
import { zoneOf, TINT } from './theme.js';
import { Slot } from './games/slots.js';
import { Roulette } from './games/roulette.js';
import { Blackjack } from './games/blackjack.js';
import { Baccarat } from './games/baccarat.js';
import { HighLow } from './games/highlow.js';
import { Wheel } from './games/wheel.js';
const $ = id => document.getElementById(id), stations = [];
let mode = 'load', near = null, fast = 1, clock = 0, saveT = 0;

/* ---- what is on the floor. Add a game by adding a line here. ---- */
function furnish() {
  const E = Math.PI / 2, put = g => { scene.add(g.group); stations.push(g); return g; };
  const slot = (type, x, z, ry, taken) => { const s = put(new Slot({ type, x, z, ry, taken })); if (taken) { const d = 1.02, sx = Math.sin(ry), cz = Math.cos(ry); s.player = world.guest({ sit: 1, seat: .76, gest: .8 }, x + sx * d, z + cz * d, ry + Math.PI); } return s; };
  [['fruit', 1], ['neon'], ['comet'], ['fruit']].forEach(([t, k], i) => slot(t, -9.5, -8.4 + i * 1.4, E, k)); [['neon'], ['fruit', 1], ['comet', 1], ['fruit']].forEach(([t, k], i) => slot(t, -10.4, -8.4 + i * 1.4, -E, k));
  [['neon'], ['fruit'], ['comet']].forEach(([t, k], i) => slot(t, -9.5, .6 + i * 1.4, E, k)); [['fruit'], ['neon', 1]].forEach(([t, k], i) => slot(t, -10.4, .6 + i * 1.4, -E, k));
  block(-10.85, -9, -9.05, -3.65); block(-10.85, 0, -9.05, 4);
  put(new Roulette({ x: 0, z: -1 })); block(-1.85, -1.75, 1.85, -.25); block(-2.2, -1.9, -1.7, -1.4);
  put(new Blackjack({ x: 6.8, z: 4.2 })); block(5.8, 3.7, 7.8, 5.1); put(new HighLow({ x: -3.4, z: 4.6 })); block(-4.4, 4.1, -2.4, 5.5);
  put(new Baccarat({ x: -10, z: 7.7 })); block(-11, 7.2, -9, 8.6);
  put(new Wheel({ x: 9.5, z: -11.2 })); block(7.85, -12, 11.15, -10.6); block(11.2, -10.95, 11.7, -10.45);
  put(new Slot({ type: 'vault', x: 17.4, z: 1.6, ry: 0 })); put(new Slot({ type: 'vault', x: 18.8, z: 1.6, ry: 0 })); block(16.85, 1, 19.4, 2);
  put(new Blackjack({ x: 19, z: 9.2, ry: Math.PI, vip: true, boost: 1.5 })); block(18, 8.3, 20, 9.7);
  put(new HighLow({ x: -17.6, z: -2.8, gauntlet: true })); block(-18.6, -3.3, -16.6, -1.9);
  const spot = (x, z, ry, label, r, use, why) => stations.push({ spot: new T.Vector3(x, 0, z), group: { position: new T.Vector3(x - Math.sin(ry), 0, z - Math.cos(ry)) }, r, use, prompt: () => label, why: why || (() => null) });
  spot(0, -9.2, 0, 'Talk to the cashier', 1.7, () => ui.open('cashier')); spot(-18.2, 7, Math.PI / 2, 'Browse the upgrade shop', 1.8, () => ui.open('shop')); spot(-19.1, -6.7, 0, 'Open the briefcase', 1.5, () => ui.open('market'), () => S?.event?.id === 'market' ? null : 'Only on Black Market nights');
}
/* ---- moving between walking, playing, menu ---- */
const setMode = m => { mode = m; ui.show(m); P.on = m === 'walk'; P.stick.x = P.stick.y = 0; };
function use() { if (mode !== 'walk' || !near || near.why()) return; P.keys = {}; if (near.use) { sfx('click'); return near.use(); } const g = near; document.exitPointerLock?.(); setMode('play'); ui.prompt(null); ui.game = g; g.enter(); go('station', () => g.view(), g.inSec); sfx('whoosh'); }
function leave() { const g = ui.game; if (!g || !g.canLeave()) return; g.leave(); ui.game = null; fast = 1; ui.closePanel(); setMode('walk'); go('walk', null, g.outSec || .7); save(); if (P.wasLocked) lock(); }
ui.look = g => go('station', () => g.view(), .8);
Object.assign(ui.hooks, {
  leave, use, fast: () => { fast = 3.2; }, pause: () => mode === 'walk' && ui.open('pause'), resume: () => { P.keys = {}; if (mode === 'walk' && P.wasLocked) lock(); }, quality: resize, bought: () => refreshWorld(true),
  menu: () => { if (ui.game) { ui.game.busy = false; ui.game.leave(); ui.game = null; ui.closePanel(); } if (S && !S.over) save(); leaveRun(); P.wasLocked = false; toMenu(); },
  lost: () => { if (ui.game) { ui.game.busy = false; } P.on = false; },
  start: cont => { startAudio(); hush(0, true); if (ui.game) { ui.game.busy = false; ui.game.leave(); ui.game = null; ui.closePanel(); } if (!(cont && continueRun())) newRun(); spawn(); ui.snap(); setMode('walk'); go('walk', null, 1.6); refreshWorld(true); if (S.offer) ui.open('offer'); else { announce(); if (isBust()) ui.lose(endReason()); } if (!touch) { P.wasLocked = true; lock(); } },
  paid: async () => { const b = world.bills.children; for (let i = 0; i < b.length; i++) { b[i].visible = true; if (i % 2 === 0) sfx('cash'); await wait(.07); } await wait(.5); b.forEach(x => x.visible = false); },
  levelUp: c => { refreshWorld(); ui.snap(); sfx('levelup'); ui.burst('LEVEL ' + S.level, 'Quota ' + money(S.quota), 'big'); setTimeout(() => ui.toast(`House credit: ${money(c)}`), 900); setTimeout(announce, 3400); if (P.wasLocked) lock(); },
});
function announce() { if (S?.event && mode !== 'menu') { const e = EVENTS[S.event.id]; ui.burst(e.name.toUpperCase(), '', 'win'); ui.toast(eventDesc(S.event.id)); sfx(S.event.id === 'blackout' ? 'power' : 'bell'); } }
function toMenu() { hush(.72); setMode('menu'); ui.menu(); refreshWorld(true); go('station', t => { const a = 9.95 + Math.sin(t * .13) * .05; return { p: new T.Vector3(Math.sin(a) * 6.5, 3.1 + Math.sin(a * 1.7) * .5, 7.2 + Math.cos(a) * 2.6), l: new T.Vector3(Math.sin(a * .6) * -2.5, 1.55, -5), fov: view.portrait ? 74 : 56 }; }, 1.4); }
on('change', () => { ui.hud(); paintQuota(); }); on('level', () => refreshWorld()); on('skills', () => S && refreshWorld(true)); on('rescue', t => setTimeout(() => ui.toast(t), 1500));

/* ---- input ---- */
const cv = $('view'), ray = new T.Raycaster(), v2 = new T.Vector2(); let drag = null, stickId = null, lookId = null, org;
const lock = () => { if (touch) return; try { cv.requestPointerLock()?.catch?.(() => { }); } catch { } }, locked = () => document.pointerLockElement === cv;
document.addEventListener('pointerlockchange', () => { if (locked()) { P.wasLocked = true; P.lk = true; lookId = null; lockT = performance.now(); } else { lookId = null; if (P.lk && mode === 'walk' && !ui.modal) ui.open('pause'); P.lk = false; } });
// Browsers sometimes report one huge, false mouse step while the pointer is locked, which would throw the view round.
// A real flick builds up over several events, so a lone step far bigger than the ones before it is dropped.
let lockT = 0, pace = 0;
document.addEventListener('mousemove', e => {
  if (!locked() || mode !== 'walk' || ui.modal) return; const m = Math.hypot(e.movementX, e.movementY), jump = m > 90 && m > 6 * (pace + 8) || performance.now() - lockT < 60;
  pace += ((jump ? Math.min(m, 90) : m) - pace) * .4; if (!jump) turn(e.movementX, e.movementY);
});
const aim = e => { const r = cv.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(v2, camera); return ray.ray; };
const hitObj = n => { const o = ui.game[n]; if (!o) return false; const c = new T.Vector3(); o.getWorldPosition(c); if (n === 'lever') c.y += .3; return ray.ray.distanceToPoint(c) < (n === 'lever' ? .26 : .11); }, hitMesh = n => ui.game[n] && ray.intersectObject(ui.game[n], true).length > 0;
cv.addEventListener('pointerdown', e => {
  startAudio(); drag = { x: e.clientX, y: e.clientY, m: 0 }; cv.setPointerCapture?.(e.pointerId); if (mode !== 'walk' || ui.modal) return;
  if (e.pointerType === 'mouse') { if (!locked()) lock(); lookId = e.pointerId; org = { x: e.clientX, y: e.clientY }; return; }
  if (e.clientX < innerWidth * .5 && stickId === null) { stickId = e.pointerId; const s = $('stick'); s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.classList.add('on'); P.so = { x: e.clientX, y: e.clientY }; } else if (lookId === null) { lookId = e.pointerId; org = { x: e.clientX, y: e.clientY }; }
});
cv.addEventListener('pointermove', e => {
  if (drag) drag.m += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0);
  if (e.pointerId === stickId) { let x = (e.clientX - P.so.x) / 52, y = (e.clientY - P.so.y) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } P.stick.x = x; P.stick.y = y; $('stick').firstElementChild.style.transform = `translate(${x * 38}px,${y * 38}px)`; }
  else if (e.pointerId === lookId && !locked() && mode === 'walk' && !ui.modal) { turn(e.clientX - org.x, e.clientY - org.y, e.pointerType === 'mouse' ? 1.6 : 2.5); org = { x: e.clientX, y: e.clientY }; }
  if (mode === 'play' && ui.game && !ui.modal && e.pointerType === 'mouse') { ui.game.hover?.(aim(e)); }
});
const up = e => { if (e.pointerId === stickId) { stickId = null; P.stick.x = P.stick.y = 0; $('stick').classList.remove('on'); $('stick').firstElementChild.style.transform = ''; } if (e.pointerId === lookId) lookId = null; if (drag && mode === 'play' && ui.game && !ui.modal && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 14 && e.type === 'pointerup') { const r = aim(e); if (ui.game.busy && ui.panelH && !ui.game.live && !(ui.game.turn >= 0)) fast = 3.2; else if (!ui.game.busy) ui.game.tap(hitObj, r, hitMesh); } drag = null; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (/INPUT|SELECT/.test(e.target.tagName) && e.code !== 'Escape') return; if (e.code === 'Escape') { if (ui.modal) ui.dismiss(); else if (ui.closePad()) return; else if (mode === 'play') leave(); else if (mode === 'walk') ui.open('pause'); return; }
  if (ui.modal || e.repeat && mode === 'play') return; if (mode === 'walk') { P.keys[e.code] = 1; if (e.code === 'KeyE' && !e.repeat) use(); if (/Arrow|Space/.test(e.code)) e.preventDefault(); } else if (mode === 'play') { if (/Space|Enter/.test(e.code)) { e.preventDefault(); document.activeElement?.blur?.(); } ui.key(e.code); }
}); addEventListener('keyup', e => { delete P.keys[e.code]; }); addEventListener('blur', () => { P.keys = {}; }); addEventListener('pagehide', () => S && !S.over && save());

/* ---- main loop ---- */
const tintC = new T.Color(), dir = new T.Vector3(), to = new T.Vector3();
function find() { let b = null, bd = 9; camera.getWorldDirection(dir); for (const s of stations) { const p = s.spot, d = Math.hypot(p.x - P.x, p.z - P.z); if (d > s.r || d > bd) continue; to.set(s.group.position.x - P.x, 0, s.group.position.z - P.z).normalize(); if (to.x * dir.x + to.z * dir.z < .45) continue; bd = d; b = s; } near = b; ui.prompt(b && b.prompt(), b && b.why()); }
// Room kept for the control panel. Set once on sitting down (with space for the result), so the view never shifts between rounds.
const seat = { g: null, w: 0, h: 0, room: 0 };
function panelRoom(g) {
  if (mode !== 'play' || !g || !ui.panelH) { seat.g = null; return 0; }
  if (seat.g !== g || seat.w !== view.w || seat.h !== view.h) Object.assign(seat, { g, w: view.w, h: view.h, room: ui.panelH + (g.full || g.result ? 0 : 49) }); return seat.room;
}
export function frame(dt, real = dt) { // `real` keeps the level clock honest when frames are slow
  clock += dt; const g = ui.game; if (!(g && g.busy)) fast = 1; tick(dt * fast); if (mode === 'walk' && !ui.modal) { move(dt); find(); } if (S && !S.over && mode !== 'menu' && !document.hidden) { S.stats.time += dt; if ((saveT += dt) > 15) { saveT = 0; save(); } }
  if (S && !S.over && !S.offer && mode !== 'menu' && !ui.modal && !document.hidden) { passTime(real); if (S.left <= 0 && !g?.busy) ui.timeUp(); }
  const room = panelRoom(g); view.shiftTo = mode === 'play' && g?.full ? g.shift || 0 : room ? (view.h < 480 ? 18 : room * .5) - 18 : 0; view.sxTo = mode === 'play' && !g?.full && ui.panelH && view.h < 480 ? Math.min(330, view.w * .44) / 2 : 0; cam(dt, clock, room); ui.eye.x = camera.position.x; ui.eye.z = camera.position.z; ui.tick(dt); fx.update(dt, clock);
  for (const p of world.people) { const r = p.root.position; if (Math.hypot(r.x - camera.position.x, r.z - camera.position.z) < 22) p.update(dt, ui.eye); } for (const s of stations) s.update?.(dt); for (const a of world.anim) a(clock, ui.eye);
  const zone = mode === 'menu' ? 'hall' : zoneOf(camera.position.x, camera.position.z); setZone(zone); juice.tint.lerp(tintC.set(TINT[zone]), Math.min(1, dt * 2)); ui.yaw = camera.rotation.y;
}
let last = 0, shadowT = 0; function loop(t) { requestAnimationFrame(loop); if (window.__stop) return; const dt = Math.min(.05, (t - last) / 1000 || .016); watchFps((t - last) / 1000 || .016); const real = Math.min(1, (t - last) / 1000 || 0); last = t; frame(dt, real); if ((shadowT += dt) > (settings.quality === 'low' ? 1e9 : .066)) { shadowT = 0; renderer.shadowMap.needsUpdate = mode === 'play'; } draw(clock); }
async function boot() {
  const say = t => $('loadText').textContent = t, breathe = () => new Promise(r => setTimeout(r, 20));
  try {
    say('Inking the signs'); await Promise.race([Promise.all(['64px Shrikhand', '64px Monoton', '64px "Bowlby One"', '64px "Barlow Condensed"', '64px Limelight', '64px Bangers'].map(f => document.fonts.load(f, 'A7$'))), new Promise(r => setTimeout(r, 4000))]); await breathe();
    initRender(cv); say('Laying the carpet'); await breathe(); buildWorld(scene); say('Dealing in the staff'); await breathe(); furnish(); fx.init(scene, world.tx.glow); scene.traverse(o => { if (o.isMesh && !o.material.isShaderMaterial) { } }); refreshWorld(true); scene.traverse(o => { if (o.isLight) o.layers.enable(1); }); renderer.shadowMap.needsUpdate = true; say('Warming up the lights'); await breathe(); toMenu(); rig.k = 1; frame(.016); warm(); draw(0); $('loading').remove(); requestAnimationFrame(loop);
    if (window.__test) Object.assign(window, { G: { stations, P, ui, frame, draw, use, world, renderer, camera, view, find, get S() { return S; }, get mode() { return mode; }, get clock() { return clock; }, rig, scene } });
  } catch (e) { console.error(e); say('This device could not open the casino. It needs a browser with WebGL 2.'); }
}
boot();
