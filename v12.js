'use strict';
/* name tags + stay signed in */
(()=>{const box=document.body.appendChild(document.createElement('div')),tags=new Map();
const tick=()=>{requestAnimationFrame(tick);const menu=state==='menu',show=(state==='play'||menu)&&window.VP,seen=new Set();
  if(show)for(const a of menu?[player]:active()){if((!menu&&a===player)||a.mon!==undefined)continue;const M=window.VP,y=a.y+3.6,q=i=>M[i]*a.x+M[4+i]*y+M[8+i]*a.z+M[12+i],w=q(3);if(w<=0||w>40)continue;
    let t=tags.get(a);if(!t){t=box.appendChild(document.createElement('div'));t.className='tag';t.append(document.createElement('b'),document.createElement('small'));tags.set(a,t)}
    seen.add(t);t.firstChild.innerHTML=(a===player?window.ACC:a.name)||'Player';t.lastChild.textContent=a.it?'Tagger':'Gorilla';
    t.style.left=(q(0)/w+1)*50+'%';t.style.top=(1-q(1)/w)*50+'%'}
  for(const t of tags.values())t.hidden=!seen.has(t)};tick();
const n=localStorage.getItem('rigilla:session');
if(n){window.ACC=n;try{Object.assign(cfg,JSON.parse(localStorage.getItem('rigilla:'+n)||'{}'))}catch(e){}labels()}
addEventListener('pagehide',()=>{if(window.ACC){save();localStorage.setItem('rigilla:session',ACC)}});
})();
/* menu helpers (online.js keeps its own private) */
window.btn=(text,par,fn)=>{const b=par.appendChild(document.createElement('button'));b.textContent=text;b.onclick=fn;return b};
window.panel=(id,title)=>{const p=$('pMain').parentNode.appendChild(document.createElement('div'));p.className='panel hide';p.id=id;p.appendChild(document.createElement('h2')).textContent=title;return p};
window.el=(tag,props,par)=>{const e=Object.assign(document.createElement(tag),props);if(par)par.appendChild(e);return e};
