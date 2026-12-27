/* 💰 律恩理財王國（js/money.js）— 原站與 /play/ 共用。
 * 靈感：Mr.爹地的零用錢影片 — 7～12 歲有零用錢，但要自己帶帳本、主動申請；沒記帳、沒開口就不給（自己的權益自己爭取）。金額每個家庭可以自己調整。
 * 三個模式：
 *  1. 🏦 律恩小銀行：三個罐子（花用／存錢／分享）、記帳（收入／支出）、每週「📒 帶帳本申請零用錢」（這週有記帳或寫「這週沒花錢」才能申請，爸爸輸入密碼確認後入帳）、
 *     爸爸利息（存錢罐每週利息，申請時一起給）、從存錢罐領錢要爸爸密碼、幫忙做事賺零用錢（爸爸確認）。
 *  2. 🛒 文具店購物挑戰：簡單（預算 20 元內）、有點難（50 元內，比較兩家店）、挑戰（100 元內，照清單買、算找零、用最少的錢付錢）。每回 10 題，星星用 ZYP.clear，key＝money:shop:<等級>。
 *  3. 🚀 存錢目標火箭：目標連到小銀行的存錢罐，火箭依進度往上飛；連續 N 週沒從存錢罐領錢，爸爸給等待獎勵（爸爸密碼）；達成目標後爸爸密碼確認購買並扣款。
 * 資料存在 S.money（跟其他進度同一份存檔，會同步到雲端）；爸爸測試模式時 API.save 不寫入。全部用文字，不用語音。 */
(function(){
'use strict';
var API=null,G=null;
var $=function(id){return document.getElementById(id);};
function S(){return API.S();}
function esc(s){return API.esc(s);}
function DAD(){return !!(window.ZYDad&&window.ZYDad.on());}
function dadPin(){var r=window.ZYReward&&window.ZYReward.R?window.ZYReward.R():{};return r.dadPin||'0810';}
function pin(title,fn){if(window.ZYReward&&window.ZYReward._pin)window.ZYReward._pin(title,fn,null,{sub:'請爸爸輸入爸爸模式密碼',force:true,check:function(v){return v===dadPin();}});else fn();}

var DEF={weekly:50,pSpend:60,pSave:30,pShare:10,rate:10,waitWeeks:4,waitBonus:10,choreMax:20};
function M(){var s=S();if(!s.money)s.money={};var m=s.money;
  m.cfg=m.cfg||{};for(var k in DEF){if(typeof m.cfg[k]!=='number'||isNaN(m.cfg[k]))m.cfg[k]=DEF[k];}
  m.jars=m.jars||{spend:0,save:0,share:0};['spend','save','share'].forEach(function(j){if(typeof m.jars[j]!=='number')m.jars[j]=0;});
  m.tx=m.tx||[];m.apps=m.apps||[];m.chores=m.chores||[];m.bought=m.bought||[];m.shop=m.shop||{log:[]};m.shop.log=m.shop.log||[];
  if(m.seq===undefined)m.seq=0;return m;}
function save(){API.save();}
function nid(){var m=M();m.seq++;return m.seq;}

// ---------- 日期與週（週一～週日） ----------
function pad(n){return ('0'+n).slice(-2);}
function ymd(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function today(){return ymd(new Date());}
function parseD(s){var p=String(s).split('-');return new Date(+p[0],+p[1]-1,+p[2]);}
function weekOf(s){var d=parseD(s);var w=(d.getDay()+6)%7;d.setDate(d.getDate()-w);return ymd(d);}
function addDays(s,n){var d=parseD(s);d.setDate(d.getDate()+n);return ymd(d);}
function weeksBetween(a,b){return Math.round((parseD(b)-parseD(a))/(7*86400000));}
function md(s){var d=parseD(s);return (d.getMonth()+1)+'/'+d.getDate();}
function weekLabel(w){return md(w)+'～'+md(addDays(w,6));}
var WD=['日','一','二','三','四','五','六'];
function dateLabel(s){var d=parseD(s);return md(s)+'（週'+WD[d.getDay()]+'）';}

var JARS={spend:{name:'花用',icon:'🛍️',color:'#ff922b'},save:{name:'存錢',icon:'🐷',color:'#4dabf7'},share:{name:'分享',icon:'🎁',color:'#f783ac'}};
var CATS={
  out:[{id:'snack',name:'零食',icon:'🍪'},{id:'drink',name:'飲料',icon:'🧃'},{id:'toy',name:'玩具',icon:'🧸'},{id:'stationery',name:'文具',icon:'✏️'},{id:'book',name:'書',icon:'📚'},{id:'gift',name:'送禮',icon:'🎁'},{id:'share',name:'捐款分享',icon:'❤️'},{id:'other',name:'其他',icon:'📦'}],
  in:[{id:'giftmoney',name:'紅包壓歲錢',icon:'🧧'},{id:'found',name:'撿到的錢',icon:'🪙'},{id:'chore',name:'幫忙做事',icon:'🧹'},{id:'otherin',name:'其他',icon:'💰'}]
};
function catOf(kind,id){var all=CATS.out.concat(CATS.in);return all.filter(function(c){return c.id===id;})[0]||{name:id||'',icon:'📦'};}
var KIND={out:'花錢',in:'收入',none:'這週沒花錢',allowance:'零用錢',interest:'爸爸利息',withdraw:'從存錢罐領錢',chore:'幫忙做事',bonus:'等待獎勵',buy:'買下目標',adjust:'爸爸調整',move:'搬到別的罐子'};

function txAdd(o){var m=M();o.id=nid();o.t=new Date().toISOString();o.date=o.date||today();o.week=weekOf(o.date);m.tx.push(o);if(m.tx.length>800)m.tx=m.tx.slice(-800);return o;}
function total(){var j=M().jars;return j.spend+j.save+j.share;}

// ---------- 零用錢分配與利息 ----------
function splitOf(amount){var c=M().cfg;var a=Math.floor(amount*c.pSpend/100),b=Math.floor(amount*c.pSave/100);return {spend:a,save:b,share:amount-a-b};}
function interestOf(bal){var r=M().cfg.rate;if(!(bal>0)||!(r>0))return 0;return Math.max(1,Math.round(bal*r/100));}
function weekEntries(w){return M().tx.filter(function(x){return x.week===w&&(x.kind==='out'||x.kind==='in'||x.kind==='none');});}
function appOf(w){var l=M().apps.filter(function(a){return a.week===w;});var live=l.filter(function(a){return a.status!=='rejected';});return live[0]||l[l.length-1]||null;}
function canApply(w){var a=appOf(w);return (!a||a.status==='rejected')&&weekEntries(w).length>0;}

function applyWeek(w){var m=M();var a0=appOf(w);if(a0&&a0.status!=='rejected')return null;if(!weekEntries(w).length)return null;
  var a={id:nid(),week:w,t:new Date().toISOString(),status:'pending',entries:weekEntries(w).length};m.apps.push(a);save();return a;}
function approveApp(id){var m=M();var a=m.apps.filter(function(x){return x.id===id;})[0];if(!a||a.status!=='pending')return null;
  var c=m.cfg,sp=splitOf(c.weekly),it=interestOf(m.jars.save);
  m.jars.spend+=sp.spend;m.jars.save+=sp.save;m.jars.share+=sp.share;
  ['spend','save','share'].forEach(function(j){if(sp[j]>0)txAdd({kind:'allowance',jar:j,amount:sp[j],item:'本週零用錢 '+c.weekly+' 元',appWeek:a.week});});
  if(it>0){m.jars.save+=it;txAdd({kind:'interest',jar:'save',amount:it,item:'爸爸利息 '+c.rate+'%',appWeek:a.week});}
  a.status='approved';a.doneT=new Date().toISOString();a.amount=c.weekly;a.split=sp;a.interest=it;a.rate=c.rate;a.bal={spend:m.jars.spend,save:m.jars.save,share:m.jars.share};
  save();return a;}
function rejectApp(id){var m=M();var a=m.apps.filter(function(x){return x.id===id;})[0];if(!a||a.status!=='pending')return;a.status='rejected';a.doneT=new Date().toISOString();save();}

// ---------- 畫面小工具 ----------
function top(title,backId){return '<div class="mn-top"><button class="mn-x" id="'+(backId||'mn-back')+'">⬅</button><div class="mn-name">'+title+'</div></div>';}
function dadNote(){return DAD()?'<div class="mn-dad">🔑 爸爸測試模式：這裡的操作不會存下來</div>':'';}
function jarHTML(){var m=M();return '<div class="mn-jars">'+['spend','save','share'].map(function(j){var J=JARS[j];return '<div class="mn-jar j-'+j+'"><div class="mn-jicon">'+J.icon+'</div><div class="mn-jname">'+J.name+'罐</div><div class="mn-jamt">'+m.jars[j]+'<small> 元</small></div></div>';}).join('')+'</div><div class="mn-total">三個罐子一共 <b>'+total()+'</b> 元</div>';}
function txLine(x){var sign=(x.kind==='out'||x.kind==='withdraw'||x.kind==='buy'||(x.kind==='adjust'&&x.amount<0)||x.kind==='move')?'－':(x.kind==='none'?'':'＋');
  var c=x.cat?catOf(x.dir||'out',x.cat):null;var icon=c?c.icon:({none:'⭕',allowance:'💰',interest:'✨',withdraw:'🐷',chore:'🧹',bonus:'⏳',buy:'🚀',adjust:'👨‍👦',move:'🔁'}[x.kind]||'📄');
  var jar=x.jar&&JARS[x.jar]?JARS[x.jar].name+'罐':'';
  return '<li><span class="mn-txi">'+icon+'</span><div class="mn-txm"><b>'+esc(x.item||KIND[x.kind]||x.kind)+'</b><div class="muted">'+dateLabel(x.date)+'・'+esc(KIND[x.kind]||'')+(jar?'・'+jar:'')+(x.byKid===false?'・爸爸記的':'')+'</div></div><b class="mn-txa '+(sign==='－'?'minus':sign==='＋'?'plus':'')+'">'+(x.kind==='none'?'—':sign+Math.abs(x.amount)+' 元')+'</b>'+(x.byKid&&(x.kind==='out'||x.kind==='in'||x.kind==='none')?'<button class="mn-del" data-del="'+x.id+'" aria-label="刪除">🗑️</button>':'')+'</li>';}

// ---------- 首頁 ----------
function baseEntry(){var m=M();return '<button class="planet galaxy-btn wide" id="go-money" style="background:linear-gradient(135deg,#f59f00,#e8590c)"><div class="orb" style="font-size:40px">💰</div><div class="pname" style="font-size:26px">💰 律恩理財王國</div><div class="pstars">小銀行・文具店購物挑戰・存錢目標火箭'+(total()?'・現在有 '+total()+' 元':'')+'</div></button>';}
function bindEntry(){var b=$('go-money');if(b)b.onclick=hub;}
function hub(){G=null;API.hud();var m=M();var w=weekOf(today());var a=appOf(w);
  var pend=m.apps.filter(function(x){return x.status==='pending';}).length+m.chores.filter(function(x){return x.status==='pending';}).length;
  var html='<div class="ship">💰</div><h1>律恩理財王國</h1><p class="sub">學會記帳、存錢、聰明花錢！</p>'+dadNote();
  html+='<div class="card mn-intro"><h2>👨‍👦 爸爸的話</h2><ul class="mn-rules">'+
    '<li>📒 零用錢要<b>自己帶帳本</b>來申請。這週有記帳，或寫「這週沒花錢」，才能申請。</li>'+
    '<li>🙋 沒有記帳、沒有開口申請，就領不到零用錢。<b>自己的權益自己爭取！</b></li>'+
    '<li>🏺 零用錢分成三個罐子：🛍️ 花用 '+m.cfg.pSpend+'%、🐷 存錢 '+m.cfg.pSave+'%、🎁 分享 '+m.cfg.pShare+'%。</li>'+
    '<li>✨ 存錢罐裡的錢，每週有 <b>'+m.cfg.rate+'%</b> 的爸爸利息，存越多、利息越多。</li>'+
    '<li>🐷 想從存錢罐領錢，要請爸爸輸入密碼。</li>'+
    '<li>🧹 幫忙做家事，也可以賺零用錢（要請爸爸確認）。</li></ul>'+
    '<p class="muted" style="margin:4px 0 0;font-size:14px">金額和比例可以由爸爸在家長專區調整。</p></div>';
  html+='<div class="mn-modes">'+
    '<button class="mn-mode mm-bank" id="mn-bank"><div class="mn-micon">🏦</div><b>律恩小銀行</b><div class="mn-mdesc">記帳・三個罐子・帶帳本申請零用錢</div><div class="mn-mprog">現在一共 '+total()+' 元'+(pend?'・⏳ 等爸爸確認 '+pend+' 件':'')+(a?'・本週'+(a.status==='approved'?'已領零用錢':a.status==='pending'?'已申請，等爸爸':'申請被退回')+'':'')+'</div></button>'+
    '<button class="mn-mode mm-shop" id="mn-shop"><div class="mn-micon">🛒</div><b>文具店購物挑戰</b><div class="mn-mdesc">用預算買東西・比價・算找零・用錢幣付錢</div><div class="mn-mprog">'+shopProg()+'</div></button>'+
    '<button class="mn-mode mm-rocket" id="mn-rocket"><div class="mn-micon">🚀</div><b>存錢目標火箭</b><div class="mn-mdesc">設定想買的東西，看存錢罐把火箭推上去</div><div class="mn-mprog">'+rocketProg()+'</div></button>'+
    '</div><button class="btn ghost" id="mn-home">⬅ 回太空基地</button>';
  API.h(html);
  $('mn-bank').onclick=bank;$('mn-shop').onclick=shopHub;$('mn-rocket').onclick=rocket;$('mn-home').onclick=API.base;}
function shopProg(){return ['e','m','h'].map(function(l){var x=window.ZYP.peek('money:shop:'+l);return LV[l].icon+(x.stars?'🌟×'+x.stars:'');}).join('　');}
function rocketProg(){var m=M();if(!m.goal||m.goal.bought)return '還沒有設定目標';var p=pct(m);return esc(m.goal.emoji+' '+m.goal.name)+'・'+p+'%';}
function pct(m){if(!m.goal||!m.goal.price)return 0;return Math.max(0,Math.min(100,Math.floor(m.jars.save/m.goal.price*100)));}

// ---------- 🏦 小銀行 ----------
function bank(){API.hud();var m=M();var w=weekOf(today());var a=appOf(w);var ents=weekEntries(w);
  var spent=ents.filter(function(x){return x.kind==='out';}).reduce(function(s,x){return s+x.amount;},0);
  var inc=ents.filter(function(x){return x.kind==='in';}).reduce(function(s,x){return s+x.amount;},0);
  var html=top('🏦 律恩小銀行')+dadNote()+jarHTML();
  html+='<div class="mn-acts"><button class="mn-act a-out" id="mn-out">➖<b>記一筆花錢</b></button><button class="mn-act a-in" id="mn-in">➕<b>記一筆收入</b></button>'+
    '<button class="mn-act a-none" id="mn-none">⭕<b>這週沒花錢</b></button><button class="mn-act a-chore" id="mn-chore">🧹<b>幫忙做事</b></button></div>';
  // 本週申請
  html+='<div class="card mn-apply"><h2>📒 帶帳本申請零用錢</h2><p class="muted" style="margin:0 0 6px">本週 '+weekLabel(w)+'：記了 '+ents.length+' 筆（花錢 '+spent+' 元・收入 '+inc+' 元）</p>';
  if(a&&a.status==='approved')html+='<div class="mn-ok">✅ 本週零用錢已經領到了：'+a.amount+' 元'+(a.interest?'＋爸爸利息 '+a.interest+' 元':'')+'</div>';
  else if(a&&a.status==='pending')html+='<div class="mn-wait">⏳ 已經申請了，等爸爸確認</div><button class="btn blue" id="mn-confirm">👨‍👦 爸爸確認並發零用錢</button>';
  else{
    if(a&&a.status==='rejected')html+='<div class="mn-bad">爸爸把上一次的申請退回了，記好帳可以再申請。</div>';
    if(ents.length)html+='<button class="btn" id="mn-apply">📒 帶帳本申請零用錢</button>';
    else html+='<button class="btn" disabled style="opacity:.5">📒 帶帳本申請零用錢</button><p class="mn-hint">🔒 這週還沒有記帳。先「記一筆」，或按「這週沒花錢」，就可以申請囉！</p>';
  }
  var olds=m.apps.filter(function(x){return x.status==='pending'&&x.week!==w;});
  olds.forEach(function(x){html+='<div class="mn-wait">⏳ '+weekLabel(x.week)+' 那週的申請還在等爸爸確認</div><button class="btn blue mn-confirm-old" data-app="'+x.id+'">👨‍👦 爸爸確認 '+weekLabel(x.week)+'</button>';});
  html+='</div>';
  html+='<div class="mn-acts two"><button class="mn-act a-wd" id="mn-wd">🐷<b>從存錢罐領錢</b><small>要請爸爸輸入密碼</small></button><button class="mn-act a-mv" id="mn-mv">🔁<b>把錢搬到別的罐子</b></button></div>';
  html+=chartHTML();
  var list=m.tx.slice().reverse();
  html+='<div class="card"><h2>📖 帳本紀錄</h2>'+(list.length?'<ul class="list mn-tx">'+list.slice(0,40).map(txLine).join('')+'</ul>'+(list.length>40?'<p class="muted">只顯示最近 40 筆</p>':''):'<p class="muted">還沒有紀錄</p>')+'</div>';
  var ch=m.chores.slice().reverse().slice(0,8);
  if(ch.length)html+='<div class="card"><h2>🧹 幫忙做事紀錄</h2><ul class="list">'+ch.map(function(c){return '<li><div>'+esc(c.icon+' '+c.name)+'<div class="muted">'+dateLabel(c.date)+'</div></div><b>'+(c.status==='pending'?'⏳ 等爸爸確認':c.status==='approved'?'✅ +'+c.amount+' 元':'✖ 沒有通過')+'</b></li>';}).join('')+'</ul></div>';
  html+='<button class="btn ghost" id="mn-hub">⬅ 回理財王國</button>';
  API.h(html);
  $('mn-back').onclick=hub;$('mn-hub').onclick=hub;
  $('mn-out').onclick=function(){entryForm('out');};$('mn-in').onclick=function(){entryForm('in');};
  $('mn-none').onclick=noneEntry;$('mn-chore').onclick=choreForm;$('mn-wd').onclick=withdrawForm;$('mn-mv').onclick=moveForm;
  var ap=$('mn-apply');if(ap)ap.onclick=applyPage;
  var cf=$('mn-confirm');if(cf)cf.onclick=function(){confirmApp(a.id);};
  document.querySelectorAll('.mn-confirm-old').forEach(function(b){b.onclick=function(){confirmApp(+b.getAttribute('data-app'));};});
  document.querySelectorAll('[data-del]').forEach(function(b){b.onclick=function(){delTx(+b.getAttribute('data-del'));};});
}
function delTx(id){var m=M();var x=m.tx.filter(function(t){return t.id===id;})[0];if(!x||!x.byKid)return;
  if(!confirm('要刪除這一筆「'+(x.item||KIND[x.kind])+'」嗎？'))return;
  if(x.kind==='out')m.jars[x.jar]+=x.amount;else if(x.kind==='in')m.jars[x.jar]-=x.amount;
  m.tx=m.tx.filter(function(t){return t.id!==id;});save();API.toast('已刪除');bank();}
function noneEntry(){var w=weekOf(today());var ents=weekEntries(w);
  if(ents.some(function(x){return x.kind==='none';})){API.toast('這週已經寫過「這週沒花錢」了');return;}
  if(ents.some(function(x){return x.kind==='out';})){API.toast('這週已經有花錢的紀錄囉');return;}
  txAdd({kind:'none',amount:0,item:'這週沒花錢',byKid:true});save();API.toast('⭕ 記好了：這週沒花錢');bank();}

// 數字鍵盤
function padHTML(id){return '<div class="mn-pad" id="'+id+'">'+['1','2','3','4','5','6','7','8','9','清除','0','⌫'].map(function(k){return '<button data-k="'+k+'" class="'+(k==='清除'||k==='⌫'?'fn':'')+'">'+k+'</button>';}).join('')+'</div>';}
function bindPad(id,get,set){$(id).querySelectorAll('[data-k]').forEach(function(b){b.onclick=function(){var k=b.getAttribute('data-k');var v=get();
  if(k==='清除')v='';else if(k==='⌫')v=v.slice(0,-1);else if(v.length<4)v=(v+k).replace(/^0+(?=\d)/,'');set(v);};});}

var F=null;
function entryForm(dir){F={dir:dir,cat:null,amt:'',jar:dir==='out'?'spend':'spend',date:today()};drawEntry();}
function drawEntry(){var m=M();var out=F.dir==='out';
  var html=top(out?'➖ 記一筆花錢':'➕ 記一筆收入','mn-bc')+dadNote();
  html+='<div class="card"><h2>1. '+(out?'買了什麼？花在哪裡？':'錢是怎麼來的？')+'</h2><div class="mn-cats">'+CATS[F.dir].map(function(c){return '<button class="mn-cat'+(F.cat===c.id?' on':'')+'" data-cat="'+c.id+'"><span>'+c.icon+'</span>'+c.name+'</button>';}).join('')+'</div>'+
    '<input class="mn-input" id="mn-item" maxlength="20" placeholder="寫下名稱（可以不寫）" value="'+esc(F.item||'')+'"></div>';
  html+='<div class="card"><h2>2. '+(out?'從哪個罐子拿錢？':'放進哪個罐子？')+'</h2><div class="mn-jpick">'+['spend','save','share'].map(function(j){return '<button class="mn-jp'+(F.jar===j?' on':'')+'" data-jar="'+j+'">'+JARS[j].icon+' '+JARS[j].name+'罐<br><small>'+m.jars[j]+' 元</small></button>';}).join('')+'</div>'+
    (out&&F.jar==='save'?'<p class="mn-hint">🐷 從存錢罐拿錢，要請爸爸輸入密碼。</p>':'')+'</div>';
  html+='<div class="card"><h2>3. 幾元？</h2><div class="mn-amt" id="mn-amt">'+(F.amt||'0')+'<small> 元</small></div>'+padHTML('mn-pad')+'</div>';
  html+='<div class="card"><h2>4. 哪一天？</h2><input type="date" class="mn-input" id="mn-date" value="'+F.date+'" max="'+today()+'" min="'+addDays(today(),-60)+'"></div>';
  html+='<div class="feedback" id="mn-fb"></div><button class="btn green" id="mn-save">✅ 記下來</button><button class="btn ghost" id="mn-cancel">取消</button>';
  API.h(html);
  function keep(){var it=$('mn-item');if(it)F.item=it.value;var d=$('mn-date');if(d&&d.value)F.date=d.value;}
  $('mn-bc').onclick=bank;$('mn-cancel').onclick=bank;
  document.querySelectorAll('[data-cat]').forEach(function(b){b.onclick=function(){keep();F.cat=b.getAttribute('data-cat');drawEntry();};});
  document.querySelectorAll('[data-jar]').forEach(function(b){b.onclick=function(){keep();F.jar=b.getAttribute('data-jar');drawEntry();};});
  bindPad('mn-pad',function(){return F.amt;},function(v){F.amt=v;$('mn-amt').innerHTML=(v||'0')+'<small> 元</small>';});
  $('mn-save').onclick=function(){keep();saveEntry();};}
function fb(msg){var f=$('mn-fb');if(f){f.className='feedback bad';f.textContent=msg;}}
function saveEntry(){var m=M();var amt=parseInt(F.amt,10);
  if(!F.cat){fb('先選一個類別喔');return;}
  if(!(amt>0)){fb('請輸入金額');return;}
  if(!/^\d{4}-\d{2}-\d{2}$/.test(F.date)||F.date>today()){fb('日期不對');return;}
  var c=catOf(F.dir,F.cat);var item=(F.item||'').trim()||c.name;
  var out=F.dir==='out';
  if(out&&amt>m.jars[F.jar]){fb(JARS[F.jar].name+'罐只有 '+m.jars[F.jar]+' 元，不夠 '+amt+' 元喔');return;}
  var w=weekOf(F.date);
  var doIt=function(){
    if(out&&amt>m.jars[F.jar]){fb('罐子裡的錢不夠');return;}
    if(out){m.jars[F.jar]-=amt;m.tx=m.tx.filter(function(x){return !(x.kind==='none'&&x.week===w);});}
    else m.jars[F.jar]+=amt;
    txAdd({kind:out?'out':'in',dir:F.dir,cat:F.cat,jar:F.jar,amount:amt,item:item,date:F.date,byKid:true,dadOk:out&&F.jar==='save'});
    save();API.toast('✅ 記好了：'+item+' '+amt+' 元');bank();};
  if(out&&F.jar==='save')pin('從存錢罐拿錢：'+item+' '+amt+' 元',doIt);else doIt();}

function applyPage(){var m=M();var w=weekOf(today());if(!canApply(w)){bank();return;}
  var ents=weekEntries(w);var c=m.cfg;var sp=splitOf(c.weekly);var it=interestOf(m.jars.save);
  var spent=ents.filter(function(x){return x.kind==='out';}).reduce(function(s,x){return s+x.amount;},0);
  var inc=ents.filter(function(x){return x.kind==='in';}).reduce(function(s,x){return s+x.amount;},0);
  var html=top('📒 帶帳本申請零用錢','mn-bc')+'<div class="card"><h2>本週帳本 '+weekLabel(w)+'</h2><ul class="list mn-tx">'+ents.slice().reverse().map(txLine).join('')+'</ul>'+
    '<p>這週一共花了 <b>'+spent+'</b> 元，收入 <b>'+inc+'</b> 元。</p></div>';
  html+='<div class="card mn-sum"><h2>💰 這週可以領</h2><div class="mn-sumrow"><span>零用錢</span><b>'+c.weekly+' 元</b></div>'+
    '<div class="mn-split">'+['spend','save','share'].map(function(j){return '<div>'+JARS[j].icon+' '+JARS[j].name+'罐<br><b>'+sp[j]+' 元</b></div>';}).join('')+'</div>'+
    '<div class="mn-sumrow"><span>✨ 爸爸利息 '+c.rate+'%（存錢罐現在 '+m.jars.save+' 元）</span><b>'+it+' 元</b></div>'+
    '<p class="muted" style="font-size:14px">利息四捨五入到整數元；存錢罐有錢時最少 1 元。爸爸確認時，會用當時存錢罐的金額再算一次。</p>'+
    '<div class="mn-sumrow big"><span>合計</span><b>'+(c.weekly+it)+' 元</b></div></div>';
  html+='<button class="btn" id="mn-send">🙋 我要申請！</button><button class="btn ghost" id="mn-cancel">⬅ 回小銀行</button>';
  API.h(html);
  document.querySelectorAll('[data-del]').forEach(function(b){b.style.display='none';});
  $('mn-bc').onclick=bank;$('mn-cancel').onclick=bank;
  $('mn-send').onclick=function(){var a=applyWeek(w);if(a)API.toast('⏳ 申請好了，請爸爸確認');bank();};}
function confirmApp(id){var m=M();var a=m.apps.filter(function(x){return x.id===id;})[0];if(!a||a.status!=='pending'){bank();return;}
  var ents=m.tx.filter(function(x){return x.week===a.week&&(x.kind==='out'||x.kind==='in'||x.kind==='none');});
  var c=m.cfg,sp=splitOf(c.weekly),it=interestOf(m.jars.save);
  var html=top('👨‍👦 爸爸確認零用錢','mn-bc')+dadNote()+'<div class="card"><h2>申請的那一週：'+weekLabel(a.week)+'</h2><ul class="list mn-tx">'+ents.slice().reverse().map(txLine).join('')+'</ul></div>'+
    '<div class="card mn-sum"><div class="mn-sumrow"><span>零用錢 '+c.weekly+' 元</span><b>🛍️ '+sp.spend+'・🐷 '+sp.save+'・🎁 '+sp.share+'</b></div><div class="mn-sumrow"><span>✨ 爸爸利息 '+c.rate+'%</span><b>'+it+' 元</b></div><div class="mn-sumrow big"><span>合計入帳</span><b>'+(c.weekly+it)+' 元</b></div></div>'+
    '<button class="btn green" id="mn-ok">🔑 爸爸確認，發零用錢</button><button class="btn ghost" id="mn-rej" style="color:#ff9aa8">退回申請</button><button class="btn ghost" id="mn-cancel">⬅ 回小銀行</button>';
  API.h(html);document.querySelectorAll('[data-del]').forEach(function(b){b.style.display='none';});
  $('mn-bc').onclick=bank;$('mn-cancel').onclick=bank;
  $('mn-ok').onclick=function(){pin('發零用錢給律恩',function(){var r=approveApp(id);if(r)API.toast('💰 已入帳：零用錢 '+r.amount+' 元'+(r.interest?'＋利息 '+r.interest+' 元':''));bank();});};
  $('mn-rej').onclick=function(){pin('退回這次申請',function(){rejectApp(id);API.toast('已退回');bank();});};}

function withdrawForm(){F={amt:''};var m=M();
  var html=top('🐷 從存錢罐領錢','mn-bc')+dadNote()+'<div class="card center"><p>存錢罐現在有 <b>'+m.jars.save+'</b> 元</p><div class="mn-amt" id="mn-amt">0<small> 元</small></div>'+padHTML('mn-pad')+
    '<p class="mn-hint">領錢要請爸爸輸入密碼。領了錢，存錢目標火箭的「等待挑戰」會重新開始算。</p><div class="feedback" id="mn-fb"></div></div>'+
    '<button class="btn blue" id="mn-wdok">🔑 請爸爸確認領錢</button><button class="btn ghost" id="mn-cancel">取消</button>';
  API.h(html);$('mn-bc').onclick=bank;$('mn-cancel').onclick=bank;
  bindPad('mn-pad',function(){return F.amt;},function(v){F.amt=v;$('mn-amt').innerHTML=(v||'0')+'<small> 元</small>';});
  $('mn-wdok').onclick=function(){var amt=parseInt(F.amt,10);var mm=M();if(!(amt>0)){fb('請輸入金額');return;}if(amt>mm.jars.save){fb('存錢罐只有 '+mm.jars.save+' 元');return;}
    pin('從存錢罐領 '+amt+' 元',function(){var m2=M();if(amt>m2.jars.save){bank();return;}m2.jars.save-=amt;txAdd({kind:'withdraw',jar:'save',amount:amt,item:'從存錢罐領錢'});
      if(m2.goal&&!m2.goal.bought)m2.goal.waitFrom=weekOf(today());save();API.toast('🐷 已領出 '+amt+' 元');bank();});};}

function moveForm(){F={amt:'',from:'spend',to:'save'};drawMove();}
function drawMove(){var m=M();
  var html=top('🔁 把錢搬到別的罐子','mn-bc')+dadNote()+'<div class="card"><h2>從哪個罐子？</h2><div class="mn-jpick">'+['spend','save','share'].map(function(j){return '<button class="mn-jp'+(F.from===j?' on':'')+'" data-from="'+j+'">'+JARS[j].icon+' '+JARS[j].name+'罐<br><small>'+m.jars[j]+' 元</small></button>';}).join('')+'</div>'+
    '<h2>搬到哪個罐子？</h2><div class="mn-jpick">'+['spend','save','share'].map(function(j){return '<button class="mn-jp'+(F.to===j?' on':'')+'" data-to="'+j+'">'+JARS[j].icon+' '+JARS[j].name+'罐<br><small>'+m.jars[j]+' 元</small></button>';}).join('')+'</div>'+
    '<div class="mn-amt" id="mn-amt">'+(F.amt||'0')+'<small> 元</small></div>'+padHTML('mn-pad')+(F.from==='save'?'<p class="mn-hint">🐷 從存錢罐搬錢，要請爸爸輸入密碼。</p>':'')+'<div class="feedback" id="mn-fb"></div></div>'+
    '<button class="btn green" id="mn-mvok">✅ 搬過去</button><button class="btn ghost" id="mn-cancel">取消</button>';
  API.h(html);$('mn-bc').onclick=bank;$('mn-cancel').onclick=bank;
  document.querySelectorAll('[data-from]').forEach(function(b){b.onclick=function(){F.from=b.getAttribute('data-from');drawMove();};});
  document.querySelectorAll('[data-to]').forEach(function(b){b.onclick=function(){F.to=b.getAttribute('data-to');drawMove();};});
  bindPad('mn-pad',function(){return F.amt;},function(v){F.amt=v;$('mn-amt').innerHTML=(v||'0')+'<small> 元</small>';});
  $('mn-mvok').onclick=function(){var amt=parseInt(F.amt,10);var mm=M();
    if(F.from===F.to){fb('要選兩個不同的罐子');return;}if(!(amt>0)){fb('請輸入金額');return;}if(amt>mm.jars[F.from]){fb(JARS[F.from].name+'罐只有 '+mm.jars[F.from]+' 元');return;}
    var go=function(){var m2=M();if(amt>m2.jars[F.from]){bank();return;}m2.jars[F.from]-=amt;m2.jars[F.to]+=amt;
      txAdd({kind:'move',jar:F.from,to:F.to,amount:amt,item:'從'+JARS[F.from].name+'罐搬到'+JARS[F.to].name+'罐',byKid:false});
      if(F.from==='save'&&m2.goal&&!m2.goal.bought)m2.goal.waitFrom=weekOf(today());
      save();API.toast('🔁 搬好了');bank();};
    if(F.from==='save')pin('從存錢罐搬出 '+amt+' 元',go);else go();};}

var CHORES=[{name:'整理玩具',icon:'🧸'},{name:'洗碗',icon:'🍽️'},{name:'摺衣服',icon:'👕'},{name:'倒垃圾',icon:'🗑️'},{name:'擦桌子',icon:'🧽'},{name:'其他幫忙',icon:'💪'}];
function choreForm(){F={chore:null};drawChore();}
function drawChore(){var m=M();
  var html=top('🧹 幫忙做事','mn-bc')+dadNote()+'<div class="card"><h2>你幫忙做了什麼？</h2><div class="mn-cats">'+CHORES.map(function(c,i){return '<button class="mn-cat'+(F.chore===i?' on':'')+'" data-ch="'+i+'"><span>'+c.icon+'</span>'+c.name+'</button>';}).join('')+'</div>'+
    '<p class="muted">送出後要請爸爸確認，爸爸會決定給多少零用錢（放進花用罐）。</p></div><button class="btn green" id="mn-chok">🙋 告訴爸爸</button><button class="btn ghost" id="mn-cancel">取消</button>';
  API.h(html);$('mn-bc').onclick=bank;$('mn-cancel').onclick=bank;
  document.querySelectorAll('[data-ch]').forEach(function(b){b.onclick=function(){F.chore=+b.getAttribute('data-ch');drawChore();};});
  $('mn-chok').onclick=function(){if(F.chore===null){API.toast('先選一件事喔');return;}var c=CHORES[F.chore];M().chores.push({id:nid(),name:c.name,icon:c.icon,date:today(),status:'pending'});save();API.toast('⏳ 已告訴爸爸，等爸爸確認');bank();};}

function chartHTML(){var m=M();var w0=weekOf(today());var ws=[];for(var i=5;i>=0;i--)ws.push(addDays(w0,-7*i));
  var data=ws.map(function(w){var t=m.tx.filter(function(x){return x.week===w;});
    return {w:w,out:t.filter(function(x){return x.kind==='out';}).reduce(function(s,x){return s+x.amount;},0),
      inn:t.filter(function(x){return x.kind==='in'||x.kind==='allowance'||x.kind==='interest'||x.kind==='chore'||x.kind==='bonus';}).reduce(function(s,x){return s+x.amount;},0)};});
  var mx=Math.max(10,Math.max.apply(null,data.map(function(d){return Math.max(d.out,d.inn);})));
  return '<div class="card"><h2>📊 每週收入和花錢</h2><div class="mn-chart">'+data.map(function(d){return '<div class="mn-cw"><div class="mn-bars"><div class="mn-bar in" style="height:'+Math.round(d.inn/mx*100)+'%"><small>'+(d.inn||'')+'</small></div><div class="mn-bar out" style="height:'+Math.round(d.out/mx*100)+'%"><small>'+(d.out||'')+'</small></div></div><div class="mn-cl">'+md(d.w)+'</div></div>';}).join('')+'</div><div class="mn-legend"><span><i class="in"></i>收入（零用錢、利息、幫忙…）</span><span><i class="out"></i>花錢</span></div></div>';}

// ---------- 🚀 存錢目標火箭 ----------
var GOALS=[{name:'玩具車',emoji:'🚗',price:150},{name:'故事書',emoji:'📚',price:120},{name:'恐龍模型',emoji:'🦖',price:200},{name:'樂高積木',emoji:'🧱',price:300},{name:'遙控車',emoji:'🏎️',price:500},{name:'腳踏車',emoji:'🚲',price:2000}];
function waitInfo(){var m=M();var g=m.goal;if(!g)return null;var from=g.waitFrom||g.startWeek;var n=Math.max(0,weeksBetween(from,weekOf(today())));
  return {weeks:n,need:m.cfg.waitWeeks,ready:n>=m.cfg.waitWeeks&&!g.bought,from:from};}
function rocket(){API.hud();var m=M();var g=m.goal;
  var html=top('🚀 存錢目標火箭')+dadNote();
  if(!g||g.bought){
    if(g&&g.bought)html+='<div class="card center mn-cele">🎉<h2>恭喜！你存到了 '+esc(g.emoji+' '+g.name)+'！</h2></div>';
    html+='<div class="card"><h2>🎯 選一個存錢目標</h2><div class="mn-cats">'+GOALS.map(function(x,i){return '<button class="mn-cat" data-goal="'+i+'"><span>'+x.emoji+'</span>'+x.name+'<small>'+x.price+' 元</small></button>';}).join('')+'</div>'+
      '<h3>或自己寫一個</h3><div class="mn-custom"><input class="mn-input" id="mn-gemoji" maxlength="4" placeholder="🚀" value="⭐"><input class="mn-input" id="mn-gname" maxlength="12" placeholder="想買的東西"><input class="mn-input" id="mn-gprice" type="number" inputmode="numeric" min="1" max="99999" placeholder="幾元"></div>'+
      '<div class="feedback" id="mn-fb"></div><button class="btn green" id="mn-gset">🚀 設定這個目標</button></div>';
    if(m.bought.length)html+='<div class="card"><h2>🏆 已經買到的</h2><ul class="list">'+m.bought.slice().reverse().map(function(b){return '<li><div>'+esc(b.emoji+' '+b.name)+'</div><b>'+b.price+' 元・'+dateLabel(b.date)+'</b></li>';}).join('')+'</ul></div>';
  }else{
    var p=pct(m);var wi=waitInfo();var reached=m.jars.save>=g.price;
    html+='<div class="card mn-rocketcard"><div class="mn-gname">'+esc(g.emoji+' '+g.name)+'　<b>'+g.price+' 元</b></div>'+
      '<div class="mn-sky"><div class="mn-goalstar">'+esc(g.emoji)+'</div><div class="mn-track"><i style="height:'+p+'%"></i></div><div class="mn-fly" style="bottom:calc('+p+'% - 4px)">🚀</div><div class="mn-pct">'+p+'%</div></div>'+
      '<div class="center">🐷 存錢罐 <b>'+m.jars.save+'</b> 元'+(reached?'':'・還差 <b>'+(g.price-m.jars.save)+'</b> 元')+'</div></div>';
    if(reached)html+='<div class="card center mn-cele">🎉<h2>達成目標！存錢罐的錢夠買 '+esc(g.name)+' 了！</h2><button class="btn green" id="mn-buy">🔑 請爸爸確認購買（扣 '+g.price+' 元）</button></div>';
    html+='<div class="card"><h2>⏳ 等待挑戰</h2><p>連續 <b>'+m.cfg.waitWeeks+'</b> 週沒有從存錢罐領錢，爸爸就送 <b>'+m.cfg.waitBonus+'</b> 元等待獎勵。</p>'+
      '<div class="mn-waitbar"><i style="width:'+Math.min(100,Math.round(wi.weeks/Math.max(1,wi.need)*100))+'%"></i></div><p>已經等了 <b>'+wi.weeks+'</b> / '+wi.need+' 週（從 '+md(wi.from)+' 那週開始算）</p>'+
      (wi.ready?'<button class="btn" id="mn-bonus">🔑 請爸爸給等待獎勵 '+m.cfg.waitBonus+' 元</button>':'<p class="muted">再等 '+Math.max(0,wi.need-wi.weeks)+' 週</p>')+'</div>';
    html+='<button class="btn ghost" id="mn-gchange">🔄 換一個目標</button>';
  }
  html+='<button class="btn ghost" id="mn-hub">⬅ 回理財王國</button>';
  API.h(html);
  $('mn-back').onclick=hub;$('mn-hub').onclick=hub;
  function setGoal(name,emoji,price){var m2=M();m2.goal={name:name,emoji:emoji||'⭐',price:price,startWeek:weekOf(today()),waitFrom:weekOf(today()),bought:false,t:new Date().toISOString()};save();API.toast('🚀 目標設定好了');rocket();}
  document.querySelectorAll('[data-goal]').forEach(function(b){b.onclick=function(){var x=GOALS[+b.getAttribute('data-goal')];setGoal(x.name,x.emoji,x.price);};});
  var gs=$('mn-gset');if(gs)gs.onclick=function(){var n=$('mn-gname').value.trim(),e=$('mn-gemoji').value.trim(),p=parseInt($('mn-gprice').value,10);if(!n){fb('請寫下想買的東西');return;}if(!(p>0)||p>99999){fb('請輸入價格');return;}setGoal(n,e,p);};
  var gc=$('mn-gchange');if(gc)gc.onclick=function(){if(!confirm('要換一個目標嗎？存錢罐的錢不會變。'))return;M().goal=null;save();rocket();};
  var bn=$('mn-bonus');if(bn)bn.onclick=function(){pin('給等待獎勵',function(){var m2=M();var w2=waitInfo();if(!m2.goal||!w2.ready){rocket();return;}var amt=m2.cfg.waitBonus;m2.jars.save+=amt;txAdd({kind:'bonus',jar:'save',amount:amt,item:'等待獎勵（'+w2.need+' 週沒領錢）'});m2.goal.waitFrom=weekOf(today());save();API.toast('⏳ 等待獎勵 '+amt+' 元放進存錢罐');rocket();});};
  var by=$('mn-buy');if(by)by.onclick=function(){pin('確認購買存錢目標',function(){var m2=M();var gg=m2.goal;if(!gg||gg.bought||m2.jars.save<gg.price){rocket();return;}m2.jars.save-=gg.price;txAdd({kind:'buy',jar:'save',amount:gg.price,item:'買下目標：'+gg.name});gg.bought=true;gg.boughtDate=today();
    m2.bought.push({name:gg.name,emoji:gg.emoji,price:gg.price,date:today()});save();rocket();});};}

// ---------- 🛒 文具店購物挑戰 ----------
var LV={e:{id:'e',name:'簡單',icon:'🟢',budget:20,desc:'預算 20 元以內，挑東西買，不能超過預算'},m:{id:'m',name:'有點難',icon:'🟡',budget:50,desc:'預算 50 元以內，比較兩家店，選比較便宜的'},h:{id:'h',name:'挑戰',icon:'🔴',budget:100,desc:'預算 100 元以內，照清單買、算找零、用最少的錢付錢'}};
var ITEMS=[{id:'pencil',name:'鉛筆',emoji:'✏️',price:10},{id:'eraser',name:'橡皮擦',emoji:'🧽',price:8},{id:'ruler',name:'直尺',emoji:'📏',price:15},{id:'glue',name:'口紅膠',emoji:'🧴',price:20},{id:'notebook',name:'筆記本',emoji:'📓',price:25},{id:'crayon',name:'彩色筆',emoji:'🖍️',price:35},{id:'scissors',name:'剪刀',emoji:'✂️',price:30},{id:'pen',name:'原子筆',emoji:'🖊️',price:12},{id:'sharpener',name:'削鉛筆機',emoji:'🔪',price:40},{id:'folder',name:'資料夾',emoji:'📁',price:18},{id:'sticker',name:'貼紙',emoji:'🌟',price:5},{id:'clip',name:'迴紋針',emoji:'📎',price:6}];
function itemOf(id){return ITEMS.filter(function(x){return x.id===id;})[0];}
function ri(a,b){return a+Math.floor(Math.random()*(b-a+1));}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
var DENOMS=[100,50,10,5,1];
function minCoins(n){var c=0;DENOMS.forEach(function(d){c+=Math.floor(n/d);n%=d;});return c;}
function coinCount(sel){return DENOMS.reduce(function(s,d){return s+(sel[d]||0);},0);}
function coinSum(sel){return DENOMS.reduce(function(s,d){return s+d*(sel[d]||0);},0);}
function coinText(sel){var p=DENOMS.filter(function(d){return sel[d];}).map(function(d){return d+' 元×'+sel[d];});return p.length?p.join('、'):'沒有付錢';}

function moneySVG(d){ // 示意用的錢幣／紙鈔圖（不是真實圖樣）
  if(d===100)return '<svg viewBox="0 0 120 60" class="mn-bill" aria-label="100 元紙鈔"><rect x="1" y="1" width="118" height="58" rx="5" fill="#d94848" stroke="#8f1d1d" stroke-width="2"/><rect x="7" y="7" width="106" height="46" rx="3" fill="none" stroke="#ffc9c9" stroke-width="1.5"/><circle cx="60" cy="30" r="17" fill="#f3b0b0"/><text x="60" y="38" text-anchor="middle" font-size="22" font-weight="900" fill="#7a1414">100</text><text x="16" y="20" font-size="10" fill="#ffe3e3">100</text><text x="104" y="50" font-size="10" fill="#ffe3e3" text-anchor="end">100</text><text x="60" y="55" text-anchor="middle" font-size="7" fill="#ffe3e3">示意圖</text></svg>';
  var col={1:{a:'#c98b5a',b:'#8d5a33',t:'#4a2c14'},5:{a:'#dfe3e8',b:'#9aa3ad',t:'#333a42'},10:{a:'#e6e9ee',b:'#a7b0ba',t:'#333a42'},50:{a:'#f2cf5b',b:'#b8902a',t:'#5a4308'}}[d];
  var r={1:22,5:24,10:27,50:29}[d];
  return '<svg viewBox="0 0 64 64" class="mn-coin" aria-label="'+d+' 元硬幣"><circle cx="32" cy="32" r="'+r+'" fill="'+col.b+'"/><circle cx="32" cy="32" r="'+(r-3)+'" fill="'+col.a+'"/><circle cx="32" cy="32" r="'+(r-6)+'" fill="none" stroke="'+col.b+'" stroke-width="1"/><text x="32" y="'+(d>=5?36:38)+'" text-anchor="middle" font-size="'+(d>=5?20:22)+'" font-weight="900" fill="'+col.t+'">'+d+'</text><text x="32" y="48" text-anchor="middle" font-size="8" fill="'+col.t+'">元</text></svg>';}

function makeRound(lv,i){var q={lv:lv};
  if(lv==='e'){
    var pool=ITEMS.filter(function(x){return x.price<=20;});var its=shuffle(pool).slice(0,4);
    q.type=i<6?'budget':'total';q.items=its;q.budget=ri(12,20);
    if(q.type==='total')q.items=shuffle(ITEMS.filter(function(x){return x.price<=20;})).slice(0,ri(2,3));
    if(q.type==='budget'){ // 確保至少有一種買法不超過預算，且至少有一種會超過
      var ok=false;for(var t=0;t<40&&!ok;t++){its=shuffle(pool).slice(0,4);q.items=its;var mn=Math.min.apply(null,its.map(function(x){return x.price;}));var sum=its.reduce(function(s,x){return s+x.price;},0);ok=mn<=q.budget&&sum>q.budget;}
    }
    return q;}
  if(lv==='m'){
    q.type=i<5?'compare':'twoshop';var it=ITEMS[ri(0,ITEMS.length-1)];q.item=it;
    var pa=it.price+ri(-3,5),pb;do{pb=it.price+ri(-3,5);}while(pb===pa||(q.type==='twoshop'&&Math.min(pa,pb)>50));
    pa=Math.max(2,pa);pb=Math.max(2,pb);if(pa===pb)pb++;
    q.a=pa;q.b=pb;q.budget=50;return q;}
  // 挑戰
  q.type=i<4?'list':i<7?'change':'pay';q.budget=100;
  if(q.type==='list'){var ls=shuffle(ITEMS).slice(0,5);q.items=ls;var k=ri(2,3);var need=shuffle(ls).slice(0,k);var tot=need.reduce(function(s,x){return s+x.price;},0);
    while(tot>100){need.pop();tot=need.reduce(function(s,x){return s+x.price;},0);}q.need=need.map(function(x){return x.id;});q.total=tot;return q;}
  if(q.type==='change'){var its2=shuffle(ITEMS).slice(0,ri(2,3));var t2=its2.reduce(function(s,x){return s+x.price;},0);while(t2>=100){its2.pop();t2=its2.reduce(function(s,x){return s+x.price;},0);}
    q.items=its2;q.total=t2;q.paid=t2>50&&Math.random()<0.5?100:100;q.change=q.paid-t2;return q;}
  var amt=ri(1,99);q.amount=amt;q.min=minCoins(amt);return q;}

function shopHub(){G=null;API.hud();
  var html=top('🛒 文具店購物挑戰')+'<p class="sub">用預算買文具，學會算錢、比價和找零。每回 10 題。</p><div class="mn-modes">'+
    ['e','m','h'].map(function(l){var x=window.ZYP.peek('money:shop:'+l);return '<button class="mn-mode mm-'+l+'" data-lv="'+l+'"><div class="mn-micon">'+LV[l].icon+'</div><b>'+LV[l].name+'</b><div class="mn-mdesc">'+LV[l].desc+'</div><div class="mn-mprog">'+(x.stars?'🌟×'+x.stars+'・':'')+'闖關 '+x.runs+'/3</div></button>';}).join('')+'</div>'+
    '<div class="card"><h2>🪙 認識錢幣</h2><div class="mn-coins show">'+[1,5,10,50,100].map(function(d){return '<div class="mn-coinbox">'+moneySVG(d)+'<small>'+d+' 元</small></div>';}).join('')+'</div><p class="muted" style="font-size:14px">圖是示意圖，顏色和大小只用來分辨。</p></div>'+
    '<button class="btn ghost" id="mn-hub">⬅ 回理財王國</button>';
  API.h(html);$('mn-back').onclick=hub;$('mn-hub').onclick=hub;
  document.querySelectorAll('[data-lv]').forEach(function(b){b.onclick=function(){startShop(b.getAttribute('data-lv'));};});}
function startShop(lv){G={lv:lv,qs:[],idx:0,first:0,base:10,wrong:[],cur:null,over:false};for(var i=0;i<10;i++)G.qs.push({q:makeRound(lv,i),retried:false});askShop();}
function topShop(){return '<div class="mn-top"><button class="mn-x" id="mn-quit">✖</button><div class="mn-name">🛒 '+LV[G.lv].icon+' '+LV[G.lv].name+'</div><div class="mn-prog">第 '+Math.min(G.idx+1,G.qs.length)+' / '+G.qs.length+' 題</div></div>';}
function itemBtn(x,price,attr){return '<button class="mn-item" '+attr+'><span class="mn-ie">'+x.emoji+'</span><b>'+x.name+'</b><span class="mn-ip">'+price+' 元</span></button>';}
function askShop(){var it=G.qs[G.idx];var q=it.q;G.cur={answered:false,sel:{},cart:[],shop:null,amt:'',coins:{}};API.hud();
  var html=topShop()+(it.retried?'<div class="mn-retry">🔁 這題再試一次</div>':'');
  if(q.type==='budget'){html+='<div class="card mn-q"><div class="mn-budget">💰 預算 <b>'+q.budget+'</b> 元</div><p class="mn-qt">點選想買的東西（可以買好幾樣），總共不能超過預算，買好按「結帳」。</p><div class="mn-items">'+q.items.map(function(x){return itemBtn(x,x.price,'data-item="'+x.id+'"');}).join('')+'</div><div class="mn-cart" id="mn-cart"></div><button class="btn green" id="mn-submit">🧾 結帳</button></div>';}
  else if(q.type==='total'){html+='<div class="card mn-q"><p class="mn-qt">買這些東西，一共要幾元？</p><div class="mn-items static">'+q.items.slice(0,3).map(function(x){return '<div class="mn-item">'+'<span class="mn-ie">'+x.emoji+'</span><b>'+x.name+'</b><span class="mn-ip">'+x.price+' 元</span></div>';}).join('')+'</div><div class="mn-amt" id="mn-amt">0<small> 元</small></div>'+padHTML('mn-pad')+'<button class="btn green" id="mn-submit">✅ 確定</button></div>';
    }
  else if(q.type==='compare'){html+='<div class="card mn-q"><p class="mn-qt">'+q.item.emoji+' '+q.item.name+'，哪一家店比較便宜？</p><div class="mn-shops"><button class="mn-shop" data-shop="a"><b>🏪 甲店</b><span>'+q.a+' 元</span></button><button class="mn-shop" data-shop="b"><b>🏪 乙店</b><span>'+q.b+' 元</span></button></div></div>';}
  else if(q.type==='twoshop'){html+='<div class="card mn-q"><div class="mn-budget">💰 預算 <b>50</b> 元</div><p class="mn-qt">要買 '+q.item.emoji+' '+q.item.name+'。先選比較便宜的店，再算「可以找回幾元」。</p><div class="mn-shops"><button class="mn-shop" data-shop="a"><b>🏪 甲店</b><span>'+q.a+' 元</span></button><button class="mn-shop" data-shop="b"><b>🏪 乙店</b><span>'+q.b+' 元</span></button></div><p class="mn-qt">付 50 元，可以找回幾元？</p><div class="mn-amt" id="mn-amt">0<small> 元</small></div>'+padHTML('mn-pad')+'<button class="btn green" id="mn-submit">✅ 確定</button></div>';}
  else if(q.type==='list'){html+='<div class="card mn-q"><div class="mn-budget">💰 預算 <b>100</b> 元</div><p class="mn-qt">購物清單：'+q.need.map(function(id){var x=itemOf(id);return x.emoji+' '+x.name;}).join('、')+'。<br>只買清單上的東西，每樣買一個。</p><div class="mn-items">'+q.items.map(function(x){return itemBtn(x,x.price,'data-item="'+x.id+'"');}).join('')+'</div><div class="mn-cart" id="mn-cart"></div><button class="btn green" id="mn-submit">🧾 結帳</button></div>';}
  else if(q.type==='change'){html+='<div class="card mn-q"><p class="mn-qt">買 '+q.items.map(function(x){return x.emoji+x.name+'（'+x.price+' 元）';}).join('、')+'，一共 '+q.total+' 元。付 '+q.paid+' 元，應該找回幾元？</p><div class="mn-pay">'+moneySVG(q.paid)+'</div><div class="mn-amt" id="mn-amt">0<small> 元</small></div>'+padHTML('mn-pad')+'<button class="btn green" id="mn-submit">✅ 確定</button></div>';}
  else if(q.type==='pay'){html+='<div class="card mn-q"><p class="mn-qt">要付 <b class="mn-big">'+q.amount+'</b> 元。用<b>最少</b>的錢幣付錢，點錢幣放上去。</p><div class="mn-coins pick">'+[100,50,10,5,1].map(function(d){return '<button class="mn-coinbox" data-coin="'+d+'">'+moneySVG(d)+'<small>'+d+' 元</small></button>';}).join('')+'</div><div class="mn-cart" id="mn-cart"></div><button class="btn ghost mn-small" id="mn-coinclr">🧹 全部拿回來</button><button class="btn green" id="mn-submit">✅ 付好了</button></div>';}
  API.h(html);
  $('mn-quit').onclick=function(){if(confirm('要離開這一回嗎？'))shopHub();};
  document.querySelectorAll('[data-item]').forEach(function(b){b.onclick=function(){if(G.cur.answered)return;var id=b.getAttribute('data-item');var k=G.cur.cart.indexOf(id);if(k>=0)G.cur.cart.splice(k,1);else G.cur.cart.push(id);b.classList.toggle('on');drawCart();};});
  document.querySelectorAll('[data-shop]').forEach(function(b){b.onclick=function(){if(G.cur.answered)return;G.cur.shop=b.getAttribute('data-shop');document.querySelectorAll('[data-shop]').forEach(function(x){x.classList.toggle('on',x===b);});if(q.type==='compare')gradeShop();};});
  document.querySelectorAll('[data-coin]').forEach(function(b){b.onclick=function(){if(G.cur.answered)return;var d=+b.getAttribute('data-coin');G.cur.coins[d]=(G.cur.coins[d]||0)+1;drawCart();};});
  var cc=$('mn-coinclr');if(cc)cc.onclick=function(){G.cur.coins={};drawCart();};
  if($('mn-pad'))bindPad('mn-pad',function(){return G.cur.amt;},function(v){G.cur.amt=v;$('mn-amt').innerHTML=(v||'0')+'<small> 元</small>';});
  var sb=$('mn-submit');if(sb)sb.onclick=gradeShop;
  drawCart();}
function drawCart(){var c=$('mn-cart');if(!c||!G||!G.cur)return;var q=G.qs[G.idx].q;
  if(q.type==='pay'){c.innerHTML='放上去的錢：'+coinText(G.cur.coins)+'　一共 <b>'+coinSum(G.cur.coins)+'</b> 元（'+coinCount(G.cur.coins)+' 個）';return;}
  var sum=G.cur.cart.reduce(function(s,id){return s+itemOf(id).price;},0);
  c.innerHTML=G.cur.cart.length?'購物籃：'+G.cur.cart.map(function(id){return itemOf(id).emoji;}).join(' ')+'　一共 <b>'+sum+'</b> 元':'購物籃是空的';}
function gradeShop(){if(!G||!G.cur||G.cur.answered)return;var it=G.qs[G.idx],q=it.q,c=G.cur;var ok=false,why='',ansText='',input='';
  if(q.type==='budget'){var sum=c.cart.reduce(function(s,id){return s+itemOf(id).price;},0);input=c.cart.map(function(id){return itemOf(id).name;}).join('、')+'＝'+sum+' 元';
    ok=c.cart.length>0&&sum<=q.budget;ansText='例如：'+exampleBuy(q);
    if(!c.cart.length)why='購物籃是空的，要選至少一樣東西。';else if(sum>q.budget)why='一共 '+sum+' 元，超過預算 '+q.budget+' 元了（多了 '+(sum-q.budget)+' 元）。';else why='一共 '+c.cart.map(function(id){return itemOf(id).price;}).join('＋')+' ＝ '+sum+' 元，沒有超過預算 '+q.budget+' 元。';}
  else if(q.type==='total'){var t=q.items.reduce(function(s,x){return s+x.price;},0);var v=parseInt(c.amt,10);input=isNaN(v)?'（沒寫）':v+' 元';ok=v===t;ansText=t+' 元';why=q.items.map(function(x){return x.price;}).join('＋')+' ＝ '+t+' 元。';}
  else if(q.type==='compare'){var cheap=q.a<q.b?'a':'b';ok=c.shop===cheap;input=c.shop==='a'?'甲店':c.shop==='b'?'乙店':'（沒選）';ansText=(cheap==='a'?'甲店':'乙店')+'（'+Math.min(q.a,q.b)+' 元）';why='甲店 '+q.a+' 元、乙店 '+q.b+' 元，'+Math.min(q.a,q.b)+' 比 '+Math.max(q.a,q.b)+' 小，所以'+(cheap==='a'?'甲店':'乙店')+'比較便宜。';}
  else if(q.type==='twoshop'){var ch=q.a<q.b?'a':'b';var cp=Math.min(q.a,q.b);var v2=parseInt(c.amt,10);var shopOk=c.shop===ch;ok=shopOk&&v2===50-cp;input=(c.shop==='a'?'甲店':c.shop==='b'?'乙店':'沒選店')+'，找回 '+(isNaN(v2)?'（沒寫）':v2+' 元');ansText=(ch==='a'?'甲店':'乙店')+'，找回 '+(50-cp)+' 元';
    why=(shopOk?'':'要選比較便宜的'+(ch==='a'?'甲店':'乙店')+'（'+cp+' 元）。')+'付 50 元買 '+cp+' 元的東西，50－'+cp+' ＝ '+(50-cp)+' 元。';}
  else if(q.type==='list'){var need=q.need.slice().sort().join(','),got=c.cart.slice().sort().join(',');var s3=c.cart.reduce(function(s,id){return s+itemOf(id).price;},0);ok=need===got;input=c.cart.length?c.cart.map(function(id){return itemOf(id).name;}).join('、')+'＝'+s3+' 元':'（沒買）';
    ansText=q.need.map(function(id){return itemOf(id).name;}).join('、')+'＝'+q.total+' 元';why='清單上是 '+q.need.map(function(id){var x=itemOf(id);return x.name+' '+x.price+' 元';}).join('、')+'，一共 '+q.need.map(function(id){return itemOf(id).price;}).join('＋')+' ＝ '+q.total+' 元，在預算 100 元以內。';}
  else if(q.type==='change'){var v3=parseInt(c.amt,10);input=isNaN(v3)?'（沒寫）':v3+' 元';ok=v3===q.change;ansText=q.change+' 元';why=q.paid+'－'+q.total+' ＝ '+q.change+' 元。';}
  else if(q.type==='pay'){var s4=coinSum(c.coins),n4=coinCount(c.coins);input=coinText(c.coins)+'＝'+s4+' 元';ok=s4===q.amount&&n4===q.min;ansText=bestText(q.amount);
    why=s4!==q.amount?'放上去的錢一共 '+s4+' 元，'+(s4>q.amount?'比':'比')+'要付的 '+q.amount+' 元'+(s4>q.amount?'多':'少')+'。':'金額對了，但用了 '+n4+' 個，最少只要 '+q.min+' 個。';
    if(ok)why='一共 '+q.amount+' 元，用了 '+n4+' 個，是最少的。';why+=' 先用大的錢幣：'+bestText(q.amount)+'。';}
  c.answered=true;
  try{if(window.ZYCloud)window.ZYCloud.noteAnswer({area:'理財',title:'文具店購物挑戰：'+LV[G.lv].name,key:'money:shop:'+G.lv,prompt:promptOf(q),expected:ansText,answer:input,ok:ok,timeout:false,ms:0,retried:!!it.retried});}catch(e){}
  if(ok){if(!it.retried)G.first++;}
  else{if(!it.retried)G.wrong.push({p:promptOf(q),ans:ansText,input:input});var r={q:q,retried:true};G.qs.push(r);}
  showResult(ok,why,ansText);}
function exampleBuy(q){var best=null;var its=q.items;for(var msk=1;msk<16;msk++){var s=0,names=[];its.forEach(function(x,i){if(msk&(1<<i)){s+=x.price;names.push(x.name);}});if(s<=q.budget&&(!best||s>best.s))best={s:s,names:names};}
  return best?best.names.join('、')+'＝'+best.s+' 元':'';}
function bestText(n){var sel={},x=n;DENOMS.forEach(function(d){sel[d]=Math.floor(x/d);x%=d;});return coinText(sel);}
function promptOf(q){if(q.type==='budget')return '預算 '+q.budget+' 元：'+q.items.map(function(x){return x.name+x.price;}).join('、');
  if(q.type==='total')return '一共幾元：'+q.items.map(function(x){return x.name+x.price;}).join('、');
  if(q.type==='compare')return q.item.name+' 甲店'+q.a+'、乙店'+q.b+'，哪家便宜';
  if(q.type==='twoshop')return q.item.name+' 甲店'+q.a+'、乙店'+q.b+'，選便宜的店並算找回';
  if(q.type==='list')return '清單：'+q.need.map(function(id){return itemOf(id).name;}).join('、');
  if(q.type==='change')return '一共 '+q.total+' 元，付 '+q.paid+' 元，找回幾元';
  return '用最少的錢幣付 '+q.amount+' 元';}
function showResult(ok,why,ansText){var box=document.createElement('div');box.className='mn-result '+(ok?'ok':'bad');box.id='mn-result';
  box.innerHTML='<div class="mn-rbox"><div class="mn-rbig">'+(ok?'🎉 答對了！':'💡 再想想看')+'</div>'+(ok?'':'<div>正確答案：<b>'+esc(ansText)+'</b></div>')+'<p>'+esc(why)+'</p><button class="btn" id="mn-next">'+(G.idx+1>=G.qs.length?'看結果 ➡':'下一題 ➡')+'</button></div>';
  document.body.appendChild(box);$('mn-next').onclick=function(){box.remove();G.idx++;if(G.idx>=G.qs.length)finishShop();else askShop();};}
function finishShop(){G.over=true;var m=M();var c=G.first,base=G.base;var lv=G.lv;
  m.shop.log.push({date:new Date().toISOString(),lv:lv,first:c,base:base,wrong:G.wrong.slice(0,10)});if(m.shop.log.length>60)m.shop.log=m.shop.log.slice(-60);save();
  var html='<div class="muted">🛒 文具店購物挑戰 › '+LV[lv].icon+' '+LV[lv].name+'</div><div class="card center"><div style="font-size:60px">'+(c>=8?'🎉':'💪')+'</div><h2>第一次就答對 <b>'+c+'</b> / '+base+' 題</h2></div><div id="runres"></div>';
  if(G.wrong.length)html+='<div class="card"><b>📝 要再練的題目</b><ul class="list">'+G.wrong.map(function(w){return '<li style="display:block"><div>'+esc(w.p)+'</div><div class="muted">答案：'+esc(w.ans)+'・你的答案：'+esc(w.input)+'</div></li>';}).join('')+'</ul></div>';
  html+='<button class="btn" id="mn-again">🚀 再玩一次</button><button class="btn ghost" id="mn-shophub">⬅ 回文具店</button>';
  API.h(html);
  window.ZYP.clear('money:shop:'+lv,{first:c,base:base,perfect:c===base&&!G.wrong.length,used:[],title:'文具店購物挑戰：'+LV[lv].name,src:'數學'});
  API.hud();$('mn-again').onclick=function(){startShop(lv);};$('mn-shophub').onclick=shopHub;}

// ---------- 家長專區 ----------
function parentsCard(){var m=M();var w=weekOf(today());
  var html='<div class="card" id="mn-parents"><h2>💰 律恩理財王國</h2>'+jarHTML();
  html+='<h3>📒 零用錢申請</h3>'+(m.apps.length?'<ul class="list">'+m.apps.slice().reverse().slice(0,8).map(function(a){return '<li><div>'+weekLabel(a.week)+'<div class="muted">記帳 '+a.entries+' 筆</div></div><b>'+(a.status==='approved'?'✅ 已發 '+a.amount+' 元'+(a.interest?'＋利息 '+a.interest:''):a.status==='pending'?'⏳ 等確認':'退回')+'</b></li>';}).join('')+'</ul>':'<p class="muted">還沒有申請</p>');
  var pc=m.chores.filter(function(c){return c.status==='pending';});
  html+='<h3>🧹 幫忙做事'+(pc.length?'（⏳ '+pc.length+' 件等確認）':'')+'</h3>'+(m.chores.length?'<ul class="list">'+m.chores.slice().reverse().slice(0,8).map(function(c){return '<li style="display:block"><div style="display:flex;justify-content:space-between"><span>'+esc(c.icon+' '+c.name)+'　<span class="muted">'+dateLabel(c.date)+'</span></span><b>'+(c.status==='pending'?'⏳':c.status==='approved'?'✅ +'+c.amount+' 元':'✖')+'</b></div>'+(c.status==='pending'?'<div class="mn-crow">給 <input type="number" class="mn-cin" id="mn-ca'+c.id+'" min="0" max="'+m.cfg.choreMax+'" value="5"> 元 <button class="mini" data-cok="'+c.id+'">✅ 確認給錢</button> <button class="mini" data-cno="'+c.id+'">✖ 不給</button></div>':'')+'</li>';}).join('')+'</ul>':'<p class="muted">還沒有紀錄</p>');
  html+='<h3>👨‍👦 直接調整罐子（例如第一次放入的錢、修正記錯）</h3><div class="mn-crow">罐子 <select id="mn-ajar">'+['spend','save','share'].map(function(j){return '<option value="'+j+'">'+JARS[j].icon+' '+JARS[j].name+'罐</option>';}).join('')+'</select> <select id="mn-adir"><option value="1">加入</option><option value="-1">扣除</option></select> <input type="number" id="mn-aamt" class="mn-cin" min="1" max="9999" placeholder="幾元"> <input id="mn-anote" class="mn-cin" maxlength="20" placeholder="原因（可不寫）" style="width:130px"> <button class="mini" id="mn-aok">確定</button></div>';
  html+='<h3>⚙️ 設定</h3><div class="mn-settings">'+
    '<label>每週零用錢 <input type="number" id="mn-s-weekly" min="0" max="9999" value="'+m.cfg.weekly+'"> 元</label>'+
    '<label>🛍️ 花用 <input type="number" id="mn-s-ps" min="0" max="100" value="'+m.cfg.pSpend+'"> %</label>'+
    '<label>🐷 存錢 <input type="number" id="mn-s-pv" min="0" max="100" value="'+m.cfg.pSave+'"> %</label>'+
    '<label>🎁 分享 <input type="number" id="mn-s-ph" min="0" max="100" value="'+m.cfg.pShare+'"> %</label>'+
    '<label>✨ 爸爸利息（每週） <input type="number" id="mn-s-rate" min="0" max="100" value="'+m.cfg.rate+'"> %</label>'+
    '<label>⏳ 等待挑戰 <input type="number" id="mn-s-ww" min="1" max="52" value="'+m.cfg.waitWeeks+'"> 週</label>'+
    '<label>⏳ 等待獎勵 <input type="number" id="mn-s-wb" min="0" max="9999" value="'+m.cfg.waitBonus+'"> 元</label>'+
    '<label>🧹 幫忙做事最多給 <input type="number" id="mn-s-cm" min="0" max="999" value="'+m.cfg.choreMax+'"> 元</label>'+
    '</div><button class="btn blue" id="mn-ssave" style="font-size:18px">💾 儲存理財設定</button><div class="feedback" id="mn-sfb"></div>'+
    '<p class="muted" style="font-size:14px">預設：每週 50 元、花用 60%／存錢 30%／分享 10%、利息 10%、等待 4 週送 10 元。三個比例加起來要等於 100%。金額可以依家裡狀況調整。</p>';
  if(m.goal)html+='<p>🚀 存錢目標：'+esc(m.goal.emoji+' '+m.goal.name)+' '+m.goal.price+' 元'+(m.goal.bought?'（已買到）':'（'+pct(m)+'%）')+'</p>';
  var logs=m.shop.log.slice().reverse().slice(0,8);
  html+='<h3>🛒 文具店購物挑戰</h3><div class="muted" style="font-size:14px">'+['e','m','h'].map(function(l){var x=window.ZYP.peek('money:shop:'+l);return LV[l].icon+' '+LV[l].name+'：'+(x.stars?'🌟×'+x.stars+' ':'')+'闖關 '+x.runs+'/3';}).join('<br>')+'</div>';
  if(logs.length)html+='<ul class="list">'+logs.map(function(g){var d=new Date(g.date);return '<li><span>'+(d.getMonth()+1)+'/'+d.getDate()+'　'+LV[g.lv].icon+' '+LV[g.lv].name+'</span><b>'+g.first+' / '+g.base+'</b></li>';}).join('')+'</ul>';
  return html+'</div>';}
function bindParents(){var m=M();
  var ss=$('mn-ssave');if(ss)ss.onclick=function(){var g=function(id){return parseInt($(id).value,10);};
    var v={weekly:g('mn-s-weekly'),pSpend:g('mn-s-ps'),pSave:g('mn-s-pv'),pShare:g('mn-s-ph'),rate:g('mn-s-rate'),waitWeeks:g('mn-s-ww'),waitBonus:g('mn-s-wb'),choreMax:g('mn-s-cm')};
    var bad=Object.keys(v).some(function(k){return isNaN(v[k])||v[k]<0;});var f=$('mn-sfb');
    if(bad){f.className='feedback bad';f.textContent='請每一格都填 0 以上的數字';return;}
    if(v.pSpend+v.pSave+v.pShare!==100){f.className='feedback bad';f.textContent='三個比例加起來是 '+(v.pSpend+v.pSave+v.pShare)+'%，要等於 100%';return;}
    if(v.waitWeeks<1){f.className='feedback bad';f.textContent='等待挑戰至少 1 週';return;}
    for(var k in v)m.cfg[k]=v[k];save();API.toast('💾 理財設定已儲存');window.ZY.parents();};
  document.querySelectorAll('[data-cok]').forEach(function(b){b.onclick=function(){var id=+b.getAttribute('data-cok');var c=M().chores.filter(function(x){return x.id===id;})[0];if(!c||c.status!=='pending')return;
    var amt=parseInt($('mn-ca'+id).value,10);if(isNaN(amt)||amt<0||amt>M().cfg.choreMax){API.toast('金額要在 0～'+M().cfg.choreMax+' 元之間');return;}
    c.status='approved';c.amount=amt;if(amt>0){M().jars.spend+=amt;txAdd({kind:'chore',jar:'spend',amount:amt,item:'幫忙做事：'+c.name});}save();API.toast('✅ 已給 '+amt+' 元');window.ZY.parents();};});
  document.querySelectorAll('[data-cno]').forEach(function(b){b.onclick=function(){var id=+b.getAttribute('data-cno');var c=M().chores.filter(function(x){return x.id===id;})[0];if(!c||c.status!=='pending')return;c.status='rejected';save();window.ZY.parents();};});
  var ao=$('mn-aok');if(ao)ao.onclick=function(){var j=$('mn-ajar').value,dir=+$('mn-adir').value,amt=parseInt($('mn-aamt').value,10),note=$('mn-anote').value.trim();var mm=M();
    if(!(amt>0)){API.toast('請輸入金額');return;}if(dir<0&&amt>mm.jars[j]){API.toast(JARS[j].name+'罐只有 '+mm.jars[j]+' 元');return;}
    mm.jars[j]+=dir*amt;txAdd({kind:'adjust',jar:j,amount:dir*amt,item:'爸爸調整'+(note?'：'+note:''),byKid:false});
    if(j==='save'&&dir<0&&mm.goal&&!mm.goal.bought)mm.goal.waitFrom=weekOf(today());
    save();API.toast('已調整');window.ZY.parents();};}

window.ZYMoney={init:function(api){API=api;},hub:hub,baseEntry:baseEntry,bindEntry:bindEntry,parentsCard:parentsCard,bindParents:bindParents,
  _t:{M:M,weekOf:weekOf,splitOf:splitOf,interestOf:interestOf,minCoins:minCoins,makeRound:makeRound,approveApp:approveApp,applyWeek:applyWeek,canApply:canApply,get G(){return G;},ITEMS:ITEMS,waitInfo:waitInfo}};
})();
