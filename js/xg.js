/* 律恩的太空學習基地 — 🏛️ 象形文字演進館：🎬 演進教學影片（實物 → 甲骨文 → 金文 → 小篆 → 楷書 → 部首家族）＋ 🚀 象形太空射擊（國小基礎／國中進階／高中挑戰）
 * 收字：42 個經《說文解字》（教育部《異體字字典》「說文釋形」欄）明載「象形／象…之形」的字；足、網、頁、示、邑、齒、龍、鼎、虎等查證後不屬（或兩本說文不一致）→ 不收（見 ZY_XG.excluded）。
 * 字形：Wikimedia Commons「Ancient Chinese characters project」甲骨文／金文／小篆 SVG（公有領域）；「目」的甲骨文橫目、實物圖為依常見甲骨文字形描摹的示意圖。
 * 讀音、部首：教育部《重編國語辭典修訂本》《國語辭典簡編本》；語音：edge-tts 台灣女聲預錄 audio/xg_*.mp3（逐檔聲調／多音字比對）。
 * 星星：ZYP 闖關（第一次就打中 8 成＝過關，過關 3 次拿 1 顆星），key＝xg:<等級>:<主題>；練習紀錄經 ZYCloud.noteAnswer（area:'象形文字'）上傳。 */
(function(){
'use strict';
var API=null,XD=window.ZY_XG||{chars:[],svg:{},G:{},excluded:{}};
var $=function(id){return document.getElementById(id);};
function S(){return API.S();}
function D(){var s=S();if(!s.xg)s.xg={log:[],best:{},stats:{},seen:{}};var x=s.xg;x.log=x.log||[];x.best=x.best||{};x.stats=x.stats||{};x.seen=x.seen||{};return x;}
function esc(s){return API.esc(String(s));}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
function rnd(a){return a[Math.floor(Math.random()*a.length)];}
var CH=XD.chars,BY={};CH.forEach(function(x){BY[x.c]=x;});
var TIER={1:{n:'國小基礎',icon:'🟢',col:'linear-gradient(135deg,#51cf66,#20c997)'},2:{n:'國中進階',icon:'🟡',col:'linear-gradient(135deg,#fcc419,#ff922b)'},3:{n:'高中挑戰',icon:'🔴',col:'linear-gradient(135deg,#ff6b6b,#cc5de8)'}};
var STN={real:'實物',jia:'甲骨文',jin:'金文',zhuan:'小篆',kai:'楷書',bu:'部首家族'};
var STK={jia:'oracle',jin:'bronze',zhuan:'seal'};

// ---------- 字形 ----------
function svgOf(key,cls){var v=XD.svg[key];if(!v)return '';return '<svg class="xg-svg '+(cls||'')+'" viewBox="'+v[0]+'" aria-hidden="true">'+v[1]+'</svg>';}
function glyph(x,st,cls){
  if(st==='real'){if(x.emo.indexOf('svg:')===0)return svgOf('@'+x.emo.slice(4),'real '+(cls||''));return '<span class="xg-emo '+(cls||'')+'">'+x.emo+'</span>';}
  if(st==='kai')return '<span class="xg-kai '+(cls||'')+'">'+esc(x.c)+'</span>';
  if(st==='jia'&&x.c==='目')return svgOf('@mu_oracle',cls);
  if(STK[st])return svgOf(x.c+'-'+STK[st],cls);
  return '';}
function oldest(x){return x.st.indexOf('jia')>=0?'jia':x.st.indexOf('jin')>=0?'jin':'zhuan';}
function chainHTML(x,small){var h='<div class="xg-chain'+(small?' small':'')+'">';var ks=x.st.filter(function(k){return k!=='bu';});
  ks.forEach(function(k,i){h+=(i?'<i class="xg-arr">➜</i>':'')+'<div class="xg-ch"><div class="xg-chg">'+glyph(x,k)+'</div><small>'+STN[k]+'</small></div>';});return h+'</div>';}

// ---------- 語音 ----------
var TXT={xg_intro:'象形字，就是照著東西的樣子，畫出來的字。',xg_q1:'這個古字，是現在的哪個字？',xg_q2:'看提示，射中正確的象形字！',xg_q3:'這個部首，原來是哪個象形字？',xg_q4:'這個古字變成部首，躲在哪個字裡？',xg_ok:'答對了！',xg_done:'完成任務，好棒！',xg_done2:'完成練習，再加油！',xg_go:'看完了，一起去太空射擊吧！'};
function textOf(id){if(TXT[id])return TXT[id];var m=/^xg_c(\d+)$/.exec(id);if(m){var x=CH[+m[1]];return x.c+'，'+x.car+'的'+x.c;}
  m=/^xg_f(\d+)_(\d+)$/.exec(id);if(m){var f=CH[+m[1]].fam[+m[2]];return f?f[1]:'';}
  m=/^xg_(\d+)_(\w+)$/.exec(id);if(m){var y=CH[+m[1]];return y&&y.L[m[2]]||'';}return '';}
var seqTok=0;
function say(ids,onend){ids=[].concat(ids).filter(Boolean);var my=++seqTok,i=0;
  (function next(){if(my!==seqTok)return;if(i>=ids.length){if(onend)onend();return;}var id=ids[i++];API.playAudio(id,textOf(id),function(){if(my===seqTok)setTimeout(next,150);});})();}
function stopSay(){seqTok++;try{if(window.speechSynthesis)speechSynthesis.cancel();}catch(e){}}
function cAud(x){return 'xg_c'+x.i;}

// ---------- 音效 ----------
var AC=null;
function ac(){try{if(!AC){var C=window.AudioContext||window.webkitAudioContext;if(!C)return null;AC=new C();}if(AC.state==='suspended')AC.resume();return AC;}catch(e){return null;}}
function sfx(kind){var c=ac();if(!c)return;try{var t=c.currentTime,g=c.createGain(),o;g.connect(c.destination);
  if(kind==='pew'){o=c.createOscillator();o.type='square';o.frequency.setValueAtTime(900,t);o.frequency.exponentialRampToValueAtTime(240,t+0.14);g.gain.setValueAtTime(0.05,t);g.gain.exponentialRampToValueAtTime(0.0005,t+0.15);o.connect(g);o.start(t);o.stop(t+0.16);}
  else if(kind==='boom'){var n=Math.floor(c.sampleRate*0.35),buf=c.createBuffer(1,n,c.sampleRate),d=buf.getChannelData(0);for(var i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);
    var src=c.createBufferSource();src.buffer=buf;var f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=900;src.connect(f);f.connect(g);g.gain.setValueAtTime(0.22,t);src.start(t);}
  else if(kind==='bad'){o=c.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(180,t);o.frequency.linearRampToValueAtTime(90,t+0.3);g.gain.setValueAtTime(0.06,t);g.gain.linearRampToValueAtTime(0.0005,t+0.32);o.connect(g);o.start(t);o.stop(t+0.33);}
  else if(kind==='win'){[523,659,784,1047].forEach(function(fq,k){var oo=c.createOscillator(),gg=c.createGain();oo.type='triangle';oo.frequency.value=fq;gg.gain.setValueAtTime(0.0001,t+k*0.12);gg.gain.linearRampToValueAtTime(0.07,t+k*0.12+0.02);gg.gain.exponentialRampToValueAtTime(0.0005,t+k*0.12+0.3);oo.connect(gg);gg.connect(c.destination);oo.start(t+k*0.12);oo.stop(t+k*0.12+0.32);});}
}catch(e){}}

// ---------- 首頁 ----------
function count(){var n=0;CH.forEach(function(x){if(D().seen[x.c])n++;});return [n,CH.length];}
function hub(){stopSay();stopVideo();API.hud();var d=D();
  var html='<div class="muted">📖 國語星系 › 🏛️ 象形文字演進館</div><div class="ship">🏛️</div><h1>象形文字演進館</h1><p class="sub">象形字＝照著東西的樣子畫出來的字。看它們怎麼一路變身！</p>';
  html+='<button class="xg-feature" id="xg-feat"><div class="xg-fglyphs">'+glyph(BY['目'],'real','f1')+'<i>➜</i>'+glyph(BY['目'],'jia','f2')+'<i>➜</i>'+glyph(BY['目'],'zhuan','f3')+'<i>➜</i>'+glyph(BY['目'],'kai','f4')+'</div>'+
    '<div class="xg-ftitle">🎬 精選教學影片：「目」的演進</div><div class="xg-fsub">眼睛 → 甲骨文橫目 → 站起來的小篆 → 楷書「目」→ 目字旁家族（眼、看、睡、眉）'+(d.seen['目']?'・✅ 看過了':'')+'</div><div class="xg-fplay">▶ 播放</div></button>';
  html+='<div class="xg-shootcta"><button class="btn gold" id="xg-go-shoot">🚀 象形太空射擊（國小基礎／國中進階／高中挑戰）</button></div>';
  html+='<h2>🎬 每個字都有自己的演進影片</h2><p class="muted" style="margin-top:-4px">點一個字，看它從圖畫變成國字（看過 '+count()[0]+' / '+count()[1]+' 個）</p>';
  [1,2,3].forEach(function(t){var T=TIER[t];
    html+='<div class="card xg-tier"><div class="xg-thead" style="background:'+T.col+'"><b>'+T.icon+' '+T.n+'</b><span>'+CH.filter(function(x){return x.t===t;}).length+' 個字</span></div><div class="xg-grid">';
    CH.filter(function(x){return x.t===t;}).forEach(function(x){html+='<button class="xg-cell'+(d.seen[x.c]?' seen':'')+'" data-c="'+esc(x.c)+'"><div class="xg-cg">'+glyph(x,oldest(x))+'</div><b>'+esc(x.c)+'</b><small>'+esc(x.zy)+'</small></button>';});
    html+='</div></div>';});
  html+='<div class="card xg-why"><b>🔍 為什麼沒有「足、網、頁、示」？</b><p class="muted" style="margin:4px 0">這裡只收《說文解字》明確寫「象形」的字。下面這些常被誤會，其實不是（或兩種版本說法不一致）：</p><ul class="list">'+
    Object.keys(XD.excluded).map(function(k){return '<li><div><b>'+esc(k)+'</b>　<span class="muted">'+esc(XD.excluded[k])+'</span></div></li>';}).join('')+'</ul></div>';
  html+='<p class="muted center xg-src">'+esc(XD.src||'')+'</p><button class="btn ghost" id="xg-back">⬅ 回國語星系</button>';
  API.h(html);
  $('xg-feat').onclick=function(){theater(BY['目'],{intro:true,auto:true});};
  $('xg-go-shoot').onclick=shootHub;
  [].forEach.call(document.querySelectorAll('.xg-cell'),function(b){b.onclick=function(){theater(BY[b.getAttribute('data-c')],{auto:true});};});
  $('xg-back').onclick=function(){stopSay();(API.back||function(){})();};}

// ---------- 🎬 演進教學影片劇場 ----------
var V=null;
function stopVideo(){if(V){V.dead=true;clearTimeout(V.tm);V=null;}}
function steps(x,intro){var s=[];if(intro)s.push({k:'intro',aud:'xg_intro'});x.st.forEach(function(k){s.push({k:k,aud:'xg_'+x.i+'_'+k});});return s;}
function theater(x,o){o=o||{};stopSay();stopVideo();var d=D();var idx=CH.indexOf(x);
  var ss=steps(x,o.intro);
  var html='<div class="muted">🏛️ 象形文字演進館 › 🎬 「'+esc(x.c)+'」的演進</div>';
  html+='<div class="xg-theater" id="xg-th"><div class="xg-screen" id="xg-screen"><div class="xg-title" id="xg-title"></div><div class="xg-stage" id="xg-stage"></div><div class="xg-cap" id="xg-cap"></div><div class="xg-badge" id="xg-badge"></div></div>'+
    '<div class="xg-prog"><i id="xg-pbar"></i></div>'+
    '<div class="xg-ctl"><button class="xg-b" id="xg-prev" aria-label="上一段">⏮</button><button class="xg-b big" id="xg-play" aria-label="播放/暫停">⏸</button><button class="xg-b" id="xg-next" aria-label="下一段">⏭</button><button class="xg-b" id="xg-replay" aria-label="重播">🔁</button></div>'+
    '<input type="range" class="xg-range" id="xg-range" min="0" max="'+(ss.length-1)+'" step="1" value="0" aria-label="演進時間軸">'+
    '<div class="xg-tl" id="xg-tl">'+ss.map(function(s,i){return '<button class="xg-tlb" data-i="'+i+'">'+(s.k==='intro'?'開場':STN[s.k])+'</button>';}).join('')+'</div></div>';
  html+='<div class="card xg-info"><div class="xg-ihead"><span class="xg-big">'+esc(x.c)+'</span><span class="xg-zy">'+esc(x.zy)+'</span><button class="btn blue xg-say" id="xg-csay">🔊 '+esc(x.c)+'，'+esc(x.car)+'的'+esc(x.c)+'</button></div>'+
    '<div class="xg-tags"><span>'+TIER[x.t].icon+' '+TIER[x.t].n+'</span><span>'+esc(XD.G[x.g]||'')+'</span><span>📜 說文：「'+esc(x.sw)+'」</span></div>'+chainHTML(x)+'</div>';
  html+=famCard(x);
  html+='<div class="xg-nav"><button class="btn ghost" id="xg-p"'+(idx>0?'':' disabled')+'>⬅ 上一個字</button><button class="btn ghost" id="xg-n"'+(idx<CH.length-1?'':' disabled')+'>下一個字 ➡</button></div>';
  html+='<button class="btn gold" id="xg-shoot">🚀 看完了！去象形太空射擊</button><button class="btn ghost" id="xg-hub">⬅ 回象形文字演進館</button>';
  API.h(html);
  V={x:x,ss:ss,i:-1,playing:!!o.auto,tm:0,dead:false,tok:0};
  function setPlay(p){V.playing=p;$('xg-play').textContent=p?'⏸':'▶';$('xg-play').classList.toggle('paused',!p);}
  function go(i,auto){if(!V||V.dead)return;if(!$('xg-th')){stopVideo();stopSay();return;}i=Math.max(0,Math.min(ss.length-1,i));var prev=V.i;V.i=i;clearTimeout(V.tm);var tok=++V.tok;
    show(x,ss,i,prev);$('xg-range').value=i;$('xg-pbar').style.width=((i+1)/ss.length*100)+'%';
    [].forEach.call(document.querySelectorAll('.xg-tlb'),function(b,k){b.classList.toggle('on',k===i);b.classList.toggle('done',k<i);});
    if(i===ss.length-1){d.seen[x.c]=1;API.save();}
    var st=ss[i];var t0=Date.now();
    say(st.aud,function(){if(!V||V.dead||V.tok!==tok||!V.playing)return;var wait=Math.max(900,2600-(Date.now()-t0));
      V.tm=setTimeout(function(){if(!V||V.dead||V.tok!==tok||!V.playing)return;if(V.i<ss.length-1)go(V.i+1,true);else{setPlay(false);$('xg-shoot').classList.add('pulse');}},wait);});}
  V.go=go;
  $('xg-play').onclick=function(){ac();if(V.playing){setPlay(false);stopSay();clearTimeout(V.tm);}else{setPlay(true);if(V.i>=ss.length-1)go(0);else go(V.i+1);}};
  $('xg-prev').onclick=function(){setPlay(false);go(V.i-1);};$('xg-next').onclick=function(){setPlay(false);go(V.i+1);};
  $('xg-replay').onclick=function(){setPlay(true);go(0);};
  $('xg-range').oninput=function(){setPlay(false);go(+this.value);};
  [].forEach.call(document.querySelectorAll('.xg-tlb'),function(b){b.onclick=function(){setPlay(false);go(+b.getAttribute('data-i'));};});
  $('xg-csay').onclick=function(){setPlay(false);clearTimeout(V.tm);say(cAud(x));};
  bindFam(x,function(){setPlay(false);clearTimeout(V.tm);});
  $('xg-p').onclick=function(){if(idx>0)theater(CH[idx-1],{auto:true});};$('xg-n').onclick=function(){if(idx<CH.length-1)theater(CH[idx+1],{auto:true});};
  $('xg-shoot').onclick=function(){stopSay();stopVideo();shootHub(x.t);};$('xg-hub').onclick=hub;
  setPlay(!!o.auto);go(0);}
function show(x,ss,i,prev){var st=ss[i],k=st.k,stage=$('xg-stage');if(!stage)return;var back=prev>i;
  $('xg-title').innerHTML=k==='intro'?'🎬 象形字演進教學':'<b>'+esc(x.c)+'</b>　'+STN[k]+(k!=='intro'?'<small>（'+(ss.filter(function(s){return s.k!=='intro';}).map(function(s){return s.k;}).indexOf(k)+1)+' / '+ss.filter(function(s){return s.k!=='intro';}).length+'）</small>':'');
  $('xg-cap').textContent=textOf(st.aud);
  $('xg-badge').textContent=k==='intro'?'':STN[k];
  var old=stage.querySelector('.xg-layer.cur');if(old){old.classList.remove('cur');old.classList.add(back?'outr':'out');setTimeout(function(){if(old.parentNode)old.remove();},900);}
  var L=document.createElement('div');L.className='xg-layer cur in'+(back?' inr':'');
  if(k==='intro')L.innerHTML='<div class="xg-introcard"><div class="xg-iglyphs">'+glyph(x,'real')+'<i>➜</i>'+glyph(x,oldest(x))+'<i>➜</i>'+glyph(x,'kai')+'</div><p>象形字＝照著東西的樣子畫出來的字</p></div>';
  else if(k==='bu')L.innerHTML=buHTML(x);
  else L.innerHTML='<div class="xg-gwrap k-'+k+'">'+glyph(x,k,'main')+'</div>';
  // 「目」特別版：甲骨文描線、小篆前先把橫目轉 90 度站起來
  if(x.c==='目'&&k==='jia'){L.classList.add('mu-draw');}
  if(x.c==='目'&&k==='zhuan'&&!back){L.innerHTML='<div class="xg-gwrap k-zhuan"><div class="xg-rot">'+glyph(x,'jia','main')+'</div><div class="xg-after">'+glyph(x,'zhuan','main')+'</div></div>';L.classList.add('mu-rot');}
  stage.appendChild(L);
  requestAnimationFrame(function(){requestAnimationFrame(function(){L.classList.remove('in');L.classList.remove('inr');});});}
function buHTML(x){var h='<div class="xg-bu">';
  h+='<div class="xg-buhead"><span class="xg-kai sm">'+esc(x.c)+'</span>'+(x.rv?'<i>➜</i><span class="xg-rv">'+esc(x.rv==='⺼'?'月':x.rv)+'</span>':'')+'<small>'+esc(x.rn||'')+'</small></div>';
  if(x.fam.length)h+='<div class="xg-bufam">'+x.fam.map(function(f,k){return '<span style="animation-delay:'+(0.25+k*0.3)+'s">'+esc(f[0])+'</span>';}).join('')+'</div>';
  return h+'</div>';}
function famCard(x){var h='<div class="card xg-fam"><h2 style="margin:0 0 6px">🧩 部首變身卡'+(x.rn?'：'+esc(x.rn):'')+'</h2>';
  if(x.rv)h+='<p class="xg-rvline"><span class="xg-kai sm">'+esc(x.c)+'</span> 當部首時會寫成 <span class="xg-rv sm">'+esc(x.rv==='⺼'?'月':x.rv)+'</span></p>';
  h+='<p class="muted" style="margin:0 0 8px">'+esc(x.L.bu)+'</p>';
  if(x.fam.length)h+='<div class="xg-famgrid">'+x.fam.map(function(f,k){return '<button class="xg-famb" data-k="'+k+'"><b>'+esc(f[0])+'</b><small class="zy">'+esc(f[2])+'</small><span>'+esc(f[1])+'</span><em class="zy">'+esc(f[3])+'</em></button>';}).join('')+'</div><p class="muted" style="font-size:14px;margin:6px 0 0">點一個字聽詞語・部首都依教育部辭典核對</p>';
  return h+'</div>';}
function bindFam(x,before){[].forEach.call(document.querySelectorAll('.xg-famb'),function(b){b.onclick=function(){if(before)before();var f=x.fam[+b.getAttribute('data-k')];
  [].forEach.call(document.querySelectorAll('.xg-famb'),function(y){y.classList.toggle('on',y===b);});say(f[4]);};});}

// ---------- 🚀 象形太空射擊 ----------
var LV=[
  {id:'e',t:1,name:'國小基礎',icon:'🟢',types:['o2k'],opts:3,speed:36,sec:14,lives:5,color:TIER[1].col,
   desc:'看甲骨文（古字），射中現在的國字・3 個目標、飛得慢、每題 14 秒、5 顆愛心'},
  {id:'m',t:2,name:'國中進階',icon:'🟡',types:['o2k','h2k','s2k'],opts:4,speed:58,sec:12,lives:4,color:TIER[2].col,
   desc:'看古字＋字義或演進提示（例如「原本是橫著畫的眼睛」），射中正確的象形字・4 個目標、速度中等、每題 12 秒、4 顆愛心'},
  {id:'h',t:3,name:'高中挑戰',icon:'🔴',types:['o2k','h2k','fam','rv'],opts:5,speed:82,sec:10,lives:3,color:TIER[3].col,
   desc:'部首家族大混戰：看古字射楷書、看古字射「含這個部首的字」、看部首變形（氵扌忄阝…）射原來的字・5 個目標、飛得快、干擾很像、每題 10 秒、3 顆愛心'}];
var LVBY={};LV.forEach(function(l){LVBY[l.id]=l;});
var THEMES=['all','n','b','a','o'];
function themeName(g){return g==='all'?'全部混合':XD.G[g];}
function keyOf(lv,g){return 'xg:'+lv.id+':'+g;}
function poolOf(lv,g){var p=CH.filter(function(x){return x.t<=lv.t&&(g==='all'||x.g===g);});
  if(g!=='all'&&p.length<6){var more=CH.filter(function(x){return x.t>lv.t&&x.g===g;}).sort(function(a,b){return a.t-b.t;});p=p.concat(more.slice(0,6-p.length));}
  return p;}
function runPlain(key){var x=window.ZYP.peek(key);return (x.stars?'🌟×'+x.stars+'・':'')+'闖關 '+x.runs+'/3';}
function shootHub(tierHint){stopSay();stopVideo();API.hud();var d=D();
  var html='<div class="muted">🏛️ 象形文字演進館 › 🚀 象形太空射擊</div><div class="ship">🚀</div><h1>象形太空射擊</h1><p class="sub">看古字，開太空船打中正確的國字！</p>';
  LV.forEach(function(lv){
    html+='<div class="card mu-lv'+(tierHint===lv.t?' xg-hint':'')+'"><div class="mu-lvhead" style="background:'+lv.color+'"><b>'+lv.icon+' '+lv.name+'</b></div><p class="mu-desc">'+esc(lv.desc)+'</p><div class="mu-picks">';
    THEMES.forEach(function(g){var k=keyOf(lv,g);var n=poolOf(lv,g).length;
      html+='<button class="mu-pick'+(g==='all'?' wide':'')+'" data-lv="'+lv.id+'" data-g="'+g+'"><b>'+(g==='all'?'🌈 全部混合（'+n+' 個字）':esc(themeName(g))+'（'+n+'）')+'</b><small>'+runPlain(k)+(d.best[k]?'・最高 '+d.best[k]+' 分':'')+'</small></button>';});
    html+='</div></div>';});
  html+='<div class="card rulecard"><b>📏 規則</b><ul><li>每一回 10 題：看上方的古字或提示，點（射擊）正確的目標</li><li>第一次就打中 <b>8 成</b>以上＝過關；過關 <b>3 次</b>拿 1 顆星 🌟</li><li>打錯或時間到：扣 1 顆 ❤️，馬上跳出「演進對照卡」，那題等一下再考一次</li><li>連續答對有 🔥 連擊加分</li></ul></div>';
  html+='<button class="btn blue" id="xg-tohub">🎬 回去看演進影片</button><button class="btn ghost" id="xg-back2">⬅ 回象形文字演進館</button>';
  API.h(html);
  [].forEach.call(document.querySelectorAll('.mu-pick'),function(b){b.onclick=function(){start(b.getAttribute('data-lv'),b.getAttribute('data-g'));};});
  $('xg-tohub').onclick=hub;$('xg-back2').onclick=hub;}
// 題目
function mkQ(x,type,lv){var q={x:x,type:type,sig:x.c+':'+type};
  if(type==='fam'){if(!x.fam.length)type=q.type='o2k';else{var f=rnd(x.fam);q.ans=f[0];q.f=f;q.sig=x.c+':fam:'+f[0];}}
  if(type==='rv'){if(!x.rv)type=q.type='o2k';}
  if(type!=='fam')q.ans=x.c;
  if(type==='s2k'&&x.st.indexOf('zhuan')<0)q.type='o2k';
  return q;}
function makeSet(lv,g,used){var pool=poolOf(lv,g),qs=[],N=10;used=used||{};
  var list=shuffle(pool);if(lv.id==='h'){var t3=shuffle(pool.filter(function(x){return x.t===3;})),rest=shuffle(pool.filter(function(x){return x.t!==3;}));list=t3.slice(0,6).concat(rest).concat(t3.slice(6));}
  var fresh=list.filter(function(x){return !used[x.c];}),old=list.filter(function(x){return used[x.c];});list=fresh.concat(old);
  while(list.length<N)list=list.concat(shuffle(pool));
  list.slice(0,N).forEach(function(x,i){var types=lv.types.slice();
    if(lv.id==='h'){types=['o2k','h2k'];if(x.fam.length)types.push('fam','fam');if(x.rv)types.push('rv','rv');}
    qs.push(mkQ(x,types[i%types.length===0?0:Math.floor(Math.random()*types.length)],lv));});
  return shuffle(qs);}
function options(q,lv,pool){var n=lv.opts,ans=q.ans,seen={},out=[ans];seen[ans]=1;var cand;
  if(q.type==='fam'){cand=[];CH.forEach(function(y){if(y.c!==q.x.c)y.fam.forEach(function(f){cand.push(f[0]);});});
    // 特別干擾：肉字旁 vs 月部、目 vs 日
    var near={'肉':['朗','期','朋'],'月':['胸','肚','肝'],'目':['明','晴'],'日':['眼','睡'],'阜':['院'],'水':['冷'],'衣':['補']};
    cand=shuffle((near[q.x.c]||[]).filter(function(c){return cand.indexOf(c)>=0;})).concat(shuffle(cand));}
  else{var sameT=pool.filter(function(y){return y.c!==ans;});cand=shuffle(sameT.filter(function(y){return y.g===q.x.g;})).concat(shuffle(sameT)).map(function(y){return y.c;});
    if(q.type==='rv')cand=shuffle(CH.filter(function(y){return y.rv&&y.c!==ans;}).map(function(y){return y.c;})).concat(cand);
    cand=cand.concat(shuffle(CH.map(function(y){return y.c;})));}
  for(var i=0;i<cand.length&&out.length<n;i++){var c=cand[i];if(!seen[c]){seen[c]=1;out.push(c);}}
  return shuffle(out);}
function promptHTML(q){var x=q.x;
  if(q.type==='o2k')return '<div class="xg-qg">'+glyph(x,oldest(x))+'</div><div class="xg-qt"><b>'+STN[oldest(x)]+'</b>：這個古字是現在的哪個字？</div>';
  if(q.type==='s2k')return '<div class="xg-qg">'+glyph(x,'zhuan')+'</div><div class="xg-qt"><b>小篆</b>：射中它變成的國字！<small>💡 '+esc(x.hint)+'</small></div>';
  if(q.type==='h2k')return '<div class="xg-qg">'+glyph(x,x.st.indexOf('jin')>=0?'jin':'zhuan')+'</div><div class="xg-qt"><b>提示</b>：'+esc(x.hint)+'</div>';
  if(q.type==='fam')return '<div class="xg-qg">'+glyph(x,oldest(x))+'</div><div class="xg-qt"><b>部首家族</b>：哪個字的部首，是這個古字變來的？</div>';
  if(q.type==='rv')return '<div class="xg-qg"><span class="xg-rv qrv">'+esc(x.rv==='⺼'?'月':x.rv)+'</span></div><div class="xg-qt"><b>部首變形</b>：'+(x.rv==='⺼'?'身體部位的「月」（肉字旁）':'這個部首')+'原來是哪個象形字？</div>';
  return '';}
function qAud(q){return q.type==='o2k'||q.type==='s2k'?'xg_q1':q.type==='h2k'?'xg_q2':q.type==='rv'?'xg_q3':'xg_q4';}
function promptText(q){var x=q.x;return (q.type==='o2k'?STN[oldest(x)]+'→楷書：':q.type==='s2k'?'小篆→楷書：':q.type==='h2k'?'提示「'+x.hint+'」→':q.type==='fam'?'部首家族（'+x.c+'）→':'部首變形「'+(x.rv==='⺼'?'月(肉)':x.rv)+'」→')+x.c;}
var G=null;
function start(lvId,g){stopSay();stopVideo();var lv=LVBY[lvId];var key=keyOf(lv,g);var pool=poolOf(lv,g);
  var qs=makeSet(lv,g,window.ZYP.used(key));
  G={lv:lv,g:g,key:key,pool:pool,qs:qs,base:qs.length,idx:0,first:0,score:0,combo:0,maxCombo:0,lives:lv.lives,wrong:[],sigs:qs.map(function(q){return q.x.c;}),over:false,tok:Math.random()};
  G.sec=window.ZYP.secs('choice')===0?0:lv.sec;
  var html='<div class="mu-game xg-game"><div class="mu-top"><button class="mu-x" id="mu-quit" aria-label="離開">✖</button><span class="mu-lvname">'+lv.icon+' '+lv.name+'・'+esc(themeName(g))+'</span><span id="mu-lives"></span><span class="mu-score">⭐ <b id="mu-score">0</b></span><span class="mu-combo" id="mu-combo"></span></div>'+
    '<div class="mu-qbar xg-qbar"><span class="mu-prog" id="mu-prog"></span><div class="xg-q" id="mu-q"></div><button class="mu-spk" id="mu-spk" aria-label="再聽一次">🔊</button></div>'+
    '<div class="mu-timer" id="mu-timer"><i></i></div><div class="mu-arena" id="mu-arena"><div class="mu-ship" id="mu-ship">🚀</div><div class="mu-msg" id="mu-msg"></div></div></div>';
  API.h(html);
  $('mu-quit').onclick=function(){if(confirm('要離開這一回嗎？（這一回不會算分）')){G.over=true;stopSay();shootHub();}};
  $('mu-spk').onclick=function(){var q=G.qs[G.idx];if(q)say(qAud(q));};
  sizeArena();window.addEventListener('resize',onResize);
  ask();setTimeout(function(){if($('mu-arena')){sizeArena();layoutLanes();}},120);}
function onResize(){if(!G||!$('mu-arena')){window.removeEventListener('resize',onResize);return;}sizeArena();layoutLanes();}
function sizeArena(){var ar=$('mu-arena');if(!ar)return;var top=ar.getBoundingClientRect().top;var h=Math.round(window.innerHeight-top-14);h=Math.max(300,Math.min(h,760));ar.style.height=h+'px';}
function hearts(){var s='';for(var i=0;i<G.lv.lives;i++)s+=i<G.lives?'❤️':'🖤';$('mu-lives').innerHTML=s;}
function ask(){if(G.over)return;var q=G.qs[G.idx];if(!q){finish();return;}var ar=$('mu-arena');if(!ar)return;
  [].forEach.call(ar.querySelectorAll('.mu-t,.mu-help,.mu-fx'),function(e){e.remove();});$('mu-msg').innerHTML='';hearts();
  $('mu-prog').textContent=Math.min(G.idx+1,G.qs.length)+' / '+G.qs.length+(q.retried?' 🔁':'');
  $('mu-q').innerHTML=promptHTML(q);$('mu-score').textContent=G.score;$('mu-combo').textContent=G.combo>=2?'🔥×'+G.combo:'';
  var opts=options(q,G.lv,G.pool);q.opts=opts;
  G.cur={q:q,answered:false,targets:[],tLeft:G.sec,started:false,shownAt:Date.now()};
  var W=ar.clientWidth,sz=G.lv.opts>=5?84:G.lv.opts===4?92:100;sz=Math.round(sz*Math.max(0.85,Math.min(1.2,Math.min(W/700,ar.clientHeight/520))));
  opts.forEach(function(v,i){var el=document.createElement('button');el.className='mu-t xg-t k'+(i%5);el.style.width=el.style.height=sz+'px';el.innerHTML='<span>'+esc(v)+'</span>';el.setAttribute('data-v',v);el.setAttribute('aria-label','目標 '+v);
    var t={el:el,v:v,lane:i,sz:sz,x:Math.random()*Math.max(10,W-sz),dir:Math.random()<0.5?-1:1,sp:G.lv.speed*(0.75+Math.random()*0.5),ph:Math.random()*6.28,dead:false};
    el.addEventListener('pointerdown',function(e){e.preventDefault();shoot(t);});ar.appendChild(el);G.cur.targets.push(t);});
  var ls=shuffle(G.cur.targets.map(function(t,i){return i;}));G.cur.targets.forEach(function(t,i){t.lane=ls[i];});layoutLanes();
  var tb=$('mu-timer');tb.className='mu-timer'+(G.sec?' wait':' off');tb.firstChild.style.width='100%';
  loop(G.tok,G.cur);
  setTimeout(function(){if(G.cur&&G.cur.q===q&&!G.cur.answered)say(qAud(q),function(){startTimer(q);});},250);
  setTimeout(function(){startTimer(q);},5000);}
function layoutLanes(){if(!G||!G.cur)return;var ar=$('mu-arena');if(!ar)return;var H=ar.clientHeight,n=G.cur.targets.length;var usable=H-120;
  G.cur.targets.forEach(function(t){t.y=12+(n===1?0:t.lane*(usable-t.sz)/Math.max(1,n-1));});}
function startTimer(q){if(!G||!G.cur||G.cur.q!==q||G.cur.started||G.cur.answered||!G.sec)return;G.cur.started=true;$('mu-timer').className='mu-timer run';}
function loop(tok,cur){var last=0;
  function f(ts){if(!G||G.tok!==tok||G.cur!==cur||G.over)return;var ar=$('mu-arena');if(!ar||!ar.isConnected)return;
    var dt=last?Math.min(0.05,(ts-last)/1000):0;last=ts;if(document.hidden)dt=0;var W=ar.clientWidth;
    if(!cur.answered){cur.targets.forEach(function(t){if(t.dead)return;t.x+=t.dir*t.sp*dt;var mx=W-t.sz;if(t.x<0){t.x=0;t.dir=1;}if(t.x>mx){t.x=mx;t.dir=-1;}t.ph+=dt*2.2;
        t.el.style.transform='translate('+t.x.toFixed(1)+'px,'+(t.y+Math.sin(t.ph)*6).toFixed(1)+'px)';});
      if(cur.started&&G.sec){cur.tLeft-=dt;var p=Math.max(0,cur.tLeft/G.sec);var tb=$('mu-timer');tb.firstChild.style.width=(p*100)+'%';tb.classList.toggle('low',cur.tLeft<=3);if(cur.tLeft<=0)miss(null);}}
    requestAnimationFrame(f);}
  requestAnimationFrame(f);}
function center(el){var ar=$('mu-arena').getBoundingClientRect(),r=el.getBoundingClientRect();return [r.left-ar.left+r.width/2,r.top-ar.top+r.height/2];}
function laser(to){var ar=$('mu-arena'),ship=$('mu-ship');var s=center(ship),t=center(to);var dx=t[0]-s[0],dy=t[1]-s[1];var len=Math.sqrt(dx*dx+dy*dy),ang=Math.atan2(dy,dx)*180/Math.PI;
  ship.style.transform='translateX(-50%) rotate('+(ang+45)+'deg)';
  var l=document.createElement('div');l.className='mu-laser mu-fx';l.style.left=s[0]+'px';l.style.top=s[1]+'px';l.style.width=len+'px';l.style.transform='rotate('+ang+'deg)';ar.appendChild(l);setTimeout(function(){l.remove();},260);}
function boom(el,good){var ar=$('mu-arena');var c=center(el);for(var i=0;i<(good?14:6);i++){var p=document.createElement('i');p.className='mu-p mu-fx'+(good?'':' bad');p.style.left=c[0]+'px';p.style.top=c[1]+'px';
    var a=Math.random()*6.28,d=40+Math.random()*70;p.style.setProperty('--dx',(Math.cos(a)*d).toFixed(0)+'px');p.style.setProperty('--dy',(Math.sin(a)*d).toFixed(0)+'px');ar.appendChild(p);setTimeout((function(x){return function(){x.remove();};})(p),700);}}
function floatTxt(el,txt,cls){var ar=$('mu-arena');var c=center(el);var f=document.createElement('div');f.className='mu-float mu-fx '+(cls||'');f.style.left=c[0]+'px';f.style.top=c[1]+'px';f.textContent=txt;ar.appendChild(f);setTimeout(function(){f.remove();},900);}
function note(q,v,ok,timeout){try{if(window.ZYCloud)window.ZYCloud.noteAnswer({area:'象形文字',title:'象形太空射擊：'+G.lv.name+'・'+themeName(G.g),key:G.key,prompt:promptText(q),expected:q.ans,answer:timeout?'⏰超時':String(v),ok:ok,timeout:!!timeout,ms:Date.now()-G.cur.shownAt,retried:!!q.retried});}catch(e){}}
function stat(q,ok){if(q.retried)return;var st=D().stats;var s=st[q.x.c]||(st[q.x.c]={a:0,c:0});s.a++;if(ok)s.c++;}
function shoot(t){var cur=G&&G.cur;if(!cur||cur.answered||t.dead||G.over)return;ac();sfx('pew');laser(t.el);var q=cur.q;
  if(t.v===q.ans){cur.answered=true;t.dead=true;sfx('boom');boom(t.el,true);t.el.classList.add('hit');stat(q,true);
    if(!q.retried)G.first++;G.combo++;G.maxCombo=Math.max(G.maxCombo,G.combo);var pts=10+Math.min(G.combo-1,5)*2;G.score+=pts;floatTxt(t.el,'+'+pts,'good');
    $('mu-score').textContent=G.score;$('mu-combo').textContent=G.combo>=2?'🔥×'+G.combo:'';$('mu-timer').className='mu-timer stop';note(q,t.v,true,false);
    $('mu-msg').innerHTML='<div class="mu-okmsg xg-ok">'+chainHTML(q.x,true)+'<small>✅ '+(q.type==='fam'?esc(q.f[0])+'（'+esc(q.f[1])+'）的部首是「'+esc(q.x.c)+'」':esc(q.x.c)+' '+esc(q.x.zy))+'</small></div>';
    var gone=false;function next(){if(gone)return;gone=true;if(G.cur===cur&&!G.over){G.idx++;ask();}}
    say(q.type==='fam'?q.f[4]:cAud(q.x),function(){setTimeout(next,300);});setTimeout(next,3800);}
  else{t.el.classList.add('wrong');floatTxt(t.el,'✖','bad');miss(t);}}
function miss(t){var cur=G.cur;if(cur.answered)return;cur.answered=true;var q=cur.q,x=q.x;var timeout=!t;
  sfx('bad');if(t)boom(t.el,false);G.combo=0;$('mu-combo').textContent='';G.lives--;hearts();$('mu-timer').className='mu-timer stop';note(q,t?t.v:'',false,timeout);stat(q,false);
  if(!q.retried){G.wrong.push({c:x.c,ans:q.ans,type:q.type,pick:timeout?'⏰':String(t.v)});var r=mkQ(x,q.type,G.lv);if(q.type==='fam'){r.ans=q.ans;r.f=q.f;}r.retried=true;G.qs.push(r);}
  cur.targets.forEach(function(y){if(y.v===q.ans)y.el.classList.add('right');});
  var ar=$('mu-arena');var hp=document.createElement('div');hp.className='mu-help';
  hp.innerHTML='<div class="mu-hbox xg-hbox"><div class="mu-htitle">'+(timeout?'⏰ 時間到！':'差一點點！')+' 正確答案是 <b>'+esc(q.ans)+'</b></div><div class="xg-mini">📜 演進對照卡</div>'+chainHTML(x,true)+
    '<p class="xg-tip">💡 '+esc(x.hint)+'</p>'+(q.type==='fam'?'<p class="xg-tip">「'+esc(q.f[0])+'」（'+esc(q.f[1])+'）的部首是「'+esc(x.c)+'」</p>':'')+(q.type==='rv'?'<p class="xg-tip">「'+esc(x.c)+'」當部首會寫成「'+esc(x.rv==='⺼'?'月':x.rv)+'」（'+esc(x.rn)+'）</p>':'')+
    (G.lives<=0?'<p class="mu-out">❤️ 用完了，這一回結束</p>':'<p class="muted" style="margin:2px 0">這題等一下會再出一次 🔁</p>')+
    '<div class="mu-hbtns"><button class="btn blue" id="mu-hsay">🔊 再聽一次</button><button class="btn" id="mu-hnext">'+(G.lives<=0?'看結果 ➡':'知道了，繼續 ➡')+'</button></div></div>';
  setTimeout(function(){if(!ar.isConnected)return;ar.appendChild(hp);var aud=q.type==='fam'?[cAud(x),q.f[4]]:[cAud(x)];$('mu-hsay').onclick=function(){say(aud);};
    $('mu-hnext').onclick=function(){stopSay();if(G.lives<=0)finish();else{G.idx++;ask();}};say(aud);},t?600:200);}
function finish(){if(G.over)return;G.over=true;stopSay();window.removeEventListener('resize',onResize);
  var lv=G.lv,d=D(),c=G.first,base=G.base,ended=G.lives<=0&&G.idx<G.qs.length-1;var perfect=c===base&&!G.wrong.length;
  var best=d.best[G.key]||0,newBest=G.score>best;if(newBest)d.best[G.key]=G.score;
  d.log.push({date:new Date().toISOString(),key:G.key,lv:lv.id,g:G.g,score:G.score,first:c,base:base,combo:G.maxCombo,wrong:G.wrong.slice(0,12)});if(d.log.length>60)d.log=d.log.slice(-60);API.save();
  var html='<div class="muted">🚀 象形太空射擊 › '+lv.icon+' '+lv.name+'・'+esc(themeName(G.g))+'</div><div class="card center mu-res"><div class="mu-resbig">'+(ended?'💥 愛心用完了':c>=window.ZYP.passNeed(base)?'🎉 任務完成！':'💪 完成這一回')+'</div>'+
    '<div class="mu-resrow"><span>⭐ 分數 <b>'+G.score+'</b>'+(newBest?' 🏆新紀錄':'')+'</span><span>🎯 第一次就打中 <b>'+c+' / '+base+'</b></span><span>🔥 最高連擊 <b>'+G.maxCombo+'</b></span></div></div><div id="runres"></div>';
  if(G.wrong.length)html+='<div class="card"><b>📝 要再看一次演進的字</b><ul class="list">'+G.wrong.map(function(w){var x=BY[w.c];return '<li><div class="xg-wl">'+glyph(x,oldest(x))+'<b>'+esc(w.c)+'</b> '+esc(x.zy)+(w.type==='fam'?'　部首家族：'+esc(w.ans):'')+'　<span class="muted">你點了 '+esc(w.pick)+'</span></div><button class="mini" data-xgv="'+esc(w.c)+'">🎬</button></li>';}).join('')+'</ul></div>';
  html+='<button class="btn" id="xg-again">🚀 再玩一次（換新題）</button><button class="btn blue" id="xg-sh">🎚️ 換等級／主題</button><button class="btn ghost" id="xg-h">⬅ 回象形文字演進館</button>';
  API.h(html);
  var res=window.ZYP.clear(G.key,{first:c,base:base,perfect:perfect,used:G.sigs,title:'象形太空射擊：'+lv.name+'・'+themeName(G.g),src:'象形文字',into:$('runres')});
  $('runres').insertAdjacentHTML('afterbegin',window.ZYP.resultHTML(res,{kind:'choice'}));
  if(res.ok)sfx('win');say(res.ok?'xg_done':'xg_done2');API.hud();
  var g=G;$('xg-again').onclick=function(){start(g.lv.id,g.g);};$('xg-sh').onclick=function(){shootHub();};$('xg-h').onclick=hub;
  [].forEach.call(document.querySelectorAll('[data-xgv]'),function(b){b.onclick=function(){theater(BY[b.getAttribute('data-xgv')],{auto:true});};});}

// ---------- 入口 ----------
function entry(){var n=count();return '<div class="card adv-zone xg-entry"><b>🏛️ 象形文字（不用先解鎖）</b><button class="planet galaxy-btn wide" id="xg-go" style="background:linear-gradient(135deg,#f59f00,#e8590c);margin-top:8px"><div class="orb" style="font-size:34px">'+glyph(BY['目'],'jia','orb')+'</div><div class="pname" style="font-size:22px">🏛️ 象形文字演進館</div><div class="pstars">🎬 演進教學影片・🚀 象形太空射擊（國小→國中→高中）・看過 '+n[0]+' / '+n[1]+' 字</div></button></div>';}
function baseEntry(){return '<button class="planet galaxy-btn wide" id="xg-go-base" style="background:linear-gradient(135deg,#f59f00,#e8590c)"><div class="orb" style="font-size:40px">🏛️</div><div class="pname" style="font-size:26px">🏛️ 象形文字</div><div class="pstars">文字演進影片・象形太空射擊</div></button>';}
function bindEntry(){var b=$('xg-go');if(b)b.onclick=hub;var c=$('xg-go-base');if(c)c.onclick=hub;}
function badges(){return LV.filter(function(lv){return window.ZYP.done(keyOf(lv,'all'));}).length;}

// ---------- 家長專區 ----------
var TEST=['目','龜','舟','爪','糸','皿','阜','車'];
function parentsCard(){var d=D();
  var html='<div class="card"><h2>🏛️ 象形文字紀錄</h2><p class="muted" style="margin:0 0 6px">看過演進影片 '+count()[0]+' / '+count()[1]+' 個字・射擊每回 10 題，第一次就打中 8 成算過關，過關 3 次拿 1 顆星</p>';
  LV.forEach(function(lv){html+='<p style="margin:6px 0 2px"><b>'+lv.icon+' '+lv.name+'</b></p><div class="muted" style="font-size:14px">'+THEMES.map(function(g){var k=keyOf(lv,g);var x=window.ZYP.peek(k);var n=d.log.filter(function(l){return l.key===k;}).length;return esc(themeName(g))+'：'+(x.stars?'🌟×'+x.stars+' ':'')+'闖關 '+x.runs+'/3・玩過 '+n+' 回'+(d.best[k]?'・最高 '+d.best[k]+' 分':'');}).join('<br>')+'</div>';});
  var miss=Object.keys(d.stats).map(function(k){var s=d.stats[k];return {k:k,m:s.a-s.c,a:s.a};}).filter(function(o){return o.m>0&&BY[o.k];}).sort(function(a,b){return b.m-a.m||b.a-a.a;}).slice(0,10);
  html+='<h3 style="margin:10px 0 4px">❗ 最常錯的象形字</h3>'+(miss.length?'<ul class="list">'+miss.map(function(o){var x=BY[o.k];return '<li><div class="xg-wl">'+glyph(x,oldest(x))+'<b>'+esc(o.k)+'</b> '+esc(x.zy)+'</div><span>錯 '+o.m+' / '+o.a+' <button class="mini" data-xgsay="'+x.i+'">🔊</button></span></li>';}).join('')+'</ul>':'<p class="muted">還沒有錯題紀錄 🎉</p>');
  var logs=d.log.slice().reverse().slice(0,10);
  html+='<h3 style="margin:10px 0 4px">📝 最近練習</h3>'+(logs.length?'<ul class="list">'+logs.map(function(g){var dt=new Date(g.date);var ds=(dt.getMonth()+1)+'/'+dt.getDate()+' '+('0'+dt.getHours()).slice(-2)+':'+('0'+dt.getMinutes()).slice(-2);var lv=LVBY[g.lv]||LV[0];
    return '<li style="display:block"><div style="display:flex;justify-content:space-between"><span>'+ds+'　'+lv.icon+' '+lv.name+'・'+esc(themeName(g.g))+'</span><b>'+g.first+' / '+g.base+'</b></div>'+(g.wrong&&g.wrong.length?'<div class="muted">錯：'+g.wrong.map(function(w){return esc(w.c)+(w.type==='fam'?'（'+esc(w.ans)+'）':'')+'→點 '+esc(w.pick);}).join('；')+'</div>':'')+'</li>';}).join('')+'</ul>':'<p class="muted">還沒有象形射擊紀錄</p>');
  html+='<h3 style="margin:10px 0 4px">🔊 試聽（建議抽聽）</h3><div class="xg-test">'+TEST.map(function(c){var x=BY[c];return x?'<button class="mini" data-xgsay="'+x.i+'">'+esc(c)+'</button>':'';}).join('')+'<button class="mini" data-xgaud="xg_'+BY['目'].i+'_zhuan">目・小篆旁白</button><button class="mini" data-xgaud="xg_'+BY['肉'].i+'_bu">肉字旁旁白</button></div></div>';
  return html;}
function bindParents(){[].forEach.call(document.querySelectorAll('[data-xgsay]'),function(b){b.onclick=function(){say('xg_c'+b.getAttribute('data-xgsay'));};});
  [].forEach.call(document.querySelectorAll('[data-xgaud]'),function(b){b.onclick=function(){say(b.getAttribute('data-xgaud'));};});}

window.ZYXg={init:function(api){API=api;},open:hub,entry:entry,baseEntry:baseEntry,bindEntry:bindEntry,parentsCard:parentsCard,bindParents:bindParents,badges:badges,
  _t:{CH:CH,BY:BY,LV:LV,poolOf:poolOf,makeSet:makeSet,options:options,start:start,theater:theater,hub:hub,shootHub:shootHub,textOf:textOf,get G(){return G;},get V(){return V;},shoot:shoot,keyOf:keyOf}};
})();
