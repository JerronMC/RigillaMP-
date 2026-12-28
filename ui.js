'use strict';
/* camera and button layout settings */
(()=>{
const set=$('pSet'),add=(tag,props,par)=>{const e=Object.assign(document.createElement(tag),props);par?par.appendChild(e):set.insertBefore(e,set.lastElementChild);return e};
const slider=(label,min,max,step,get,put)=>{const i=add('input',{type:'range',min,max,step},add('label',{className:'set',textContent:label}));i.oninput=()=>{put(+i.value);save()};i.sync=()=>i.value=get();return i};
add('h2',{textContent:'Third person camera'});
const all=[['Distance',3,14,.5,'cd',7],['Side offset',-3,3,.1,'cx',0],['Height offset',-1,4,.1,'cy',0]].map(([n,a,b,s,k,d])=>slider(n,a,b,s,()=>cfg[k]??d,v=>cfg[k]=v));
add('button',{textContent:'Reset camera',onclick:()=>{for(const k of['cx','cy','cd'])delete cfg[k];save();all.forEach(i=>i.sync())}});
document.querySelector('[data-go="pSet"]').addEventListener('click',()=>all.forEach(i=>i.sync()));
all.forEach(i=>i.sync());
})();
