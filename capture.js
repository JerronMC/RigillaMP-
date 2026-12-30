'use strict';
/* grab, stretch and tear (solo: bots and AI monsters) */
(()=>{
/* character menu: exit buttons always on top */
const menu=$('pChar'),first=menu.querySelector('.items');
for(const b of[...menu.querySelectorAll(':scope>button')])menu.insertBefore(b,first);
const el=(t,p,css)=>{const e=Object.assign(document.createElement(t),p);e.style.cssText=css;$('hud').appendChild(e);return e};
window.stump=(p,r)=>{G=null;draw(ballM,at(p,r*7,r*7,r*7),7,cfg.blood?[.55,.01,.01]:[.3,.3,.3]);if(cfg.blood)draw(ballM,at(p,r*2.5,r*9,r*2.5),7,[1.3,1.2,.95])};window.veins=()=>{};
let G0=null,drops=[],fx=[],pools=[],wrecks=[],last,pick=null;
const NAMES=['Left arm','Right arm','Head','Body'];
const RED=[.55,.01,.01],FLESH=[.75,.12,.14],BONE=[1.3,1.2,.95],VEIN=[.18,.05,.4];
const spot=(t,k)=>k<2?toWorld(t,(k?1:-1)*.85,.1,t.y+1.5):[t.x,t.y+(k===2?2.3:1.2),t.z];
const joint=(t,k)=>k<2?toWorld(t,(k?1:-1)*.55,0,t.y+1.55):[t.x,t.y+1.75,t.z];
const targets=()=>(NET.on?[]:[...bots,...(MS.on?MS.mons:[])]).filter(t=>!t.dead&&!t.gone[0+3]);
const near=()=>{let best=null,d=4;for(const t of targets()){const x=t.x-player.x,z=t.z-player.z,q=Math.hypot(x,z);if(q<d&&(x*Math.sin(player.head)+z*Math.cos(player.head))>q*.4){d=q;best=t}}return best};
const dots=NAMES.map((n,k)=>el('button',{title:n,onclick:()=>{const t=near();if(t&&!G0)grab(t,k,1)}},'position:fixed;width:30px;height:30px;margin:-15px;padding:0;border-radius:50%;border:3px solid #fff;background:#f003;display:none'));
const info=el('div',{},'position:absolute;bottom:80px;left:50%;transform:translateX(-50%);color:#fff;text-shadow:0 1px 3px #000;white-space:nowrap;pointer-events:none');
const free=el('button',{className:'act',textContent:'Let go',onclick:()=>release()},'position:absolute;top:190px;left:90px;display:none');
function grab(t,k,i){if(t.gone[k])return;G0={t,k,i,s:0,torn:false,x:player.x+(t.x-player.x)*3.4/Math.max(.1,Math.hypot(t.x-player.x,t.z-player.z)),z:player.z+(t.z-player.z)*3.4/Math.max(.1,Math.hypot(t.x-player.x,t.z-player.z))};if(k<3)t.gone[k]=1}
function release(){if(!G0)return;const g=G0;G0=null;
  if(g.torn&&g.k<3)drops.push({p:[...player.hands[g.i].p],k:g.k,col:g.t.col});else if(g.k<3)g.t.gone[g.k]=0}
function spray(p,n,f=3){if(!cfg.blood)return;for(let j=0;j<n&&fx.length<(cfg.lite?50:160);j++)fx.push({p:[...p],v:[(Math.random()-.5)*f,Math.random()*f,(Math.random()-.5)*f],life:2})}
const pool=(p,s)=>{if(!cfg.blood)return;const y=floorAt(p[0],p[2],p[1]),q=pools.find(q=>Math.hypot(q.x-p[0],q.z-p[2])<1&&q.y===y);if(q)q.s=Math.min(14,q.s+s);else{pools.push({x:p[0],y,z:p[2],s:2});if(pools.length>24)pools.shift()}};
let flying=null,halves=[];
function die(t,k){spray([t.x,t.y+1.4,t.z],140,10);pool([t.x,t.y,t.z],8);
  if(k===3){for(const s of[-1,1])halves.push({s,x:t.x,y:t.y,z:t.z,yaw:t.yaw,col:t.col,v:s*2.5,age:0});while(halves.length>8)halves.shift()}
  else{const body=mk(t.x,t.z,t.col,t.yaw);resetActor(body,t.x,t.z);Object.assign(body,{y:t.y,ch:t.ch,lift:-1.1,age:0,k:g.k});body.gone=[...t.gone];wrecks.push(body);if(wrecks.length>4)wrecks.shift()}
  t.gone=[];say((t.name||'Monster')+' was torn apart',2.5);
  if(MS.on&&MS.mons.includes(t)){t.dead=true;t.stun=1e9}else{const i=bots.indexOf(t);if(i>=0&&MS.on){MS.dead.push('b'+i);t.dead=true}else{t.x=(Math.random()-.5)*60;t.z=(Math.random()-.5)*60}}}
function tear(){const g=G0;g.torn=true;spray(player.hands[g.i].p,40,6);die(g.t,g.k)}
const toss=el('button',{className:'act',textContent:'Throw kill',onclick:()=>{if(!G0||G0.torn||G0.k!==3)return;const t=G0.t,h=player.hands[G0.i].p,c=Math.cos(player.pitch);G0=null;
  flying={t,p:[h[0],h[1]+.3,h[2]],v:[Math.sin(player.head)*c*20,Math.sin(player.pitch)*20+7,Math.cos(player.head)*c*20],time:0}}},'position:absolute;top:120px;left:90px;display:none');
/* holding hand pulls, other stick (or WASD) walks */
const ps=playerStep;playerStep=function(dt){
  if(!G0){sticks.forEach((s,i)=>{const t=s.id!==null&&near();if(t&&!G0)grab(t,i?0:1,i)})}
  if(!G0)return ps(dt);
  const g=G0,k=sticks[g.i],o=sticks[1-g.i],pull=k.id!==null?Math.min(1,Math.hypot(k.x,k.y)):0,a=player;
  const mx=o.id!==null?o.x:(keys.KeyD?1:0)-(keys.KeyA?1:0),mz=o.id!==null?-o.y:(keys.KeyW?1:0)-(keys.KeyS?1:0),f=[Math.sin(a.head),Math.cos(a.head)];
  const raw=sticks.map(s=>[s.x,s.y,s.id]);sticks.forEach(s=>{s.x=s.y=0;s.id=null});ps(dt);sticks.forEach((s,i)=>[s.x,s.y,s.id]=raw[i]);
  a.vx=(f[0]*mz-f[1]*mx)*4;a.vz=(f[1]*mz+f[0]*mx)*4;
  a.hands[g.i].p=toWorld(a,(g.i?1:-1)*.4,1.5-pull*.6,a.y+1.6);
  if(!g.torn){const d=Math.hypot(a.x-g.t.x,a.z-g.t.z),T=pull*.8+Math.max(0,d-2)*.4;
    if((g.k<3?T:pull*.8)>.35){g.s+=dt*(g.k<3?T:pull*.8)*.45;spray(joint(g.t,g.k),Math.random()<g.s?3:0,2+g.s*4);if(g.s>=1)tear()}
    else if(g.k===3&&d>2.5){g.x+=(a.x-g.x)*dt;g.z+=(a.z-g.z)*dt}
    else if(d>7)release()}};
const line=(a,b,n,w,c,sag=0,wob=0)=>{for(let j=0;j<=n;j++){const q=j/n;draw(ballM,at([lerp(a[0],b[0],q)+Math.sin(j*2.1)*wob,lerp(a[1],b[1],q)-Math.sin(q*3.14)*sag,lerp(a[2],b[2],q)+Math.cos(j*1.7)*wob],w,w,w),7,c)}};
const B=(p,w,h,d,c)=>draw(ballM,at(p,w,h,d),7,c);
function head(p,col){B(p,3.6,3.3,3.4,col);for(const s of[-.18,.18]){const e=toWorld({x:p[0],z:p[2],yaw:player.head+Math.PI},s,.48,p[1]+.05);B(e,.7,.8,.5,[1,1,1]);B([e[0],e[1],e[2]],.3,.3,.7,[0,0,0])}}
function spine(p){for(let j=0;j<8;j++){const q=[p[0]+Math.sin(time*3+j*.6)*j*.015,p[1]-.3-j*.13,p[2]];B(q,1,.55,1,cfg.blood?BONE:[.6,.6,.6]);if(cfg.blood&&j%2)B(q,1.3,.25,.4,FLESH)}}
function part(k,p,col){if(k===2){head(p,col);spine(p);return}line(p,[p[0],p[1]-.9,p[2]],7,1.5,col);if(cfg.blood){B(p,1.8,1.4,1.8,FLESH);line([p[0],p[1]+.3,p[2]],p,3,.6,BONE)}}
const step=ITEM.step;ITEM.step=dt=>{step(dt);
  if(last!==round){last=round;G0=null;flying=null;halves=[];fx=[];pools=[];wrecks=[];drops=[]}
  if(G0&&!G0.torn){const t=G0.t;t.x=G0.x;t.z=G0.z;t.vx=t.vz=0;if('stun' in t)t.stun=.5;if(player.dead||t.dead)release()}
  if(flying){const f=flying,t=f.t;f.time+=dt;f.v[1]-=20*dt;for(let c=0;c<3;c++)f.p[c]+=f.v[c]*dt;t.x=f.p[0];t.y=f.p[1];t.z=f.p[2];if('stun' in t)t.stun=.5;t.yaw+=dt*14;spray(f.p,1,1);
    const hitWall=blocks.some(([x,z,hx,hy,hz])=>Math.abs(t.x-x)<hx+.4&&Math.abs(t.z-z)<hz+.4&&t.y<hy*2);
    if(f.time>.15&&(t.y<=0||hitWall||f.time>4)){t.y=Math.max(0,t.y);flying=null;die(t,f.time%2<1?3:2);t.y=0}}
  for(const h of halves){h.age+=dt;h.x+=Math.cos(h.yaw)*h.v*dt;h.z-=Math.sin(h.yaw)*h.v*dt;h.v*=Math.exp(-3*dt);if(h.age<5)pool([h.x,h.y,h.z],dt)}
  for(const q of fx){q.life-=dt;q.v[1]-=14*dt;for(let c=0;c<3;c++)q.p[c]+=q.v[c]*dt;if(q.p[1]<=floorAt(q.p[0],q.p[2],q.p[1])+.03){q.life=0;pool(q.p,.25)}}
  fx=fx.filter(q=>q.life>0);
  for(const w of wrecks){w.age+=dt;if(w.age<6){const s=joint(w,w.k);s[1]-=1;if(Math.random()<.4)spray(s,2,2);pool(s,dt)}}
  if(G0?.torn){const p=player.hands[G0.i].p;if(Math.random()<.5)spray([p[0],p[1]-.5,p[2]],1,.5)}
  const t=G0?null:near(),V=window.VP,c=$('c')||document.querySelector('canvas'),r=c.getBoundingClientRect();
  dots.forEach((d,k)=>{let show=false;if(t&&V&&!t.gone[k]){const p=spot(t,k),q=j=>V[j]*p[0]+V[4+j]*p[1]+V[8+j]*p[2]+V[12+j],w=q(3);if(w>.1){show=true;d.style.left=r.left+(q(0)/w+1)*r.width/2+'px';d.style.top=r.top+(1-q(1)/w)*r.height/2+'px'}}d.style.display=show?'':'none'});
  free.style.display=G0?'':'none';toss.style.display=G0&&!G0.torn&&G0.k===3?'':'none';
  info.textContent=G0?(G0.torn?'Holding '+NAMES[G0.k].toLowerCase():NAMES[G0.k]+' · pull '+Math.round(G0.s*100)+'%'):''};
function half(x,y,z,yaw,col,s,tilt){const R=(u,f,h)=>[x+Math.cos(yaw)*u*s+Math.sin(yaw)*f,y+h,z-Math.sin(yaw)*u*s+Math.cos(yaw)*f];
  for(let j=0;j<5;j++){const h=.35+j*.38*(1-tilt*.75);B(R(.28,0,h),2.6,2.4,3,col);if(cfg.blood){B(R(.03,0,h),.9,2,2.4,j%2?FLESH:RED);B(R(0,-.1,h),.7,.9,.7,BONE)}}
  if(cfg.blood)for(let j=0;j<8;j++)B(R(-.05-Math.sin(j)*.1,.2+Math.sin(j*2)*.12,Math.max(.1,.8-j*.11)),.8,.8,.8,[.8,.25,.3])}
const dl=drawLoose;drawLoose=function(){dl();
  for(const q of pools)B([q.x,q.y+.02,q.z],q.s,.12,q.s,[.3,0,0]);
  for(const q of fx)B(q.p,.22,.35,.22,RED);
  for(const w of wrecks){gorilla(w,0,false);const s=joint(w,w.k);s[1]-=1.1;if(cfg.blood){B(s,2.2,1.6,2.2,FLESH);line(s,[s[0],s[1]+.3,s[2]],3,.5,BONE)}}
  for(const h of halves)half(h.x,h.y,h.z,h.yaw,h.col,h.s,Math.min(1,h.age*2));
  for(const d of drops){d.p[1]=Math.max(floorAt(d.p[0],d.p[2],d.p[1])+.35,d.p[1]-.15);part(d.k,d.p,d.col)}
  const g=G0;if(!g)return;const h=player.hands[g.i].p,t=g.t;
  if(g.torn){if(g.k===3)half(h[0],h[1]-1.2,h[2],t.yaw,t.col,1,0);else part(g.k,h,t.col);return}
  if(g.k===3){if(cfg.blood&&g.s>.15)for(let j=0;j<6;j++)B([t.x,t.y+.5+j*.28,t.z],g.s*3,1.6,g.s*3+1,j%2?FLESH:RED);return}
  const j=joint(t,g.k),mix=q=>[0,1,2].map(i=>lerp(j[i],h[i],q)),w=1.7-g.s;
  if(g.k===2){head(h,t.col);
    if(g.s<.15){line(j,h,5,2,t.col);return}
    for(let n=-2;n<3;n++){const a=[j[0]+n*.13,j[1],j[2]],b=[h[0]+n*.08,h[1]-.3,h[2]];line(a,b,12,.9-g.s*.5,cfg.blood?(n%2?FLESH:RED):t.col,Math.abs(n)*g.s*.35+g.s*.15)}
    if(cfg.blood){line(j,[h[0],h[1]-.35,h[2]],14,.65,BONE);line(j,h,14,.3,VEIN,0,.14)}return}
  line(j,mix(.5-g.s*.3),6,w,t.col);line(mix(.5+g.s*.3),h,6,w,t.col);B(h,2,1.8,2,t.col);
  line(mix(.5-g.s*.3),mix(.5+g.s*.3),10,w*(1-g.s*.55),cfg.blood?FLESH:t.col,0,g.s*.05);
  if(cfg.blood&&g.s>.3){line(j,h,14,.45,BONE);line(mix(.2),mix(.8),14,.3,VEIN,0,.17)}};
})();
