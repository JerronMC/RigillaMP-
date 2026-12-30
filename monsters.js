'use strict';
/* characters, abilities, Monster Survival (host-authoritative) */
(()=>{
/* name, colour, description, ability, cooldown, AI speed, detect, range */
const C=[['Rolla',[.17,.66,.04],'Friendly all-rounder','None',0,5,25,1.6],
['Grinner',[.08,.02,.03],'Huge toothy grin','Lunge',5,5.6,28,1.7],
['Graple',[.35,.16,.4],'Long grabbing claws','Yank monster',8,5,26,3],
['Weeping Angel',[.55,.57,.6],'Moves when unseen','Petrify',14,9,45,1.6],
['Shadow',[.01,.01,.02],'Hides in the dark','Stealth',14,5,18,1.6],
['Stalker',[.12,.2,.14],'Creeps, then sprints','Sprint',9,7,40,1.6],
['Screamer',[.6,.1,.08],'Disorienting shriek','Scream',12,4.6,25,1.7],
['Phantom',[.45,.75,.9],'Vanishes and ambushes','Vanish',12,4.6,30,1.6],
['Crawly',[.3,.2,.08],'Low and fast','Skitter',6,6.4,22,1.5],
['Glitch',[.9,.1,.8],'Unstable distortion','Blink',7,5,25,1.6],
['Watcher',[.8,.75,.6],'Waits and observes','Sense',5,6,11,1.6],
['Brute',[.25,.12,.1],'Big and heavy','Slam',10,3.6,25,2.6]];
let K={},H=false,grab=null,on=false,my=null,mons=[],dead=[],T=0,cd=0,fx=0,result='',stun=0,sync=0,diff=cfg.mdiff??1;
const P=(a,s,f,u)=>toWorld(a,s,f,a.y+a.lift+u),B=(p,w,h,d,c)=>draw(ballM,at(p,w,h,d),7,c);
const body=gorilla;
gorilla=function(a,sh,fp){
  if(a.dead||a.hide)return;
  const i=a.ch||0,old=a.col,l=a.lift,mon=a.mon;
  if(i){a.col=C[i][1];a.mon=undefined;if(i===8)a.lift=l-.55}
  if(i===9)a.col=Math.sin(time*23)>.6?[0,1,1]:C[9][1];
  body(a,sh,fp);
  if(i&&!fp&&!a.gone[2]){const W=[1.6,1.6,1.4],K=[0,0,0],R=[1.8,.1,.05],eye=(s,u,z,c)=>B(P(a,s,.66,u),z,z,.5,c),
    teeth=(n,w,u)=>{B(P(a,0,.6,u),w*4,1,.8,K);for(let k=0;k<n;k++)B(P(a,(k/(n-1)-.5)*w,.68,u+(k%2?.07:-.07)),.35,.8,.3,W)},
    spikes=(n,r,u,c,z)=>{for(let k=0;k<n;k++){const q=k/(n-1)*3.14;B(P(a,Math.cos(q)*r,.05,u+Math.sin(q)*r),z,z*1.8,z,c)}};
    if(i===1){eye(-.2,2.15,.6,W);eye(.2,2.15,.6,W);teeth(13,.85,1.72)}
    if(i===2){eye(0,2.12,1.3,[1.5,1.3,0]);teeth(5,.4,1.7);for(const h of a.hands)for(let k=-1;k<2;k++)B([h.p[0]+k*.12,h.p[1]-.18,h.p[2]],.4,1.7,.4,W)}
    if(i===3){eye(-.17,2.08,.7,K);eye(.17,2.08,.7,K);for(const s of[-1,1])for(let k=0;k<5;k++)B(P(a,s*(.55+k*.17),-.35,1.5+k*.22),1.3,3-k*.3,.7,C[3][1])}
    if(i===4){eye(-.16,2.1,.45,R);eye(.16,2.1,.45,R);spikes(7,.55,1.9,C[4][1],1.4)}
    if(i===5){eye(-.1,2.1,.4,W);eye(.1,2.1,.4,W);for(const s of[-1,1])for(let k=0;k<4;k++)B(P(a,s*(.3+k*.09),0,2.35+k*.18),.7,1.3,.7,W)}
    if(i===6){eye(-.2,2.2,.6,W);eye(.2,2.2,.6,W);B(P(a,0,.62,1.72),2,3.4+(a.act>0?2:0),.8,K);teeth(5,.3,1.95)}
    if(i===7){eye(-.17,2.1,.9,[0,1.8,1.8]);eye(.17,2.1,.9,[0,1.8,1.8]);for(let k=0;k<6;k++)B(P(a,Math.sin(time*2+k)*.8,-.3,.5+k*.35),.7,.7,.7,C[7][1])}
    if(i===8){for(let k=0;k<6;k++)eye((k%3-1)*.2,2.15-(k>2)*.18,.38,R);teeth(6,.4,1.65);spikes(5,.7,1.1,C[8][1],.8)}
    if(i===9){const j=Math.sin(time*31)*.2;eye(-.2+j,2.2,.8,[0,2,2]);eye(.25,2-j,.35,[2,0,0]);for(let k=0;k<5;k++)B(P(a,Math.sin(time*7+k*9),0,1+Math.abs(Math.sin(k*5+time*3))*1.6),1.2,.4,1.2,[0,1.6,1.6])}
    if(i===10){eye(0,2.15,1.6,W);eye(0,2.15,.6,K);for(let k=0;k<8;k++){const q=k*.785+time;B(P(a,Math.cos(q)*.8,Math.sin(q)*.8,2.8),.8,.8,.8,[1.6,1.3,.2])}}
    if(i===11){eye(-.15,2.05,.45,[1.8,.8,0]);eye(.15,2.05,.45,[1.8,.8,0]);teeth(5,.5,1.68);for(const s of[-1,1]){B(P(a,s*.85,-.05,1.55),4.5,3.5,4,C[11][1]);for(const h of a.hands)B(h.p,2.4,2,2.4,C[11][1])}}
  }
  a.col=old;a.lift=l;a.mon=mon;
};
const loose0=drawLoose;drawLoose=function(){loose0();if(on)for(const m of mons)body&&gorilla(m,0,false)};
/* UI */
const el=(t,p,par)=>{const e=Object.assign(document.createElement(t),p);par.appendChild(e);return e};
const panel=el('div',{id:'pChar',className:'panel hide'},$('menu'));
panel.style.cssText='max-height:90vh;overflow:auto;touch-action:pan-y';
el('h2',{textContent:'What do you want to become?'},panel);
const grid=el('div',{className:'items'},panel),info=el('p',{},panel);let pick=cfg.ch||0;
const show=i=>{pick=player.ch=i;info.textContent=`${C[i][0]}: ${C[i][2]}. Ability: ${C[i][3]}. Drag sideways here to rotate.`};
C.forEach((c,i)=>el('button',{className:'card',textContent:c[0],onclick:()=>show(i)},grid));
let dx=null;panel.onpointerdown=e=>dx=e.clientX;panel.onpointermove=e=>{if(dx!==null){player.yaw+=(e.clientX-dx)*.012;dx=e.clientX}};panel.onpointerup=panel.onpointercancel=()=>dx=null;
el('button',{className:'big',textContent:'Confirm',onclick:()=>{cfg.ch=pick;save();player.yaw=player.head;page('pMain')}},panel);
el('button',{textContent:'Back',onclick:()=>{player.ch=cfg.ch||0;player.yaw=player.head;page('pMain')}},panel);
player.ch=pick;show(pick);
el('button',{textContent:'Characters',className:'big',onclick:()=>{show(cfg.ch||0);page('pChar')}},$('pMain'));
el('button',{textContent:'Monster Survival',className:'big',onclick:()=>{if(NET.on&&!NET.host())return say('Only the host can start',3);start()}},$('pMain'));
const df=el('button',{onclick:()=>{diff=cfg.mdiff=(diff+1)%3;label();save()}},$('pSet')),label=()=>df.textContent='Monsters: '+['Easy','Normal','Hard'][diff];label();
const hud=el('div',{},$('hud'));hud.style.cssText='position:absolute;top:72px;left:50%;transform:translateX(-50%);white-space:nowrap;text-align:center;color:#fff;text-shadow:0 1px 3px #000;pointer-events:none';
const txt=el('div',{},hud),again=el('button',{textContent:'Restart',onclick:()=>start()},hud);again.style.pointerEvents='auto';
const ab=el('button',{className:'act',onclick:()=>ability()},$('hud'));ab.style.cssText='position:absolute;top:120px;left:12px';
/* game */
const me=()=>NET.on?NET.me():'me';
const prey=()=>[{id:me(),a:player},...(NET.on?NET.peers().map(([id,a])=>({id,a})):bots.map((a,i)=>({id:'b'+i,a})))].filter(p=>!dead.includes(p.id));
function enter(){cfg.mode=2;cfg.role=0;startRound();my=round;on=true;dead=[];K={};grab=null;H=!!cfg.hunt;result='';player.hide=false;fx=stun=cd=0;third=false;player.ch=cfg.ch||0}
function start(){enter();T=-5;const n=3+diff,pool=[1,2,3,4,5,6,7,8,9,10,11].sort(()=>Math.random()-.5);
  mons=pool.slice(0,n).map((c,i)=>mon(c,Math.sin(i*6.28/n)*30,Math.cos(i*6.28/n)*30))}
function mon(c,x,z){const m=mk(x,z,C[c][1],0);resetActor(m,x,z);m.ch=c;m.wait=0;m.wind=0;m.stun=0;m.t=3;return m}
function pose(m,moving){m.hands.forEach((h,i)=>{const s=Math.sin(time*9+i*3.14)*(moving?.45:0),up=m.act>0?1.6:0;h.p=up?P(m,h.side*.45,1.7,1.5):m.climb?P(m,h.side*.7,.8,2+s*2):m.ch===8?P(m,h.side*1.4,.5+s*1.8,.27+Math.max(0,s)-m.lift):P(m,h.side*.75,.6+s,.27+Math.max(0,s)-m.lift)})}
const sees=(p,m)=>{const x=m.x-p.x,z=m.z-p.z,d=Math.hypot(x,z)||1;return(x*Math.sin(p.head)+z*Math.cos(p.head))/d>.55&&!!(!raycast([p.x,p.y+1.9,p.z],[x/d,(m.y-p.y)/d,z/d],d-.5))};
function ai(m,dt,list){
  const c=C[m.ch],k=[.75,1,1.2][diff];m.wait-=dt;m.stun-=dt;m.t-=dt;m.act=m.wind;
  if(m.stun>0){m.wind=0;return pose(m)}
  let goal=null,d=1e9;for(const p of list){if(H&&p.a.ch)continue;const q=Math.hypot(p.a.x-m.x,p.a.z-m.z);if(!p.a.hide&&q<d&&q<c[6]){d=q;goal=p}}
  if(m.wind>0){m.wind-=dt;if(m.wind<=0){m.wait=2;if(goal&&d<c[7]&&Math.abs(goal.a.y-m.y)<2){kill(goal.id,c[0])}}return pose(m)}
  let v=c[5]*k,x=Math.sin(time*.3+m.ch),z=Math.cos(time*.3+m.ch);
  if(goal){x=goal.a.x-m.x;z=goal.a.z-m.z;if(d<c[7]*.85&&m.wait<=0)m.wind=.6}else v*=.45;
  if(m.ch===3&&list.some(p=>sees(p.a,m)))v=0;
  if(m.ch===5)v*=d<9?1.2:.45;
  if(m.ch===10&&!goal)v=0;
  if(m.ch===9)v*=Math.sin(time*5)>0?1.8:.3;
  if(m.ch===7&&goal&&m.t<0){m.t=8;m.x=goal.a.x-Math.sin(goal.a.head)*4;m.z=goal.a.z-Math.cos(goal.a.head)*4;m.wait=1}
  if(m.ch===6&&goal&&d<8&&m.t<0){m.t=10;m.act=1;goal.a===player?stun=2:NET.to(goal.id,{t:'scream'})}
  const base=Math.atan2(x,z);
  for(const o of[0,.7,-.7,1.4,-1.4,2.4,-2.4]){const h=base+o,nx=m.x+Math.sin(h)*.9,nz=m.z+Math.cos(h)*.9;
    if(floorAt(nx,nz,99)-m.y<=4){m.yaw=m.head=h;m.x+=Math.sin(h)*v*dt;m.z+=Math.cos(h)*v*dt;break}}
  const top=floorAt(m.x,m.z,99);m.climb=top-m.y>.3;m.y=m.climb?Math.min(top,m.y+dt*4):lerp(m.y,top,Math.min(1,dt*10));pose(m,v>0)}
function ability(){const i=player.ch||0;if(!i||cd>0||dead.includes(me()))return;cd=C[i][4];
  const f=[Math.sin(player.head),Math.cos(player.head)],go=s=>{player.vx=f[0]*s;player.vz=f[1]*s};
  if(i===1)go(22);if(i===8){go(17);player.vy=4}
  if(i===5){fx=3}
  if(i===4||i===7){player.hide=true;fx=i===4?6:4}
  if(i===9){player.x+=f[0]*7;player.z+=f[1]*7;player.y=Math.max(player.y,floorAt(player.x,player.z,99))}
  const act={t:'abil',i};if(NET.on&&!NET.host())NET.host_send(act);else apply(player,i);
  if(i===10){const n=mons.map(m=>Math.hypot(m.x-player.x,m.z-player.z));say(n.length?'Nearest monster: '+Math.min(...n).toFixed(0)+'m':'All clear',3)}}
/* effects on monsters, run by the host */
function apply(p,i){for(const m of mons){const d=Math.hypot(m.x-p.x,m.z-p.z);
  if((i===3&&d<20)||(i===6&&d<12)||(i===11&&d<6))m.stun=i===3?3:2.5;
  if(i===2&&d<14){m.x+=(m.x-p.x)/d*9;m.z+=(m.z-p.z)/d*9;m.stun=1}}}
NET.game=(id,m,fromHost)=>{
  if(m.t==='abil'&&NET.host()){const o=NET.peers().find(p=>p[0]===id);if(o&&on&&!dead.includes(id)&&C[m.i]){const now=performance.now();if(!(o[1].abil>now)){o[1].abil=now+C[m.i][4]*1000;apply(o[1],m.i)}}}
  if(m.t==='atk'&&NET.host()){const o=NET.peers().find(p=>p[0]===id);if(o)strike(id,o[1])}
  if(!fromHost)return;
  if(m.t==='drag')grab={by:m.by,t:3};
  if(m.t==='scream')stun=2;
  if(m.t==='ms'){if(!on||round!==my||m.T<T-2)enter();T=m.T;result=m.r;dead=m.d;K=m.k||{};H=!!m.h;
    mons=m.m.map((q,j)=>{const o=mons[j]&&mons[j].ch===q[0]?mons[j]:mon(q[0],q[1],q[3]);[,o.x,o.y,o.z,o.yaw,o.act]=q;pose(o,true);return o})}};
addEventListener('keydown',e=>{if(e.code==='KeyQ'&&state==='play'&&e.target.tagName!=='INPUT')ability()});
function kill(id,by){if(!dead.includes(id)){dead.push(id);K[id]=by}}
function hostTick(dt){if(NET.on&&!NET.host())return;
  if(!result){T+=dt;if(T>0)for(const m of mons)ai(m,dt,prey());
    const left=prey().filter(p=>!(H&&p.a.ch));if(T>0&&!left.length)result=H?'Monsters win':'Defeat';else if(T>=90)result=H?'Survivors win':'Victory'}
  if(NET.on&&(sync-=dt)<=0){sync=.1;NET.send({t:'ms',T,r:result,d:dead,k:K,h:H,m:mons.map(m=>[m.ch,m.x,m.y,m.z,m.yaw,m.act])})}}
setInterval(()=>{if(on&&NET.on&&NET.host()&&state==='pause')hostTick(.1)},100);
/* player hunters: host checks cooldown, wind-up and range */
function strike(id,a){const now=performance.now();if(!on||!H||!a.ch||result||T<0||dead.includes(id)||a.next>now)return;a.next=now+2000;const r=round;
  setTimeout(()=>{if(r!==round||dead.includes(id))return;
    const v=prey().find(p=>p.id!==id&&!p.a.ch&&Math.abs(p.a.y-a.y)<2&&Math.hypot(p.a.x-a.x,p.a.z-a.z)<(a.ch===11||a.ch===2?3.2:2.2));
    if(!v)return;const by=C[a.ch][0];
    if(a.ch===2&&!(v.a.held2>performance.now())){v.a.held2=performance.now()+3000;
      if(v.a===player)grab={by:id,t:3};else if(NET.on)NET.to(v.id,{t:'drag',by:id});else{v.a.x=a.x+Math.sin(a.head);v.a.z=a.z+Math.cos(a.head)}}
    else kill(v.id,by)},500)}
window.MS={get on(){return on},get hunt(){return H},get dead(){return dead},get mons(){return mons},get killer(){return K},prey,me,start:()=>start(),
  attack(){if(!on)return;if(NET.on&&!NET.host())NET.host_send({t:'atk'});else strike(me(),player)}};
const step=ITEM.step;ITEM.step=dt=>{step(dt);
  if(on&&round!==my){on=false;mons=[];dead=[];player.hide=false;fx=stun=0}
  cd-=dt;if(grab){grab.t-=dt;const o=grab.by===me()?player:(NET.on?NET.peers().find(p=>p[0]===grab.by)?.[1]:null);
    if(o){player.x=o.x+Math.sin(o.head)*1.4;player.z=o.z+Math.cos(o.head)*1.4;player.y=o.y;player.vx=player.vy=player.vz=0}if(grab.t<=0||dead.includes(me()))grab=null}
  if(!NET.on)bots.forEach((b,i)=>b.dead=on&&dead.includes('b'+i));
  if(fx>0){fx-=dt;if(player.ch===5){player.x+=player.vx*dt*.6;player.z+=player.vz*dt*.6}if(fx<=0)player.hide=false}
  if(stun>0){stun-=dt;player.head+=Math.sin(time*25)*dt*2}
  const i=player.ch||0;ab.style.display=i?'':'none';ab.textContent=C[i][3]+(cd>0?' '+Math.ceil(cd):'');
  const out=on&&dead.includes(me());player.dead=false;if(out){player.hide=true;third=true}
  if(NET.on)for(const[id,a]of NET.peers())a.dead=on&&dead.includes(id);
  again.style.display=on&&result&&(!NET.on||NET.host())?'':'none';
  if(!on){txt.textContent='';return}
  hostTick(dt);const alive=prey();
  txt.textContent=result?result+'!':T<0?'Monsters in '+Math.ceil(-T):`${out?'SPECTATING · ':''}${Math.ceil(90-T)}s · Alive ${alive.length} · Monsters ${mons.length}`};
})();
