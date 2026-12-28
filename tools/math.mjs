import * as R from '../js/rules.js'; import {quotaFor} from '../js/config.js';
console.log('quotas',Array.from({length:15},(_,i)=>quotaFor(i+1)).join(' '));
function rtp(t,mod={},o={}){const m=k=>mod[k]||0,r=R.buildReels(t,m);let s=0,h=0,sq=0,n=0;
 const L=r.map(x=>x.length);
 const sc=st=>{const w=R.windowAt(r,st);return R.scoreSlot(t,w,{...o,pair:mod.pair}).total};
 for(let a=0;a<L[0];a++)for(let b=0;b<L[1];b++)for(let c=0;c<L[2];c++){let st=[a,b,c],v=sc(st);
  if(t==='vault'){const w=R.windowAt(r,st).map(x=>x[1]),k=R.pairReel(w);if(k>=0&&v<1){let q=0;for(let d=0;d<L[k];d++){st[k]=d;q+=sc(st)}v=q/L[k]}}
  s+=v;sq+=v*v;h+=v>0;n++}
 return (s/n).toFixed(3)+' hit '+(h/n).toFixed(2)+' sd '+Math.sqrt(sq/n-(s/n)**2).toFixed(1)}
for(const t in R.SLOTS){console.log(t,'base',rtp(t),'| gold',rtp(t,{},{golden:1}),'| l7',rtp(t,{},{lucky7:1}),'| wild',rtp(t,{wild:1}),'| sev',rtp(t,{sevens:1}),'| pair',rtp(t,{pair:.4}))}
// blackjack simple basic strategy
function bj(mod={},N=300000,pays=1.5){const m=k=>mod[k]||0;let st=0,g=0;for(let i=0;i<N;i++){const d=R.deck(1);const P=[{cards:[d.pop(),d.pop()],stake:1}],D=[d.pop(),d.pop()];st++;
 if(!R.isBlackjack(P[0].cards)&&!R.isBlackjack(D)){const u=Math.min(10,D[0].r+1);const c=P[0].cards;
  if(c[0].r===c[1].r&&(c[0].r===0||c[0].r===7)){P[0].cards=[c[0],d.pop()];P.push({cards:[c[1],d.pop()],stake:1,split:1});P[0].split=1;st++}
  for(const h of P){let v=R.handValue(h.cards);if((v.total===11||v.total===10&&u<10&&u>1)&&h.cards.length===2){h.stake=2;h.doubled=1;st++;h.cards.push(d.pop());continue}
   while(1){v=R.handValue(h.cards);if(v.total>=21)break;if(m('charlie')&&h.cards.length>=5)break;const stand=v.soft?v.total>=18:v.total>=17||(v.total>=13&&u>=2&&u<=6)||(v.total===12&&u>=4&&u<=6);if(stand)break;h.cards.push(d.pop())}}
  while(R.handValue(D).total<17)D.push(d.pop())}
 g+=R.scoreBlackjack(P,D,m,pays).gross}return (1+(g-st)/N).toFixed(3)}
console.log('bj',bj(),'2:1',bj({bj:1}),'22',bj({soft22:1}),'charlie',bj({charlie:1}),'dback',bj({doubleBack:1}));
function gaunt(k,N=200000){let w=0;for(let i=0;i<N;i++){const d=R.deck();let c=d.pop(),ok=1;for(let j=0;j<k&&ok;j++){const n=d.pop();ok=R.callRight(c,n,c.r<6||(c.r===6&&Math.random()<.5));c=n}w+=ok}return w/N}
console.log('gauntlet p',gaunt(3),gaunt(4),gaunt(5));
const w=R.wheelWedges();console.log('wheel',w.length,w.reduce((s,x)=>s+(x==='A'?1:x),0)/24);

// baccarat, exact: every ordered set of six card values from eight decks
{const left=Array.from({length:10},(_,v)=>v?32:128),q={player:0,banker:0,tie:0},c=Array(6);
 (function go(i,p){if(i===6){q[R.scoreBaccarat('tie',...Object.values(R.playBaccarat(c.map(v=>({r:v?v-1:12})))),1).winner]+=p;return}
  for(let v=0;v<10;v++){if(!left[v])continue;const n=left[v]--;c[5-i]=v;go(i+1,p*n/(416-i));left[v]++}})(0,1);
 const f=x=>x.toFixed(4);console.log('baccarat wins: player',f(q.player),'banker',f(q.banker),'tie',f(q.tie),'| return: player',f(2*q.player+q.tie),'banker',f(1.95*q.banker+q.tie),'banker on $25',f(48/25*q.banker+q.tie),'tie',f(9*q.tie))}
