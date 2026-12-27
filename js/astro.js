/* 🧑‍🚀 測試太空人（js/astro.js）— 數學星系裡的分區練習區。原站與 /play/ 共用。
 * 分區題庫在 astro_<分區>.js（window.ZYAstroUnits）。模式：✍️ 手寫算式、🔗 連連看、☑️ 勾選、🎈 射氣球、🌟 大挑戰（混合）。
 * 每一回約 10 題（連連看 3 組，每組 4 對）；答錯的題會在這一回後面再出現一次（再出現答對不算第一次答對）。
 * 星星：沿用 ZYP.clear，key＝astro:<分區>:<模式>；練習紀錄經 ZYCloud 上傳（area＝數學）。本題庫不使用語音，全部用文字。 */
(function(){
'use strict';
var API=null;
var $=function(id){return document.getElementById(id);};
function S(){return API.S();}
function esc(s){return API.esc(s);}
function A(){var s=S();if(!s.astro)s.astro={seen:{},log:[]};var a=s.astro;a.seen=a.seen||{};a.log=a.log||[];return a;}
function units(){return window.ZYAstroUnits||[];}
function unitBy(id){return units().filter(function(u){return u.id===id;})[0];}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}

var MODES=[
 {id:'write',name:'手寫算式',icon:'✍️',desc:'用手指或筆在紙上寫，再用按鍵排出算式和答案',n:10},
 {id:'match',name:'連連看',icon:'🔗',desc:'把算式和正確的答案連起來（每回 3 組）',n:3},
 {id:'check',name:'勾選',icon:'☑️',desc:'選出正確的算式、答案或 ✓✗',n:10},
 {id:'shoot',name:'射氣球',icon:'🎈',desc:'氣球飄上來，射中正確的答案',n:10},
 {id:'mix',name:'大挑戰',icon:'🌟',desc:'四種玩法混合，10 題',n:10}
];
var MODEBY={};MODES.forEach(function(m){MODEBY[m.id]=m;});
function modeName(id){var m=MODEBY[id];return m?m.icon+' '+m.name:id;}
function keyOf(u,m){return 'astro:'+u.id+':'+m;}
function poolOf(u,m){return m==='mix'?u.questions.slice():u.questions.filter(function(q){return q.mode===m;});}
function runPlain(key){var x=window.ZYP.peek(key);return (x.stars?'🌟×'+x.stars+'・':'')+'闖關 '+x.runs+'/3';}

// ---------- 入口 ----------
function entry(){var n=units().reduce(function(s,u){return s+u.questions.length;},0);
  return '<div class="planet-grid" style="margin-top:12px"><button class="planet galaxy-btn wide" id="go-astro" style="background:linear-gradient(135deg,#364fc7,#1098ad)"><div class="orb" style="font-size:40px">🧑‍🚀</div><div class="pname" style="font-size:26px">測試太空人</div><div class="pstars">分區練習・'+units().map(function(u){return esc(u.title);}).join('・')+'・共 '+n+' 題</div></button></div>';}
function bindEntry(){var b=$('go-astro');if(b)b.onclick=hub;}

function hub(){stopAll();API.hud();
  var html='<div class="muted">🔢 數學星系</div><div class="ship">🧑‍🚀</div><h1>測試太空人</h1><p class="sub">選一個分區來練習。每一回約 10 題，答錯的題會再出現一次。</p>';
  units().forEach(function(u){
    var stars=MODES.reduce(function(s,m){return s+(window.ZYP.peek(keyOf(u,m.id)).stars||0);},0);
    html+='<button class="card as-unit" data-u="'+u.id+'"><div class="as-uicon">'+u.icon+'</div><div><b>'+esc(u.title)+'</b><div class="muted">'+esc(u.grade)+'・'+u.questions.length+' 題'+(stars?'・🌟×'+stars:'')+'</div><div class="muted" style="font-size:14px">'+esc(u.desc||'')+'</div></div></button>';});
  if(!units().length)html+='<div class="card">還沒有分區題庫</div>';
  html+='<button class="btn ghost" id="as-back">⬅ 回數學星系</button>';
  API.h(html);
  document.querySelectorAll('.as-unit').forEach(function(b){b.onclick=function(){unitPage(b.getAttribute('data-u'));};});
  $('as-back').onclick=function(){window.ZYMath.open();};}

function unitPage(uid){stopAll();API.hud();var u=unitBy(uid);if(!u){hub();return;}
  var html='<div class="muted">🧑‍🚀 測試太空人</div><h1>'+u.icon+' '+esc(u.title)+'</h1><p class="sub">'+esc(u.grade)+'・共 '+u.questions.length+' 題・選一種玩法</p><div class="as-modes">';
  MODES.forEach(function(m){var ps=poolOf(u,m.id);var k=keyOf(u,m.id);var seen=(A().seen[k]||[]).length;
    html+='<button class="as-mode m-'+m.id+'" data-m="'+m.id+'"><div class="as-micon">'+m.icon+'</div><b>'+m.name+'</b><div class="as-mdesc">'+m.desc+'</div><div class="as-mprog">題庫 '+ps.length+' 題・已練 '+Math.min(seen,ps.length)+' 題<br>'+runPlain(k)+'</div></button>';});
  html+='</div><div class="card as-tip">💡 小提醒：<b>沒有用掉、都沒有吃</b>，就是<b>減 0</b>，數量不會變。<b>全部</b>用完，就是<b>減掉自己</b>，剩下 0。算式寫好後，答案要再檢查一次！</div>';
  html+='<button class="btn ghost" id="as-back">⬅ 回測試太空人</button>';
  API.h(html);
  document.querySelectorAll('.as-mode').forEach(function(b){b.onclick=function(){start(uid,b.getAttribute('data-m'));};});
  $('as-back').onclick=hub;}

// ---------- 抽題：先抽沒練過的，全部練完再重新洗牌 ----------
function pickQuestions(u,m){
  var k=keyOf(u,m),a=A(),pool=poolOf(u,m),n=Math.min(MODEBY[m].n,pool.length);
  var seen=a.seen[k]||[];var seenSet={};seen.forEach(function(id){seenSet[id]=1;});
  var fresh=shuffle(pool.filter(function(q){return !seenSet[q.id];}));
  var out=fresh.slice(0,n);
  if(out.length<n){seen=[];var rest=shuffle(pool.filter(function(q){return out.indexOf(q)<0;}));out=out.concat(rest.slice(0,n-out.length));}
  if(m==='mix'){ // 大挑戰盡量四種玩法都有
    var tries=0;while(tries++<30){var kinds={};out.forEach(function(q){kinds[q.mode]=1;});if(Object.keys(kinds).length>=4||pool.length<4)break;
      var miss=['write','match','check','shoot'].filter(function(x){return !kinds[x];})[0];
      var cand=shuffle(pool.filter(function(q){return q.mode===miss&&out.indexOf(q)<0;}))[0];
      if(!cand)break;var idx=-1;for(var i=out.length-1;i>=0;i--){var mm=out[i].mode;if(out.filter(function(q){return q.mode===mm;}).length>1){idx=i;break;}}
      if(idx<0)break;out[idx]=cand;}
    out=shuffle(out);}
  a.seen[k]=seen.concat(out.map(function(q){return q.id;}));API.save();
  return out;}

// ---------- 一回練習 ----------
var G=null,raf=0,tick=0;
function stopAll(){if(G)G.over=true;cancelAnimationFrame(raf);clearInterval(tick);window.removeEventListener('resize',onResize);}
function start(uid,m){stopAll();API.hud();var u=unitBy(uid);
  var qs=pickQuestions(u,m);
  G={u:u,mode:m,key:keyOf(u,m),qs:qs.map(function(q){return {q:q,retried:false};}),base:qs.length,idx:0,first:0,lives:4,wrong:[],sigs:qs.map(function(q){return q.id;}),over:false,results:[]};
  show();}
function title(){return '測試太空人：'+G.u.title+'・'+MODEBY[G.mode].name;}
function topbar(kind){
  var it=G.qs[G.idx];
  return '<div class="as-top"><button class="as-x" id="as-quit" aria-label="離開">✖</button><span class="as-name">'+G.u.icon+' '+esc(G.u.title)+'・'+modeName(G.mode)+'</span>'+
    (kind==='shoot'?'<span id="as-lives" class="as-lives"></span>':'')+'<span class="as-prog">'+Math.min(G.idx+1,G.qs.length)+' / '+G.qs.length+(it&&it.retried?' 🔁':'')+'</span></div>';}
function bindQuit(){$('as-quit').onclick=function(){if(confirm('要離開這一回嗎？（這一回不會算分）')){stopAll();unitPage(G.u.id);}};}
function show(){if(G.over)return;var it=G.qs[G.idx];if(!it){finish();return;}
  cancelAnimationFrame(raf);clearInterval(tick);
  var kind=G.mode==='mix'?it.q.mode:G.mode;
  G.cur={it:it,kind:kind,shownAt:Date.now(),done:false};
  if(kind==='write')renderWrite(it);
  else if(kind==='check')renderCheck(it);
  else if(kind==='match')renderMatch(it);
  else renderShoot(it);}

function promptHTML(q){
  var h='<div class="as-qtext">'+esc(q.text)+'</div>';
  if(q.show)h+='<div class="as-show">'+esc(q.show).replace(/？/g,'<span class="as-qm">？</span>')+'</div>';
  return h;}
function modeTag(kind){return G.mode==='mix'?'<div class="as-tag">'+modeName(kind)+'</div>':'';}

// 作答結果：ok、answer 文字
function settle(ok,answer,timeout,extra){
  var cur=G.cur,it=cur.it,q=it.q;if(cur.done)return;cur.done=true;clearInterval(tick);
  try{if(window.ZYCloud)window.ZYCloud.noteAnswer({area:'數學',title:title(),key:G.key,prompt:(q.text||'')+(q.show?' '+q.show:''),expected:String(q.ans),answer:timeout?'⏰超時':String(answer),ok:ok,timeout:!!timeout,ms:Date.now()-cur.shownAt,retried:!!it.retried});}catch(e){}
  if(ok&&!it.retried)G.first++;
  if(!ok){
    if(!it.retried){G.wrong.push({q:q,input:timeout?'⏰ 時間到':String(answer)});G.qs.push({q:q,retried:true});}
  }
  feedback(ok,timeout,answer,extra);}
function answerText(q,kind){
  if(kind==='write')return q.kind==='missing'?'□ ＝ '+q.ans+'（'+q.expr+'）':'算式 '+q.expr+'，答案 '+q.ans;
  if(kind==='match')return q.pairs.map(function(p){return p.l+' → '+p.r;}).join('、');
  return String(q.ans)+(q.expr&&String(q.ans)!==q.expr?'（'+q.expr+'）':'');}
function feedback(ok,timeout,answer,extra){
  var q=G.cur.it.q,kind=G.cur.kind;
  var host=$('as-fb');if(!host)return;
  var note='';
  if(!ok&&extra&&extra.exprOk&&!extra.ansOk)note='<div class="as-note">算式寫對了，但是<b>答案</b>填錯了。再看一次題目，確認最後是多少。</div>';
  if(!ok&&extra&&!extra.exprOk&&extra.ansOk)note='<div class="as-note">答案對了，但是<b>算式</b>不對。想想看題目是要合起來（＋）還是拿走（－）。</div>';
  host.innerHTML='<div class="as-fbcard '+(ok?'ok':'bad')+'"><div class="as-fbtitle">'+(ok?'🎉 答對了！':timeout?'⏰ 時間到！':'💪 再想想看')+'</div>'+
    (ok?'':'<div class="as-fbans">正確答案：<b>'+esc(answerText(q,kind))+'</b></div>')+note+
    '<div class="as-fbexp">💡 '+esc(q.explain)+'</div>'+
    (kind==='shoot'&&G.lives<=0?'<p class="as-out">🖤 愛心用完了，這一回結束</p>':'')+
    '<button class="btn" id="as-next">'+(kind==='shoot'&&G.lives<=0?'看結果 ➡':'下一題 ➡')+'</button></div>';
  host.hidden=false;
  $('as-next').onclick=function(){if(kind==='shoot'&&G.lives<=0){finish();return;}G.idx++;show();};
  try{host.scrollIntoView({behavior:'smooth',block:'nearest'});}catch(e){}}

// ---------- ✍️ 手寫算式 ----------
function renderWrite(it){var q=it.q;
  var html=topbar('write')+'<div class="card as-card">'+modeTag('write')+promptHTML(q)+
    '<div class="as-fields"><button class="as-field on" id="as-f-expr" data-f="expr"><small>① 算式</small><span id="as-v-expr"></span></button>'+
    '<button class="as-field" id="as-f-ans" data-f="ans"><small>② '+(q.kind==='missing'?'□ 是多少':'答案')+'</small><span id="as-v-ans"></span></button></div>'+
    '<div class="as-keys" id="as-keys">'+[0,1,2,3,4,5,6,7,8,9].map(function(n){return '<button data-k="'+n+'">'+n+'</button>';}).join('')+
    '<button data-k="＋" class="op">＋</button><button data-k="－" class="op">－</button><button data-k="＝" class="op">＝</button><button data-k="back" class="fn">⌫</button></div>'+
    '<details class="as-scratch"><summary>✏️ 手寫草稿（可以用手指或 Apple Pencil 在這裡算算看，不會計分）</summary><canvas id="as-canvas" class="as-canvas"></canvas><button class="btn ghost as-clear" id="as-clear">🧽 清除草稿</button></details>'+
    '<button class="btn" id="as-submit">✅ 送出答案</button><p class="as-hint muted">算式和答案都要填。算式可以只寫到等號前面，例如「7－0」。</p></div><div id="as-fb" hidden></div>';
  API.h(html);bindQuit();
  var val={expr:'',ans:''},focus='expr';
  function paint(){$('as-v-expr').textContent=val.expr||'？';$('as-v-ans').textContent=val.ans||'？';
    $('as-f-expr').classList.toggle('on',focus==='expr');$('as-f-ans').classList.toggle('on',focus==='ans');}
  document.querySelectorAll('.as-field').forEach(function(b){b.onclick=function(){focus=b.getAttribute('data-f');paint();};});
  $('as-keys').onclick=function(e){var b=e.target.closest('button');if(!b||G.cur.done)return;var k=b.getAttribute('data-k');
    if(k==='back'){val[focus]=val[focus].slice(0,-1);}
    else if(focus==='ans'){if(/^\d$/.test(k)&&val.ans.length<2)val.ans+=k;}
    else{if(val.expr.length<14)val.expr+=k;}
    paint();};
  paint();setupCanvas();
  $('as-submit').onclick=function(){if(G.cur.done)return;
    if(!val.expr||!val.ans){API.toast(!val.expr?'請先排出算式':'請填答案');if(!val.expr)focus='expr';else focus='ans';paint();return;}
    var r=gradeWrite(q,val.expr,val.ans);
    $('as-f-expr').classList.add(r.exprOk?'good':'bad');$('as-f-ans').classList.add(r.ansOk?'good':'bad');
    document.querySelectorAll('.as-keys button,.as-field').forEach(function(b){b.disabled=true;});
    settle(r.ok,val.expr+'；答案 '+val.ans,false,r);};}
function normExpr(s){return String(s).replace(/\s+/g,'').replace(/[－\-−–]/g,'－').replace(/[+]/g,'＋').replace(/[=]/g,'＝').replace(/[０-９]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-0xFEE0);});}
function gradeWrite(q,expr,ans){var e=normExpr(expr);var exprOk=(q.accept||[q.expr]).map(normExpr).indexOf(e)>=0;
  var a=normExpr(ans);var ansOk=/^\d+$/.test(a)&&parseInt(a,10)===q.ans;return {exprOk:exprOk,ansOk:ansOk,ok:exprOk&&ansOk};}
function setupCanvas(){var c=$('as-canvas');if(!c)return;var det=c.closest('details');
  function size(){var w=c.clientWidth,hh=c.clientHeight;if(!w)return;var d=window.devicePixelRatio||1;var img=null;try{img=c.width?c.toDataURL():null;}catch(e){}
    c.width=Math.round(w*d);c.height=Math.round(hh*d);var x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.lineCap='round';x.lineJoin='round';x.lineWidth=4;x.strokeStyle='#1c2a5a';
    if(img){var im=new Image();im.onload=function(){x.drawImage(im,0,0,w,hh);};im.src=img;}}
  det.addEventListener('toggle',function(){if(det.open)size();});
  var drawing=false,lx=0,ly=0;
  function pos(e){var r=c.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
  c.addEventListener('pointerdown',function(e){e.preventDefault();drawing=true;try{c.setPointerCapture(e.pointerId);}catch(_){}var p=pos(e);lx=p[0];ly=p[1];var x=c.getContext('2d');x.beginPath();x.arc(lx,ly,2,0,6.3);x.fillStyle='#1c2a5a';x.fill();});
  c.addEventListener('pointermove',function(e){if(!drawing)return;e.preventDefault();var p=pos(e);var x=c.getContext('2d');x.beginPath();x.moveTo(lx,ly);x.lineTo(p[0],p[1]);x.stroke();lx=p[0];ly=p[1];});
  function end(){drawing=false;}
  c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);
  $('as-clear').onclick=function(){var x=c.getContext('2d');x.save();x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);x.restore();};}

// ---------- ☑️ 勾選 ----------
function renderCheck(it){var q=it.q;
  var html=topbar('check')+'<div class="card as-card">'+modeTag('check')+promptHTML(q)+'<div class="as-opts'+(q.kind==='expr'?' col':'')+'">'+
    q.options.map(function(o,i){return '<button class="as-opt'+(o==='✓'?' tf':o==='✗'?' tf':'')+'" data-i="'+i+'">'+(q.kind==='expr'?'<span class="as-box">☐</span>':'')+esc(o)+'</button>';}).join('')+'</div></div><div id="as-fb" hidden></div>';
  API.h(html);bindQuit();
  document.querySelectorAll('.as-opt').forEach(function(b){b.onclick=function(){if(G.cur.done)return;var i=+b.getAttribute('data-i');var ok=i===q.correct;
    document.querySelectorAll('.as-opt').forEach(function(x,j){x.disabled=true;if(j===q.correct)x.classList.add('good');});
    if(!ok)b.classList.add('bad');
    settle(ok,q.options[i],false);};});}

// ---------- 🔗 連連看 ----------
function renderMatch(it){var q=it.q;var right=shuffle(q.pairs.map(function(p,i){return i;}));
  var html=topbar('match')+'<div class="card as-card">'+modeTag('match')+promptHTML(q)+
    '<div class="as-match" id="as-match"><svg class="as-lines" id="as-lines"></svg><div class="as-col" id="as-left">'+
    q.pairs.map(function(p,i){return '<button class="as-node" data-side="l" data-i="'+i+'">'+esc(p.l)+'</button>';}).join('')+'</div><div class="as-col" id="as-right">'+
    right.map(function(i){return '<button class="as-node ans" data-side="r" data-i="'+i+'">'+esc(q.pairs[i].r)+'</button>';}).join('')+'</div></div>'+
    '<p class="as-hint muted">點左邊的算式，再點右邊的答案；也可以用手指從左邊拖到右邊。再點一次連好的算式可以取消。</p>'+
    '<button class="btn" id="as-submit">✅ 連好了，檢查</button></div><div id="as-fb" hidden></div>';
  API.h(html);bindQuit();
  var link={};var sel=null; // link[left]=right
  var board=$('as-match');
  function node(side,i){return board.querySelector('.as-node[data-side="'+side+'"][data-i="'+i+'"]');}
  function draw(temp){var svg=$('as-lines');var br=board.getBoundingClientRect();svg.setAttribute('viewBox','0 0 '+br.width+' '+br.height);svg.innerHTML='';
    function pt(el,side){var r=el.getBoundingClientRect();return [side==='l'?r.right-br.left:r.left-br.left,r.top-br.top+r.height/2];}
    Object.keys(link).forEach(function(l){var a=pt(node('l',l),'l'),b=pt(node('r',link[l]),'r');var cls=G.cur.done?(+link[l]===+l?' good':' bad'):'';
      svg.innerHTML+='<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" class="as-line'+cls+'"></line>';});
    if(temp){svg.innerHTML+='<line x1="'+temp[0]+'" y1="'+temp[1]+'" x2="'+temp[2]+'" y2="'+temp[3]+'" class="as-line temp"></line>';}
    board.querySelectorAll('.as-node').forEach(function(n){var s=n.getAttribute('data-side'),i=+n.getAttribute('data-i');
      var used=s==='l'?link[i]!==undefined:Object.keys(link).some(function(l){return +link[l]===i;});
      n.classList.toggle('linked',used);n.classList.toggle('sel',s==='l'&&sel===i);});}
  function connect(l,r){Object.keys(link).forEach(function(k){if(+link[k]===r)delete link[k];});link[l]=r;sel=null;draw();}
  var drag=null;
  board.querySelectorAll('.as-node').forEach(function(n){
    n.addEventListener('pointerdown',function(e){if(G.cur.done)return;var s=n.getAttribute('data-side'),i=+n.getAttribute('data-i');
      if(s==='l'){drag={l:i,x:e.clientX,y:e.clientY,moved:false};}});
    n.addEventListener('pointerup',function(e){});
  });
  board.addEventListener('pointermove',function(e){if(!drag||G.cur.done)return;if(Math.abs(e.clientX-drag.x)+Math.abs(e.clientY-drag.y)>8)drag.moved=true;
    if(drag.moved){var br=board.getBoundingClientRect();var r=node('l',drag.l).getBoundingClientRect();draw([r.right-br.left,r.top-br.top+r.height/2,e.clientX-br.left,e.clientY-br.top]);}});
  function up(e){if(!drag)return;var d=drag;drag=null;if(G.cur.done)return;
    if(d.moved){var el=document.elementFromPoint(e.clientX,e.clientY);var t=el&&el.closest?el.closest('.as-node[data-side="r"]'):null;
      if(t){connect(d.l,+t.getAttribute('data-i'));return;}draw();return;}
    tap('l',d.l);}
  board.addEventListener('pointerup',up);
  board.querySelectorAll('.as-node[data-side="r"]').forEach(function(n){n.addEventListener('click',function(){if(G.cur.done)return;var i=+n.getAttribute('data-i');
    if(sel!==null){connect(sel,i);}else{var k=Object.keys(link).filter(function(l){return +link[l]===i;})[0];if(k!==undefined){delete link[k];draw();}}});});
  function tap(s,i){if(s!=='l')return;if(link[i]!==undefined&&sel===null){delete link[i];draw();return;}sel=(sel===i?null:i);draw();}
  window.addEventListener('resize',function(){if($('as-lines'))draw();});
  setTimeout(draw,30);
  $('as-submit').onclick=function(){if(G.cur.done)return;if(Object.keys(link).length<q.pairs.length){API.toast('還有算式沒有連好喔');return;}
    var bad=Object.keys(link).filter(function(l){return +link[l]!==+l;}).length;var ok=bad===0;
    var ansStr=Object.keys(link).sort().map(function(l){return q.pairs[l].l+' → '+q.pairs[link[l]].r;}).join('、');
    if(!ok){ // 顯示正確連法
      var mine=JSON.parse(JSON.stringify(link));link={};q.pairs.forEach(function(p,i){link[i]=i;});draw();
      var h='<div class="as-mine">你的連法：'+esc(Object.keys(mine).sort().map(function(l){return q.pairs[l].l+' → '+q.pairs[mine[l]].r;}).join('、'))+'</div>';
      settle(false,ansStr,false);$('as-fb').insertAdjacentHTML('afterbegin',h);return;}
    draw();settle(true,ansStr,false);};}

// ---------- 🎈 射氣球 ----------
var COLORS=['#ff6b81','#ffd166','#4dabf7','#69db7c','#da77f2','#ffa94d'];
function renderShoot(it){var q=it.q;
  var html='<div class="as-game">'+topbar('shoot')+'<div class="as-qbar">'+modeTag('shoot')+promptHTML(q)+'</div><div class="as-timer" id="as-timer"><i></i></div>'+
    '<div class="as-arena" id="as-arena"><div class="as-ship">🧑‍🚀</div></div></div><div id="as-fb" hidden></div>';
  API.h(html);bindQuit();hearts();
  var ar=$('as-arena');sizeArena();window.addEventListener('resize',onResize);
  var W=ar.clientWidth,n=q.balloons.length,sz=Math.round(Math.max(64,Math.min(92,W/n-14)));
  var noTimer=window.ZYP.secs('choice')===0;var sec=noTimer?0:(q.kind==='word'?30:22);
  var cur=G.cur;cur.tLeft=sec;cur.sec=sec;cur.started=false;
  cur.bs=shuffle(q.balloons).map(function(v,i){var el=document.createElement('button');el.className='as-balloon';el.style.width=sz+'px';el.style.height=Math.round(sz*1.2)+'px';
    el.style.background=COLORS[i%COLORS.length];el.innerHTML='<span>'+v+'</span><i></i>';el.setAttribute('aria-label','氣球 '+v);el.setAttribute('data-v',v);
    var lane=(W/n);var b={el:el,v:v,x:lane*i+(lane-sz)/2,y:0,sz:sz,ph:Math.random()*6.28,sp:26+Math.random()*14};
    el.addEventListener('pointerdown',function(e){e.preventDefault();shootB(b);});ar.appendChild(el);return b;});
  layoutB();
  var tb=$('as-timer');tb.className='as-timer'+(sec?' run':' off');
  var last=0;var myCur=cur;
  function f(ts){if(G.over||G.cur!==myCur||!ar.isConnected)return;var dt=last?Math.min(0.05,(ts-last)/1000):0;last=ts;if(document.hidden)dt=0;
    if(!cur.done){var H=ar.clientHeight;cur.bs.forEach(function(b){if(b.dead)return;b.y-=b.sp*dt;if(b.y<-b.sz*1.4)b.y=H-40;b.ph+=dt*2;
        b.el.style.transform='translate('+(b.x+Math.sin(b.ph)*5).toFixed(1)+'px,'+b.y.toFixed(1)+'px)';});
      if(sec){cur.tLeft-=dt;var p=Math.max(0,cur.tLeft/sec);tb.firstChild.style.width=(p*100)+'%';tb.classList.toggle('low',cur.tLeft<=5);if(cur.tLeft<=0)missB(null,true);}}
    raf=requestAnimationFrame(f);}
  raf=requestAnimationFrame(f);}
function layoutB(){var ar=$('as-arena');if(!ar||!G.cur||!G.cur.bs)return;var H=ar.clientHeight;G.cur.bs.forEach(function(b,i){b.y=H*0.25+(i%2)*H*0.22;});}
function onResize(){if(!G||!$('as-arena')){window.removeEventListener('resize',onResize);return;}sizeArena();}
function sizeArena(){var ar=$('as-arena');if(!ar)return;var top=ar.getBoundingClientRect().top;var fb=$('as-fb');var extra=fb&&!fb.hidden?0:10;var h=Math.round(window.innerHeight-top-extra);h=Math.max(300,Math.min(h,760));ar.style.height=h+'px';}
function hearts(){var s='';for(var i=0;i<4;i++)s+=i<G.lives?'❤️':'🖤';if($('as-lives'))$('as-lives').innerHTML=s;}
function shootB(b){var cur=G.cur;if(!cur||cur.done||b.dead)return;var q=cur.it.q;
  if(b.v===q.ans){b.dead=true;b.el.classList.add('pop');$('as-timer').className='as-timer stop';settle(true,b.v,false);}
  else{b.el.classList.add('wrong');missB(b,false);}}
function missB(b,timeout){var cur=G.cur;if(cur.done)return;var q=cur.it.q;G.lives--;hearts();$('as-timer').className='as-timer stop';
  cur.bs.forEach(function(x){if(x.v===q.ans)x.el.classList.add('right');});
  settle(false,b?b.v:'',timeout);}

// ---------- 結果 ----------
function finish(){if(!G||G.finished)return;G.finished=true;stopAll();G.over=true;window.removeEventListener('resize',onResize);
  var c=G.first,base=G.base;var perfect=c===base&&!G.wrong.length;
  var a=A();a.log.push({date:new Date().toISOString(),unit:G.u.id,mode:G.mode,first:c,base:base,wrong:G.wrong.slice(0,12).map(function(w){return {id:w.q.id,p:(w.q.show?w.q.show+' ':'')+w.q.text,ans:String(w.q.ans),input:w.input};})});
  if(a.log.length>80)a.log=a.log.slice(-80);API.save();
  var html='<div class="muted">🧑‍🚀 測試太空人 › '+G.u.icon+' '+esc(G.u.title)+'</div><div class="card center"><div class="as-resbig">'+(c>=window.ZYP.passNeed(base)?'🎉 任務完成！':'💪 完成這一回')+'</div>'+
    '<div class="as-resrow">'+modeName(G.mode)+'・第一次就答對 <b>'+c+' / '+base+'</b></div></div><div id="runres"></div>';
  if(G.wrong.length)html+='<div class="card"><b>📝 要再練的題目</b><ul class="list">'+G.wrong.map(function(w){var q=w.q;return '<li style="display:block">'+esc((q.show?q.show+'　':'')+(q.kind==='missing'||q.kind==='judge'||q.kind==='compare'?q.text+' ':'')+(q.mode==='match'?'連連看：':q.text&&!q.show?q.text:''))+'<br>正確答案：<b>'+esc(q.mode==='match'?q.pairs.map(function(p){return p.l+' → '+p.r;}).join('、'):q.mode==='write'?(q.kind==='missing'?'□ ＝ '+q.ans+'（'+q.expr+'）':q.expr+'，答案 '+q.ans):String(q.ans))+'</b>　<span class="muted">你的答案：'+esc(w.input)+'</span><div class="muted">💡 '+esc(q.explain)+'</div></li>';}).join('')+'</ul></div>';
  var g=G;
  html+='<button class="btn" id="as-again">🚀 再玩一次（換新題）</button><button class="btn ghost" id="as-unit">⬅ 回'+esc(G.u.title)+'</button>';
  API.h(html);
  var res=window.ZYP.clear(G.key,{first:c,base:base,perfect:perfect,used:G.sigs,title:title(),src:'數學',into:$('runres')});
  var s3=function(n){var t='';for(var i=0;i<3;i++)t+=i<n?'⭐':'☆';return t;};
  $('runres').innerHTML='<div class="card center runcard'+(res.ok?' ok':'')+'">'+(res.got?'<div class="runbig">🌟 闖關 3 / 3，拿到星星！</div><div class="runrow">⭐⭐⭐</div>':res.ok?'<div class="runbig">✅ 過關！闖關 '+res.runs+' / 3</div><div class="runrow">'+s3(res.runs)+'</div><div class="muted">再過關 '+(3-res.runs)+' 次（題目會換新的）就能拿到 1 顆星</div>':'<div class="runbig">💪 這次還沒過關（闖關 '+res.runs+' / 3）</div><div class="runrow">'+s3(res.runs)+'</div><div class="muted">要第一次就答對 '+res.need+' 題以上才算過關</div>')+'</div>';
  $('as-again').onclick=function(){start(g.u.id,g.mode);};$('as-unit').onclick=function(){unitPage(g.u.id);};API.hud();}

// ---------- 家長專區 ----------
function parentsCard(){var a=A();
  var html='<div class="card"><h2>🧑‍🚀 測試太空人紀錄</h2><p class="muted" style="margin:0 0 6px">分區練習，每回約 10 題（連連看 3 組），算第一次就答對的題數；第一次就答對 8 成算過關，過關 3 次拿 1 顆星。</p>';
  units().forEach(function(u){html+='<p style="margin:6px 0 2px"><b>'+u.icon+' '+esc(u.title)+'</b>（'+u.questions.length+' 題）</p><div class="muted" style="font-size:14px">'+MODES.map(function(m){var k=keyOf(u,m.id);var x=window.ZYP.peek(k);var seen=(a.seen[k]||[]).length;return modeName(m.id)+'：'+(x.stars?'🌟×'+x.stars+' ':'')+'闖關 '+x.runs+'/3・已練 '+Math.min(seen,poolOf(u,m.id).length)+' / '+poolOf(u,m.id).length+' 題';}).join('<br>')+'</div>';});
  var logs=a.log.slice().reverse().slice(0,12);
  html+='<h3 style="margin:10px 0 4px">最近練習</h3>'+(logs.length?'<ul class="list">'+logs.map(function(g){var dt=new Date(g.date);var ds=(dt.getMonth()+1)+'/'+dt.getDate()+' '+('0'+dt.getHours()).slice(-2)+':'+('0'+dt.getMinutes()).slice(-2);var u=unitBy(g.unit)||{title:g.unit};
    return '<li style="display:block"><div style="display:flex;justify-content:space-between"><span>'+ds+'　'+esc(u.title)+'・'+modeName(g.mode)+'</span><b>'+g.first+' / '+g.base+'</b></div>'+(g.wrong&&g.wrong.length?'<div class="muted">錯：'+g.wrong.map(function(w){return esc(w.p)+'（答案 '+esc(w.ans)+'，寫 '+esc(w.input)+'）';}).join('；')+'</div>':'')+'</li>';}).join('')+'</ul>':'<p class="muted">還沒有測試太空人紀錄</p>');
  return html+'</div>';}

window.ZYAstro={init:function(api){API=api;},hub:hub,entry:entry,bindEntry:bindEntry,parentsCard:parentsCard,bindParents:function(){},
  _t:{get G(){return G;},start:start,gradeWrite:gradeWrite,normExpr:normExpr,pickQuestions:pickQuestions,units:units,MODES:MODES}};
})();
