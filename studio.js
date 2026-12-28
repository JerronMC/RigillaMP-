'use strict';
/* button studio: drag, pinch or type sizes while the game runs */
(()=>{
const IDS=['sL','sR','bGL','bGR','bBeat','bCenter','bToss','bHop','bDash','bSlam','bEmote','bSend','bView','bMenu','net'];
const el=(t,p,par)=>{const e=Object.assign(document.createElement(t),p);par.appendChild(e);return e};
const style=el('style',{},document.head),data=()=>cfg.hud=cfg.hud||{b:{}};
function css(){const d=data();let t='';for(const id of IDS){const q=d.b[id];if(q)t+=`#${id}{translate:${q.x*100}vw ${q.y*100}vh;scale:${q.s}}`}
  if(d.color)t+=`#hud button,#hud .knob{background:${d.color}!important;color:#fff!important}`;
  t+=`#hud button,.stick{opacity:${d.a||1}}`;if(t!==style.textContent)style.textContent=t}
const bar=el('div',{id:'studio',className:'hide'},document.body);
let on=false,sel=null;const pts=new Map();
const item=id=>data().b[id]=data().b[id]||{x:0,y:0,s:1};
const name=el('b',{textContent:'Tap a button'},bar);
const size=el('input',{type:'number',min:50,max:250,step:5},el('label',{textContent:'Size % '},bar));
function select(id){$(sel)?.classList.remove('picked');sel=id;$(id).classList.add('picked');name.textContent=$(id).textContent.trim().slice(0,14)||id;size.value=Math.round(item(id).s*100)}
function resize(s){if(!sel||!Number.isFinite(s))return;item(sel).s=clamp(s,.5,2.5);size.value=Math.round(item(sel).s*100);css()}
size.onchange=()=>{resize(size.value/100);save()};
const btn=(t,fn)=>el('button',{textContent:t,onclick:fn},bar);
for(const[t,fx,fy]of[['Top left',0,0],['Top right',1,0],['Bottom left',0,1],['Bottom right',1,1]])btn(t,()=>{if(!sel)return;const r=$(sel).getBoundingClientRect(),q=item(sel);
  q.x+=((fx?innerWidth-r.width/2-8:r.width/2+8)-r.left-r.width/2)/innerWidth;q.y+=((fy?innerHeight-r.height/2-8:r.height/2+8)-r.top-r.height/2)/innerHeight;css();save()});
const color=el('input',{type:'color',value:'#ffb81c'},el('label',{textContent:'Color '},bar));color.oninput=()=>{data().color=color.value;css();save()};
const alpha=el('input',{type:'range',min:.3,max:1,step:.05},el('label',{textContent:'See-through '},bar));alpha.oninput=()=>{data().a=+alpha.value;css();save()};
btn('Reset all',()=>{delete cfg.hud;css();save()});
btn('Done',()=>{on=false;bar.classList.add('hide');document.body.classList.remove('editing');$(sel)?.classList.remove('picked');sel=null;pts.clear();save()});
function open(){if(state==='pause')setState('play');else if(state!=='play')startRound();
  on=true;bar.classList.remove('hide');document.body.classList.add('editing');alpha.value=data().a||1;css()}
const gap=()=>{const[a,b]=[...pts.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
let base=0,s0=1;
addEventListener('pointerdown',e=>{if(!on||bar.contains(e.target))return;
  const t=IDS.map($).find(n=>n&&n.contains(e.target));e.stopPropagation();e.preventDefault();
  if(t&&!pts.size)select(t.id);pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size===2&&sel){base=gap();s0=item(sel).s}},true);
addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!on||!p)return;e.stopPropagation();
  const dx=e.clientX-p[0],dy=e.clientY-p[1];pts.set(e.pointerId,[e.clientX,e.clientY]);if(!sel)return;
  if(pts.size>1){if(base)resize(s0*gap()/base)}else{const q=item(sel);q.x+=dx/innerWidth;q.y+=dy/innerHeight;css()}},true);
for(const t of['pointerup','pointercancel'])addEventListener(t,e=>{if(pts.delete(e.pointerId)){base=0;save()}},true);
el('button',{textContent:'Customize buttons',className:'big',onclick:open},$('pMain'));
setInterval(css,500);css();
})();
