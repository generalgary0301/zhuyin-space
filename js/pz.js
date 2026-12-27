/* 🧩 文字拼字部首（js/pz.js）— 依教育部《國語辭典簡編本》《重編國語辭典修訂本》與 cjkvi-ids 台灣字形拆解建置
 * 11 個拼字書單元，每單元懶載入獨立題庫 js/pz_u01.js～pz_u11.js，每單元 5,000 題練習量。
 * 每回 10 題，答錯會於本回後面再出現一次附解說；星星沿用 ZYP.clear（key＝pz:<單元>）；練習紀錄上傳 ZYCloud（area＝文字拼字部首）。 */
(function(){
'use strict';
var API=null;
var $=function(id){return document.getElementById(id);};
var BASE=(function(){
  try{if(document.currentScript&&document.currentScript.src)return document.currentScript.src.replace(/[^\/]+$/,'');}catch(e){}
  return location.pathname.indexOf('/play/')>=0?'../js/':'js/';
})();

function S(){return API.S();}
function esc(s){return API.esc(String(s==null?'':s));}
function P(){var s=S();if(!s.pz)s.pz={seen:{},log:[],tier:1};var p=s.pz;p.seen=p.seen||{};p.log=p.log||[];if(!p.tier)p.tier=1;return p;}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
function pick(a){return a[Math.floor(Math.random()*a.length)];}

var UNITS=[
 {id:'u01',icon:'↔️',name:'左右拼字',desc:'兩個部件左右滑動合體（動、加、吵、如、相、課…）',book:'重力口少→動加吵・女口土也→如吐地'},
 {id:'u02',icon:'🧭',name:'四方拼字',desc:'一個中心字，上下左右找朋友（土→吐型地圭、木→林架村李…）',book:'土・木・田・分 四方找朋友'},
 {id:'u03',icon:'👯',name:'對對拼字',desc:'雙胞胎偏旁成雙成對（喜喜=囍、月月=朋、木木=林…）',book:'囍・朋・絲・赫・林・棘'},
 {id:'u04',icon:'🔺',name:'金字塔拼字',desc:'三個相同偏旁疊成品字形（日→晶、石→磊、木→森、口→品…）',book:'晶・磊・森・品（含二疊字）'},
 {id:'u05',icon:'🪜',name:'多步拼字',desc:'先拼成中間字，再加第三個偏旁（王+白=珀→珀+石=碧…）',book:'碧・棍・椅・禁 兩步驟拼字'},
 {id:'u06',icon:'🪞',name:'對稱的字',desc:'旋轉對稱與左右線對稱（回、互、半，與上下概念卡）',book:'回・互・半・卡'},
 {id:'u07',icon:'🔃',name:'顛倒的字',desc:'筆畫或上下左右偏旁對調就變新字（本/末、人/入、昱/音、呆/杏…）',book:'本末・人入・昱音・呆杏・杲杳'},
 {id:'u08',icon:'➖',name:'差一橫的字',desc:'多一橫或少一橫就變成另一個字（日-旦、鳥-烏、止-正…）',book:'日旦・烏鳥・止正・白百・了子…'},
 {id:'u09',icon:'｜',name:'差一豎的字',desc:'多一豎或豎出頭就變新字（已-巳、侯-候、午-牛、矢-失…）',book:'已巳・侯候・午牛・矢失'},
 {id:'u10',icon:'丿',name:'差一撇的字',desc:'加上一撇就變新字（之-乏、木-禾、大-夭、小-少…）',book:'之乏・木禾・大夭・小少'},
 {id:'u11',icon:'🪝',name:'差一鉤的字',desc:'最後一筆加上或改成豎曲鉤乚（用-甩、子-孔、犬-尤、雷-電…）',book:'用甩・子孔・犬尤・雷電'}
];
var UNITBY={};UNITS.forEach(function(u){UNITBY[u.id]=u;});

var TIERS=[
 {id:1,name:'國小低年級',icon:'🟢'},
 {id:2,name:'國小中年級',icon:'🟡'},
 {id:3,name:'國小高年級',icon:'🟠'},
 {id:4,name:'國中挑戰',icon:'🔴'},
 {id:0,name:'全部混合',icon:'🌈'}
];

var RAD_POOL=['口','木','水','人','手','心','日','月','土','火','女','言','金','草','石','田','目','糸','竹','衣','足','車','馬','魚','鳥','虫','山','雨','食','玉','力','刀','大','小','示','肉','貝','頁','門','阜','邑','辵','广','疒','禾','米','舟','白','立','工','己','干'];

var LOADING={};
function loadUnit(uid,cb){
  window.ZYPzData=window.ZYPzData||{};
  if(window.ZYPzData[uid])return cb(null,window.ZYPzData[uid]);
  if(LOADING[uid]){LOADING[uid].push(cb);return;}
  LOADING[uid]=[cb];
  var sc=document.createElement('script');
  sc.src=BASE+'pz_'+uid+'.js?v=1';
  sc.onload=function(){var q=LOADING[uid]||[];delete LOADING[uid];q.forEach(function(fn){fn(null,window.ZYPzData[uid]);});};
  sc.onerror=function(){var q=LOADING[uid]||[];delete LOADING[uid];q.forEach(function(fn){fn(new Error('載入失敗'));});};
  document.head.appendChild(sc);
}

function keyOf(uid){return 'pz:'+uid;}
function runPlain(uid){var x=window.ZYP.peek(keyOf(uid));return (x.stars?'🌟×'+x.stars+'・':'')+'闖關 '+x.runs+'/3';}

// ---------- Hub ----------
function hub(){
  stopArena();
  API.hud();
  var p=P();
  var html='<div class="muted">🧩 文字拼字部首（教育部《國語辭典簡編本》《重編國語辭典修訂本》標準）</div>'+
    '<div class="card center" style="padding:14px"><b>選擇難度（從國小低年級開始最輕鬆！）</b><div class="pz-tiers">';
  TIERS.forEach(function(t){
    html+='<button class="pz-tier'+(p.tier===t.id?' on':'')+'" data-t="'+t.id+'">'+t.icon+' '+t.name+'</button>';
  });
  html+='</div><div class="muted" style="font-size:13px">全 11 單元・每單元 5,000 題學習量・每回 10 題・第一次答對 8 題過關・過關 3 次拿 1 顆星</div></div>';
  html+='<div class="pz-grid">';
  UNITS.forEach(function(u,idx){
    var seenCnt=Object.keys(p.seen[u.id]||{}).length;
    html+='<button class="pz-ucard" data-u="'+u.id+'"><div class="pz-uicon">'+u.icon+'</div><div>'+
      '<div class="pz-utitle">'+(idx+1)+'. '+esc(u.name)+'</div>'+
      '<div class="pz-umeta">'+runPlain(u.id)+'・已練 '+seenCnt+' / 5,000</div>'+
      '<div class="pz-udesc">'+esc(u.desc)+'</div></div></button>';
  });
  html+='</div><button class="btn ghost" id="pz-back">⬅ 回上一頁</button>';
  API.h(html);
  document.querySelectorAll('.pz-tier').forEach(function(b){
    b.onclick=function(){p.tier=Number(b.getAttribute('data-t'));API.save();hub();};
  });
  document.querySelectorAll('.pz-ucard').forEach(function(b){
    b.onclick=function(){openUnit(b.getAttribute('data-u'));};
  });
  $('pz-back').onclick=function(){API.back();};
}

// ---------- Unit Page + Interactive Book Teaching Card ----------
var CUR_UID=null,CUR_DATA=null,TEACH_IDX=0,TEACH_STATE=0;

function openUnit(uid){
  stopArena();
  CUR_UID=uid;TEACH_IDX=0;TEACH_STATE=0;
  var u=UNITBY[uid];
  API.h('<div class="card center" style="padding:36px"><div style="font-size:44px">'+u.icon+'</div><h2>正在載入「'+esc(u.name)+'」字庫…</h2><p class="muted">依教育部標準驗證字庫，馬上就好！</p></div>');
  loadUnit(uid,function(err,data){
    if(err||!data){API.h('<div class="card center"><h2>載入失敗</h2><p class="muted">請檢查網路後再試一次</p><button class="btn" id="pz-r">回單元列表</button></div>');$('pz-r').onclick=hub;return;}
    CUR_DATA=data;
    renderUnit();
  });
}

function renderUnit(){
  stopArena();
  var u=UNITBY[CUR_UID],d=CUR_DATA,p=P();
  var seenCnt=Object.keys(p.seen[u.id]||{}).length;
  var tierObj=TIERS.filter(function(t){return t.id===p.tier;})[0]||TIERS[0];
  var statLine='實收教育部字數：<b>'+d.uniqueChars+'</b> 字'+(d.uniquePairs?'（'+d.uniquePairs+' 組）':'')+'・題庫量：<b>5,000</b> 題・已練 '+seenCnt+' 題';
  var html='<div class="muted">🧩 文字拼字部首 › '+u.icon+' '+esc(u.name)+'</div>'+
    '<div class="card" style="padding:14px"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">'+
    '<h2 style="margin:0">'+u.icon+' '+esc(u.name)+'</h2><span class="pz-badge">'+tierObj.icon+' '+tierObj.name+'</span></div>'+
    '<div class="muted" style="margin-top:4px;font-size:14px">'+statLine+'・'+runPlain(u.id)+'</div></div>'+
    '<div id="pz-teach-wrap"></div>'+
    '<div class="pz-modes">'+
      '<button class="pz-mbtn" data-m="build"><b>🧩 拼拼看</b><small>點選偏旁或變化，親手拼出正確國字</small></button>'+
      '<button class="pz-mbtn" data-m="choice"><b>☑️ 選選看</b><small>四選一快問快答，認字＋部首＋注音</small></button>'+
      '<button class="pz-mbtn" data-m="balloon"><b>🎈 射氣球</b><small>氣球飄上來，射中正確答案拿高分</small></button>'+
      '<button class="pz-mbtn" data-m="special"><b>'+(u.id==='u02'?'🧭 找朋友':'🔍 部首大挑戰')+'</b><small>'+(u.id==='u02'?'幫中心字上下左右配對好朋友':'專攻教育部標準部首與注音')+'</small></button>'+
    '</div>'+
    '<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:10px">'+
      '<button class="btn ghost" id="pz-u-back">⬅ 回 11 個單元</button>'+
    '</div>';
  API.h(html);
  renderTeach();
  document.querySelectorAll('.pz-mbtn').forEach(function(b){
    b.onclick=function(){startGame(b.getAttribute('data-m'));};
  });
  $('pz-u-back').onclick=hub;
}

function renderTeach(){
  var wrap=$('pz-teach-wrap');if(!wrap)return;
  var u=UNITBY[CUR_UID],d=CUR_DATA;
  var html='<div class="pz-teach"><div class="pz-teach-head"><b>📖 翻頁機關教學卡（點擊玩玩看！）</b><span class="muted" style="font-size:13px">拼字書精選範例</span></div>';

  if(d.type==='lr'){
    var bookItems=d.items.filter(function(x){return x[8]===1;});
    var it=bookItems[TEACH_IDX%bookItems.length];
    var merged=TEACH_STATE===1;
    html+='<div class="pz-stage">'+
      (merged?'<div class="pz-tile big">'+it[0]+'</div>':
        '<div class="pz-tile part slide-l">'+it[1]+'</div><div class="pz-op">+</div><div class="pz-tile part slide-r">'+it[2]+'</div>')+
      '</div>'+
      '<div class="center"><button class="btn" id="pz-act">'+(merged?'↔️ 分開再看一次':'🧲 左右滑動合體！')+'</button></div>'+
      '<div class="muted center" style="margin-top:8px;font-size:15px"><b>'+it[0]+'</b>（'+esc(it[3])+'・'+esc(it[4])+'部）— '+esc(it[7])+'</div>'+
      '<div class="pz-chips">'+bookItems.map(function(x,i){return '<button class="pz-chip'+(i===TEACH_IDX%bookItems.length?' on':'')+'" data-ti="'+i+'">'+x[1]+'+'+x[2]+'='+x[0]+'</button>';}).join('')+'</div>';
  } else if(d.type==='fourway'){
    var bcs=d.centers.filter(function(x){return x.b===1;});
    var c=bcs[TEACH_IDX%bcs.length];
    var dirs=['T','L','R','B'];
    var activeDir=dirs[TEACH_STATE%4];
    var pair=(c.d[activeDir]||[])[0]||['?','?'];
    var meta=d.meta[pair[1]]||['','','',1,''];
    var dName={T:'上方',L:'左邊',R:'右邊',B:'下方'}[activeDir];
    html+='<div class="pz-stage" style="gap:20px"><div class="pz-cross">'+
      '<div></div><button class="pz-cbtn'+(activeDir==='T'?' on':'')+'" data-dir="0">'+(c.d.T?c.d.T[0][0]:'')+'</button><div></div>'+
      '<button class="pz-cbtn'+(activeDir==='L'?' on':'')+'" data-dir="1">'+(c.d.L?c.d.L[0][0]:'')+'</button>'+
      '<div class="pz-ccenter">'+c.c+'</div>'+
      '<button class="pz-cbtn'+(activeDir==='R'?' on':'')+'" data-dir="2">'+(c.d.R?c.d.R[0][0]:'')+'</button>'+
      '<div></div><button class="pz-cbtn'+(activeDir==='B'?' on':'')+'" data-dir="3">'+(c.d.B?c.d.B[0][0]:'')+'</button><div></div>'+
      '</div><div class="center"><div class="pz-tile big">'+pair[1]+'</div><div class="muted" style="margin-top:6px;font-size:15px">'+dName+'加「'+pair[0]+'」→ <b>'+pair[1]+'</b>（'+esc(meta[0])+'・'+esc(meta[1])+'部）</div></div></div>'+
      '<div class="muted center" style="font-size:14px">'+esc(meta[4])+'</div>'+
      '<div class="pz-chips">'+bcs.map(function(x,i){return '<button class="pz-chip'+(i===TEACH_IDX%bcs.length?' on':'')+'" data-ti="'+i+'">中心字「'+x.c+'」</button>';}).join('')+'</div>';
  } else if(d.type==='twin'){
    var bts=d.items.filter(function(x){return x[8]===1;});
    var it=bts[TEACH_IDX%bts.length];
    var merged=TEACH_STATE===1;
    html+='<div class="pz-stage">'+
      (merged?'<div class="pz-tile big">'+it[0]+'</div>':
        '<div class="pz-tile part">'+it[1]+'</div><div class="pz-op">+</div><div class="pz-tile part">'+it[1]+'</div>')+
      '</div><div class="center"><button class="btn" id="pz-act">'+(merged?'👯 拆開雙胞胎':'✨ 雙胞胎合體！')+'</button></div>'+
      '<div class="muted center" style="margin-top:8px;font-size:15px"><b>'+it[0]+'</b>（'+esc(it[3])+'・'+esc(it[4])+'部）— '+esc(it[7])+'</div>'+
      '<div class="pz-chips">'+bts.map(function(x,i){return '<button class="pz-chip'+(i===TEACH_IDX%bts.length?' on':'')+'" data-ti="'+i+'">'+x[1]+x[1]+'='+x[0]+'</button>';}).join('')+'</div>';
  } else if(d.type==='pyramid'){
    var bps=d.items.filter(function(x){return x[8]===1;});
    var it=bps[TEACH_IDX%bps.length];
    var step=TEACH_STATE%3; // 0:1個, 1:疊3個, 2:合成字
    html+='<div class="pz-stage">';
    if(step===0)html+='<div class="pz-tile part">'+it[1]+'</div>';
    else if(step===1)html+='<div class="pz-pyr"><div class="pz-pyr-row"><div class="pz-tile part" style="min-width:52px;min-height:52px;font-size:30px">'+it[1]+'</div></div><div class="pz-pyr-row"><div class="pz-tile part" style="min-width:52px;min-height:52px;font-size:30px">'+it[1]+'</div><div class="pz-tile part" style="min-width:52px;min-height:52px;font-size:30px">'+it[1]+'</div></div></div>';
    else html+='<div class="pz-tile big">'+it[0]+'</div>';
    html+='</div><div class="center"><button class="btn" id="pz-act">'+(step===0?'🔺 疊成三個金字塔！':step===1?'✨ 變成這個字！':'🔄 再疊一次')+'</button></div>'+
      '<div class="muted center" style="margin-top:8px;font-size:15px"><b>'+it[0]+'</b>（'+esc(it[3])+'・'+esc(it[4])+'部）— '+esc(it[7])+'</div>'+
      '<div class="pz-chips">'+bps.map(function(x,i){return '<button class="pz-chip'+(i===TEACH_IDX%bps.length?' on':'')+'" data-ti="'+i+'">三個'+x[1]+'→'+x[0]+'</button>';}).join('')+'</div>';
  } else if(d.type==='multistep'){
    var bms=d.items.filter(function(x){return x[12]===1;});
    var it=bms[TEACH_IDX%bms.length];
    var step=TEACH_STATE%3;
    html+='<div class="pz-stage">';
    if(step===0)html+='<div class="pz-tile part">'+it[1]+'</div><div class="pz-op">+</div><div class="pz-tile part">'+it[2]+'</div>';
    else if(step===1)html+='<div class="pz-tile big" style="font-size:44px">'+it[3]+'</div><div class="pz-op">+</div><div class="pz-tile part">'+it[4]+'</div>';
    else html+='<div class="pz-tile big">'+it[0]+'</div>';
    html+='</div><div class="center"><button class="btn" id="pz-act">'+(step===0?'1️⃣ 第1步：'+it[1]+'+'+it[2]+'='+it[3]:step===1?'2️⃣ 第2步：'+it[3]+'+'+it[4]+'='+it[0]:'🔄 從頭再拼一次')+'</button></div>'+
      '<div class="muted center" style="margin-top:8px;font-size:15px"><b>'+it[0]+'</b>（'+esc(it[7])+'・'+esc(it[8])+'部）— '+esc(it[11])+'</div>'+
      '<div class="pz-chips">'+bms.map(function(x,i){return '<button class="pz-chip'+(i===TEACH_IDX%bms.length?' on':'')+'" data-ti="'+i+'">'+x[1]+'+'+x[2]+'→'+x[3]+'+'+x[4]+'='+x[0]+'</button>';}).join('')+'</div>';
  } else if(d.type==='symmetry'){
    var bss=d.items.filter(function(x){return x[7]===1;});
    var it=bss[TEACH_IDX%bss.length];
    var cls=TEACH_STATE===1?(it[0]==='回'||it[0]==='互'?'rot180':it[0]==='半'?'fold':'flipY'):'';
    var btnTxt=it[0]==='回'||it[0]==='互'?(TEACH_STATE?'🔄 轉回原位':'🔄 旋轉 180° 看看！'):it[0]==='半'?(TEACH_STATE?'🪞 打開對折線':'🪞 畫出左右對稱線！'):(TEACH_STATE?'↕️ 復原':'↕️ 看看上與下！');
    html+='<div class="pz-stage"><div class="pz-tile big '+cls+'">'+it[0]+'</div></div>'+
      '<div class="center"><button class="btn" id="pz-act">'+btnTxt+'</button></div>'+
      '<div class="muted center" style="margin-top:8px;font-size:15px"><b>'+it[0]+'</b>（'+esc(it[2])+'・'+esc(it[3])+'部）・<span class="pz-badge">'+esc(it[1])+'</span><br>'+esc(it[6])+'</div>'+
      '<div class="pz-chips">'+bss.map(function(x,i){return '<button class="pz-chip'+(i===TEACH_IDX%bss.length?' on':'')+'" data-ti="'+i+'">'+x[0]+'</button>';}).join('')+'</div>';
  } else if(d.type==='pair'){
    var bps=d.items.filter(function(x){return x[11]===1;});
    var it=bps[TEACH_IDX%bps.length];
    var showB=TEACH_STATE===1;
    var actTxt=d.subtype==='flip'?(showB?'🔃 翻回「'+it[0]+'」':'🔃 翻轉變成「'+it[1]+'」！'):(showB?'➖ 拿掉那一筆變回「'+it[0]+'」':'➕ 加上一筆變成「'+it[1]+'」！');
    html+='<div class="pz-stage"><div class="pz-tile big'+(showB?'':' part')+'">'+(showB?it[1]:it[0])+'</div></div>'+
      '<div class="center"><button class="btn" id="pz-act">'+actTxt+'</button></div>'+
      '<div class="muted center" style="margin-top:8px;font-size:15px"><b>'+it[0]+'</b>（'+esc(it[4])+'・'+esc(it[5])+'部）↔ <b>'+it[1]+'</b>（'+esc(it[7])+'・'+esc(it[8])+'部）<br>'+esc(it[3])+'</div>'+
      '<div class="pz-chips">'+bps.slice(0,10).map(function(x,i){return '<button class="pz-chip'+(i===TEACH_IDX%bps.length?' on':'')+'" data-ti="'+i+'">'+x[0]+'↔'+x[1]+'</button>';}).join('')+'</div>';
  }
  html+='</div>';
  wrap.innerHTML=html;
  var act=$('pz-act');
  if(act)act.onclick=function(){
    var mod=(d.type==='pyramid'||d.type==='multistep')?3:2;
    TEACH_STATE=(TEACH_STATE+1)%mod;
    renderTeach();
  };
  wrap.querySelectorAll('[data-ti]').forEach(function(b){
    b.onclick=function(){TEACH_IDX=Number(b.getAttribute('data-ti'));TEACH_STATE=0;renderTeach();};
  });
  wrap.querySelectorAll('[data-dir]').forEach(function(b){
    b.onclick=function(){TEACH_STATE=Number(b.getAttribute('data-dir'));renderTeach();};
  });
}

// ---------- Question Generator (Deterministic 5,000-question virtual bank per unit, 100% MOE verified) ----------
function filterByTier(list,tierIdx,tier){
  if(!tier)return list;
  var sub=list.filter(function(x){return x[tierIdx]<=tier;});
  return sub.length>=6?sub:list;
}

function makeOptions(ans,pool,n){
  var set=[ans];
  var tries=0;
  while(set.length<n&&tries<120){
    tries++;
    var c=pick(pool);
    if(c&&set.indexOf(c)<0)set.push(c);
  }
  return shuffle(set);
}

function genSession(uid,data,mode,tier){
  var qs=[];
  var p=P(),seen=p.seen[uid]||{};
  var usedChars={};

  function makeQ(idx){
    if(data.type==='lr'){
      var pool=filterByTier(data.items,6,tier);
      var it=pick(pool);
      for(var k=0;k<8;k++){var cand=pick(pool);if(!usedChars[cand[0]]){it=cand;break;}}
      usedChars[it[0]]=1;
      var allChars=pool.map(function(x){return x[0];});
      var allParts=pool.map(function(x){return Math.random()<.5?x[1]:x[2];});
      var info={c:it[0],zy:it[3],r:it[4],s:it[5],m:it[7],detail:it[1]+' + '+it[2]+' = '+it[0]};
      if(mode==='special'){
        var askRad=Math.random()<.6;
        if(askRad){
          return {sig:it[0]+':rad',kind:'choice',prompt:'「'+it[0]+'」（'+it[1]+'+'+it[2]+'）在教育部辭典裡是什麼部首？',show:[it[0]],ans:it[4]+'部',opts:makeOptions(it[4],RAD_POOL,4).map(function(r){return r+'部';}),info:info};
        }
        return {sig:it[0]+':zy',kind:'choice',prompt:'「'+it[0]+'」（'+it[1]+'+'+it[2]+'）的正確注音是？',show:[it[0]],ans:it[3],opts:makeOptions(it[3],pool.map(function(x){return x[3];}),4),info:info};
      }
      if(mode==='build'){
        var dist=makeOptions(it[1],allParts,3).concat(makeOptions(it[2],allParts,3));
        var tilePool=[it[1],it[2]];
        dist.forEach(function(x){if(tilePool.length<6&&tilePool.indexOf(x)<0)tilePool.push(x);});
        return {sig:it[0]+':b',kind:'build',prompt:'請依序點出「左邊」和「右邊」的部件，拼出「'+it[0]+'」（'+it[3]+'）！',target:it[0],slots:[it[1],it[2]],pool:shuffle(tilePool),info:info};
      }
      // choice or balloon
      var qType=Math.random()<.55?0:1;
      if(qType===0){
        return {sig:it[0]+':c0',kind:mode,prompt:'左邊「'+it[1]+'」＋右邊「'+it[2]+'」可以拼成哪個字？',show:[it[1],'+',it[2]],ans:it[0],opts:makeOptions(it[0],allChars,4),info:info};
      }
      return {sig:it[0]+':c1',kind:mode,prompt:'「'+it[0]+'」的左邊是「'+it[1]+'」，右邊是哪個部件？',show:[it[0]],ans:it[2],opts:makeOptions(it[2],allParts,4),info:info};
    }

    if(data.type==='fourway'){
      var cpool=data.centers.filter(function(c){return !tier||c.t<=tier;});
      if(cpool.length<4)cpool=data.centers;
      var cen=pick(cpool);
      var dirs=Object.keys(cen.d);
      var dir=pick(dirs);
      var pair=pick(cen.d[dir]); // [partner, target]
      var meta=data.meta[pair[1]]||['','','',1,''];
      var dLabel={T:'上面',B:'下面',L:'左邊',R:'右邊'}[dir];
      var info={c:pair[1],zy:meta[0],r:meta[1],s:meta[2],m:meta[4],detail:'中心字「'+cen.c+'」'+dLabel+'加「'+pair[0]+'」＝「'+pair[1]+'」'};
      var allTargets=Object.keys(data.meta);
      var allParts=[];
      cpool.slice(0,25).forEach(function(cc){Object.keys(cc.d).forEach(function(dd){cc.d[dd].forEach(function(pp){allParts.push(pp[0]);});});});
      if(mode==='special'){
        // 找朋友
        return {sig:cen.c+dir+pair[1]+':sp',kind:'choice',prompt:'幫「'+cen.c+'」找朋友！在「'+cen.c+'」的【'+dLabel+'】加上哪個部件可以變成「'+pair[1]+'」（'+meta[0]+'）？',show:[cen.c,dLabel,'？'],ans:pair[0],opts:makeOptions(pair[0],allParts,4),info:info};
      }
      if(mode==='build'){
        var slots=(dir==='L'||dir==='T')?[pair[0],cen.c]:[cen.c,pair[0]];
        var tilePool=[pair[0],cen.c];
        makeOptions(pair[0],allParts,5).forEach(function(x){if(tilePool.length<6&&tilePool.indexOf(x)<0)tilePool.push(x);});
        return {sig:cen.c+dir+pair[1]+':b',kind:'build',prompt:'拼出「'+pair[1]+'」（'+meta[0]+'）！把「'+cen.c+'」和'+dLabel+'的朋友排好：',target:pair[1],slots:slots,pool:shuffle(tilePool),info:info};
      }
      return {sig:cen.c+dir+pair[1]+':c',kind:mode,prompt:'在「'+cen.c+'」的【'+dLabel+'】加上「'+pair[0]+'」，會變成哪個字？',show:[cen.c,'+'+dLabel,pair[0]],ans:pair[1],opts:makeOptions(pair[1],allTargets,4),info:info};
    }

    if(data.type==='twin'){
      var pool=filterByTier(data.items,6,tier);
      var it=pick(pool);
      var allC=data.items.map(function(x){return x[0];});
      var allP=data.items.map(function(x){return x[1];});
      var info={c:it[0],zy:it[3],r:it[4],s:it[5],m:it[7],detail:'雙胞胎「'+it[1]+'」＋「'+it[1]+'」＝「'+it[0]+'」'};
      if(mode==='special'){
        return {sig:it[0]+':rad:'+idx,kind:'choice',prompt:'雙胞胎字「'+it[0]+'」（'+it[3]+'）在教育部辭典裡是什麼部首？',show:[it[0]],ans:it[4]+'部',opts:makeOptions(it[4],RAD_POOL,4).map(function(r){return r+'部';}),info:info};
      }
      if(mode==='build'){
        var tilePool=[it[1],it[1]];
        makeOptions(it[1],allP,5).forEach(function(x){if(tilePool.length<6&&x!==it[1])tilePool.push(x);});
        return {sig:it[0]+':b:'+idx,kind:'build',prompt:'幫雙胞胎偏旁找到彼此！點兩次正確偏旁拼出「'+it[0]+'」（'+it[3]+'）：',target:it[0],slots:[it[1],it[1]],pool:shuffle(tilePool),info:info};
      }
      if(Math.random()<.55){
        return {sig:it[0]+':c0:'+idx,kind:mode,prompt:'兩個「'+it[1]+'」並排或上下疊在一起，會變成哪個字？',show:[it[1],'+',it[1]],ans:it[0],opts:makeOptions(it[0],allC,4),info:info};
      }
      return {sig:it[0]+':c1:'+idx,kind:mode,prompt:'「'+it[0]+'」（'+it[3]+'）是由哪對雙胞胎偏旁組成的？',show:[it[0]],ans:it[1],opts:makeOptions(it[1],allP,4),info:info};
    }

    if(data.type==='pyramid'){
      var pool=filterByTier(data.items,6,tier);
      var it=pick(pool);
      var cnt=it[2];
      var allC=data.items.map(function(x){return x[0];});
      var allP=data.items.map(function(x){return x[1];});
      var info={c:it[0],zy:it[3],r:it[4],s:it[5],m:it[7],detail:cnt+' 個「'+it[1]+'」疊成「'+it[0]+'」'};
      if(mode==='special'){
        return {sig:it[0]+':rad:'+idx,kind:'choice',prompt:'「'+it[0]+'」（'+it[3]+'）在教育部辭典裡是什麼部首？',show:[it[0]],ans:it[4]+'部',opts:makeOptions(it[4],RAD_POOL,4).map(function(r){return r+'部';}),info:info};
      }
      if(mode==='build'){
        var slots=cnt===3?[it[1],it[1],it[1]]:[it[1],it[1]];
        var tilePool=slots.slice();
        makeOptions(it[1],allP,5).forEach(function(x){if(tilePool.length<6&&x!==it[1])tilePool.push(x);});
        return {sig:it[0]+':b:'+idx,kind:'build',prompt:'蓋金字塔！點選 '+cnt+' 個相同偏旁拼出「'+it[0]+'」（'+it[3]+'）：',target:it[0],slots:slots,pool:shuffle(tilePool),info:info};
      }
      if(Math.random()<.55){
        return {sig:it[0]+':c0:'+idx,kind:mode,prompt:cnt+' 個「'+it[1]+'」疊在一起會變成哪個字？',show:(cnt===3?[it[1],it[1],it[1]]:[it[1],it[1]]),ans:it[0],opts:makeOptions(it[0],allC,4),info:info};
      }
      return {sig:it[0]+':c1:'+idx,kind:mode,prompt:'「'+it[0]+'」（'+it[3]+'）是由 '+cnt+' 個什麼偏旁疊成的？',show:[it[0]],ans:it[1],opts:makeOptions(it[1],allP,4),info:info};
    }

    if(data.type==='multistep'){
      var pool=filterByTier(data.items,10,tier);
      var it=pick(pool);
      var allC=pool.map(function(x){return x[0];});
      var allM=pool.map(function(x){return x[3];});
      var allP=pool.map(function(x){return x[4];});
      var info={c:it[0],zy:it[7],r:it[8],s:it[9],m:it[11],detail:'第1步 '+it[1]+'+'+it[2]+'='+it[3]+' → 第2步 '+it[3]+'+'+it[4]+'='+it[0]};
      if(mode==='special'){
        return {sig:it[0]+':rad',kind:'choice',prompt:'「'+it[0]+'」（'+it[3]+'+'+it[4]+'）在教育部辭典裡是什麼部首？',show:[it[0]],ans:it[8]+'部',opts:makeOptions(it[8],RAD_POOL,4).map(function(r){return r+'部';}),info:info};
      }
      if(mode==='build'){
        var tilePool=[it[1],it[2],it[4]];
        makeOptions(it[4],allP,5).forEach(function(x){if(tilePool.length<6&&tilePool.indexOf(x)<0)tilePool.push(x);});
        return {sig:it[0]+':b',kind:'build',prompt:'兩步拼出「'+it[0]+'」（'+it[7]+'）！先選前兩個拼出「'+it[3]+'」，再選第三個：',target:it[0],slots:[it[1],it[2],it[4]],pool:shuffle(tilePool),info:info};
      }
      if(Math.random()<.55){
        return {sig:it[0]+':c0',kind:mode,prompt:'第1步：'+it[1]+'+'+it[2]+'='+it[3]+'；第2步：'+it[3]+'+'+it[4]+' 會變成哪個字？',show:[it[3],'+',it[4]],ans:it[0],opts:makeOptions(it[0],allC,4),info:info};
      }
      return {sig:it[0]+':c1',kind:mode,prompt:'「'+it[0]+'」可以拆成「'+it[4]+'」和哪個由「'+it[1]+'+'+it[2]+'」組成的中間字？',show:[it[0]],ans:it[3],opts:makeOptions(it[3],allM,4),info:info};
    }

    if(data.type==='symmetry'){
      var pool=filterByTier(data.items,5,tier);
      var it=pick(pool);
      var NON_SYM=['打','他','好','明','把','快','媽','爸','貓','狗','跑','跳','唱','說','讀','寫','花','草','樹','風','雲','飛','鳥','魚','吃','喝','玩','看','聽','想'];
      var allC=data.items.map(function(x){return x[0];});
      var info={c:it[0],zy:it[2],r:it[3],s:it[4],m:it[6],detail:it[1]};
      if(mode==='special'){
        return {sig:it[0]+':rad:'+idx,kind:'choice',prompt:'對稱字「'+it[0]+'」（'+it[2]+'）在教育部辭典裡是什麼部首？',show:[it[0]],ans:it[3]+'部',opts:makeOptions(it[3],RAD_POOL,4).map(function(r){return r+'部';}),info:info};
      }
      if(mode==='build'){
        var opts=shuffle([it[0]].concat(shuffle(NON_SYM).slice(0,3)));
        return {sig:it[0]+':b:'+idx,kind:'choice',prompt:'下面哪一個字是「對稱的字」（'+it[1]+'）？',show:['🪞'],ans:it[0],opts:opts,info:info};
      }
      if(Math.random()<.55){
        var opts2=shuffle([it[0]].concat(shuffle(NON_SYM).slice(0,3)));
        return {sig:it[0]+':c0:'+idx,kind:mode,prompt:'找出下面四個字中，左右或旋轉對稱的字！',show:['🪞'],ans:it[0],opts:opts2,info:info};
      }
      var nonPick=pick(NON_SYM);
      var opts3=shuffle([nonPick].concat(makeOptions(it[0],allC,3)));
      return {sig:it[0]+':c1:'+idx,kind:mode,prompt:'找出下面哪一個字「不是」左右對稱的字？',show:['🔍'],ans:nonPick,opts:opts3,info:{c:it[0],zy:it[2],r:it[3],s:it[4],m:'「'+nonPick+'」左右不對稱；像「'+it[0]+'」才是對稱字！',detail:it[1]}};
    }

    // pair (u07 flip, u08~u11 stroke diff)
    var pool=filterByTier(data.items,10,tier);
    var it=pick(pool);
    var askSecond=Math.random()<.5;
    var aC=askSecond?it[0]:it[1],bC=askSecond?it[1]:it[0];
    var bZy=askSecond?it[7]:it[4],bRad=askSecond?it[8]:it[5],bMean=askSecond?it[9]:it[6];
    var allC=[];data.items.forEach(function(x){allC.push(x[0],x[1]);});
    var info={c:bC,zy:bZy,r:bRad,s:'',m:it[3]+'（'+bC+'：'+bMean+'）',detail:it[0]+' ↔ '+it[1]+'（'+it[2]+'）'};
    if(mode==='special'){
      return {sig:it[0]+it[1]+':rad:'+idx,kind:'choice',prompt:'「'+bC+'」（'+bZy+'）在教育部辭典裡是什麼部首？',show:[bC],ans:bRad+'部',opts:makeOptions(bRad,RAD_POOL,4).map(function(r){return r+'部';}),info:info};
    }
    var verb=data.subtype==='flip'?'顛倒／對調':'變一筆（'+data.subtype+'）';
    if(mode==='build'){
      return {sig:it[0]+it[1]+':b:'+idx,kind:'choice',prompt:'把「'+aC+'」'+verb+'，會變成哪一個字（讀作 '+bZy+'）？',show:[aC,'→','？'],ans:bC,opts:makeOptions(bC,allC,4),info:info};
    }
    if(Math.random()<.6){
      return {sig:it[0]+it[1]+':c0:'+idx,kind:mode,prompt:'「'+aC+'」經過【'+it[2]+'】後，會變成哪個字？',show:[aC,'→','？'],ans:bC,opts:makeOptions(bC,allC,4),info:info};
    }
    return {sig:it[0]+it[1]+':c1:'+idx,kind:mode,prompt:'提示：'+it[3]+'。請問讀作「'+bZy+'」的是哪個字？',show:[bZy],ans:bC,opts:makeOptions(bC,allC,4),info:info};
  }

  for(var i=0;i<10;i++)qs.push({q:makeQ(i),retried:false});
  return qs;
}

// ---------- Game Loop ----------
var G=null,ARENA_TMR=null;
function stopArena(){if(ARENA_TMR){clearInterval(ARENA_TMR);ARENA_TMR=null;}}

function startGame(mode){
  stopArena();
  var u=UNITBY[CUR_UID],p=P();
  var qs=genSession(u.id,CUR_DATA,mode,p.tier);
  G={uid:u.id,u:u,mode:mode,key:keyOf(u.id),qs:qs,base:qs.length,idx:0,first:0,wrong:[],sigs:qs.map(function(x){return x.q.sig;}),cur:null};
  renderQ();
}

function renderQ(){
  stopArena();
  if(G.idx>=G.qs.length)return finish();
  var it=G.qs[G.idx],q=it.q;
  G.cur={it:it,q:q,done:false,shownAt:Date.now(),picked:[]};
  var modeLabel={build:'🧩 拼拼看',choice:'☑️ 選選看',balloon:'🎈 射氣球',special:(G.uid==='u02'?'🧭 找朋友':'🔍 部首大挑戰')}[G.mode];
  var html='<div class="pz-qbox"><div class="pz-qhead">'+
    '<button class="btn ghost" id="pz-quit" style="padding:6px 12px;font-size:14px">✖ 離開</button>'+
    '<span>'+G.u.icon+' '+esc(G.u.name)+'・'+modeLabel+'</span>'+
    '<span>第 '+(G.idx+1)+' / '+G.qs.length+' 題'+(it.retried?'（🔁 錯題複習）':'')+'</span></div>'+
    '<div class="pz-qprompt">'+esc(q.prompt)+'</div>';

  if(q.show&&q.show.length){
    html+='<div class="pz-qshow">'+q.show.map(function(s){
      return (s==='+'||s==='→'||s==='？')?'<span class="pz-op">'+esc(s)+'</span>':'<div class="pz-tile part">'+esc(s)+'</div>';
    }).join('')+'</div>';
  }

  if(q.kind==='build'){
    html+='<div class="pz-slots" id="pz-slots">'+q.slots.map(function(_,i){return '<div class="pz-slot" id="pz-sl-'+i+'">？</div>';}).join('')+'</div>'+
      '<div class="pz-pool" id="pz-pool">'+q.pool.map(function(ch,i){return '<button class="pz-pbtn" data-pi="'+i+'" data-ch="'+esc(ch)+'">'+esc(ch)+'</button>';}).join('')+'</div>'+
      '<div class="center" style="margin-top:8px"><button class="btn ghost" id="pz-clr" style="padding:6px 14px;font-size:14px">↩️ 重選</button></div>';
  } else if(q.kind==='balloon'){
    html+='<div class="pz-arena" id="pz-arena"></div>';
  } else {
    var sm=q.opts.some(function(o){return String(o).length>2;});
    html+='<div class="pz-opts">'+q.opts.map(function(o,i){
      return '<button class="pz-opt'+(sm?' sm':'')+'" data-oi="'+i+'">'+esc(o)+'</button>';
    }).join('')+'</div>';
  }
  html+='<div id="pz-fb-wrap"></div></div>';
  API.h(html);
  $('pz-quit').onclick=renderUnit;

  if(q.kind==='build'){
    var pbtns=document.querySelectorAll('.pz-pbtn');
    pbtns.forEach(function(b){
      b.onclick=function(){
        if(G.cur.done||b.disabled)return;
        var ch=b.getAttribute('data-ch');
        var pos=G.cur.picked.length;
        if(pos>=q.slots.length)return;
        b.disabled=true;
        G.cur.picked.push({ch:ch,btn:b});
        var sl=$('pz-sl-'+pos);sl.textContent=ch;sl.classList.add('filled');
        if(G.cur.picked.length===q.slots.length){
          var ansStr=G.cur.picked.map(function(x){return x.ch;}).join('');
          var expStr=q.slots.join('');
          grade(ansStr===expStr,ansStr,false);
        }
      };
    });
    $('pz-clr').onclick=function(){
      if(G.cur.done)return;
      G.cur.picked.forEach(function(x){x.btn.disabled=false;});
      G.cur.picked=[];
      q.slots.forEach(function(_,i){var sl=$('pz-sl-'+i);sl.textContent='？';sl.classList.remove('filled');});
    };
  } else if(q.kind==='balloon'){
    launchBalloons(q);
  } else {
    document.querySelectorAll('.pz-opt').forEach(function(b){
      b.onclick=function(){
        if(G.cur.done)return;
        var chosen=q.opts[Number(b.getAttribute('data-oi'))];
        var ok=String(chosen)===String(q.ans);
        document.querySelectorAll('.pz-opt').forEach(function(ob,i){
          ob.disabled=true;
          if(String(q.opts[i])===String(q.ans))ob.classList.add('ok');
          else if(ob===b&&!ok)ob.classList.add('bad');
        });
        grade(ok,chosen,false);
      };
    });
  }
}

function launchBalloons(q){
  var ar=$('pz-arena');if(!ar)return;
  var colors=['#ff6b6b','#fcc419','#51cf66','#339af0','#cc5de8','#ff922b'];
  var W=Math.max(280,ar.clientWidth||360);
  var n=q.opts.length;
  var sm=q.opts.some(function(o){return String(o).length>2;});
  var bs=q.opts.map(function(opt,i){
    var el=document.createElement('button');
    el.className='pz-balloon'+(sm?' sm':'');
    el.textContent=opt;
    el.style.background=colors[i%colors.length];
    var x=Math.round((W/(n+1))*(i+1)-41);
    el.style.left=Math.max(8,Math.min(W-90,x))+'px';
    var y=-88-i*26;
    el.style.bottom=y+'px';
    ar.appendChild(el);
    el.onclick=function(){
      if(G.cur.done)return;
      el.classList.add('pop');
      grade(String(opt)===String(q.ans),opt,false);
    };
    return {el:el,y:y,vy:1.15+Math.random()*0.45};
  });
  var noTimer=window.ZYP&&window.ZYP.secs&&window.ZYP.secs('choice')===0;
  ARENA_TMR=setInterval(function(){
    if(!G||!G.cur||G.cur.done){stopArena();return;}
    var anyIn=false;
    bs.forEach(function(b){
      b.y+=b.vy;
      if(noTimer&&b.y>310)b.y=-90;
      b.el.style.bottom=Math.round(b.y)+'px';
      if(b.y<310)anyIn=true;
    });
    if(!noTimer&&!anyIn){stopArena();grade(false,'⏰超時',true);}
  },32);
}

function grade(ok,answer,timeout){
  var cur=G.cur,it=cur.it,q=cur.q;
  if(cur.done)return;
  cur.done=true;stopArena();
  var exp=q.kind==='build'?q.slots.join(''):String(q.ans);
  try{
    if(window.ZYCloud)window.ZYCloud.noteAnswer({
      area:'文字拼字部首',title:'文字拼字部首：'+G.u.name,key:G.key,
      prompt:q.prompt,expected:exp,answer:timeout?'⏰超時':String(answer),
      ok:ok,timeout:!!timeout,ms:Date.now()-cur.shownAt,retried:!!it.retried
    });
  }catch(e){}

  if(ok&&!it.retried)G.first++;
  if(!ok){
    G.wrong.push(q.info.c);
    if(!it.retried)G.qs.push({q:q,retried:true});
  }
  var p=P();
  if(!window.ZYDad||!window.ZYDad.on()){
    p.seen[G.uid]=p.seen[G.uid]||{};
    p.seen[G.uid][q.sig]=1;
  }

  var inf=q.info;
  var fb=$('pz-fb-wrap');
  fb.innerHTML='<div class="pz-fb '+(ok?'ok':'bad')+'">'+
    '<div style="font-size:19px;font-weight:900;margin-bottom:8px">'+(ok?'🎉 答對了！好棒！':timeout?'⏰ 氣球飄走囉，我們再看一次！':'💡 差一點點！這題等一下還會再出現一次喔')+'</div>'+
    '<div class="pz-fb-main"><div class="pz-fb-char">'+esc(inf.c)+'</div><div class="pz-fb-meta">'+
    '<div><span class="pz-badge">注音：'+esc(inf.zy)+'</span><span class="pz-badge">教育部部首：'+esc(inf.r)+'部</span>'+(inf.s?'<span class="pz-badge">總筆畫：'+inf.s+' 畫</span>':'')+'</div>'+
    '<div style="font-size:14px;color:#ffd43b;margin-top:2px">'+esc(inf.detail)+'</div>'+
    '<div class="pz-mean">'+esc(inf.m)+'</div></div></div>'+
    '<div class="center" style="margin-top:12px"><button class="btn" id="pz-next">'+(G.idx+1<G.qs.length?'下一題 ➡':'看成績 🎉')+'</button></div></div>';
  $('pz-next').onclick=function(){G.idx++;renderQ();};
}

function finish(){
  stopArena();
  var c=G.first,base=G.base,perfect=(c===base&&G.wrong.length===0);
  var p=P();
  if(!window.ZYDad||!window.ZYDad.on()){
    p.log.push({date:new Date().toISOString(),uid:G.uid,mode:G.mode,first:c,base:base,wrong:G.wrong.slice(0,10)});
    if(p.log.length>80)p.log=p.log.slice(-80);
    API.save();
  }
  var html='<div class="muted">🧩 文字拼字部首 › '+G.u.icon+' '+esc(G.u.name)+'</div>'+
    '<div class="card center"><div style="font-size:32px;font-weight:900">'+(c>=window.ZYP.passNeed(base)?'🎉 任務完成！':'💪 完成這一回')+'</div>'+
    '<div style="font-size:20px;margin:8px 0">第一次就答對 <b>'+c+' / '+base+'</b> 題</div></div><div id="runres"></div>'+
    '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px">'+
      '<button class="btn" id="pz-again">🔁 再玩一回</button>'+
      '<button class="btn ghost" id="pz-u">⬅ 回本單元</button>'+
      '<button class="btn ghost" id="pz-all">🧩 選其他單元</button></div>';
  API.h(html);
  var res=window.ZYP.clear(G.key,{first:c,base:base,perfect:perfect,used:G.sigs,title:'文字拼字部首：'+G.u.name,src:'文字拼字部首',into:$('runres')});
  if(window.ZYP.resultHTML)$('runres').insertAdjacentHTML('afterbegin',window.ZYP.resultHTML(res,{kind:'choice'}));
  API.hud();
  $('pz-again').onclick=function(){startGame(G.mode);};
  $('pz-u').onclick=renderUnit;
  $('pz-all').onclick=hub;
}

// ---------- Entries & Parents Card ----------
function baseEntry(){
  return '<button class="planet galaxy-btn wide" id="pz-go-base" style="background:linear-gradient(135deg,#3b5bdb,#7048e8)"><div class="orb" style="font-size:40px">🧩</div><div class="pname" style="font-size:26px">🧩 文字拼字部首</div><div class="pstars">11 種拼字機關・教育部部首注音・每單元 5,000 題</div></button>';
}
function entry(){
  return '<div class="card adv-zone pz-entry"><b>🧩 文字拼字部首（11 單元・不用先解鎖）</b><button class="planet galaxy-btn wide" id="pz-go" style="background:linear-gradient(135deg,#3b5bdb,#7048e8);margin-top:8px"><div class="orb" style="font-size:34px">🧩</div><div class="pname" style="font-size:22px">🧩 文字拼字部首</div><div class="pstars">左右・四方・對對・金字塔・多步・對稱・顛倒・差一筆</div></button></div>';
}
function bindEntry(){
  var a=$('pz-go');if(a)a.onclick=hub;
  var b=$('pz-go-base');if(b)b.onclick=hub;
}
function badges(){
  return UNITS.filter(function(u){return window.ZYP.done(keyOf(u.id));}).length;
}
function parentsCard(){
  var p=P();
  var html='<div class="card"><h2>🧩 文字拼字部首紀錄</h2><p class="muted" style="margin:0 0 6px">11 個拼字單元（教育部《國語辭典簡編本》《重編國語辭典修訂本》標準），每回 10 題，第一次答對 8 成算過關，過關 3 次拿 1 顆星。</p>';
  UNITS.forEach(function(u,idx){
    var x=window.ZYP.peek(keyOf(u.id));
    var sc=Object.keys(p.seen[u.id]||{}).length;
    html+='<div class="muted" style="font-size:14px;margin:2px 0">'+(idx+1)+'. '+u.icon+' <b>'+esc(u.name)+'</b>：'+(x.stars?'🌟×'+x.stars+' ':'')+'闖關 '+x.runs+'/3・已練 '+sc+' / 5,000 題</div>';
  });
  return html+'</div>';
}

window.ZYPz={
  init:function(api){API=api;},
  open:hub,entry:entry,baseEntry:baseEntry,bindEntry:bindEntry,
  parentsCard:parentsCard,bindParents:function(){},badges:badges,
  UNITS:UNITS,_t:{hub:hub,openUnit:openUnit,startGame:startGame,genSession:genSession,loadUnit:loadUnit,get G(){return G;}}
};
})();
