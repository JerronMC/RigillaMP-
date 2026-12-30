'use strict';
/* voice: noise gate, then pitch. Rolla = high cartoon kid, monsters = deep and rough */
function voiceFx(){const ring=new Float32Array(8192),N=1600;let w=0,ph=0,g=0,floor=.01,hold=0,lp=0;
  return(x,y,monster)=>{let m=0;for(const v of x)m+=v*v;const rms=Math.sqrt(m/x.length);
    floor=rms<floor?rms:Math.min(.04,floor*1.003);if(rms>Math.max(.018,floor*3.5))hold=10;const open=hold-->0?1:0,r=monster?.66:1.6;
    for(let i=0;i<x.length;i++){ring[w&8191]=x[i];ph=((ph+(r-1)/N)%1+1)%1;let o=0;
      for(const q of[ph,(ph+.5)%1])o+=ring[(w-((1-q)*N|0)-2)&8191]*Math.sin(Math.PI*q)**2;
      if(monster){lp+=(o-lp)*.3;o=Math.tanh(lp*3.5)*.55*(.85+.15*Math.sin(w*.008))}
      g+=(open-g)*(open>g?.01:.0015);y[i]=o*g;w++}}}
function cartoon(s){const c=new AudioContext(),fx=voiceFx(),f=(type,v)=>{const n=c.createBiquadFilter();n.type=type;n.frequency.value=v;return n};
  const p=c.createScriptProcessor(1024,1,1),d=c.createMediaStreamDestination();
  p.onaudioprocess=e=>fx(e.inputBuffer.getChannelData(0),e.outputBuffer.getChannelData(0),!!player.ch);
  c.createMediaStreamSource(s).connect(f('highpass',120)).connect(f('lowpass',6500)).connect(p).connect(d);c.resume();return d.stream.getAudioTracks()[0]}
