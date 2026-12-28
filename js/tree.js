// The skill tree sheet: four painted panels, poker-chip skills and the ropes between them.
import { BRANCHES, SKILLS, skillById } from './skills.js';
import { skills, skillState } from './state.js';
import { icon } from './art.js';
const pts = n => `${n} point${n === 1 ? '' : 's'}`;
const status = k => ({ owned: 'Learned', ready: pts(k.cost), short: pts(k.cost), locked: 'Locked' })[skillState(k.id)];
const missing = k => k.needs.filter(n => !skills.owned[n]).map(n => skillById[n].name).join(' and ');
let picked = null;
export const treeHtml = () => `<header class="top"><div><h2>Skill tree</h2><p>One point for every quota you pay. Skills are yours for good, even after bankruptcy.</p></div><div class="pts"><b></b><span></span></div></header>
<div class="branches">${BRANCHES.map(b => `<div class="branch" role="group" style="--c:${b.color}" aria-label="${b.name}"><h3>${b.name}</h3><p>${b.line}</p><div class="web"><svg aria-hidden="true"></svg>${SKILLS.filter(k => k.branch === b.id).map(k => `<button class="skill ${k.slot}" data-go="pick" data-v="${k.id}"><span class="chip"><i data-icon="${k.icon}"></i></span><b>${k.name}</b><span class="d">${k.desc}</span><em></em></button>`).join('')}</div></div>`).join('')}</div>
<footer class="pick" aria-live="polite"><div><b></b><span></span></div><button class="main" data-go="learn"></button><button data-go="back">Back</button></footer>`;
export function paintTree(root, id = picked) {
  picked = id || SKILLS.find(k => skillState(k.id) === 'ready')?.id || SKILLS.find(k => !skills.owned[k.id])?.id || SKILLS[0].id;
  root.querySelector('.pts b').textContent = skills.points; root.querySelector('.pts span').textContent = `skill point${skills.points === 1 ? '' : 's'} to spend`;
  root.querySelectorAll('.skill').forEach(e => { const k = skillById[e.dataset.v], st = skillState(k.id); e.className = `skill ${k.slot} ${st}`; e.setAttribute('aria-pressed', k.id === picked); e.querySelector('em').textContent = status(k); });
  const k = skillById[picked], st = skillState(picked), f = root.querySelector('.pick'), b = f.querySelector('.main');
  f.querySelector('b').textContent = k.name;
  f.querySelector('span').textContent = st === 'locked' ? `${k.desc} Needs ${missing(k)} first.` : st === 'short' ? `${k.desc} You need ${pts(k.cost - skills.points)} more.` : k.desc;
  b.textContent = st === 'ready' ? `Learn for ${status(k)}` : status(k); b.disabled = st !== 'ready'; b.dataset.v = picked; ropes(root);
}
function ropes(root) { // curves between chip centres, measured from the real layout
  root.querySelectorAll('.web').forEach(web => {
    const o = web.getBoundingClientRect(), at = id => { const r = web.querySelector(`[data-v=${id}] .chip`).getBoundingClientRect(); return [r.left + r.width / 2 - o.left, r.top + r.height / 2 - o.top, r.height / 2]; };
    const list = [...web.querySelectorAll('.skill')].flatMap(e => skillById[e.dataset.v].needs.map(n => [n, e.dataset.v]));
    const svg = web.querySelector('svg'); svg.setAttribute('viewBox', `0 0 ${o.width} ${o.height}`);
    svg.innerHTML = list.map(([a, b]) => { const [x0, y0] = at(a), [x1, y1] = at(b), side = Math.abs(x1 - x0) < 4 ? 0 : 1, m = side ? (y1 > y0 && x0 === at(web.querySelector('.root').dataset.v)[0] ? `Q${x1} ${y0}` : `Q${x0} ${y1}`) : 'L'; const d = `M${x0} ${y0}${m} ${x1} ${y1}`, on = skills.owned[a] ? skills.owned[b] ? 'lit' : 'open' : ''; return `<path class="ink" d="${d}"/><path class="rope ${on}" d="${d}"/>`; }).join('');
  });
}
export function mountTree(root) {
  root.querySelectorAll('[data-icon]').forEach(e => e.replaceWith(icon(e.dataset.icon, 160)));
  const web = root.querySelector('.branches'), ro = new ResizeObserver(() => web.isConnected ? ropes(root) : ro.disconnect()); ro.observe(web); picked = null; paintTree(root);
}
