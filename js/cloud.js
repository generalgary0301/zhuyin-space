/* 律恩的太空學習基地 — ☁️ 律恩帳號同步
 * 未登入：完全不連雲端、不改原站行為。
 * 已登入：上傳練習紀錄、套用爸爸遠端設定。爸爸測試模式永不上傳。
 * 第一次登入：本機有進度且雲端為空 → 一次匯入；兩邊都有且不同 → 請爸爸選擇，不默默覆蓋。
 */
(function(){
'use strict';
var CKEY='zhuyinSpace.cloud';
var QKEY='zhuyinSpace.cloudQueue';
var FAMILY='main';
var KID_EMAIL=(window.ZY_FIREBASE_META&&window.ZY_FIREBASE_META.kidEmail)||'lvn@david-s-school-education.firebaseapp.com';
var CHILD=(window.ZY_FIREBASE_META&&window.ZY_FIREBASE_META.childName)||'律恩';
var app=null, auth=null, db=null, unsub=[], ready=false, applying=false, importReady=false, conflictPending=false, willReload=false;
var sess={t0:0, title:'', area:'', key:'', qs:[], flushed:false};
var appliedStars={};

function dadOn(){return !!(window.ZYDad&&window.ZYDad.on());}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function now(){return new Date().toISOString();}
function log(){/* keep quiet in production */}

function cloudState(){try{return JSON.parse(localStorage.getItem(CKEY)||'null')||{};}catch(e){return {};}}
function setCloudState(o){try{localStorage.setItem(CKEY,JSON.stringify(o));}catch(e){}}

function queue(){try{return JSON.parse(localStorage.getItem(QKEY)||'[]');}catch(e){return [];}}
function setQueue(a){try{localStorage.setItem(QKEY,JSON.stringify(a.slice(-40)));}catch(e){}}

function S(){
  try{
    if(window.ZYAPI&&window.ZYAPI.S)return window.ZYAPI.S();
  }catch(e){}
  try{return JSON.parse(localStorage.getItem('zhuyinSpace.v1')||'{}')||{};}catch(e2){return {};}
}
function persistLocal(data){
  if(dadOn())return;
  try{localStorage.setItem('zhuyinSpace.v1',JSON.stringify(data));}catch(e){}
}

function hasFirebase(){return !!(window.firebase&&window.ZY_FIREBASE_CONFIG);}
function user(){return auth&&auth.currentUser;}
function loggedIn(){return !!(user());}

function col(){return db.collection('families').doc(FAMILY);}
function docRef(path){var r=col(); path.split('/').forEach(function(p,i,a){r=(i%2===0)?r.collection(p):r.doc(p);});return r;}
/* paths like meta/settings */
function mref(name){return col().collection('meta').doc(name);}
function pref(){return col().collection('progress').doc('current');}

function init(){
  if(ready)return ready;
  if(!hasFirebase()){ready=false;return false;}
  try{
    try{app=firebase.app('zhuyin-space');}catch(e0){app=firebase.initializeApp(window.ZY_FIREBASE_CONFIG,'zhuyin-space');}
    auth=firebase.auth(app);
    db=firebase.firestore(app);
    try{db.enablePersistence({synchronizeTabs:true}).catch(function(){});}catch(e){}
    ready=true;
    auth.onAuthStateChanged(onAuth);
  }catch(e){ready=false;}
  return ready;
}

function onAuth(u){
  unsub.forEach(function(fn){try{fn();}catch(e){}});unsub=[];
  paintChip();
  if(!u){importReady=false;conflictPending=false;return;}
  if(dadOn())return;
  afterLogin(u);
}

function afterLogin(u){
  importReady=false;conflictPending=false;willReload=false;
  var st=cloudState();
  st.uid=u.uid;st.email=u.email||KID_EMAIL;st.loggedInAt=now();
  setCloudState(st);
  col().get().then(function(snap){
    if(!snap.exists){toast('請爸爸先到管理網站用 Google 登入，完成家庭綁定');return;}
    var fam=snap.data()||{};
    if(fam.kidUid&&fam.kidUid!==u.uid){toast('這個登入不是律恩的帳號');auth.signOut();return;}
    return decideImport().then(function(){
      if(willReload)return;
      importReady=true;
      listen();
      flushQueue();
      paintChip();
    });
  }).catch(function(e){
    toast('暫時連不上雲端（可能規則還沒設定）。離線仍可練習。');
  });
}

function progressEmpty(p){
  if(!p)return true;
  var s=p.data||p;
  if(!s||typeof s!=='object')return true;
  var r=s.reward||{};
  if((+r.earned||0)>0||(+r.bal||0)>0)return false;
  if(r.hist&&r.hist.length)return false;
  if(r.log&&r.log.length)return false;
  var lvp=s.lvp||{};
  for(var k in lvp){var v=lvp[k];if(v&&((v.stars||0)>0||(v.runs||0)>0||(v.tries||0)>0||v.done))return false;}
  var stroke=s.stroke||{};
  for(var c in stroke){
    var st=stroke[c]&&stroke[c].st;
    if(Array.isArray(st)&&st.some(function(n){return n>0;}))return false;
    if(stroke[c]&&(stroke[c].done||stroke[c].stars))return false;
  }
  var missions=s.missions||{};
  for(var m in missions){if((missions[m]||0)>0)return false;}
  var mix=s.mix||{};
  for(var x in mix){if(mix[x]&&((mix[x].stars||0)>0||mix[x].done))return false;}
  var stats=s.stats||{};
  for(var y in stats){if(stats[y]&&((stats[y].ok||0)>0||(stats[y].n||0)>0))return false;}
  if((s.fuel||0)>0)return false;
  if(s.tests&&s.tests.length)return false;
  return true;
}
function localIsPoorer(loc,cloud){
  var a=previewOf(loc),b=previewOf(cloud);
  return (a.earned||0)<(b.earned||0);
}
function adoptState(data){
  if(!data||typeof data!=='object')return;
  if(data.reward&&((+data.reward.bal||0)>0||(+data.reward.earned||0)>0||(data.reward.log&&data.reward.log.length)||(data.reward.hist&&data.reward.hist.length))&&!data.reward.reset9){
    data.reward.reset9='cloud-import';
  }
  var cur=null;
  try{if(window.ZYAPI&&window.ZYAPI.S)cur=window.ZYAPI.S();}catch(e){}
  persistLocal(data);
  if(cur){
    Object.keys(cur).forEach(function(k){delete cur[k];});
    Object.keys(data).forEach(function(k){cur[k]=data[k];});
  }
  try{if(window.ZYReward&&window.ZYReward.hudBank)window.ZYReward.hudBank();}catch(e){}
  try{if(window.ZYAPI&&window.ZYAPI.hud)window.ZYAPI.hud();}catch(e){}
}

function localSnapshot(){
  var s=JSON.parse(JSON.stringify(S()||{}));
  if(s.reward){delete s.reward.pin;delete s.reward.dadPin;}
  return {app:'律恩的太空學習基地',fmt:1,exported:now(),data:s,
    preview:{bal:(s.reward&&s.reward.bal)||0,earned:(s.reward&&s.reward.earned)||0,device:(s.device&&s.device.name)||''}};
}

function previewOf(p){
  var d=(p&&(p.data||p))||{};
  var r=d.reward||{};
  return {bal:r.bal||0,earned:r.earned||0};
}

function decideImport(){
  return pref().get().then(function(snap){
    var cloud=snap.exists?snap.data():null;
    var loc=localSnapshot();
    var localEmpty=progressEmpty(loc);
    var cloudEmpty=progressEmpty(cloud);
    if(localEmpty&&cloudEmpty)return Promise.resolve();
    if(localEmpty&&!cloudEmpty)return applyCloud(cloud,true);
    if(!localEmpty&&cloudEmpty)return importLocal(loc,'第一次登入：已把這台的進度匯入律恩的帳號');
    if(sameProgress(loc,cloud))return Promise.resolve();
    return openConflict(loc,cloud);
  });
}

function sameProgress(a,b){
  var pa=previewOf(a),pb=previewOf(b);
  return pa.bal===pb.bal&&pa.earned===pb.earned;
}

function importLocal(loc,msg){
  if(dadOn())return Promise.resolve();
  if(progressEmpty(loc)){
    return pref().get().then(function(snap){
      if(snap.exists&&!progressEmpty(snap.data()))return applyCloud(snap.data(),true);
      return Promise.resolve();
    });
  }
  loc.importedAt=now();
  loc.importedFrom='device';
  loc.updatedAt=now();
  return pref().set(loc).then(function(){
    return col().collection('audit').add({t:now(),by:'律恩',text:msg||'從本機匯入既有進度'});
  }).then(function(){
    var st=cloudState();st.importedAt=now();setCloudState(st);
    toast('✅ 這台原本的星星和闖關紀錄，已存進律恩的帳號');
  }).catch(function(){enqueue('progress',loc);});
}

function applyCloud(cloud,reload){
  if(!cloud||!cloud.data)return Promise.resolve();
  var cur=S();
  var data=JSON.parse(JSON.stringify(cloud.data));
  if(cur&&cur.reward){
    data.reward=data.reward||{};
    if(cur.reward.pin)data.reward.pin=cur.reward.pin;
    if(cur.reward.dadPin)data.reward.dadPin=cur.reward.dadPin;
  }
  if(cur&&cur.device)data.device=cur.device;
  applying=true;
  adoptState(data);
  applying=false;
  toast('已改用帳號裡的進度');
  if(reload!==false){
    willReload=true;
    setTimeout(function(){location.reload();},200);
  }
  return Promise.resolve();
}

function openConflict(loc,cloud){
  conflictPending=true;
  return col().collection('conflict').doc('pending').set({
    t:now(), resolved:false,
    local:loc.preview, cloud:previewOf(cloud),
    device:(S().device&&S().device.name)||''
  },{merge:true}).then(function(){
    showConflict(loc,cloud);
  }).catch(function(){showConflict(loc,cloud);});
}

function showConflict(loc,cloud){
  closePop();
  var lp=previewOf(loc),cp=previewOf(cloud);
  var d=document.createElement('div');d.className='zy-c-pop';d.id='zy-conflict';
  d.innerHTML='<div class="zy-c-box" style="text-align:left"><h2>請爸爸選擇要用哪一份進度</h2>'+
    '<p>這台裝置和律恩帳號裡的進度不一樣。為了不把紀錄清掉，要由爸爸決定（不會自動覆蓋）。</p>'+
    '<div class="card" style="background:#1f2448;border-radius:14px;padding:10px;margin:8px 0"><b>這台裝置</b><div>⭐ 存摺 '+lp.bal+'（累計 '+lp.earned+'）'+(loc.preview&&loc.preview.device?'・'+esc(loc.preview.device):'')+'</div></div>'+
    '<div class="card" style="background:#1f2448;border-radius:14px;padding:10px;margin:8px 0"><b>律恩的帳號（雲端）</b><div>⭐ 存摺 '+cp.bal+'（累計 '+cp.earned+'）</div></div>'+
    '<button class="btn" id="zy-use-local" style="width:100%;margin:6px 0;padding:12px;border-radius:14px;border:0;background:#5b8def;color:#fff;font-weight:800">用這台的進度，寫進帳號</button>'+
    '<button class="btn" id="zy-use-cloud" style="width:100%;margin:6px 0;padding:12px;border-radius:14px;border:0;background:#2ec4b6;color:#062824;font-weight:800">用帳號的進度（這台改跟帳號走）</button>'+
    '<button class="zy-c-ghost" id="zy-c-later">先練習，稍後再選（請爸爸在管理網站也可以選）</button></div>';
  document.body.appendChild(d);
  function needDad(fn){
    if(window.ZYReward&&window.ZYReward._pin)window.ZYReward._pin('確認進度要怎麼合併',fn,null,{sub:'請爸爸輸入家長密碼',force:true});
    else fn();
  }
  document.getElementById('zy-use-local').onclick=function(){needDad(function(){conflictPending=false;importLocal(loc,'爸爸決定：用這台裝置的進度覆寫雲端').then(function(){resolveConflict();d.remove();});});};
  document.getElementById('zy-use-cloud').onclick=function(){needDad(function(){conflictPending=false;applyCloud(cloud,true);resolveConflict();d.remove();});};
  document.getElementById('zy-c-later').onclick=function(){d.remove();};
}

function resolveConflict(){
  col().collection('conflict').doc('pending').set({resolved:true,resolvedAt:now()},{merge:true}).catch(function(){});
}

function snapshotForUpload(){
  var loc=localSnapshot();
  loc.updatedAt=now();
  loc.device=S().device||null;
  return loc;
}

var saveTimer=null;
function onSave(/*S*/){
  if(applying||dadOn()||!loggedIn())return;
  clearTimeout(saveTimer);
  saveTimer=setTimeout(pushProgress,2500);
}

function pushProgress(){
  if(applying||dadOn()||!loggedIn()||!importReady||conflictPending||willReload)return;
  var loc=snapshotForUpload();
  pref().get().then(function(snap){
    var cloud=snap.exists?snap.data():null;
    if(!progressEmpty(cloud)&&progressEmpty(loc))return;
    if(!progressEmpty(cloud)&&localIsPoorer(loc,cloud))return;
    if(cloud&&cloud.importedAt)loc.importedAt=cloud.importedAt;
    loc.updatedAt=now();
    return pref().set(loc);
  }).catch(function(){enqueue('progress',loc);});
}

function enqueue(kind,payload){
  var q=queue();q.push({kind:kind,payload:payload,t:now()});setQueue(q);
}
function flushQueue(){
  if(!loggedIn()||dadOn())return;
  var q=queue();if(!q.length)return;
  var left=[];
  var jobs=q.map(function(item){
    if(item.kind==='progress'){
      return pref().get().then(function(snap){
        var cloud=snap.exists?snap.data():null;
        if(!progressEmpty(cloud)&&(progressEmpty(item.payload)||localIsPoorer(item.payload,cloud)))return;
        return pref().set(item.payload);
      });
    }
    if(item.kind==='session')return col().collection('sessions').add(item.payload);
    if(item.kind==='audit')return col().collection('audit').add(item.payload);
    return Promise.resolve();
  });
  Promise.all(jobs.map(function(p){return p.catch(function(e){return e;});})).then(function(rs){
    rs.forEach(function(r,i){if(r&&r.message)left.push(q[i]);});
    setQueue(left);
  });
}

function listen(){
  if(!loggedIn())return;
  unsub.push(mref('settings').onSnapshot(function(s){if(s.exists)applySettings(s.data()||{});},function(){}));
  unsub.push(mref('commands').onSnapshot(function(s){if(s.exists)applyCommands(s.data()||{});},function(){}));
}

function applySettings(st){
  if(dadOn())return;
  var s=S();if(!s.settings)s.settings={};if(!s.unlock)s.unlock={};
  var ch=false;
  if(st.qsec!==undefined&&s.settings.qsec!==st.qsec){s.settings.qsec=st.qsec;ch=true;}
  if(st.isec!==undefined&&s.settings.isec!==st.isec){s.settings.isec=st.isec;ch=true;}
  if(st.unlockAll!==undefined){s.unlock.all=!!st.unlockAll;ch=true;}
  if(st.forceOpen&&typeof st.forceOpen==='object'){s.unlock.force=st.forceOpen;ch=true;}
  if(st.cap!==undefined&&s.reward){s.reward.cap=st.cap;ch=true;}
  if(st.pause){s.remotePause=st.pause;ch=true;}
  if(ch){applying=true;persistLocal(s);applying=false;}
  renderPause(st.pause||s.remotePause||{});
}

function inSchedule(sch){
  if(!sch||!sch.start||!sch.end)return false;
  function hm(s){var p=String(s).split(':');return (+p[0])*60+(+p[1]||0);}
  var fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Taipei',hour:'2-digit',minute:'2-digit',hour12:false});
  var parts=fmt.formatToParts(new Date());var map={};parts.forEach(function(x){map[x.type]=x.value;});
  var nowm=hm((map.hour||'0')+':'+(map.minute||'0'));
  var a=hm(sch.start),b=hm(sch.end);
  if(a===b)return false;
  if(a<b)return nowm>=a&&nowm<b;
  return nowm>=a||nowm<b;
}

function renderPause(p){
  p=p||{};
  var on=!!p.on||inSchedule(p.schedule);
  var el=document.getElementById('zy-pause');
  if(!on){if(el)el.remove();return;}
  if(el)return;
  el=document.createElement('div');el.id='zy-pause';el.className='zy-pause';
  el.innerHTML='<div class="zy-c-box"><p class="big">🌙</p><h2>現在是休息時間</h2><p>爸爸已暫停學習網站，稍後再來練習吧！</p>'+
    '<p style="color:#9aa3c7;font-size:14px">這段時間不能練習，也不能打開放映室或互動區。<br>若要提早恢復，請爸爸在「爸爸遠端管理」解除暫停，或在下面輸入家長密碼暫時解除。</p>'+
    '<button class="btn" id="zy-pause-pin" style="width:100%;margin-top:10px;padding:12px;border-radius:14px;border:0;background:#5b8def;color:#fff;font-weight:800">家長暫時解除</button></div>';
  document.body.appendChild(el);
  document.getElementById('zy-pause-pin').onclick=function(){
    if(window.ZYReward&&window.ZYReward._pin)window.ZYReward._pin('暫時解除休息時間',function(){
      el.remove();
      col().collection('audit').add({t:now(),by:'爸爸',text:'在學習網站以家長密碼暫時解除暫停'}).catch(function(){});
      toast('已暫時解除。爸爸在管理網站仍可再次暫停。');
    },null,{force:true});
  };
}

function applyCommands(cmd){
  if(dadOn())return;
  cmd=cmd||{};
  var st=cloudState();
  st.applied=st.applied||{};
  // theater
  if(cmd.theater&&cmd.theater.action==='open'&&cmd.theater.issuedAt&&st.applied['th:'+cmd.theater.issuedAt]!=='ok'){
    if(!(S().remotePause&&S().remotePause.on)&&!inSchedule((S().remotePause||{}).schedule)){
      remoteOpenTheater(cmd.theater.minutes||15);
    }
    st.applied['th:'+cmd.theater.issuedAt]='ok';
    ackCommands({theaterConsumedAt:cmd.theater.issuedAt});
  }
  if(cmd.theater&&cmd.theater.action==='end'&&cmd.theater.issuedAt&&st.applied['thend:'+cmd.theater.issuedAt]!=='ok'){
    remoteEndTheater();
    st.applied['thend:'+cmd.theater.issuedAt]='ok';
    ackCommands({theaterConsumedAt:cmd.theater.issuedAt});
  }
  // star adjustments
  var q=cmd.starAdjustQueue||[];
  var starChanged=false;
  q.forEach(function(item){
    if(!item||!item.id||st.applied['st:'+item.id])return;
    applyStar(item);
    st.applied['st:'+item.id]=1;
    starChanged=true;
  });
  setCloudState(st);
  if(starChanged){ackCommands({starApplied:now()});pushProgress();}
}

function ackCommands(fields){
  fields=fields||{};
  fields.applied=cloudState().applied||{};
  mref('commands').set(fields,{merge:true}).catch(function(){});
}

function applyStar(item){
  var s=S();if(!s.reward)s.reward={bal:0,earned:0,log:[]};
  var n=+item.n||0;
  s.reward.bal=Math.max(0,(s.reward.bal||0)+n);
  if(n>0)s.reward.earned=(s.reward.earned||0)+n;
  s.reward.log=s.reward.log||[];
  s.reward.log.push({t:now(),src:'爸爸',title:item.reason||'爸爸調整星星',n:n});
  applying=true;persistLocal(s);applying=false;
  if(window.ZYReward&&window.ZYReward.hudBank)window.ZYReward.hudBank();
  toast((n>=0?'爸爸加了 ':'爸爸扣了 ')+Math.abs(n)+' 顆星星');
}

function remoteOpenTheater(min){
  if(!window.ZYReward)return;
  try{
    var r=window.ZYReward.R();
    var no=(r.seq=(r.seq||0)+1);
    r.hist=r.hist||[];
    r.hist.push({no:no,t:now(),id:'dad-open',emoji:'📺',name:'爸爸遠端開放 '+min+' 分鐘',cost:0,min:min,yt:true,done:false,remote:true});
    r.timer={hid:no,total:min*60000,remain:min*60000,endAt:null,warned:false};
    applying=true;persistLocal(S());applying=false;
    if(window.ZYReward.ticket)window.ZYReward.ticket(no);
    toast('爸爸開放了 '+min+' 分鐘放映室');
  }catch(e){}
}
function remoteEndTheater(){
  try{if(window.ZYReward&&window.ZYReward._finish)window.ZYReward._finish();}catch(e){}
  toast('爸爸已結束放映室');
}

/* ---------- 題目紀錄 ---------- */
function noteAnswer(o){
  if(dadOn()||!o)return;
  if(!sess.t0){sess={t0:Date.now(),title:o.title||'',area:o.area||'',key:o.key||'',qs:[],flushed:false};}
  if(o.title)sess.title=o.title;
  if(o.area)sess.area=o.area;
  if(o.key)sess.key=o.key;
  sess.qs.push({
    prompt:String(o.prompt||'').slice(0,120),
    expected:String(o.expected==null?'':o.expected).slice(0,80),
    answer:String(o.answer==null?'':o.answer).slice(0,80),
    ok:!!o.ok,
    timeout:!!o.timeout,
    ms:Math.max(0,+o.ms||0),
    retried:!!o.retried,
    t:now()
  });
  if(sess.qs.length>=30)flushSession(false);
}
function endSession(key,o,res){
  if(dadOn())return;
  sess.key=sess.key||key||'';
  if(o&&o.title)sess.title=o.title;
  if(o&&o.src)sess.area=sess.area||o.src;
  sess.result={ok:!!(res&&res.ok),runs:res&&res.runs,stars:res&&res.stars,got:!!(res&&res.got)};
  flushSession(true);
}
function flushSession(reset){
  if(dadOn()||!sess.qs.length){if(reset)resetSess();return;}
  var payload={
    t:now(),
    by:'律恩',
    area:sess.area||'',
    title:sess.title||sess.key||'練習',
    key:sess.key||'',
    durationMs:Math.max(0,Date.now()-sess.t0),
    questions:sess.qs.slice(),
    result:sess.result||null
  };
  if(loggedIn()){
    col().collection('sessions').add(payload).catch(function(){enqueue('session',payload);});
  }else{
    /* 未登入不上傳；也不暫存到帳號，以免之後誤綁到別人 */
  }
  if(reset)resetSess();else{sess.qs=[];sess.t0=Date.now();}
}
function resetSess(){sess={t0:0,title:'',area:'',key:'',qs:[],flushed:false,result:null};}

function wrapAPI(){
  if(window.ZYP&&!window.ZYP._cloudWrapped){
    window.ZYP._cloudWrapped=true;
    var _clear=window.ZYP.clear;
    window.ZYP.clear=function(key,o){var res=_clear.apply(this,arguments);try{endSession(key,o,res);}catch(e){}return res;};
    var _award=window.ZYP.award;
    if(_award)window.ZYP.award=function(key,o){var res=_award.apply(this,arguments);try{endSession(key,o,{ok:true,got:true});}catch(e){}return res;};
  }
  if(window.ZYReward&&!window.ZYReward._cloudWrapped){
    window.ZYReward._cloudWrapped=true;
    var _earn=window.ZYReward.earn;
    if(_earn)window.ZYReward.earn=function(o){var n=_earn.apply(this,arguments);return n;};
  }
}

/* ---------- UI ---------- */
function toast(msg){
  if(window.ZYAPI&&window.ZYAPI.toast){window.ZYAPI.toast(msg);return;}
  var t=document.getElementById('toast');
  if(!t){t=document.createElement('div');t.id='toast';document.body.appendChild(t);}
  t.textContent=msg;t.classList.add('toast-show');
  clearTimeout(toast._t);toast._t=setTimeout(function(){t.classList.remove('toast-show');},2200);
}

function paintChip(){
  var bar=document.querySelector('#topbar .tb-right')||document.getElementById('topbar');
  if(!bar)return;
  var b=document.getElementById('zy-cloud-chip');
  if(!b){b=document.createElement('button');b.id='zy-cloud-chip';b.type='button';
    if(bar.firstChild)bar.insertBefore(b,bar.firstChild);else bar.appendChild(b);
    b.onclick=function(){if(loggedIn())openAccount();else openLogin();};
  }
  if(loggedIn()){b.className='on';b.setAttribute('aria-label','律恩已登入');b.innerHTML='<span class="dot"></span>👦 '+esc(CHILD);}
  else{b.className='';b.setAttribute('aria-label','律恩登入');b.innerHTML='<span class="dot"></span>👦 登入';}
}

function closePop(){var x=document.getElementById('zy-login');if(x)x.remove();}

function openLogin(){
  closePop();
  var pin='';
  var d=document.createElement('div');d.className='zy-c-pop';d.id='zy-login';
  d.innerHTML='<div class="zy-c-box"><div class="zy-c-ava">👦</div><h2>我是'+esc(CHILD)+'</h2>'+
    '<p>點頭像後，輸入爸爸給你的 6 位數字密碼就可以登入。<br>任何一台裝置都能用這個帳號。</p>'+
    '<div class="zy-c-dots" id="zy-dots"></div><div class="zy-c-fb" id="zy-fb"></div>'+
    '<div class="zy-c-keys">'+['1','2','3','4','5','6','7','8','9','清除','0','⌫'].map(function(k){
      return '<button class="'+(k==='清除'||k==='⌫'?'fn':'')+'" data-k="'+k+'">'+k+'</button>';
    }).join('')+'</div>'+
    '<button class="zy-c-ghost" id="zy-login-x">先不登入，繼續在這台練習</button></div>';
  document.body.appendChild(d);
  function draw(){document.getElementById('zy-dots').innerHTML=[0,1,2,3,4,5].map(function(i){return '<i class="'+(i<pin.length?'on':'')+'"></i>';}).join('');}
  draw();
  d.querySelectorAll('[data-k]').forEach(function(b){b.onclick=function(){
    var k=b.getAttribute('data-k');var fb=document.getElementById('zy-fb');fb.textContent='';
    if(k==='清除'){pin='';draw();return;}
    if(k==='⌫'){pin=pin.slice(0,-1);draw();return;}
    if(pin.length>=6)return;pin+=k;draw();
    if(pin.length===6)doLogin(pin,fb,d);
  };});
  document.getElementById('zy-login-x').onclick=function(){d.remove();};
  d.addEventListener('click',function(e){if(e.target===d)d.remove();});
}

function doLogin(pin,fb,box){
  if(!init()){fb.textContent='這個瀏覽器暫時沒有雲端功能，仍可在這台練習。';return;}
  fb.textContent='正在登入…';
  auth.signInWithEmailAndPassword(KID_EMAIL,pin).then(function(){
    if(box)box.remove();
    toast('歡迎回來，'+CHILD+'！');
  }).catch(function(err){
    var code=err&&err.code||'';
    if(code==='auth/user-not-found'||code==='auth/invalid-login-credentials'||code==='auth/wrong-password'||code==='auth/invalid-credential'){
      fb.textContent='密碼不對，或爸爸還沒設定律恩的登入密碼。';
    }else if(code==='auth/operation-not-allowed'){
      fb.textContent='請爸爸先在 Firebase 開啟「電子郵件／密碼」登入。';
    }else if(code==='auth/network-request-failed'){
      fb.textContent='目前沒有網路，先在這台練習，有網路再登入。';
    }else fb.textContent='登入沒有成功，請稍後再試。';
    var dots=document.getElementById('zy-dots');if(dots){dots.classList.add('shake');setTimeout(function(){dots.classList.remove('shake');},400);}
  });
}

function openAccount(){
  closePop();
  var d=document.createElement('div');d.className='zy-c-pop';d.id='zy-login';
  var st=cloudState();
  d.innerHTML='<div class="zy-c-box"><div class="zy-c-ava">👦</div><h2>'+esc(CHILD)+'已登入</h2>'+
    '<p>練習紀錄會傳到爸爸的管理網站。<br>沒有網路時照常練習，連上再同步。</p>'+
    (st.importedAt?'<p style="color:#9aa3c7;font-size:13px">這台曾把原本的進度匯入帳號</p>':'')+
    '<button class="btn" id="zy-sync" style="width:100%;margin:6px 0;padding:12px;border-radius:14px;border:0;background:#2ec4b6;color:#062824;font-weight:800">現在同步一次</button>'+
    '<button class="zy-c-ghost" id="zy-logout">登出（這台改回只存在本機）</button>'+
    '<button class="zy-c-ghost" id="zy-acc-x">關閉</button></div>';
  document.body.appendChild(d);
  document.getElementById('zy-sync').onclick=function(){pushProgress();flushQueue();flushSession(false);toast('已同步');d.remove();};
  document.getElementById('zy-logout').onclick=function(){
    if(window.ZYReward&&window.ZYReward._pin){
      window.ZYReward._pin('登出律恩的帳號',function(){auth.signOut().then(function(){setCloudState({});toast('已登出，這台的練習仍留在本機');d.remove();paintChip();});},null,{force:true});
    }else auth.signOut().then(function(){setCloudState({});d.remove();paintChip();});
  };
  document.getElementById('zy-acc-x').onclick=function(){d.remove();};
}

function boot(){
  init();
  paintChip();
  wrapAPI();
  setInterval(wrapAPI,1000);
  document.addEventListener('visibilitychange',function(){
    if(document.hidden){flushSession(false);pushProgress();}
    else{flushQueue();pushProgress();paintChip();if(S().remotePause)renderPause(S().remotePause);}
  });
  window.addEventListener('pagehide',function(){flushSession(false);pushProgress();});
  window.addEventListener('online',function(){flushQueue();flushSession(false);pushProgress();});
  if(S().remotePause)renderPause(S().remotePause);
  if(/[?&]kidlogin=1/.test(location.search))setTimeout(openLogin,300);
}

window.ZYCloud={
  enabled:true,
  KEY:CKEY,
  onSave:onSave,
  noteAnswer:noteAnswer,
  endSession:endSession,
  loggedIn:loggedIn,
  init:init,
  status:function(){return loggedIn()?'律恩已登入':'未登入（只存在這台裝置）';},
  _test:{progressEmpty:progressEmpty,previewOf:previewOf,sameProgress:sameProgress,localIsPoorer:localIsPoorer,decideImport:decideImport,applyCloud:applyCloud,importLocal:importLocal,pushProgress:pushProgress,adoptState:adoptState,localSnapshot:localSnapshot,setImportReady:function(v){importReady=!!v;},setConflictPending:function(v){conflictPending=!!v;},isImportReady:function(){return importReady;}}
};

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(boot,0);});
else setTimeout(boot,0);
})();
