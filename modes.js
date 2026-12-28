'use strict';
/* game modes, moves, emotes */
(()=>{
const el=(t,p,par)=>{const e=Object.assign(document.createElement(t),p);par.appendChild(e);return e};
const hud=el('div',{id:'score',className:'hide'},$('hud')),HOOP=[0,4.4,-16];
const COINS=Array.from({length:25},(_,i)=>[Math.sin(i*2.4)*(6+i*2),1,Math.cos(i*2.4)*(6+i*2)]);
const PATH=[[14,.7,6],[18.4,1.5,6],[25,2.3,6],[30,9.4,-26],[0,2.9,-24],[-14,2.2,-8],[-28,7.4,22],[0,1,0]];
let mode='Sandbox',score=0,time=0,coins=[],cp=0,emote=null,et=0,air=0,dash=0,glide=false;
const balls=[0,1,2].map(i=>({k:'ball',i:3,p:[-2+i*2,1,-7],v:[0,0,0],by:null,hoop:true,home:[-2+i*2,1,-7]}));
peekItems().push(...balls);
const best=()=>cfg.best=cfg.best||{};
function finish(value,lower){const b=best(),old=b[mode];if(old===undefined||(lower?value<old:value>old))b[mode]=value;save();say(`${mode} over: ${value}. Best: ${b[mode]}`,4);mode='Sandbox';cfg.mode=2;hud.classList.add('hide')}
function begin(m){startRound();mode=m;score=0;cp=0;emote=null;time=m==='Parkour'?0:m==='Basketball'?60:45;
  coins=m==='Coin rush'?COINS.slice():[];cfg.mode=m==='Tag'?0:m==='Infection'?1:2;
  if(cfg.mode<2){bots[0].it=true;bots[0].safe=4}
  if(m==='Basketball')for(const b of balls){b.p=b.home.slice();b.v=[0,0,0];b.by=null;b.cool=0}
  hud.classList.toggle('hide',m==='Sandbox')}
const panel=el('div',{id:'pModes',className:'panel hide'},$('menu'));el('h2',{textContent:'Game modes'},panel);
const grid=el('div',{className:'items'},panel);
for(const[m,d]of[['Sandbox','Just play'],['Basketball','60s of hoops'],['Coin rush','45s to grab coins'],['Parkour','Race the checkpoints'],['Tag','Run from the bot'],['Infection','Survive the spread']]){
  const b=el('button',{className:'card',onclick:()=>begin(m)},grid);el('b',{textContent:m},b);el('small',{textContent:d},b)}
el('button',{textContent:'Back',onclick:()=>page('pMain')},panel);
el('button',{textContent:'Game modes',className:'big',onclick:()=>page('pModes')},$('pMain'));
const sky=['Day','Sunset','Night'],sb=el('button',{onclick:()=>{cfg.sky=((cfg.sky||0)+1)%3;label();save()}},$('pSet')),
  lg=el('button',{onclick:()=>{cfg.lowg=!cfg.lowg;label();save()}},$('pSet'));
const label=()=>{sb.textContent='Sky: '+sky[cfg.sky||0];lg.textContent='Low gravity: '+(cfg.lowg?'On':'Off')};label();
$('pSet').append($('pSet').querySelector('[data-go]'));
/* moves */
const moves=el('div',{id:'moves'},$('hud'));
const act=(id,text,down,up)=>{el('button',{id,className:'act',textContent:text},moves);press(id,down,up)};
const ground=()=>player.y<=floorAt(player.x,player.z,player.y)+.15;
function hop(){glide=true;if(ground()){player.vy=10.5;air=1}else if(air){player.vy=10;air=0}}
function rush(){if(dash>0)return;dash=1.2;player.vx=Math.sin(player.head)*20;player.vz=Math.cos(player.head)*20}
function slam(){if(!ground()){player.vy=-30}}
act('bHop','Jump',hop,()=>glide=false);act('bDash','Dash',rush);act('bSlam','Slam',slam);
const tray=el('div',{id:'tray',className:'hide'},$('hud'));
act('bEmote','Emote',()=>tray.classList.toggle('hide'));
for(const n of['Wave','Dance','Spin','Chest beat'])el('button',{textContent:n,onclick:()=>{emote=n;et=3;third=true;tray.classList.add('hide')}},tray);
addEventListener('keydown',e=>{if(state!=='play'||e.repeat||e.target.tagName==='INPUT')return;if(e.code==='Space')hop();if(e.code==='ShiftLeft')rush();if(e.code==='KeyX')slam()});
addEventListener('keyup',e=>{if(e.code==='Space')glide=false});
const step=ITEM.step;
ITEM.step=dt=>{step(dt);const p=player;dash-=dt;
  if(cfg.lowg&&!ground())p.vy+=13*dt;
  if(glide&&!ground()&&p.vy<-3)p.vy=-3;
  if(emote){et-=dt;const t=time*0+performance.now()/1000;
    p.hands.forEach((h,i)=>{const s=h.side,w=Math.sin(t*10+i*3);
      const q=emote==='Wave'?(i?[1.4+w*.4,.4,2.9]:[.8,.5,.4]):emote==='Dance'?[1.2,.5,1.8+w*.8]:emote==='Spin'?[1.8,0,1.7]:[.2,.55,1.5+Math.max(0,w)*.4];
      h.p=toWorld(p,s*q[0],q[1],p.y+q[2])});
    if(emote==='Spin')p.head+=dt*8;if(et<=0)emote=null}
  for(const b of balls){const[x,y,z]=b.p,d=Math.hypot(x-HOOP[0],z-HOOP[2]);
    if(b.by===null&&b.v[1]<0&&d<4&&y>HOOP[1]){b.v[0]+=(HOOP[0]-x)*dt*3;b.v[2]+=(HOOP[2]-z)*dt*3}
    if(b.by===null&&b.py>=HOOP[1]&&y<HOOP[1]&&d<1.2){score+=2;say('Swish! +2',1.2)}
    b.py=y;if(b.by===null&&Math.hypot(x,z+16)>30){b.p=b.home.slice();b.v=[0,0,0]}}
  if(mode==='Sandbox')return;
  time+=mode==='Parkour'?dt:-dt;
  coins=coins.filter(c=>{if(Math.hypot(p.x-c[0],p.z-c[2])>1.4||Math.abs(p.y+1-c[1])>2)return true;score++;return false});
  if(mode==='Parkour'){const c=PATH[cp];if(Math.hypot(p.x-c[0],p.z-c[2])<2.5&&Math.abs(p.y+1-c[1])<2.5){cp++;say('Checkpoint '+cp,1)}
    if(cp===PATH.length)return finish(+time.toFixed(1),true)}
  hud.textContent=mode+'  |  '+(mode==='Parkour'?`${cp}/${PATH.length}  ${time.toFixed(1)}s`:cfg.mode<2?(p.it?'You are it':'Run')+'  '+Math.ceil(time)+'s':score+' pts  '+Math.ceil(time)+'s')+(best()[mode]!==undefined?'  |  Best '+best()[mode]:'');
  if(mode!=='Parkour'&&(time<=0||(mode==='Coin rush'&&!coins.length)))finish(cfg.mode<2?(p.it?0:1):score)};
const drawn=drawLoose;
drawLoose=function(){drawn();const t=performance.now()/1000,B=(x,y,z,w,h,d,c)=>draw(ballM,at([x,y,z],w,h,d),7,c);
  for(let i=0;i<22;i++){const a=i/22*6.283;B(HOOP[0]+Math.cos(a)*1.2,HOOP[1],HOOP[2]+Math.sin(a)*1.2,1.1,1,1.1,[1,.35,0])}
  for(let i=0;i<16;i++)B(0,i*.4,-18,1.6,1.8,1.6,[.3,.3,.35]);
  for(let i=-3;i<=3;i++)for(let j=0;j<4;j++)B(i*.45,4.5+j*.5,-17.5,2.6,2.8,.8,Math.abs(i)<2&&j<2?[.9,.1,.1]:[1,1,1]);
  for(const c of coins)B(c[0],c[1]+Math.sin(t*3+c[0])*.2,c[2],2.6*Math.abs(Math.cos(t*3))+.4,2.8,.8,[1.6,1.2,.1]);
  if(mode==='Parkour')for(let i=0;i<14;i++){const c=PATH[cp],a=i/14*6.283+t;c&&B(c[0]+Math.cos(a)*1.4,c[1]+Math.sin(a)*1.4,c[2],1.4,1.4,1.4,[.2,1.8,1.8])}};
})();
