'use strict';
/* tabbed menu + first-round hint */
(()=>{
const main=$('pMain'),mk=(t,c,p)=>{const e=document.createElement(t);e.className=c;p.appendChild(e);return e};
const rows=[...main.querySelectorAll(':scope>.row')],items=rows.flatMap(r=>[...r.children]);
const nav=mk('div','tabs',main),TABS=['Play','Gorilla','More'],pages=[],heads=[];
const open=i=>{pages.forEach((p,j)=>p.classList.toggle('hide',i!==j));heads.forEach((b,j)=>b.classList.toggle('sel',i===j))};
TABS.forEach((t,i)=>{const b=mk('button','tab',nav);b.textContent=t;b.onclick=()=>open(i);heads.push(b);pages.push(mk('div','grid',main))});
for(const e of items){const t=e.textContent;
  const i=/coins|shop/.test(e.id)||e.id==='bModel'||/Wardrobe|Custom/i.test(t)?1:/^(Mode|Bots|Map|Play|Move)|server|Online|Join/i.test(t)||/bRole|bSpd|bMode|bDiff/.test(e.id)?0:2;
  pages[i].appendChild(e)}
rows.forEach(r=>r.remove());open(0);
let shown=false;const tip=mk('div','tip hide',document.body);tip.textContent='Drag sticks down to run. Hold Jump to leap. Touch things to pick them up.';
setInterval(()=>{if(!shown&&state==='play'){shown=true;tip.classList.remove('hide');setTimeout(()=>tip.remove(),7000)}},300);
})();
