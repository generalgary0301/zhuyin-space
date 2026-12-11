/* 律恩的太空學習基地 — 🚀 進階區：📚 部首進階挑戰（radx:*）＋ 🔤 注音進階辨音（zyx:*）
 * 題庫 js/data_adv.js（zhuyin-tools/adv/emit.py 產生）：
 *  ・部首：每個字的部首都以教育部《重編國語辭典修訂本》《國語辭典簡編本》的部首欄核對（兩本一致才收），且不與原本部首星系的例字重複。
 *  ・注音：每個詞的注音以兩部辭典的詞條讀音核對（兩本一致才收）；詞裡的字都只有一個讀音（輕聲詞例外，讀音照辭典）；不收「一、不」變調、三聲連讀；不與原有題庫（含 ㄌㄖㄋ）重複。
 *  ・語音：edge-tts（zh-TW-HsiaoChen，+15%）預錄 audio/*.mp3，每檔都做過聲調／聲韻比對，有疑慮的詞已刪除。
 * 規則沿用 ZYP：每關 10 題，第一次就答對 8 成算過關，過關 3 次拿 1 顆星；每關都可以直接玩（不用先解鎖）。作答經 ZYCloud 上傳。 */
(function(){
'use strict';
var API=null;
var D=window.ZY_ADV||{rad:{levels:[]},zy:{levels:[]}};
var RD=D.rad,ZD=D.zy;
var $=function(id){return document.getElementById(id);};
function esc(s){return API.esc(String(s));}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
function rnd(a){return a[Math.floor(Math.random()*a.length)];}
function S(){return API.S();}
function A(){var s=S();if(!s.adv)s.adv={};var a=s.adv;['rad','zy'].forEach(function(k){if(!a[k])a[k]={};a[k].stats=a[k].stats||{};a[k].log=a[k].log||[];});return a;}
function zyStr(arr){return arr.join('\u3000');}
function zyS(s){return s.split(' ').join('\u3000');}
function track(i,n){return window.ZYFX?window.ZYFX.track(i,n):'<div class="progress"><i style="width:'+(i/n*100)+'%"></i></div>';}
function runPlain(key){var x=window.ZYP.peek(key);return (x.stars?'🌟×'+x.stars+'・':'')+'闖關 '+x.runs+'/3';}
var NQ=10,NMIX=15;
function rkey(i){return 'radx:'+i;}function zkey(i){return 'zyx:'+i;}
function reg(k){return (RD.reg&&RD.reg[k])||{f:k,n:k+'部'};}
function radLabel(k){var r=reg(k);return '<span class="rform">'+esc(r.f)+'</span><span class="rname">'+esc(r.n)+'</span>';}
function radTxt(k){var r=reg(k),p=r.n.split('・');return '「'+k+'」部'+(p[1]?'（'+p[1]+'）':'');}
function meanOf(k){return (RD.mean&&RD.mean[k])||'';}

// ---------- 闖關地圖（進階區不上鎖：每一關都能直接點） ----------
function nodes(items){var h='<div class="lvmap"><div class="lvstart">🚀 由下往上越來越難（每一關都可以直接玩）⬆</div>';
  items.forEach(function(it,i){var st=it.done?'done':'open';
    h+='<button class="lvnode st-'+st+(i%2?' r':' l')+'" data-adv="'+i+'" style="--c:'+it.color+'"><span class="lvnum">'+(it.done?'✅':(i+1))+'</span><span class="lvbody"><span class="lvicon">'+(it.icon||'')+'</span><span class="lvt">'+it.title+'</span><span class="lvsub">'+it.sub+'</span></span></button>';});
  return h+'</div>';}
function bindNodes(items,fn){document.querySelectorAll('[data-adv]').forEach(function(b){b.onclick=function(){fn(items[+b.getAttribute('data-adv')]);};});}
function rules(n){return '<div class="card rulecard"><b>📏 進階區規則</b><ul><li>覺得太簡單？這裡<b>不用先解鎖</b>，每一關都能直接挑戰</li><li>每次 '+NQ+' 題（大混戰 '+NMIX+' 題），第一次就答對 <b>8 成</b>算過關；過關 <b>3 次</b>拿 1 顆星 🌟（3 次的題目盡量不一樣）</li><li>⏱ 每題要在 <b>'+window.ZYP.secs('choice')+' 秒</b>內作答（聲音唸完才開始算）；答錯或超時，那題等一下會再考一次</li></ul></div>';}
var RCOL=['linear-gradient(135deg,#1dd1a1,#10ac84)','linear-gradient(135deg,#48dbfb,#0abde3)','linear-gradient(135deg,#feca57,#ff9f43)','linear-gradient(135deg,#a29bfe,#6c5ce7)','linear-gradient(135deg,#ff6b81,#ee5253)','linear-gradient(135deg,#2d3436,#6c5ce7)'];
var ZCOL=['linear-gradient(135deg,#ff9f43,#ee5253)','linear-gradient(135deg,#48dbfb,#0abde3)','linear-gradient(135deg,#1dd1a1,#10ac84)','linear-gradient(135deg,#feca57,#ff9f43)','linear-gradient(135deg,#fd79a8,#e84393)','linear-gradient(135deg,#a29bfe,#6c5ce7)','linear-gradient(135deg,#2d3436,#6c5ce7)'];
var radBack=null,zyBack=null;
function radItems(){var its=RD.levels.map(function(L,i){return {lv:i,key:rkey(i),done:window.ZYP.done(rkey(i)),icon:'',title:esc(L.name),sub:esc(L.desc)+'<br>題庫 '+L.items.length+' 字・'+runPlain(rkey(i)),color:RCOL[i%RCOL.length]};});
  its.push({lv:'mix',key:'radx:mix',done:window.ZYP.done('radx:mix'),icon:'🏆',title:'部首進階大混戰',sub:'前面 '+RD.levels.length+' 關全部混在一起・'+NMIX+' 題・'+runPlain('radx:mix'),color:RCOL[5]});return its;}
function zyItems(){var its=ZD.levels.map(function(L,i){return {lv:i,key:zkey(i),done:window.ZYP.done(zkey(i)),icon:'',title:esc(L.name),sub:esc(L.desc)+'<br>題庫 '+L.items.length+' 詞・'+runPlain(zkey(i)),color:ZCOL[i%ZCOL.length]};});
  its.push({lv:'mix',key:'zyx:mix',done:window.ZYP.done('zyx:mix'),icon:'🏆',title:'注音進階大混戰',sub:'前面 '+ZD.levels.length+' 關全部混在一起・'+NMIX+' 題・'+runPlain('zyx:mix'),color:ZCOL[6]});return its;}
function radHub(back){if(back)radBack=back;stopAll();API.hud();
  var nw=RD.levels.reduce(function(a,L){return a+L.items.length;},0);
  var html='<div class="muted">📖 國語星系 › 📚 部首星系 › 🚀 進階</div><div class="ship">🧠</div><h1>部首進階挑戰</h1><p class="sub">長得很像的部首、藏起來的部首，考考你的眼力！</p>';
  html+='<div class="card"><b>📦 題庫：共 '+nw+' 個字</b>，每個字的部首都照<b>教育部國語辭典</b>核對過，跟原本部首星系的字都不一樣。<div class="muted" style="margin-top:4px">小提醒：部首不一定在左邊！「問」是口部、「聽」是耳部，查字典時要看清楚喔。</div></div>';
  html+=rules();var items=radItems();html+=nodes(items);
  html+='<button class="btn ghost" id="adv-back">⬅ 回去</button>';
  API.h(html);bindNodes(items,function(it){startRad(it.lv);});$('adv-back').onclick=function(){(radBack||API.back||function(){})();};}
function zyHub(back){if(back)zyBack=back;stopAll();API.hud();
  var nw=ZD.levels.reduce(function(a,L){return a+L.items.length;},0);
  var html='<div class="muted">📖 國語星系 › 🔤 注音符號練習 › 🚀 進階</div><div class="ship">🎧</div><h1>注音進階辨音</h1><p class="sub">只聽聲音、不看字，選出完全正確的注音！</p>';
  html+='<div class="card"><b>📦 題庫：共 '+nw+' 個詞</b>，注音都照<b>教育部國語辭典</b>核對，語音一個一個檢查過；跟原本的注音題庫、ㄌㄖㄋ 挑戰都不重複。<div class="muted" style="margin-top:4px">選項只差一點點（例如 ㄓ／ㄗ、ㄣ／ㄥ、聲調），要仔細聽！</div></div>';
  html+=rules();var items=zyItems();html+=nodes(items);
  html+='<button class="btn ghost" id="adv-back">⬅ 回去</button>';
  API.h(html);bindNodes(items,function(it){startZy(it.lv);});$('adv-back').onclick=function(){(zyBack||API.back||function(){})();};}

// ---------- 出題 ----------
function pickFresh(list,n,used,sig){var fresh=shuffle(list.filter(function(x){return !used[sig(x)];})),old=shuffle(list.filter(function(x){return used[sig(x)];}));return fresh.concat(old).slice(0,n);}
function radSig(x){return 'r:'+x.c;}
function zySig(x){return 'z:'+x.w;}
function allRad(){var a=[];RD.levels.forEach(function(L,i){L.items.forEach(function(it){a.push({it:it,lv:i});});});return a;}
function allZy(){var a=[];ZD.levels.forEach(function(L,i){L.items.forEach(function(it){a.push({it:it,lv:i});});});return a;}
function radQ(it,lv){var L=RD.levels[lv];var pool=(L.pool||RD.common).filter(function(k){return k!==it.r&&k!==it.m;});
  var third=rnd(pool);var opts=shuffle([it.r,it.m,third]);
  return {mod:'rad',lv:lv,it:it,opts:opts,answer:it.r,sig:radSig(it)};}
function zyQ(it,lv){var ans=it.zy.join(' ');return {mod:'zy',lv:lv,it:it,opts:shuffle([ans].concat(it.o)),answer:ans,sig:zySig(it)};}
var G=null,seq=0;
function stopAll(){seq++;if(G&&G.tm)try{G.tm.stop();}catch(e){}}
function startRad(lv){var key=lv==='mix'?'radx:mix':rkey(lv);var used=window.ZYP.used(key);var qs;
  if(lv==='mix'){var all=allRad();qs=pickFresh(all,NMIX,used,function(x){return radSig(x.it);}).map(function(x){return radQ(x.it,x.lv);});}
  else qs=pickFresh(RD.levels[lv].items,NQ,used,radSig).map(function(it){return radQ(it,lv);});
  G={mod:'rad',lv:lv,key:key,qs:qs,idx:0,first:0,wrong:[],sigs:qs.map(function(q){return q.sig;}),title:lv==='mix'?'🏆 部首進階大混戰':'📚 部首進階 第 '+(lv+1)+' 關：'+RD.levels[lv].name};showQ();}
function startZy(lv){var key=lv==='mix'?'zyx:mix':zkey(lv);var used=window.ZYP.used(key);var qs;
  if(lv==='mix'){var all=allZy();qs=pickFresh(all,NMIX,used,function(x){return zySig(x.it);}).map(function(x){return zyQ(x.it,x.lv);});}
  else qs=pickFresh(ZD.levels[lv].items,NQ,used,zySig).map(function(it){return zyQ(it,lv);});
  G={mod:'zy',lv:lv,key:key,qs:qs,idx:0,first:0,wrong:[],sigs:qs.map(function(q){return q.sig;}),title:lv==='mix'?'🏆 注音進階大混戰':'🔤 注音進階 第 '+(lv+1)+' 關：'+ZD.levels[lv].name};showQ();}

// ---------- 作答畫面 ----------
function say(ids,texts,onend){var my=++seq,i=0;(function next(){if(my!==seq)return;if(i>=ids.length){if(onend)onend();return;}var k=i++;API.playAudio(ids[k],texts[k],function(){if(my===seq)setTimeout(next,120);});})();}
function hideWord(it){return it.w.split('').map(function(ch){return ch===it.c?'<span class="adv-hole"><b>？</b><small>'+esc(it.z)+'</small></span>':esc(ch);}).join('');}
function radPrompt(q){return q.lv===4?'猜猜看，藏起來的字，部首是哪一個？':'「'+q.it.c+'」的部首是哪一個？';}
function zyPrompt(q){return q.lv===4?'🎧 聽清楚<b>聲調</b>，選出正確的注音':'🎧 聽一聽，選出正確的注音';}
function radExpl(q){var it=q.it,m=meanOf(it.r);
  if(q.lv===4)return '藏起來的字是「'+it.c+'」（'+it.w+'），部首是'+radTxt(it.r)+(m?'，'+m:'');
  if(q.lv===3)return '「'+it.c+'」的部首是'+radTxt(it.r)+'，不是「'+it.m+'」部喔！';
  return '「'+it.c+'」（'+it.w+'）的部首是'+radTxt(it.r)+(m?'，'+m:'');}
var ZTIP={SIB:'ㄓㄔㄕ 舌頭要翹起來；ㄗㄘㄙ 舌頭平平的、貼著牙齒。',NAS:'ㄣㄢ 聲音停在舌尖；ㄥㄤ 聲音從鼻子後面出來、比較長。',NASM:'ㄧㄢ／ㄧㄤ、ㄧㄣ／ㄧㄥ、ㄨㄣ／ㄨㄥ：聽最後是停在舌尖（ㄣㄢ）還是鼻子後面（ㄥㄤ）。',FH:'ㄈ 上牙輕輕碰下嘴唇；ㄏㄨ 是喉嚨出氣、嘴巴圓圓的。',OE:'ㄛ 嘴巴圓圓的；ㄜ 嘴巴不圓、輕鬆張開。',EI:'ㄟ 從ㄝ滑到ㄧ；ㄝ 是嘴巴扁扁、不滑動。',TONE:'一聲高高平平、二聲往上揚、三聲先降再升、四聲從高往下。',NEU:'輕聲又輕又短，注音前面加一個點「˙」。'};
function zyTip(q){var k=q.it.k.split('+');var t=[];k.forEach(function(x){if(ZTIP[x]&&t.indexOf(ZTIP[x])<0)t.push(ZTIP[x]);});return t.join('<br>');}
function showQ(){var q=G.qs[G.idx],total=G.qs.length,it=q.it;stopAll();
  var html='<div class="muted">'+esc(G.title)+'</div>'+track(G.idx,total)+'<div id="qtimer"></div>'+(q.retried?'<p class="center"><span class="retry-tag">🔁 剛剛錯的，再試一次</span></p>':'');
  if(q.mod==='rad'){
    html+='<p class="q-prompt">'+esc(radPrompt(q))+'</p>';
    if(q.lv===4)html+='<div class="q-word adv-hide">'+hideWord(it)+'</div>';
    else html+='<div class="q-word">'+esc(it.c)+'</div><p class="center" style="margin:0"><span class="zyv">'+esc(it.z)+'</span>　<span class="muted">'+esc(it.w)+'</span></p>';
    html+='<button class="speak" id="adv-say">🔊 聽一聽</button>';
    html+='<div class="opts three radopts pick">'+q.opts.map(function(k,i){return '<button class="opt small" data-k="'+i+'">'+radLabel(k)+'</button>';}).join('')+'</div>';
  }else{
    html+='<p class="q-prompt">'+zyPrompt(q)+'</p><div class="q-emoji">🎧</div><div class="q-word" id="adv-word">'+it.w.split('').map(function(){return '❓';}).join('')+'</div>';
    html+='<button class="speak" id="adv-say">🔊 聽發音</button>';
    html+='<div class="opts single adv-zyopts">'+q.opts.map(function(o,i){return '<button class="opt small" data-k="'+i+'">'+esc(zyS(o))+'</button>';}).join('')+'</div>';}
  html+='<div class="feedback" id="fb"></div><div id="next-wrap"></div>';
  API.h(html);
  var done=false,qT=Date.now();var tm=window.ZYP.timer('choice',$('qtimer'),function(){answer(null);});G.tm=tm;
  function play(cb){if(q.mod==='rad')say(['rq_pick',it.a],['這個字的部首是哪一個',it.w],cb);else say([it.a],[it.w],cb);}
  $('adv-say').onclick=function(){play();};
  setTimeout(function(){if(done)return;play(function(){if(!done)tm.start();});tm.soon(q.mod==='rad'?7000:6000);},250);
  function answer(b){if(done)return;done=true;tm.stop();var k=b?+b.getAttribute('data-k'):-1;var o=k>=0?q.opts[k]:null;var ok=o===q.answer;var fb=$('fb');
    try{if(window.ZYCloud)window.ZYCloud.noteAnswer({area:q.mod==='rad'?'部首':'注音',title:G.title,key:G.key,prompt:q.mod==='rad'?(q.lv===4?it.w.replace(it.c,'□')+'（'+it.z+'）':it.c+'（'+it.w+'）'):it.w,expected:q.mod==='rad'?it.r+'部':zyS(q.answer),answer:o===null?'':(q.mod==='rad'?o+'部':zyS(o)),ok:ok,timeout:!b,ms:tm&&tm.t0?Date.now()-tm.t0:Date.now()-qT,retried:!!q.retried});}catch(e){}
    var a=A()[q.mod];var sk=q.mod==='rad'?it.c:it.w;if(!q.retried){var st=a.stats[sk]||(a.stats[sk]={a:0,c:0,lv:q.lv});st.a++;if(ok)st.c++;}
    var expl=q.mod==='rad'?esc(radExpl(q)):esc(it.w)+'：<b>'+esc(zyStr(it.zy))+'</b>';
    if(q.mod==='zy'){var wEl=$('adv-word');if(wEl)wEl.textContent=it.w;}
    if(ok){b.classList.add('ok');if(!q.retried){G.first++;S().fuel++;}fb.className='feedback ok';fb.innerHTML=rnd(q.mod==='rad'?['答對了！⭐','好厲害！🌟','部首小博士！📚']:['答對了！⭐','耳朵好靈！👂','完美降落！🛸'])+'<small>'+expl+'</small>';API.save();API.hud();
      API.playAudio('rp_ok','答對了');setTimeout(nextQ,q.mod==='rad'?1700:1500);}
    else{if(b)b.classList.add('bad');document.querySelectorAll('.opt').forEach(function(x){if(q.opts[+x.getAttribute('data-k')]===q.answer)x.classList.add('ok');});
      fb.className='feedback bad';fb.innerHTML=(b?'再想想看 💪':'⏰ 超過 '+tm.sec+' 秒，這題先算「不會」')+'<small>'+(q.mod==='zy'?'正確答案：':'')+expl+(q.mod==='zy'&&zyTip(q)?'<br>💡 '+zyTip(q):'')+'</small>';
      if(q.mod==='zy')setTimeout(function(){API.playAudio(it.a,it.w);},300);else API.playAudio('rp_try','再想想看');
      if(!q.retried){G.wrong.push({q:q.mod==='rad'?it.c:it.w,ans:q.mod==='rad'?radExpl(q):it.w+'：'+zyStr(it.zy),pick:o===null?'⏰':(q.mod==='rad'?o+'部':zyS(o))});
        var r2=q.mod==='rad'?radQ(it,q.lv):zyQ(it,q.lv);r2.retried=true;G.qs.push(r2);}
      API.save();$('next-wrap').innerHTML=(q.mod==='zy'?'<button class="btn blue" id="adv-again">🔊 再聽一次</button>':'')+'<button class="btn" id="adv-next">下一題 ➡</button>';
      var ag=$('adv-again');if(ag)ag.onclick=function(){API.playAudio(it.a,it.w);};$('adv-next').onclick=nextQ;}}
  document.querySelectorAll('.opt').forEach(function(b){b.onclick=function(){answer(b);};});}
function nextQ(){G.idx++;if(G.idx>=G.qs.length)finish();else showQ();}
function finish(){stopAll();var base=G.qs.filter(function(q){return !q.retried;}).length,c=G.first;var pass=c>=window.ZYP.passNeed(base);var g=G;
  var a=A()[G.mod];a.log.push({date:new Date().toISOString(),key:G.key,title:G.title,score:c,total:base,wrong:G.wrong.slice(0,15)});if(a.log.length>60)a.log=a.log.slice(-60);API.save();API.hud();
  var html='<div class="big-result">'+(c===base?'🏆':pass?'🌟':'🚀')+'</div><h1>'+(c===base?'全部答對，太厲害了！':pass?'過關！':'完成練習，再挑戰一次會更好！')+'</h1><p class="sub" style="font-size:22px">第一次就答對 '+c+' / '+base+' 題</p><div id="runres"></div>';
  if(G.wrong.length)html+='<div class="card"><h2>🔧 要再複習的</h2><ul class="list">'+G.wrong.map(function(w){return '<li><div>'+esc(w.ans)+'<span class="muted">（你選 '+esc(w.pick)+'）</span></div></li>';}).join('')+'</ul></div>';
  html+='<button class="btn" id="adv-re">🚀 再闖一次（換新題）</button><button class="btn blue" id="adv-hub">⬅ 回進階地圖</button>';
  API.h(html);API.playAudio('rp_done','完成挑戰，好棒');
  var res=window.ZYP.clear(G.key,{first:c,base:base,perfect:c===base,used:G.sigs,title:G.title,src:G.mod==='rad'?'部首':'注音',into:$('runres')});
  $('runres').insertAdjacentHTML('afterbegin',window.ZYP.resultHTML(res,{kind:'choice'}));
  $('adv-re').onclick=function(){if(g.mod==='rad')startRad(g.lv);else startZy(g.lv);};$('adv-hub').onclick=function(){if(g.mod==='rad')radHub();else zyHub();};}

// ---------- 入口 ----------
function radEntry(){return '<div class="card adv-zone"><b>🚀 進階區</b>　<span class="muted">覺得太簡單？不用先解鎖，直接挑戰！</span><button class="planet galaxy-btn wide adv-go" id="adv-go-rad" style="background:linear-gradient(135deg,#a29bfe,#6c5ce7);margin-top:8px"><div class="orb" style="font-size:36px">🧠</div><div class="pname" style="font-size:22px">部首進階挑戰</div><div class="pstars">氵冫、礻衤、阝在左右、部首藏在哪…・'+RD.levels.length+' 關＋大混戰・完成 '+radCount()[0]+' / '+radCount()[1]+'</div></button></div>';}
function zyEntry(){return '<div class="card adv-zone"><b>🚀 進階區</b>　<span class="muted">覺得太簡單？不用先解鎖，直接挑戰！</span><button class="planet galaxy-btn wide adv-go" id="adv-go-zy" style="background:linear-gradient(135deg,#fd79a8,#6c5ce7);margin-top:8px"><div class="orb" style="font-size:36px">🎧</div><div class="pname" style="font-size:22px">注音進階辨音</div><div class="pstars">只聽聲音選注音・翹舌平舌、前後鼻音、結合韻、聲調輕聲・'+ZD.levels.length+' 關＋大混戰・完成 '+zyCount()[0]+' / '+zyCount()[1]+'</div></button></div>';}
function zoneEntry(){return '<div class="card adv-zone"><b>🚀 進階區（不用先解鎖）</b><div class="muted">覺得注音、部首太簡單？直接來挑戰！</div><div class="planet-grid" style="margin-top:8px"><button class="planet galaxy-btn adv-go" id="adv-go-zy2" style="background:linear-gradient(135deg,#fd79a8,#6c5ce7)"><div class="orb" style="font-size:32px">🎧</div><div class="pname" style="font-size:18px">注音進階辨音</div><div class="pstars">完成 '+zyCount()[0]+' / '+zyCount()[1]+'</div></button><button class="planet galaxy-btn adv-go" id="adv-go-rad2" style="background:linear-gradient(135deg,#a29bfe,#6c5ce7)"><div class="orb" style="font-size:32px">🧠</div><div class="pname" style="font-size:18px">部首進階挑戰</div><div class="pstars">完成 '+radCount()[0]+' / '+radCount()[1]+'</div></button></div></div>';}
function bindEntries(back){[['adv-go-rad',radHub],['adv-go-rad2',radHub],['adv-go-zy',zyHub],['adv-go-zy2',zyHub]].forEach(function(p){var b=$(p[0]);if(b)b.onclick=function(){p[1](back);};});}
function radCount(){var it=radItems();return [it.filter(function(x){return x.done;}).length,it.length];}
function zyCount(){var it=zyItems();return [it.filter(function(x){return x.done;}).length,it.length];}
function badges(){var n=0;if(RD.levels.length&&radCount()[0]===radCount()[1])n++;if(ZD.levels.length&&zyCount()[0]===zyCount()[1])n++;return n;}

// ---------- 家長專區 ----------
function fmt(d){d=new Date(d);return (d.getMonth()+1)+'/'+d.getDate()+' '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2);}
function missList(mod){var a=A()[mod];return Object.keys(a.stats).map(function(k){var s=a.stats[k];return {k:k,m:s.a-s.c,a:s.a,lv:s.lv};}).filter(function(o){return o.m>0;}).sort(function(x,y){return y.m-x.m||y.a-x.a;}).slice(0,10);}
var RBY={},ZBY={};RD.levels.forEach(function(L){L.items.forEach(function(it){RBY[it.c]=it;});});ZD.levels.forEach(function(L){L.items.forEach(function(it){ZBY[it.w]=it;});});
function parentsCard(){var html='<div class="card"><h2>🚀 進階區紀錄</h2><p class="muted" style="margin:0 0 6px">部首進階 '+radCount()[0]+' / '+radCount()[1]+' 關・注音進階 '+zyCount()[0]+' / '+zyCount()[1]+' 關（每關過關 3 次拿 1 顆星）</p>';
  html+='<p style="margin:6px 0 2px"><b>📚 部首進階</b></p><div class="muted" style="font-size:14px">'+radItems().map(function(it){return esc(it.title.replace(/<[^>]+>/g,''))+'：'+runPlain(it.key);}).join('<br>')+'</div>';
  html+='<p style="margin:6px 0 2px"><b>🔤 注音進階</b></p><div class="muted" style="font-size:14px">'+zyItems().map(function(it){return esc(it.title.replace(/<[^>]+>/g,''))+'：'+runPlain(it.key);}).join('<br>')+'</div>';
  var rm=missList('rad'),zm=missList('zy');
  html+='<h3 style="margin:10px 0 4px">❗ 部首最常錯的字</h3>'+(rm.length?'<ul class="list">'+rm.map(function(o){var it=RBY[o.k];return '<li><div><b>'+esc(o.k)+'</b> '+(it?esc(it.z)+'　部首'+esc(radTxt(it.r)):'')+'</div><span>錯 '+o.m+' / '+o.a+'</span></li>';}).join('')+'</ul>':'<p class="muted">還沒有錯題紀錄 🎉</p>');
  html+='<h3 style="margin:10px 0 4px">❗ 注音最常錯的詞</h3>'+(zm.length?'<ul class="list">'+zm.map(function(o){var it=ZBY[o.k];return '<li><div><b>'+esc(o.k)+'</b> '+(it?esc(zyStr(it.zy)):'')+'</div><span>錯 '+o.m+' / '+o.a+(it?' <button class="mini" data-advsay="'+esc(o.k)+'">🔊</button>':'')+'</span></li>';}).join('')+'</ul>':'<p class="muted">還沒有錯題紀錄 🎉</p>');
  var logs=A().rad.log.concat(A().zy.log).sort(function(x,y){return x.date<y.date?1:-1;}).slice(0,12);
  html+='<h3 style="margin:10px 0 4px">📝 最近練習</h3>'+(logs.length?'<ul class="list">'+logs.map(function(t){return '<li style="display:block"><div style="display:flex;justify-content:space-between"><span>'+fmt(t.date)+'　'+esc(t.title)+'</span><b>'+t.score+' / '+t.total+'</b></div>'+(t.wrong&&t.wrong.length?'<div class="muted">'+t.wrong.map(function(w){return esc(w.ans)+'（選 '+esc(w.pick)+'）';}).join('；')+'</div>':'')+'</li>';}).join('')+'</ul>':'<p class="muted">還沒有進階區紀錄</p>');
  html+='<button class="btn blue" id="test-voice-adv" style="font-size:18px">🔊 測試進階語音（應唸「自主」「春筍」「頭痛」）</button></div>';
  return html;}
function bindParents(){document.querySelectorAll('[data-advsay]').forEach(function(b){b.onclick=function(){var it=ZBY[b.getAttribute('data-advsay')];if(it)API.playAudio(it.a,it.w);};});
  var t=$('test-voice-adv');if(t)t.onclick=function(){var ids=[],tx=[];['自主','春筍'].forEach(function(w){if(ZBY[w]){ids.push(ZBY[w].a);tx.push(w);}});if(RBY['痛']){ids.push(RBY['痛'].a);tx.push(RBY['痛'].w);}say(ids,tx);};}

window.ZYAdv={init:function(api){API=api;},openRad:radHub,openZy:zyHub,radEntry:radEntry,zyEntry:zyEntry,zoneEntry:zoneEntry,bindEntries:bindEntries,
  parentsCard:parentsCard,bindParents:bindParents,badges:badges,radCount:radCount,zyCount:zyCount,
  _t:{D:D,startRad:startRad,startZy:startZy,radQ:radQ,zyQ:zyQ,get G(){return G;},RBY:RBY,ZBY:ZBY,reg:reg}};
})();
