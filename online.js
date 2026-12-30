'use strict';
(()=>{
const el=(tag,props={},par)=>{const e=Object.assign(document.createElement(tag),props);par&&par.appendChild(e);return e};
const menu=$('menu'),main=$('pMain');
const panel=(id,title)=>{const p=el('div',{className:'panel hide',id},menu);el('h2',{textContent:title},p);return p};
const show=id=>{for(const p of menu.children)p.classList.toggle('hide',p.id!==id)};
const btn=(text,par,fn)=>el('button',{textContent:text,onclick:fn},par);
const input=(ph,par,type='text')=>el('input',{placeholder:ph,type,maxLength:80},par);

/* customize + cosmetics */
const rgb=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255);
const looks=()=>{const r={acc:cfg.acc||[],t:cfg.tf||{}};for(const k in cfg.parts||{})r[k]=rgb(cfg.parts[k]);return r};
const apply=()=>player.look=looks();
const cz=panel('pCz','Customize gorilla');
const pickers=[['Eyes','eyes','#05040a'],['Cheeks','cheeks','#ff6180'],['Head','head','#2ba809'],['Torso','torso','#2ba809'],['Arms','arms','#2ba809']].map(([n,k,d])=>{
  const row=el('label',{className:'set',textContent:n+' '},cz),i=el('input',{type:'color',value:d},row);
  i.oninput=()=>{(cfg.parts=cfg.parts||{})[k]=i.value;apply();save()};return[i,k,d]});
el('h2',{textContent:'Cosmetics (free, pick any)'},cz);
const itemBox=el('div',{className:'items'},cz);let items=[];
const refresh=()=>{items.forEach(b=>b.classList.toggle('on2',(cfg.acc||[]).includes(b.textContent)));
  pickers.forEach(([i,k,d])=>i.value=(cfg.parts||{})[k]||d);apply()};
const addItems=list=>{items=list.map(n=>btn(n,itemBox,()=>{const a=cfg.acc||[];cfg.acc=a.includes(n)?a.filter(x=>x!==n):[...a,n];refresh();save()}));refresh()};
fetch('cosmetics.json').then(r=>r.json()).catch(()=>["Plunger hat", "Nerd glasses", "Sunglasses", "Rabbit teeth", "Mister hat", "School backpack", "Crown", "Bow tie", "Halo"]).then(addItems);
btn('Preview',cz,()=>setState('model'));btn('Back',cz,()=>show('pMain'));

let unit;
wear=(a,H,M)=>{const L=a.look;if(!L||!L.acc)return;unit=unit||upload(box(.5,.5,.5));
  const has=n=>L.acc.includes(n),B=(x,y,z,w,h,d,c,m=H)=>draw(unit,mul(m,at([x,y,z],w,h,d)),7,c),
    O=(x,y,z,w,h,d,c,m=H)=>draw(ballM,mul(m,at([x,y,z],w/.3,h/.3,d/.3)),7,c),
    k=[.03,.03,.03],red=[.8,.08,.06],gold=[1,.75,.1],wood=[.55,.32,.12];
  if(has('Plunger hat')){O(0,.55,0,.6,.3,.6,red);B(0,.9,0,.09,.6,.09,wood)}
  if(has('Mister hat')){B(0,.5,0,.85,.06,.8,k);B(0,.77,0,.52,.5,.5,k);B(0,.6,0,.54,.1,.52,red)}
  if(has('Crown')){B(0,.55,0,.55,.14,.5,gold);for(const x of[-.22,0,.22])O(x,.69,.2,.11,.18,.11,gold)}
  if(has('Halo'))for(let i=0;i<14;i++){const q=i*.449;O(Math.cos(q)*.4,.85,Math.sin(q)*.4,.1,.07,.1,[2,1.7,.4])}
  for(const s of[-1,1]){
    if(has('Sunglasses'))B(s*.2,.02,.56,.3,.18,.04,k);
    if(has('Nerd glasses')){for(const y of[-.11,.13])B(s*.2,y,.58,.3,.04,.03,k);for(const x of[.07,.33])B(s*x,.01,.58,.04,.27,.03,k)}
    if(has('Rabbit teeth'))B(s*.055,-.39,.52,.1,.2,.05,[1.4,1.4,1.3]);
    if(has('Bow tie'))O(s*.13,2.2,.68,.24,.16,.1,red,M);
    if(has('School backpack'))B(s*.4,2.2,.02,.1,.75,1.3,[.1,.15,.4],M)}
  if(has('Nerd glasses')||has('Sunglasses'))B(0,.05,.58,.12,.04,.03,k);
  if(has('School backpack')){B(0,1.95,-.85,.75,.85,.4,[.1,.3,.8],M);B(0,1.75,-1.08,.5,.32,.1,gold,M)}};

/* shape: size, stretch, position */
el('h2',{textContent:'Shape'},cz);
const part=el('select',{},cz);for(const n of['head','eyes','cheeks','torso','arms'])el('option',{textContent:n,value:n},part);
const sliders=[['Size','s',.5,1.8],['Stretch','t',.5,1.8],['Side / forward','x',-.2,.3],['Up / down','y',-.2,.3]].map(([n,k,min,max])=>{
  const row=el('label',{className:'set',textContent:n},cz),i=el('input',{type:'range',min,max,step:.02},row);
  i.oninput=()=>{const tf=cfg.tf=cfg.tf||{};(tf[part.value]=tf[part.value]||{})[k]=+i.value;apply();save()};return[i,k]});
const sync=()=>{const p=part.value,v=(cfg.tf||{})[p]||{},d={x:0,y:0,s:p==='head'?1.15:p==='eyes'?1.3:1,t:1};sliders.forEach(([i,k])=>i.value=v[k]??d[k])};
part.onchange=sync;
btn('Silly shuffle',cz,()=>{cfg.tf={};for(const p of['head','eyes','cheeks','torso','arms'])cfg.tf[p]={s:.8+Math.random()*.7,t:.8+Math.random()*.6};apply();save();sync()});
btn('Reset shape',cz,()=>{delete cfg.tf;apply();save();sync()});
sync();

/* local accounts */
const ac=panel('pAc','Log in or sign up'),user=input('Username',ac),pass=input('Password',ac,'password'),note=el('p',{textContent:'Accounts and saves stay in this browser on this device.'},ac);
const hash=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');
const users=()=>{try{return JSON.parse(localStorage.getItem('rigmp-users'))||{}}catch(e){return{}}};
async function auth(isNew){
  try{const n=user.value.trim().slice(0,16),all=users(),u=Object.hasOwn(all,n)?all[n]:null;
    if(!/^\w{3,16}$/.test(n)||pass.value.length<4)throw'Use 3–16 letters or numbers, and a password of 4+ characters.';
    if(isNew&&u)throw'That name is taken. Log in instead.';
    const salt=u?u.salt:String(Math.random()),h=await hash(salt+pass.value);
    if(!isNew&&(!u||u.h!==h))throw'Wrong username or password.';
    if(isNew){all[n]={salt,h};localStorage.setItem('rigmp-users',JSON.stringify(all))}
    else{delete cfg.tf;delete cfg.parts;delete cfg.acc;Object.assign(cfg,JSON.parse(localStorage.getItem('rigilla:'+n)||'{}'))}
    window.ACC=n;save();labels();refresh();pass.value='';note.textContent='Signed in as '+n+'. Progress saves automatically.';acB.textContent=''+n;
  }catch(e){note.textContent=String(e)}}
btn('Log in',ac,()=>auth(false));btn('Sign up',ac,()=>auth(true));btn('Back',ac,()=>show('pMain'));

/* private servers (the host's device is the server), voice, chat */
const on=panel('pNet','Private server'),code=input('Server code',on),pw=input('Password (optional)',on,'password'),status=el('p',{textContent:'Create your server, then share its code. It stays open while you are in the game.'},on),roster=el('div',{},on);
let peer,mic,silent,room,hosting=false;const conns=new Map(),others=new Map(),calls=new Map(),banned=new Set();
const esc=s=>String(s).slice(0,120).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const me=()=>window.ACC||'Guest';
const send=m=>{for(const c of conns.values())c.open&&c.ok&&c.send(m)};
const num=(v,d=0)=>Number.isFinite(v)?v:d,vec=v=>[0,1,2].map(i=>num(v&&v[i]));
const list=()=>{roster.textContent='';if(!NET.on)return;el('p',{textContent:'Players: '+(others.size+1)+' of 10'},roster);
  if(hosting)for(const[id,p]of others)btn('Kick '+p.name.replace(/&#\d+;/g,''),roster,()=>{banned.add(id);const c=conns.get(id);c?.send({t:'bye'});setTimeout(()=>{c?.close();drop(id)},200)})};
function data(id,m){
  if(!m)return;
  if(id===room&&(m.t==='no'||m.t==='bye')){leave();status.textContent=m.t==='no'?'Wrong password or server full.':'The host removed you.';say(status.textContent,4);return}
  if(m.t==='peers'&&id===room){hear(peer.call(room,out()));m.ids.forEach(i=>i!==peer.id&&link(i,true));status.textContent='Connected to server '+code.value;startRound()};
  if(m.t==='chat')chat(esc(m.n),esc(m.m));
  if(m.t==='o'&&Array.isArray(m.p)&&Array.isArray(m.v))ITEM.remote(m);
  if(m.t==='tag'&&others.get(id)?.it){player.it=true;player.safe=2;say('You’re IT!')}
  if(NET.game&&m.t!=='s')NET.game(id,m,id===room);
  if(m.t!=='s')return;
  let o=others.get(id);if(!o){o=Object.assign(mk(0,0,[.04,.36,.85],0),{gone:[],stretch:[0,0,0],safe:0});others.set(id,o);chat(esc(m.n),'joined');setTimeout(list)}
  for(const k of['x','y','z','yaw','head','pitch'])o[k]=num(m[k]);
  o.name=esc(m.n);o.hide=!!m.hd;o.ch=Math.min(11,Math.max(0,num(m.ch)|0));if(Array.isArray(m.col)&&m.col.length===3)o.col=m.col.map(Number);o.it=!!m.it;o.hands.forEach((h,i)=>{h.p=vec(m.h?.[i]);h.want=!!m.g?.[i]});
  const L=m.look||{};o.talk=Math.min(1,Math.max(0,num(m.v)));o.look={acc:Array.isArray(L.acc)?L.acc:[],t:{}};
  for(const k of['head','eyes','cheeks','torso','arms']){const q=L.t?.[k];if(q){const r=o.look.t[k]={};for(const[f,lo,hi]of[['s',.5,1.8],['t',.5,1.8],['x',-.2,.3],['y',-.2,.3]])if(Number.isFinite(q[f]))r[f]=Math.min(hi,Math.max(lo,q[f]))}}for(const k of['eyes','cheeks','head','torso','arms'])if(L[k])o.look[k]=vec(L[k])}
const drop=id=>{conns.delete(id);others.delete(id);calls.get(id)?.a?.remove();calls.delete(id);list()};
function hear(call){const c={call};calls.set(call.peer,c);
  call.on('stream',s=>{c.a=c.a||el('audio',{autoplay:true},document.body);c.a.srcObject=s;c.a.play().catch(()=>{})})}
const track=()=>(mic&&mic.enabled?mic:silent.getAudioTracks()[0]);
const out=()=>new MediaStream([track()]);
function wire(c,ok){c.ok=ok;conns.set(c.peer,c);c.on('close',()=>{drop(c.peer);if(!hosting&&c.peer===room&&NET.on){leave();say('Server closed',4)}});
  c.on('data',m=>{if(c.ok)return data(c.peer,m);
    if(m?.t==='auth'&&m.pw===pw.value&&!banned.has(c.peer)&&[...conns.values()].filter(x=>x.ok).length<9){
      const ids=[...conns.values()].filter(x=>x.ok).map(x=>x.peer);c.ok=true;c.send({t:'peers',ids})}
    else{c.send({t:'no'});setTimeout(()=>c.close(),300)}})}
window.quickMatch=()=>{code.value='PUBLIC';pw.value='';start(false,true)};
function link(id,voice){if(conns.has(id))return;wire(peer.connect(id),true);if(voice)hear(peer.call(id,out()))}
function start(host,pub){
  if(!window.Peer){status.textContent='Online library didn’t load. Check your internet and reload.';return}
  let c=code.value.trim().toUpperCase();
  if(pub){c='PUBLIC';pw.value=''}else if(host){c=cfg.ps=cfg.ps||Math.random().toString(36).slice(2,8).toUpperCase();save()}
  if(!c){status.textContent='Enter a server code first.';return}
  leave();hosting=host;const ctx=new AudioContext();silent=ctx.createMediaStreamDestination().stream;
  room='rigillamp-'+c;peer=host?new Peer(room):new Peer();status.textContent='Connecting…';
  peer.on('open',()=>{NET.on=true;code.value=c;
    if(host){status.textContent='Your server is open. Code: '+c;startRound();say('Server code '+c,5);list()}
    else{const k=peer.connect(room);wire(k,true);k.on('open',()=>k.send({t:'auth',pw:pw.value}))}});
  peer.on('connection',k=>wire(k,!hosting));
  peer.on('call',k=>{if(hosting&&!conns.get(k.peer)?.ok)return k.close();k.answer(out());hear(k)});
  peer.on('error',e=>{if(pub&&!host&&e.type==='peer-unavailable')return start(true,true);status.textContent='Connection failed: '+e.type;say(status.textContent,4)})}
function leave(){NET.on=false;const p=peer;peer=null;for(const id of[...conns.keys(),...calls.keys()])drop(id);p?.destroy();list()}
btn('Create my private server',on,()=>start(true));btn('Join with code',on,()=>start(false));
btn('Copy my code',on,()=>navigator.clipboard?.writeText(code.value).then(()=>status.textContent='Code copied.'));
btn('Leave server',on,()=>{leave();status.textContent='You left the server.'});btn('Back',on,()=>show('pMain'));
setInterval(()=>{if(NET.on&&state!=='menu')send({t:'s',n:me(),x:player.x,y:player.y,z:player.z,yaw:player.yaw,head:player.head,pitch:player.pitch,it:player.it,
  h:player.hands.map(h=>h.p),g:player.hands.map(h=>h.want),look:player.look,col:player.col,ch:player.ch||0,hd:!!player.hide,v:player.talk||0})},66);
NET.send=send;
NET.host=()=>hosting;NET.me=()=>peer?.id;NET.peers=()=>[...others];
NET.to=(id,m)=>conns.get(id)?.send(m);NET.host_send=m=>NET.to(room,m);
NET.list=()=>[...others.values()];
NET.tags=()=>{if(!player.it||player.safe>0)return;
  for(const[id,o]of others)if(!o.it&&Math.abs(o.y-player.y)<2&&player.hands.some(h=>Math.hypot(h.p[0]-o.x,h.p[2]-o.z)<.9)){
    conns.get(id).send({t:'tag'});player.it=false;o.it=true;player.safe=2;say('Tag! You got '+o.name);return}};

let meter;const buf=new Uint8Array(256);
setInterval(()=>{let v=0;if(meter&&mic.enabled){meter.getByteTimeDomainData(buf);for(const x of buf)v+=(x-128)**2;v=Math.min(1,Math.max(0,Math.sqrt(v/256)-3)/25)}player.talk=(player.talk||0)*.4+v*.6},50);
addEventListener('pointermove',e=>{const s=menu.style;s.setProperty('--ry',(4+(e.clientX/innerWidth-.5)*6)+'deg');s.setProperty('--rx',((.5-e.clientY/innerHeight)*4)+'deg')});
const bar=el('div',{id:'net'},$('hud'));
const mb=btn('Off',bar,async()=>{
  try{if(!mic){const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});mic=cartoon(s)}
    else mic.enabled=!mic.enabled;
    if(!meter){const c=new AudioContext();meter=c.createAnalyser();meter.fftSize=256;c.createMediaStreamSource(new MediaStream([mic])).connect(meter)}
    mb.textContent=mic.enabled?'On':'Off';
    if(silent)for(const{call}of calls.values())call.peerConnection?.getSenders()[0]?.replaceTrack(track())}
  catch(e){say('Microphone blocked. Allow it in your browser.',3)}});
const box2=input('Chat, then Enter',bar);
for(const i of[box2,code,user,pass])for(const t of['keydown','keyup'])i.addEventListener(t,e=>e.stopPropagation());
box2.addEventListener('keydown',e=>{if(e.key!=='Enter')return;const m=box2.value.trim();if(m){send({t:'chat',n:me(),m});chat(esc(me()),esc(m))}box2.value='';box2.blur()});

const row=el('div',{className:'row'},main);
btn('Private server',row,()=>show('pNet'));btn('Customize',row,()=>{refresh();show('pCz')});
const acB=btn('Log in',row,()=>show('pAc'));
refresh();
})();

function cartoon(s){const c=new AudioContext(),f=(type,v)=>{const n=c.createBiquadFilter();n.type=type;n.frequency.value=v;if(type==='peaking')n.gain.value=7;return n};
  const p=c.createScriptProcessor(1024,1,1),d=c.createMediaStreamDestination(),ring=new Float32Array(8192),N=1600;let w=0,ph=0,g=0;
  p.onaudioprocess=e=>{const x=e.inputBuffer.getChannelData(0),y=e.outputBuffer.getChannelData(0);let m=0;for(const v of x)m+=v*v;const open=Math.sqrt(m/x.length)>.012?1:0;
    for(let i=0;i<x.length;i++){ring[w&8191]=x[i];ph=(ph+.65/N)%1;let o=0;for(const q of[ph,(ph+.5)%1])o+=ring[(w-((1-q)*N|0)-2)&8191]*Math.sin(Math.PI*q)**2;g+=(open-g)*.003;y[i]=o*g;w++}};
  c.createMediaStreamSource(s).connect(f('highpass',140)).connect(f('lowpass',7000)).connect(Object.assign(f('peaking',3000),{})).connect(p).connect(d);return d.stream.getAudioTracks()[0]}
