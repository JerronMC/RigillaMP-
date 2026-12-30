'use strict';
/* controls, locomotion, death screen, spectating, detail, performance */
(()=>{
const el=(t,p,par,css)=>{const e=Object.assign(document.createElement(t),p);if(css)e.style.cssText=css;par.appendChild(e);return e};
for(const[k,v]of Object.entries({tsens:1,push:1,smooth:.3,bsize:1,swap:false,lite:false,hunt:false,kAb:'KeyQ',kAt:'KeyF'}))if(cfg[k]===undefined)cfg[k]=v;
const set=$('pSet');
for(const[k,n,a,b]of[['tsens','Hand sensitivity',.5,2],['push','Push / fling power',.5,2],['smooth','Camera smoothing',0,.8],['bsize','Button size',.7,1.4]]){
  const l=el('label',{textContent:n},set,'display:block');el('input',{type:'range',min:a,max:b,step:.05,value:cfg[k],oninput:e=>{cfg[k]=+e.target.value;size();save()}},l)}
const toggle=(k,n,f)=>{const b=el('button',{onclick:()=>{cfg[k]=!cfg[k];t();f&&f();save()}},set),t=()=>b.textContent=n+': '+(cfg[k]?'On':'Off');t()};
toggle('swap','Swap hands');toggle('lite','Low-end mode',()=>{cfg.gfx=cfg.lite?0:2});toggle('hunt','Player monsters can hunt (next round)');
let bind=null;
for(const[k,n]of[['kAb','Ability key'],['kAt','Attack key']]){const b=el('button',{onclick:()=>{bind=[k,b,n];b.textContent='Press a key'}},set);b.textContent=n+': '+cfg[k]}
addEventListener('keydown',e=>{
  if(bind){cfg[bind[0]]=e.code;bind[1].textContent=bind[2]+': '+e.code;bind=null;save();e.stopImmediatePropagation();return}
  if(state!=='play'||e.repeat||e.target.tagName==='INPUT')return;
  if(e.code===cfg.kAt)attack();
  if(e.code===cfg.kAb&&e.code!=='KeyQ')dispatchEvent(new KeyboardEvent('keydown',{code:'KeyQ'}))},true);
const atk=el('button',{className:'act',textContent:'Attack',onclick:()=>attack()},$('hud'),'position:absolute;top:190px;left:12px');
const size=()=>{const m=$('moves');if(m){m.style.zoom=cfg.bsize}atk.style.zoom=cfg.bsize};size();
let swing=0;const attack=()=>{if(MS.on&&MS.hunt&&player.ch&&swing<=-1.5){swing=.5;MS.attack()}};
/* momentum: fling on release */
let vel=[0,0,0],held=false;
const ps=playerStep;playerStep=function(dt){
  if(cfg.swap){const t={...sticks[0]};Object.assign(sticks[0],{x:sticks[1].x,y:sticks[1].y,id:sticks[1].id});Object.assign(sticks[1],{x:t.x,y:t.y,id:t.id})}
  const raw=sticks.map(s=>[s.x,s.y]);sticks.forEach(s=>{s.x=clamp(s.x*cfg.tsens,-1,1);s.y=clamp(s.y*cfg.tsens,-1,1)});
  const a=player,p=[a.x,a.y,a.z];ps(dt);
  sticks.forEach((s,i)=>[s.x,s.y]=raw[i]);
  if(cfg.swap){const t={...sticks[0]};Object.assign(sticks[0],{x:sticks[1].x,y:sticks[1].y,id:sticks[1].id});Object.assign(sticks[1],{x:t.x,y:t.y,id:t.id})}
  const now=a.hands.some(h=>h.planted||h.grip);
  if(now&&dt>0)vel=[a.x-p[0],a.y-p[1],a.z-p[2]].map((v,i)=>lerp(vel[i],v/dt,.35));
  else if(held){const k=.45*cfg.push;a.vx+=clamp(vel[0]*k,-12,12);a.vz+=clamp(vel[2]*k,-12,12);a.vy=Math.max(a.vy,clamp(vel[1]*k*1.4,0,11));vel=[0,0,0]}
  held=now;
  if(swing>0)for(const h of a.hands)h.p=toWorld(a,h.side*.45,1.8,a.y+1.5)};
/* death screen + follow camera */
const scr=el('div',{},$('hud'),'position:absolute;left:50%;top:30%;transform:translateX(-50%);background:#000c;color:#fff;padding:16px;border-radius:12px;text-align:center;display:none;z-index:5');
const why=el('h2',{},scr);let watch=-1,closed=false;
el('button',{textContent:'Spectate',onclick:()=>{closed=true;watch=0}},scr);
const nx=el('button',{textContent:'Next player',onclick:()=>watch++},$('hud'),'position:absolute;bottom:110px;left:50%;transform:translateX(-50%);display:none');
/* corpses */
let corpses=[],seen=new Set(),last;
const step=ITEM.step;ITEM.step=dt=>{step(dt);swing-=dt;
  if(last!==round){last=round;corpses=[];seen.clear();watch=-1;closed=false}
  atk.style.display=MS.on&&MS.hunt&&player.ch?'':'none';
  const out=MS.on&&MS.dead.includes(MS.me());
  scr.style.display=out&&!closed?'':'none';nx.style.display=out&&closed?'':'none';
  why.textContent='You were caught by '+(MS.killer[MS.me()]||'a monster');
  if(MS.on)for(const id of MS.dead)if(!seen.has(id)){seen.add(id);
    const a=id===MS.me()?player:id[0]==='b'&&!NET.on?bots[+id.slice(1)]:NET.peers().find(p=>p[0]===id)?.[1];
    if(a){const c=mk(a.x,a.z,a.col,a.yaw);resetActor(c,a.x,a.z);Object.assign(c,{y:a.y,ch:a.ch,fall:0,base:a.y});corpses.push(c);
      say((MS.killer[id]||'Monster')+' got '+(a===player?'you':a.name),3)}}
  for(const c of corpses){c.fall=Math.min(1,c.fall+dt);c.lift=-1.3*c.fall;c.hands.forEach(h=>h.p=toWorld(c,h.side*(.8+c.fall),.5,c.base+.2+(1-c.fall)*1.5))}
  if(out&&watch>=0){const l=MS.prey();if(l.length){const t=l[watch%l.length].a;player.x=t.x;player.y=t.y;player.z=t.z;player.vx=player.vy=player.vz=0}}};
/* fingers, brows, nostrils; skipped far away or in low-end mode */
const far=a=>Math.hypot(a.x-player.x,a.z-player.z);
const g=gorilla;gorilla=function(a,sh,fp){
  if(cfg.lite&&far(a)>45)return;
  g(a,sh,fp);
  if(a.dead||a.hide||!a.ch||far(a)>(cfg.lite?8:25))return;
  const B=(p,w,h,d,c)=>draw(ballM,at(p,w,h,d),7,c),dark=[.05,.02,.02],f=[Math.sin(a.yaw),Math.cos(a.yaw)];
  for(const h of a.hands)for(let k=-1.5;k<2;k++)for(let j=1;j<3;j++)
    B([h.p[0]+f[0]*j*.11-f[1]*k*.09,h.p[1]-.08*j,h.p[2]+f[1]*j*.11+f[0]*k*.09],.5,.5,.5,dark);
  if(fp||a.gone[2])return;
  const P=(s,u)=>toWorld(a,s,.68,a.y+a.lift+u-(a.ch===8?.55:0));
  for(const s of[-1,1]){B(P(s*.2,2.32),1.4,.4,.5,dark);B(P(s*.06,1.92),.3,.3,.3,dark)}};
const dl=drawLoose;drawLoose=function(){dl();if(MS.on)for(const c of corpses)gorilla(c,0,false)};
})();
