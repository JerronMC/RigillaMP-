'use strict';
/* drawn SVG icons on every button */
(()=>{
const P={play:'<path d="M7 4l13 8-13 8z" fill="currentColor"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c4 5 4 13 0 18M12 3c-4 5-4 13 0 18"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-9 15-9 16 0"/>',brush:'<path d="M20 3L10 13M9 14c-4 0-2 5-6 6 4 2 9 0 9-3z"/>',
sliders:'<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="currentColor"/><circle cx="15" cy="17" r="3" fill="currentColor"/>',
throw:'<circle cx="16" cy="8" r="5"/><path d="M3 21l8-8M3 14l4-3M10 21l3-4"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 115 0c0 2-2.500 2-2.500 4M12 17v.5"/>',
gear:'<circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>',back:'<path d="M15 5l-7 7 7 7"/>',corner:'<path d="M6 17V6h11M6 6l12 12"/>'};
const RULES=[['play',/^(Play|Resume|Restart)/],['globe',/server|Join/],['sliders',/buttons$/],['brush',/^Customize$/],['gear',/^Settings/],['help',/^How/],['back',/^Back/],['eye',/^(View|Preview)/]];
const ID={bView:'eye',bMenu:'menu',bToss:'throw'},TURN={'Top left':0,'Top right':90,'Bottom right':180,'Bottom left':270};
function paint(){for(const b of document.querySelectorAll('button')){if(b.querySelector('svg'))continue;
  const t=b.textContent.trim();let n=ID[b.id]||(b.parentNode.id==='net'?'mic':b.dataset.i)||(t in TURN?'corner':(RULES.find(r=>r[1].test(t))||[])[0]);
  if(/Log in$/.test(t)&&b.parentNode.className==='row')b.dataset.i=n='user';
  if(!n)continue;
  if(t in TURN){b.title=t;b.textContent=''}
  b.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"${b.title in TURN?` style="rotate:${TURN[b.title]}deg"`:''}>${P[n]}</svg>`)}}
new MutationObserver(paint).observe(document.body,{childList:true,subtree:true});paint();
})();
