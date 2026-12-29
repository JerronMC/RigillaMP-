'use strict';
/* wardrobe: 20 designs x 5 colours, feather tufts, maps */
(()=>{
const C={Ruby:[.85,.05,.12],Ocean:[.05,.35,.9],Lime:[.3,.8,.1],Gold:[1.2,.8,.08],Violet:[.5,.15,.8]},W=[1,1,1],K=[.03,.02,.03];
const ring=(n,f)=>Array.from({length:n},(_,i)=>f(i/n*6.283,i)).flat();
const row=(n,f)=>Array.from({length:n},(_,i)=>f(i)).flat();
/* part: [x,y,z,width,height,depth,colour (0 = item colour),body?] */
const D={
'Top hat':[[0,.62,0,.8,.07,.8],[0,.82,0,.48,.4,.48],[0,.69,0,.5,.08,.5,K]],
'Cap':[[0,.6,0,.74,.3,.72],[0,.58,.42,.45,.05,.35],[0,.76,0,.09,.07,.09,W]],
'Beanie':[[0,.6,-.02,.82,.38,.78],[0,.54,0,.86,.12,.82,W],[0,.84,0,.2,.2,.2,W]],
'Crown':[[0,.62,0,.66,.12,.66],...ring(8,a=>[[Math.cos(a)*.3,.76,Math.sin(a)*.3,.09,.24,.09],[Math.cos(a)*.3,.89,Math.sin(a)*.3,.08,.08,.08,W]])],
'Halo':ring(18,a=>[[Math.cos(a)*.32,.95,Math.sin(a)*.32,.13,.07,.13]]),
'Party hat':[...row(7,i=>[[0,.62+i*.07,0,.46-i*.062,.1,.46-i*.062,i%2?W:0]]),[0,1.12,0,.13,.13,.13,W]],
'Wizard hat':[[0,.62,0,.95,.06,.95],...row(8,i=>[[0,.67+i*.09,-i*i*.006,.52-i*.06,.12,.52-i*.06]]),[0,.8,.24,.1,.1,.05,[2,1.6,.2]]],
'Horns':row(5,i=>[-1,1].map(s=>[s*(.3+i*.05),.55+i*.085,0,.17-i*.028,.14,.17-i*.028])),
'Antennae':row(6,i=>[-1,1].map(s=>[s*(.14+i*.03),.66+i*.07,0,i<5?.04:.14,i<5?.09:.14,i<5?.04:.14,i<5?K:0])),
'Flower':[...ring(6,a=>[[.34+Math.cos(a)*.11,.54+Math.sin(a)*.11,.28,.14,.14,.06]]),[.34,.54,.32,.1,.1,.08,[1,.8,.1]]],
'Headphones':[...row(11,i=>[[Math.cos(i*.314)*.66,Math.sin(i*.314)*.62+.04,0,.09,.09,.12,K]]),...[-1,1].flatMap(s=>[[s*.68,0,0,.14,.32,.28],[s*.76,0,0,.05,.2,.17,W]])],
'Round glasses':[...[-1,1].flatMap(s=>ring(14,a=>[[s*.21+Math.cos(a)*.16,.01+Math.sin(a)*.16,.56,.045,.045,.035]])),[0,.04,.57,.1,.035,.035]],
'Visor':[[0,.03,.55,.82,.2,.09],[0,.06,.6,.55,.04,.02,W]],
'Mustache':row(5,i=>[-1,1].map(s=>[s*(.04+i*.06),-.27+i*i*.006,.55,.11,.11-i*.014,.09])),
'Bow tie':[[0,2.3,.66,.11,.13,.1,W,1],...[-1,1].flatMap(s=>[[s*.14,2.3,.65,.2,.2,.08,0,1],[s*.25,2.3,.64,.09,.26,.07,0,1]])],
'Scarf':[...ring(16,a=>[[Math.cos(a)*.52,2.55,Math.sin(a)*.5,.26,.17,.26,0,1]]),...row(5,i=>[[.22,2.4-i*.14,.66,.2,.17,.08,i%2?W:0,1]])],
'Medal':[...[-1,1].flatMap(s=>row(5,i=>[[s*(.3-i*.065),2.55-i*.11,.66,.06,.13,.04,0,1]])),[0,2,.69,.27,.27,.07,[1.3,.95,.1],1],[0,2,.73,.12,.12,.04,W,1]],
'Backpack':[[0,2.05,-.75,.7,.8,.4,0,1],[0,1.9,-.98,.48,.35,.12,W,1],[0,2.47,-.75,.3,.1,.14,K,1]],
'Cape':row(9,i=>[[0,2.55-i*.17,-.66-i*.035,.7+i*.07,.22,.08,0,1]]),
'Mushroom':[[0,.66,0,1.25,.45,1.2,[.85,.04,.04]],...ring(7,a=>[[Math.cos(a)*.42,.8,Math.sin(a)*.4,.17,.09,.17,W]]),[0,.9,0,.22,.08,.22,W]],
'Backwards cap':[[0,.6,0,.78,.32,.76],[0,.56,-.46,.45,.06,.35]],
'Rainbow visor':row(7,i=>[[(i-3)*.11,.03,.57-Math.abs(i-3)*.025,.14,.2,.07,[[1,.1,.2],[1,.5,0],[1,.9,0],[.1,.9,.3],[0,.7,1],[.2,.3,1],[.7,.2,1]][i]]]),
'Wings':row(6,i=>[-1,1].map(s=>[s*(.45+i*.17),2.3+i*.09-i*i*.012,-.68,.24,.7-i*.08,.07,i%2?W:0,1]))};
const ALL={};for(const d in D)for(const c in C)ALL[c+' '+d.toLowerCase()]=D[d].map(p=>[...p.slice(0,6),p[6]||C[c],p[7]]);
const base=wear;wear=(a,H,M)=>{base(a,H,M);const B=(m,x,y,z,w,h,d,c)=>draw(ballM,mul(m,at([x,y,z],w/.3,h/.3,d/.3)),7,c);
  const col=a.it?IT:a.col,lt=col.map(v=>v*.7+.2);
  for(let i=-2;i<=2;i++)B(H,i*.07,.64-Math.abs(i)*.03,-.08-(i&1)*.05,.07,.26-Math.abs(i)*.04,.09,i&1?lt:col);
  for(let j=0;j<0;j++)for(let i=-2;i<=2;i++)B(M,i*.17+(j&1)*.08,2.2-j*.17,.62-Math.abs(i)*.04,.14,.21,.05,(i+j)&1?lt:col);
  for(const n of(a.look&&a.look.acc)||[])for(const p of ALL[n]||[])B(p[7]?M:H,...p.slice(0,7))};
const pg=panel('pWard','Wardrobe: 115 items'),list=el('div',{className:'items'});
const pickC=el('div',{className:'row'},pg);pg.appendChild(list);
const show=c=>{list.textContent='';for(const d in D){const n=c+' '+d.toLowerCase(),b=btn(d,list,()=>{const a=cfg.acc||[];cfg.acc=a.includes(n)?a.filter(x=>x!==n):[...a,n];player.look=player.look||{t:{}};player.look.acc=cfg.acc;b.classList.toggle('on2');save()});b.classList.toggle('on2',(cfg.acc||[]).includes(n))}};
for(const c in C)btn(c,pickC,()=>show(c));show('Ruby');btn('Back',pg,()=>page('pMain'));
const main=$('pMain'),r=el('div',{className:'row'});main.insertBefore(r,main.querySelector('.row'));
btn('Wardrobe',r,()=>{show('Ruby');page('pWard')});
const MAPS=['Playground','Pillar forest','Sky steps'],cur=+localStorage.getItem('rigilla:map')||0;
btn('Map: '+MAPS[cur],r,()=>{save();if(window.ACC)localStorage.setItem('rigilla:session',ACC);localStorage.setItem('rigilla:map',(cur+1)%3);location.reload()});
})();
