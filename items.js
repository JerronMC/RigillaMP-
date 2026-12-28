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
const KINDS=['soda','soda','soda','block','block','block','block','ball','ball','banana','banana','donut','crate','crate','soda','block','ball','donut','crate','banana','ball','soda','block','block'];
const list=KINDS.map((k,i)=>({k,i,p:[Math.sin(i*2.4)*(2.5+i*.45),1,Math.cos(i*2.4)*(2.5+i*.45)],v:[0,0,0],by:null}));
const COL=[[.85,.08,.1],[.1,.4,.9],[.2,.7,.2],[.95,.6,.05]];
const half={soda:.3,block:.3,ball:.35,banana:.12,donut:.12,crate:.45};
const send=(o,v)=>NET.send&&NET.on&&NET.send({t:'o',i:o.i,p:o.p,v});
ITEM={
  grab(i,on){const held=list.find(o=>o.by===i);
    if(!on){if(held){held.by=null;held.v=[player.vx,1,player.vz];send(held,held.v);return true}return false}
    const d=o=>Math.hypot(o.p[0]-player.x-Math.sin(player.head),o.p[2]-player.z-Math.cos(player.head));
    const o=list.filter(o=>o.by===null&&d(o)<4.5&&Math.abs(o.p[1]-player.y)<3).sort((a,b)=>d(a)-d(b))[0];
    if(o){o.by=i;say('Flick the stick up to throw')}return!!o},
  holding:i=>list.some(o=>o.by===i),
  throw(i,power){const o=list.find(o=>o.by===i);if(!o)return;const d=lookDir(),s=10+Math.min(14,power*40);
    o.by=null;o.v=[d[0]*s+player.vx,d[1]*s+5,d[2]*s+player.vz];setGrab(i,false);send(o,o.v)},
  remote(m){const o=list[m.i];if(!o||o.by!==null||![...m.p,...m.v].every(Number.isFinite))return;o.p=m.p.slice(0,3);o.v=m.v.slice(0,3)},
  step(dt){for(const o of list){
    if(o.by!==null){o.p=player.hands[o.by].p.slice();send(o,[0,0,0]);continue}
    o.v[1]-=20*dt;o.p=o.p.map((q,j)=>q+o.v[j]*dt);
    for(const j of[0,2])if(Math.abs(o.p[j])>PLATE-1){o.p[j]=Math.sign(o.p[j])*(PLATE-1);o.v[j]*=-.6}
    const g=half[o.k]+floorAt(o.p[0],o.p[2],o.p[1]);if(o.p[1]<g){o.p[1]=g;o.v=[o.v[0]*.9,o.v[1]<-3?-o.v[1]*(o.k==='ball'?.75:.3):0,o.v[2]*.9]}}}};
const btn=(id,text,fn)=>{const b=document.createElement('button');b.id=id;b.className='act';b.textContent=text;$('mid').appendChild(b);press(id,fn)};
const mine=()=>list.find(o=>o.by!==null&&o.by!==undefined&&o.by<2);
btn('bPick','✊ Pick up',()=>{const o=mine();if(o)setGrab(o.by,false);else{const i=player.hands[1].want?0:1;setGrab(i,true);if(!ITEM.holding(i))say('Walk closer to an object',1)}});
btn('bToss','💨 Throw',()=>{const o=mine();if(o)ITEM.throw(o.by,.2);else say('Pick something up first',1)});
drawLoose=function(){for(const[x,z]of PADS2){draw(ballM,at([x,.1,z],10,.8,10),7,[.95,.2,.45]);draw(ballM,at([x,.22,z],6,.8,6),7,[1,.9,.3])}
for(const o of list){const[x,y,z]=o.p,c=COL[o.i%4],D=(m,dx,dy,dz,w,h,d,col)=>draw(m,at([x+dx,y+dy,z+dz],w,h,d),7,col);
  if(o.k==='soda'){D(cyl(),0,0,0,.34,.6,.34,c);D(cyl(),0,.31,0,.3,.04,.3,[.8,.82,.85]);D(cyl(),0,0,0,.35,.16,.35,[1,1,1])}
  else if(o.k==='block'){D(cube(),0,0,0,.6,.6,.6,c);for(const a of[-.14,.14])D(cyl(),a,.33,0,.18,.08,.18,c)}
  else if(o.k==='crate'){D(cube(),0,0,0,.9,.9,.9,[.6,.38,.15]);for(const a of[-.4,.4])D(cube(),0,a,0,.94,.12,.94,[.4,.24,.08])}
  else if(o.k==='ball')D(ballM,0,0,0,2.3,2.3,2.3,c);
  else if(o.k==='banana')for(let j=-3;j<=3;j++)D(ballM,j*.09,j*j*.018,0,.6,.6-Math.abs(j)*.07,.6,[1,.85,.05]);
  else for(let j=0;j<14;j++){const q=j*.449;D(ballM,Math.cos(q)*.22,0,Math.sin(q)*.22,.8,.7,.8,j%2?[1,.45,.65]:[.85,.55,.25])}}};
})();
