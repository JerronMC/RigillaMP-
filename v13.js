'use strict';
/* idle stance, RGB colour, multiplayer button */
(()=>{
const step=playerStep;playerStep=function(dt){step(dt);const a=player,floor=floorAt(a.x,a.z,a.y);
  if(a.y>floor+.1||a.hands.some(h=>h.grip||h.want||Math.hypot(h.sx,h.sy)>.08))return;
  const k=Math.min(1,dt*8);for(const h of a.hands)h.p[1]=lerp(h.p[1],floor+.27,k);
  a.lift+=.14+Math.sin(time*2.2)*.035};
const main=$('pMain'),bar=document.createElement('div');bar.className='quick';main.insertBefore(bar,main.querySelector('.tabs'));
btn('Quick match (public)',bar,()=>{page('pNet');quickMatch()});
const l=document.createElement('label');l.textContent='Color ';bar.appendChild(l);
const c=document.createElement('input');c.type='color';l.appendChild(c);c.value=cfg.rgb||'#0a5cd9';
const paint=v=>player.col=[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)/255);
if(cfg.rgb)paint(cfg.rgb);c.oninput=()=>{cfg.rgb=c.value;paint(c.value);save()};
$('shop').addEventListener('click',()=>{delete cfg.rgb;save()});
$('bModel').style.display='none';
})();
