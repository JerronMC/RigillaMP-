"use strict";
const $=id=>document.getElementById(id), canvas=$('c');
const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
if(!gl){$('info').textContent='This browser does not support WebGL2.';throw 0;}

/* ---------- math ---------- */
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
const persp=(f,a,n,z)=>{const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const norm=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function lookAt(e,t){const z=norm(sub(e,t)),x=norm(cross([0,1,0],z)),y=cross(z,x);
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1])}
const modelMat=(x,y,z,yaw,s=1)=>{const c=Math.cos(yaw)*s,n=Math.sin(yaw)*s;return new Float32Array([c,0,-n,0,0,s,0,0,n,0,c,0,x,y,z,1])};

/* ---------- signed distance modelling ---------- */
const smin=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)};
const smax=(a,b,k)=>-smin(-a,-b,k);
function ell(x,y,z,rx,ry,rz){const k0=Math.hypot(x/rx,y/ry,z/rz),k1=Math.hypot(x/(rx*rx),y/(ry*ry),z/(rz*rz));return k1?k0*(k0-1)/k1:-Math.min(rx,ry,rz)}
function cone(x,y,z,a,b,ra,rb){const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2];
  const t=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz),0,1);return Math.hypot(px-bx*t,py-by*t,pz-bz*t)-(ra+(rb-ra)*t)}

const profile=[[1.0,.30],[1.15,.43],[1.45,.48],[1.85,.56],[2.15,.72],[2.4,.86],[2.6,.82],[2.8,.58],[2.95,.34]];
function halfW(y){if(y<=profile[0][0])return profile[0][1];for(let i=1;i<profile.length;i++){const[a,b]=profile[i-1],[c,d]=profile[i];if(y<=c)return b+(d-b)*(y-a)/(c-a)}return profile[profile.length-1][1]}
function torso(x,y,z){const w=halfW(y),d=.40+.04*smooth(1.6,2.3,y);
  const side=(Math.hypot(x/w,z/d)-1)*Math.min(w,d);
  const top=2.70+.08*smooth(.12,.42,Math.abs(x));
  return smax(side,smax(1.04-y,y-top,.08),.17)}
function arm(x,y,z){ x=Math.abs(x);
  let d=cone(x,y,z,[.64,2.43,0],[1.45,1.43,-.03],.235,.185);
  d=smin(d,cone(x,y,z,[1.45,1.43,-.03],[2.25,.52,.02],.19,.125),.08);
  d=smin(d,cone(x,y,z,[2.23,.54,.02],[2.38,.29,.05],.135,.165),.09);
  let f=cone(x,y,z,[2.38,.33,.05],[2.47,.09,.07],.125,.082);      // fingers
  f=smin(f,cone(x,y,z,[2.27,.38,.14],[2.25,.17,.2],.09,.07),.025); // thumb
  return smin(d,f,.05)}
const bodySDF=(x,y,z)=>smin(torso(x,y,z),arm(x,y,z),.14);

/* head, in head-local space (origin = head centre) */
function headSDF(x,y,z){const ax=Math.abs(x);
  let d=ell(x,y-.09,z+.02,.58,.57,.52);
  d=smin(d,ell(x,y+.17,z-.03,.51,.39,.46),.18);
  d=smin(d,ell(ax-.57,y-.08,z+.06,.11,.14,.08),.04);              // small ears
  d=smin(d,cone(ax,y,z,[0,.21,.44],[.34,.2,.37],.075,.065),.06);  // flat brow
  d=smax(d,-(Math.hypot(ax-.215,y-.005,z-.57)-.16),.05);
  d=smin(d,ell(x,y+.27,z-.35,.31,.21,.22),.1);                    // muzzle
  d=smin(d,ell(ax-.31,y+.19,z-.25,.22,.19,.21),.11);              // chubby cheeks
  d=smin(d,ell(x,y+.13,z-.52,.09,.06,.06),.04);
  return d}

/* surface nets: turns a distance field into a smooth mesh */
function polygonise(f,min,max,h,weight){
  const n=[0,1,2].map(i=>Math.ceil((max[i]-min[i])/h)+1),[nx,ny,nz]=n;
  const v=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)v[id(i,j,k)]=f(min[0]+i*h,min[1]+j*h,min[2]+k*h);
  const cell=new Int32Array(nx*ny*nz).fill(-1),pos=[],nor=[],w=[],ind=[];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    let sx=0,sy=0,sz=0,c=0;
    const c8=[];for(let q=0;q<8;q++)c8[q]=v[id(i+(q&1),j+(q>>1&1),k+(q>>2&1))];
    for(let q=0;q<8;q++)for(const b of[1,2,4]){if(q&b)continue;const a=c8[q],d=c8[q|b];if((a<0)===(d<0))continue;const t=a/(a-d);
      sx+=(q&1)+(b===1?t:0);sy+=(q>>1&1)+(b===2?t:0);sz+=(q>>2&1)+(b===4?t:0);c++}
    if(!c)continue;
    const x=min[0]+(i+sx/c)*h,y=min[1]+(j+sy/c)*h,z=min[2]+(k+sz/c)*h,e=.008;
    cell[id(i,j,k)]=pos.length/3;pos.push(x,y,z);
    nor.push(...norm([f(x+e,y,z)-f(x-e,y,z),f(x,y+e,z)-f(x,y-e,z),f(x,y,z+e)-f(x,y,z-e)]));
    w.push(weight?weight(x,y,z):0);
  }
  const axes=[[1,0,0],[0,1,0],[0,0,1]];
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++)for(let a=0;a<3;a++){
    const d=axes[a],p=v[id(i,j,k)],q=v[id(i+d[0],j+d[1],k+d[2])];
    if((p<0)===(q<0))continue;
    const u=axes[(a+1)%3],t=axes[(a+2)%3];
    const g=(s,r)=>cell[id(i-u[0]*s-t[0]*r,j-u[1]*s-t[1]*r,k-u[2]*s-t[2]*r)];
    const A=g(1,1),B=g(0,1),C=g(0,0),D=g(1,0);
    if(p<0)ind.push(A,B,C,A,C,D);else ind.push(A,C,B,A,D,C);
  }
  return{pos,nor,w,ind}}

function sphere(r,n=48){const pos=[],nor=[],w=[],ind=[];
  for(let j=0;j<=n;j++){const a=Math.PI*j/n;for(let i=0;i<=n;i++){const b=2*Math.PI*i/n,p=[Math.sin(a)*Math.sin(b),Math.cos(a),Math.sin(a)*Math.cos(b)];pos.push(p[0]*r,p[1]*r,p[2]*r);nor.push(...p);w.push(0)}}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;ind.push(a,b,a+1,a+1,b,b+1)}
  return{pos,nor,w,ind}}
function box(sx,sy,sz){const pos=[],nor=[],w=[],ind=[];
  for(let a=0;a<3;a++)for(const s of[-1,1]){const b=(a+1)%3,c=(a+2)%3,base=pos.length/3;
    for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const p=[0,0,0],n=[0,0,0];p[a]=s;p[b]=u;p[c]=v;n[a]=s;pos.push(p[0]*sx,p[1]*sy,p[2]*sz);nor.push(...n);w.push(0)}
    if(s>0)ind.push(base,base+1,base+2,base,base+2,base+3);else ind.push(base,base+2,base+1,base,base+3,base+2)}
  return{pos,nor,w,ind}}

function upload(m){const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  [[m.pos,3],[m.nor,3],[m.w,1]].forEach(([d,s],i)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,s,gl.FLOAT,false,0,0)});
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(m.ind),gl.STATIC_DRAW);
  return{vao,n:m.ind.length}}

/* ---------- shader ---------- */
const VS=`#version 300 es
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in float aW;
uniform mat4 uVP,uM;uniform float uShell,uFur;uniform vec2 uSwing,uLift;uniform highp int uType;
out vec3 vP,vN,vW;
void main(){
  vec3 p=aP,n=aN;
  float len=uFur;
  if(uType==1&&n.z>0.){ // short fur on the face
    float e=min(length((vec2(abs(p.x),p.y)-vec2(.215,.02))/vec2(.25,.27)),length((p.xy-vec2(0,-.23))/vec2(.45,.31)));
    len*=smoothstep(.93,1.12,e)*.9+.1*step(1.,e);}
  vP=aP;
  p+=n*len*uShell; p.y-=len*uShell*uShell*.35;
  if(uType==0&&aW>0.){
    int s=aP.x<0.?0:1;float side=aP.x<0.?-1.:1.;
    vec3 piv=vec3(side*.64,2.43,0);
    float a=-uSwing[s]*aW,b=side*uLift[s]*aW;
    mat3 rx=mat3(1,0,0, 0,cos(a),sin(a), 0,-sin(a),cos(a));
    mat3 rz=mat3(cos(b),sin(b),0, -sin(b),cos(b),0, 0,0,1);
    p=rx*rz*(p-piv)+piv;n=rx*rz*n;
  }
  vec4 w=uM*vec4(p,1);vW=w.xyz;vN=mat3(uM)*n;gl_Position=uVP*w;
}`;
const FS=`#version 300 es
precision highp float;
in vec3 vP,vN,vW;out vec4 o;
uniform vec3 uCam,uCol,uLook;uniform float uShell,uMouth,uAlpha;uniform highp int uType;
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
void main(){
  vec3 N=normalize(vN),V=normalize(uCam-vW),L=normalize(vec3(.35,.8,.55));
  float diff=max(dot(N,L)*.75+.25,0.), hemi=.5+.5*N.y;
  vec3 c=uCol;float spec=0.;
  if(uType<2||uType==6){
    float fz=.5;
    if(uType==0){ // white belly: arched top, rounded bottom
      vec2 q=vP.xy; float hw=.43;
      float d;
      if(q.y>1.94) d=length((q-vec2(0,1.94))/vec2(hw,.37))*hw-hw;
      else{ vec2 b=abs(q-vec2(0,1.74))-vec2(mix(.40,hw,smoothstep(1.24,1.9,q.y)),.50)+.17;
        d=length(max(b,0.))+min(max(b.x,b.y),0.)-.17; if(q.y>1.74) d=min(d,abs(q.x)-hw);}
      float belly=(1.-smoothstep(-.04,.05,d+(fz-.5)*.035))*smoothstep(.05,.2,vP.z);
      c=mix(c,vec3(.36,.31,.32),belly);
    } else if(uType==1){
      vec2 q=vec2(abs(vP.x),vP.y);
      float e=min(length((q-vec2(.215,.02))/vec2(.25,.27)),length((vP.xy-vec2(0,-.23))/vec2(.45,.31)));
      float face=(1.-smoothstep(.95,1.06,e+(fz-.5)*.07))*smoothstep(.1,.26,vP.z);
      vec3 skin=vec3(.72,.52,.42);
      skin*=mix(.55,1.,smoothstep(.135,.24,length(q-vec2(.215,.005))));          // socket shade
      skin=mix(skin,vec3(.12,.13,.14),1.-smoothstep(.75,1.1,length((q-vec2(.052,-.15))/vec2(.034,.022)))); // nostrils
      if(uMouth<.5){ float m=seg(vec2(abs(vP.x),vP.y),vec2(0,-.325),vec2(.15,-.325));
        skin=mix(vec3(.07,.06,.07),skin,smoothstep(.011,.020,m));}
      skin*=mix(.62,1.,smoothstep(-.56,-.40,vP.y));                              // under-chin
      c=mix(c,skin,face);
    }
    if(uShell>0.){
      float h=noise(vP*62.)*.72+noise(vP*131.)*.28;
      if(h<.18+uShell*.66) discard;
    }
    c*=1.04;
  } else if(uType==2){ // eyeball
    vec3 d=normalize(vP), look=normalize(vec3(uLook.xy,1.));
    float r=length((d-look).xy*vec2(1.,.92));
    c=mix(vec3(.84,.86,.89),vec3(.50,.52,.55),smoothstep(.55,1.,length(d.xy)));
    c=mix(vec3(.006,.007,.010),c,smoothstep(.38,.66,r));
    spec=(1.-smoothstep(.03,.24,length(d-normalize(vec3(-.18,.52,.84)))))*.8;
  } else if(uType==3){ // lips
    c*=.9+.2*noise(vec3(vP.x*90.,vP.y*20.,1.));
    spec=pow(max(dot(N,normalize(L+V)),0.),30.)*.4;
  } else if(uType==4){ // baseplate with studs
    if(N.y>.5){vec2 g=vW.xz; vec2 f=fract(g)-.5;
      float r=length(f), aa=fwidth(r)+.001;
      c*=1.+.12*(1.-smoothstep(.24-aa,.24+aa,r))*(.6+f.y*-2.);
      c*=1.-.14*(1.-smoothstep(0.,aa*2.,abs(r-.25)))*smoothstep(-.3,.3,f.y);
      vec2 t=abs(fract(g/4.)-.5)*4.; vec2 w=fwidth(g)+.001;
      c*=1.-.16*max(smoothstep(2.-w.x*1.5,2.,t.x),smoothstep(2.-w.y*1.5,2.,t.y));
    }
  } else if(uType==5){ // soft shadow
    float r=length(vP.xz); o=vec4(0,0,0,uAlpha*(1.-smoothstep(.2,1.,r)));return;
  }
  vec3 lit=c*(.34+.20*hemi+.62*diff);
  if(uType==2) lit=c*(.80+.25*diff);
  if(uType<2||uType==6) lit+=c*pow(1.-max(dot(N,V),0.),3.)*.45;
  o=vec4(lit+spec,1);
}`;
function sh(t,s){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x}
const prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
gl.useProgram(prog);
const U={};['uVP','uM','uShell','uFur','uSwing','uLift','uType','uCam','uCol','uLook','uMouth','uAlpha'].forEach(n=>U[n]=gl.getUniformLocation(prog,n));

/* ---------- world ---------- */
const SIZE=.72, PLATE=110, R=.5;
const GREEN=[.17,.66,.035], IT=[.95,.34,.03];
const ARM=1.13, UP_ARM=1.29*SIZE*ARM, FORE=1.21*SIZE*ARM, REACH=UP_ARM+FORE-.02, HUNCH=.4, SHY=2.43*SIZE-HUNCH, SHX=.64*SIZE, WRIST=.27;
/* [x, z, half width, half height, half depth, colour] */
const blocks=[];
{const C=[[.9,.3,.25],[.2,.5,.9],[.95,.75,.1],[.55,.3,.75],[.2,.7,.55]],add=(x,z,w,h,d,c)=>blocks.push([x,z,w,h,d,C[c%5]]);
for(let i=0;i<6;i++)add(14+i*2.2,6,1.1,.35+i*.4,2,i);
for(let i=0;i<5;i++)add(-14-i*5,-8,1.2,1+i*.5,1.2,i);
for(const x of[-6,6])add(x,20,.6,2.2,6,3);
add(0,-24,9,1.3,.6,0);add(-28,22,3,3.5,3,1);add(30,-26,3,4.5,3,2);
for(let i=0;i<34;i++){const a=i*2.4,r=38+(i*7)%62;add(Math.sin(a)*r,Math.cos(a)*r,1+i%3,.5+i%5*.6,1+(i+1)%3,i)}}
{const m=+localStorage.getItem('rigilla:map')||0,C=[[.45,.27,.12],[.2,.55,.2],[.7,.75,.85],[.9,.5,.2]];
if(m){blocks.length=0;
 if(m===1)for(let i=1;i<45;i++)blocks.push([Math.sin(i*2.4)*(7+i),Math.cos(i*2.4)*(7+i),.9,2+i%4,.9,C[i%2]]);
 else for(let i=0;i<36;i++)blocks.push([Math.sin(i*.55)*(9+i*.8),Math.cos(i*.55)*(9+i*.8),1.8,.3+i%12*.28,1.8,C[2+i%2]])}}
const PADS2=[[8,-8],[-8,10],[25,18],[-30,-25],[0,45]];
const REST_F=1.0, STROKE=.62;
const wrap=a=>((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
const lerp=(a,b,t)=>a+(b-a)*t;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const scl=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const basis=(X,Y,Z,p,s=SIZE)=>new Float32Array([X[0]*s,X[1]*s,X[2]*s,0,Y[0]*s,Y[1]*s,Y[2]*s,0,Z[0]*s,Z[1]*s,Z[2]*s,0,p[0],p[1],p[2],1]);
/* side: -1 left, +1 right.  forward = (sin,cos), right = (-cos,sin) */
const toWorld=(a,side,fwd,y)=>(a.g&&(side*=2,fwd*=2),[a.x-Math.cos(a.yaw)*side+Math.sin(a.yaw)*fwd,y,a.z+Math.sin(a.yaw)*side+Math.cos(a.yaw)*fwd]);
function floorAt(x,z,y){let f=0;for(const[bx,bz,hx,hy,hz]of blocks)if(Math.abs(x-bx)<hx&&Math.abs(z-bz)<hz&&y>=hy*2-.5)f=Math.max(f,hy*2);return f}
/* first surface along a ray: ground or a block */
function raycast(o,d,max){
  let best=max+1,hit=null;
  if(d[1]<-1e-3){const t=-o[1]/d[1];if(t>0&&t<best){best=t;hit={block:null,n:[0,1,0]}}}
  for(const b of blocks){const[bx,bz,hx,hy,hz]=b,mn=[bx-hx,0,bz-hz],mx=[bx+hx,hy*2,bz+hz];let t0=0,t1=best,ax=-1;
    for(let i=0;i<3;i++){const inv=1/(d[i]||1e-9);let a=(mn[i]-o[i])*inv,c=(mx[i]-o[i])*inv;if(a>c)[a,c]=[c,a];if(a>t0){t0=a;ax=i}t1=Math.min(t1,c)}
    if(t0<=t1&&ax>=0&&t0<best){best=t0;const n=[0,0,0];n[ax]=-Math.sign(d[ax]);hit={block:b,n}}}
  if(!hit||best>max)return null;
  hit.p=add(o,scl(d,best));return hit}

/* ---------- actors ---------- */
const mkHand=side=>({side,p:[0,0,0],planted:false,grip:null,want:false,sx:0,sy:0,air:0,vel:0});
const mk=(x,z,col,yaw)=>({x,z,y:0,vx:0,vy:0,vz:0,yaw,head:yaw,pitch:0,col,phase:Math.random()*6,it:false,safe:0,wander:Math.random()*6,lift:0,blink:Math.random()*4,hands:[mkHand(-1),mkHand(1)]});
const player=mk(0,0,GREEN,0);
const BOTDEF=[[-9,-10,[.04,.36,.85],'Blue'],[10,-7,[.46,.11,.72],'Plum'],[3,15,[.85,.66,.03],'Gold'],[-15,4,[.75,.08,.12],'Red']];
const bots=BOTDEF.map(([x,z,c,n])=>{const b=mk(x,z,c,Math.random()*6);b.name=n;b.home=[x,z];return b});
function resetActor(a,x,z){a.x=x;a.z=z;a.y=a.vx=a.vy=a.vz=0;a.it=false;a.safe=0;a.lift=0;a.gone=[];a.stretch=[0,0,0];a.held=a.g=false;
  for(const h of a.hands){h.grip=null;h.want=false;h.planted=false;h.sx=h.sy=0;h.air=0;h.p=toWorld(a,h.side*.62,a===player?REST_F:.5,WRIST)}}

/* ---------- settings + state ---------- */
const touchDev=matchMedia('(pointer:coarse)').matches;
const cfg={sens:1,fov:85,neck:70,grabToggle:true,invert:false,bob:true,mouth:false,gfx:1,mode:0,diff:1};
try{Object.assign(cfg,JSON.parse(localStorage.getItem('rigilla')||'{}'))}catch(e){}
var ITEM={grab:()=>false,holding:()=>false,throw(){},step(){}};
var NET={on:false,list:()=>[],tags(){}},wear=()=>{};
const save=()=>{try{localStorage.setItem(window.ACC?'rigilla:'+ACC:'rigilla',JSON.stringify(cfg))}catch(e){}};
const MODES=['Classic','Infection','Free roam'],DIFFS=['Easy','Normal','Hard'],GFX=['Low','Medium','High'];
let state='menu',third=false,auto=false,autoPhase=0,beat=0,time=0,msgT=0,orbit=0,ready=false;
let round={t:0,safe:0,tags:0};
const keys={},sticks=[{el:$('sL'),x:0,y:0,id:null},{el:$('sR'),x:0,y:0,id:null}];
function say(t,s=1.8){$('msg').textContent=t;msgT=s}

/* ---------- menu ---------- */
function labels(){
  $('bMode').textContent='Mode: '+MODES[cfg.mode];$('bDiff').textContent='Bots: '+DIFFS[cfg.diff];
  $('oGrab').textContent=cfg.grabToggle?'Tap on/off':'Hold';$('oInv').textContent=cfg.invert?'On':'Off';
  $('oBob').textContent=cfg.bob?'On':'Off';$('oMouth').textContent=cfg.mouth?'Lips':'Line';$('oGfx').textContent=GFX[cfg.gfx];
  $('rSens').value=cfg.sens;$('rFov').value=cfg.fov;$('rNeck').value=cfg.neck}
function page(id){for(const p of $('menu').children)p.classList.toggle('hide',p.id!==id)}
function setState(s){
  state=s;const playing=s==='play',paused=s==='pause';
  $('hud').classList.toggle('hide',!playing);$('menu').classList.toggle('hide',playing||s==='model');
  $('bResume').classList.toggle('hide',!paused);$('bQuit').classList.toggle('hide',!paused);
  $('bStart').textContent=paused?'Restart round':'Play';$('bModel').classList.toggle('hide',paused);
  sticks.forEach(release);for(const k in keys)keys[k]=0;
  if(!playing){climbHeld=false;if(charge>=0){charge=-1;$('bJump').textContent='⤒ Jump'}
    if(s==='menu'){if(hold&&hold.t)hold.t.held=false;hold={t:null};loose=[];drops=[]}page('pMain');if(document.pointerLockElement)document.exitPointerLock();$('msg').textContent=''}}
function startRound(){
  resetActor(player,0,0);player.yaw=player.head=0;player.pitch=-.5;
  bots.forEach(b=>resetActor(b,...b.home));hold={t:null};loose=[];drops=[];
  if(cfg.mode<2&&cfg.role===0){bots[0].it=true;bots[0].safe=4}
  if(cfg.role===1){bots[3].g=bots[3].it=true;bots[3].safe=4}
  player.g=cfg.role===2;player.mon=cfg.role>2?cfg.role-3:undefined;player.it=player.g||cfg.role>2;if(player.mon!==undefined)third=true;else third=false;score=0;rush=0;bananas=spots();
  document.querySelectorAll('.gr').forEach(e=>e.classList.toggle('hide',!player.g));
  round={t:0,safe:0,tags:0};setAuto(false);syncGrab();setState('play');
  say(cfg.mode===2?'Free roam — go climb!':'Grab stuff and throw it!',2.6);}
$('bStart').onclick=startRound;
$('bResume').onclick=()=>setState('play');
$('bQuit').onclick=()=>{bots.forEach(b=>resetActor(b,...b.home));resetActor(player,0,0);player.yaw=player.head=0;player.pitch=0;setState('menu')};
$('bModel').onclick=()=>{setState('model');say('Tap to go back',2.5)};
$('bMode').onclick=()=>{cfg.mode=(cfg.mode+1)%3;labels();save()};
$('bDiff').onclick=()=>{cfg.diff=(cfg.diff+1)%3;labels();save()};
for(const b of document.querySelectorAll('[data-go]'))b.onclick=()=>page(b.dataset.go);
for(const[id,k]of[['rSens','sens'],['rFov','fov'],['rNeck','neck']])$(id).oninput=e=>{cfg[k]=+e.target.value;save()};
for(const[id,k]of[['oGrab','grabToggle'],['oInv','invert'],['oBob','bob'],['oMouth','mouth']])$(id).onclick=()=>{cfg[k]=!cfg[k];labels();save()};
$('oGfx').onclick=()=>{cfg.gfx=(cfg.gfx+1)%3;quality=1;labels();save()};

/* ---------- actions ---------- */
const lookDir=()=>[Math.sin(player.head)*Math.cos(player.pitch),Math.sin(player.pitch),Math.cos(player.head)*Math.cos(player.pitch)];
const eyePos=()=>[player.x+Math.sin(player.head)*.45,player.y+((3.22*SIZE)-HUNCH)*(player.g?1.9:player.mon===1?3.6:1)+(cfg.bob?player.lift:0),player.z+Math.cos(player.head)*.45];
function syncGrab(){const[L,Rr]=player.hands;$('bGL').classList.toggle('on',L.want);$('bGR').classList.toggle('on',Rr.want);$('bGrab').classList.toggle('on',L.want&&Rr.want)}
function setGrab(i,on){
  const a=player,h=a.hands[i];if(on===h.want)return;h.want=on;
  if(ITEM.grab(i,on)){syncGrab();return}
  if(!on){if(h.grip){h.grip=null;h.planted=false}syncGrab();return}
  const d=lookDir(),o=eyePos(),right=[-Math.cos(a.head),0,Math.sin(a.head)];
  const hit=raycast(add(o,scl(right,h.side*.5)),d,2.5)||raycast(toWorld(a,h.side*SHX,0,a.y+SHY),d,REACH+.3);
  if(hit){h.grip=hit;h.p=add(hit.p,scl(hit.n,.14));h.planted=true;if(hit.block){a.vx*=.2;a.vz*=.2;a.vy=0}}
  else say('Nothing in reach',.9);
  syncGrab()}
function grabBoth(on){setGrab(0,on);setGrab(1,on)}
function jump(p=0){
  const a=player,held=a.hands.some(h=>h.grip&&h.grip.block);
  if(!held&&a.y>floorAt(a.x,a.z,a.y)+.05)return;
  for(const i of[0,1])setGrab(i,false);
  a.vy=9.2+9*(typeof p==="number"?p:0);a.vx+=Math.sin(a.head)*2.5;a.vz+=Math.cos(a.head)*2.5}
function setAuto(v){auto=v;$('bAuto').classList.toggle('on',v)}
const press=(id,down,up)=>{const el=$(id);
  el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);down()});
  if(up)for(const t of['pointerup','pointercancel'])el.addEventListener(t,up)};
for(const[id,i]of[['bGL',0],['bGR',1]])press(id,()=>setGrab(i,cfg.grabToggle?!player.hands[i].want:true),()=>{if(!cfg.grabToggle)setGrab(i,false)});
press('bGrab',()=>grabBoth(cfg.grabToggle?!(player.hands[0].want&&player.hands[1].want):true),()=>{if(!cfg.grabToggle)grabBoth(false)});
press('bAuto',()=>setAuto(!auto));
press('bJump',()=>{charge=0},()=>{if(charge>=0){jump(charge<.15?0:charge);charge=-1;$('bJump').textContent='⤒ Jump'}});
press('bBeat',()=>{if(beat<=0)beat=1.6});
press('bCenter',()=>{player.head=player.yaw;player.pitch=-.5});
press('bView',()=>{third=!third;$('bView').classList.toggle('on',third)});
press('bMenu',()=>setState('pause'));

/* ---------- input ---------- */
function look(dx,dy){
  const s=.0055*cfg.sens;
  player.head-=dx*s;
  player.pitch=clamp(player.pitch+(cfg.invert?dy:-dy)*s,-1.35,1.25)}
addEventListener('keydown',e=>{
  if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();
  keys[e.code]=1;if(e.repeat)return;
  if(e.code==='Escape'){if(state==='play')setState('pause');else if(state==='pause')setState('play');else if(state==='model')setState('menu');return}
  if(e.code==='KeyM'){cfg.mouth=!cfg.mouth;labels();save()}
  if(state!=='play')return;
  const h=player.hands;
  if(e.code==='KeyQ')setGrab(0,cfg.grabToggle?!h[0].want:true);
  if(e.code==='KeyE')setGrab(1,cfg.grabToggle?!h[1].want:true);
  if(e.code==='KeyF')grabBoth(cfg.grabToggle?!(h[0].want&&h[1].want):true);
  if(e.code==='Space')jump();
  if(e.code==='KeyR')setAuto(!auto);
  if(e.code==='KeyB'&&beat<=0)beat=1.6;
  if(e.code==='KeyV')$('bView').dispatchEvent(new PointerEvent('pointerdown',{pointerId:1}));
  if(e.code==='KeyC'){player.head=player.yaw;player.pitch=-.5}
});
addEventListener('keyup',e=>{keys[e.code]=0;if(state==='play'&&!cfg.grabToggle){if(e.code==='KeyQ')setGrab(0,false);if(e.code==='KeyE')setGrab(1,false);if(e.code==='KeyF')grabBoth(false)}});
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;sticks.forEach(release)});
const ptr=new Map();
canvas.addEventListener('pointerdown',e=>{
  if(state==='play'&&e.pointerType==='mouse'&&canvas.requestPointerLock){try{const p=canvas.requestPointerLock();if(p)p.catch(()=>{})}catch(x){}}
  ptr.set(e.pointerId,[e.clientX,e.clientY,0]);canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p||document.pointerLockElement)return;
  const dx=e.clientX-p[0],dy=e.clientY-p[1];p[2]+=Math.abs(dx)+Math.abs(dy);p[0]=e.clientX;p[1]=e.clientY;
  if(state==='play')look(dx,dy);else if(state==='model')orbit-=dx*.01});
addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas&&state==='play')look(e.movementX*.6,e.movementY*.6)});
canvas.addEventListener('pointerup',e=>{const p=ptr.get(e.pointerId);ptr.delete(e.pointerId);if(state==='model'&&p&&p[2]<6)setState('menu')});
canvas.addEventListener('pointercancel',e=>ptr.delete(e.pointerId));
function setStick(k,x,y){const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}k.x=x;k.y=y;k.el.firstElementChild.style.transform=`translate(${x*40}px,${y*40}px)`}
function release(k){k.id=null;setStick(k,0,0)}
function drag(k,e){const r=k.el.getBoundingClientRect();setStick(k,(e.clientX-r.left-r.width/2)/50,(e.clientY-r.top-r.height/2)/50)}
for(const k of sticks){
  k.el.addEventListener('pointerdown',e=>{e.preventDefault();k.id=e.pointerId;k.el.setPointerCapture(e.pointerId);drag(k,e)});
  k.el.addEventListener('pointermove',e=>{if(e.pointerId===k.id)drag(k,e)});
  for(const t of['pointerup','pointercancel','lostpointercapture'])k.el.addEventListener(t,e=>{if(e.pointerId===k.id)release(k)});
}

/* ---------- landscape + fullscreen gate ---------- */
const root=document.documentElement;
const reqFull=root.requestFullscreen||root.webkitRequestFullscreen;
let fullBlocked=!reqFull||!(document.fullscreenEnabled||document.webkitFullscreenEnabled),gated=false;
function checkGate(){
  const portrait=innerHeight>innerWidth,full=document.fullscreenElement||document.webkitFullscreenElement;
  const need=touchDev&&(portrait||(!full&&!fullBlocked));
  if(need&&!gated)sticks.forEach(release);
  gated=need;$('gate').style.display=need?'flex':'none';
  $('gateText').textContent=portrait?'Turn your phone sideways':'Best played fullscreen';
  $('bFull').style.display=$('bSkip').style.display=!portrait&&!full&&!fullBlocked?'':'none';
}
$('bFull').onclick=async()=>{
  try{await reqFull.call(root,{navigationUI:'hide'})}catch(e){fullBlocked=true}
  try{await screen.orientation.lock('landscape')}catch(e){}
  checkGate()};
$('bSkip').onclick=()=>{fullBlocked=true;checkGate()};
for(const t of['resize','orientationchange'])addEventListener(t,checkGate);
for(const t of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(t,checkGate);

/* ---------- player: hand-driven locomotion ---------- */
function surface(p){for(const b of blocks){const[x,z,hx,hy,hz]=b;if(Math.abs(p[0]-x)<hx+.35&&Math.abs(p[2]-z)<hz+.35&&p[1]<hy*2+.3&&p[1]>-.1)return b}}
function playerStep(dt){
  const a=player,m=a.g?2:1,floor=floorAt(a.x,a.z,a.y),grounded=a.y<=floor+.12,gain=(cfg.spd||1.3)*(rush>0?1.3:1)*(a.g?1.15:1);
  if(beat>0)beat-=dt;
  let mx=0,mz=0,my=0,n=0,wall=null;
  if(!hold.t)a.hands.forEach((h,i)=>{
    const k=sticks[i];let tx=k.x,ty=-k.y,held=k.id!==null;
    const up=keys[i?'ArrowUp':'KeyW'],dn=keys[i?'ArrowDown':'KeyS'],lf=keys[i?'ArrowLeft':'KeyA'],rt=keys[i?'ArrowRight':'KeyD'];
    if(up||dn||lf||rt){tx=(rt?1:0)-(lf?1:0);ty=(up?1:0)-(dn?1:0);held=true}
    const ox=h.sx,oy=h.sy,r=Math.min(1,dt*22);h.sx+=(tx-h.sx)*r;h.sy+=(ty-h.sy)*r;
    const dx=h.sx-ox,dy=h.sy-oy;
    const want=toWorld(a,h.side*.75+h.sx*.7,1.15+Math.min(0,h.sy)*.45,a.y+Math.max(WRIST,SHY-.15+h.sy*1.7)*m);
    if(h.grip&&!held&&!climbHeld)h.grip=null;
    if(!h.grip&&held){const b=surface(want);if(b){h.grip={block:b,p:want,n:[0,0,1]};h.p=want;a.vx*=.2;a.vz*=.2;a.vy=0;if(navigator.vibrate)navigator.vibrate(12)}}
    const onFloor=!h.grip&&held&&a.y<=floor+.35&&h.sy<-.25;
    if(h.grip||onFloor){
      if(onFloor){const k=Math.min(1,dt*18);h.p=[lerp(h.p[0],want[0],h.planted?0:k),lerp(h.p[1],floor+WRIST,k),lerp(h.p[2],want[2],h.planted?0:k)]}
      h.planted=true;n++;
      const side=-dx*2.4,fwd=h.grip?0:-dy*3.4;
      if(!h.grip&&dy<-.12&&a.vy<=0&&grounded)a.vy=Math.min(7,-dy*30);
      mx+=-Math.cos(a.yaw)*side+Math.sin(a.yaw)*fwd;mz+=Math.sin(a.yaw)*side+Math.cos(a.yaw)*fwd;
      if(h.grip){wall=h.grip.block;my-=dy*2.6}
    }else{h.planted=false;h.p=h.p.map((v,j)=>lerp(v,want[j],Math.min(1,dt*25)))}
  });
  if(wall){
    const top=wall[3]*2;a.vx=a.vz=a.vy=0;a.x+=mx*gain;a.z+=mz*gain;a.y=Math.max(floor,a.y+my*gain);
    if(a.y>top-1.3&&my>0){const l=Math.hypot(wall[0]-a.x,wall[1]-a.z)||1;for(const h of a.hands)h.grip=null;
      a.vy=Math.sqrt(48*Math.max(.4,top-a.y+.6));a.vx=(wall[0]-a.x)/l*4;a.vz=(wall[1]-a.z)/l*4}
    physics(a,dt,false);
  }else{
    const push=Math.hypot(mx,mz);
    if(push>.004){const vx=mx/dt*gain,vz=mz/dt*gain;a.vx=lerp(a.vx,vx,.5);a.vz=lerp(a.vz,vz,.5);
      const sp=Math.hypot(a.vx,a.vz);if(grounded&&sp>7&&a.vy<=0)a.vy=Math.min(5.5,sp*.4)}
    else{const d=Math.exp(-(grounded?(n?9:2.2):.05)*dt);a.vx*=d;a.vz*=d}
    const sp=Math.hypot(a.vx,a.vz);if(sp>17){a.vx*=17/sp;a.vz*=17/sp}
    physics(a,dt,true);
  }
  const d=wrap(a.head-a.yaw),lim=cfg.neck*Math.PI/180;
  if(Math.abs(d)>lim)a.yaw+=d-Math.sign(d)*lim;else if(Math.hypot(a.vx,a.vz)>1)a.yaw+=d*Math.min(1,dt*3);a.lift=0;
}
function physics(a,dt,gravity=true){
  a.x+=a.vx*dt;a.z+=a.vz*dt;
  if(gravity){a.vy-=24*dt;a.y+=a.vy*dt}
  let floor=0;
  for(const[bx,bz,hx,hy,hz]of blocks){const top=hy*2,px=a.x-bx,pz=a.z-bz,ox=hx+R-Math.abs(px),oz=hz+R-Math.abs(pz);
    if(ox>0&&oz>0){if(a.y>=top-.35)floor=Math.max(floor,top);else if(ox<oz)a.x+=(Math.sign(px)||1)*ox;else a.z+=(Math.sign(pz)||1)*oz}}
  if(a.y<=floor){a.y=floor;a.vy=0}
  a.x=clamp(a.x,-PLATE+1,PLATE-1);a.z=clamp(a.z,-PLATE+1,PLATE-1);
}

/* ---------- bots ---------- */
function blocked(x,z,y){return Math.abs(x)>PLATE-2||Math.abs(z)>PLATE-2||blocks.find(([bx,bz,hx,hy,hz])=>hy*2>y+.4&&Math.abs(x-bx)<hx+.7&&Math.abs(z-bz)<hz+.7)}
function botStep(b,dt,all){
  b.wander+=dt;b.think=(b.think||0)-dt;
  const d=a=>Math.hypot(a.x-b.x,a.z-b.z),others=all.filter(a=>a!==b&&!a.held);
  const foe=others.filter(a=>a.it!==b.it).sort((p,q)=>d(p)-d(q))[0];
  if(b.think<=0){b.think=.12;
    let gx=Math.sin(b.wander*.4),gz=Math.cos(b.wander*.31);
    if(foe&&(b.it||d(foe)<22)){const lead=Math.min(1,d(foe)/9),fx=foe.x+foe.vx*lead-b.x,fz=foe.z+foe.vz*lead-b.z,l=Math.hypot(fx,fz)||1,sg=b.it?1:-1;gx=fx/l*sg;gz=fz/l*sg}
    let best=-1e9;
    for(let i=0;i<24;i++){const a=i/24*Math.PI*2,x=Math.sin(a),z=Math.cos(a);let sc=x*gx+z*gz+(x*(b.dx||0)+z*(b.dz||0))*.35;
      for(const r of[1.5,3,5])if(blocked(b.x+x*r,b.z+z*r,b.y)){sc-=3/r;break}
      if(!b.it){const nx=b.x+x*6,nz=b.z+z*6;sc-=Math.max(0,Math.hypot(nx,nz)-PLATE*.7)*.25;if(foe&&d(foe)<6)sc+=Math.sin(b.wander*5)*(x*gz-z*gx)*.6}
      if(sc>best){best=sc;b.dx=x;b.dz=z}}}
  const wall=blocked(b.x+b.dx*1.3,b.z+b.dz*1.3,b.y);
  if(wall&&wall.length&&b.vy===0&&wall[3]*2-b.y<3.4)b.vy=Math.sqrt(48*(wall[3]*2-b.y+.7));
  else if(foe&&b.vy===0&&d(foe)<4&&(b.it?foe.y>b.y+.8:Math.random()<dt*2))b.vy=b.it?11:8;
  if(b.g&&wall&&wall.length&&b.y<wall[3]*2)b.vy=Math.max(b.vy,8);
  const v=(b.safe>0&&b.it)?0:(b.g?12.5:b.it?7.6:7)*[.75,1,1.18][cfg.diff];
  b.vx=lerp(b.vx,b.dx*v,Math.min(1,dt*9));b.vz=lerp(b.vz,b.dz*v,Math.min(1,dt*9));
  if(v)b.yaw+=wrap(Math.atan2(b.dx,b.dz)-b.yaw)*Math.min(1,dt*10);
  const look=foe?clamp(wrap(Math.atan2(foe.x-b.x,foe.z-b.z)-b.yaw),-1.3,1.3):0;
  b.head=b.yaw+lerp(wrap(b.head-b.yaw),look,Math.min(1,dt*8));b.pitch=0;
  physics(b,dt);gait(b,dt);
}
function gait(b,dt){
  const sp=Math.hypot(b.vx,b.vz),run=Math.min(1,sp/2),air=b.vy!==0;
  b.phase+=sp*dt*2.5;
  b.hands.forEach((h,i)=>{
    const p=b.phase+i*Math.PI,f=.6+Math.cos(p)*.55*run,up=Math.max(0,-Math.sin(p))*.4*run;
    const t=toWorld(b,h.side*.62,f,b.y+WRIST+up+(air?.7:0));
    h.planted=!air&&up<.02;
    h.p=h.p.map((v,j)=>lerp(v,t[j],.6));
  });
  b.lift=air?0:(Math.abs(Math.sin(b.phase))*.12-.07)*run+Math.sin(time*2+b.wander)*.012;
}

/* ---------- rules ---------- */
const active=()=>[player,...(NET.on?NET.list():bots)];
function tags(all){
  if(inLobby)return;
  const g=all.find(a=>a.g);
  if(g){for(const o of all)if(o!==g&&o!==player&&!o.held&&g!==player&&g.safe<=0&&Math.hypot(g.x-o.x,g.z-o.z)<2.4&&Math.abs(g.y-o.y)<3){g.safe=1.5;chat('Grinner',' caught '+o.name+'!');chat(o.name,'NOOO it got me');o.x=(Math.random()-.5)*60;o.z=(Math.random()-.5)*60}
  if(g!==player&&g.safe<=0&&Math.hypot(g.x-player.x,g.z-player.z)<1.6&&Math.abs(g.y-player.y)<2){say('The Grinner got you!');player.x=-g.x;player.z=-g.z;g.safe=3}return}
  if(NET.on)return;
  for(const it of all.filter(a=>a.it&&a.safe<=0))for(const a of all){
    if(a.it||a.safe>0)continue;
    const near=(p,r)=>Math.hypot(p[0]-a.x,p[2]-a.z)<r&&p[1]>a.y-.3&&p[1]<a.y+2.6;
    if(!(it.hands.some(h=>near(h.p,.75))||(Math.hypot(it.x-a.x,it.z-a.z)<1.2&&Math.abs(it.y-a.y)<1.4)))continue;
    a.it=true;a.safe=1.5;
    if(cfg.mode===0){it.it=false;it.safe=1.5}
    if(it===player){round.tags++;say('Tag! You got '+a.name)}
    else if(a===player){say(it.name+' tagged you!');if(navigator.vibrate)navigator.vibrate(120)}
    else say(it.name+' tagged '+a.name,1.2);
    if(cfg.mode===1&&all.every(x=>x.it)){say('All infected in '+clock(round.t)+'!',3.5);
      all.forEach(x=>{x.it=false;x.safe=0});const n=bots[Math.floor(Math.random()*bots.length)];n.it=true;n.safe=4;round.t=round.safe=0}
    return}
}
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function update(dt){
  time+=dt;
  if(msgT>0&&(msgT-=dt)<=0)$('msg').textContent='';
  if(state==='pause')return;
  if(state!=='play'){gait(player,dt);player.vx=player.vz=0;bots.forEach(b=>gait(b,dt));return}
  const all=active();
  playerStep(dt);
  for(const b of NET.on?[]:bots)if(!b.held&&!b.gone.some(Boolean))botStep(b,dt,all);
  if(inLobby&&Math.hypot(player.x,player.z+43)<1.8)leaveLobby();
  grinStep(dt);funStep(dt);
  for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const a=all[i],b=all[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
    if(!a.held&&!b.held&&d>0&&d<.95&&Math.abs(a.y-b.y)<1.4){const p=(.95-d)/d*.5;a.x-=dx*p;a.z-=dz*p;b.x+=dx*p;b.z+=dz*p}}
  for(const a of all)a.safe=Math.max(0,a.safe-dt);
  round.t+=dt;if(!player.it)round.safe+=dt;
  tags(all);
}

/* ---------- drawing ---------- */
let torsoM,headM,lips,eyeMesh,cube,disc,upperM,foreM,handOpen,handFist;
function draw(mesh,M,type,col,shell=0,fur=0){
  gl.uniformMatrix4fv(U.uM,false,G?mul(G,M):M);gl.uniform1i(U.uType,type);gl.uniform3fv(U.uCol,col);
  gl.uniform1f(U.uShell,shell);gl.uniform1f(U.uFur,fur);gl.bindVertexArray(mesh.vao);gl.drawElements(gl.TRIANGLES,mesh.n,gl.UNSIGNED_INT,0)}
let quality=1;
/* two-bone inverse kinematics: shoulder -> elbow -> wrist */
function solveArm(s,t,pole){
  let d=sub(t,s),l=Math.hypot(...d)||.001;const n=scl(d,1/l);
  l=clamp(l,.35,REACH*AL);
  const u=UP_ARM*AL,f=FORE*AL,x=(u*u-f*f+l*l)/(2*l),h=Math.sqrt(Math.max(0,u*u-x*x));
  const p=norm(sub(pole,scl(n,dot(pole,n))));
  return{e:add(add(s,scl(n,x)),scl(p,h)),w:add(s,scl(n,l))}}
function limb(from,to,hint){
  const Y=norm(sub(from,to)),Z=norm(sub(hint,scl(Y,dot(hint,Y)))),X=cross(Y,Z);
  return basis(X,scl(Y,ARM*AL),Z,from)}
function gorilla(a,shells,fp){
  if(a.mon!==undefined){if(!fp)monster(a.mon,a.x,a.y,a.z,a.yaw);return}
  const col=a.g?[.27,.24,.31]:a.it?IT:a.col,fwd=[Math.sin(a.yaw),0,Math.cos(a.yaw)],right=[-Math.cos(a.yaw),0,Math.sin(a.yaw)];
  const y=a.y+a.lift;shells=0;
  const TF=k=>Object.assign({x:0,y:0,s:k==='head'?1.15:k==='eyes'?1.3:1,t:1},(a.look&&a.look.t||{})[k]);
  const th=TF('head'),te=TF('eyes'),tc=TF('cheeks'),tt=TF('torso'),ta=TF('arms'),talk=a.talk||0;
  a.sh=a.sh===undefined?a.head:a.sh+wrap(a.head-a.sh)*.25;const tilt=clamp(wrap(a.head-a.sh)*.5,-.3,.3);const LK=a.look||{},pc=k=>a.it?IT:(LK[k]||a.col);
  G=a.g?new Float32Array([2,0,0,0,0,2,0,0,0,0,2,0,-a.x,-a.y,-a.z,1]):null;
  gl.uniform2f(U.uSwing,0,0);gl.uniform2f(U.uLift,0,0);
  const M=mul(modelMat(a.x,y-HUNCH,a.z,a.yaw,SIZE),new Float32Array([tt.s,0,0,0,0,tt.s*tt.t,0,0,0,0,tt.s,0,tt.x,1.9*(1-tt.s*tt.t)+tt.y,0,1]));
  for(let i=0;i<=shells;i++){const t=0;draw(a.g?gTorso:torsoM,M,a.g?6:0,pc('torso'),t,.042)}
  for(const h of a.hands){
    const k=h.side<0?0:1;if(a.gone[k]){stump(toWorld({x:a.x,z:a.z,yaw:a.yaw},h.side*SHX,0,y+SHY),.2);continue}
    const s=toWorld({x:a.x,z:a.z,yaw:a.yaw},h.side*(SHX+.18+ta.x),0,y+SHY+ta.y);
    AL=ta.t;
    const tp=a.g?[(h.p[0]+a.x)/2,(h.p[1]+a.y)/2,(h.p[2]+a.z)/2]:h.p;
    const pole=add(add(scl(fwd,-1),scl(right,h.side*.8)),[0,.15,0]);
    const{e,w}=solveArm(s,tp,pole);
    const thick=at([0,0,0],ta.s,1,ta.s),U1=mul(limb(s,e,fwd),thick),U2=mul(limb(e,w,fwd),thick);
    for(let i=0;i<=shells;i++){const t=0;draw(a.g?gUpper:upperM,U1,6,pc('arms'),t,.042);draw(a.g?gFore:foreM,U2,6,pc('arms'),t,.036)}
    let Z=fwd;if(h.grip&&h.grip.n[1]===0)Z=scl(h.grip.n,-1);
    const Y=norm(add([0,1,0],scl(norm(sub(e,w)),.35))),Zo=norm(sub(Z,scl(Y,dot(Z,Y))));
    const closed=h.want||(h.planted&&!h.grip);
    if(!a.g)fingers(h,closed,basis(cross(Y,Zo),Y,Zo,w,SIZE*ta.s));else draw(gHand,basis(cross(Y,Zo),Y,Zo,w,SIZE*ta.s),a.g?6:7,a.g?col:[.3,.29,.31]);
  }
  AL=1;if(a.gone[2])stump([a.x,y-HUNCH+2.8*SIZE,a.z],.22);
  if(fp||a.gone[2]){G=null;return}
  // head: turns and tilts on the neck, independent of the body
  const cy=Math.cos(a.sh),sy=Math.sin(a.sh),p=a.pitch*.8,cp=Math.cos(p),sp=Math.sin(p);
  const X=[cy,0,-sy],Y=[-sy*sp,cp,-cy*sp],Z=[sy*cp,sp,cy*cp];
  const neck=[a.x+fwd[0]*.04,y-HUNCH+2.82*SIZE,a.z+fwd[2]*.04];
  const C=add(add(neck,scl(Y,(.34+th.y+.45*(th.s*th.t-1))*SIZE)),scl(Z,(.05+th.x)*SIZE));
  const Xr=add(scl(X,Math.cos(tilt)),scl(Y,Math.sin(tilt))),Yr=add(scl(Y,Math.cos(tilt)),scl(X,-Math.sin(tilt)));
  const H=basis(Xr,scl(Yr,th.t),Z,C,SIZE*1.08*th.s);
  if(a.stretch[2]>0){draw(upperM,limb(C,neck,Z),6,col);veins(neck,C,a.stretch[2])}
  gl.uniform1f(U.uMouth,cfg.mouth?1:0);
  for(let i=0;i<=shells;i++){const t=0;draw(headM,H,1,pc('head'),t,.038)}
  const blink=((time+a.blink)%4.2)<.12?.12:1;
  const wow=a.y>2.2,mad=a.it,joy=!mad&&!wow&&(a.vx*a.vx+a.vz*a.vz>30||(time+a.blink*3)%11<2.5),E=te.s*(1+talk*.25+(wow?.18:0)),B=(x,y,z,w,h,d,c)=>draw(ballM,mul(H,at([x,y,z],w,h,d)),7,c);
  for(const sd of[-1,1]){const ex=sd*(.2+te.x),ey=.01+te.y;
    B(ex,ey,.43,.66*E,.8*E*te.t*blink,.55,LK.eyes||[.02,.015,.03]);
    B(ex-.03*E+Math.sin(time*.7+a.blink)*.025,ey+.045*E,.515,.22*E,.23*E*blink,.1,[2.5,2.5,2.5]);
    B(ex+.035*E,ey-.04*E,.515,.1*E,.1*E*blink,.1,[2.5,2.5,2.5]);
    B(sd*(.31+tc.x),-.17+tc.y,.455,.65*tc.s,.38*tc.s*tc.t,.25,LK.cheeks||[1,.38,.5]);
    for(const q of[-1,0,1])B(ex+q*.055*sd,ey+.17*E+talk*.07+(wow?.07:0)+(mad?q*.04:joy?.02-q*q*.02:0),.5,.42,.12,.18,[.03,.02,.02]);
    B(sd*.07,.56,0,.22,.9,.22,pc('head'))}
  B(0,.62,.03,.2,1.1,.2,pc('head'));
  if(talk>.05){B(0,-.34,.52,.9+talk*.3,.15+talk*.9,.3,[.12,0,.02]);B(0,-.36-talk*.05,.55,.55,.1+talk*.3,.25,[1,.35,.45])}
  else if(wow)B(0,-.36,.54,.5,.55,.22,[.12,0,.02]);
  else if(joy)for(let q=-3;q<=3;q++)B(q*.042,-.37+q*q*.007,.545-q*q*.003,.3,.22,.18,[.12,0,.02]);
  else if(mad)for(let q=-3;q<=3;q++)B(q*.042,-.34-q*q*.006,.545-q*q*.003,.3,.22,.18,[.12,0,.02]);
  else if((time+a.blink)%9<1.2)B(.04,-.37,.53,.4,.5,.2,[1,.35,.45]);
  wear(a,H,M);
  if(cfg.mouth)draw(lips,H,3,[.62,.19,.22]);
  G=null;
}
let lastW=0,lastH=0;
function render(){
  const dpr=Math.min(devicePixelRatio||1,cfg.sharp===false?1.25:2)*quality*[.6,.8,1][cfg.gfx];
  const w=Math.round(innerWidth*dpr),h=Math.round(innerHeight*dpr);
  if(w!==lastW||h!==lastH){canvas.width=lastW=w;canvas.height=lastH=h}
  gl.viewport(0,0,w,h);gl.clearColor(...[[.62,.81,.96],[.98,.6,.4],[.05,.07,.18]][cfg.sky||0],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const asp=w/h,inGame=state==='play'||state==='pause',fp=inGame&&!third;
  let cam,tgt,fov;
  if(fp){cam=eyePos();tgt=add(cam,lookDir());fov=2*Math.atan(Math.tan(cfg.fov*Math.PI/360)/Math.max(1,asp*.55))}
  else if(inGame){fov=.85;const d=lookDir();const cx=cfg.cx||0;tgt=[player.x-Math.cos(player.head)*cx,player.y+2+(cfg.cy||0),player.z+Math.sin(player.head)*cx];
    const hit=raycast(tgt,scl(d,-1),cfg.cd||7);const dist=hit?Math.max(1,Math.hypot(...sub(hit.p,tgt))-.3):cfg.cd||7;
    cam=sub(tgt,scl(d,dist));cam[1]=Math.max(.3,cam[1])}
  else{fov=.75;const yaw=player.yaw+orbit+(state==='menu'?Math.sin(time*.4)*.5:0),d=9*Math.max(1,.8/asp);
    const shift=state==='menu'&&asp>1.2?2.1:0;
    tgt=[player.x+Math.cos(yaw)*shift,1.45,player.z-Math.sin(yaw)*shift];
    cam=[tgt[0]+Math.sin(yaw)*d,2.3,tgt[2]+Math.cos(yaw)*d]}
  if(inGame&&hold.t&&!third){const x=Math.sin(player.head),z=Math.cos(player.head);fov=1.25;
    cam=[player.x-x*1.3,player.y+4.6,player.z-z*1.3];tgt=[player.x+x*2,player.y+2.2,player.z+z*2]}
  cam=cam.map((v,i)=>v+Math.sin(time*(53+i*17))*(cfg.shake?shake:0));
  gl.uniformMatrix4fv(U.uVP,false,window.VP=mul(persp(fov,asp,.06,200),lookAt(cam,tgt)));
  gl.uniform3fv(U.uCam,cam);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
  draw(cube.plate,modelMat(0,-.6,0,0),4,[.36,.55,.3]);
  blocks.forEach(([x,z,hx,hy,hz,c],i)=>draw(cube.blocks[i],modelMat(x,hy,z,0),4,c));
  const all=active();
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  const shadow=(x,z,y,s,al)=>{const f=floorAt(x,z,y);const S=new Float32Array([s,0,0,0,0,1,0,0,0,0,s,0,x,f+.012,z,1]);
    gl.uniform1f(U.uAlpha,al/(1+Math.max(0,y-f)*.6));draw(disc,S,5,GREEN)};
  for(const a of all){shadow(a.x,a.z,a.y,1.2,.34);for(const hd of a.hands)shadow(hd.p[0],hd.p[2],hd.p[1],.32,.4)}
  gl.depthMask(true);gl.disable(gl.BLEND);
  const base=(touchDev?.7:1)*quality*[.5,.75,1][cfg.gfx];
  for(const a of all){
    const own=a===player,near=Math.hypot(a.x-cam[0],a.z-cam[2])<9;
    gorilla(a,0,own&&fp);
  }
  drawLoose();
}
/* ---------- HUD ---------- */
const map=$('map').getContext('2d');let hudT=0;
function hud(){
  if(state!=='play')return;
  const reach=player.hands.some(h=>h.grip)||raycast(eyePos(),lookDir(),2.5);
  $('dot').classList.toggle('reach',!!reach);
  if(++hudT%4)return;
  const free=cfg.mode===2;
  $('status').classList.toggle('it',player.it);
  $('role').textContent=player.g?(hold.t?'Pull!':'Hunt them'):free?'Free roam':player.it?"You're IT!":'Run!';
  const left=bots.filter(b=>!b.it).length+(player.it?0:1);
  $('stats').textContent=clock(round.t)+(free?'':cfg.mode===1?' · '+left+' survivors':' · safe '+clock(round.safe))+(free?'':' · tags '+round.tags);
  const m=208,half=m/2,k=4.6,c=Math.cos(player.head),s=Math.sin(player.head);
  const pt=(x,z)=>{const dx=x-player.x,dz=z-player.z;return[half+(-c*dx+s*dz)*k,half-(s*dx+c*dz)*k]};
  map.clearRect(0,0,m,m);map.save();map.beginPath();map.arc(half,half,half,0,7);map.clip();
  const poly=(q,f)=>{map.beginPath();q.forEach(([x,z],i)=>{const[u,v]=pt(x,z);i?map.lineTo(u,v):map.moveTo(u,v)});map.closePath();map.fillStyle=f;map.fill()};
  poly([[-PLATE,-PLATE],[PLATE,-PLATE],[PLATE,PLATE],[-PLATE,PLATE]],'#2f6b2599');
  for(const[x,z,hx,,hz]of blocks)poly([[x-hx,z-hz],[x+hx,z-hz],[x+hx,z+hz],[x-hx,z+hz]],'#d9c7a5');
  for(const b of []){const[u,v]=pt(b.x,b.z);map.beginPath();map.arc(u,v,9,0,7);map.fillStyle='rgb('+(b.it?IT:b.col).map(n=>Math.min(255,n*300)|0)+')';map.fill();map.lineWidth=b.it?4:2;map.strokeStyle='#fff';map.stroke()}
  map.fillStyle='#fff';map.beginPath();map.moveTo(half,half-13);map.lineTo(half+9,half+9);map.lineTo(half-9,half+9);map.fill();
  map.restore();
}

/* ---------- Grinner ---------- */
var G=null,AL=1,hold={t:null},loose=[],drops=[],charge=-1,climbHeld=false,speed=4.5,spikeM,gHeadM;
const ROLES=['Play: Gorilla tag','Play: Flee Grinner','Play: AS Grinner','Play: Weeping Angel','Play: Mannequin','Play: Chainsaw Brute','Play: Broken Eater'];
cfg.role=0;cfg.mode=2;cfg.test=false;
$('bRole').textContent=ROLES[cfg.role];
$('bRole').onclick=()=>{cfg.role=(cfg.role+1)%7;$('bRole').textContent=ROLES[cfg.role];save()};
$('colL').appendChild($('bClimb'));$('bClimb').textContent='Grab';
press('bClimb',()=>climbHeld=true,()=>climbHeld=false);
var inLobby=false;
var shake=0;
function grinStep(dt){ITEM.step(dt);
  if(player.y<.3&&PADS2.some(([x,z])=>Math.hypot(player.x-x,player.z-z)<1.6)){player.vy=17;player.y=.35;say('BOING!',.8)}if(!NET.on)life(dt);if(charge>=0)charge=-1}
const at=(p,x,y,z)=>new Float32Array([x,0,0,0,0,y,0,0,0,0,z,0,p[0],p[1],p[2],1]);
function orient(p,d,s){const X=norm(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),Z=cross(X,d);return basis(X,d,Z,p,s)}
function spikeAt(p,d,s){draw(coneM,orient(p,d,s),7,[.75,.72,.62])}
function veins(a,b,k){const d=sub(b,a),l=Math.hypot(...d),n=norm(d);
  for(const[x,y,z]of[[0,.2,0],[.19,.05,0],[-.19,.05,0],[0,.05,.19],[0,.05,-.19]])for(let j=0;j<3;j++)
    draw(ballM,mul(orient(add(add(a,scl(d,.2+j*.3)),[x+(j&1?.04:-.04),y,z]),n,1),at([0,0,0],.12+k*.22,l*1.4,.12+k*.22)),7,[.85,0,.04])}
/* chat, shop, coins */
const chatLog=[];function chat(n,t){chatLog.push('<b>'+n+'</b> '+t);if(chatLog.length>3)chatLog.shift();$('chat').innerHTML=chatLog.join('<br>');chatT=9}
let chatT=0,talk=3,lastScore=0,lastTags=0;
const LINES={near:['bro stop chasing me','u cant catch me lol','behind u!!','WAIT WAIT'],far:['where is everyone','who wants to race','these mushrooms are op','climb the tall tower','gg','my arms hurt fr']};
const pick=l=>l[Math.random()*l.length|0];
const SHOP=[['Green',0,GREEN],['Pink',20,[.95,.3,.6]],['Cyan',35,[.05,.7,.8]],['Gold',60,[.95,.7,.05]],['White',80,[.85,.85,.9]],['Black',100,[.08,.08,.1]]];
if(cfg.coins===undefined)Object.assign(cfg,{coins:0,own:['Green'],skin:'Green',spd:1.3});
function shopUI(){$('shop').innerHTML='';for(const[n,c,col]of SHOP){const b=document.createElement('button');b.textContent=n+(cfg.skin===n?' ':cfg.own.includes(n)?'':' '+c);b.style.borderBottom='5px solid rgb('+col.map(v=>v*255|0)+')';
  b.onclick=()=>{if(!cfg.own.includes(n)){if(cfg.coins<c&&!cfg.test)return say('Not enough coins',1);if(!cfg.test)cfg.coins-=c;cfg.own.push(n)}cfg.skin=n;player.col=col;save();shopUI()};$('shop').appendChild(b)}
  $('coins').textContent=''+cfg.coins}
player.col=(SHOP.find(x=>x[0]===cfg.skin)||SHOP[0])[2];
function life(dt){if(chatT>0&&(chatT-=dt)<=0){$('chat').innerHTML='';chatLog.length=0}
  if(score>lastScore)cfg.coins+=5;if(round.tags>lastTags){cfg.coins+=10;chat(pick(bots).name,'how did u catch that')}lastScore=score;lastTags=round.tags;
  if((talk-=dt)<=0){talk=4+Math.random()*5;const b=pick(bots.filter(b=>!b.g));if(b){chat(b.name,pick(Math.hypot(b.x-player.x,b.z-player.z)<10?LINES.near:LINES.far));if(b.vy===0&&Math.random()<.4)b.vy=8}save()}
  if(player.mon!==undefined)for(const b of bots)if(Math.hypot(b.x-player.x,b.z-player.z)<(player.mon===1?3:1.8)&&b.safe<=0){b.safe=2;cfg.coins+=10;round.tags++;say(MT[player.mon]+' got '+b.name+'!');b.x=(Math.random()-.5)*60;b.z=(Math.random()-.5)*60}
  $('hud2').textContent='Speed '+Math.hypot(player.vx,player.vz).toFixed(0)+'   Height '+player.y.toFixed(0)+'m'+(cfg.test?'   TEST':'')}
for(const[k,v]of Object.entries({deco:true,balls:true,mons:true,shake:true,blood:true,fps:true,big:false,sharp:true,test:false}))if(cfg[k]===undefined)cfg[k]=v;
for(const[k,label]of[['fps','FPS counter'],['shake','Screen shake'],['big','Big controls'],['sharp','Sharp graphics']]){
  const row=document.createElement('div');row.className='set';row.innerHTML=label+' <button></button>';const b=row.lastChild;
  const show=()=>{b.textContent=cfg[k]?'On':'Off';document.body.classList.toggle('big',!!cfg.big);$('fps').classList.toggle('hide',!cfg.fps)};
  b.onclick=()=>{cfg[k]=!cfg[k];show();save()};$('pSet').insertBefore(row,$('pSet').lastElementChild);show()}
{let n=0,t0=performance.now();const tick=now=>{n++;if(now-t0>500){const v=Math.round(n*1000/(now-t0));$('fps').textContent=v+' FPS';
  if(state==='play')quality=clamp(quality+(v<56?-.08:v>59?.03:0),.75,1);n=0;t0=now}requestAnimationFrame(tick)};requestAnimationFrame(tick)}
/* bouncy balls with real momentum */
const balls=Array.from({length:0},(_,i)=>({p:[Math.sin(i*2.1)*(6+i*1.5),3+i%4,Math.cos(i*2.1)*(6+i*1.5)],v:[0,0,0],c:[[.95,.2,.2],[.2,.5,1],[1,.8,.1],[.9,.3,.8]][i%4]}));
function ballStep(dt){for(const b of balls){const p=b.p,v=b.v;v[1]-=20*dt;
  for(const a of[...active(),...loose.filter(o=>!o.held).map(o=>({x:o.p[0],y:o.p[1]-1,z:o.p[2],vx:o.v[0],vz:o.v[2]}))]){const dx=p[0]-a.x,dz=p[2]-a.z,d=Math.hypot(dx,dz);
    if(d<1.1&&p[1]>a.y-.2&&p[1]<a.y+2.6){const n=d||1,k=5+Math.hypot(a.vx,a.vz);v[0]=dx/n*k;v[2]=dz/n*k;v[1]=Math.max(v[1],5)}}
  for(const j of[0,2]){p[j]+=v[j]*dt;if(Math.abs(p[j])>PLATE-1){p[j]=Math.sign(p[j])*(PLATE-1);v[j]*=-.8}}
  p[1]+=v[1]*dt;const g=floorAt(p[0],p[2],p[1])+.5;
  if(p[1]<g){p[1]=g;v[1]=v[1]<-1.5?-v[1]*.72:0;const f=Math.exp(-1.2*dt);v[0]*=f;v[2]*=f}}}
const PADS=[[5,-5],[-9,2],[10,14],[-2,-18]];
const spots=()=>Array.from({length:12},(_,i)=>[Math.sin(i*2.4)*(6+i*3.6),Math.abs(Math.cos(i*2.4))*(6+i*3.6)]);
var bananas=spots(),score=0,rush=0;
function funStep(dt){const p=player;if(rush>0)rush-=dt;
  for(const a of active())if(!a.held&&a.y<.2&&PADS.some(([x,z])=>Math.hypot(a.x-x,a.z-z)<1.1)){a.vy=15;a.y=.21;if(a===p)say('BOING!',.8)}
  bananas=bananas.filter(([x,z])=>{if(Math.hypot(p.x-x,p.z-z)>1.3||p.y>2)return true;score++;rush=4;say(score===12?'ALL 12 BANANAS!':'Banana '+score+'/12, speed rush!',1.5);return false})}
const DECO=Array.from({length:1100},(_,i)=>{const h=n=>{const v=Math.sin(i*n)*43758.5;return v-Math.floor(v)};return[(h(12.9)-.5)*116,(h(78.2)-.5)*116,i%9,h(39.4)]});
function scenery(){const p=player;
  for(const c of chunks)if((c.x-p.x)**2+(c.z-p.z)**2<1400)draw(c.m,IDENT,7,c.col)}
var chunks=[],ballM,coneM;const IDENT=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function lowCone(){const m={pos:[],nor:[],w:[],ind:[]};for(let i=0;i<7;i++){const n=i*7;for(const[a,y,r]of[[i,0,.06],[i+.5,.26,0],[i+1,0,.06]]){const q=a/7*6.2832;m.pos.push(Math.cos(q)*r,y,Math.sin(q)*r);m.nor.push(Math.cos(q),.25,Math.sin(q));m.w.push(0)}m.ind.push(i*3,i*3+1,i*3+2)}return m}
function bake(){const S=sphere(.15,8),C=lowCone(),B={};
  const put=(src,p,sc,col)=>{const key=Math.floor(p[0]/24)+','+Math.floor(p[2]/24)+','+col,c=B[key]||(B[key]={x:(Math.floor(p[0]/24)+.5)*24,z:(Math.floor(p[2]/24)+.5)*24,col,g:{pos:[],nor:[],w:[],ind:[]}}),g=c.g,n=g.pos.length/3;
    for(let i=0;i<src.pos.length;i+=3)for(let j=0;j<3;j++){g.pos.push(src.pos[i+j]*sc[j]+p[j]);g.nor.push(src.nor[i+j]/sc[j])}
    for(let i=0;i<src.pos.length/3;i++)g.w.push(0);for(const i of src.ind)g.ind.push(i+n)};
  for(const[x,z,k,r]of DECO){if(floorAt(x,z,0)>0)continue;
    if(k<5)for(const o of[-.12,.12])put(C,[x+o,0,z+o*o],[1,.9+r+o,1],[.2,.6,.1]);
    else if(k===5){put(C,[x,0,z],[.3,1.4,.3],[.2,.45,.1]);put(S,[x,.38,z],[.7,.5,.7],[[1,.3,.4],[1,.85,.1],[.7,.4,1]][r*3|0])}
    else if(k===6)put(S,[x,.1,z],[2.5,1.4,2],[.45,.46,.48]);
    else if(k===7)put(S,[x,.3,z],[4,3,4],[.12,.45,.1]);
    else put(S,[x,.01,z],[9,.04,9],[.48,.36,.2])}
  for(const[x,z,hx,hy]of blocks)if(hx===.6)for(let j=0;j<4;j++)put(S,[x+Math.sin(j*1.57)*1,hy*2+.7+(j&1)*.6,z+Math.cos(j*1.57)*1],[10,8,10],[.14,.48,.12]);
  chunks=Object.values(B).map(c=>({x:c.x,z:c.z,col:c.col,m:upload(c.g)}))}
const SPD={1:'Normal',1.3:'Fast',1.8:'Turbo'};$('bSpd').textContent='Move speed: '+SPD[cfg.spd];
$('bSpd').onclick=()=>{cfg.spd=cfg.spd===1?1.3:cfg.spd===1.3?1.8:1;$('bSpd').textContent='Move speed: '+SPD[cfg.spd];save()};
shopUI();
function drawLoose(){}
let palmM,seg1,seg2;
function fingers(h,closed,M){
  if(!palmM){palmM=upload(polygonise((x,y,z)=>smin(ell(x,y+.11,z,.17,.17,.1),Math.hypot(x,y,z)-.13,.06),[-.25,-.34,-.18],[.25,.18,.18],.024));
    seg1=upload(polygonise((x,y,z)=>cone(x,y,z,[0,0,0],[0,-.16,0],.072,.063),[-.1,-.25,-.1],[.1,.1,.1],.018));
    seg2=upload(polygonise((x,y,z)=>cone(x,y,z,[0,0,0],[0,-.14,0],.063,.052),[-.09,-.22,-.09],[.09,.09,.09],.018))}
  const col=[.3,.29,.31];draw(palmM,M,7,col);
  const rx=(c,x,y,z)=>new Float32Array([1,0,0,0,0,Math.cos(c),-Math.sin(c),0,0,Math.sin(c),Math.cos(c),0,x,y,z,1]);
  const rz=(f,x,y,z)=>new Float32Array([Math.cos(f),Math.sin(f),0,0,-Math.sin(f),Math.cos(f),0,0,0,0,1,0,x,y,z,1]);
  h.curl=h.curl||[.2,.2,.2];
  [[-.085,-.22,-.15],[.085,-.22,.15],[h.side*.13,-.07,h.side*.9]].forEach(([x,y,f],i)=>{
    const goal=closed?(i<2?1.35:.8):.18+Math.sin(time*2.2+i*1.3+h.side)*.1;
    h.curl[i]+=(goal-h.curl[i])*(.3-i*.07);
    const A=mul(M,mul(rz(f,x,y,0),rx(h.curl[i],0,0,0)));draw(seg1,A,7,col);draw(seg2,mul(A,rx(h.curl[i],0,-.16,0)),7,col)})}
/* ---------- build + 60 fps loop ---------- */
function handSDF(side,fist){return(x,y,z)=>{
  let d=ell(x,y+.11,z,.17,.17,.095);
  d=smin(d,Math.hypot(x,y,z)-.13,.06);
  for(let i=0;i<2;i++){const fx=-.075+i*.15,len=1;
    const k=[fx*1.1,-.22,0],m=fist?[fx*1.1,-.36*len,.07]:[fx*1.25,-.37*len,.01],t=fist?[fx,-.25,.15]:[fx*1.35,-.5*len,.03];
    d=smin(d,smin(cone(x,y,z,k,m,.07,.062),cone(x,y,z,m,t,.062,.052),.012),.018)}
  const a=[side*.13,-.07,.02],b=fist?[side*.19,-.2,.11]:[side*.27,-.19,.05],c=fist?[side*.06,-.25,.17]:[side*.33,-.31,.07];
  d=smin(d,smin(cone(x,y,z,a,b,.07,.053),cone(x,y,z,b,c,.053,.04),.015),.03);
  return d}}
function build(){
  torsoM=upload(polygonise((x,y,z)=>smin(torso(x/1.35,y,z/1.45),ell(x,y-1.75,z-.12,.8,.65,.68),.25),[-1.4,.85,-.95],[1.4,3,1],.043));
  upperM=upload(polygonise((x,y,z)=>smin(Math.hypot(x,y,z)-.33,cone(x,y,z,[0,0,0],[0,-1.29,0],.27,.2),.12),[-.45,-1.6,-.45],[.45,.45,.45],.032));
  foreM=upload(polygonise((x,y,z)=>smin(cone(x,y,z,[0,0,0],[0,-1.21,0],.2,.19),ell(x,y+.8,z,.27,.45,.27),.14),[-.42,-1.5,-.42],[.42,.3,.42],.032));
  handOpen=[-1,1].map(s=>upload(polygonise(handSDF(s,false),[-.4,-.56,-.16],[.4,.16,.2],.024)));
  handFist=[-1,1].map(s=>upload(polygonise(handSDF(s,true),[-.3,-.44,-.16],[.3,.16,.26],.024)));
  headM=upload(polygonise(headSDF,[-.82,-.68,-.68],[.82,.74,.74],.028));
  const surfZ=(x,y)=>{let z=1;while(z>0&&headSDF(x,y,z)>0)z-=.004;return z};
  const lz=surfZ(0,-.325);
  const lip=(x,y,z)=>{const u=clamp(Math.abs(x)/.17,0,1),zz=z-(lz-.012)+x*x*1.9,taper=1-u*u*.85;
    const bow=.012*Math.exp(-x*x/.0007);
    const top=ell(x,y+.305+bow-.012*(1-u),zz,.17,.028*taper+.008,.048);
    const bot=ell(x,y+.352-.006*u,zz,.135,.033*taper+.006,.052);
    return smin(top,bot,.006)};
  lips=upload(polygonise(lip,[-.2,-.42,lz-.14],[.2,-.25,lz+.08],.006));
  eyeMesh=upload(sphere(.15,32));
  ballM=upload(sphere(.15,10));coneM=upload(lowCone());
  cube={plate:upload(box(PLATE,.6,PLATE)),blocks:blocks.map(b=>upload(box(b[2],b[3],b[4])))};
  disc=upload({pos:[-1,0,-1,1,0,-1,1,0,1,-1,0,1],nor:[0,1,0,0,1,0,0,1,0,0,1,0],w:[0,0,0,0],ind:[0,2,1,0,3,2]});
}
const STEP=1/60;let last=0,acc=0,frames=0,fpsT=0;
function loop(now){
  requestAnimationFrame(loop);
  if(!last){last=fpsT=now;return}
  acc+=Math.min(.1,(now-last)/1000);last=now;
  if(gated){acc=0;return}
  if(acc<STEP-.002)return;
  let n=0;while(acc>=STEP-.002&&n++<6){update(STEP);acc-=STEP}
  acc=Math.max(0,acc);
  render();hud();frames++;
  if(now-fpsT>=1000){const fps=Math.round(frames*1000/(now-fpsT));frames=0;fpsT=now;
    if(state==='menu')$('info').textContent='RigillaMP [BETA] v10.1 · '+fps+' FPS';
    if(fps<50&&quality>.55)quality-=.1;}
}
resetActor(player,0,0);bots.forEach(b=>resetActor(b,...b.home));
labels();checkGate();
setTimeout(()=>{build();ready=true;$('info').textContent='First-person gorilla tag';$('bStart').disabled=false;requestAnimationFrame(loop)},30);
