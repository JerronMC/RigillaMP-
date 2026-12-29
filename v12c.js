'use strict';
/* jump charge + weightier movement */
(()=>{
let t0=0,ground=0,squash=0,vs=0,was=0;
const step=playerStep;
playerStep=function(dt){const a=player,fall=a.vy;step(dt);
  const held=a.hands.some(h=>h.grip),floor=floorAt(a.x,a.z,a.y),air=a.y>floor+.15&&!held;
  if(!air)ground=time;
  else{if(a.vy<0)a.vy-=7*dt;
    const f=(a.hands[0].sy+a.hands[1].sy)/2,s=(a.hands[0].sx+a.hands[1].sx)/2,y=a.head;
    a.vx+=(Math.sin(y)*f-Math.cos(y)*s)*7*dt;a.vz+=(Math.cos(y)*f+Math.sin(y)*s)*7*dt}
  if(was&&!air&&fall<-5){vs=fall*.16;if(navigator.vibrate)navigator.vibrate(Math.min(60,-fall*3))}
  was=air;vs+=(-squash*140-vs*14)*dt;squash+=vs*dt;
  a.lift=squash-(t0?power()*.3:0);
  const b=$('bJump');b.style.setProperty('--c',(t0?power()*100:0)+'%')};
const power=()=>Math.min(1,(performance.now()-t0)/1100);
const start=()=>{if(state==='play'&&!t0)t0=performance.now()};
const release=()=>{if(!t0)return;const p=power(),a=player;t0=0;
  if(!a.hands.some(h=>h.grip&&h.grip.block)&&time-ground>.15)return;
  for(const i of[0,1])setGrab(i,false);
  const fwd=2.5+13*p*p;a.vy=8+10*p;a.vx+=Math.sin(a.head)*fwd;a.vz+=Math.cos(a.head)*fwd;ground=-1;vs=2*p;
  if(p===1)say('Super jump!',1)};
const on=(type,fn)=>addEventListener(type,fn,true);
const mine=e=>e.target.closest&&e.target.closest('#bJump');
on('pointerdown',e=>{if(mine(e)){e.preventDefault();e.stopImmediatePropagation();e.target.setPointerCapture(e.pointerId);start()}});
on('pointerup',e=>{if(mine(e))release()});on('pointercancel',e=>{if(mine(e))t0=0});
on('keydown',e=>{if(e.code==='Space'&&state==='play'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)start()}});
on('keyup',e=>{if(e.code==='Space')release()});on('blur',()=>t0=0);
})();
