/* An offline stand-in for js/big-quiz-access.js (and, served as js/show-access.js, for Chapter & Verse), used only by local browser tests and preview pictures.
   It keeps one synthetic room database in localStorage, so a host page and phone pages in the same
   test browser share it, and gives each page its own guest identity (sessionStorage) unless the
   test asks two pages to share one. It mirrors the server's rules that the pages rely on: the
   phase-by-phase state allowlist, one membership per identity, closed questions, buzzer lanes and
   the finale totals. It is not the real security boundary and is never served to the live site. */
(function(global){
  'use strict';
  const SHOW=/show-access\.js/.test((global.document&&global.document.currentScript&&global.document.currentScript.src)||'');
  const P=SHOW?'tb_show_':'tb_bigquiz_', DB_KEY=P+'fake_db', HOST_KEY=P+'host_room_v1', PLAYER_KEY=P+'player_room_v1';
  const ALPHA='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  function uuid(){return global.crypto.randomUUID();}
  function copy(v){return v==null?v:JSON.parse(JSON.stringify(v));}
  function load(){try{return JSON.parse(global.localStorage.getItem(DB_KEY)||'')||{rooms:{},members:[],questions:{},answers:[],buzzes:[],awards:[]};}catch(e){return {rooms:{},members:[],questions:{},answers:[],buzzes:[],awards:[]};}}
  function save(db){global.localStorage.setItem(DB_KEY,JSON.stringify(db));}
  function read(k){try{return global.localStorage.getItem(k)||'';}catch(e){return '';}}
  function write(k,v){if(v)global.localStorage.setItem(k,v);else global.localStorage.removeItem(k);}
  function uid(){
    const shared=new URLSearchParams(global.location.search).get('fakeuid');
    if(shared)return shared;
    let u=global.sessionStorage.getItem(P+'fake_uid');
    if(!u){u=uuid();global.sessionStorage.setItem(P+'fake_uid',u);}
    return u;
  }
  function fail(message,code,status){const e=new Error(message);e.code=code||'42501';e.status=status||403;return e;}
  function wait(){return new Promise(r=>setTimeout(r,20));}
  function roomJson(r){return copy({id:r.id,code:r.code,seed:r.seed,phase:r.phase,run_id:r.run_id,version:r.version,round_type:r.round_type,
    round_index:r.round_index,q_index:r.q_index,q_id:r.q_id,deadline:r.deadline,state:r.state,expires_at:r.expires_at});}
  function memberJson(m){return {id:m.id,name:m.name,tag:m.tag,score:m.score,joined_at:m.joined_at,last_seen:m.last_seen};}
  function roomFor(db,code,host){
    const r=db.rooms[String(code||'').trim().toUpperCase()];
    if(!r||Date.parse(r.expires_at)<=Date.now()||(host&&r.host!==uid()))throw fail('Big Quiz room unavailable');
    return r;
  }
  function memberFor(db,r){const m=db.members.find(x=>x.room===r.id&&x.user===uid()&&!x.left);if(!m)throw fail('Active room membership required');return m;}
  function active(db,r){return db.members.filter(m=>m.room===r.id&&!m.left);}
  function finale(db,r){
    const out={};
    for(const tag of ['youth','adult']){const ms=active(db,r).filter(m=>m.tag===tag).sort((a,b)=>b.score-a.score||a.joined_at.localeCompare(b.joined_at));
      out[tag]={top:ms.slice(0,3).map(m=>({name:m.name,score:m.score})),total:ms.reduce((s,m)=>s+m.score,0),count:ms.length};}
    const y=out.youth,a=out.adult;out.teamWin=y.count+a.count===0?null:y.total>a.total?'youth':a.total>y.total?'adult':'tie';
    return out;
  }
  function lane(db,r,l){
    const m=l&&l.bid?db.members.find(x=>x.id===l.bid&&x.room===r.id):null;
    return {st:l.st,bid:l.bid||null,bname:m?m.name:null,adl:l.adl||null,out:l.out||[],win:l.win||null};
  }
  function clean(db,r,ph,s){
    s=s||{};const o={teams:{youth:(s.teams||{}).youth,adult:(s.teams||{}).adult}};
    if(SHOW){ if(s.bible!=='KJV'&&s.bible!=='NIV')throw fail('Invalid Bible version','22023',400); o.bible=s.bible; }
    if(ph==='lobby')return o;
    o.round=s.round;
    if(ph==='round_intro')return Object.assign(o,{rules:s.rules});
    if(ph==='round_scores')return o;
    if(ph==='final')return Object.assign(o,{fin:finale(db,r)});
    if(ph==='closing')return Object.assign(o,{close:{ref:(s.close||{}).ref,text:(s.close||{}).text}});
    Object.assign(o,{qnum:s.qnum,qtotal:s.qtotal});
    if(ph==='question'||ph==='reveal'){
      if(!Array.isArray(s.opts)||s.opts.length!==4)throw fail('Exactly four options required','22023',400);
      Object.assign(o,{opts:s.opts,live:!!s.live,qkind:s.qkind,qtext:s.qtext});
      if('prompt' in s)o.prompt=s.prompt;
      if(ph==='reveal')o.correct=s.correct;
      return o;
    }
    if(ph==='buzzer'){const b=s.bz||{};
      o.bz={phase:b.phase,opts:b.opts,correct:b.phase==='reveal'?b.correct:null,live:!!b.live,qtext:b.qtext,
        lanes:{youth:lane(db,r,(b.lanes||{}).youth||{st:'open'}),adult:lane(db,r,(b.lanes||{}).adult||{st:'open'})}};return o;}
    if(ph==='fiveclues'){const f=s.fc||{};
      o.fc={phase:f.phase,opts:f.opts,clueIdx:f.clueIdx,pointsNow:5-f.clueIdx,correct:f.phase==='reveal'?f.correct:null,live:!!f.live,cat:f.cat,clues:f.clues};return o;}
    throw fail('Unsupported phase','22023',400);
  }
  const API={
    async create_room(){const db=load();let code='';do{code='';for(let i=0;i<5;i++)code+=ALPHA[Math.floor(Math.random()*ALPHA.length)];}while(db.rooms[code]);
      const r={id:uuid(),code,host:uid(),seed:Math.floor(Math.random()*1e9),phase:'lobby',run_id:null,version:0,round_type:null,round_index:null,q_index:null,q_id:'',
        deadline:null,state:{teams:{}},expires_at:new Date(Date.now()+12*3600e3).toISOString(),cur:null};
      db.rooms[code]=r;save(db);return roomJson(r);},
    async host_resume(a){return roomJson(roomFor(load(),a.p_code,true));},
    async begin_run(a){const db=load(),r=roomFor(db,a.p_code,true);if(r.version!==a.p_expected_version)throw fail('Stale host version','PT409',409);
      for(const q of Object.values(db.questions))if(q.room===r.id)q.closed=true;
      Object.assign(r,{run_id:uuid(),phase:'lobby',round_type:null,round_index:null,q_index:null,q_id:'',cur:null,deadline:null,state:SHOW?{teams:r.state.teams,bible:r.state.bible}:{teams:r.state.teams},version:r.version+1});save(db);return roomJson(r);},
    async host_publish(a){const db=load(),r=roomFor(db,a.p_code,true),p=a.p_patch||{};
      if(r.version!==a.p_expected_version)throw fail('Stale host version','PT409',409);
      const ph=p.phase||r.phase,typ=p.round_type||r.round_type,ri='round_index' in p?p.round_index:r.round_index,qi='q_index' in p?p.q_index:r.q_index,key='q_id' in p?(p.q_id||''):r.q_id;
      let qs=null;
      if(['question','reveal','buzzer','fiveclues'].includes(ph)){
        if(key!==r.run_id+':p'+ri+'q'+qi)throw fail('Invalid current question key','22023',400);
        let q=db.questions[r.id+'|'+key];
        if(!q){q=db.questions[r.id+'|'+key]={id:uuid(),room:r.id,run:r.run_id,key,mode:typ,closed:false};}
        qs=q.id;
      }
      const st=clean(db,r,ph,p.state);
      if(r.cur&&r.cur!==qs)for(const q of Object.values(db.questions))if(q.id===r.cur)q.closed=true;
      if(qs){const q=Object.values(db.questions).find(x=>x.id===qs);
        q.accepting=(ph==='question'||(ph==='fiveclues'&&st.fc.phase==='clue')||(ph==='buzzer'&&st.bz.phase==='open'))&&!q.closed;
        if(ph==='reveal'||(ph==='buzzer'&&st.bz.phase==='reveal')||(ph==='fiveclues'&&st.fc.phase==='reveal'))q.closed=true;}
      Object.assign(r,{phase:ph,round_type:typ,round_index:ri,q_index:qi,q_id:key,cur:qs,deadline:'deadline' in p?p.deadline:r.deadline,state:st,version:r.version+1});
      save(db);return roomJson(r);},
    async host_members(a){const db=load(),r=roomFor(db,a.p_code,true);return active(db,r).map(memberJson);},
    async host_answers(a){const db=load(),r=roomFor(db,a.p_code,true),q=db.questions[r.id+'|'+a.p_question_key];if(!q)throw fail('Question unavailable');
      return db.answers.filter(x=>x.q===q.id).map(x=>{const m=db.members.find(y=>y.id===x.m);return {player_id:m.id,tag:m.tag,choice:x.choice,created_at:x.at,q_id:q.key};});},
    async host_buzzes(a){const db=load(),r=roomFor(db,a.p_code,true),q=db.questions[r.id+'|'+a.p_question_key];if(!q)throw fail('Question unavailable');
      return db.buzzes.filter(x=>x.q===q.id).map(x=>{const m=db.members.find(y=>y.id===x.m);return {player_id:m.id,name:m.name,tag:m.tag,created_at:x.at,q_id:q.key};});},
    async close_submissions(a){const db=load(),r=roomFor(db,a.p_code,true);if(r.version!==a.p_expected_version)throw fail('Stale host version','PT409',409);
      const q=Object.values(db.questions).find(x=>x.id===r.cur&&x.key===a.p_question_key);if(!q)throw fail('Question unavailable');
      q.accepting=false;q.closed=true;if(!q.snap)q.snap=db.answers.filter(x=>x.q===q.id).map(x=>{const m=db.members.find(y=>y.id===x.m);return {player_id:m.id,tag:m.tag,choice:x.choice,created_at:x.at,q_id:q.key};});
      r.version++;save(db);return {room:roomJson(r),answers:q.snap};},
    async award(a){const db=load(),r=roomFor(db,a.p_code,true),q=db.questions[r.id+'|'+a.p_question_key],m=db.members.find(x=>x.id===a.p_member_id&&x.room===r.id);
      if(!q||!m)throw fail('Award target unavailable');
      const prev=db.awards.find(x=>x.q===q.id&&x.m===m.id);if(prev)return {member_id:m.id,score:m.score,points:prev.points,already_awarded:true};
      if(m.left)return {member_id:m.id,score:m.score,points:0,already_awarded:false,skipped_member_left:true};
      db.awards.push({q:q.id,m:m.id,points:a.p_points});m.score+=a.p_points;save(db);return {member_id:m.id,score:m.score,points:a.p_points,already_awarded:false};},
    async preview(a){const db=load(),r=db.rooms[String(a.p_code||'').trim().toUpperCase()];if(!r)return null;return {code:r.code,phase:r.phase,state:{teams:r.state.teams}};},
    async join(a){const db=load(),r=roomFor(db,a.p_code,false);let m=db.members.find(x=>x.room===r.id&&x.user===uid()&&!x.left);
      if(!m){m={id:uuid(),room:r.id,user:uid(),name:String(a.p_name).trim(),tag:a.p_tag,score:0,joined_at:new Date().toISOString(),last_seen:new Date().toISOString()};db.members.push(m);save(db);}
      return memberJson(m);},
    async my_membership(a){const db=load(),r=roomFor(db,a.p_code,false),m=db.members.find(x=>x.room===r.id&&x.user===uid()&&!x.left);return m?memberJson(m):null;},
    async heartbeat(a){const db=load(),r=roomFor(db,a.p_code,false),m=memberFor(db,r);m.last_seen=new Date().toISOString();save(db);return memberJson(m);},
    async leave(a){const db=load(),r=roomFor(db,a.p_code,false);for(const m of db.members)if(m.room===r.id&&m.user===uid()&&!m.left)m.left=true;save(db);return {left:true};},
    async player_state(a){const db=load(),r=roomFor(db,a.p_code,false);memberFor(db,r);return roomJson(r);},
    async answer(a){const db=load(),r=roomFor(db,a.p_code,false),m=memberFor(db,r),q=db.questions[r.id+'|'+a.p_question_key];
      if(!q)throw fail('Question unavailable');
      let x=db.answers.find(y=>y.q===q.id&&y.m===m.id);
      if(x){if(x.choice!==a.p_choice)throw fail('Answer already recorded','23505',409);}
      else{
        if(q.id!==r.cur||!q.accepting||q.closed)throw fail('Question is closed');
        if(q.mode==='buzzer'){const l=(r.state.bz.lanes||{})[m.tag]||{};if(r.state.bz.phase!=='open'||l.st!=='answering'||l.bid!==m.id||(l.out||[]).includes(m.id))throw fail('Only the selected buzzer player may answer');}
        x={q:q.id,m:m.id,choice:a.p_choice,at:new Date().toISOString()};db.answers.push(x);save(db);}
      return {player_id:m.id,tag:m.tag,choice:x.choice,created_at:x.at,q_id:q.key};},
    async buzz(a){const db=load(),r=roomFor(db,a.p_code,false),m=memberFor(db,r),q=db.questions[r.id+'|'+a.p_question_key];
      if(!q)throw fail('Question unavailable');
      let b=db.buzzes.find(y=>y.q===q.id&&y.m===m.id);
      if(!b){const l=(r.state.bz&&r.state.bz.lanes||{})[m.tag]||{};
        if(q.id!==r.cur||q.mode!=='buzzer'||!q.accepting||q.closed||r.state.bz.phase!=='open'||l.st!=='open'||(l.out||[]).includes(m.id))throw fail('Buzzer is not open for this player');
        b={q:q.id,m:m.id,at:new Date().toISOString()};db.buzzes.push(b);save(db);}
      return {player_id:m.id,name:m.name,tag:m.tag,created_at:b.at,q_id:q.key};}
  };
  function message(error){
    if(error&&error.code==='PT409')return 'Another host window changed this room. Close the extra host windows and reload this one.';
    if(error&&(/closed|not accepting|question.*active|question.*current|question unavailable/i.test(error.message)))return 'This question has closed. Watch for the next question.';
    if(error&&(/selected buzzer player|buzzer is not open/i.test(error.message)))return 'It is not your turn to answer. Watch the big screen.';
    if(error&&(error.code==='42501'||error.status===403))return 'This browser cannot access that room. Check the room code or ask the host for a new one.';
    return 'Could not reach the game. Check your connection and try again.';
  }
  function create(){
    let hostRoom=null,busyCount=0,tail=Promise.resolve();
    async function rpc(name,args){await wait();const f=API[name.replace(/^(bigquiz|show)_/,'')];if(global.__fakeCalls)global.__fakeCalls.push(name);return f(copy(args||{}));}
    function adopt(n){if(n&&n.code&&(!hostRoom||hostRoom.id!==n.id||n.version>=hostRoom.version))hostRoom=n;}
    function host(name,base,versioned,pick){busyCount++;const task=tail.then(async()=>{const req=copy(base||{});if(versioned)req.p_expected_version=hostRoom.version;req.p_request_id=uuid();
      const res=await rpc(name,req);if(pick)adopt(pick(res));return res;});tail=task.catch(()=>{});return task.finally(()=>{busyCount--;});}
    return {
      ready:async()=>({id:uid()}),uuid,message,onIssue(){},currentRoom(){return hostRoom;},busy(){return busyCount>0;},retry(){},
      savedHostCode(){return read(HOST_KEY);},savedPlayerCode(){return read(PLAYER_KEY);},rememberPlayer(c){write(PLAYER_KEY,c);},
      forgetHost(){write(HOST_KEY,'');hostRoom=null;},
      async createRoom(){const n=await host('bigquiz_create_room',{},false,x=>x);write(HOST_KEY,n.code);return n;},
      async resumeHost(code){const n=await rpc('bigquiz_host_resume',{p_code:code});adopt(n);return n;},
      beginRun(){return host('bigquiz_begin_run',{p_code:hostRoom.code},true,x=>x);},
      questionKey(local){return hostRoom.run_id+':'+local;},
      publish(patch){return host('bigquiz_host_publish',{p_code:hostRoom.code,p_run_id:hostRoom.run_id,p_patch:copy(patch)},true,x=>x);},
      close(q){return host('bigquiz_close_submissions',{p_code:hostRoom.code,p_run_id:hostRoom.run_id,p_question_key:q},true,x=>x.room);},
      award(q,m,p){return host('bigquiz_award',{p_code:hostRoom.code,p_run_id:hostRoom.run_id,p_question_key:q,p_member_id:m,p_points:p},false,null);},
      gradingMembers(code){return host('bigquiz_host_members',{p_code:code},false,null);},
      members(code){return rpc('bigquiz_host_members',{p_code:code});},
      answers(code,run,q){return rpc('bigquiz_host_answers',{p_code:code,p_run_id:run,p_question_key:q});},
      buzzes(code,run,q){return rpc('bigquiz_host_buzzes',{p_code:code,p_run_id:run,p_question_key:q});},
      preview(code){return rpc('bigquiz_preview',{p_code:code});},
      join(code,name,tag){return rpc('bigquiz_join',{p_code:code,p_name:name,p_tag:tag});},
      membership(code){return rpc('bigquiz_my_membership',{p_code:code});},
      heartbeat(code){return rpc('bigquiz_heartbeat',{p_code:code});},
      leave(code){return rpc('bigquiz_leave',{p_code:code});},
      playerState(code){return rpc('bigquiz_player_state',{p_code:code});},
      answer(code,q,c){return rpc('bigquiz_answer',{p_code:code,p_question_key:q,p_choice:c});},
      buzz(code,q){return rpc('bigquiz_buzz',{p_code:code,p_question_key:q});}
    };
  }
  global[SHOW?'ShowAccess':'BigQuizAccess']=Object.freeze({create});
})(window);
