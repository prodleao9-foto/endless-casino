// Everything printed on the screen: HUD, control strip, cards, menus. All text goes in through esc() or numbers.
import { S, money, settings, saveSettings, records, hasSave, mod, payQuota, takeOffer, nextCredit, priceOf, buy, canBuy, rescue, isBust, endReason, endRun, CONFIG, skills, learnSkill, canReroll, rerollOffer, interestOn, eventDesc } from './state.js';
import { treeHtml, mountTree, paintTree } from './tree.js';
import { skillById } from './skills.js';
import { quotaFor } from './config.js';
import { byId, UPGRADES } from './upgrades.js';
import { EVENTS, GAME_NAMES } from './events.js';
import { icon } from './art.js';
import { sfx, levels, buzz } from './audio.js';
import { hush } from './render.js';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const touch = matchMedia('(pointer: coarse)').matches;
export const ui = { game: null, eye: { x: 0, y: 0, z: 0 }, modal: null, hooks: {}, panelH: 0, panelB: 90, hudB: 92 };
let shown = 0, had = 1e12, tmr, htmr;
ui.hud = () => {
  if (!S) return; const m = $('hMoney'), ok = S.money >= S.quota; $('hLevel').textContent = S.level;
  $('hQuota').textContent = `Quota ${money(S.quota)}${ok ? ' ready' : ''}`; $('hud').classList.toggle('ok', ok); fill();
  if (S.money > had) for (const e of [m, $('hCash').firstElementChild]) { e.classList.remove('up'); void e.getBoundingClientRect(); e.classList.add('up'); } had = S.money;
};
const fill = () => { const k = Math.max(0, Math.min(1, shown / S.quota)), b = $('hBar'), p = Math.floor(k * 100); b.firstElementChild.style.width = k * 100 + '%'; if (b.ariaValueNow !== String(p)) b.ariaValueNow = String(p); }; // follows the counting money
let sec = -1; const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
ui.tick = dt => { if (!S) return; const n = Math.ceil(S.left); if (n !== sec) { sec = n; $('hTime').textContent = mmss(n); $('hTime').className = n <= 15 ? settings.flash ? 'late flash' : 'late' : ''; } const d = S.money - shown; if (tally && tally.to !== S.money) tally = null; if (tally) { // a win counts up, with sound, and never holds up the next bet
    const c = tally; c.t += dt; const k = Math.min(1, c.t / c.sec), n = Math.floor(c.t / .055); shown = k === 1 ? c.to : c.from + (c.to - c.from) * (1 - (1 - k) ** 2); $('hMoney').textContent = money(shown); fill(); if (k === 1) { tally = null; sfx('counted', c.size); } else if (n !== c.n) { c.n = n; sfx('count', k); }
  } else if (d) { shown = Math.abs(d) < 1 ? S.money : shown + d * Math.min(1, dt * 9); $('hMoney').textContent = money(shown); fill(); } };
let tally = null;
ui.tally = size => { tally = { from: shown, to: S.money, t: 0, n: -1, size, sec: [.7, 1.3, 2.4][size] }; };
ui.snap = () => { tally = null; shown = S ? S.money : 0; $('hMoney').textContent = money(shown); ui.hud(); };
ui.show = m => { document.body.dataset.mode = m; };
ui.prompt = (t, why) => { const p = $('prompt'), k = t ? t + '|' + (why || '') : ''; if (p.dataset.k === k) return; p.dataset.k = k; p.hidden = !t; if (t) { $('pText').textContent = why ? `${t.replace(/^Play /, '')}: ${why}` : t; p.disabled = !!why; } };
ui.toast = t => { const e = $('toast'); e.textContent = t; e.className = 'on'; clearTimeout(tmr); tmr = setTimeout(() => e.className = '', 2600); };
ui.hint = t => { const e = $('hint'); e.textContent = t; e.className = 'on'; clearTimeout(htmr); htmr = setTimeout(() => e.className = '', 1500); };
ui.burst = (t, sub, kind = 'win') => { // comic lettering, one at a time
  const pts = Array.from({ length: 28 }, (_, i) => { const r = i % 2 ? 36 + Math.random() * 5 : 48 - Math.random() * 4, a = i / 28 * Math.PI * 2; return `${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r).toFixed(1)}`; }).join(' ');
  const e = document.createElement('div'), th = ui.game?.theme; e.className = 'burst ' + kind; if (th && (kind === 'win' || kind === 'big')) { e.style.setProperty('--ba', th.a); e.style.setProperty('--bb', th.b); } e.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon class="back" points="${pts}"/><polygon points="${pts}"/></svg><b>${esc(t)}</b>${sub ? `<i>${esc(sub)}</i>` : ''}`; const h = $('bursts'); h.replaceChildren(e); setTimeout(() => e.remove(), kind === 'big' ? 2400 : 1500);
};
/* ---- control strip for the game being played ---- */
let acts = [];
const glyph = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, ICON = { fast: glyph('<path d="M4 6l7 6-7 6zM13 6l7 6-7 6z"/>'), rules: glyph('<circle cx="12" cy="12" r="9.5"/><path d="M9.2 9.4a2.9 2.9 0 1 1 4.3 2.6c-1 .5-1.5 1-1.5 2M12 17.3v.1"/>'), leave: glyph('<path class="edge" d="M10 3.5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h4M10 12h11M17 7.8l4.2 4.2-4.2 4.2"/><path d="M10 3.5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h4M10 12h11M17 7.8l4.2 4.2-4.2 4.2"/>') };
const amount = (d, off) => `<button data-b="type" class="amt" aria-label="${d.betLabel || 'Bet'} ${money(d.bet.value)}. Type an amount" title="Type an amount" ${off ? 'disabled' : ''}><small>${d.betLabel || 'Bet'}</small><b>${money(d.bet.value)}</b></button>`;
ui.panel = g => {
  document.body.classList.toggle('full', !!g.full); if (g.full) return bar(g);
  const d = g.desc(), r = g.result, P = $('panel'), idle = g.busy && !(d.buttons || []).length, fast = `<button id="bFast">Speed up${touch ? '' : '<kbd>Space</kbd>'}</button>`; acts = d.buttons || [];
  // mid-round the score, or the chips on the felt, take the title's place
  let h = `<header>${d.score ? `<div class="score">${d.score.map(([k, v, on]) => `<span class="${on ? 'on' : ''}">${esc(k)} <b>${esc(v || '–')}</b></span>`).join('')}</div>` : d.sub && !r ? `<p class="sub">${esc(d.sub)}</p>` : `<h2>${esc(g.name[0].toUpperCase() + g.name.slice(1))}</h2>`}${idle && !d.score ? `<button id="bFast" class="ico" aria-label="Speed up" title="Speed up">${ICON.fast}</button>` : ''}<button id="bRules" class="ico" aria-label="Rules" title="Rules">${ICON.rules}</button><button id="bLeave" class="ico" aria-label="Leave" title="Leave" ${g.canLeave() ? '' : 'disabled'}>${ICON.leave}</button></header>`;
  if (r) { const w = r.total - r.staked; h += `<div class="res ${w > 0 ? 'win' : w < 0 ? 'lose' : ''}"><b>${esc(r.title)}</b><b>${w > 0 ? '+' : ''}${money(w)}</b>${[...r.lines, ...r.notes.map(n => `${n.label}: +${money(n.v)}`)].slice(0, 6).map(l => `<small>${esc(l)}</small>`).join('')}</div>`; }
  const row = (cls, html) => `<div class="row ${cls}">${html}</div>`; let c = '';
  if (d.bet && !g.busy) c += row('bet', `<button data-b="-1" aria-label="Lower bet">−</button>${amount(d)}<button data-b="1" aria-label="Raise bet">+</button><button data-b="max" aria-label="Maximum, ${money(d.bet.max)}">MAX</button>`);
  if (acts.length) c += row('acts' + (acts.length > 1 ? ' many' : ''), acts.map((b, i) => `<button data-a="${i}" class="${b.main ? 'main' : b.on ? 'on' : ''}" ${b.on === undefined ? '' : `aria-pressed="${b.on}"`} ${b.off ? 'disabled' : ''}><span>${esc(b.t)}${touch ? '' : `<kbd>${b.main ? 'Space' : i + 1}</kbd>`}</span>${b.small ? `<small>${esc(b.small)}</small>` : ''}</button>`).join(''));
  else if (idle && d.score) c += row('acts', fast); // same height as the choices, so the strip holds still between cards
  if (c) h += `<div class="ctl">${c}</div>`;
  P.innerHTML = h; P.hidden = false; P.style.setProperty('--panel', g.theme.panel); if (!idle || !ui.panelH) ui.panelH = P.offsetHeight; // the camera keeps its framing while the strip is folded
  P.classList.toggle('done', !!r && !g.busy);
};
// Full-screen machines: only the bet, the button and the way out. The machine itself shows results and prices.
const bar = g => {
  const d = g.desc(), P = $('panel'), b = d.buttons[0]; acts = d.buttons;
  P.innerHTML = `<button id="bLeave" class="ico" aria-label="Leave" title="Leave" ${g.canLeave() ? '' : 'disabled'}>${ICON.leave}</button><div class="row bet"><button data-b="-1" aria-label="Lower bet" ${g.busy ? 'disabled' : ''}>−</button>${amount(d, g.busy)}<button data-b="1" aria-label="Raise bet" ${g.busy ? 'disabled' : ''}>+</button></div><div class="row acts">${b ? `<button data-a="0" class="main">${esc(b.t)}</button>` : `<button id="bFast" class="main" aria-label="Speed up">${ICON.fast}</button>`}</div>`;
  P.hidden = false; P.classList.remove('done'); P.style.setProperty('--panel', g.theme.panel); ui.measure();
};
/* ---- typing a bet: keys on the screen, or the number keys of a keyboard ---- */
let typed = null; // null while closed
const paintPad = () => { const o = $('pad').querySelector('output'); o.textContent = money(+typed || (typed === '' ? ui.game.bet : 0)); o.classList.toggle('old', typed === ''); };
ui.openPad = () => {
  const g = ui.game; if (!g || g.busy || typed !== null) return; const d = g.desc(), k = (v, t = v, c = '', l = '') => `<button data-p="${v}" class="${c}" ${l && `aria-label="${l}"`}>${t}</button>`; typed = ''; document.exitPointerLock?.();
  const P = $('pad'); P.style.setProperty('--panel', g.theme.panel); P.innerHTML = `<div role="dialog" aria-label="Type an amount"><p><output aria-live="polite"></output><small>${money(CONFIG.minBet)} to ${money(d.bet.max)}</small></p><div class="keys">${k(1) + k(2) + k(3) + k('del', '⌫', 'alt', 'Delete') + k(4) + k(5) + k(6) + k('max', 'MAX', 'alt') + k(7) + k(8) + k(9) + k('ok', 'OK', 'ok') + k(0, 0, 'zero') + k('00')}</div></div>`; P.hidden = false; paintPad();
};
ui.closePad = () => { if (typed === null) return false; typed = null; $('pad').hidden = true; return true; };
ui.padKey = k => {
  const g = ui.game; if (!g || g.busy) return ui.closePad(); const b = g.betRow();
  if (k === 'ok') {
    const want = +typed, any = typed !== ''; ui.closePad(); if (!any) return;
    b.set(Math.floor(want / 5) * 5); // chips start at $5; set() also keeps it inside the limits
    if (want > b.max) ui.toast(`${money(b.max)} is the most you can bet here now`); else if (want < CONFIG.minBet) ui.toast(`The smallest bet is ${money(CONFIG.minBet)}`); else if (want % 5) ui.toast(`Bets go in steps of $5, so ${money(g.bet)}`);
    return;
  }
  sfx('key', k === 'max' ? 10 : k === 'del' ? 0 : +k); typed = k === 'del' ? typed.slice(0, -1) : k === 'max' ? String(b.max) : (typed + k).replace(/^0+/, '').slice(0, 10); paintPad();
};
ui.measure = () => { const P = $('panel'); ui.panelH = P.offsetHeight; ui.panelB = innerHeight - P.getBoundingClientRect().top + 8; ui.hudB = $('hud').getBoundingClientRect().bottom + 8; };
addEventListener('resize', () => ui.game?.full && ui.measure());
ui.closePanel = () => { ui.closePad(); document.body.classList.remove('full'); $('panel').hidden = true; ui.panelH = 0; acts = []; };
ui.key = c => { const g = ui.game; if (!g) return; if (typed !== null) { const n = /^(?:Digit|Numpad)(\d)$/.exec(c); return n ? ui.padKey(n[1]) : c === 'Backspace' || c === 'Delete' ? ui.padKey('del') : /Enter|Space/.test(c) ? ui.padKey('ok') : c === 'KeyM' ? ui.padKey('max') : undefined; } if (c === 'KeyB') return ui.openPad(); if (c === 'Space' || c === 'Enter') { if (g.busy && !acts.length) return ui.hooks.fast(); const m = acts.find(b => b.main && !b.off); m?.go(); } else if (/^Digit\d/.test(c)) { const b = acts[+c[5] - 1]; if (b && !b.off) b.go(); } else if (c === 'Minus' || c === 'ArrowDown' || c === 'ArrowLeft') !g.busy && g.step(-1); else if (c === 'Equal' || c === 'ArrowUp' || c === 'ArrowRight') !g.busy && g.step(1); };
document.addEventListener('click', e => {
  if (e.target.id === 'pad') return ui.closePad(); // tapped beside the keys
  const b = e.target.closest('button'); if (!b || b.disabled) return; const g = ui.game;
  if (b.dataset.p) return ui.padKey(b.dataset.p);
  if (b.dataset.b && g) { if (b.dataset.b === 'type') ui.openPad(); else if (b.dataset.b === 'max') { const r = g.betRow(); r.set(r.max); } else g.step(+b.dataset.b); }
  else if (b.dataset.a !== undefined) acts[+b.dataset.a]?.go();
  else if (b.id === 'bLeave') ui.hooks.leave(); else if (b.id === 'bFast') ui.hooks.fast(); else if (b.id === 'bRules') ui.open('rules'); else if (b.id === 'prompt') ui.hooks.use(); else if (b.id === 'bPause') ui.hooks.pause();
  else if (b.dataset.go) { sfx('click'); GO[b.dataset.go]?.(b.dataset.v, b); }
});
/* ---- modal sheets ---- */
const box = (cls, html) => { const m = $('modal'); m.className = cls; m.innerHTML = `<section role="dialog" aria-modal="true" tabindex="-1">${html}</section>`; m.hidden = false; m.querySelectorAll('[data-icon]').forEach(e => e.replaceWith(icon(e.dataset.icon, 150))); m.firstChild.focus({ preventScroll: true }); };
const X = '<button class="x" data-go="close">Close</button>';
const upCard = (id, foot) => { const u = byId[id], n = S.owned[id] || 0; return `<article class="card ${u.rar}"><header>${esc(u.game)}<em>${u.rar}</em></header><i data-icon="${u.icon}"></i><h3>${esc(u.name)}</h3><p>${esc(u.desc)}</p><footer>${u.max > 1 ? `<small>You have ${n} of ${u.max}</small>` : ''}${foot}</footer></article>`; };
const owned = () => { const o = Object.entries(S?.owned || {}); return o.length ? `<ul class="owned">${o.map(([id, n]) => `<li><b>${esc(byId[id].name)}${n > 1 ? ' ×' + n : ''}</b> ${esc(byId[id].desc)}</li>`).join('')}</ul>` : '<p>No upgrades yet. You pick one after every quota.</p>'; };
const range = (k, l, max = 1, st = .05) => `<label>${l}<input type="range" id="set-${k}" data-set="${k}" min="${k === 'sens' ? .3 : 0}" max="${max}" step="${st}" value="${settings[k]}"></label>`, check = (k, l) => `<label class="ck"><input type="checkbox" id="set-${k}" data-set="${k}" ${settings[k] ? 'checked' : ''}>${l}</label>`;
const treeLabel = () => `Skill tree${skills.points ? ` (${skills.points} to spend)` : ''}`;
const VIEWS = {
  tree: () => { box('tree', treeHtml()); mountTree($('modal').firstChild); },
  rules: () => box('sheet', `<h2>${esc(ui.game.name[0].toUpperCase() + ui.game.name.slice(1))}</h2>${ui.game.rules()}<p>Table limit now: ${money(ui.game.cap())}.</p>${X}`),
  pause: () => box('sheet', `<h2>Paused</h2><div class="menu"><button class="main" data-go="close">Keep playing</button><button data-go="view" data-v="run">This run</button><button data-go="view" data-v="tree">${treeLabel()}</button><button data-go="view" data-v="help">How to play</button><button data-go="view" data-v="settings">Settings</button><button data-go="menu">Save and go to main menu</button></div>`),
  run: () => box('sheet', `<h2>Level ${S.level}</h2><p>${S.event ? `<b>${esc(EVENTS[S.event.id].name)}.</b> ${esc(eventDesc(S.event.id))}${S.event.closed.length ? ` Affected: ${S.event.closed.map(g => GAME_NAMES[g]).join(' and ')}.` : ''}` : 'No special event tonight.'}</p><p>Next quota after this one: ${money(quotaFor(S.level + 1))}${mod('quotaCut') ? ' before your discount' : ''}.</p><h3>Your upgrades</h3>${owned()}<button class="x" data-go="back">Back</button>`),
  help: () => box('sheet', `<h2>How to play</h2><p><b>Earn enough to pay the quota.</b> You start with ${money(CONFIG.startMoney)} of play money and ${CONFIG.levelSeconds / 60} minutes a level. The clock runs while you walk and while you play, and stops while a menu is open. Play as many rounds as you can fit in.</p><p><b>Pay at the cashier</b> as soon as you have the money. What is left stays yours, the house advances you credit towards the next level, and you choose an upgrade for this run.</p><p><b>Every quota also earns a skill point.</b> Spend them in the skill tree, from the main menu, the pause menu or right after paying. Skills last for ever. Money and upgrades are lost when a run ends.</p><p><b>The run ends</b> if you go broke or run out of time while short of the quota. A round you have already started is always played out. There is no last level.</p><p><b>Spend money to get stronger</b> at the upgrade shop on the west side. Some nights have events: read the board in the lobby. Every room and every game is open from level 1.</p>${touch ? '<p><b>Controls:</b> drag on the left half to walk, drag on the right half to look, tap the gold button to play. Tap the bet amount to type your own. At a table, tap the felt, the lever or the wheel directly.</p>' : '<p><b>Controls:</b> WASD to walk, Shift to hurry, mouse to look, E to interact, Esc to leave or pause. At a game, Space is the main action, 1 to 5 the others, + and − change the bet, and B lets you type it. You can also click the felt, the lever or the wheel.</p>'}<button class="x" data-go="back">Back</button>`),
  settings: () => box('sheet', `<h2>Settings</h2><div class="set">${range('music', 'Music')}${range('sfx', 'Sound effects')}${range('ambient', 'Room noise')}${range('sens', 'Look sensitivity', 2.5, .1)}${check('flash', 'Flashing lights')}${navigator.vibrate ? check('buzz', 'Vibration on wins') : ''}${check('bob', 'Camera movement while walking')}${check('invert', 'Invert up and down')}<label>Picture quality<select id="set-quality" data-set="quality">${['auto', 'low', 'medium', 'high'].map(q => `<option ${settings.quality === q ? 'selected' : ''} value="${q}">${q[0].toUpperCase() + q.slice(1)}</option>`).join('')}</select></label></div><button class="x" data-go="back">Back</button>`),
  records: () => box('sheet', `<h2>Personal records</h2>${records.level ? `<dl>${stat('Highest level', records.level)}${stat('Most earned in a run', money(records.earned))}${stat('Largest payout', money(records.payout))}${stat('Most quotas paid', records.quotas)}${stat('Longest run', time(records.longest))}${stat('Runs started', records.runs)}${stat('Games played', records.games)}</dl>` : '<p>Nothing here yet. Finish a run and it will be written down.</p>'}<button class="x" data-go="back">Back</button>`),
  confirmNew: () => { const s = hasSave(); box('sheet', `<h2>Start again?</h2><p>You have a run in progress at level ${s.level} with ${money(s.money)}. A new run replaces it.</p><div class="menu"><button class="main" data-go="new" data-v="yes">Start a new run</button><button data-go="back">Keep the old one</button></div>`); },
  quit: () => box('sheet', `<h2>Lights out</h2><p>Your run is saved on this device. You can close this page now.</p><button class="x" data-go="back">Stay a while</button>`),
  cashier: () => { const short = S.quota - S.money, left = -short, thin = left < CONFIG.minBet; box('sheet cash', `<h2>Cashier</h2><dl>${stat('You have', money(S.money))}${stat(`Level ${S.level} quota`, money(S.quota))}${stat(short > 0 ? 'Still short' : 'Left after paying', money(Math.abs(short)))}${stat('House credit on paying', money(nextCredit()))}${left > 0 && interestOn(left, S.quota) ? stat('Money in the Bank', '+' + money(interestOn(left, S.quota))) : ''}${stat('Skill points on paying', '+' + CONFIG.skillPointsPerQuota)}${stat('Next quota', money(quotaFor(S.level + 1)))}</dl><p>${short > 0 ? `You have ${mmss(Math.ceil(S.left))} left to find it.` : thin ? 'This takes everything you have. You would start the next level on house credit alone.' : S.left > 0 ? `You can pay now, or use the last ${mmss(Math.ceil(S.left))} to build a cushion first.` : 'Time is up. Settle your quota to carry on.'}</p><button class="main wide" data-go="pay" ${short > 0 ? 'disabled' : ''}>Pay ${money(S.quota)}</button>${X}`); },
  offer: () => box('cards', `<h2>Quota paid. Choose one</h2><div class="deal n${S.offer.length}">${S.offer.map(id => upCard(id, `<button class="main" data-go="take" data-v="${id}">Take it</button>`)).join('')}</div>${S.offer.length ? '' : '<button class="main" data-go="take" data-v="">Continue</button>'}<div class="extra">${canReroll() ? '<button data-go="reroll">Second Opinion: swap these once</button>' : ''}<button data-go="view" data-v="tree">${treeLabel()}</button></div>`),
  shop: () => box('cards', `<h2>Upgrade shop</h2><p>You have ${money(S.money)}. New stock every level.</p><div class="deal n${S.shop.length}">${S.shop.map(i => upCard(i.id, buyBtn(i.id, i.sold))).join('')}</div>${X}`),
  market: () => box('cards', `<h2>Black market</h2><p>You have ${money(S.money)}. Rare goods, tonight only.</p><div class="deal">${S.event.stock.map(id => upCard(id, buyBtn(id, S.event.sold?.includes(id)))).join('')}</div>${X}`),
  over: d => { const s = S.stats, st = (k, l, v) => stat(l, v, d.best[k]); box('over', `<h1>BANKRUPT</h1><p>${esc(d.why)}</p><dl>${st('level', 'Highest level', S.level)}${st('earned', 'Total money earned', money(s.earned))}${st('payout', 'Largest payout', money(s.payout))}${st('quotas', 'Quotas completed', s.quotas)}${stat('Games played', s.games)}${st('longest', 'Run duration', time(s.time))}${stat('Personal best', 'Level ' + records.level)}</dl><div class="menu"><button class="main" data-go="new" data-v="yes">Restart</button><button data-go="view" data-v="tree">${treeLabel()}</button><button data-go="menu">Main menu</button></div>`); },
};
const stat = (k, v, best) => `<div><dt>${esc(k)}</dt><dd>${best ? '<em>New best</em> ' : ''}${esc(v)}</dd></div>`, time = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ' h ' : '') + (m ? m + ' min ' : '') + (h ? '' : s % 60 + ' s'); };
const buyBtn = (id, sold) => { const p = priceOf(id), max = (S.owned[id] || 0) >= byId[id].max; return `<button class="main" data-go="buy" data-v="${id}" ${sold || max || !canBuy(id) ? 'disabled' : ''}>${sold ? 'Sold' : max ? 'You have the most allowed' : 'Buy for ' + money(p)}</button>`; };
let stack = [];
ui.open = (v, d) => { ui.closePad(); if (!ui.modal) stack = []; ui.modal = v; stack.push([v, d]); document.body.classList.add('modal'); document.exitPointerLock?.(); VIEWS[v](d); };
ui.close = () => { ui.modal = null; stack = []; $('modal').hidden = true; document.body.classList.remove('modal'); };
ui.back = () => { stack.pop(); const p = stack.pop(); if (p) ui.open(...p); else ui.close(); };
ui.dismiss = () => { if (['offer', 'over'].includes(ui.modal)) return; stack.length > 1 ? ui.back() : GO.close(); };
const GO = {
  pick: v => paintTree($('modal').firstChild, v), reroll: () => { if (rerollOffer()) { sfx('card'); VIEWS.offer(); } },
  learn: v => { if (learnSkill(v)) { sfx('learn'); buzz([15, 40, 25]); ui.toast(skillById[v].name + ' is yours for good'); ui.treeCount(); paintTree($('modal').firstChild, v); } },
  close: () => { ui.close(); ui.hooks.resume(); }, back: () => ui.back(), view: v => ui.open(v), menu: () => { ui.close(); ui.hooks.menu(); },
  new: v => { if (v !== 'yes' && hasSave()) return ui.open('confirmNew'); ui.close(); ui.hooks.start(false); }, cont: () => { ui.close(); ui.hooks.start(true); },
  pay: async (v, b) => { b.disabled = true; const q = S.quota; if (!payQuota()) return; ui.close(); sfx('register'); ui.burst('PAID!', money(q), 'big'); await ui.hooks.paid(); ui.open('offer'); },
  take: v => { const c = takeOffer(v); ui.close(); sfx('stamp'); ui.hooks.levelUp(c); },
  buy: v => { if (buy(v)) { if (ui.modal === 'market') { (S.event.sold ||= []).push(v); } sfx('register'); ui.toast(byId[v].name + ' is yours'); const m = ui.modal; ui.close(); ui.open(m); ui.hooks.bought(); } },
};
document.addEventListener('input', e => { const k = e.target.dataset?.set; if (!k) return; settings[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? +e.target.value : e.target.value; saveSettings(); levels(); if (k === 'sfx') sfx('chip'); if (k === 'quality') ui.hooks.quality(); });
ui.treeCount = () => { $('mTree').textContent = treeLabel(); };
ui.menu = () => { ui.treeCount(); const s = hasSave(); $('mCont').hidden = !s; $('menu').classList.toggle('more', !!s); if (s) $('mCont').querySelector('small').textContent = `Level ${s.level}, ${money(s.money)}`; };
/* after every settled bet */
ui.after = g => {
  ui.hud(); if (isBust()) { const why = endReason(); g.busy = true; setTimeout(() => ui.lose(why), 1700); return; }
  // The fanfare is for the win that crosses the line, once a level. Having the money already only gets the reminder.
  const w = g.result ? g.result.total - g.result.staked : 0, crossed = w > 0 && S.money >= S.quota && S.money - w < S.quota && S.fanfare !== S.level; if (crossed) S.fanfare = S.level;
  if (S.money >= S.quota && (crossed || S.told !== S.level)) { S.told = S.level; setTimeout(() => { if (!(S?.money >= S?.quota)) return; ui.toast(`You have the quota. Pay ${money(S.quota)} at the cashier`); if (crossed) { sfx('quota'); buzz([20, 50, 20, 50, 40]); } }, 1600); }
};
// The clock has reached zero and nothing is being played.
ui.timeUp = () => { rescue(); if (S.left > 0) return; if (isBust()) return ui.lose(endReason()); if (!S.timeTold) { S.timeTold = true; ui.toast('Time is up. Pay the quota at the cashier'); ui.game?.refresh(); } };
ui.lose = why => { ui.hooks.lost(); const d = endRun(); d.why = why; sfx('end'); let k = 0; const f = setInterval(() => { k += .05; hush(Math.min(.85, k)); if (k >= .85) clearInterval(f); }, 40); ui.open('over', d); sfx('stamp'); };
