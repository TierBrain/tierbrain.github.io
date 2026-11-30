/* Twelve Lamps: hand-built world scenes in the same toolkit as ten-lanterns-worlds.js. Load before twelve-lamps-worlds.js.
   Each scene is drawn in a 1600 x 900 box, in layers from the far sky to a dark foreground, lit from one source.
   The busy parts sit along the bottom and the sides, where the question card does not cover them.
   Only transform and opacity move, so a television keeps up; with reduced motion everything holds still. */
(function(){'use strict';
const W=1600,H=900,f=n=>(Math.round(n*10)/10).toString();
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
const an=(name,d,del,ease,more)=>' style="animation:tlw-'+name+' '+d+'s '+(ease||'ease-in-out')+' '+f(del||0)+'s infinite'+(more?';'+more:'')+'"';
/* the scenes' own motions: tlb- keyframes */
const ab=(name,d,del,ease,more,dir)=>' style="animation:tlb-'+name+' '+d+'s '+(ease||'ease-in-out')+' '+f(del||0)+'s infinite'+(dir?' '+dir:'')+(more?';'+more:'')+'"';
const grad=(id,stops,x2,y2,x1,y1)=>'<linearGradient id="'+id+'" x1="'+(x1||0)+'" y1="'+(y1||0)+'" x2="'+(x2||0)+'" y2="'+(y2===undefined?1:y2)+'">'+stops.map(([o,c,a])=>'<stop offset="'+o+'" stop-color="'+c+'"'+(a!==undefined?' stop-opacity="'+a+'"':'')+'/>').join('')+'</linearGradient>';
const radial=(id,stops,cx,cy)=>'<radialGradient id="'+id+'"'+(cx!==undefined?' cx="'+cx+'" cy="'+cy+'"':'')+'>'+stops.map(([o,c,a])=>'<stop offset="'+o+'" stop-color="'+c+'" stop-opacity="'+(a===undefined?1:a)+'"/>').join('')+'</radialGradient>';
const rect=(fill,y,h,op)=>'<rect x="0" y="'+(y||0)+'" width="'+W+'" height="'+(h||H)+'" fill="'+fill+'"'+(op!==undefined?' opacity="'+op+'"':'')+'/>';
const P=(d,fill,op,more)=>'<path d="'+d+'" fill="'+fill+'"'+(op!==undefined&&op!==null?' opacity="'+op+'"':'')+(more||'')+'/>';
const SP=(d,stroke,w,op,more)=>'<path d="'+d+'" fill="none" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"'+(op!==undefined&&op!==null?' opacity="'+op+'"':'')+(more||'')+'/>';
const E=(cx,cy,rx,ry,fill,op,more)=>'<ellipse cx="'+f(cx)+'" cy="'+f(cy)+'" rx="'+f(rx)+'" ry="'+f(ry)+'" fill="'+fill+'"'+(op!==undefined&&op!==null?' opacity="'+op+'"':'')+(more||'')+'/>';
const C=(cx,cy,r,fill,op,more)=>'<circle cx="'+f(cx)+'" cy="'+f(cy)+'" r="'+f(r)+'" fill="'+fill+'"'+(op!==undefined&&op!==null?' opacity="'+op+'"':'')+(more||'')+'/>';
const G=(tr,inner,more)=>'<g'+(tr?' transform="'+tr+'"':'')+(more||'')+'>'+inner+'</g>';
const range=(a,b,s)=>{const o=[];for(let x=a;x<=b+1e-6;x+=s)o.push(x);return o;};
function stars(seed,n,ymax,col,xmin,xmax){const r=rng(seed);let s='';xmin=xmin||0;xmax=xmax||W;for(let i=0;i<n;i++){const x=xmin+r()*(xmax-xmin),y=r()*ymax*r()+r()*ymax*.15,z=.6+r()*r()*2.4,tw=r()<.25;
  s+='<circle cx="'+f(x)+'" cy="'+f(y)+'" r="'+f(z)+'" fill="'+(col||'#fff')+'" opacity="'+f(.3+r()*.6)+'"'+(tw?an('tw',2+r()*4,-r()*6):'')+'/>';}return s;}
function risers(seed,n,x,y,spread,o){const r=rng(seed);let s='';for(let i=0;i<n;i++){const d=o.dur[0]+r()*(o.dur[1]-o.dur[0]);
  s+='<circle class="fx" cx="'+f(x+(r()-.5)*spread)+'" cy="'+f(y+(r()-.5)*(o.ys||0))+'" r="'+f(o.r[0]+r()*(o.r[1]-o.r[0]))+'" fill="'+(o.fill||'none')+'"'+(o.stroke?' stroke="'+o.stroke+'" stroke-width="'+(o.sw||2)+'"':'')+' style="--dx:'+f((r()-.5)*(o.wob||40))+'px;--dy:'+f(-(o.rise||300)*(.7+r()*.5))+'px;--sc:'+(o.sc||1.6)+';--o:'+(o.op||.85)+';animation:tlw-rise '+f(d)+'s ease-out '+f(-r()*d)+'s infinite"/>';}return s;}
/* a soft cloud made of overlapping ellipses, lit on top */
function cloud(x,y,w,h,base,top,op,seed){const r=rng(seed||7);let s='',hi='';const n=3+Math.round(w/170);
  for(let i=0;i<n;i++){const t=n>1?i/(n-1):.5,cx=x-w*.36+t*w*.72,lift=Math.sin(t*Math.PI),rx=w*(.2+r()*.08),ry=h*(.5+lift*.45+r()*.15),cy=y-ry*.55;
    s+=E(cx,cy,rx,ry,base);hi+=E(cx-rx*.08,cy-ry*.3,rx*.7,ry*.5,top);}
  s+=E(x,y,w*.5,h*.42,base);return '<g opacity="'+(op===undefined?1:op)+'">'+s+'<g opacity=".38">'+hi+'</g></g>';}
/* a ridge line across the scene, from a list of heights */
function ridge(seed,y,amp,step,fill,op,jag){const r=rng(seed);let d='M0 900V'+f(y);for(let x=0;x<=W+step;x+=step){const yy=y-r()*amp;d+=jag?'L'+f(x)+' '+f(yy):'Q'+f(x-step/2)+' '+f(yy-amp*.25)+' '+f(x)+' '+f(yy);}d+='V900Z';return P(d,fill,op);}
/* robed people, seen small and far: standing, walking, carrying, kneeling, a child */
function person(x,y,s,c,pose,i){const p=pose||'stand',k=i||0;let g;
  if(p==='kneel') g=P('M-16 0Q-18 -20 -6 -30L8 -30Q18 -18 14 0Z',c)+C(4,-40,8,c)+SP('M6 -28L18 -44',c,5);
  else if(p==='child') g=P('M-6 0L-4 -22H4L6 0Z',c)+C(0,-27,5,c);
  else if(p==='carry') g=P('M-8 0L-5 -36H5L8 0Z',c)+C(0,-42,6.5,c)+P('M-12 -58H12L9 -48H-9Z',c);
  else if(p==='staff') g=P('M-8 0L-5 -36H5L8 0Z',c)+C(0,-42,6.5,c)+SP('M10 4V-54',c,2.6);
  else g=P('M-8 0L-5 -36H5L8 0Z',c)+C(0,-42,6.5,c);
  return G('translate('+f(x)+' '+f(y)+') scale('+f(s)+')',p==='kneel'||p==='child'?g:G('',g,an('bob',.8+(k%5)*.13,-(k%7)*.17,'ease-in-out','--b:-3px')));}
function palm(x,y,s,c,i){return G('translate('+f(x)+' '+f(y)+') scale('+f(s)+')',SP('M0 0Q6 -40 2 -84',c,7)+G('translate(2 -86)',G('',['M0 0Q-30 -14 -52 4','M0 0Q30 -14 52 4','M0 0Q-18 -26 -40 -24','M0 0Q18 -26 40 -24','M0 0Q-4 -26 -10 -36'].map(d=>SP(d,c,6)).join(''),an('sway',5+(i||0)%3,-(i||0),'ease-in-out','--s:2deg;transform-origin:50% 60%'))));}
const VIG=id=>radial(id,[[0,'#000',0],[.6,'#000',0],[1,'#000',.6]]);
const vig=id=>'<rect width="1600" height="900" fill="url(#'+id+')"/>';
const scroll=(tile,secs,y)=>'<g'+(y?' transform="translate(0 '+y+')"':'')+'><g'+an('scroll',secs,0,'linear')+'><g transform="translate(-1600 0)">'+tile+'</g>'+tile+'<g transform="translate(1600 0)">'+tile+'</g></g></g>';
const wave=(y,amp,fill,op,len)=>{const L=len||200;return '<path d="M0 '+y+' q'+(L/2)+' '+(-amp)+' '+L+' 0'+(' t'+L+' 0').repeat(Math.ceil(1600/L)-1)+' V900 H0Z" fill="'+fill+'"'+(op?' opacity="'+op+'"':'')+'/>';};
const crest=(y,amp,col,op,len,w)=>{const L=len||200;return '<path d="M0 '+y+' q'+(L/2)+' '+(-amp)+' '+L+' 0'+(' t'+L+' 0').repeat(Math.ceil(1600/L)-1)+'" fill="none" stroke="'+col+'" stroke-width="'+(w||3)+'" stroke-linecap="round" stroke-dasharray="40 '+(L-40)+'" opacity="'+(op||.6)+'"/>';};
const drift=(inner,secs,dx,del)=>G('',inner,ab('drift',secs,del||0,'ease-in-out','--dx:'+dx+'px',' alternate'));
/* rain: one group of dashed streaks falling for ever */
function rain(seed,op,len,sp,slant,secs){const r=rng(seed);let s='';for(let x=-200;x<1800;x+=sp){const w=.8+r()*1.6,d=len*(.6+r()*.8);
  s+='<path d="M'+f(x)+' -160L'+f(x-slant)+' 1060" stroke="#d6e8ee" stroke-width="'+f(w)+'" stroke-dasharray="'+f(d)+' '+f(140-d%140+40)+'" stroke-dashoffset="'+f(-r()*180)+'"/>';}
  return '<g class="fx" opacity="'+op+'" style="animation:tlb-rain '+secs+'s linear infinite">'+s+'</g>';}
const st=document.createElement('style');
st.textContent='@keyframes tlb-fall{to{transform:translateY(120px)}}@keyframes tlb-foam{50%{opacity:.35}}@keyframes tlb-rain{to{transform:translate(-26px,180px)}}'
 +'@keyframes tlb-flash{0%,90%,100%{opacity:0}91%{opacity:.8}93%{opacity:.1}94%{opacity:.7}97%{opacity:0}}@keyframes tlb-blink{0%,92%,100%{opacity:1}96%{opacity:.05}}'
 +'@keyframes tlb-up{0%{transform:translate(0,0);opacity:0}12%,88%{opacity:1}100%{transform:translate(var(--ux,620px),var(--uy,-570px));opacity:0}}@keyframes tlb-down{0%{transform:translate(var(--ux,620px),var(--uy,-570px));opacity:0}12%,88%{opacity:1}100%{transform:translate(0,0);opacity:0}}'
 +'@keyframes tlb-drift{from{transform:translateX(0)}to{transform:translateX(var(--dx,40px))}}@keyframes tlb-breathe{50%{transform:scale(var(--k,1.04))}}'
 +'@keyframes tlb-swim{0%{transform:translateX(var(--from,0px))}100%{transform:translateX(var(--to,-1800px))}}@keyframes tlb-tail{50%{transform:rotate(var(--t,8deg))}}'
 +'@keyframes tlb-shim{0%,100%{opacity:var(--a,.2)}50%{opacity:var(--b,.6)}}@keyframes tlb-caust{to{transform:translateX(-200px)}}'
 +'@keyframes tlb-walk{from{transform:translate(0,0)}to{transform:translate(var(--wx,0px),var(--wy,0px))}}@keyframes tlb-rise2{0%{transform:translateY(0);opacity:0}15%{opacity:var(--o,.7)}100%{transform:translateY(var(--dy,-200px));opacity:0}}'
 +'@keyframes tlb-bolt{0%,93%,100%{opacity:0}93.5%{opacity:1}95%{opacity:.2}96%{opacity:.9}98%{opacity:0}}'
 +'.tlw .fall{transform-box:view-box}.tlw .vb{transform-box:view-box}@media (prefers-reduced-motion:reduce){.tlw *{animation:none!important}.tlw .fx{display:none}}';
document.head.appendChild(st);

const S={};

const ship=(x,y,s,sail)=>'<g transform="translate('+x+' '+y+') scale('+s+')"><g class="ship"'+an('pitch',6,-x%5,'ease-in-out')+'><path d="M-90 0Q-70 42 -30 46H60Q96 40 112 -8Q40 10 -90 0Z" fill="#5a3a22"/><path d="M-84 6Q0 16 104 -2" stroke="#c9a46a" stroke-width="4" fill="none"/><path d="M0 4V-170" stroke="#3a2412" stroke-width="7"/><path d="M-4 -150Q70 -122 82 -12Q30 -2 -4 -12Z" fill="'+(sail||'#f3e6c8')+'"/><path d="M-4 -96Q40 -84 80 -90" stroke="#a8392e" stroke-width="8" fill="none" opacity=".8"/></g></g>';
const bird=(x,y,s,c,beat)=>'<g transform="translate('+f(x)+' '+f(y)+') scale('+s+')"><g'+an('flap',beat||.7,-(x%7)/10)+'><path d="M0 0C-8 -9 -18 -10 -30 -4C-22 -2 -14 2 0 6C14 2 22 -2 30 -4C18 -10 8 -9 0 0Z" fill="'+(c||'#fff')+'"/></g></g>';

/* THE RED SEA: two walls of water, a wet path to the far shore, a pillar of fire, a people on the move */
S.redsea=()=>{
  const L='M0 110 Q300 86 560 196 L782 352 L774 404 L330 900 H0Z', R='M1600 110 Q1300 86 1040 196 L818 352 L826 404 L1270 900 H1600Z';
  const defs=grad('rs-sky',[[0,'#060a26'],[.4,'#2c2456'],[.72,'#a8584a'],[.9,'#f0a05a'],[1,'#ffd08a']])
   +radial('rs-hz',[[0,'#fff3c8',.95],[.35,'#ffbf5a',.55],[1,'#ff8a3c',0]])
   +grad('rs-wall',[[0,'#a8f0f2'],[.14,'#3ab4c8'],[.5,'#137098'],[.85,'#083a5c'],[1,'#052642']])
   +grad('rs-wl',[[0,'#e8ffff',0],[.5,'#e8ffff',.5],[1,'#e8ffff',0]],1,0)
   +grad('rs-sand',[[0,'#f2c88a'],[.35,'#c99458'],[1,'#6e4a2c']])
   +grad('rs-wet',[[0,'#ffd9a0',.0],[.5,'#ffe2b0',.55],[1,'#ffd9a0',0]],1,0)
   +grad('rs-pil',[[0,'#ffb347',0],[.5,'#fff6d2',1],[1,'#ffb347',0]],1,0)
   +grad('rs-pilv',[[0,'#ffd27a',0],[.3,'#ffd27a',.8],[1,'#ff9a3c',.95]])
   +grad('rs-core',[[0,'#fffbe8',0],[.3,'#fffbe8',.95],[1,'#fffbe8',.9]])
   +radial('rs-warm',[[0,'#ffb060',.6],[1,'#ffb060',0]])+radial('rs-fg',[[0,'#ffcf8a',.35],[1,'#ffcf8a',0]])
   +VIG('rs-v')+'<clipPath id="rs-cl"><path d="'+L+'"/></clipPath><clipPath id="rs-cr"><path d="'+R+'"/></clipPath>';
  let b=rect('url(#rs-sky)')+stars(21,90,330);
  b+=E(800,404,560,160,'url(#rs-hz)',null,an('glow',7,0,'ease-in-out','--g:.7'));
  // the far shore: two ranges of hills and a fringe of palms, lit from behind
  b+=P('M560 406Q640 372 700 384T820 376T930 388T1040 406Z','#3a2034',.8)+P('M600 410Q680 392 760 400T880 394T1000 410Z','#20122a');
  b+=[668,700,742,872,906,944].map((x,i)=>palm(x,400+(i%2)*4,.42+(i%3)*.06,'#140a1c',i)).join('');
  // the pillar of fire, and the glow it throws on everything
  b+='<rect x="728" y="20" width="144" height="384" fill="url(#rs-pil)" opacity=".3"'+an('glow',3,0,'ease-in-out','--g:.5')+'/>'
   +'<rect x="774" y="34" width="52" height="370" fill="url(#rs-pilv)"/><rect x="792" y="34" width="16" height="370" fill="url(#rs-core)"/>'
   +E(800,70,130,100,'url(#rs-warm)',null,an('glow',2.4,0,'ease-in-out','--g:.5'))
   +G('',risers(7,18,800,380,30,{dur:[2.6,5],r:[1.4,3.2],fill:'#ffd27a',rise:320,wob:80,op:.9}));
  // the two walls: depth bands, fish in the water, falling streaks, foam, warm light from the pillar
  [[L,'rs-cl',-1],[R,'rs-cr',1]].forEach(([d,id,sg])=>{
    const r=rng(sg>0?5:9);let streaks='',fish='';
    for(let x=(sg>0?790:-20);x<(sg>0?1620:810);x+=19){const w=1.4+r()*3.6,dash=30+r()*50;
      streaks+='<path d="M'+f(x)+' -140 L'+f(x+(800-x)*.05)+' 1040" stroke="#e6ffff" stroke-width="'+f(w)+'" stroke-dasharray="'+f(dash)+' '+f(120-dash)+'" stroke-dashoffset="'+f(-r()*120)+'" opacity="'+f(.12+r()*.22)+'"/>';}
    for(let i=0;i<7;i++){const y=200+r()*560,x0=sg>0?1680:-80,s=.5+r()*.9,du=26+r()*20;
      fish+=G('translate(0 '+f(y)+')',G('','<g transform="scale('+f(sg>0?-s:s)+' '+f(s)+')">'+P('M0 0Q18 -10 36 0Q18 10 0 0ZM36 0L48 -8V8Z','#05304c',.55)+'</g>',ab('swim',du,-r()*du,'linear','--from:'+x0+'px;--to:'+(sg>0?760:840)+'px')));}
    b+='<path d="'+d+'" fill="url(#rs-wall)" opacity=".97"/><g clip-path="url(#'+id+')">'
     +[0,1,2,3].map(k=>'<path d="M'+(sg>0?1600:0)+' '+(160+k*170)+'Q'+(sg>0?1200:400)+' '+(120+k*170)+' '+(sg>0?820:780)+' '+(330+k*130)+'" stroke="url(#rs-wl)" stroke-width="'+(30-k*5)+'" fill="none" opacity=".35"'+an('glow',5+k,-k,'ease-in-out','--g:.12')+'/>').join('')
     +fish+'<g class="fall" style="animation:tlb-fall '+(sg>0?2.3:2.7)+'s linear infinite">'+streaks+'</g>'
     +E(800,520,540,430,'url(#rs-warm)',null,an('glow',3.2,0,'ease-in-out','--g:.9'))
     +'<path d="'+d+'" fill="none" stroke="#e6ffff" stroke-width="12" opacity=".6" stroke-dasharray="26 14" style="animation:tlb-foam 2.4s ease-in-out infinite"/></g>';});
  // the path, wet and shining
  b+='<path d="M330 900 L774 404 H826 L1270 900Z" fill="url(#rs-sand)"/>'
   +SP('M520 900 L788 420M1080 900 L812 420',  '#6b4a30',3,.35)
   +'<path d="M650 900 L792 404 H808 L950 900Z" fill="url(#rs-wet)" opacity=".5"'+an('glow',4,0,'ease-in-out','--g:.3')+'/>'
   +[[600,830,74,10],[980,790,60,8],[760,650,36,5],[860,570,22,3],[710,520,16,2],[1040,690,30,4]].map(([x,y,rx,ry],i)=>E(x,y,rx,ry,'#9fe0ea',.5,an('glow',4+i%3,-i,'ease-in-out','--g:.2'))+E(x,y-1,rx*.5,ry*.4,'#fff1cc',.5)).join('');
  // a long line of people, flocks and a cart on the move, small and far
  const rp=rng(33);let crowd='';
  for(let i=0;i<34;i++){const t=i/33,y=448+t*330,sc=.3+t*.95,x=800+(rp()-.5)*(50+t*360),pose=['stand','carry','staff','stand','child'][i%5];
    crowd+=person(x,y,sc*1.1,t<.4?'#2a1a34':'#160c1e',pose,i);
    if(i%6===3){const sx=x+(rp()>.5?30:-30)*sc;crowd+=G('translate('+f(sx)+' '+f(y)+') scale('+f(sc)+')',E(0,-12,16,10,'#e8dcc8',.85)+C(-15,-16,6,'#2a1a2a')+SP('M-8 -4V4M8 -4V4','#2a1a2a',3));}}
  crowd+=G('translate(948 760) scale(1)',G('',P('M-40 -30H40V-4H-40Z','#3a2414')+C(-26,0,14,'#24150a')+C(26,0,14,'#24150a')+P('M-36 -30Q0 -52 36 -30Z','#d8c8a8',.9),an('bob',1.1,0,'ease-in-out','--b:-2px'))+G('translate(66 4)',P('M-22 -24H20L24 -6H-26Z','#2a1a10')+SP('M-18 -6V10M16 -6V10','#2a1a10',5)+P('M20 -22L34 -36L38 -30L26 -18Z','#2a1a10')));
  b+=crowd;
  // spray and mist at the foot of each wall
  b+=[[360,880],[1240,880],[560,640],[1040,640]].map(([x,y],i)=>E(x,y,i<2?280:160,i<2?64:36,'#d8f6fb',.3,an('glow',5+i,-i*1.3,'ease-in-out','--g:.1'))).join('')
   +risers(11,16,420,860,260,{dur:[2.5,4.5],r:[3,8],fill:'#d8f6fb',rise:200,wob:60,op:.5,sc:2.2})
   +risers(12,16,1180,860,260,{dur:[2.5,4.5],r:[3,8],fill:'#d8f6fb',rise:200,wob:60,op:.5,sc:2.2});
  // foreground: dark rocks and a figure with a raised staff, rimmed with firelight
  b+=P('M0 900V748Q90 708 190 748Q250 728 330 790L384 900Z','#07091a')+P('M1600 900V790Q1500 760 1420 800L1340 900Z','#07091a')+E(230,760,140,60,'url(#rs-fg)');
  b+='<g transform="translate(232 752) scale(1.55)"><g'+an('sway',6,0,'ease-in-out','--s:.8deg;transform-origin:50% 100%')+'>'
   +P('M-15 0L-8 -68H8L15 0Z','#05060f')+C(0,-80,10,'#05060f')+SP('M6 -62L26 -94','#05060f',6)+SP('M30 -150V-12','#05060f',4)
   +SP('M8 -68L15 0M10 -88Q8 -76 4 -70M26 -94L30 -150','#ffb35a',1.6,.75)+P('M-15 0L-24 -40L-8 -60Z','#05060f')+'</g></g>';
  b+=vig('rs-v');
  return {defs,body:b};
};

/* JONAH: down in the deep, the great fish passing, a ship far above */
S.jonah=()=>{
  const defs=grad('jn-w',[[0,'#3ba6cc'],[.18,'#17608c'],[.55,'#082a4e'],[1,'#020a1a']])+grad('jn-sh',[[0,'#e0f8ff',.55],[1,'#e0f8ff',0]])
   +grad('jn-f',[[0,'#5d8eac'],[.5,'#3a6a8a'],[1,'#1c3a52']])+grad('jn-b',[[0,'#c8dce4'],[1,'#7e9eae']])+grad('jn-sea',[[0,'#0c2a40'],[1,'#03101c']])
   +radial('jn-glow',[[0,'#bfefff',.4],[1,'#bfefff',0]])+VIG('jn-v');
  let b=rect('url(#jn-w)');
  // the surface far above: rippling light
  b+='<rect width="1600" height="120" fill="#bfefff" opacity=".22"/>'
   +G('',G('',range(-200,1800,100).map((x,i)=>SP('M'+x+' '+(30+(i%3)*14)+'q25 -10 50 0t50 0','#e8fbff',3,.45)).join(''),ab('caust',6,0,'linear')),'');
  b+=G('',G('translate(1210 64) scale(.42)',P('M-90 0Q-70 40 -30 44H60Q96 38 112 -8Q40 10 -90 0Z','#1a0e06')+SP('M0 2V-150','#1a0e06',7)+P('M-2 -140Q70 -110 82 -12Q30 -2 -2 -12Z','#2c2014')),an('bob',5,0,'ease-in-out','--b:-6px'));
  // shafts of light, swaying slowly
  b+=[120,440,760,1080,1360].map((x,i)=>'<path d="M'+x+' 0H'+(x+110+i*10)+'L'+(x+420)+' 900H'+(x+170)+'Z" fill="url(#jn-sh)" opacity="'+(.32+(i%2)*.12)+'"'+an('sway',10+i*2,-i*2,'ease-in-out','--s:2.5deg;transform-origin:50% 0%')+'/>').join('');
  // far school of small fish, and a turtle
  b+=G('',range(0,1500,62).map((x,i)=>G('translate('+(x+(i%4)*14)+' '+(250+((i*53)%120))+')',P('M0 0q11 -7 22 0q-11 7 -22 0M22 0l8 -6v12z','#a6dbea',.55))).join(''),ab('swim',60,0,'linear','--from:200px;--to:-1800px'));
  b+=G('',G('translate(0 330) scale(.9)',P('M0 0Q30 -24 64 0Q30 22 0 0Z','#4a6a5a',.6)+P('M14 -12L0 -30L26 -14ZM14 12L0 30L26 14Z','#4a6a5a',.6)+C(70,-2,8,'#4a6a5a',.6)),ab('swim',80,-30,'linear','--from:1700px;--to:-200px'));
  // the sea floor in layers, with rocks and coral fans
  b+=ridge(4,780,60,160,'#0b2e44',.9)+ridge(5,830,50,130,'#071d2e');
  b+=[[160,860,1],[1440,850,1.2],[1260,880,.8]].map(([x,y,s],i)=>G('translate('+x+' '+y+') scale('+s+')',G('',range(-50,50,12).map((a,k)=>SP('M0 0Q'+(a*.6)+' -40 '+a+' -80',k%2?'#b8546a':'#d86a7a',4,.7)).join(''),an('sway',6+i,-i,'ease-in-out','--s:3deg;transform-origin:50% 100%')))).join('');
  b+=range(40,1560,120).map((x,i)=>'<g transform="translate('+x+' 900)"><path class="kelp" d="M0 0q-22 -60 0 -120q22 -60 0 -120q-18 -50 4 -'+(70+i%4*25)+'" stroke="'+(i%2?'#1d6a48':'#2a7a52')+'" stroke-width="'+(10+i%3*4)+'" fill="none" stroke-linecap="round" opacity=".85"'+an('sway',4+i%3,-i,'ease-in-out','--s:6deg')+'/></g>').join('');
  // the great fish: a long, slow pass with a breathing body and a sweeping tail
  b+=E(640,560,520,240,'url(#jn-glow)');
  b+='<g'+an('bob',9,0,'ease-in-out','--b:-18px')+'><g transform="translate(640 560)">'
   +'<g class="ship"'+an('sway',5,0,'ease-in-out','--s:6deg;transform-origin:100% 50%')+'><path d="M-420 20Q-520 -50 -580 -170Q-480 -74 -444 -10Q-506 80 -574 200Q-470 118 -404 60Z" fill="#2c5878"/></g>'
   +P('M-440 34Q-330 -180 -20 -170Q300 -170 440 -40Q360 110 60 150Q-250 160 -440 34Z','url(#jn-f)')
   +P('M-400 56Q-130 116 170 110Q340 98 420 20Q340 126 50 150Q-260 160 -400 56Z','url(#jn-b)',.9)
   +range(-300,260,36).map(x=>SP('M'+x+' '+f(90+Math.abs(x)*.02)+'Q'+(x+20)+' 112 '+(x+46)+' '+f(110-Math.abs(x)*.03),'#6e8e9e',2.4,.55)).join('')
   +SP('M-230 -100Q-60 -150 140 -124','#86b2ca',6,.5)+SP('M330 2Q372 10 410 -10','#163448',4,.7)
   +C(300,-70,15,'#06121c')+C(305,-75,5,'#fff',.85)
   +'<g class="ship"'+an('sway',4,-1,'ease-in-out','--s:9deg;transform-origin:0% 0%')+'><path d="M-40 96Q-130 160 -228 170Q-160 106 -114 74Z" fill="#2c5878"/></g>'
   +P('M-120 -166Q-80 -230 -20 -172Z','#2c5878')+'</g></g>';
  b+=risers(3,30,640,520,600,{dur:[4,8],r:[3,9],stroke:'#d4f6ff',sw:2,rise:500,wob:70,op:.6,sc:1.8})
   +risers(13,40,800,700,1600,{dur:[10,18],r:[.8,1.8],fill:'#cfefff',rise:-260,wob:60,op:.45,sc:1})+vig('jn-v');
  return {defs,body:b};
};

/* PAUL'S JOURNEYS: a ship running for harbour at dusk, a lit city on the headland */
S.paul=()=>{
  const defs=grad('pl-s',[[0,'#141c4e'],[.38,'#5a3a7a'],[.62,'#d86a6a'],[.82,'#f6a050'],[1,'#ffd890']])+radial('pl-sun',[[0,'#fff6d0',.95],[.3,'#ffd27a',.6],[1,'#ff9a4a',0]])
   +grad('pl-w',[[0,'#3a4a8a'],[.4,'#1e2e64'],[1,'#0a1434']])+grad('pl-path',[[0,'#ffd890',0],[.5,'#ffe0a0',.8],[1,'#ffd890',0]],1,0)+VIG('pl-v');
  let b=rect('url(#pl-s)')+stars(5,46,240);
  b+=C(420,486,330,'url(#pl-sun)',null,an('glow',7,0,'ease-in-out','--g:.75'))+C(420,486,54,'#fff4c8');
  // high clouds lit pink and gold, drifting
  b+=drift(cloud(1000,150,520,70,'#6a3a6a','#f4a070',.75,3)+cloud(260,230,360,50,'#7a4070','#ffb07a',.6,4),70,-60)+drift(cloud(1380,300,300,40,'#a04a62','#ffc080',.55,5),50,40);
  // distant islands, layered by haze
  b+=P('M0 512Q120 470 260 492T520 500V520H0Z','#8a4a66',.55)+P('M620 516Q740 484 860 500T1000 516Z','#7a4060',.6);
  // the headland city: colonnades, roofs and a beacon, with lit windows
  b+=P('M880 520Q1000 430 1180 450Q1380 400 1600 450V560H880Z','#3a2042');
  b+=P('M1040 470V420H1240V470ZM1026 420H1254L1140 384Z','#4c2c54')+range(1056,1224,24).map(x=>'<rect x="'+x+'" y="420" width="9" height="50" fill="#2a1630"/>').join('')
   +P('M1290 462V418H1400V462ZM1282 418H1408L1345 396Z','#44284c')+P('M960 500V468H1030V500Z','#3c2246')+P('M1430 452V430H1520V452Z','#3c2246');
  b+=[[1066,446],[1150,446],[1210,450],[1310,440],[1352,444],[980,482],[1450,440],[1496,444],[1250,470]].map(([x,y],i)=>'<rect x="'+x+'" y="'+y+'" width="7" height="11" fill="#ffd27a"'+an('tw',2+i*.5,-i*.4)+'/>').join('');
  b+='<rect x="1540" y="380" width="16" height="90" fill="#3a2042"/>'+C(1548,374,10,'#ffe08a',null,an('glow',1.8,0,'ease-in-out','--g:.4'))+C(1548,374,60,'url(#pl-sun)',.5,an('glow',1.8,0,'ease-in-out','--g:.2'));
  // the sea: a gold path under the sun, swells in layers
  b+='<rect y="520" width="1600" height="380" fill="url(#pl-w)"/><rect x="250" y="520" width="340" height="380" fill="url(#pl-path)" opacity=".45"'+an('glow',3,0,'ease-in-out','--g:.25')+'/>';
  b+=G('',range(0,14,1).map(i=>'<rect x="'+(330+((i*37)%180))+'" y="'+(530+i*24)+'" width="'+(40+(i*13)%60)+'" height="3" fill="#fff0c0" opacity=".7"'+an('tw',1.2+(i%4)*.4,-i*.3)+'/>').join(''));
  b+=scroll(wave(560,10,'#4a5a9a',.5,160),40)+scroll(crest(566,10,'#ffd0a0',.35,160,2),40);
  // the ship: two square sails filling, oars and a wake
  b+='<g'+an('bob',4,0,'ease-in-out','--b:-10px')+'><g transform="translate(700 606) scale(1.4)"><g class="ship"'+an('pitch',6,0,'ease-in-out')+'>'
   +P('M-120 0Q-100 44 -50 50H80Q120 44 140 -10Q50 10 -120 0Z','#5a3a22')+SP('M-114 6Q0 18 132 -4','#c9a46a',4)+range(-80,80,26).map(x=>SP('M'+x+' 20L'+(x-14)+' 52','#3a2412',3)).join('')
   +SP('M-10 4V-190','#3a2412',8)+SP('M90 -6V-110','#3a2412',6)+SP('M-90 -178H70','#3a2412',4)+P('M-86 -176Q-14 -160 66 -176Q84 -120 66 -58Q-14 -40 -86 -58Q-100 -118 -86 -176Z','#f0e2c4')+P('M-86 -176Q-100 -118 -86 -58Q-70 -118 -86 -176Z','#c8b48e',.7)
   +SP('M-88 -122Q-10 -104 70 -122','#b84a3a',10,.75)+P('M66 -104Q96 -94 122 -104Q130 -74 122 -44Q96 -36 66 -44Z','#e6d6b4')+SP('M-140 -6L-180 -40','#3a2412',4)
   +'</g></g></g>';
  b+=scroll(wave(700,20,'#22336e',.9,220),26)+scroll(crest(704,20,'#c8d4ff',.3,220,3),26)+scroll(wave(800,30,'#0e1a46',1,260),17)+scroll(crest(804,30,'#a8b8f0',.28,260,4),17);
  // gulls, and a foreground headland of rock and cypress on the left
  b+=[[300,190,1],[360,150,.8],[250,150,.7],[1180,250,.6]].map(([x,y,s],i)=>G('translate('+x+' '+y+') scale('+s+')',G('',P('M0 0C-8 -9 -18 -10 -30 -4C-22 -2 -14 2 0 6C14 2 22 -2 30 -4C18 -10 8 -9 0 0Z','#2a1830'),an('flap',.7+i*.1,-i*.2)))).join('');
  b+=P('M0 900V700Q60 640 140 660Q200 600 260 650Q300 700 340 760L380 900Z','#120a1c')+[70,150,210].map((x,i)=>G('translate('+x+' '+(640+(i%2)*14)+')',G('',P('M0 0Q-14 -60 0 -150Q14 -60 0 0Z','#0a0612'),an('sway',6+i,-i,'ease-in-out','--s:1.5deg;transform-origin:50% 100%')))).join('');
  b+=vig('pl-v');
  return {defs,body:b};
};

/* JOSEPH'S CUP: a moonlit night by the river, the great granaries, donkeys laden with grain, a silver cup in an open sack */
S.joseph=()=>{
  const defs=grad('jo-s',[[0,'#080826'],[.55,'#2e2662'],[.85,'#6a3e6e'],[1,'#a0566a']])+radial('jo-m',[[0,'#fff6d8',.9],[1,'#fff6d8',0]])+radial('jo-f',[[0,'#ffb347',.75],[1,'#ffb347',0]])
   +radial('jo-c',[[0,'#f2f6ff',.85],[1,'#f2f6ff',0]])+grad('jo-d',[[0,'#5a3c56'],[1,'#160e1c']])+grad('jo-r',[[0,'#3a3a7a'],[1,'#141432']])
   +grad('jo-cup',[[0,'#ffffff'],[.45,'#dfe6f2'],[.55,'#a8b4c8'],[1,'#eef2fa']],1,0)+grad('jo-sk',[[0,'#d8b880'],[1,'#8a6a3e']])+VIG('jo-v');
  let b=rect('url(#jo-s)')+stars(14,140,440);
  b+=C(1230,190,210,'url(#jo-m)',null,an('glow',8,0,'ease-in-out','--g:.55'))+C(1230,190,56,'#fff6d8')+C(1214,180,10,'#e8dcc0',.6)+C(1246,206,7,'#e8dcc0',.5);
  b+=drift(cloud(420,250,420,46,'#2a2050','#5a4a8a',.7,8)+cloud(1000,320,300,34,'#2a2050','#6a5a9a',.55,9),80,60);
  // the granaries of Egypt: tall domed stores along the far bank
  b+=P('M0 510Q300 480 600 500T1200 490T1600 506V560H0Z','#3a2a4a');
  b+=[[160,500,1],[260,504,.8],[520,496,1.2],[640,500,.9],[1380,498,1.1],[1480,504,.8]].map(([x,y,s])=>G('translate('+x+' '+y+') scale('+s+')',P('M-40 0V-60Q-40 -110 0 -118Q40 -110 40 -60V0Z','#2a1c38')+P('M0 -118Q40 -110 40 -60V0H14V-60Q14 -104 0 -118Z','#1c1228')+P('M-8 -74H8V-62H-8Z','#ffb347',.7))).join('');
  b+=[90,380,450,760,1290,1560].map((x,i)=>palm(x,508,.75+(i%3)*.12,'#1a1028',i)).join('');
  // the river, holding the moon
  b+='<rect y="540" width="1600" height="60" fill="url(#jo-r)"/>'+G('',range(0,8,1).map(i=>'<rect x="'+(1170+((i*29)%90))+'" y="'+(548+i*6)+'" width="'+(30+(i*17)%50)+'" height="2.5" fill="#fff6d8" opacity=".6"'+an('tw',1.4+(i%3)*.5,-i*.3)+'/>').join(''));
  b+='<path d="M0 590Q300 560 640 584T1200 576T1600 592V900H0Z" fill="url(#jo-d)"/>';
  // the brothers' donkeys, laden with sacks, crossing the far bank
  b+=G('',[0,1,2,3,4].map(i=>G('translate('+(i*130)+' 584)',G('',E(0,-30,30,14,'#140a18')+P('M24 -34L40 -56L46 -50L34 -30Z','#140a18')+SP('M-18 -20V0M-6 -20V0M10 -20V0M20 -20V0','#140a18',5)+E(-4,-46,20,12,'#2a1c22')+(i%2?person(-50,0,.9,'#140a18','staff',i):''),an('bob',.6,-i*.15,'ease-in-out','--b:-3px')))).join(''),an('cross',70,0,'linear','--from:1700px;--to:-700px'));
  // a camp: tents with lamplight
  b+=[[240,720,1],[1360,736,1.2]].map(([x,y,s])=>G('translate('+x+' '+y+') scale('+s+')',P('M-110 0L0 -100L110 0Z','#2a1a2e')+P('M-110 0L0 -100L-20 0Z','#1c1022')+P('M-26 0L0 -50L26 0Z','#ffb347',.6,an('glow',2.4,0,'ease-in-out','--g:.95'))+E(0,4,60,10,'#ffb347',.25))).join('');
  b+=E(800,780,460,160,'url(#jo-f)',null,an('glow',3,0,'ease-in-out','--g:.55'));
  // the open sack of grain, and the silver cup on top of it
  b+='<g transform="translate(800 830)">'+P('M-150 80Q-178 -10 -128 -70Q-120 -92 -100 -96H100Q120 -92 128 -70Q178 -10 150 80Z','url(#jo-sk)')
   +P('M-112 -96Q-130 -126 -96 -132Q0 -150 96 -132Q130 -126 112 -96Q0 -80 -112 -96Z','#b8945a')+P('M-96 -112Q0 -136 96 -112Q0 -96 -96 -112Z','#f0d48a')
   +range(-80,80,13).map((x,i)=>E(x,-114+((i*7)%8)-Math.abs(x)*.05,5,3,'#e8c470',.95)).join('')
   +SP('M-140 -10Q-60 6 10 -6M-120 30Q-30 46 60 34M40 -60Q90 -50 130 -30','#7a5a30',3,.45)+SP('M-150 80Q0 96 150 80','#4a3418',4,.5)+'</g>';
  b+='<g transform="translate(800 722)">'+C(0,-40,140,'url(#jo-c)',null,an('glow',4,0,'ease-in-out','--g:.45'))
   +P('M-56 -134H56L50 -96Q40 -62 12 -46V4H46V24H-46V4H-12V-46Q-40 -62 -50 -96Z','url(#jo-cup)')+P('M-56 -134H56L53 -116H-53Z','#ffffff')
   +SP('M-28 -100Q-24 -72 -8 -56','#8a98b0',4)+SP('M-12 -46V4','#c8d2e2',3)+'<path d="M-4 -160V-178M8 -152L18 -166M-16 -152L-26 -166" stroke="#fff" stroke-width="3" opacity=".8"'+an('tw',1.6)+'/></g>';
  b+=risers(9,18,240,690,60,{dur:[2.4,4.6],r:[1.5,3.4],fill:'#ffd27a',rise:260,wob:50,op:.9})+risers(10,14,800,700,200,{dur:[4,7],r:[1.2,2.4],fill:'#ffe9b0',rise:200,wob:60,op:.7})
   +P('M0 900V840Q120 812 220 842L260 900Z','#0c0612')+P('M1600 900V830Q1480 812 1380 846L1340 900Z','#0c0612')+vig('jo-v');
  return {defs,body:b};
};


/* GALILEE: a night storm on the lake, a fishing boat pitching, and one break in the cloud where calm is coming */
S.galilee=()=>{
  const defs=grad('ga-s',[[0,'#04070d'],[.45,'#14262e'],[.8,'#2e4a52'],[1,'#4a6a6e']])+grad('ga-w',[[0,'#1c3a44'],[.5,'#0e2430'],[1,'#040c12']])
   +radial('ga-l',[[0,'#fff6d8',.55],[1,'#fff6d8',0]])+grad('ga-sh',[[0,'#ffe9b0',.75],[1,'#ffe9b0',0]])+radial('ga-lit',[[0,'#dfeeff',.85],[1,'#dfeeff',0]])
   +grad('ga-cl',[[0,'#1a242c'],[1,'#0a1016']])+radial('ga-lamp',[[0,'#ffcf6a',.8],[1,'#ffcf6a',0]])+VIG('ga-v');
  let b=rect('url(#ga-s)');
  // heavy cloud in three layers, lit from inside by the lightning
  b+=E(420,120,420,170,'url(#ga-lit)',0,' style="animation:tlb-flash 7s linear infinite"')+E(1150,90,360,150,'url(#ga-lit)',0,' style="animation:tlb-flash 9.3s linear -3s infinite"');
  b+=drift(cloud(300,150,700,120,'#0e161c','#2a3c46',.95,11)+cloud(1200,120,800,130,'#0c1418','#26363e',.95,12),24,-70);
  b+=drift(cloud(700,250,900,100,'#121c22','#34484e',.85,13)+cloud(1500,240,500,90,'#121c22','#30444a',.8,14),18,90);
  // the break in the cloud: a shaft of moonlight on far water
  b+='<path d="M1080 0L1460 0L1580 540L940 540Z" fill="url(#ga-sh)" opacity=".26"'+an('glow',6,0,'ease-in-out','--g:.5')+'/>'+E(1260,560,380,46,'url(#ga-l)',null,an('glow',5,0,'ease-in-out','--g:.9'));
  // the far shore: hills and the lights of a village
  b+=P('M0 486Q180 430 380 462T760 448T1100 470T1600 456V540H0Z','#0b1618')+[[230,470],[262,466],[300,474],[340,468],[1460,462]].map(([x,y],i)=>C(x,y,3.4,'#ffd27a',null,an('tw',1.4+i*.3,-i*.2))).join('');
  // the lake: swells in layers, crests breaking into foam
  b+='<rect y="500" width="1600" height="400" fill="url(#ga-w)"/>'+scroll(wave(540,18,'#2e5a66',.6,180),30)+scroll(crest(544,18,'#c8e4ea',.35,180,2),30)
   +scroll(wave(620,34,'#1e4250',.9,260),20)+scroll(crest(624,34,'#e0f2f4',.5,260,4),20);
  // the boat: a pitching hull, a reefed sail, men hauling, one asleep at the stern, a lamp swinging
  b+='<g'+an('bob',2.6,0,'ease-in-out','--b:-22px')+'><g transform="translate(770 600) scale(1.55)"><g class="ship"'+an('pitch',3.4,0,'ease-in-out')+'>'
   +E(0,-60,120,90,'url(#ga-lamp)',.6,an('glow',1.2,0,'ease-in-out','--g:.3'))
   +P('M-110 0Q-90 46 -40 50H74Q112 44 130 -10Q50 10 -110 0Z','#4a2e1a')+SP('M-104 6Q10 16 124 -6','#8a6a46',3)
   +SP('M0 4V-160','#2a180c',7)+P('M-2 -150Q60 -116 70 -24Q26 -14 -2 -22Z','#cdbf9a',.88)+SP('M-2 -96L64 -70','#8a7a5a',2,.6)
   +SP('M0 -150L-100 -6M0 -150L118 -12','#2a180c',1.6,.6)
   +person(-70,-4,.95,'#140a06','staff',1)+person(-42,-6,.9,'#140a06','stand',2)+person(36,-8,.9,'#140a06','stand',3)
   +P('M80 -8Q90 -22 112 -16L114 -6Z','#140a06')+C(84,-18,6,'#140a06')
   +G('translate(52 -60)',G('',SP('M0 0V18','#2a180c',2)+P('M-6 18H6L4 30H-4Z','#ffcf6a')+C(0,24,10,'#ffcf6a',.35),an('sway',1.6,0,'ease-in-out','--s:14deg;transform-origin:50% 0%')))
   +'</g></g></g>';
  b+=scroll(wave(760,44,'#0e2a34',1,300),11)+scroll(crest(764,44,'#d8eef0',.55,300,5),11)
   +risers(21,26,800,740,1500,{dur:[1.2,2.2],r:[2,6],fill:'#e8f6f8',rise:120,wob:120,op:.6,sc:1.4});
  b+=rain(31,.3,40,22,140,.8)+rain(32,.18,26,34,120,1.1);
  b+=rect('#e8f4ff',0,900,0).replace('/>',' style="animation:tlb-flash 7s linear infinite"/>')
   +SP('M1010 0L960 130L1000 140L940 290L970 296L930 380','#fff',5,0,' style="animation:tlb-flash 7s linear infinite"')
   +SP('M300 0L330 110L300 118L340 230','#fff',4,0,' style="animation:tlb-flash 9.3s linear -3s infinite"');
  b+=vig('ga-v');
  return {defs,body:b};
};

/* THE SCROLL CAVE: torchlight in a cave above the sea of salt, jars along the wall, a scroll unrolled */
S.scroll=()=>{
  const defs=grad('sc-r',[[0,'#170d08'],[.45,'#3e2818'],[1,'#22150c']])+radial('sc-t',[[0,'#ffb347',.75],[1,'#ffb347',0]])+radial('sc-s',[[0,'#ffe9b0',.8],[1,'#ffe9b0',0]])
   +grad('sc-n',[[0,'#0a0f2c'],[.7,'#3a3a6a'],[1,'#8a6a7a']])+grad('sc-sea',[[0,'#4a5a8a'],[1,'#1c2448']])+grad('sc-p',[[0,'#f6e8c4'],[1,'#d8c294']])
   +grad('sc-j',[[0,'#c08a5a'],[.5,'#9a6a44'],[1,'#5a3a22']],1,0)+VIG('sc-v');
  let b=rect('url(#sc-r)');
  // the cave mouth: a night view of cliffs and a pale sea far below
  b+='<path d="M1090 600V360Q1090 200 1280 190Q1470 200 1470 360V600Z" fill="url(#sc-n)"/>'
   +'<g clip-path="none">'+stars(8,24,300,'#fff',1110,1450).replace(/cy="(\d+(\.\d)?)"/g,(m,v)=>'cy="'+(210+(+v%220))+'"')+'</g>'
   +C(1380,270,14,'#f4ecd0')+P('M1092 470Q1200 430 1300 456T1470 446V600H1092Z','#5a4a6a')+P('M1092 520H1470V600H1092Z','url(#sc-sea)')
   +G('',range(0,5,1).map(i=>'<rect x="'+(1310+i*21)+'" y="'+(526+i*9)+'" width="'+(30-i*3)+'" height="2" fill="#f4ecd0" opacity=".55"'+an('tw',1.6+i*.3,-i*.4)+'/>').join(''))
   +P('M1060 620V360Q1060 170 1280 160Q1500 170 1500 360V620H1470V368Q1470 204 1280 196Q1090 204 1090 368V620Z','#2a1a10');
  // rock: stalactites, ledges and a back wall in two depths
  b+=range(-20,1560,46).map((x,i)=>P('M'+x+' 0H'+(x+56)+'L'+(x+26+((i*13)%14))+' '+(70+(i*47)%150)+'Z',i%3?'#140b06':'#1c1009')).join('');
  b+=P('M0 300Q120 260 220 330Q300 380 360 360V700H0Z','#2a1a10',.8)+P('M1600 260Q1540 300 1520 380V700H1600Z','#1e120a');
  // torchlight: a glow that breathes and shadows that lean with it
  b+=E(320,340,460,420,'url(#sc-t)',null,an('glow',2.2,0,'ease-in-out','--g:.55'));
  b+=SP('M300 720L320 330','#3a2412',16)+SP('M300 720L320 330','#5a3a1e',5,.6)+P('M296 344Q312 330 330 344L326 356H300Z','#2a180c')
   +'<g transform="translate(314 338)"><g class="flame"'+an('flick',.9,0)+'>'+P('M-22 0Q-40 -44 -12 -88Q-4 -60 10 -50Q30 -30 18 0Z','#ff7a22')+P('M-14 0Q-26 -30 -8 -62Q0 -40 10 -32Q18 -16 10 0Z','#ffb347')+P('M-7 0Q-12 -18 -3 -36Q4 -22 7 -14Q9 -6 4 0Z','#fff0b0')+'</g></g>'
   +risers(4,16,314,270,24,{dur:[1.6,3.2],r:[1.2,3],fill:'#ffd27a',rise:220,wob:40,op:.9});
  // the floor and the shelf of jars, each with a lid, two with scrolls showing
  b+=P('M0 660Q400 620 800 650T1600 640V900H0Z','#241408')+SP('M0 702Q800 672 1600 700','#150c08',4,.5);
  b+=[[560,640,1],[640,652,.82],[720,646,.95],[990,650,1.05],[1066,660,.8]].map(([x,y,s],i)=>G('translate('+x+' '+y+') scale('+s+')',
     P('M-32 0Q-50 -34 -36 -66Q-24 -84 -14 -88V-100H14V-88Q24 -84 36 -66Q50 -34 32 0Z','url(#sc-j)')+E(0,-104,22,8,'#6a4426')+E(0,-110,16,6,'#8a5a36')
     +SP('M-40 -44H40','#4a2e16',3,.6)+(i%2?P('M10 -100L22 -132L30 -128L20 -98Z','#f0e2c0'):'')+E(-12,-50,6,22,'#e8c49a',.25))).join('');
  // the scroll, unrolled across a low stone table, its lines of writing
  b+=E(820,640,360,120,'url(#sc-s)',null,an('glow',4,0,'ease-in-out','--g:.5'));
  b+='<g transform="translate(820 652)">'+P('M-230 -30H230V36H-230Z','#4a2e1a')+P('M-230 -30H230V-20H-230Z','#6a4426')
   +P('M-196 -66Q0 -84 196 -66V-34Q0 -52 -196 -34Z','url(#sc-p)')+E(-196,-50,13,24,'#cdb486')+E(196,-50,13,24,'#cdb486')+E(-196,-50,5,18,'#a8905e')+E(196,-50,5,18,'#a8905e')
   +[-1,0,1].map(c=>range(0,3,1).map(k=>SP('M'+(c*120-46)+' '+(-70+k*9+Math.abs(c)*2)+'h'+(84-k*6),'#6a4a2a',2,.55,' stroke-dasharray="6 3 10 3 4 3"')).join('')).join('')
   +P('M60 -58L96 -66L100 -40L64 -36Z','#2a1a10',.15)+'</g>';
  b+=risers(6,26,820,600,700,{dur:[6,12],r:[1.2,2.6],fill:'#f5deae',rise:280,wob:90,op:.5,sc:1.2});
  b+=P('M0 900V800Q140 760 260 800Q330 830 380 900Z','#0e0805')+P('M1600 900V780Q1500 760 1420 800L1360 900Z','#0e0805')+vig('sc-v');
  return {defs,body:b};
};

/* NOAH'S ARK: morning after the flood, a rainbow, the ark on the mountain's shoulder, animals going out two by two, a dove with a leaf */
S.ark=()=>{
  const defs=grad('ak-s',[[0,'#5aa6dc'],[.55,'#a8d8f0'],[.85,'#ffe8c4'],[1,'#ffd8a0']])+radial('ak-sun',[[0,'#fff8d0',.95],[.4,'#ffe8a0',.5],[1,'#ffe08a',0]])
   +grad('ak-w',[[0,'#6ab4d4'],[.4,'#3a8ab4'],[1,'#1a5a82']])+grad('ak-h',[[0,'#7a4e2c'],[1,'#4a2c16']])+grad('ak-m',[[0,'#8a96b4'],[1,'#5a6684']])
   +grad('ak-rb',[[0,'#fff',1],[.5,'#fff',1],[.7,'#fff',0]])+'<mask id="ak-rm"><rect width="1600" height="900" fill="url(#ak-rb)"/></mask>'+VIG('ak-v');
  let b=rect('url(#ak-s)');
  b+=C(1300,230,300,'url(#ak-sun)',null,an('glow',6,0,'ease-in-out','--g:.75'))+C(1300,230,58,'#fffbe6');
  b+=range(0,7,1).map(i=>'<path d="M1300 230L'+f(1300+Math.cos(i*.5+2.2)*1400)+' '+f(230+Math.sin(i*.5+2.2)*1400)+'L'+f(1300+Math.cos(i*.5+2.26)*1400)+' '+f(230+Math.sin(i*.5+2.26)*1400)+'Z" fill="#fff8d8" opacity=".12"'+an('glow',6+i,-i,'ease-in-out','--g:.03')+'/>').join('');
  b+='<g mask="url(#ak-rm)" opacity=".62">'+['#e86a5a','#f0a04a','#f3d84c','#6fcf8a','#5aa8e8','#8a6ad8'].map((c,i)=>'<path d="M'+(170+i*14)+' 680A'+(630-i*14)+' '+(630-i*14)+' 0 0 1 '+(1430-i*14)+' 680" fill="none" stroke="'+c+'" stroke-width="15"/>').join('')+'</g>';
  b+=drift(cloud(260,170,380,60,'#ffffff','#ffffff',.85,21)+cloud(920,120,460,70,'#ffffff','#ffffff',.8,22),60,-80)+drift(cloud(1560,200,320,50,'#ffffff','#fff8e8',.75,23),45,-60);
  // mountains standing out of the water, the near one where the ark has come to rest
  b+=P('M820 520L1000 380L1080 430L1180 330L1300 420L1420 360L1600 500V560H820Z','#9aa6c2',.8)+P('M1180 330L1212 360L1188 356L1166 372Z','#fff')+P('M1420 360L1446 384L1424 380L1404 392Z','#fff');
  b+=P('M0 560Q160 470 360 440Q520 420 640 470Q720 500 760 560Z','url(#ak-m)');
  b+='<rect y="540" width="1600" height="360" fill="url(#ak-w)"/>'+scroll(wave(560,8,'#a6d8ec',.5,160),44)+scroll(crest(563,8,'#ffffff',.5,160,2),44);
  b+=P('M640 612Q760 578 880 582Q1040 568 1200 592Q1260 604 1300 624H640Z','#6e7a4a')+SP('M640 612Q760 578 880 582Q1040 568 1200 592','#a8b46a',4)+[[880,586],[1110,584]].map(([x,y])=>G('translate('+x+' '+y+')',SP('M0 0q-4 -12 2 -22M6 0q2 -10 8 -16','#4a6a2a',3))).join('');
  // the ark, resting, its door down like a ramp, lamplight inside
  b+='<g transform="translate(470 520)">'+P('M-330 -20Q-300 90 -140 100H200Q330 90 370 -50Q60 -10 -330 -20Z','url(#ak-h)')+SP('M-300 6Q0 40 340 -20','#a8774a',6)+SP('M-310 40Q0 72 330 20','#3a2010',3,.5)
   +range(-280,320,40).map(x=>SP('M'+x+' '+f(-14+x*.04)+'V'+f(80-Math.abs(x)*.04),'#3a2010',2,.35)).join('')
   +P('M-210 -22V-170H230V-40Z','#8a5c36')+P('M-232 -170L10 -264L262 -170Z','#5a3a20')+P('M-232 -170L10 -264L20 -250L-210 -164Z','#7a4e2a')
   +range(-170,190,60).map(x=>SP('M'+x+' -24V-150','#6a4426',4,.7)).join('')
   +'<rect x="-30" y="-134" width="40" height="52" rx="4" fill="#ffd27a"'+an('glow',3,0,'ease-in-out','--g:.7')+'/><rect x="60" y="-134" width="40" height="52" rx="4" fill="#ffd27a"/>'
   +P('M120 -40H190V-120H120Z','#2a180c')+P('M120 -40L180 60H250L190 -40Z','#9a6a40')+SP('M130 -36L196 60M150 -36L214 60','#6a4426',3,.6)+'</g>';
  // two by two down the ramp and away along the slope: elephants, giraffes, sheep
  const ele=(x,y,s,i)=>G('translate('+x+' '+y+') scale('+s+')',G('',E(0,-36,40,26,'#8a8a96')+C(38,-46,18,'#8a8a96')+SP('M52 -42Q64 -20 56 -4','#8a8a96',8)+P('M26 -60Q14 -40 28 -30Z','#7a7a86')+SP('M-26 -14V0M-10 -14V0M12 -14V0M26 -14V0','#7a7a86',10),an('bob',.9,-i*.2,'ease-in-out','--b:-3px')));
  const gir=(x,y,s,i)=>G('translate('+x+' '+y+') scale('+s+')',G('',E(0,-56,26,16,'#e0a848')+SP('M18 -62L40 -120','#e0a848',9)+E(46,-124,12,7,'#e0a848')+SP('M-16 -44V0M-4 -44V0M10 -44V0M20 -44V0','#c88a32',5)+C(-6,-58,4,'#8a5a22')+C(10,-52,4,'#8a5a22'),an('bob',.8,-i*.2,'ease-in-out','--b:-3px')));
  const shp=(x,y,s)=>G('translate('+x+' '+y+') scale('+s+')',E(0,-14,18,12,'#f4efe4')+C(18,-18,7,'#3a3030')+SP('M-10 -4V4M8 -4V4','#3a3030',3));
  b+=ele(770,594,.9,0)+ele(840,604,.84,1)+gir(980,576,.85,2)+gir(1040,582,.8,3)+shp(1140,588,1)+shp(1170,592,.9)+shp(720,600,1);
  b+=scroll(wave(700,16,'#2e7aa8',.9,220),26)+scroll(crest(704,16,'#e8f6ff',.45,220,3),26)+scroll(wave(800,24,'#1c5a82',1,260),16)+scroll(crest(804,24,'#cfeaf8',.35,260,3),16);
  // the dove, coming back with an olive leaf
  b+=G('',G('translate(1480 300) scale(1.5)',G('',P('M0 0C-8 -9 -18 -10 -30 -4C-22 -2 -14 2 0 6C14 2 22 -2 30 -4C18 -10 8 -9 0 0Z','#fff'),an('flap',.55,0))+E(-4,4,10,5,'#fff')+P('M-14 6q-12 -2 -18 6q10 4 18 -2Z','#6aaa4a')),an('cross',26,0,'linear','--from:200px;--to:-1700px'));
  b+=[[300,200],[340,230],[1080,170]].map(([x,y],i)=>G('translate('+x+' '+y+') scale(.6)',G('',P('M0 0C-8 -9 -18 -10 -30 -4C-22 -2 -14 2 0 6C14 2 22 -2 30 -4C18 -10 8 -9 0 0Z','#4a5a6a'),an('flap',.7+i*.1,-i*.2)))).join('');
  b+=vig('ak-v');
  return {defs,body:b};
};

/* THE TEN LAMPS: midnight in the village, the wedding house lit, the procession's torches coming over the hill, five lamps burning and five gone dry */
S.lamps=()=>{
  const defs=grad('lp-s',[[0,'#04051a'],[.55,'#16143c'],[1,'#3a2a5e']])+radial('lp-d',[[0,'#ffd27a',.9],[1,'#ffb347',0]])+radial('lp-f',[[0,'#ffcf6a',.8],[1,'#ffb347',0]])
   +radial('lp-t',[[0,'#ffb347',.9],[1,'#ff8a3c',0]])+grad('lp-g',[[0,'#2a1e40'],[1,'#0a0716']])+grad('lp-wall',[[0,'#4a3a5a'],[1,'#2a2038']])+radial('lp-m',[[0,'#fff6d8',.5],[1,'#fff6d8',0]])+VIG('lp-v');
  let b=rect('url(#lp-s)')+stars(31,150,430);
  b+=C(250,140,150,'url(#lp-m)')+C(250,140,38,'#fff6d8')+C(240,132,8,'#e8dcc0',.5);
  // the hills, and the bridegroom's procession: torches winding down toward the village
  b+=P('M0 470Q260 400 520 440T1040 420T1600 440V560H0Z','#1c1838')+P('M0 500Q300 470 640 486T1300 478T1600 490V560H0Z','#14102a');
  b+=G('translate(1040 432)',G('',range(0,8,1).map(i=>G('translate('+(i*34)+' '+f(-i*6+Math.sin(i)*6)+')',C(0,0,16,'url(#lp-t)',null,an('glow',.9+i*.1,-i*.2,'ease-in-out','--g:.45'))+C(0,0,3.4,'#ffe9a0'))).join(''),ab('walk',40,0,'linear','--wx:-280px;--wy:56px')));
  // olive trees and the village houses, roofs flat, one window lit here and there
  b+=[[90,520,1.1],[1520,516,1.3]].map(([x,y,s],i)=>G('translate('+x+' '+y+') scale('+s+')',SP('M0 0Q-6 -30 4 -60','#0e0a1c',8)+E(0,-74,46,30,'#0e0a1c')+E(-26,-66,26,18,'#0e0a1c')+E(28,-64,24,16,'#0e0a1c'))).join('');
  b+=[[190,500,90,70],[1260,490,120,80],[1390,500,90,60]].map(([x,y,w,h],i)=>P('M'+x+' '+y+'V'+(y-h)+'H'+(x+w)+'V'+y+'Z','#1c1630')+'<rect x="'+(x+w*.4)+'" y="'+(y-h*.6)+'" width="12" height="16" fill="#ffcf6a" opacity=".8"'+an('tw',3+i,-i)+'/>').join('');
  // the wedding house: garlands of little lamps, a door thrown open
  b+=P('M540 520V320H1060V520Z','url(#lp-wall)')+P('M520 320H1080V300H520Z','#3a2c4a')+range(540,1040,34).map((x,i)=>'<rect x="'+x+'" y="'+(300-(i%2?10:0))+'" width="22" height="'+(i%2?10:0)+'" fill="#3a2c4a"/>').join('')
   +range(0,5,1).map(k=>SP('M540 '+(360+k*34)+'H1060','#2a2038',2,.35)).join('')+[[590,380],[980,380]].map(([x,y],i)=>'<rect x="'+x+'" y="'+y+'" width="34" height="44" rx="14" fill="#ffcf6a" opacity=".85"'+an('glow',3+i,-i,'ease-in-out','--g:.6')+'/>').join('')
   +P('M1060 520L1140 520L1140 500L1120 500L1120 480L1100 480L1100 460L1080 460L1080 440L1060 440Z','#33284a')
   +G('translate(560 320)',range(0,7,1).map(i=>E(i*14,8+Math.sin(i)*6,12,9,'#1e3a24',.9)).join('')+SP('M0 6Q-8 80 4 200','#2a1e18',4,.7));
  b+=SP('M540 322Q670 360 800 322Q930 360 1060 322','#5a4a3a',2)+range(0,12,1).map(i=>{const t=i/12,x=540+t*520,y=322+Math.sin(t*Math.PI*2)*-1*0+ (Math.abs(((t*2)%1)-.5)<.5? (18*Math.sin(((t*2)%1)*Math.PI)):0);return C(x,y,4.5,'#ffd27a',null,an('tw',1.5+(i%4)*.3,-i*.2));}).join('');
  b+=P('M660 520V380Q660 330 800 330Q940 330 940 380V520Z','url(#lp-d)',null,an('glow',3.6,0,'ease-in-out','--g:.85'))+P('M700 520V396Q700 360 800 360Q900 360 900 396V520Z','#fff0c0')
   +person(770,520,1.6,'#3a2a2a','stand',1)+person(830,520,1.5,'#3a2a2a','child',2)
   +'<path d="M600 900L760 530H840L1000 900Z" fill="#ffd27a" opacity=".24"'+an('glow',4,0,'ease-in-out','--g:.45')+'/>';
  b+=P('M0 560Q400 540 800 556T1600 548V900H0Z','url(#lp-g)');
  // ten lamps on the ground: five burning, five gone out with a last thread of smoke
  const lampX=range(140,1460,146.6);
  lampX.forEach((x,i)=>{const on=i%2===0,y=740+(i%2?14:0)+Math.abs(i-4.5)*7;
    b+='<g transform="translate('+f(x)+' '+f(y)+')">'+(on?C(0,-30,160,'url(#lp-f)',null,an('glow',2.2+i*.2,-i*.3,'ease-in-out','--g:.5')):'')
     +E(4,40,64,10,'#000',.35)+P('M-50 0Q-56 32 -22 40H32Q64 32 60 0Q20 8 -50 0Z',on?'#d8b25a':'#6a5a4a')+SP('M56 6Q86 4 90 -10Q74 -12 60 -4',on?'#d8b25a':'#6a5a4a',6)
     +P('M-50 0Q-56 -12 -36 -15Q4 -24 40 -15Q62 -12 60 0Q20 8 -50 0Z',on?'#f0cf7a':'#8a7a68')+SP('M-30 22Q4 30 40 22',on?'#a8823a':'#4a3e32',2,.6)
     +(on?'<g class="flame"'+an('flick',.8+i*.05,-i*.1)+'>'+P('M-5 -14Q-24 -42 -4 -70Q2 -52 12 -44Q22 -28 4 -14Z','#ffb347')+P('M-3 -16Q-13 -33 -3 -50Q4 -40 6 -31Q8 -22 -1 -16Z','#fff0b0')+'</g>':C(0,-22,3,'#2a1a10'))+'</g>';
    if(!on) b+=risers(40+i,3,x,y-20,10,{dur:[3,6],r:[3,8],fill:'#8a8a9a',rise:150,wob:30,op:.35,sc:2.4});});
  b+=risers(77,26,800,640,1200,{dur:[5,10],r:[1.4,3],fill:'#ffe08a',rise:360,wob:120,op:.7})+vig('lp-v');
  return {defs,body:b};
};


/* NEHEMIAH'S WALL: dusk over the hills, the wall rising in courses, a gap with scaffolding, builders carrying stone and a guard with a spear */
S.nehemiah=()=>{
  const defs=grad('nh-s',[[0,'#141a4e'],[.45,'#5a3a72'],[.75,'#d06a5a'],[1,'#ffb060']])+radial('nh-f',[[0,'#ffb347',.75],[1,'#ffb347',0]])+radial('nh-sun',[[0,'#fff0c0',.95],[.4,'#ffb060',.5],[1,'#ff8a3c',0]])
   +grad('nh-g',[[0,'#4a3250'],[1,'#120a18']])+grad('nh-st',[[0,'#d8b48a'],[1,'#a8845a']])+grad('nh-st2',[[0,'#c8a47a'],[1,'#8a6a46']])+VIG('nh-v');
  let b=rect('url(#nh-s)')+stars(17,40,200);
  b+=C(1180,500,300,'url(#nh-sun)',null,an('glow',8,0,'ease-in-out','--g:.6'))+C(1180,500,60,'#ffe0a0',.9);
  b+=drift(cloud(380,170,420,50,'#6a3a6a','#ffa070',.7,31)+cloud(1300,230,360,40,'#7a4470','#ffb07a',.6,32),60,-50);
  // hills in three hazy layers, with a far tower or two
  b+=ridge(41,470,60,200,'#5a3460',.7)+ridge(42,500,50,160,'#3a2244',.9);
  b+=[[300,450],[1460,440]].map(([x,y])=>P('M'+x+' '+y+'V'+(y-60)+'H'+(x+36)+'V'+y+'Z','#2a1a34')+P('M'+(x-4)+' '+(y-60)+'H'+(x+40)+'V'+(y-70)+'H'+(x-4)+'Z','#2a1a34')).join('');
  // birds going home
  b+=[[700,200],[740,180],[780,210],[820,190]].map(([x,y],i)=>G('translate('+x+' '+y+') scale(.55)',G('',P('M0 0C-8 -9 -18 -10 -30 -4C-22 -2 -14 2 0 6C14 2 22 -2 30 -4C18 -10 8 -9 0 0Z','#2a1830'),an('flap',.6+i*.1,-i*.2)))).join('');
  // the wall: courses of dressed stone, a tower, a gate, and a gap still open
  const wall=(x0,x1,top,seed)=>{const r=rng(seed);let s='';for(let y=640;y>top;y-=32){const k=Math.round((640-y)/32);for(let x=x0-(k%2?30:0);x<x1;x+=60){const xx=Math.max(x,x0),ww=Math.min(x+56,x1)-xx;if(ww<8)continue;
     s+='<rect x="'+f(xx)+'" y="'+f(y-30)+'" width="'+f(ww)+'" height="29" rx="3" fill="url(#nh-st'+(r()<.5?'':'2')+')"/>';}}return s;};
  b+='<rect y="600" width="1600" height="300" fill="url(#nh-g)"/>';
  b+=wall(0,700,436,1)+wall(940,1600,420,2)+wall(700,940,580,3);
  b+=P('M140 640V300H280V640Z','url(#nh-st)')+wall(140,280,300,4)+range(140,260,40).map(x=>'<rect x="'+x+'" y="282" width="24" height="20" fill="#b8946a"/>').join('')+P('M180 640V560Q180 520 210 520Q240 520 240 560V640Z','#1a1020');
  b+=range(0,700,40).map(x=>'<rect x="'+x+'" y="418" width="24" height="20" fill="#b8946a"/>').join('')+range(940,1600,40).map(x=>'<rect x="'+x+'" y="402" width="24" height="20" fill="#b8946a"/>').join('');
  b+=E(820,600,180,40,'#e8c8a0',.15)+SP('M720 640V340M920 640V340M700 420H940M700 500H940M700 580H940','#4a2e18',8)+SP('M720 340L920 580M920 340L720 580','#4a2e18',4,.6);
  // the stone on the rope, swinging up to the gap
  b+=G('translate(820 340)',G('',SP('M0 0V120','#2a1a10',2)+'<rect x="-26" y="120" width="52" height="30" rx="3" fill="url(#nh-st)"/>',an('sway',3,0,'ease-in-out','--s:5deg;transform-origin:50% 0%')));
  // torches along the top, and their glow
  b+=[[60,410],[560,410],[1040,392],[1500,392]].map(([x,y],i)=>G('translate('+x+' '+y+')',SP('M0 0V-60','#3a2412',8)+C(0,-70,80,'url(#nh-f)',null,an('glow',1.8+i*.3,-i*.4,'ease-in-out','--g:.6'))
     +'<g class="flame"'+an('flick',.8,-i*.2)+'>'+P('M-9 -56Q-18 -80 0 -102Q6 -84 12 -76Q16 -62 6 -54Z','#ffb347')+P('M-4 -58Q-9 -72 0 -86Q5 -76 6 -68Q6 -60 1 -57Z','#fff0b0')+'</g>')).join('');
  // a guard on the wall with a spear, and builders carrying stones along the foot of it
  b+=G('translate(1180 402)',G('',P('M-10 0L-6 -44H6L10 0Z','#140a18')+C(0,-52,8,'#140a18')+SP('M14 6V-90','#140a18',3)+P('M10 -90L14 -104L18 -90Z','#140a18')+E(-14,-26,10,16,'#2a1a2a'),an('sway',5,0,'ease-in-out','--s:1.5deg;transform-origin:50% 100%')));
  b+=G('',[0,1,2,3,4].map(i=>person(i*70,700+(i%2)*10,1.25,'#0c0612',i%2?'carry':'stand',i)).join(''),an('cross',30,0,'linear','--from:-400px;--to:1900px'));
  b+=P('M0 900V820Q300 790 640 830T1300 820T1600 840V900Z','#0c0612')+[[100,852],[300,842],[460,858],[1180,850],[1300,862]].map(([x,y],i)=>'<rect x="'+x+'" y="'+(y-22)+'" width="'+(40+i%3*10)+'" height="24" rx="3" fill="#7a5a3a"/>').join('');
  b+=risers(23,20,820,700,700,{dur:[4,8],r:[2,5],fill:'#d8b88a',rise:160,wob:80,op:.4,sc:2.4})+vig('nh-v');
  return {defs,body:b};
};

/* JACOB'S LADDER: the desert under a river of stars, a sleeper with a stone for a pillow, and a stairway of light with messengers going up and down */
S.jacob=()=>{
  const defs=grad('jb-s',[[0,'#03041a'],[.5,'#141a46'],[.85,'#3a2a5e'],[1,'#5a3a6a']])+grad('jb-l',[[0,'#fff6d2',0],[.2,'#ffe9a0',.55],[1,'#fff6d2',.95]])
   +radial('jb-a',[[0,'#fff8e0',.9],[1,'#fff8e0',0]])+radial('jb-top',[[0,'#fffbe8',1],[.3,'#ffe9a0',.6],[1,'#ffd27a',0]])+grad('jb-mw',[[0,'#8a7ad8',0],[.5,'#b8a8ff',.35],[1,'#8a7ad8',0]],0,1)
   +radial('jb-gl',[[0,'#ffe9a0',.35],[1,'#ffe9a0',0]])+VIG('jb-v');
  let b=rect('url(#jb-s)')+stars(41,260,640);
  // the band of the galaxy across the sky
  b+='<g transform="rotate(-18 800 300)"><rect x="-200" y="160" width="2000" height="240" fill="url(#jb-mw)"'+an('glow',9,0,'ease-in-out','--g:.6')+'/></g>'+stars(42,140,520,'#e8e0ff');
  b+='<path d="M1380 90L1220 160" stroke="#fff" stroke-width="3" opacity="0" style="animation:tlw-shoot 9s linear infinite"/><path d="M300 60L170 120" stroke="#fff" stroke-width="2" opacity="0" style="animation:tlw-shoot 13s linear -5s infinite"/>';
  // the opening at the top of the stair
  b+=C(940,30,260,'url(#jb-top)',null,an('glow',4,0,'ease-in-out','--g:.75'));
  // the land: dunes and a terebinth tree, lit softly from the stair
  b+=P('M0 640Q300 590 620 612T1200 600T1600 620V900H0Z','#1a1230')+E(560,690,500,120,'url(#jb-gl)')+P('M0 700Q500 660 1000 690T1600 680V900H0Z','#0e0a1e');
  b+=G('translate(1330 690)',SP('M0 0Q-10 -60 8 -120','#0a0716',14)+SP('M4 -90L-50 -130M6 -110L60 -150','#0a0716',7)+E(0,-160,100,50,'#0a0716')+E(-60,-140,60,34,'#0a0716')+E(64,-150,56,32,'#0a0716'));
  // the stair: broad steps of light rising into the opening
  b+='<path d="M330 720L780 30H1100L560 720Z" fill="url(#jb-l)" opacity=".3"'+an('glow',5,0,'ease-in-out','--g:.5')+'/>';
  const step=t=>{const x0=360+t*500,x1=520+t*520,y=716-t*700;return 'M'+f(x0)+' '+f(y)+'L'+f(x1)+' '+f(y);};
  b+='<g'+an('glow',3,0,'ease-in-out','--g:.8')+'>'+SP('M360 716L860 16M520 716L1040 16','#fff3c0',8)+range(0,.96,.048).map(t=>SP(step(t),'#fff3c0',5,f(.9-t*.5))).join('')+'</g>';
  const angel=(dir,dl,k)=>'<g style="--ux:500px;--uy:-700px;animation:tlb-'+(dir?'up':'down')+' 16s linear '+dl+'s infinite"><g transform="translate('+(440+k*10)+' '+(700-k*6)+')">'
    +C(0,-26,50,'url(#jb-a)')+P('M-10 0L-7 -38H7L10 0Z','#fff8e0')+C(0,-46,7.5,'#fff8e0')+P('M-8 -32Q-40 -60 -34 -16Z M8 -32Q40 -60 34 -16Z','#fff8e0',.85)+'</g></g>';
  b+=angel(1,-1,0)+angel(1,-9,1)+angel(0,-5,2)+angel(0,-13,3)+angel(1,-5,4);
  // the sleeper: a rolled cloak, a stone for a pillow, a staff laid down
  b+='<g transform="translate(330 792)">'+E(0,10,180,22,'#000',.3)+P('M-150 0Q-140 -40 -60 -44Q40 -50 120 -30Q150 -20 140 6Q60 18 -150 0Z','#2a2244')+P('M-150 0Q-140 -40 -60 -44Q0 -48 40 -44Q-40 -30 -150 0Z','#3a3058')
   +E(-170,-18,30,20,'#4a4a5a')+E(-174,-24,20,10,'#5a5a6c')+C(-140,-38,14,'#3a2a2a')+SP('M-120 26L160 14','#3a2412',4,.8)+'</g>';
  b+=risers(19,28,700,640,500,{dur:[5,9],r:[1.4,3.2],fill:'#fff3c0',rise:560,wob:80,op:.8});
  b+=P('M0 900V850Q80 830 150 856L180 900Z','#05040f')+P('M1600 900V800Q1500 790 1430 830L1400 900Z','#05040f')+vig('jb-v');
  return {defs,body:b};
};

/* MOUNT SINAI: the mountain wrapped in cloud and fire, lightning in the smoke, the camp below with its fires, a boundary of stones */
S.sinai=()=>{
  const defs=grad('sn-s',[[0,'#08061c'],[.5,'#261a4e'],[1,'#6a3a62']])+radial('sn-f',[[0,'#ffb347',.95],[.4,'#ff7a2c',.6],[1,'#ff6a2c',0]])+grad('sn-m',[[0,'#5a4a6e'],[.5,'#3a2c4c'],[1,'#120c20']])
   +grad('sn-mr',[[0,'#ff9a4a',.55],[1,'#ff9a4a',0]])+radial('sn-c',[[0,'#ffb347',.6],[1,'#ffb347',0]])+VIG('sn-v');
  let b=rect('url(#sn-s)')+stars(27,70,220);
  // the mountain in layers, the summit glowing red
  b+=ridge(51,600,80,220,'#2a1e40',.8,1);
  b+=P('M0 680L240 540L400 590L620 380L760 300L860 190L960 250L1080 330L1200 280L1400 480L1600 560V900H0Z','url(#sn-m)');
  b+=P('M760 300L860 190L960 250L1080 330L1000 340L900 260L840 300Z','url(#sn-mr)')+P('M860 190L940 250L900 290L860 250L822 296Z','#7a5a7e',.7);
  // the path up, and one small figure climbing it
  b+=SP('M640 760Q700 640 760 600T820 420T860 260','#8a7a9a',3,.35,' stroke-dasharray="6 10"')+G('translate(792 470)',G('',person(0,0,.9,'#120a1a','staff',0),an('bob',3,0,'ease-in-out','--b:-4px')));
  // fire and cloud on the summit: smoke boiling up, fire under it, lightning inside
  b+=E(860,170,320,200,'url(#sn-f)',null,an('glow',1.6,0,'ease-in-out','--g:.55'));
  b+=G('',cloud(700,70,520,110,'#241a38','#3e2e56',.92,52)+cloud(1060,80,540,110,'#241a38','#3e2e56',.92,53)+cloud(860,140,660,140,'#2e2040','#4a3458',.95,51),ab('breathe',8,0,'ease-in-out','--k:1.04;transform-origin:50% 100%'));
  b+=E(860,176,300,70,'url(#sn-f)',.55,an('glow',1.2,0,'ease-in-out','--g:.25'));
  b+='<g transform="translate(860 200)"><g class="flame"'+an('flick',1.1,0)+'>'+P('M-50 20Q-90 -60 -10 -150Q0 -80 40 -50Q76 -10 40 26Z','#ff7a22')+P('M-30 20Q-50 -30 0 -100Q10 -50 30 -26Q46 0 24 24Z','#ffb347')+P('M-14 20Q-22 -6 0 -46Q8 -20 16 -8Q20 8 10 20Z','#fff0b0')+'</g></g>';
  b+=risers(2,18,860,190,90,{dur:[3,6],r:[10,24],fill:'#5a4a62',rise:300,wob:160,op:.3,sc:2.4})+risers(5,20,860,210,60,{dur:[1.6,3.4],r:[1.5,3.5],fill:'#ffb347',rise:320,wob:120,op:.9});
  b+=SP('M880 40L810 150L860 160L770 330','#fff',6,0,' style="animation:tlb-flash 8s linear infinite"')+SP('M1000 60L1040 150L1010 156L1060 250','#fff',4,0,' style="animation:tlb-flash 11s linear -4s infinite"')
   +rect('#c8b8ff',0,900,0).replace('/>',' style="animation:tlb-flash 8s linear infinite"/>');
  // the camp: rows of tents, fires and people, behind a line of boundary stones
  b+=P('M0 760Q400 700 800 740T1600 720V900H0Z','#0a0814');
  b+=range(80,1540,104).map((x,i)=>G('translate('+(x+(i%3)*18)+' '+(784+(i%2)*28)+') scale('+(.8+(i%3)*.15)+')',P('M-40 0L0 -48L40 0Z','#1a1226')+P('M-40 0L0 -48L-8 0Z','#120c1c')+P('M-10 0L0 -22L10 0Z','#ffb347',.65,an('glow',2+(i%4)*.4,-i*.2,'ease-in-out','--g:.95')))).join('');
  b+=[[420,750],[930,738],[1260,746]].map(([x,y],i)=>C(x,y,60,'url(#sn-c)',null,an('glow',1.4+i*.2,0,'ease-in-out','--g:.35'))+'<g transform="translate('+x+' '+y+')"><g class="flame"'+an('flick',.7,-i*.2)+'>'+P('M-8 0Q-14 -18 0 -30Q6 -18 10 -12Q12 -4 6 0Z','#ffb347')+'</g></g>'+person(x-26,y+6,1,'#0a0612','stand',i)+person(x+28,y+8,.9,'#0a0612','child',i+1)).join('');
  b+=range(40,1560,36).map((x,i)=>E(x,722-Math.sin(x/260)*12,9,6,'#3a3048')).join('');
  b+=vig('sn-v');
  return {defs,body:b};
};

/* THE LIONS' DEN: a rock pit at night, moonlight through the opening above, Daniel kneeling in prayer, the lions at rest around him */
S.daniel=()=>{
  const defs=grad('dn-w',[[0,'#3a2c24'],[.6,'#22180f'],[1,'#120c0a']])+grad('dn-l',[[0,'#e8f0ff',.85],[1,'#e8f0ff',.06]])+radial('dn-g',[[0,'#f4f0e0',.6],[1,'#f4f0e0',0]])
   +grad('dn-li',[[0,'#d6a256'],[1,'#a8763a']])+grad('dn-mane',[[0,'#8a5a22'],[1,'#5a3810']])+radial('dn-hal',[[0,'#fff4d0',.55],[1,'#fff4d0',0]])+VIG('dn-v');
  let b=rect('url(#dn-w)');
  // rough rock walls: two great masses closing in, ledges and cracks, darker toward the edges
  b+=P('M0 0H520Q470 120 500 220Q440 330 470 460Q420 560 450 700H0Z','#2a1e16')+P('M1600 0H1080Q1130 140 1100 240Q1170 360 1130 480Q1180 600 1150 700H1600Z','#2a1e16')
   +P('M0 0H360Q320 160 340 300Q300 420 320 700H0Z','#1c140e')+P('M1600 0H1250Q1290 180 1270 320Q1310 460 1290 700H1600Z','#1c140e')
   +[[470,220,-1],[440,460,-1],[1110,240,1],[1140,480,1]].map(([x,y,d])=>SP('M'+x+' '+y+'q'+(d*60)+' 14 '+(d*140)+' 6','#4a3a2c',5,.6)).join('')
   +SP('M210 120l30 80l-20 60l26 90M1380 160l-24 70l18 50l-20 90','#120c08',3,.7)+P('M520 0Q600 60 800 70Q1000 60 1080 0Z','#1a120c');
  // the opening above with the stone half across it, and the moonlight falling in
  b+=E(800,0,220,70,'#0a1030')+stars(62,14,40,'#fff',620,980)+C(900,14,18,'#f4f0e0')+P('M560 0H760Q740 50 640 56Q580 50 560 0Z','#5a4a3e');
  b+='<path class="shaft" d="M640 0H980L1130 740H470Z" fill="url(#dn-l)" opacity=".45"'+an('glow',5,0,'ease-in-out','--g:.3')+'/>';
  b+=risers(12,34,800,420,320,{dur:[7,14],r:[1.2,2.8],fill:'#f0f4ff',rise:360,wob:90,op:.6,sc:1.2});
  // the floor: straw and sand
  b+=P('M0 700Q400 670 800 690T1600 680V900H0Z','#2e2014')+E(800,730,380,96,'url(#dn-g)',null,an('glow',4,0,'ease-in-out','--g:.45'))
   +range(30,1570,64).map((x,i)=>SP('M'+x+' '+(760+(i*37)%100)+'l30 -8M'+(x+20)+' '+(784+(i*23)%90)+'l-26 -6','#9a7a3e',3,.55)).join('');
  // Daniel, kneeling in prayer, a soft light about him
  b+=C(800,640,130,'url(#dn-hal)',null,an('glow',4,0,'ease-in-out','--g:.6'));
  b+='<g transform="translate(800 712)"><g'+an('sway',7,0,'ease-in-out','--s:.8deg;transform-origin:50% 100%')+'>'+P('M-56 0Q-60 -40 -30 -70Q-12 -86 8 -84Q34 -78 44 -50Q50 -26 56 0Z','#3a2a5a')+P('M-56 0Q-60 -40 -30 -70Q-20 -40 -24 0Z','#2a1e44')
   +C(8,-100,17,'#c89a6a')+P('M-6 -112Q8 -126 24 -110Q20 -104 8 -106Q0 -100 -6 -112Z','#5a3a22')+SP('M14 -72Q34 -96 28 -118M24 -72Q44 -92 36 -118','#c89a6a',7)+SP('M8 -84Q30 -78 44 -50','#fff4d0',2,.5)+'</g></g>';
  // the lions: lying at rest, tails flicking, one yawning, eyes half shut
  const lion=(x,y,s,flip,i)=>'<g transform="translate('+x+' '+y+') scale('+(flip?-s:s)+' '+s+')">'+E(10,6,170,20,'#000',.3)
    +P('M-110 -10Q-60 -60 40 -56Q120 -52 150 -10Q160 20 120 30H-90Q-120 20 -110 -10Z','url(#dn-li)')
    +SP('M-80 24H-150M-40 28H-110','#a8763a',18)+E(-150,26,16,9,'#c8924a')+E(-110,30,16,9,'#c8924a')
    +'<g'+an('sway',3+i,-i,'ease-in-out','--s:10deg;transform-origin:0% 50%')+'>'+SP('M140 0Q200 -10 214 -60','#a8763a',12)+E(216,-66,12,14,'#4a2c10')+'</g>'
    +E(-130,-40,66,62,'url(#dn-mane)')+E(-150,-30,42,40,'#d6a256')+E(-176,-20,20,16,'#e8c48a')+E(-182,-26,7,5,'#3a2410')
    +'<g'+an('owl',5+i*1.3,-i*1.7)+'>'+SP('M-170 -42Q-160 -46 -152 -42M-142 -46Q-132 -50 -124 -46','#3a2410',3)+'</g>'+SP('M-176 -10Q-166 -2 -156 -8','#3a2410',2.4)
    +P('M-160 -70Q-150 -92 -130 -86Q-140 -74 -160 -70Z','#8a5a22')+'</g>';
  b+=lion(300,770,1,0,0)+lion(1300,780,1.05,1,1)+lion(500,690,.6,0,2)+lion(1110,694,.58,1,3);
  b+=P('M0 900V820Q120 790 240 830L280 900Z','#0c0806')+P('M1600 900V810Q1480 794 1380 834L1340 900Z','#0c0806')+vig('dn-v');
  return {defs,body:b};
};

/* a group placed with a transform attribute keeps SVG's own origin: the scenes' shared rule gives every element a fill-box,
   which would otherwise mirror or scale it about the corner of its own bounding box */
Object.keys(S).forEach(k=>{const fn=S[k];S[k]=()=>{const w=fn();w.body=w.body.split('<g transform="').join('<g class="vb" transform="');return w;};});


/* ===================== the dial's gates: a small painting made for each window =====================
   They hold still: the dial turns, and a dozen moving pictures would be too busy at that size.
   Drawn in the 120 x 120 miniature box (-60..60). The dial shows the middle of it through a tall arch
   (about x -46..46, y -56..57) and the end screens through a circle, so the subject sits in the middle. */
const MINI={};
const mg=(p,id,stops,x2,y2)=>grad(p+'-'+id,stops,x2,y2);
const mr=(p,id,stops,cx,cy)=>radial(p+'-'+id,stops,cx,cy);
const u=(p,id)=>'url(#'+p+'-'+id+')';
const mstars=(seed,n,y0,y1)=>{const r=rng(seed);let s='';for(let i=0;i<n;i++)s+=C(-56+r()*112,y0+r()*(y1-y0),.5+r()*.9,'#fff',.4+r()*.5);return s;};
const sky=(p,id,c)=>'<defs>'+mg(p,id+'s',c)+'</defs><rect x="-60" y="-60" width="120" height="120" fill="'+u(p,id+'s')+'"/>';
MINI.redsea=p=>sky(p,'rs',[[0,'#0a0c2e'],[.5,'#5a3466'],[1,'#f0a05a']])+'<defs>'+mg(p,'rsw',[[0,'#9cecf0'],[.4,'#2a9ab8'],[1,'#0a3a5c']])+mg(p,'rsp',[[0,'#ffd27a',0],[.5,'#fff6d2',1],[1,'#ffd27a',0]],1,0)+'</defs>'
  +'<rect x="-6" y="-60" width="12" height="62" fill="'+u(p,'rsp')+'"/>'+C(0,-6,14,'#ffb347',.35)
  +P('M-60 -36Q-30 -40 -10 -8L-4 4L-30 60H-60Z',u(p,'rsw'))+P('M60 -36Q30 -40 10 -8L4 4L30 60H60Z',u(p,'rsw'))
  +SP('M-50 -30L-46 50M-40 -30L-36 50M-28 -24L-26 50M50 -30L46 50M40 -30L36 50M28 -24L26 50','#e8ffff',1.2,.4)
  +P('M-30 60L-4 4H4L30 60Z','#d8a868')+[[0,12,.16],[-3,20,.2],[3,26,.24],[-5,36,.3],[5,42,.34],[-2,54,.4]].map(([x,y,s],i)=>person(x,y,s,'#2a1428','stand',i)).join('').replace(/ style="animation:[^"]*"/g,'');
MINI.jonah=p=>sky(p,'jn',[[0,'#3aa6cc'],[.4,'#145a86'],[1,'#03122a']])+'<defs>'+mg(p,'jnf',[[0,'#6a9aba'],[1,'#22486a']])+'</defs>'
  +[-30,-4,22].map((x,i)=>P('M'+x+' -60H'+(x+10)+'L'+(x+26)+' 60H'+(x+14)+'Z','#d8f6ff',.12)).join('')
  +P('M-52 10Q-30 -26 6 -24Q36 -22 50 0Q40 24 4 28Q-30 30 -52 10Z',u(p,'jnf'))+P('M-46 16Q-10 30 30 24Q44 18 50 4Q40 26 4 30Q-30 30 -46 16Z','#c8dce4',.85)
  +P('M-50 8L-64 -10L-58 12L-66 30Z','#2c5878')+C(32,-8,3.4,'#06121c')+C(33,-9,1.2,'#fff')
  +C(-10,-40,2.4,'none',null,' stroke="#e0f8ff" stroke-width="1"')+C(-4,-48,1.6,'none',null,' stroke="#e0f8ff" stroke-width="1"')
  +[-40,-24,-8,8,24,40].map((x,i)=>SP('M'+x+' 60q-5 -12 0 -24',i%2?'#1d6a48':'#2a7a52',3,.9)).join('');
MINI.paul=p=>sky(p,'pl',[[0,'#1c2458'],[.5,'#c0607a'],[.8,'#f6a050'],[1,'#ffd890']])+C(-26,8,16,'#fff2c0')+C(-26,8,26,'#ffd27a',.3)
  +P('M10 12Q26 0 46 4Q56 2 60 6V16H10Z','#3a2042')+P('M24 4V-6H44V4ZM22 -6H46L34 -14Z','#4c2c54')+C(56,-6,2,'#ffe08a')
  +'<rect x="-60" y="14" width="120" height="46" fill="#24326e"/>'+SP('M-40 20H-12M-36 26H-16','#fff0c0',1.4,.7)
  +G('translate(-2 30) scale(.5)',P('M-60 0Q-50 22 -24 24H40Q60 22 70 -6Q24 6 -60 0Z','#5a3a22')+SP('M-4 2V-90','#3a2412',5)+P('M-40 -84Q-6 -74 32 -84Q40 -56 32 -26Q-6 -18 -40 -26Q-48 -56 -40 -84Z','#f0e2c4')+SP('M-42 -56Q-6 -46 34 -56','#b84a3a',6,.8))
  +P('M-60 44Q-30 36 0 44T60 44V60H-60Z','#141c4a');
MINI.joseph=p=>sky(p,'jo',[[0,'#0a0a2c'],[.7,'#3a2a6a'],[1,'#6a3e6e']])+mstars(3,14,-58,-10)+C(30,-40,9,'#fff6d8')+C(30,-40,16,'#fff6d8',.2)
  +P('M-60 10Q-20 2 20 8T60 6V60H-60Z','#3a2848')+P('M-50 8V-6Q-50 -22 -40 -24Q-30 -22 -30 -6V8Z','#24182e')+P('M30 8V-4Q30 -18 40 -20Q50 -18 50 -4V8Z','#24182e')
  +'<defs>'+mr(p,'joc',[[0,'#f2f6ff',.9],[1,'#f2f6ff',0]])+mg(p,'jocu',[[0,'#fff'],[.5,'#c8d2e2'],[1,'#f2f6ff']],1,0)+'</defs>'
  +P('M-30 60Q-36 34 -22 26H22Q36 34 30 60Z','#b8945a')+P('M-24 26Q0 18 24 26Q0 32 -24 26Z','#f0d48a')
  +C(0,8,22,u(p,'joc'))+P('M-12 -10H12L10 0Q8 8 3 11V22H10V26H-10V22H-3V11Q-8 8 -10 0Z',u(p,'jocu'))+SP('M-2 -18V-24M6 -16L9 -21M-10 -16L-13 -21','#fff',1,.8);
MINI.galilee=p=>sky(p,'ga',[[0,'#05080f'],[.6,'#1c3a44'],[1,'#3a5a62']])+cloud(-20,-40,70,22,'#0c1418','#2a3c46',1,5)+cloud(30,-46,60,20,'#0c1418','#2a3c46',1,6)
  +P('M22 -60H44L54 10H12Z','#ffe9b0',.16)+SP('M-30 -60L-36 -36L-28 -34L-36 -14','#fff',1.6,.9)
  +P('M-60 14Q-40 4 -20 14T20 14T60 14V60H-60Z','#1e4250')+SP('M-60 14Q-40 4 -20 14T20 14T60 14','#d8eef0',1.6,.6)
  +G('translate(0 22) rotate(-8) scale(.55)',P('M-60 0Q-50 24 -20 26H40Q62 22 72 -6Q26 6 -60 0Z','#4a2e1a')+SP('M0 2V-80','#2a180c',4)+P('M-1 -76Q32 -58 36 -12Q12 -6 -1 -10Z','#cdbf9a')+C(-30,-8,6,'#140a06')+C(-14,-10,6,'#140a06'))
  +P('M-60 34Q-30 20 0 34T60 34V60H-60Z','#0e2a34')+SP('M-60 34Q-30 20 0 34T60 34','#d8eef0',1.6,.5)
  +[-40,-20,0,20,40].map(x=>SP('M'+x+' -50L'+(x-8)+' 0','#cfe6ea',.8,.4)).join('');
MINI.scroll=p=>sky(p,'sc',[[0,'#1a0f0a'],[.5,'#4a3020'],[1,'#22150c']])+'<defs>'+mr(p,'sct',[[0,'#ffb347',.8],[1,'#ffb347',0]])+mg(p,'scp',[[0,'#f6e8c4'],[1,'#d8c294']])+'</defs>'
  +range(-60,56,14).map((x,i)=>P('M'+x+' -60H'+(x+14)+'L'+(x+6)+' '+(-44+(i*7)%14)+'Z','#140b06')).join('')
  +C(-26,-20,48,u(p,'sct'))+SP('M-30 30L-26 -20','#3a2412',4)+P('M-30 -20Q-38 -32 -26 -46Q-24 -34 -18 -30Q-14 -22 -22 -20Z','#ffb347')+P('M-27 -21Q-30 -28 -25 -36Q-22 -28 -21 -24Z','#fff0b0')
  +P('M-60 26Q-20 20 20 24T60 22V60H-60Z','#241408')
  +P('M-40 18Q0 12 40 18V28Q0 22 -40 28Z',u(p,'scp'))+E(-40,23,3,7,'#cdb486')+E(40,23,3,7,'#cdb486')+[-26,-6,14].map(x=>SP('M'+x+' 19h12M'+x+' 23h10','#6a4a2a',1,.6)).join('')
  +G('translate(30 10)',P('M-8 0Q-12 -10 -8 -18Q-4 -22 -3 -24V-28H3V-24Q4 -22 8 -18Q12 -10 8 0Z','#9a6a44')+E(0,-29,5,2,'#6a4426'));
MINI.ark=p=>sky(p,'ak',[[0,'#5aa6dc'],[.6,'#bfe4f4'],[1,'#ffe8c4']])+C(34,-38,10,'#fffbe6')+C(34,-38,18,'#fff8d0',.4)
  +'<g opacity=".7">'+['#e86a5a','#f0a04a','#f3d84c','#6fcf8a','#5aa8e8'].map((c,i)=>'<path d="M'+(-56+i*3)+' 20A'+(56-i*3)+' '+(56-i*3)+' 0 0 1 '+(56-i*3)+' 20" fill="none" stroke="'+c+'" stroke-width="3"/>').join('')+'</g>'
  +'<rect x="-60" y="20" width="120" height="40" fill="#3a8ab4"/>'+SP('M-60 24Q-40 20 -20 24T20 24T60 24','#e8f6ff',1.2,.6)
  +G('translate(-2 20) scale(.17)',P('M-330 -20Q-300 90 -140 100H200Q330 90 370 -50Q60 -10 -330 -20Z','#6a4426')+P('M-210 -22V-170H230V-40Z','#8a5c36')+P('M-232 -170L10 -264L262 -170Z','#5a3a20')+'<rect x="-30" y="-134" width="40" height="52" rx="4" fill="#ffd27a"/><rect x="60" y="-134" width="40" height="52" rx="4" fill="#ffd27a"/>')
  +G('translate(-30 -34) scale(.55)',P('M0 0C-8 -9 -18 -10 -30 -4C-22 -2 -14 2 0 6C14 2 22 -2 30 -4C18 -10 8 -9 0 0Z','#fff')+P('M-14 6q-12 -2 -18 6q10 4 18 -2Z','#6aaa4a'));
MINI.lamps=p=>sky(p,'lp',[[0,'#04051a'],[.7,'#1a1642'],[1,'#3a2a5e']])+mstars(9,16,-58,-4)+'<defs>'+mr(p,'lpf',[[0,'#ffcf6a',.85],[1,'#ffb347',0]])+'</defs>'
  +P('M-30 6V-24Q-30 -40 0 -40Q30 -40 30 -24V6Z','#ffd27a',.25)+P('M-18 6V-18Q-18 -28 0 -28Q18 -28 18 -18V6Z','#fff0c0',.8)
  +P('M-60 8Q0 0 60 8V60H-60Z','#14102a')
  +[[-30,30,1],[0,36,1],[30,30,0],[-15,48,0],[15,48,1]].map(([x,y,on])=>(on?C(x,y-8,20,u(p,'lpf')):'')+P('M'+(x-12)+' '+y+'Q'+(x-13)+' '+(y+8)+' '+(x-5)+' '+(y+10)+'H'+(x+7)+'Q'+(x+15)+' '+(y+8)+' '+(x+14)+' '+y+'Q'+x+' '+(y+2)+' '+(x-12)+' '+y+'Z',on?'#d8b25a':'#6a5a4a')
     +(on?P('M'+(x-1)+' '+(y-3)+'Q'+(x-6)+' '+(y-10)+' '+(x-1)+' '+(y-17)+'Q'+(x+1)+' '+(y-12)+' '+(x+3)+' '+(y-10)+'Q'+(x+5)+' '+(y-6)+' '+(x+1)+' '+(y-3)+'Z','#ffb347'):'')).join('');
MINI.nehemiah=p=>sky(p,'nh',[[0,'#1c2058'],[.55,'#9a4a6a'],[1,'#f0904a']])+C(26,-8,12,'#ffe0a0',.9)+C(26,-8,24,'#ffb060',.3)
  +P('M-60 -4Q-30 -16 0 -8T60 -10V20H-60Z','#3a2244')
  +(()=>{let s='';for(let y=50;y>-2;y-=9){const k=Math.round((50-y)/9);for(let x=-60-(k%2?8:0);x<60;x+=16){if(k>2&&x>-16&&x<10)continue;s+='<rect x="'+x+'" y="'+(y-8)+'" width="15" height="8" rx="1" fill="'+((x+k*7)%3?'#d8b48a':'#b8946a')+'"/>';}}return s;})()
  +SP('M-14 52V-24M12 52V-24M-18 -10H16M-18 8H16M-18 26H16','#4a2e18',2.6)+'<rect x="-8" y="-4" width="14" height="8" rx="1" fill="#d8b48a"/>'
  +G('translate(-40 -8)',SP('M0 0V-14','#3a2412',2.4)+P('M-3 -14Q-5 -22 0 -28Q2 -22 4 -20Q5 -16 2 -14Z','#ffb347'))+G('translate(44 -10)',SP('M0 0V-14','#3a2412',2.4)+P('M-3 -14Q-5 -22 0 -28Q2 -22 4 -20Q5 -16 2 -14Z','#ffb347'));
MINI.jacob=p=>sky(p,'jb',[[0,'#03041a'],[.6,'#1c1f4a'],[1,'#4a2f62']])+mstars(11,26,-58,30)+'<defs>'+mg(p,'jbl',[[0,'#fff6d2',.9],[1,'#fff6d2',.1]],0,1)+'</defs>'
  +C(18,-58,24,'#fffbe8',.55)+P('M-30 46L6 -60H30L-6 46Z',u(p,'jbl'),.35)
  +SP('M-24 46L12 -60M-8 46L28 -60','#fff3c0',2.4)+range(0,1,.1).map(t=>SP('M'+f(-24+36*t)+' '+f(46-106*t)+'L'+f(-8+36*t)+' '+f(46-106*t),'#fff3c0',1.6,f(1-t*.6))).join('')
  +G('translate(-2 0)',C(0,-8,8,'#fff8e0',.35)+P('M-2 0L-1.4 -7H1.4L2 0Z','#fff8e0')+C(0,-9,1.6,'#fff8e0')+P('M-1.6 -6Q-8 -12 -7 -3ZM1.6 -6Q8 -12 7 -3Z','#fff8e0',.85))
  +P('M-60 40Q-20 30 20 38T60 34V60H-60Z','#1a1230')+E(-30,46,16,5,'#3a3058')+E(-46,44,6,4,'#5a5a6c');
MINI.sinai=p=>sky(p,'sn',[[0,'#08061c'],[.6,'#2a1e56'],[1,'#6a3a6a']])+'<defs>'+mr(p,'snf',[[0,'#ffb347',.95],[1,'#ff6a2c',0]])+mg(p,'snm',[[0,'#5a4a6e'],[1,'#120c20']])+'</defs>'
  +C(0,-26,34,u(p,'snf'))+P('M-60 50L-26 -8L-14 0L0 -24L14 -2L28 -10L60 44V60H-60Z',u(p,'snm'))
  +cloud(0,-40,90,24,'#241a38','#4a3458',1,8)+P('M-8 -24Q-14 -38 -2 -52Q0 -40 6 -36Q11 -28 6 -24Z','#ff8a2c')+P('M-4 -24Q-7 -32 -1 -40Q2 -34 4 -30Q5 -26 2 -24Z','#ffe08a')
  +SP('M14 -60L6 -46L12 -44L2 -30','#fff',1.4,.9)+G('translate(-22 28)',P('M-5 10V-2Q-5 -7 0 -7Q5 -7 5 -2V10Z','#e8dfc8')+P('M7 10V-2Q7 -7 12 -7Q17 -7 17 -2V10Z','#e8dfc8')+SP('M-3 0H3M-3 3H3M9 0H15M9 3H15','#8a7a6a',.8))
  +[[-40,52],[-20,54],[20,54],[40,52]].map(([x,y])=>P('M'+(x-6)+' '+y+'L'+x+' '+(y-8)+'L'+(x+6)+' '+y+'Z','#1a1226')+C(x,y-2,1.4,'#ffb347')).join('');
MINI.daniel=p=>sky(p,'dn',[[0,'#3a2c24'],[1,'#120c0a']])+'<defs>'+mg(p,'dnl',[[0,'#e8f0ff',.8],[1,'#e8f0ff',.05]])+mr(p,'dnh',[[0,'#fff4d0',.6],[1,'#fff4d0',0]])+'</defs>'
  +P('M-60 -60H-30Q-36 -20 -30 20L-34 60H-60Z','#22180f')+P('M60 -60H30Q36 -20 30 20L34 60H60Z','#22180f')+E(0,-60,22,8,'#0a1030')
  +P('M-14 -60H14L28 40H-28Z',u(p,'dnl'),.5)+P('M-60 34Q0 26 60 34V60H-60Z','#2e2014')
  +C(0,18,18,u(p,'dnh'))+G('translate(0 34) scale(.36)',P('M-56 0Q-60 -40 -30 -70Q-12 -86 8 -84Q34 -78 44 -50Q50 -26 56 0Z','#3a2a5a')+C(8,-100,17,'#c89a6a')+SP('M14 -72Q34 -96 28 -118M24 -72Q44 -92 36 -118','#c89a6a',7))
  +[[-34,46,1],[34,48,-1]].map(([x,y,d])=>G('translate('+x+' '+y+') scale('+(d*.2)+' .2)',P('M-110 -10Q-60 -60 40 -56Q120 -52 150 -10Q160 20 120 30H-90Q-120 20 -110 -10Z','#c8924a')+E(-130,-40,66,62,'#7a4a18')+E(-150,-30,42,40,'#d6a256'))).join('');
window.TL_BIBLE_MINIS=MINI;

window.TL_BIBLE_SCENES=S;
})();
