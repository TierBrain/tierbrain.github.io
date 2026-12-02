/* Twelve Lamps: bespoke games for Noah's Ark (two by two, a memory round) and Jacob's ladder (a climbing race).
   Load after twelve-lamps-worlds.js. They use the engine's own round API, so scoring, stealing and phones all work. */
(function(){'use strict';
const R=window.TL_ROUNDS; if(!R||!R.types) return; const T=R.types;
const st=document.createElement('style');
st.textContent='.ark-roles{margin:0 0 8px;text-align:center;font-weight:700;font-size:15px;color:#f6e6c4}.rs-land.ark{position:relative;background:linear-gradient(#ffe8b8,#f3cf8e 40%,transparent 40%),repeating-linear-gradient(180deg,#7a4e2a 0 10px,#6a4224 10px 12px);min-height:120px}.rs-land.ark::before{content:"";position:absolute;left:0;right:0;bottom:0;height:34%;background:linear-gradient(176deg,transparent 30%,#a8774a 31%,#8a5c36 60%,#5a3a20);pointer-events:none}.rs-land.ark::after{content:"";position:absolute;right:4%;top:14%;bottom:30%;width:12%;background:linear-gradient(#2a180c,#3a2410);border-radius:6px 6px 0 0;box-shadow:inset 0 0 0 3px #a8774a,0 0 26px rgba(255,200,120,.35)}.rs-land.ark .rs-strip{position:relative;z-index:1}.rs-land.ark .rs-thing svg{width:clamp(56px,6.5vw,96px);height:clamp(56px,6.5vw,96px)}.rs-land.ark .rs-strip:not(.still) .rs-thing svg{animation:akBob .5s ease-in-out infinite alternate}.rs-land.ark .rs-strip:not(.still) .ak-leg{animation:akStep .5s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 0}.rs-land.ark .rs-strip:not(.still) .ak-leg.b{animation-direction:alternate-reverse}.rs-land.ark .rs-strip:not(.still) .ak-wing{animation:akFlap .3s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 100%}@keyframes akBob{to{transform:translateY(-3px)}}@keyframes akStep{from{transform:rotate(-14deg)}to{transform:rotate(14deg)}}@keyframes akFlap{to{transform:scaleY(.55)}}@media (prefers-reduced-motion:reduce){.rs-land.ark .rs-thing svg,.rs-land.ark .ak-leg,.rs-land.ark .ak-wing{animation:none!important}}'
+'.jl{display:flex;gap:16px;justify-content:center;align-items:flex-end;padding:8px 0 4px}.jl-col{flex:1 1 0;max-width:120px;text-align:center}'
+'.jl-lad{position:relative;height:250px;width:64px;margin:0 auto 6px;border-left:6px solid #f3d98f;border-right:6px solid #f3d98f;border-radius:4px;background:repeating-linear-gradient(to top,#fff3c0 0 5px,transparent 5px 48px),linear-gradient(rgba(255,246,210,.28),rgba(255,233,160,.04));box-shadow:0 0 18px rgba(255,220,140,.35),inset 0 0 14px rgba(255,240,190,.25)}.jl-lad::before{content:"";position:absolute;left:-26px;right:-26px;top:-30px;bottom:-6px;background:radial-gradient(ellipse at 50% 0%,rgba(255,246,210,.35),transparent 70%);pointer-events:none}'
+'.jl-top{position:absolute;left:50%;top:-16px;width:30px;height:30px;margin-left:-15px;background:radial-gradient(circle,#fff6d2 0,#ffd27a 40%,transparent 72%);animation:jlg 2.4s ease-in-out infinite}'
+'.jl-pc{position:absolute;left:50%;bottom:calc(var(--f)*48px);margin-left:-20px;width:40px;height:40px;border-radius:50%;background:var(--c);display:grid;place-items:center;font-weight:800;color:#1c0f09;box-shadow:0 0 0 3px #fff6d2,0 0 18px var(--c)}'
+'.jl-sun{font-size:20px;line-height:1}.jl-col b{display:block;font-size:14px}@keyframes jlg{50%{opacity:.5;transform:scale(1.3)}}'
+'@media (prefers-reduced-motion:reduce){.jl-top{animation:none}}';
document.head.appendChild(st);
const st3=document.createElement('style');st3.textContent='.dn-info,.jl-note,.nw-note{flex-basis:100%;text-align:center;margin:4px 0 0;font-weight:700;font-size:15px;color:#f6e6c4}';document.head.appendChild(st3);

/* ---------- Noah's Ark ---------- */
const sv=(b)=>'<svg viewBox="0 0 80 80" aria-hidden="true">'+b+'</svg>';
const legs=(xs,c,w,y)=>xs.map((x,k)=>'<path class="ak-leg'+(k%2?' b':'')+'" d="M'+x+' '+(y||56)+'v15" stroke="'+c+'" stroke-width="'+(w||5)+'" stroke-linecap="round"/>').join('');
const eye=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(r||2.2)+'" fill="#1a1208"/><circle cx="'+(x+.7)+'" cy="'+(y-.7)+'" r=".8" fill="#fff"/>';
const sh=(cx,cy,rx)=>'<ellipse cx="'+cx+'" cy="73" rx="'+rx+'" ry="3" fill="#000" opacity=".22"/>';
/* each animal: a shaded body, a head with an eye, and legs that step as it walks up the ramp */
const ANI={
 elephant:{one:'elephant',pairs:1,art:sv(sh(40,0,26)+legs([22,32,46,56],'#767b88',8,54)+'<ellipse cx="38" cy="44" rx="25" ry="18" fill="#8d93a0"/><ellipse cx="36" cy="38" rx="20" ry="9" fill="#a3a9b5" opacity=".6"/><circle cx="62" cy="36" r="12" fill="#8d93a0"/><path d="M70 40q9 10 3 24q-2 4 -6 1" stroke="#8d93a0" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M51 30q-10 2 -9 16q6 6 12 -2z" fill="#767b88"/><path d="M66 44l6 3" stroke="#f4ecd8" stroke-width="2.6" stroke-linecap="round"/>'+eye(65,33,1.8))},
 giraffe:{one:'giraffe',pairs:1,art:sv(sh(32,0,18)+legs([18,25,36,42],'#c8963c',4,58)+'<ellipse cx="30" cy="52" rx="18" ry="11" fill="#e4b452"/><path d="M40 48L50 14H58L54 50Z" fill="#e4b452"/><ellipse cx="59" cy="13" rx="10" ry="6" fill="#e4b452"/><path d="M54 7v-5M60 7v-5" stroke="#8a5a24" stroke-width="2"/><circle cx="54" cy="2" r="1.6" fill="#8a5a24"/><circle cx="60" cy="2" r="1.6" fill="#8a5a24"/><path d="M41 46l4 -24" stroke="#8a5a24" stroke-width="2" stroke-dasharray="2 4"/>'+[[22,48],[32,56],[36,46],[26,56],[50,32],[48,42],[53,22]].map(([x,y])=>'<path d="M'+x+' '+(y-3)+'l3 2v3l-3 2l-3 -2v-3z" fill="#9a6428"/>').join('')+eye(61,11,1.6))},
 lion:{one:'lion',pairs:1,art:sv(sh(36,0,22)+legs([20,28,40,48],'#c08a34',5,56)+'<path d="M14 50q-10 -4 -8 -16" stroke="#d8a040" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="6" cy="33" r="4" fill="#7a4a18"/><ellipse cx="32" cy="50" rx="21" ry="12" fill="#daa444"/><circle cx="58" cy="40" r="16" fill="#8a5420"/><circle cx="58" cy="42" r="10.5" fill="#ecba62"/><ellipse cx="61" cy="47" rx="4" ry="3" fill="#f4d49a"/><circle cx="61" cy="45" r="1.6" fill="#3a2410"/>'+eye(56,39,1.7)+eye(63,39,1.7))},
 camel:{one:'camel',pairs:1,art:sv(sh(38,0,22)+legs([22,29,44,51],'#a8834a',4,56)+'<ellipse cx="36" cy="49" rx="22" ry="11" fill="#cca86c"/><path d="M20 44q4 -16 12 -16q8 0 8 10q4 -12 12 -10q6 2 4 14z" fill="#cca86c"/><path d="M54 46q8 -14 12 -24" stroke="#cca86c" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="70" cy="20" rx="8" ry="5" fill="#cca86c"/><path d="M66 16l-2 -4" stroke="#a8834a" stroke-width="2"/>'+eye(71,18,1.5))},
 sheep:{one:'sheep',many:'sheep',pairs:1,art:sv(sh(34,0,18)+legs([24,30,40,46],'#2e2a2a',3,56)+'<circle cx="22" cy="46" r="9" fill="#f4f1ea"/><circle cx="31" cy="40" r="10" fill="#fbf8f2"/><circle cx="41" cy="46" r="10" fill="#f4f1ea"/><circle cx="32" cy="50" r="9" fill="#ece6da"/><ellipse cx="52" cy="44" rx="6.5" ry="7.5" fill="#3a3434"/><path d="M47 39q-5 -2 -6 2" stroke="#3a3434" stroke-width="3" fill="none"/>'+eye(54,42,1.4))},
 ox:{one:'ox',many:'oxen',pairs:1,art:sv(sh(38,0,24)+legs([20,28,44,52],'#4a3220',6,56)+'<ellipse cx="36" cy="46" rx="23" ry="14" fill="#6e4c32"/><ellipse cx="34" cy="40" rx="18" ry="6" fill="#8a6446" opacity=".6"/><circle cx="61" cy="41" r="10" fill="#6e4c32"/><ellipse cx="65" cy="47" rx="6" ry="4" fill="#c8a080"/><path d="M55 33q-6 -8 -1 -12M67 33q6 -8 1 -12" stroke="#f0e8d0" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M14 44q-6 4 -4 14" stroke="#6e4c32" stroke-width="3" fill="none"/>'+eye(62,39,1.7))},
 dove:{one:'dove',one1:true,art:sv(sh(42,0,14)+'<g class="ak-wing"><path d="M34 42q-10 -22 10 -26q4 12 -2 26z" fill="#eef2f8" stroke="#c8d2e0"/></g><ellipse cx="40" cy="46" rx="17" ry="10" fill="#fff" stroke="#c8d2e0"/><path d="M24 46l-8 -4v8z" fill="#e8eef6" stroke="#c8d2e0"/><circle cx="57" cy="38" r="6.5" fill="#fff" stroke="#c8d2e0"/><path d="M62 38l6 2-6 2z" fill="#e8a03a"/><path d="M60 42q10 2 12 8q-8 0 -12 -6z" fill="#6fa04a"/>'+eye(58,37,1.3))},
 raven:{one:'raven',one1:true,art:sv(sh(42,0,14)+'<g class="ak-wing"><path d="M34 42q-10 -22 10 -26q4 12 -2 26z" fill="#2c2c3c"/></g><ellipse cx="40" cy="46" rx="17" ry="10" fill="#1c1c28"/><path d="M24 46l-10 -6v12z" fill="#1c1c28"/><circle cx="57" cy="38" r="6.5" fill="#1c1c28"/><path d="M62 37l8 3-8 3z" fill="#5a5a6a"/><circle cx="58" cy="37" r="1.3" fill="#e8e0c0"/>')},
 tortoise:{one:'tortoise',many:'tortoises',pairs:1,art:sv(sh(40,0,26)+legs([24,52],'#7aa85a',6,56)+'<path d="M14 58q4 -28 26 -28q22 0 26 28z" fill="#5a8a4a"/><path d="M14 58q4 -28 26 -28q8 0 14 4q-18 -2 -30 24z" fill="#6e9e5a" opacity=".7"/><path d="M24 58q2 -14 16 -14M40 58V32M56 58q-2 -14 -16 -14M28 44h24" stroke="#3f6a34" stroke-width="2" fill="none"/><circle cx="71" cy="54" r="6" fill="#7aa85a"/>'+eye(73,52,1.3))}
};
const shuffle=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
function makeBoarding(r){return shuffle(Object.keys(ANI),r).slice(0,7).map(k=>({kind:k,n:ANI[k].one1?1:2*(1+Math.floor(r()*3))}));}
const draw=t=>'<span class="rs-thing">'+Array.from({length:t.n},()=>ANI[t.kind].art).join('')+'</span>';
function arkQuestions(scene,r){
  const qs=[],seen=scene.map(t=>t.kind),unseen=Object.keys(ANI).filter(k=>!seen.includes(k)),nm=k=>ANI[k].one;
  const counted=shuffle(scene.filter(t=>t.n>1),r);
  counted.slice(0,2).forEach(t=>{const d=ANI[t.kind],opts=[t.n,t.n+2,t.n+4,t.n-2].filter(x=>x>=2);while(opts.length>4)opts.pop();
    if(!opts.includes(t.n))opts[0]=t.n; qs.push({cat:'count',q:'How many '+(d.many||d.one+'s')+' did you see?',correct:String(t.n),opts:shuffle(opts,r).map(String)});});
  if(unseen.length){const w=shuffle(unseen,r)[0];qs.push({cat:'missing',q:'Which of these did NOT board the ark?',correct:'a '+nm(w),opts:shuffle(shuffle(seen,r).slice(0,3).concat(w),r).map(k=>'a '+nm(k))});}
  const four=shuffle(seen,r).slice(0,4),first=seen.find(k=>four.includes(k));
  qs.push({cat:'order',q:'Which of these boarded first?',correct:'the '+nm(first),opts:four.map(k=>'the '+nm(k))});
  return shuffle(qs,r).slice(0,3);
}
T.ark={title:'Two by two',
 rule:c=>'The animals walk up the ramp, two by two. Look hard: then three questions about what you saw.'+(c.multi?' A miss can be stolen.':''),
 async play(c){
  const scene=makeBoarding(c.rng),qs=arkQuestions(scene,c.rng);let right=0;
  /* Carry the Light: before the animals board, the bearer decides who watches for what */
  const car=window.TL_CARRY&&window.TL_CARRY.bearerName&&window.TL_CARRY.bearerName(),roles={},JOBS=[['count','count the pairs'],['order','remember who boards first'],['missing','spot who never boards']];
  if(car&&window.TL_CARRY.others){const others=shuffle(window.TL_CARRY.others(),c.rng).slice(0,4);
    if(others.length){c.count('Who watches for what?');
      for(const j of JOBS){roles[j[0]]=others.length>1?others[await c.choose({who:-1,title:'Who watches to '+j[1]+'?',options:others})]:others[0];}}}
  const banner=Object.keys(roles).length?'<p class="ark-roles">'+JOBS.map(j=>roles[j[0]]+' will '+j[1]).join(' \u00b7 ')+'</p>':'<p class="ark-roles">Watch closely: the questions are about this boarding.</p>';
  c.count('Look closely');
  c.stage(banner+'<div class="rs-land ark"><div class="rs-strip">'+scene.map(draw).join('')+'</div></div>');
  await c.watch(12000,'I\'m ready');
  c.stage('<div class="rs-land ark gone"><p>The door is shut and the rain begins.</p></div>');
  for(let k=0;k<qs.length;k++){c.count('Question '+(k+1)+' of '+qs.length);
   const r=await c.question(qs[k],{who:c.me,pts:10,steal:true,label:roles[qs[k].cat]?roles[qs[k].cat]+' was watching for this: ask them.':undefined});
   if(r.right&&!r.stolen)right++;
   await c.next(k<qs.length-1?'Next question':'See the lamp',r.right?'right':'miss',r);}
  c.stage('<div class="rs-land ark"><div class="rs-strip still">'+scene.map(draw).join('')+'</div></div>');
  return {lit:right>=2,min:1,line:right+' of '+qs.length+' remembered',need:'two right lights it'};
 }};

/* ---------- Jacob's ladder ---------- */
const TOP=4;
function ladderStage(pos,labels){
  return '<div class="jl">'+pos.map((f,k)=>'<div class="jl-col"><div class="jl-lad"><i class="jl-top"></i><div class="jl-pc" style="--f:'+f+';--c:'+labels[k].colour+'">'+labels[k].badge+'</div></div><b>'+labels[k].name+'</b></div>').join('')+'</div>'+(labels.some(l=>l.name==='The dawn')?'<p class="jl-note">The dawn climbs a rung on every second question, after the third.</p>':'');
}
T.jacob={title:'The ladder race',
 rule:c=>c.multi?'Every question is open: tap your name to answer. Right takes you up a rung, wrong takes you down. First to the top wins.':'Right answers take you up a rung, wrong ones down. Reach the top before the dawn, which breaks after three questions and rises every second one.',
 async play(c){
  const multi=c.multi,who=multi?c.order():[0],pos=who.map(()=>0);
  const labels=who.map(i=>({name:c.name(i),colour:c.colour(i),badge:c.symbol(i)}));
  if(!multi){pos.push(0);labels.push({name:'The dawn',colour:'#f3c97a',badge:'<span class="jl-sun">\u2600</span>'});}
  const paint=()=>c.stage(ladderStage(pos,labels));paint();
  const cap=10;let winner=-1;
  for(let k=0;k<cap&&winner<0;k++){
   c.count('Question '+(k+1));
   const r=await c.question(c.drawQ(),{open:multi,players:who,pts:0,steal:false,noAward:true,label:'Right: up a rung. Wrong: down a rung.',
    onWrong:by=>{const s=who.indexOf(by);if(s>=0&&pos[s]>0){pos[s]--;paint();c.sfx('down');}}});
   if(r.right){const s=multi?who.indexOf(r.by):0;pos[s]++;c.sfx('up');if(pos[s]>=TOP)winner=s;}
   if(!multi&&k>=3&&k%2===1&&winner<0){pos[1]++;if(pos[1]>=TOP)winner=1;}
   paint();
   c.status(winner>=0?labels[winner].name+' reached the top!':r.right?labels[multi?who.indexOf(r.by):0].name+' climbed a rung.':'Slipping down.');
   await c.next(winner>=0||k===cap-1?'See the lamp':'Next question',r.right?'right':'miss',r);
  }
  who.forEach((i,s)=>{const p=pos[s]*5+(pos[s]>=TOP?15:0);if(p)c.award(i,p);});
  if(multi){if(winner>=0)return {taker:who[winner],line:c.name(who[winner])+' reached the top'};
   return {min:10,line:Math.max(...pos)?'Nobody reached the top':'Nobody left the ground'};}
  return {lit:winner===0,line:winner===0?'Up to the top, before the dawn':winner===1?'The dawn broke first':'Stopped at rung '+pos[0],need:'reach the top before the dawn to light it'};
 }};

/* ---------- Shared helpers ---------- */
const plural=(n,w)=>n+' '+(n===1||w==='fish'?w:w+'s');
const pickOne=(a,r)=>a[Math.floor(r()*a.length)];
const st2=document.createElement('style');
st2.textContent='.nw{display:flex;flex-direction:column-reverse;gap:3px;max-width:360px;margin:6px auto}.nw-r{display:flex;gap:3px}.nw-r:nth-child(even){margin-left:20px}.nw-r i{flex:1;height:22px;border-radius:3px;background:#b8946a;box-shadow:inset 0 -3px 0 rgba(0,0,0,.18)}.nw-r.off i{background:transparent;border:1px dashed rgba(232,212,154,.3);box-shadow:none}.nw-r.new i{animation:nwp .5s ease-out}@keyframes nwp{from{transform:translateY(-14px);opacity:0}}'
+'.gc{text-align:center}.gc svg{width:min(100%,440px);height:auto}.gc p{margin:6px 0 0;font-weight:800}.gc-boat{animation:gcB 3s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}.gc-f{animation:gcF 1.2s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 50%}@keyframes gcB{50%{transform:rotate(-2deg) translateY(-2px)}}@keyframes gcF{to{transform:rotate(10deg)}}@media (prefers-reduced-motion:reduce){.gc-boat,.gc-f{animation:none}}'
+'@media (prefers-reduced-motion:reduce){.nw-r.new i{animation:none}}';
document.head.appendChild(st2);

/* ---------- Nehemiah's wall: close three gaps before dusk ---------- */
const GAPS=[{n:'The gate',need:3},{n:'The tower',need:2},{n:'The wall',need:3}];
/* the gate, the tower and a run of wall, built of courses of stone with a breach that fills from the bottom */
function gapArt(i,need,have,done,hit){
  const W=120,H=96,stone=(x,y,w,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="13" rx="2" fill="'+c+'" stroke="#5a3e22" stroke-width="1"/>';
  let s='<svg class="nw3-a" viewBox="0 0 '+W+' '+H+'" aria-hidden="true">';
  for(let y=H-14,k=0;y>(i===1?6:22);y-=14,k++)for(let x=(k%2?-10:0);x<W;x+=24)s+=stone(x,y,22,(x+k)%3?'#c8a47a':'#b8946a');
  if(i===0)s+='<path d="M0 22H120V8H0Z" fill="#b8946a"/>'+[0,24,48,72,96].map(x=>'<rect x="'+(x+2)+'" y="0" width="16" height="10" fill="#b8946a"/>').join('');
  if(i===1)s+=[0,24,48,72,96].map(x=>'<rect x="'+(x+2)+'" y="0" width="16" height="8" fill="#b8946a"/>').join('');
  if(i===2)s+=[0,24,48,72,96].map(x=>'<rect x="'+(x+2)+'" y="14" width="16" height="9" fill="#b8946a"/>').join('');
  const bx=i===0?36:i===1?40:30,bw=i===0?48:i===1?40:60,top=i===0?40:i===1?30:44,rows=need,rh=(H-top)/rows;
  s+=i===0?'<path d="M'+bx+' '+H+'V'+(top+14)+'Q'+(bx+bw/2)+' '+(top-10)+' '+(bx+bw)+' '+(top+14)+'V'+H+'Z" fill="#1a1020"/>':'<path d="M'+bx+' '+H+'L'+(bx+6)+' '+top+'L'+(bx+bw*.4)+' '+(top+8)+'L'+(bx+bw*.7)+' '+(top-2)+'L'+(bx+bw)+' '+top+'L'+(bx+bw-4)+' '+H+'Z" fill="#1a1020"/>';
  for(let k=0;k<rows;k++){const y=H-(k+1)*rh+1,on=k<have;
    s+=on?'<rect class="'+(hit&&k===have-1?'nw3-new':'')+'" x="'+(bx+3)+'" y="'+y.toFixed(1)+'" width="'+(bw-6)+'" height="'+(rh-2).toFixed(1)+'" rx="2" fill="'+(done?'#e8c06a':'#c8a47a')+'" stroke="#5a3e22"/>'
      :'<rect x="'+(bx+3)+'" y="'+y.toFixed(1)+'" width="'+(bw-6)+'" height="'+(rh-2).toFixed(1)+'" rx="2" fill="none" stroke="rgba(232,212,154,.55)" stroke-dasharray="4 3"/>';}
  return s+'</svg>';
}
function gapStage(st,note){
  return '<div class="nw3">'+GAPS.map((g,i)=>{const have=st.h[i],done=have>=g.need;
    return '<div class="nw3-g'+(done?' done':'')+(st.hit===i?' hit':'')+'"><b>'+g.n+'</b>'+gapArt(i,g.need,have,done,st.hit===i)+'<small>'+(done?'Closed and safe':have+' of '+g.need+' stones')+'</small></div>';}).join('')+'</div>'+(note?'<p class="nw-note">'+note+'</p>':'');
}
T.nehemiah={title:'Close the gaps',
 rule:()=>'Three gaps break the wall: the gate needs three stones, the tower two and the wall three. Each right answer earns a stone, and you choose the gap it goes in. Each miss lets the enemy pull a stone from the tallest gap still open. Close at least two gaps by dusk to light the lamp.',
 async play(c){
  const me=c.multi?c.me:0,st={h:[0,0,0],hit:-1},MAXQ=9;let k=0;
  const open=()=>GAPS.map((g,i)=>i).filter(i=>st.h[i]<GAPS[i].need);
  c.stage(gapStage(st,'Close at least two gaps before dusk.'));
  while(k<MAXQ&&open().length){
    c.count('Dusk draws near: question '+(k+1)+' of up to '+MAXQ);
    const r=await c.question(c.drawQ(),{who:me,pts:0,steal:false,noAward:true,time:15000,label:'Right: earn a stone. Wrong: the enemy pulls one down.'}); k++; st.hit=-1;
    if(r.right){ const o=open(); let g=o[0];
      if(o.length>1)g=o[await c.choose({who:c.multi?me:-1,title:'Which gap does this stone go in?',options:o.map(i=>GAPS[i].n+' ('+st.h[i]+' of '+GAPS[i].need+')')})];
      st.h[g]++; st.hit=g; c.sfx('plate'); c.stage(gapStage(st,st.h[g]>=GAPS[g].need?GAPS[g].n+' is closed, and safe from the enemy.':'A stone is set in '+GAPS[g].n.toLowerCase()+'.')); }
    else { const o=open().filter(i=>st.h[i]>0).sort((a,b)=>st.h[b]-st.h[a]);
      if(o.length){ st.h[o[0]]--; st.hit=o[0]; c.sfx('smash'); c.stage(gapStage(st,'The enemy pulls a stone from '+GAPS[o[0]].n.toLowerCase()+'.')); } else c.stage(gapStage(st,'No stone to pull down yet.')); }
    const closed0=GAPS.filter((g,i)=>st.h[i]>=g.need).length;
    await c.next(k>=MAXQ||!open().length?'See the lamp':'Next question',r.right?'right':'miss',r);
  }
  const closed=GAPS.filter((g,i)=>st.h[i]>=g.need).length,stones=st.h.reduce((a,b)=>a+b,0),pts=stones*5+closed*10,ok=closed>=2;
  if(pts)c.award(me,pts);
  const line=closed+' of 3 gaps closed';
  if(c.multi)return {taker:ok?me:-1,line};
  return {lit:ok,line,need:'close at least two gaps to light it'};
 }};

/* ---------- Galilee: the great catch ---------- */
function netStage(fish,note){
  let f='';for(let i=0;i<Math.min(fish,12);i++){const x=184+(i%4)*20+(Math.floor(i/4)%2)*8,y=110+Math.floor(i/4)*12;
    f+='<g transform="translate('+x+' '+y+')"><g class="gc-f" style="animation-delay:-'+(i*.23).toFixed(2)+'s"><path d="M-9 0q7 -7 14 0q-7 7 -14 0M5 0l7 -6v12z" fill="'+(i%3?'#a8d8e8':'#d0e8f0')+'"/><circle cx="-5" cy="-1" r="1" fill="#0a2a3a"/></g></g>';}
  return '<div class="gc"><svg viewBox="0 0 320 170" aria-hidden="true"><defs><linearGradient id="gc-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a7a92"/><stop offset="1" stop-color="#0e3a4c"/></linearGradient><pattern id="gc-m" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H8M0 0V8" stroke="#e8d49a" stroke-width=".8" opacity=".7"/></pattern></defs>'
   +'<path d="M0 118q20 -8 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0V170H0Z" fill="url(#gc-w)"/><path d="M0 118q20 -8 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0" stroke="#cfeaf2" stroke-width="1.5" fill="none" opacity=".6"/>'
   +'<g class="gc-boat"><path d="M24 96Q34 120 70 122H128Q150 118 158 94Q100 102 24 96Z" fill="#6a4426"/><path d="M28 100Q90 108 154 98" stroke="#a8774a" stroke-width="2.4" fill="none"/>'
   +'<path d="M84 98V40" stroke="#3a2412" stroke-width="3.4"/><path d="M84 42Q114 54 120 92H84Z" fill="#e8dcc0"/><path d="M84 42Q114 54 120 92" stroke="#c8b890" stroke-width="1.2" fill="none"/>'
   +'<path d="M50 98l-3 -20h10l-3 20z" fill="#3a2a1c"/><circle cx="52" cy="73" r="5" fill="#3a2a1c"/><path d="M58 82L150 100" stroke="#3a2a1c" stroke-width="2.4"/>'
   +'<path d="M134 98l-3 -18h10l-3 18z" fill="#3a2a1c"/><circle cx="136" cy="75" r="5" fill="#3a2a1c"/><path d="M140 82L152 98" stroke="#3a2a1c" stroke-width="2.4"/></g>'
   +'<path d="M150 98Q196 90 262 94Q274 132 236 150Q188 158 166 136Q150 120 150 98Z" fill="url(#gc-m)" stroke="#e8d49a" stroke-width="2"/>'+[160,184,208,232,256].map(x=>'<circle cx="'+x+'" cy="'+(95-(x-150)*.01)+'" r="3.4" fill="#d8a040" stroke="#5a3a1c"/>').join('')+f+'</svg><p>'+note+'</p></div>';
}
T.galilee={title:'The great catch',
 rule:c=>c.multi?'Fill the net with three questions. Then a rival boat decides: share the catch, or try to take the lot with one question.':'Fill the net with three questions. Then ride out the storm for one question: right doubles the catch, wrong loses half. Or make for shore and keep it.',
 async play(c){
  const me=c.multi?c.me:0;let gold=0;const fishN=g=>Math.round(g*c.mult/10);
  c.stage(netStage(0,'The net is empty.'));
  for(let k=0;k<3;k++){c.count('Cast '+(k+1)+' of 3');
   const r=await c.question(c.drawQ(),{who:me,pts:0,steal:false,noAward:true,label:'10 points of fish for the net'});
   if(r.right){gold+=10;c.sfx('coins');}
   c.stage(netStage(fishN(gold),gold?plural(fishN(gold),'fish')+' in the net.':'The net is empty.'));
   await c.next(k<2?'Next question':'The storm',r.right?'right':'miss',r);}
  if(!gold){c.status('Nothing to share.');return c.multi?{taker:-1,line:'The net stayed empty'}:{lit:false,line:'The net stayed empty',need:'bring home 20 or more to light it'};}
  if(!c.multi){
   const w=await c.choose({who:-1,title:plural(fishN(gold),'fish')+' in the net. Ride out the storm? One question: right doubles the catch, wrong loses half. Or make for shore and keep it.',options:['Ride out the storm','Make for shore']});
   if(w===0){c.count('The storm');const r=await c.question(c.drawQ(),{who:0,pts:0,steal:false,noAward:true,label:'Double or half'});
    gold=r.right?gold*2:Math.floor(gold/2);c.stage(netStage(fishN(gold),r.right?'The catch is doubled!':'Half the catch is lost overboard.'));await c.next('See the lamp',r.right?'right':'miss',r);}
   c.award(0,gold);return {lit:gold>=20,line:'Home with '+plural(fishN(gold),'fish'),need:'bring home 20 or more to light it'};}
  const others=c.order().filter(x=>x!==me),rival=others.slice().sort((a,b)=>c.pts(a)-c.pts(b))[0];
  const w=await c.choose({who:rival,title:c.name(rival)+', you are the rival boat. Share the catch of '+plural(fishN(gold),'fish')+', or try to take it all with one question?',options:['Share it','Take it all']});
  if(w===0){const half=Math.ceil(gold/2);c.award(me,half);c.award(rival,gold-half);c.status('Shared.');c.stage(netStage(fishN(gold),'Shared between '+c.name(me)+' and '+c.name(rival)+'.'));await c.next('See the lamp','right');return {min:10,line:'The catch was shared'};}
  c.count('The wager');const r=await c.question(c.drawQ(),{who:rival,pts:0,steal:false,noAward:true,label:'Everything, or nothing'});
  if(r.right){c.award(rival,gold);c.stage(netStage(fishN(gold),c.name(rival)+' took the whole catch.'));await c.next('See the lamp','right',r);return {taker:gold>=20?rival:-1,line:c.name(rival)+' took the catch'};}
  c.award(me,gold+10);c.stage(netStage(fishN(gold+10),c.name(me)+' kept the catch, with 10 more for holding firm.'));await c.next('See the lamp','miss',r);
  return {taker:gold>=20?me:-1,line:c.name(me)+' kept the catch'};
 }};

/* ---------- Joseph's cup ---------- */
const BROTHERS=['Reuben','Simeon','Levi','Judah','Dan','Issachar','Zebulun','Gad','Asher','Naphtali'];
const DIMS=[
 {pairs:[['a staff','a water jar'],['a young lamb','a basket of figs']],clue:v=>'The brother with the cup was holding '+v+'.'},
 {pairs:[['a blue cloak','a red cloak'],['a striped cloak','a plain cloak']],clue:v=>'The cup was in the sack of the one in '+v+'.'},
 {pairs:[['a white headcloth','a dark headcloth'],['a bare head','a hooded head']],clue:v=>'He was wearing '+v+'.'}
];
function makeCup(r){
  const combos=shuffle([[0,0,0],[0,1,1],[1,0,1],[1,1,0]],r),names=shuffle(BROTHERS,r).slice(0,4),dims=DIMS.map(d=>pickOne(d.pairs,r));
  const people=names.map((n,k)=>({name:n,v:combos[k],text:dims.map((p,d)=>p[combos[k][d]])}));
  const thief=Math.floor(r()*4),order=shuffle([0,1,2],r);
  return {people,thief,clues:order.map(d=>DIMS[d].clue(dims[d][people[thief].v[d]]))};
}
function brother(p){
  const t=p.text.join(' '),cloak=/blue/.test(t)?'#3a64a8':/red/.test(t)?'#a8392e':/striped/.test(t)?'#8a6a46':'#9a7a52',dark=/blue/.test(t)?'#2a4a80':/red/.test(t)?'#7a2a22':'#6a5034';
  const stripe=/striped/.test(t)?'<path d="M-16 4V26M-6 1V26M6 1V26M16 4V26" stroke="#e8d49a" stroke-width="3.4"/>':'';
  const head=/white head/.test(t)?'<path d="M-17 -12Q0 -38 17 -12L20 6Q12 0 12 -8H-12Q-12 0 -20 6Z" fill="#f2ecd8"/><path d="M-15 -14H15" stroke="#a8392e" stroke-width="2.4"/>'
    :/dark head/.test(t)?'<path d="M-17 -12Q0 -38 17 -12L20 6Q12 0 12 -8H-12Q-12 0 -20 6Z" fill="#2a2230"/><path d="M-15 -14H15" stroke="#c9a46a" stroke-width="2.4"/>'
    :/hooded/.test(t)?'<path d="M-19 -6Q0 -44 19 -6L16 10Q8 -2 0 -2Q-8 -2 -16 10Z" fill="'+dark+'"/>':'<path d="M-12 -18Q0 -30 12 -18" stroke="#3a2412" stroke-width="6" fill="none" stroke-linecap="round"/>';
  const held=/staff/.test(t)?'<path d="M26 26L30 -30q4 -6 -2 -10" stroke="#6a4426" stroke-width="3.4" fill="none" stroke-linecap="round"/>'
    :/water jar/.test(t)?'<g transform="translate(28 10)"><path d="M-8 14Q-12 2 -6 -4V-8H6V-4Q12 2 8 14Z" fill="#c08a5a"/><path d="M-7 -8H7" stroke="#8a5a36" stroke-width="2"/></g>'
    :/lamb/.test(t)?'<g transform="translate(28 14)"><circle cx="-4" cy="0" r="6" fill="#fbf8f2" stroke="#8a8274" stroke-width="1.2"/><circle cx="3" cy="-2" r="6" fill="#fbf8f2" stroke="#8a8274" stroke-width="1.2"/><circle cx="8" cy="-6" r="4" fill="#3a3434"/><path d="M-6 6v5M3 5v5" stroke="#3a3434" stroke-width="1.6"/></g>'
    :/figs/.test(t)?'<g transform="translate(28 14)"><path d="M-10 -2H10L7 8H-7Z" fill="#a8774a"/><circle cx="-4" cy="-4" r="3.2" fill="#6a3a6a"/><circle cx="2" cy="-5" r="3.2" fill="#7a4a7a"/><circle cx="6" cy="-2" r="3" fill="#6a3a6a"/></g>':'';
  return '<svg viewBox="-34 -44 72 72" aria-hidden="true"><path d="M-24 26q0 -26 24 -26q24 0 24 26z" fill="'+cloak+'"/><path d="M-24 26q0 -26 24 -26q-10 8 -12 26z" fill="'+dark+'" opacity=".55"/>'+stripe
    +'<circle cy="-12" r="13" fill="#d8b088"/><path d="M-11 -6q11 16 22 0q-2 8 -11 9q-9 -1 -11 -9z" fill="#4a3020"/>'+head+'<circle cx="-5" cy="-12" r="1.6" fill="#222"/><circle cx="5" cy="-12" r="1.6" fill="#222"/>'+held+'</svg>';
}
function cupStage(m,seen,lost,out){
  return '<div class="rs-mys"><div class="rs-sus">'+m.people.map((p,k)=>'<div class="rs-card'+(out.includes(k)?' out':'')+'" data-k="'+k+'">'+brother(p)+'<b>'+p.name+'</b><small>'+p.text.join('<br>')+'</small></div>').join('')+'</div>'
   +'<ol class="rs-clues">'+[0,1,2].map(k=>'<li class="'+(k<seen.length?(lost.includes(k)?'lost':'got'):'')+'"><span>Sack '+(k+1)+'</span>'+(k<seen.length?(lost.includes(k)?'The clue was lost in the dust.':m.clues[k]):'Not yet opened')+'</li>').join('')+'</ol></div>';
}
T.joseph={title:'Whose sack holds the cup?',
 rule:()=>'A puzzle inspired by Joseph\u2019s story: the hiding place changes every game. His steward has hidden the silver cup in one brother\u2019s sack. Each right answer opens a sack and turns up a clue. Name the brother early for more points: two clues are enough to be sure.',
 async play(c){
  const m=makeCup(c.rng),seen=[],lost=[],out=[],me=c.me;const paint=()=>c.stage(cupStage(m,seen,lost,out));paint();const VALUE=[30,20,10];
  for(let k=0;k<3;k++){
   c.count('Sack '+(k+1)+' of 3');
   const r=await c.question(c.drawQ(),{who:me,pts:5,steal:true,stealPts:5});
   seen.push(k);if(!r.right)lost.push(k);paint();
   c.status(r.right?'A clue: '+m.clues[k]:'No clue from this sack.');
   const got=seen.length-lost.length,last=k===2;
   if(!last){await c.next('Open the next sack',r.right?'right':'miss',r);
    if(!got)continue;
    const w=await c.choose({who:c.multi?me:-1,title:'Name the brother now for '+VALUE[k]*c.mult+' points, or open the next sack?',options:['Name him now','Open the next sack']});
    if(w===1)continue;}
   else await c.next('Name the brother',r.right?'right':'miss',r);
   const value=VALUE[k];
   const guess=await c.choose({who:c.multi?me:-1,title:'Whose sack holds the silver cup?',options:m.people.map(p=>p.name)});
   if(guess===m.thief){c.sfx('right');c.award(c.multi?me:0,value);out.push(...[0,1,2,3].filter(x=>x!==m.thief));paint();c.status('Right: it was in '+m.people[m.thief].name+'\u2019s sack.');
    await c.next('See the lamp','right');return c.multi?{taker:me,line:c.name(me)+' found the cup'}:{lit:true,line:'You found the cup'};}
   c.sfx('wrong');out.push(guess);paint();
   if(c.multi){const others=c.order().filter(x=>x!==me);
    const who=await c.buzz({players:others,label:'Not '+m.people[guess].name+'. Does anyone else know? Tap your name.',none:'Nobody'});
    if(who>=0){const g2=await c.choose({who,title:c.name(who)+': whose sack holds the cup?',options:m.people.map(p=>p.name),disabled:out});
     if(g2===m.thief){c.sfx('steal');c.award(who,value);c.status('Right: it was in '+m.people[m.thief].name+'\u2019s sack.');out.push(...[0,1,2,3].filter(x=>x!==m.thief&&!out.includes(x)));paint();
      await c.next('See the lamp','right');return {taker:who,line:c.name(who)+' found the cup'};}
     out.push(g2);paint();}}
   c.status('The cup was in '+m.people[m.thief].name+'\u2019s sack.');await c.next('See the lamp','miss');
   return c.multi?{taker:-1,line:'The cup stayed hidden'}:{lit:false,line:'The cup stayed hidden',need:'find the cup to light it'};
  }
 }};

/* ---------- Jonah: inside the fish, listening for what is outside ---------- */
const SND=(f)=>{try{f();}catch(e){}};
const CUES={
 waves:['Waves',()=>{noise(0,1.2,500,.09);noise(.4,.9,300,.06);}],
 gulls:['Gulls',()=>{tone(1900,0,.18,.05,'triangle');tone(1500,.22,.25,.05,'triangle');tone(1800,.6,.2,.04,'triangle');}],
 splash:['A splash',()=>{noise(0,.5,2200,.12);tone(110,0,.5,.1,'sine');}],
 thunder:['Thunder',()=>{noise(0,1.4,150,.16);}],
 bell:['A ship\u2019s bell',()=>{bell(660,0,.1);bell(660,.5,.07);}],
 creak:['Creaking timber',()=>{tone(130,0,.5,.05,'sawtooth');tone(105,.45,.5,.04,'sawtooth');}],
 wind:['Wind',()=>{noise(0,1.3,900,.07);}],
 heart:['A heartbeat',()=>{tone(70,0,.15,.14,'sine');tone(70,.35,.15,.14,'sine');}]
};
const ORD=['first','second','third','fourth'];
function fishStage(head,body,dots){ return '<div class="jf"><p class="jf-h">'+head+'</p><p class="jf-b">'+body+'</p>'+(dots?'<div class="jf-d">'+dots+'</div>':'')+'</div>'; }
async function playSeq(c,seq,again){
  for(let i=0;i<seq.length;i++){
    c.stage(fishStage(again?'Hear it once more':'Listen\u2026',CUES[seq[i]][0],seq.map((x,j)=>'<i class="'+(j<=i?'on':'')+'"></i>').join('')));
    SND(CUES[seq[i]][1]); await new Promise(r=>setTimeout(r,1700));
  }
}
T.jonah={title:'Inside the fish',
 rule:()=>'It is dark inside the fish, and you can only hear what is outside. Three times, listen to a short run of sounds, then say what you heard in order. A right answer in between lets you hear the sounds once more. Get six of the eight choices right to light the lamp.',
 async play(c){
  const me=c.multi?c.me:0,sizes=[3,4,4];let right=0,total=0;
  for(let w=0;w<sizes.length;w++){
    const seq=shuffle(Object.keys(CUES),c.rng).slice(0,sizes[w]);
    c.count('Wave '+(w+1)+' of 3');
    await playSeq(c,seq,false);
    c.stage(fishStage('Surface for air','Answer right to hear the sounds once more.'));
    c.count('Wave '+(w+1)+' of 3: a breath of air');
    const r=await c.question(c.drawQ(),{who:me,pts:0,steal:false,noAward:true,time:15000,label:'Right: hear the sounds again.'});
    if(r.right){ c.sfx('right'); await playSeq(c,seq,true); }
    let remaining=seq.slice(),picked=[];
    for(let pos=0;pos<seq.length-1;pos++){
      c.stage(fishStage('Put them in order','What did you hear '+ORD[pos]+'?',picked.map(p=>'<span class="jf-p'+(p.ok?' ok':' no')+'">'+CUES[p.id][0]+'</span>').join('')));
      c.count('Wave '+(w+1)+' of 3: put them in order');
      const opts=shuffle(remaining,c.rng),idx=await c.choose({who:c.multi?me:-1,title:'What did you hear '+ORD[pos]+'?',options:opts.map(x=>CUES[x][0])});
      const pick=opts[idx],ok=pick===seq[pos]; total++; if(ok){right++;c.sfx('up');} else c.sfx('down');
      picked.push({id:pick,ok}); remaining=remaining.filter(x=>x!==pick);
    }
    c.stage(fishStage('It was','<span class="jf-o">'+seq.map(x=>CUES[x][0]).join(' \u2192 ')+'</span>'));
    c.status('You got '+picked.filter(p=>p.ok).length+' of '+picked.length+' in order.');
    await c.next(w<sizes.length-1?'The next wave':'See the lamp',picked.every(p=>p.ok)?'right':'miss');
  }
  const ok=right>=6;
  if(right)c.award(me,right*10);
  const line=right+' of '+total+' sounds placed right';
  if(c.multi)return {taker:ok?me:-1,line};
  return {lit:ok,line,need:'place six of the eight sounds right to light it'};
 }};

/* ---------- The ten lamps: how much oil to burn before the bridegroom comes ---------- */
const WATCHES=['The evening watch','The midnight watch','The last watch'];
const BURN=[{n:'Low',oil:1,pts:5},{n:'Steady',oil:2,pts:10},{n:'Bright',oil:3,pts:15}];
function oilStage(st,note){
  return '<div class="tw"><div class="tw-oil">'+Array.from({length:9},(_,i)=>'<i class="'+(i<st.oil?'on':'')+'"></i>').join('')+'</div><p class="tw-l">Oil left: '+st.oil+' of 9 \u00b7 Points: '+st.pts+'</p>'
   +'<div class="tw-w">'+WATCHES.map((n,i)=>'<div class="tw-c'+(st.w===i?' now':'')+'"><b>'+n+'</b><small>'+(st.burn[i]!=null?BURN[st.burn[i]].n+' flame':'Not yet')+'</small></div>').join('')
   +'<div class="tw-c need"><b>The bridegroom</b><small>'+(st.reveal?'needed '+st.need+' oil':'needs ? oil')+'</small></div></div>'+(note?'<p class="tw-n">'+note+'</p>':'')+'</div>';
}
T.lamps={title:'The oil and the night',
 rule:()=>'The bridegroom is late, and nobody knows how late. You start with nine measures of oil and three watches. Before each watch choose a flame: brighter earns more points for each right answer, but burns more oil. Each wrong answer spills a measure. When he comes you need enough oil left, and you will only find out how much then.',
 async play(c){
  const me=c.multi?c.me:0,st={oil:9,pts:0,w:0,burn:[],need:2+Math.floor(c.rng()*3),reveal:false};
  for(let w=0;w<3;w++){
    st.w=w;
    if(w===2) c.status(st.need===2?'You hear music far off: he may be close.':st.need===3?'Faint footsteps, but who can say?':'Only silence: he may be a long way off.');
    c.stage(oilStage(st,w===2?(st.need===2?'Music far off: he may be close.':st.need===3?'Faint footsteps, but who can say?':'Only silence: he may be a long way off.'):'Choose how brightly to burn.'));
    const opts=BURN.map((b,i)=>i).filter(i=>BURN[i].oil<=st.oil);
    let lvl=-1;
    if(opts.length)lvl=opts[opts.length>1?await c.choose({who:c.multi?me:-1,title:WATCHES[w]+': how bright a flame?',options:opts.map(i=>BURN[i].n+': burns '+BURN[i].oil+' oil, '+BURN[i].pts+' points a right answer')}):0];
    st.burn[w]=lvl>=0?lvl:null; if(lvl>=0)st.oil-=BURN[lvl].oil;
    c.stage(oilStage(st,lvl>=0?BURN[lvl].n+' flame: '+BURN[lvl].oil+' oil burned.':'No oil left: the watch passes in the dark.'));
    if(lvl<0){ await c.next(w<2?'The next watch':'The bridegroom comes','miss'); continue; }
    for(let q=0;q<2;q++){
      c.count(WATCHES[w]+': question '+(q+1)+' of 2');
      const r=await c.question(c.drawQ(),{who:me,pts:0,steal:false,noAward:true,time:15000,label:BURN[lvl].n+' flame: '+BURN[lvl].pts+' points if right. Wrong spills oil.'});
      if(r.right){st.pts+=BURN[lvl].pts;c.sfx('up');} else {st.oil=Math.max(0,st.oil-1);c.sfx('down');}
      c.stage(oilStage(st,r.right?'+'+BURN[lvl].pts+' points.':'A measure of oil spills.'));
      await c.next(q<1?'Next question':(w<2?'The next watch':'The bridegroom comes'),r.right?'right':'miss',r);
    }
  }
  st.reveal=true; const ok=st.oil>=st.need;
  c.stage(oilStage(st,ok?'You had '+st.oil+' oil and needed '+st.need+': the lamps were burning when he came.':'You had '+st.oil+' oil but needed '+st.need+': the lamps went out before he came.'));
  c.sfx(ok?'right':'down'); if(st.pts)c.award(me,st.pts);
  await c.next('See the lamp',ok?'right':'miss');
  const line=ok?'The lamps were still burning':'The lamps went out';
  if(c.multi)return {taker:ok?me:-1,line};
  return {lit:ok,line,need:'keep enough oil for the bridegroom to light it'};
 }};
const st4=document.createElement('style');
st4.textContent='.nw3,.tw-w{display:flex;gap:10px;justify-content:center;align-items:flex-end;margin:6px 0}.nw3-g{flex:1;max-width:130px;text-align:center}.nw3-g b{display:block;font-size:14px}.nw3-s{display:flex;flex-direction:column-reverse;gap:3px;margin:6px 0}.nw3-s i{height:22px;border-radius:3px;border:1px dashed rgba(232,212,154,.4)}.nw3-s i.on{background:#b8946a;border:0;box-shadow:inset 0 -3px 0 rgba(0,0,0,.2)}.nw3-g.done .nw3-s i.on{background:#e8c06a}.nw3-g.hit .nw3-s i.on:last-child{animation:nwp .5s ease-out}.nw3-g small{font-size:12px;opacity:.85}.nw3-a{display:block;width:100%;height:auto;margin:6px 0;filter:drop-shadow(0 6px 10px rgba(0,0,0,.35))}.nw3-g.done .nw3-a{filter:drop-shadow(0 0 12px rgba(232,192,106,.55))}.nw3-new{animation:nwp .5s ease-out;transform-box:fill-box}@media (prefers-reduced-motion:reduce){.nw3-new{animation:none}}'
+'.jf{text-align:center;padding:16px 8px;border-radius:24px;background:radial-gradient(ellipse at 50% 130%,rgba(150,70,40,.45),transparent 70%),repeating-linear-gradient(90deg,rgba(255,255,255,.035) 0 2px,transparent 2px 28px)}.jf-h{margin:0;font-size:15px;opacity:.85}.jf-b{margin:8px 0;font-size:clamp(24px,5vw,38px);font-weight:800}.jf-d{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.jf-d i{width:12px;height:12px;border-radius:50%;background:rgba(255,255,255,.2)}.jf-d i.on{background:#ffd27a}.jf-p{padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.12);font-size:14px}.jf-p.ok{background:#2e7d4f}.jf-p.no{background:#8a3a2a}.jf-o{font-size:clamp(16px,3.6vw,22px)}'
+'.tw{text-align:center}.tw-oil{display:flex;gap:6px;justify-content:center;margin:8px 0}.tw-oil i{width:16px;height:22px;border-radius:50% 50% 60% 60%/40% 40% 60% 60%;border:1px solid rgba(255,210,122,.4)}.tw-oil i.on{background:linear-gradient(#ffe9a0,#e8a455)}.tw-l{margin:0;font-weight:700}.tw-c{flex:1;max-width:120px;padding:8px 6px;border-radius:12px;background:rgba(255,255,255,.07)}.tw-c.now{box-shadow:0 0 0 2px #ffd27a}.tw-c b{display:block;font-size:13px}.tw-c small{font-size:12px;opacity:.85}.tw-c.need{background:rgba(120,50,30,.4)}.tw-n{margin:8px 0 0;font-weight:700;font-size:15px}';
document.head.appendChild(st4);

/* ---------- The Red Sea: the waters stand for only a few beats; walk, run or hold ---------- */
function seaStage(st,note){
  const gap=st.pos-st.ch;
  return '<div class="rsx"><div class="rsx-t">'+Array.from({length:9},(_,i)=>'<i class="'+(i===st.pos?'me':(i===st.ch?'ch':''))+(i===8?' far':'')+'">'+(i===st.pos?'You':(i===st.ch?'Pharaoh':(i===8?'Shore':'')))+'</i>').join('')+'</div>'
   +'<p class="rsx-l">Chariots: '+gap+' step'+(gap===1?'':'s')+' behind \u00b7 The waters hold for '+st.beats+' more beat'+(st.beats===1?'':'s')+(st.shield?' \u00b7 Steady: the next miss is forgiven':'')+'</p>'+(note?'<p class="rsx-n">'+note+'</p>':'')+'</div>';
}
T.redsea={title:'Hold the waters',
 rule:()=>'The waters stand like walls for only nine beats, and Pharaoh\u2019s chariots are three steps behind. Each beat, choose your pace. Walk takes one step if you answer right. Run takes two, but a miss makes you stumble back and the chariots gain two. Hold steadies you, so the next miss is forgiven, but the chariots gain a step. Reach the far shore before the chariots catch you or the waters close.',
 async play(c){
  const me=c.multi?c.me:0,st={pos:0,ch:-3,beats:9,shield:false};
  while(st.pos<8&&st.beats>0&&st.pos-st.ch>0){
    c.stage(seaStage(st,'Choose your pace.'));
    c.count('The waters hold: '+st.beats+' beats left');
    const idx=await c.choose({who:c.multi?me:-1,title:'How will you cross this beat?',options:['Walk: one step, steady','Run: two steps, but a miss makes you stumble','Hold: steady yourself, the chariots gain a step']});
    st.beats--;
    if(idx===2){ st.shield=true; st.ch++; c.sfx('plate'); c.stage(seaStage(st,'You steady yourself. The chariots gain a step.')); await c.next(st.pos-st.ch<=0||st.beats<=0?'See the lamp':'Next beat','miss'); continue; }
    const r=await c.question(c.drawQ(),{who:me,pts:0,steal:false,noAward:true,time:15000,label:idx===1?'Run: right gains two steps, a miss stumbles you.':'Walk: right gains a step.'});
    if(r.right){ st.pos=Math.min(8,st.pos+(idx===1?2:1)); st.ch++; c.sfx('up'); }
    else if(st.shield){ st.shield=false; st.ch++; c.sfx('down'); }
    else { if(idx===1)st.pos=Math.max(0,st.pos-1); st.ch+=idx===1?2:1; c.sfx('down'); }
    c.stage(seaStage(st,r.right?'You press on.':(st.shield?'':'The chariots gain.')));
    await c.next(st.pos>=8||st.pos-st.ch<=0||st.beats<=0?'See the lamp':'Next beat',r.right?'right':'miss',r);
  }
  const ok=st.pos>=8&&st.pos-st.ch>0, pts=st.pos*4+(ok?(st.pos-st.ch)*3:0);
  if(pts)c.award(me,pts);
  const line=ok?'You reached the far shore':(st.pos-st.ch<=0?'The chariots caught up':'The waters closed');
  if(c.multi)return {taker:ok?me:-1,line};
  return {lit:ok,line,need:'cross to the far shore before the chariots or the waters catch you'};
 }};

/* ---------- The scroll cave: a torn scroll to restore ---------- */
const SCROLLS=[
 {ref:'Psalm 23:1\u20134 (KJV)',lines:['The LORD is my shepherd; I shall not want.','He maketh me to lie down in green pastures: he leadeth me beside the still waters.','He restoreth my soul: he leadeth me in the paths of righteousness for his name\u2019s sake.','Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me.']},
 {ref:'Genesis 1:1\u20135 (KJV)',lines:['In the beginning God created the heaven and the earth.','And the earth was without form, and void; and darkness was upon the face of the deep.','And the Spirit of God moved upon the face of the waters.','And God said, Let there be light: and there was light.','And God saw the light, that it was good: and God divided the light from the darkness.']},
 {ref:'Luke 2:8\u201311 (KJV)',lines:['And there were in the same country shepherds abiding in the field, keeping watch over their flock by night.','And, lo, the angel of the Lord came upon them, and the glory of the Lord shone round about them: and they were sore afraid.','And the angel said unto them, Fear not: for, behold, I bring you good tidings of great joy, which shall be to all people.','For unto you is born this day in the city of David a Saviour, which is Christ the Lord.']},
 {ref:'Psalm 121:1\u20134 (KJV)',lines:['I will lift up mine eyes unto the hills, from whence cometh my help.','My help cometh from the LORD, which made heaven and earth.','He will not suffer thy foot to be moved: he that keepeth thee will not slumber.','Behold, he that keepeth Israel shall neither slumber nor sleep.']},
 {ref:'Matthew 6:9\u201313 (KJV)',lines:['Our Father which art in heaven, Hallowed be thy name.','Thy kingdom come, Thy will be done in earth, as it is in heaven.','Give us this day our daily bread.','And forgive us our debts, as we forgive our debtors.','And lead us not into temptation, but deliver us from evil.']}];
function scrollStage(sc,placed,note){
  return '<div class="sc"><p class="sc-h">The scroll is torn. Put its lines back in order.</p><ol class="sc-l">'+sc.lines.map((l,i)=>{const p=placed[i];return '<li class="'+(p?(p.locked?'lock':(p.ok?'ok':'no')):'')+'">'+(p?p.text:'\u2026')+'</li>';}).join('')+'</ol>'+(note?'<p class="sc-n">'+note+'</p>':'')+'</div>';
}
T.scroll={title:'Restore the scroll',
 rule:()=>'A scroll has been torn into pieces. Answer three questions: each right answer shows you where one piece belongs. Then put the rest back in order. All but one piece in the right place lights the lamp.',
 async play(c){
  const me=c.multi?c.me:0,sc=SCROLLS[Math.floor(c.rng()*SCROLLS.length)],n=sc.lines.length,placed=new Array(n).fill(null);
  c.stage(scrollStage(sc,placed,'Torchlight shows you where a piece belongs for each right answer.'));
  for(let k=0;k<3;k++){
    c.count('Torchlight '+(k+1)+' of 3');
    const r=await c.question(c.drawQ(),{who:me,pts:0,steal:false,noAward:true,time:15000,label:'Right: the torch shows where one piece belongs.'});
    if(r.right){ const free=placed.map((p,i)=>i).filter(i=>!placed[i]); if(free.length){ const i=free[Math.floor(c.rng()*free.length)]; placed[i]={text:sc.lines[i],locked:true,ok:true}; c.sfx('up'); } }
    c.stage(scrollStage(sc,placed,r.right?'A piece slides into place.':'The torch gutters.'));
    await c.next(k<2?'Next question':'Restore the rest',r.right?'right':'miss',r);
  }
  let pool=sc.lines.filter((l,i)=>!(placed[i]&&placed[i].locked));
  const slots=placed.map((p,i)=>i).filter(i=>!placed[i]);
  for(let s=0;s<slots.length;s++){
    const i=slots[s]; let pick;
    if(pool.length===1)pick=pool[0];
    else{ c.stage(scrollStage(sc,placed,'Which piece belongs in line '+(i+1)+'?')); c.count('Line '+(i+1)+' of '+n);
      const opts=shuffle(pool,c.rng); pick=opts[await c.choose({who:c.multi?me:-1,title:'Which piece belongs in line '+(i+1)+'?',options:opts})]; }
    const ok=pick===sc.lines[i]; placed[i]={text:pick,locked:false,ok}; pool=pool.filter(x=>x!==pick); c.sfx(ok?'up':'down');
  }
  const right=placed.filter(p=>p.ok).length, ok=right>=n-1;
  c.stage(scrollStage(sc,placed,sc.ref+': '+right+' of '+n+' pieces in place.'));
  if(right)c.award(me,right*8);
  await c.next('See the lamp',ok?'right':'miss');
  const line=right+' of '+n+' pieces in place ('+sc.ref+')';
  if(c.multi)return {taker:ok?me:-1,line};
  return {lit:ok,line,need:'put all but one piece in place to light it'};
 }};

/* ---------- Paul's journeys: plan a route to Rome within the days you have ---------- */
const PCITY={Antioch:[285,100],Damascus:[285,42],Ephesus:[205,88],Philippi:[150,38],Athens:[135,92],Corinth:[100,128],Rome:[26,62]};
const PEDGE={Antioch:{Damascus:1,Ephesus:3,Philippi:4},Damascus:{Ephesus:4},Ephesus:{Philippi:2,Athens:2,Corinth:2},Philippi:{Athens:2,Corinth:3},Athens:{Corinth:1,Rome:4},Corinth:{Athens:1,Rome:4}};
const PHINT={Damascus:'where Saul\u2019s life changed',Ephesus:'a great temple of Artemis',Philippi:'a prison, a jailer and a seller of purple',Athens:'an altar to an unknown god',Corinth:'a church that received two letters',Rome:'the capital, the end of the road'};
function routeStage(st,note){
  const lines=Object.keys(PEDGE).map(a=>Object.keys(PEDGE[a]).map(b=>'<line x1="'+PCITY[a][0]+'" y1="'+PCITY[a][1]+'" x2="'+PCITY[b][0]+'" y2="'+PCITY[b][1]+'" stroke="'+(st.trail.includes(a)&&st.trail.includes(b)&&Math.abs(st.trail.indexOf(a)-st.trail.indexOf(b))===1?'#ffd27a':'rgba(246,230,196,.25)')+'" stroke-width="'+(st.trail.includes(a)&&st.trail.includes(b)&&Math.abs(st.trail.indexOf(a)-st.trail.indexOf(b))===1?3:1.5)+'"/>').join('')).join('');
  const nodes=Object.keys(PCITY).map(k=>'<g><circle cx="'+PCITY[k][0]+'" cy="'+PCITY[k][1]+'" r="'+(k===st.cur?8:6)+'" fill="'+(k===st.cur?'#ffd27a':(st.trail.includes(k)?'#e8a455':'#6a5240'))+'" stroke="#f6e6c4" stroke-width="1.5"/><text x="'+PCITY[k][0]+'" y="'+(PCITY[k][1]+(k==='Corinth'?20:-11))+'" text-anchor="middle" font-size="11" fill="#f6e6c4">'+k+'</text></g>').join('');
  return '<div class="pm"><svg viewBox="0 0 320 150" aria-hidden="true">'+lines+nodes+'</svg><p class="pm-l">Days left: '+st.days+' \u00b7 Points: '+st.pts+'</p>'+(note?'<p class="pm-n">'+note+'</p>':'')+'</div>';
}
T.paul={title:'Plan the route',
 rule:()=>'Paul must reach Rome with the days you have. From each city you choose the next, and each leg costs days. To arrive on time you answer a question: right earns the city\u2019s points, wrong costs a day to rough seas. Longer routes visit more cities but leave less time. Reach Rome in time to light the lamp.',
 async play(c){
  const me=c.multi?c.me:0,st={cur:'Antioch',days:11,pts:0,trail:['Antioch']};
  while(st.cur!=='Rome'&&st.days>0){
    const opts=Object.keys(PEDGE[st.cur]||{}).filter(d=>!st.trail.includes(d)||d==='Rome');
    if(!opts.length)break;
    c.stage(routeStage(st,'Where does Paul go next?')); c.count('From '+st.cur+': '+st.days+' days left');
    const dest=opts[opts.length>1?await c.choose({who:c.multi?me:-1,title:'From '+st.cur+', where next?',options:opts.map(d=>d+': '+PEDGE[st.cur][d]+' day'+(PEDGE[st.cur][d]===1?'':'s')+', '+PHINT[d])}):0];
    st.days-=PEDGE[st.cur][dest]; st.cur=dest; st.trail.push(dest);
    if(st.days<0){ c.stage(routeStage(st,'The days run out at sea.')); await c.next('See the lamp','miss'); break; }
    c.stage(routeStage(st,'Paul reaches '+dest+'. Answer to arrive on time.')); c.count('Arriving at '+dest);
    const r=await c.question(c.drawQ(),{who:me,pts:0,steal:false,noAward:true,time:15000,label:'Right: arrive and earn the city\u2019s points. Wrong: a day lost to rough seas.'});
    if(r.right){ st.pts+=dest==='Rome'?20:10; c.sfx('up'); } else { st.days-=1; c.sfx('down'); }
    c.stage(routeStage(st,r.right?'Paul arrives in '+dest+'.':'Rough seas: a day lost.'));
    await c.next(st.cur==='Rome'||st.days<=0?'See the lamp':'On to the next city',r.right?'right':'miss',r);
  }
  const ok=st.cur==='Rome'&&st.days>=0;
  const pts=st.pts+(ok?Math.max(0,st.days)*5:0); if(pts)c.award(me,pts);
  const line=ok?'Paul reached Rome with '+Math.max(0,st.days)+' day'+(st.days===1?'':'s')+' to spare':'Paul did not reach Rome in time';
  if(c.multi)return {taker:ok?me:-1,line};
  return {lit:ok,line,need:'reach Rome before the days run out to light it'};
 }};
const st5=document.createElement('style');
st5.textContent='.rsx{text-align:center}.rsx-t{display:flex;gap:3px;justify-content:center;margin:10px 0}.rsx-t i{flex:1;max-width:44px;height:44px;border-radius:6px;background:rgba(214,170,100,.28);font-style:normal;font-size:10px;line-height:44px;font-weight:800;overflow:hidden}.rsx-t i.me{background:#e8a455;color:#1c0f09}.rsx-t i.ch{background:#8a3a2a;color:#f6e6c4}.rsx-t i.far{background:rgba(120,200,160,.3)}.rsx-l{margin:0;font-weight:700;font-size:15px}.rsx-n{margin:6px 0 0;font-size:15px}'
+'.sc{padding:6px 4px}.sc-h{margin:0 0 6px;font-weight:700;text-align:center;font-size:15px}.sc-l{list-style:decimal;margin:0;padding:10px 12px 10px 34px;background:linear-gradient(#e9d8ae,#d8c291);color:#3a2412;border-radius:10px;font-family:Georgia,serif;font-size:14px;line-height:1.35}.sc-l li{margin:4px 0;opacity:.55}.sc-l li.lock,.sc-l li.ok{opacity:1}.sc-l li.lock{font-weight:700}.sc-l li.no{opacity:1;color:#8a3a2a;text-decoration:line-through}.sc-n{margin:6px 0 0;text-align:center;font-weight:700;font-size:14px}'
+'.pm{text-align:center}.pm svg{width:min(100%,420px);height:auto}.pm-l{margin:2px 0;font-weight:800}.pm-n{margin:4px 0 0;font-size:15px}';
document.head.appendChild(st5);

/* In Carry the Light, the bearer answers and makes each round's key call; everyone else advises.
   Before every world except the Ark (which has its own jobs), the bearer picks the person they will lean on. */
const ADVISER={redsea:'Who judges the pace with you?',jacob:'Who keeps time for you?',jonah:'Who listens with you?',galilee:'Who do you trust to judge this storm?',
 paul:'Who navigates with you?',joseph:'Who is your detective?',scroll:'Who reads the scroll with you?',nehemiah:'Who helps you plan the gaps?',sinai:'Who keeps you steady?',lamps:'Who keeps watch with you?',daniel:'Who keeps watch with you?'};
['redsea','jonah','paul','joseph','galilee','scroll','ark','lamps','nehemiah','jacob','sinai','daniel'].forEach(id=>{const t=T[id]; if(!t)return; const play=t.play;
  t.play=async function(c){ const who=window.TL_CARRY&&window.TL_CARRY.bearerName(); if(!who)return play.call(this,c);
    let adv='';
    if(ADVISER[id]&&window.TL_CARRY.others){const others=shuffle(window.TL_CARRY.others(),c.rng).slice(0,4);
      if(others.length>1){c.count('Who do you lean on?');adv=others[await c.choose({who:-1,title:who+' carries the lamp. '+ADVISER[id],options:others})];}
      else if(others.length===1)adv=others[0];}
    /* going back for a dark lamp is a second chance: three easier questions, and two right answers light it */
    const S0=window.__tl&&window.__tl.S, ret=!!(S0&&S0.carry&&(S0.carry.tried[S0.pos]||0)>1&&T.classic), seen=new Set();
    if(ret){const rr=document.getElementById('rRule'); if(rr)rr.innerHTML='<b>Second chance.</b> Three easier questions, one at a time. Two right answers light the lamp.';}   /* say so, rather than the usual rule for this story */
    const c2=Object.create(c); c2.count=x=>c.count((ret?'Second chance \u00b7 ':'')+x+' \u00b7 '+who+' answers'+(adv?', '+adv+' advises':''));
    if(ret){const bank=window.RF_BANK&&window.RF_BANK[S0.topic],pool=bank?(S0.diff==='kids'&&bank.K?[].concat(bank.K):[].concat(bank[1]||[],bank[2]||[])):[];
      c2.drawQ=()=>{ if(!pool.length)return c.drawQ(); let q=null; for(let k=0;k<8;k++){q=pool[Math.floor(c.rng()*pool.length)]; if(!seen.has(q.q))break;} seen.add(q.q);
        return {q:q.q,correct:q.correct,ref:q.ref,opts:shuffle([q.correct].concat(q.wrong.slice(0,3)),c.rng)}; }; }
    if(c.choose)c2.choose=o=>c.choose(Object.assign({},o,{title:who+' carries the lamp. '+(o.title||'')}));
    return (ret?T.classic.play:play).call(this,c2); }; });
})();
