globalThis.localStorage={getItem(){return null},setItem(){},removeItem(){}};
const st=await import('../js/state.js'),R=await import('../js/rules.js');const {quotaFor}=await import('../js/config.js');
function run(policy){st.newRun();let S=st.S,guard=0;
 while(guard++<5e4){S=st.S;const buffer=policy.buffer*S.quota;
  if(S.money>=S.quota+buffer||(S.left<=0&&S.money>=S.quota)||(S.level===1&&policy.fast)){ if(S.money<S.quota)break; st.payQuota();const o=S.offer;const pr=policy.pref;o.sort((a,b)=>(pr.indexOf(b))-(pr.indexOf(a)));st.takeOffer(o[0]);continue}
  if(st.isBust())break;
  if(policy.shop)for(const it of S.shop)if(!it.sold&&policy.pref.indexOf(it.id)>=0&&S.money-st.priceOf(it.id)>S.quota*.45)st.buy(it.id);
  let need=S.quota+buffer-S.money;
  const mx=Math.min(S.money,st.maxBet('roulette'));let game='roulette';
  let b=Math.min(mx,Math.max(5,Math.ceil(need/5)*5));if(S.level===1)b=Math.min(b,100);
  b=Math.floor(b/5)*5; if(b<5||st.canPlay(game,b))break;
  st.stake(game,b); st.passTime(9);const n=R.rnd(37);const g=R.scoreRoulette({red:b},n,st.mod).gross;st.settle(st.reckon(game,b,g));
 } return S.level}
for(const [nm,p] of Object.entries({random:{buffer:0,pref:[]},fast:{fast:1,buffer:0,pref:[]},buffered:{buffer:.3,pref:[]},shopper:{shop:1,buffer:.3,pref:['red','tongue','streak','table','haggle','friend','insure','zero','dog','last','round']},grinder:{shop:1,buffer:1,pref:['red','tongue','streak','table','haggle','friend','insure','zero','dog','last','round']},build:{buffer:.3,pref:['red','tongue','streak','table','haggle','friend','insure','zero','dog','last','round']}})){
 const a=Array.from({length:3000},()=>run(p)).sort((x,y)=>x-y);console.log(nm,'median',a[1500],'p75',a[2250],'p90',a[2700],'p99',a[2970],'max',a.at(-1),'L1fail',a.filter(x=>x===1).length/3000)}
