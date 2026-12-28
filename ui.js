'use strict';
/* camera and button layout settings */
(()=>{
const set=$('pSet'),add=(tag,props,par)=>{const e=Object.assign(document.createElement(tag),props);par?par.appendChild(e):set.insertBefore(e,set.lastElementChild);return e};
const style=document.head.appendChild(document.createElement('style'));
const GROUPS={'Left stick':'#sL','Right stick':'#sR','Left buttons':'#colL','Right buttons':'#colR','Middle buttons':'#mid','Top buttons':'#top','Chat and mic':'#net'};
const slider=(label,min,max,step,get,put)=>{const i=add('input',{type:'range',min,max,step},add('label',{className:'set',textContent:label}));i.oninput=()=>{put(+i.value);css();save()};i.sync=()=>i.value=get();return i};
function css(){const u=cfg.ui||{};let t='';for(const n in GROUPS){const q=(u.g||{})[n];if(q)t+=`${GROUPS[n]}{translate:${q.x||0}vw ${q.y||0}vh;scale:${q.s||1}}`}
  if(u.color)t+=`#hud button,#hud .knob{background:${u.color}!important;color:#fff!important}`;style.textContent=t}
add('h2',{textContent:'Third person camera'});
const all=[['Distance',3,14,.5,'cd',7],['Side offset',-3,3,.1,'cx',0],['Height offset',-1,4,.1,'cy',0]].map(([n,a,b,s,k,d])=>slider(n,a,b,s,()=>cfg[k]??d,v=>cfg[k]=v));
add('h2',{textContent:'Buttons'});
const pick=add('select',{});for(const n in GROUPS)add('option',{textContent:n,value:n},pick);
const G=()=>{const u=cfg.ui=cfg.ui||{},g=u.g=u.g||{};return g[pick.value]=g[pick.value]||{}};
const own=[['Size',.6,1.6,.05,'s',1],['Move sideways',-40,40,1,'x',0],['Move up / down',-50,50,1,'y',0]].map(([n,a,b,s,k,d])=>slider(n,a,b,s,()=>((cfg.ui||{}).g||{})[pick.value]?.[k]??d,v=>G()[k]=v));
const color=add('input',{type:'color',value:'#2b4a63'},add('label',{className:'set',textContent:'Button color'}));
color.oninput=()=>{(cfg.ui=cfg.ui||{}).color=color.value;css();save()};
const sync=()=>{[...all,...own].forEach(i=>i.sync());color.value=cfg.ui?.color||'#2b4a63';css()};
pick.onchange=sync;
add('button',{textContent:'Reset camera and buttons',onclick:()=>{for(const k of['ui','cx','cy','cd'])delete cfg[k];save();sync()}});
document.querySelector('[data-go="pSet"]').addEventListener('click',sync);
sync();
})();
