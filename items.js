'use strict';
/* grabbable, throwable objects */
(()=>{
const mesh={};
const cube=()=>mesh.c||(mesh.c=upload(box(.5,.5,.5)));
function cyl(){if(mesh.y)return mesh.y;const m={pos:[],nor:[],w:[],ind:[]},N=20;
  const v=(x,y,z,a,b,c)=>{m.pos.push(x,y,z);m.nor.push(a,b,c);m.w.push(0);return m.w.length-1};
  for(let i=0;i<N;i++){const a=i/N*6.2832,b=(i+1)/N*6.2832,A=[Math.cos(a)*.5,Math.sin(a)*.5],B=[Math.cos(b)*.5,Math.sin(b)*.5];
    const q=[[A,-.5],[B,-.5],[B,.5],[A,.5]].map(([p,y])=>v(p[0],y,p[1],p[0]*2,0,p[1]*2));m.ind.push(q[0],q[2],q[1],q[0],q[3],q[2]);
    for(const y of[-.5,.5]){const c=v(0,y,0,0,y*2,0),d=v(A[0],y,A[1],0,y*2,0),e=v(B[0],y,B[1],0,y*2,0);y>0?m.ind.push(c,e,d):m.ind.push(c,d,e)}}
  return mesh.y=upload(m)}
const KINDS=['soda','soda','soda','block','block','block','block','ball','ball','banana','banana','donut','crate','crate','soda','block','ball','donut','crate','banana','ball','soda','block','block','melon','melon','dice','dice','pizza','pizza'];
const list=KINDS.map((k,i)=>({k,i,p:[Math.sin(i*2.4)*(2.5+i*.45),1,Math.cos(i*2.4)*(2.5+i*.45)],v:[0,0,0],by:null}));
const peek=()=>list;window.peekItems=peek;
const COL=[[.85,.08,.1],[.1,.4,.9],[.2,.7,.2],[.95,.6,.05]];
const half={soda:.3,block:.3,ball:.35,banana:.12,donut:.12,crate:.45,melon:.42,dice:.25,pizza:.08};
const send=(o,v)=>NET.send&&NET.on&&NET.send({t:'o',i:o.i,p:o.p,v});
ITEM={
  grab(i,on){const held=list.find(o=>o.by===i);
    if(!on){if(held){held.by=null;held.v=[player.vx,1,player.vz];send(held,held.v);return true}return false}
    const d=o=>Math.hypot(o.p[0]-player.x-Math.sin(player.head),o.p[2]-player.z-Math.cos(player.head));
    const o=list.filter(o=>o.by===null&&d(o)<4.5&&Math.abs(o.p[1]-player.y)<3).sort((a,b)=>d(a)-d(b))[0];
    if(o){o.by=i;say('Flick the stick up to throw')}return!!o},
  holding:i=>list.some(o=>o.by===i),
  throw(power,dir){const o=list.find(o=>o.by===0||o.by===1);if(!o)return;const s=8+power*28,h=player.hands[o.by];
    o.by=null;o.cool=1.2;h.want=false;o.v=[dir[0]*s+player.vx,dir[1]*s+3,dir[2]*s+player.vz];send(o,o.v)},
  remote(m){const o=list[m.i];if(!o||o.by!==null||![...m.p,...m.v].every(Number.isFinite))return;o.p=m.p.slice(0,3);o.v=m.v.slice(0,3)},
  step(dt){for(const o of list){
    if(o.by!==null){o.p=player.hands[o.by].p.slice();send(o,[0,0,0]);continue}
    o.cool=(o.cool||0)-dt;
    if(o.cool<=0)for(const i of[0,1]){const h=player.hands[i];if(!ITEM.holding(i)&&Math.hypot(h.p[0]-o.p[0],h.p[2]-o.p[2])<1&&Math.abs(h.p[1]-o.p[1])<1.3){o.by=i;h.want=true;if(navigator.vibrate)navigator.vibrate(20);break}}
    if(o.by!==null)continue;
    for(const t of TARGETS)if(Math.hypot(o.p[0]-t[0],o.p[1]-t[1],o.p[2]-t[2])<1.7&&Math.hypot(...o.v)>5){o.v=[-o.v[0]*.3,4,-o.v[2]*.3];o.cool=1.2;say('Target hit! Score '+(++score2),1.5)}
    o.v[1]-=20*dt;o.p=o.p.map((q,j)=>q+o.v[j]*dt);
    for(const j of[0,2])if(Math.abs(o.p[j])>PLATE-1){o.p[j]=Math.sign(o.p[j])*(PLATE-1);o.v[j]*=-.6}
    const g=half[o.k]+floorAt(o.p[0],o.p[2],o.p[1]);if(o.p[1]<g){o.p[1]=g;o.v=[o.v[0]*.9,o.v[1]<-3?-o.v[1]*(o.k==='ball'?.75:.3):0,o.v[2]*.9]}}}};
const TARGETS=[[18,6,22],[-22,7,-20]];let score2=0;
const b=document.createElement('button');b.id='bToss';b.className='act';b.textContent='Hold to throw';$('mid').appendChild(b);
let start=null,ax=0,ay=0;
const aim=()=>{const y=player.head-ax*.008,p=clamp(player.pitch-ay*.008+.15,-1.2,1.3);return[Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)]};
const power=()=>Math.min(1,(performance.now()-start[2])/1200);
b.addEventListener('pointerdown',e=>{e.preventDefault();if(!mine())return say('Touch an object with your hand first',1.5);b.setPointerCapture(e.pointerId);start=[e.clientX,e.clientY,performance.now()];ax=ay=0});
b.addEventListener('pointermove',e=>{if(start){ax=e.clientX-start[0];ay=e.clientY-start[1]}});
const stop=go=>{if(!start)return;if(go)ITEM.throw(power(),aim());start=null;b.style.setProperty('--c','0%')};
b.addEventListener('pointerup',()=>stop(true));b.addEventListener('pointercancel',()=>stop(false));
addEventListener('keydown',e=>{if(e.code==='KeyT'&&!e.repeat&&mine())start=[0,0,performance.now()],ax=ay=0});addEventListener('keyup',e=>{if(e.code==='KeyT')stop(true)});
const mine=()=>list.find(o=>o.by===0||o.by===1);
drawLoose=function(){
  for(const[x,y,z]of TARGETS)[[1.5,[.9,.1,.1]],[1,[1,1,1]],[.5,[.9,.1,.1]]].forEach(([r,c],i)=>draw(ballM,at([x,y,z],r/.15,r/.15,(.2+i*.12)/.15),7,c));
  const m=mine();if(start&&m){const k=power(),d=aim(),s=8+k*28;b.style.setProperty('--c',k*100+'%');
    for(let j=1;j<=14;j++){const t=j*.07;draw(ballM,at([m.p[0]+(d[0]*s+player.vx)*t,m.p[1]+(d[1]*s+3)*t-10*t*t,m.p[2]+(d[2]*s+player.vz)*t],.6,.6,.6),7,[2,2,.6])}}for(const[x,z]of PADS2){draw(ballM,at([x,.1,z],10,.8,10),7,[.95,.2,.45]);draw(ballM,at([x,.22,z],6,.8,6),7,[1,.9,.3])}
for(const o of list){const[x,y,z]=o.p,c=COL[o.i%4],D=(m,dx,dy,dz,w,h,d,col)=>draw(m,at([x+dx,y+dy,z+dz],w,h,d),7,col);
  if(o.k==='soda'){D(cyl(),0,0,0,.34,.6,.34,c);D(cyl(),0,.31,0,.3,.04,.3,[.8,.82,.85]);D(cyl(),0,0,0,.35,.16,.35,[1,1,1])}
  else if(o.k==='block'){D(cube(),0,0,0,.6,.6,.6,c);for(const a of[-.14,.14])D(cyl(),a,.33,0,.18,.08,.18,c)}
  else if(o.k==='crate'){D(cube(),0,0,0,.9,.9,.9,[.6,.38,.15]);for(const a of[-.4,.4])D(cube(),0,a,0,.94,.12,.94,[.4,.24,.08])}
  else if(o.k==='melon'){D(ballM,0,0,0,2.8,2.6,2.8,[.1,.45,.12]);D(ballM,0,0,0,2.85,2.62,.7,[.35,.7,.2])}
  else if(o.k==='dice'){D(cube(),0,0,0,.5,.5,.5,[.95,.95,.95]);for(const q of[-.13,.13]){D(ballM,q,.26,q,.35,.15,.35,[0,0,0]);D(ballM,q,-q,.26,.35,.35,.15,[0,0,0])}}
  else if(o.k==='pizza'){D(cyl(),0,0,0,.8,.1,.8,[.8,.5,.2]);D(cyl(),0,.05,0,.68,.04,.68,[1,.8,.2]);for(let j=0;j<5;j++)D(cyl(),Math.cos(j*1.256)*.2,.08,Math.sin(j*1.256)*.2,.14,.03,.14,[.75,.1,.05])}
  else if(o.k==='ball')D(ballM,0,0,0,2.3,2.3,2.3,c);
  else if(o.k==='banana')for(let j=-3;j<=3;j++)D(ballM,j*.09,j*j*.018,0,.6,.6-Math.abs(j)*.07,.6,[1,.85,.05]);
  else for(let j=0;j<14;j++){const q=j*.449;D(ballM,Math.cos(q)*.22,0,Math.sin(q)*.22,.8,.7,.8,j%2?[1,.45,.65]:[.85,.55,.25])}}};
})();
