'use strict';
/* v11: cosmetics, emotes, wall moves, map studio, chat, saves */
(()=>{
const el=(t,p,par)=>{const e=Object.assign(document.createElement(t),p);par.appendChild(e);return e};
const btn=(t,par,fn)=>el('button',{textContent:t,onclick:fn},par);
const panel=(id,title)=>{const p=el('div',{id,className:'panel hide'},$('menu'));el('h2',{textContent:title},p);return p};
/* chat keyboard */
const box2=document.querySelector('#net input');box2.enterKeyHint='send';
el('button',{id:'bSend',textContent:'Send',onclick:()=>{box2.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}))}},$('net'));
/* cosmetics */
const MORE=['Party hat','Headphones','Mustache','Clown nose','Cape','Wings','Gold chain','Propeller cap','Bow','Devil horns'];
const itemBox=document.querySelector('#pCz .items');
for(const n of MORE){const b=btn(n,itemBox,()=>{const a=cfg.acc||[];cfg.acc=a.includes(n)?a.filter(x=>x!==n):[...a,n];player.look.acc=cfg.acc;b.classList.toggle('on2');save()});b.classList.toggle('on2',(cfg.acc||[]).includes(n))}
const worn=wear;
wear=(a,H,M)=>{worn(a,H,M);const L=(a.look||{}).acc||[],has=n=>L.includes(n),O=(x,y,z,w,h,d,c,m=H)=>draw(ballM,mul(m,at([x,y,z],w/.3,h/.3,d/.3)),7,c),red=[.9,.1,.1],k=[.04,.03,.03],gold=[1.3,.95,.1];
  if(has('Party hat'))for(let i=0;i<6;i++)O(0,.55+i*.11,0,.5-i*.08,.16,.5-i*.08,i%2?gold:[.2,.5,1]);
  if(has('Propeller cap')){O(0,.52,0,.75,.25,.75,[.2,.5,1]);O(0,.7,0,.06,.2,.06,k);const q=performance.now()/80;for(const s of[-1,1])O(Math.cos(q)*.2*s,.82,Math.sin(q)*.2*s,.3,.05,.14,red)}
  if(has('Clown nose'))O(0,-.14,.62,.19,.19,.19,red);
  for(const s of[-1,1]){
    if(has('Headphones')){O(s*.58,.02,0,.18,.4,.35,red);O(s*.45,.35,0,.14,.4,.14,k);O(s*.2,.55,0,.4,.1,.14,k)}
    if(has('Mustache'))for(let i=0;i<4;i++)O(s*(.05+i*.07),-.22+i*i*.012,.57-i*.02,.11,.09-i*.012,.07,k);
    if(has('Bow'))O(s*.14+.25,.55,.15,.22,.2,.12,[1,.35,.6]);
    if(has('Devil horns'))for(let i=0;i<4;i++)O(s*(.3+i*.04),.45+i*.09,.05,.17-i*.035,.14,.17-i*.035,red);
    if(has('Wings'))for(let i=0;i<5;i++)O(s*(.5+i*.22),2.3+i*.1+Math.sin(performance.now()/200)*i*.05,-.7,.34,.75-i*.1,.1,[1.4,1.4,1.4],M)}
  if(has('Cape'))for(let i=0;i<6;i++)O(0,2.5-i*.24,-.68-i*.08,1+i*.08,.3,.1,red,M);
  if(has('Gold chain'))for(let i=-4;i<=4;i++)O(i*.1,2.2+i*i*.022,.72-i*i*.008,.11,.11,.11,gold,M)};
/* emotes */
const POSES={Clap:t=>[.15+Math.abs(Math.sin(t*9))*.6,.9,2],Surrender:()=>[.9,.1,3.2],Flex:(t,i)=>[1.5,0,2.6+Math.sin(t*8)*.15],Dab:(t,i)=>i?[1.8,.2,3]:[-.2,.8,2.4],Floss:(t,i)=>[(i?1:-1)*Math.sin(t*9)*1.2+.3,Math.cos(t*9)*.5,1.3],Facepalm:(t,i)=>i?[.05,.8,2.4]:[.8,.4,.6]};
let pose=null,until=0;
for(const n in POSES)btn(n,$('tray'),()=>{pose=n;until=performance.now()+3000;third=true;$('tray').classList.add('hide')});
/* wall run, wall hop, slam jump */
let peak=0;
const ground=()=>player.y<=floorAt(player.x,player.z,player.y)+.15;
const wall=()=>blocks.find(([x,z,w,h,d])=>player.y<h*2-.3&&Math.abs(player.x-x)<w+R+.3&&Math.abs(player.z-z)<d+R+.3);
$('bHop').addEventListener('pointerdown',()=>{const b=!ground()&&wall();if(!b)return;const dx=player.x-b[0],dz=player.z-b[1],l=Math.hypot(dx,dz)||1;player.vy=11;player.vx=dx/l*9;player.vz=dz/l*9;say('Wall hop!',.7)});
const step=ITEM.step;
ITEM.step=dt=>{step(dt);const p=player,t=performance.now()/1000,air=!ground();
  if(air&&p.vy<-1.5&&Math.hypot(p.vx,p.vz)>4&&wall())p.vy=-1.5;
  const y=-sticks[1].y;if(y>.4)peak=Math.max(peak,y);
  if(peak&&y<-.25){if(!air){p.vy=7+(peak-y)*4.5;say('Jump!',.5)}peak=0}
  if(pose){p.hands.forEach((h,i)=>{const q=POSES[pose](t,i);h.p=toWorld(p,h.side*q[0],q[1],p.y+q[2])});if(performance.now()>until)pose=null}
  $('bToss').classList.toggle('hide',!ITEM.holding(0)&&!ITEM.holding(1));
  $('bSlam').classList.toggle('hide',!air)};
const run=btn('',$('pSet'),()=>{cfg.run=cfg.run==='gorilla'?'easy':'gorilla';name();save()}),name=()=>run.textContent='Movement: '+(cfg.run==='gorilla'?'Hand push':'Easy run');name();
$('pSet').append($('pSet').querySelector('[data-go]'));
/* map studio */
const COL=[[.9,.3,.25],[.2,.5,.9],[.95,.75,.1],[.55,.3,.75],[.2,.7,.55],[.9,.9,.9]];
const add=b=>{blocks.push(b);cube.blocks.push(upload(box(b[2],b[3],b[4])))};
const mine=()=>blocks.filter(b=>b[6]);
const clear=()=>{for(let i=blocks.length;i--;)if(blocks[i][6]){blocks.splice(i,1);cube.blocks.splice(i,1)}};
window.MAP={data:()=>mine().map(b=>[...b.slice(0,5),COL.indexOf(b[5])]),
  load(list){if(!Array.isArray(list))return;clear();for(const q of list.slice(0,200))if(Array.isArray(q)&&q.slice(0,5).every(Number.isFinite)){
    const c=(v,a,z)=>clamp(v,a,z);add([c(q[0],-108,108),c(q[1],-108,108),c(q[2],.3,6),c(q[3],.2,6),c(q[4],.3,6),COL[q[5]]||COL[0],1])}}};
const bar=el('div',{id:'mapbar',className:'hide'},$('hud'));
const pick=(list)=>{const s=el('select',{},bar);list.forEach(([t,v])=>el('option',{textContent:t,value:v},s));return s};
const shape=pick([['Cube','1,1,1'],['Wall','3,2,.4'],['Floor','3,.3,3'],['Tower','1,4,1'],['Step','2,.5,1']]),col=pick(['Red','Blue','Yellow','Purple','Green','White'].map((n,i)=>[n,i]));
btn('Place',bar,()=>{if(mine().length>=200)return say('Block limit reached');const[w,h,d]=shape.value.split(',').map(Number),x=Math.round(player.x+Math.sin(player.head)*(d+w+2)),z=Math.round(player.z+Math.cos(player.head)*(d+w+2));add([x,z,w,h,d,COL[+col.value],1])});
btn('Undo',bar,()=>{for(let i=blocks.length;i--;)if(blocks[i][6]){blocks.splice(i,1);cube.blocks.splice(i,1);break}});
const title=el('input',{placeholder:'Map name',maxLength:20},bar);title.addEventListener('keydown',e=>e.stopPropagation());
btn('Save map',bar,()=>{const n=title.value.trim()||'My map';(cfg.maps=cfg.maps||{})[n]=MAP.data();save();say('Saved '+n)});
btn('Done',bar,()=>bar.classList.add('hide'));
const maps=panel('pMaps','Online maps'),listBox=el('div',{className:'items'},maps);
el('p',{textContent:'Friends who join your server get the map you have loaded. Share a map code to send it to anyone.'},maps);
const code=el('input',{placeholder:'Paste a map code'},maps);
const refresh=()=>{listBox.textContent='';const all=cfg.maps||{};for(const n in all){btn('Play '+n,listBox,()=>{MAP.load(all[n]);startRound()});btn('Copy code',listBox,()=>{code.value=JSON.stringify(all[n]);code.select();navigator.clipboard?.writeText(code.value)})}};
btn('Load code',maps,()=>{try{MAP.load(JSON.parse(code.value));startRound()}catch(e){say('That code is not valid')}});btn('Back',maps,()=>page('pMain'));
btn('Map studio',$('pMain'),()=>{startRound();bar.classList.remove('hide')});btn('Online maps',$('pMain'),()=>{refresh();page('pMaps')});
/* sign-in screen and save backup */
const ac=$('pAc');ac.querySelector('h2').textContent='Your account';
const pass=ac.querySelector('input[type=password]');btn('Show password',ac,()=>pass.type=pass.type==='password'?'text':'password');
const backup=el('input',{placeholder:'Save code'},ac);backup.addEventListener('keydown',e=>e.stopPropagation());
btn('Back up save',ac,()=>{backup.value=btoa(unescape(encodeURIComponent(JSON.stringify(cfg))));backup.select();navigator.clipboard?.writeText(backup.value)});
btn('Restore save',ac,()=>{try{const d=JSON.parse(decodeURIComponent(escape(atob(backup.value.trim()))));if(!d||typeof d!=='object')throw 0;Object.assign(cfg,d);save();location.reload()}catch(e){say('That save code is not valid')}});
})();
