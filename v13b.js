'use strict';
/* hand signs + collisions */
(()=>{
let key='',since=0,last='';
const step=playerStep;playerStep=function(dt){step(dt);const a=player,[L,R]=a.hands;
  for(const h of a.hands)h.sign=null;
  const dir=h=>h.sy>.5?'up':h.sx*h.side>.5?'out':h.sx*h.side<-.5?'in':'-';
  const k=dir(L)+' '+dir(R);if(k!==key){key=k;since=time}
  if(time-since<.3||a.hands.some(h=>h.grip||h.want)){last='';return}
  const move=(h,x,y)=>{h.p=[h.p[0]+Math.cos(a.head)*x,h.p[1]+y,h.p[2]-Math.sin(a.head)*x]};
  const O=[.1,.1,.2],F=[1.35,1.35,.9];let name='';
  if(k==='out out')name='T pose';
  else if(k==='in in'){name='Clap';const s=Math.abs(Math.sin(time*9))*.25;move(L,-L.side*s,0);move(R,-R.side*s,0)}
  else if(k==='up up'){name='Cheer';for(const h of a.hands)move(h,0,Math.sin(time*10)*.15)}
  else if(k==='up -'||k==='- up'){name='Wave';move(k==='up -'?L:R,Math.sin(time*9)*.35,0)}
  else if(k==='out in'||k==='in out'){name='Point';const p=k==='out in'?L:R;p.sign=[.1,1.35,1];(p===L?R:L).sign=F}
  else if(k==='up out'||k==='out up'){name='Peace';for(const h of a.hands)h.sign=[.05,.05,1.2]}
  else if(k==='up in'||k==='in up'){name='Talking';for(const h of a.hands){h.sign=O;move(h,0,Math.sin(time*6+h.side*2)*.2)}}
  if(name&&name!==last)say(name,1);last=name};
/* solid bodies: items bounce off each other and players, players push apart */
const items=ITEM.step;ITEM.step=function(dt){items(dt);const l=peekItems(),now=performance.now(),free=o=>o.by===null&&!(now-o.net<400);
  for(let i=0;i<l.length;i++){const o=l[i];
    for(let j=i+1;j<l.length;j++){const q=l[j],d=sub(q.p,o.p),n=Math.hypot(...d);if(n>=.6||n<.001)continue;
      const u=d.map(v=>v/n),push=(.6-n)/2,hit=Math.max(0,u.reduce((s,v,c)=>s+(o.v[c]-q.v[c])*v,0))*.8;
      for(let c=0;c<3;c++){if(free(o)){o.p[c]-=u[c]*push;o.v[c]-=u[c]*hit}if(free(q)){q.p[c]+=u[c]*push;q.v[c]+=u[c]*hit}}}
    if(!free(o)||o.cool>0)continue;
    for(const a of active()){const x=o.p[0]-a.x,z=o.p[2]-a.z,n=Math.hypot(x,z);if(n<.8&&n>.001&&o.p[1]>a.y&&o.p[1]<a.y+2.8){o.p[0]+=x/n*(.8-n);o.p[2]+=z/n*(.8-n);o.v[0]+=x/n*2;o.v[2]+=z/n*2}}}
  for(const a of active()){if(a===player)continue;const x=player.x-a.x,z=player.z-a.z,n=Math.hypot(x,z);
    if(n<1&&n>.001&&Math.abs(player.y-a.y)<2){const s=(1-n)/n;player.x+=x*s;player.z+=z*s;player.vx+=x*s*4;player.vz+=z*s*4}}};
})();
