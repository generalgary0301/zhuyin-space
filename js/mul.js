/* 律恩的太空學習基地 — ✖️ 九九乘法：先學算法 → 口訣表 → 太空射擊答題（簡單／有點難／挑戰）
 * 依台灣國小課本（南一、康軒二年級「乘法」單元）：
 *  ・a × b 是「a 的 b 倍」＝「a 有 b 個」＝ a 連加 b 次（被乘數在前、乘數在後），例：4 × 3 ＝ 4＋4＋4 ＝ 12。
 *  ・算式讀作「四乘以三等於十二」（南一教師手冊：2×6＝12 讀作「二乘以六等於十二」）。語音一律用這個讀法。
 *  ・口訣照課本「被乘數在前」的寫法（二一得二、七三二十一……），只顯示文字、不錄口訣語音。
 * 語音：預先錄好的音檔 audio/mq_a_b.mp3（a乘以b等於多少？）、mx_a_b.mp3（a乘以b等於c）、mt_*／mr_*（教學）。
 * 星星：沿用 ZYP 闖關規則（第一次就答對 8 成算過關，過關 3 次拿 1 顆星），key＝mul:<等級>:<段>；練習紀錄經 ZYCloud 上傳。 */
(function(){
'use strict';
var API=null;
var $=function(id){return document.getElementById(id);};
function S(){return API.S();}
function D(){var s=S();if(!s.mul)s.mul={log:[],best:{},lesson:0};var m=s.mul;m.log=m.log||[];m.best=m.best||{};return m;}
function rint(a,b){return a+Math.floor(Math.random()*(b-a+1));}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
function esc(s){return API.esc(String(s));}

// ---------- 數字與口訣 ----------
var CN=['零','一','二','三','四','五','六','七','八','九'];
function cn(n){if(n<10)return CN[n];if(n<20)return '十'+(n%10?CN[n%10]:'');return CN[Math.floor(n/10)]+'十'+(n%10?CN[n%10]:'');}
// 口訣（課本：被乘數在前；積小於 10 加「得」；積是 10 念「一十」）
function kj(a,b){var c=a*b;return CN[a]+CN[b]+(c<10?'得'+CN[c]:c===10?'一十':cn(c));}
function eqRead(a,b){return cn(a)+'乘以'+cn(b)+'等於'+cn(a*b);}

// ---------- 語音 ----------
var TXT={mt_intro:'每盤有四顆星星，有三盤，共有幾顆星星？',mt_add:'四加四加四，等於十二。',mt_have:'四有三個，也可以說是四的三倍。',mt_times:'四的三倍是十二，記成算式就是：',
  mt_order:'乘號前面寫每盤有幾顆，後面寫有幾盤。',mt_swap:'換個方向看，三乘以四也等於十二。',mt_build:'自己排排看！',
  mr_1:'一乘以幾，答案就是幾。',mr_2:'二乘以幾，就是幾加幾。',mr_2b:'答案都是雙數。',mr_3:'三乘以幾，答案每回多三。',mr_4:'四乘以幾，就是二乘以幾，再加倍。',mr_5:'五乘以單數，個位是五。',mr_5b:'五乘以雙數，個位是零。',mr_6:'六乘以四，就是五乘以四再加四。',mr_7:'七乘以三，就是五乘以三，加二乘以三。',mr_8:'八乘以幾，就是四乘以幾，再加倍。',mr_8b:'個位是八、六、四、二、零。',mr_9:'九乘以四，就是四十減四。',mr_9f:'要算九乘以幾，就彎下左邊數來第幾根。',mr_9g:'左邊是十位，右邊是個位。',
  m_ok:'答對了！',m_ok2:'好厲害！',m_ok3:'你是心算小太空人！',m_try:'再想想看',m_done:'完成練習，好棒！',m_done2:'完成練習，再加油！'};
function textOf(id){if(TXT[id])return TXT[id];var m=/^m([qx])_(\d)_(\d)$/.exec(id);if(!m)return '';var a=+m[2],b=+m[3];return m[1]==='q'?cn(a)+'乘以'+cn(b)+'等於多少？':eqRead(a,b);}
var seqTok=0;
function say(ids,onend){ids=[].concat(ids).filter(Boolean);var my=++seqTok,i=0;
  (function next(){if(my!==seqTok)return;if(i>=ids.length){if(onend)onend();return;}var id=ids[i++];API.playAudio(id,textOf(id),function(){if(my===seqTok)setTimeout(next,120);});})();}
function stopSay(){seqTok++;}

// ---------- 音效（WebAudio 合成，不用語音） ----------
var AC=null;
function ac(){try{if(!AC){var C=window.AudioContext||window.webkitAudioContext;if(!C)return null;AC=new C();}if(AC.state==='suspended')AC.resume();return AC;}catch(e){return null;}}
function sfx(kind){var c=ac();if(!c)return;try{var t=c.currentTime,g=c.createGain(),o;g.connect(c.destination);
  if(kind==='pew'){o=c.createOscillator();o.type='square';o.frequency.setValueAtTime(900,t);o.frequency.exponentialRampToValueAtTime(240,t+0.14);g.gain.setValueAtTime(0.05,t);g.gain.exponentialRampToValueAtTime(0.0005,t+0.15);o.connect(g);o.start(t);o.stop(t+0.16);}
  else if(kind==='boom'){var n=Math.floor(c.sampleRate*0.35),buf=c.createBuffer(1,n,c.sampleRate),d=buf.getChannelData(0);for(var i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);
    var src=c.createBufferSource();src.buffer=buf;var f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=900;src.connect(f);f.connect(g);g.gain.setValueAtTime(0.22,t);src.start(t);}
  else if(kind==='bad'){o=c.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(180,t);o.frequency.linearRampToValueAtTime(90,t+0.3);g.gain.setValueAtTime(0.06,t);g.gain.linearRampToValueAtTime(0.0005,t+0.32);o.connect(g);o.start(t);o.stop(t+0.33);}
  else if(kind==='win'){[523,659,784,1047].forEach(function(fq,k){var oo=c.createOscillator(),gg=c.createGain();oo.type='triangle';oo.frequency.value=fq;gg.gain.setValueAtTime(0.0001,t+k*0.12);gg.gain.linearRampToValueAtTime(0.07,t+k*0.12+0.02);gg.gain.exponentialRampToValueAtTime(0.0005,t+k*0.12+0.3);oo.connect(gg);gg.connect(c.destination);oo.start(t+k*0.12);oo.stop(t+k*0.12+0.32);});}
}catch(e){}}

// ---------- 等級 ----------
var LV=[
  {id:'e',name:'簡單',icon:'🟢',segs:[1,2,5],opts:3,speed:38,sec:12,lives:5,color:'linear-gradient(135deg,#51cf66,#20c997)',
   desc:'1、2、5 的乘法（最好懂：1 的幾倍就是幾、2 是「幾加幾」、5 的個位不是 5 就是 0）・3 個目標、飛得慢、每題 12 秒、5 顆愛心'},
  {id:'m',name:'有點難',icon:'🟡',segs:[3,4,6],opts:4,speed:62,sec:10,lives:4,color:'linear-gradient(135deg,#fcc419,#ff922b)',
   desc:'3、4、6 的乘法（4 是 2 的加倍、6 是 5 的乘法再多加一次）・4 個目標、速度中等、每題 10 秒、4 顆愛心'},
  {id:'h',name:'挑戰',icon:'🔴',segs:[7,8,9],opts:5,speed:90,sec:8,lives:3,mix:true,color:'linear-gradient(135deg,#ff6b6b,#cc5de8)',
   desc:'7、8、9 的乘法，還有 1～9 全表混合・5 個目標、飛得快、答案很接近（例如 56、54、63）、每題 8 秒、3 顆愛心'}];
var LVBY={};LV.forEach(function(l){LVBY[l.id]=l;});
function segsOf(lv,pick){if(pick==='all')return lv.segs.slice();if(pick==='mix')return [1,2,3,4,5,6,7,8,9];return [+pick];}
function pickName(lv,pick){if(pick==='all')return lv.segs.join('、')+' 的乘法';if(pick==='mix')return '全表混合 1～9';return pick+' 的乘法';}
function keyOf(lv,pick){return 'mul:'+lv.id+':'+pick;}
function picksOf(lv){var p=['all'].concat(lv.segs.map(String));if(lv.mix)p.push('mix');return p;}
var NQ=10;
// 出題：單一段＝9 題（×1～×9 各一次）；多段＝10 題；優先出這一輪 3 次闖關還沒出過的
function makeSet(lv,pick,used){used=used||{};var segs=segsOf(lv,pick),facts=[];
  segs.forEach(function(a){for(var b=1;b<=9;b++){if(pick==='mix'&&(a===1||b===1))continue;facts.push([a,b]);}});
  if(segs.length===1)return shuffle(facts).map(function(f){return Q(f[0],f[1]);});
  var fresh=shuffle(facts.filter(function(f){return !used[f[0]+'x'+f[1]];})),old=shuffle(facts.filter(function(f){return used[f[0]+'x'+f[1]];}));
  return fresh.concat(old).slice(0,NQ).map(function(f){return Q(f[0],f[1]);});}
function Q(a,b){return {a:a,b:b,ans:a*b,sig:a+'x'+b};}
// 干擾答案：越難越接近
function options(q,lv){var a=q.a,b=q.b,ans=q.ans,n=lv.opts,c;
  if(lv.id==='e')c=[a*(b+1),a*(b-1),a*(b+2),a*(b-2),ans+1,ans-1,ans+2,ans+10];
  else if(lv.id==='m')c=[a*(b+1),a*(b-1),(a+1)*b,(a-1)*b,ans+1,ans-1,ans+2,ans-2,ans+10];
  else{var sw=ans>=10&&ans%10?(ans%10)*10+Math.floor(ans/10):-1;c=[a*(b+1),a*(b-1),(a+1)*b,(a-1)*b,ans+1,ans-1,ans+2,ans-2,sw,ans+10,ans-10];}
  var seen={},pool=[];seen[ans]=1;c.forEach(function(x){if(x>0&&x<=99&&!seen[x]){seen[x]=1;pool.push(x);}});
  var near=shuffle(pool.slice(0,lv.id==='h'?6:5)),rest=shuffle(pool.slice(lv.id==='h'?6:5)),pick=near.concat(rest).slice(0,n-1);
  for(var g=1;pick.length<n-1&&g<200;g++){var x=ans+g*(g%2?1:-1);if(x>0&&!seen[x]){seen[x]=1;pick.push(x);}}
  return shuffle([ans].concat(pick));}

// ---------- 小圖：a 有 b 個（b 排，每排 a 個） ----------
function arrayHTML(a,b,emo,max){emo=emo||'⭐';var rows='';for(var r=0;r<b;r++){var s='';for(var k=0;k<a;k++)s+='<i>'+emo+'</i>';rows+='<div class="mu-row"><span class="mu-rl">'+(r+1)+'</span>'+s+'</div>';}
  return '<div class="mu-arr'+(a*b>40?' small':'')+'">'+rows+'</div>';}
function addStr(a,b){var p=[];for(var i=0;i<b;i++)p.push(a);return p.join(' ＋ ')+' ＝ '+(a*b);}

// ---------- 首頁（九九乘法） ----------
function runPlain(key){var x=window.ZYP.peek(key);return (x.stars?'🌟×'+x.stars+'・':'')+'闖關 '+x.runs+'/3';}
function hub(){stopSay();API.hud();var d=D();
  var html='<div class="muted">🏠 太空基地 › ✖️ 九九乘法</div><div class="ship">🚀</div><h1>九九乘法太空射擊</h1><p class="sub">先學算法 → 看口訣表 → 開太空船打中正確答案！</p>';
  html+='<div class="mu-steps"><button class="planet mu-big" id="mu-learn" style="background:linear-gradient(135deg,#4dabf7,#7950f2)"><div class="orb">📖</div><div class="pname">① 先學算法</div><div class="pstars">乘法就是「一樣多的連加」'+(d.lesson?'・✅ 看過了':'')+'</div></button>'+
    '<button class="planet mu-big" id="mu-table" style="background:linear-gradient(135deg,#38d9a9,#1c7ed6)"><div class="orb">📋</div><div class="pname">② 口訣表</div><div class="pstars">1～9 的乘法・小撇步・點一下聽</div></button></div>';
  html+='<h2 style="margin-top:14px">③ 太空射擊（選等級）</h2>';
  LV.forEach(function(lv){
    html+='<div class="card mu-lv"><div class="mu-lvhead" style="background:'+lv.color+'"><b>'+lv.icon+' '+lv.name+'</b></div><p class="mu-desc">'+esc(lv.desc)+'</p><div class="mu-picks">';
    picksOf(lv).forEach(function(p){var k=keyOf(lv,p);
      html+='<button class="mu-pick'+(p==='all'||p==='mix'?' wide':'')+'" data-lv="'+lv.id+'" data-p="'+p+'"><b>'+(p==='all'?'🚀 '+lv.segs.join('、')+' 的乘法一起練':p==='mix'?'🌈 全表混合 1～9':'只練 ×'+p+'（'+p+' 的乘法）')+'</b><small>'+runPlain(k)+(d.best[k]?'・最高 '+d.best[k]+' 分':'')+'</small></button>';});
    html+='</div></div>';});
  html+='<div class="card rulecard"><b>📏 規則</b><ul><li>每一回 9～10 題：題目出現後，點（射擊）寫著正確答案的隕石</li><li>第一次就打中 <b>8 成</b>以上＝過關；過關 <b>3 次</b>拿 1 顆星 🌟（3 次的題目盡量不一樣）</li><li>打錯或時間到：扣 1 顆 ❤️，會顯示正確算式和口訣，那題等一下再考一次</li><li>❤️ 用完這一回就結束；連續答對有 🔥 連擊加分</li></ul></div>';
  html+='<p class="muted center">等級分法：台灣課本先教 2、5、4、8，再教 3、6、9、7；這裡依難易分成三級，每級也可以只練其中一段。</p>';
  html+='<button class="btn ghost" id="mu-back">⬅ 回太空基地</button>';
  API.h(html);
  $('mu-learn').onclick=function(){lesson(0);};$('mu-table').onclick=function(){table(2);};$('mu-back').onclick=API.back;
  [].forEach.call(document.querySelectorAll('.mu-pick'),function(b){b.onclick=function(){start(b.getAttribute('data-lv'),b.getAttribute('data-p'));};});}

// ---------- ① 先學算法（一步一步） ----------
function plates(a,b,hl){var h='<div class="mu-plates">';for(var i=0;i<b;i++){var s='';for(var k=0;k<a;k++)s+='<i>⭐</i>';h+='<div class="mu-plate'+(hl!=null&&i<=hl?' on':'')+'"><div class="mu-pstars">'+s+'</div>'+(hl!=null&&i<=hl?'<span class="mu-sum">'+(a*(i+1))+'</span>':'')+'</div>';}return h+'</div>';}
function gridHTML(){var row='',col='',r,c,k;
  for(r=0;r<3;r++){k='';for(c=0;c<4;c++)k+='<i>⭐</i>';row+='<div class="g">'+k+'</div>';}
  for(c=0;c<4;c++){k='';for(r=0;r<3;r++)k+='<i>⭐</i>';col+='<div class="g">'+k+'</div>';}
  return '<div class="mu-swap"><div><div class="mu-gr rows">'+row+'</div><p>橫的看：4 有 3 個<br><b>4 × 3 ＝ 12</b></p></div><div><div class="mu-gr cols">'+col+'</div><p>直的看：3 有 4 個<br><b>3 × 4 ＝ 12</b></p></div></div>';}
var LSTEPS=[
  {cap:'每盤有 <b>4</b> 顆星星，有 <b>3</b> 盤，共有幾顆星星？',say:['mt_intro'],show:function(){return plates(4,3);}},
  {cap:'一盤一盤加起來：<b>4 ＋ 4 ＋ 4 ＝ 12</b>',say:['mt_add'],show:function(){return plates(4,3,2);}},
  {cap:'<b>4 有 3 個</b>，也可以說是 <b>4 的 3 倍</b>',say:['mt_have'],show:function(){return plates(4,3,2);}},
  {cap:'4 的 3 倍是 12，用乘法算式記下來：',say:['mt_times','mx_4_3'],show:function(){return plates(4,3,2)+'<div class="mu-bigeq">4 × 3 ＝ 12</div><div class="mu-read">讀作「四乘以三等於十二」</div>';}},
  {cap:'乘號<b>前面</b>寫「每盤有幾顆」，<b>後面</b>寫「有幾盤」',say:['mt_order'],show:function(){return '<div class="mu-label"><span><b>4</b><small>每盤 4 顆</small></span><span class="op">×</span><span><b>3</b><small>有 3 盤</small></span><span class="op">＝</span><span><b>12</b><small>共 12 顆</small></span></div>';}},
  {cap:'換個方向看：橫的看是 <b>4 有 3 個（4 × 3）</b>，直的看是 <b>3 有 4 個（3 × 4）</b>，答案都是 12',say:['mt_swap'],show:function(){return gridHTML();}},
  {cap:'自己排排看！按 ＋ － 改變「每盤幾顆」和「幾盤」',say:['mt_build'],build:true}];
function lesson(k){stopSay();var st=LSTEPS[k];var d=D();
  var html='<div class="muted">✖️ 九九乘法 › 📖 先學算法（'+(k+1)+' / '+LSTEPS.length+'）</div><div class="progress"><i style="width:'+((k+1)/LSTEPS.length*100)+'%"></i></div>';
  html+='<div class="card mu-lesson"><p class="mu-cap">'+st.cap+'</p><div id="mu-show">'+(st.build?'':st.show())+'</div></div>';
  html+='<div class="mu-nav"><button class="btn ghost" id="mu-prev"'+(k?'':' disabled')+'>⬅ 上一步</button><button class="btn blue" id="mu-say">🔊 再聽一次</button><button class="btn" id="mu-next">'+(k<LSTEPS.length-1?'下一步 ➡':'去看口訣表 📋')+'</button></div>';
  if(k===LSTEPS.length-1)html+='<button class="btn gold" id="mu-go">🚀 直接去射擊挑戰</button>';
  html+='<button class="btn ghost" id="mu-back">⬅ 回九九乘法</button>';
  API.h(html);
  if(st.build)builder($('mu-show'),4,3);
  $('mu-say').onclick=function(){say(st.say);};
  setTimeout(function(){say(st.say);},250);
  $('mu-prev').onclick=function(){if(k)lesson(k-1);};
  $('mu-next').onclick=function(){if(k<LSTEPS.length-1)lesson(k+1);else{d.lesson=1;API.save();table(2);}};
  if($('mu-go'))$('mu-go').onclick=function(){d.lesson=1;API.save();hub();};
  $('mu-back').onclick=hub;}
function builder(host,a,b){
  function render(){host.innerHTML='<div class="mu-build"><div class="mu-ctl"><span>每盤</span><button data-k="a-">－</button><b>'+a+'</b><button data-k="a+">＋</button><span>顆</span></div>'+
     '<div class="mu-ctl"><span>有</span><button data-k="b-">－</button><b>'+b+'</b><button data-k="b+">＋</button><span>盤</span></div></div>'+plates(a,b,b-1)+
     '<div class="mu-addline">'+addStr(a,b)+'</div><div class="mu-bigeq">'+a+' × '+b+' ＝ '+(a*b)+'</div><div class="mu-read">'+a+' 的 '+b+' 倍・口訣「'+kj(a,b)+'」</div><button class="btn blue" id="mu-bsay">🔊 聽算式</button>';
    [].forEach.call(host.querySelectorAll('[data-k]'),function(bt){bt.onclick=function(){var k=bt.getAttribute('data-k');if(k==='a-')a=Math.max(1,a-1);if(k==='a+')a=Math.min(9,a+1);if(k==='b-')b=Math.max(1,b-1);if(k==='b+')b=Math.min(9,b+1);render();say('mx_'+a+'_'+b);};});
    host.querySelector('#mu-bsay').onclick=function(){say('mx_'+a+'_'+b);};}
  render();}

// ---------- ② 口訣表 ----------
var RULE={1:'1 的幾倍，答案就是幾：1 × 7 ＝ 7',2:'答案都是雙數；2 × 幾＝幾＋幾，例：2 × 6 ＝ 6 ＋ 6 ＝ 12',3:'每次多 3；把答案的數字加起來，會是 3、6、9 輪流出現（例：27 → 2＋7＝9）',
  4:'先算 2 的乘法，再加倍：4 × 6 → 2 × 6 ＝ 12，12 ＋ 12 ＝ 24',5:'乘以單數，個位是 5；乘以雙數，個位是 0（5 × 7 ＝ 35、5 × 8 ＝ 40）',6:'6 × 4 ＝ 5 × 4 再加 4 ＝ 20 ＋ 4 ＝ 24（5 的乘法再多加一次）',
  7:'每次多 7；7 × 3 ＝ 5 × 3 ＋ 2 × 3 ＝ 15 ＋ 6 ＝ 21',8:'先算 4 的乘法，再加倍；個位照 8、6、4、2、0 輪流出現',9:'9 × 4 ＝ 40 － 4 ＝ 36；答案的十位比乘數少 1，兩個數字加起來是 9；還可以用手指算 👇'};
var RSAY={1:['mr_1'],2:['mr_2','mr_2b'],3:['mr_3'],4:['mr_4'],5:['mr_5','mr_5b'],6:['mr_6','mx_6_4'],7:['mr_7','mx_7_3'],8:['mr_8','mr_8b'],9:['mr_9','mx_9_4']};
function table(a){stopSay();
  var html='<div class="muted">✖️ 九九乘法 › 📋 口訣表</div><div class="mu-tabs">';
  for(var i=1;i<=9;i++)html+='<button class="mu-tab'+(i===a?' on':'')+'" data-a="'+i+'">'+i+'</button>';
  html+='</div><h2 class="center">'+a+' 的乘法</h2><div class="card mu-rule"><b>💡 小撇步</b><p>'+esc(RULE[a])+'</p><button class="btn blue" id="mu-rsay">🔊 聽小撇步</button></div>';
  if(a===9)html+='<div class="card mu-finger"><b>🖐️ 手指算 9 的乘法</b><p class="muted">伸出 10 根手指，要算 9 × 幾，就彎下左邊數來第幾根：左邊剩下的是十位，右邊剩下的是個位。點一根手指試試看！</p><div class="mu-hands" id="mu-hands"></div><div class="mu-fres" id="mu-fres">點一根手指</div><button class="btn blue" id="mu-fsay">🔊 聽手指算法</button></div>';
  html+='<div class="card mu-tbl">';
  for(var b=1;b<=9;b++)html+='<button class="mu-trow" data-b="'+b+'"><span class="eq">'+a+' × '+b+' ＝ <b>'+(a*b)+'</b></span><span class="kj">'+kj(a,b)+'</span><span class="sp">🔊</span></button><div class="mu-tvis" id="mu-tv'+b+'"></div>';
  html+='</div><button class="btn blue" id="mu-all">🔊 從 '+a+' × 1 唸到 '+a+' × 9</button>';
  html+='<p class="muted mu-note">口訣照台灣課本「被乘數在前」的寫法（7 × 3 寫「七三二十一」），積小於 10 加「得」；2 × 5、5 × 2 有的課本寫「得十」。語音唸課本的讀法：「七乘以三等於二十一」。</p>';
  html+='<button class="btn gold" id="mu-go">🚀 射擊練習：只練 '+a+' 的乘法</button><button class="btn ghost" id="mu-back">⬅ 回九九乘法</button>';
  API.h(html);
  [].forEach.call(document.querySelectorAll('.mu-tab'),function(t){t.onclick=function(){table(+t.getAttribute('data-a'));};});
  $('mu-rsay').onclick=function(){say(RSAY[a]);};
  [].forEach.call(document.querySelectorAll('.mu-trow'),function(r){r.onclick=function(){var b=+r.getAttribute('data-b');
    [].forEach.call(document.querySelectorAll('.mu-tvis'),function(v){v.innerHTML='';});[].forEach.call(document.querySelectorAll('.mu-trow'),function(x){x.classList.toggle('on',x===r);});
    $('mu-tv'+b).innerHTML='<div class="mu-vis"><div class="mu-addline">'+a+' 有 '+b+' 個：'+addStr(a,b)+'</div>'+arrayHTML(a,b)+'</div>';say('mx_'+a+'_'+b);};});
  $('mu-all').onclick=function(){var rows=document.querySelectorAll('.mu-trow');
    function hl(b){[].forEach.call(rows,function(x,i){x.classList.toggle('on',i===b-1);});}
    (function row(b){if(b>9||!rows[0].isConnected){hl(0);return;}hl(b);say('mx_'+a+'_'+b,function(){setTimeout(function(){row(b+1);},200);});})(1);};
  if(a===9)fingers();
  $('mu-go').onclick=function(){var lv=LV.filter(function(l){return l.segs.indexOf(a)>=0;})[0];start(lv.id,String(a));};
  $('mu-back').onclick=hub;}
function fingers(){var host=$('mu-hands');var bent=0;
  function render(){var h='';for(var i=1;i<=10;i++)h+=(i===6?'<span class="gap"></span>':'')+'<button class="mu-f'+(i===bent?' bent':'')+'" data-i="'+i+'" aria-label="第 '+i+' 根手指"><i></i><small>'+i+'</small></button>';host.innerHTML=h;
    [].forEach.call(host.querySelectorAll('.mu-f'),function(f){f.onclick=function(){var i=+f.getAttribute('data-i');if(i>9){$('mu-fres').innerHTML='9 的乘法只要算到 9 × 9，點 1～9 根就好';return;}bent=i;render();
      $('mu-fres').innerHTML='彎下第 <b>'+i+'</b> 根 → 左邊 <b>'+(i-1)+'</b> 根（十位）、右邊 <b>'+(10-i)+'</b> 根（個位）<br><span class="mu-bigeq small">9 × '+i+' ＝ '+(9*i)+'</span>';say('mx_9_'+i);};});}
  render();$('mu-fsay').onclick=function(){say(['mr_9f','mr_9g']);};}

// ---------- ③ 太空射擊 ----------
var G=null;
function start(lvId,pick){stopSay();var lv=LVBY[lvId];var key=keyOf(lv,pick);
  var qs=makeSet(lv,pick,window.ZYP.used(key));
  G={lv:lv,pick:pick,key:key,qs:qs,base:qs.length,idx:0,first:0,score:0,combo:0,maxCombo:0,lives:lv.lives,wrong:[],sigs:qs.map(function(q){return q.sig;}),t0:Date.now(),over:false,tok:Math.random()};
  var noTimer=window.ZYP.secs('choice')===0;G.sec=noTimer?0:lv.sec;
  var html='<div class="mu-game"><div class="mu-top"><button class="mu-x" id="mu-quit" aria-label="離開">✖</button><span class="mu-lvname">'+lv.icon+' '+lv.name+'・'+esc(pickName(lv,pick))+'</span><span id="mu-lives"></span><span class="mu-score">⭐ <b id="mu-score">0</b></span><span class="mu-combo" id="mu-combo"></span></div>'+
    '<div class="mu-qbar"><span class="mu-prog" id="mu-prog"></span><div class="mu-q" id="mu-q"></div><button class="mu-spk" id="mu-spk" aria-label="聽題目">🔊</button></div>'+
    '<div class="mu-timer" id="mu-timer"><i></i></div><div class="mu-arena" id="mu-arena"><div class="mu-ship" id="mu-ship">🚀</div><div class="mu-msg" id="mu-msg"></div></div></div>';
  API.h(html);
  $('mu-quit').onclick=function(){if(confirm('要離開這一回嗎？（這一回不會算分）')){G.over=true;stopSay();hub();}};
  $('mu-spk').onclick=function(){var q=G.qs[G.idx];if(q)say('mq_'+q.a+'_'+q.b);};
  sizeArena();window.addEventListener('resize',onResize);
  ask();setTimeout(function(){if($('mu-arena')){sizeArena();layoutLanes();}},120);}
function onResize(){if(!G||!$('mu-arena')){window.removeEventListener('resize',onResize);return;}sizeArena();layoutLanes();}
function sizeArena(){var ar=$('mu-arena');if(!ar)return;var top=ar.getBoundingClientRect().top;var h=Math.round(window.innerHeight-top-14);h=Math.max(300,Math.min(h,780));ar.style.height=h+'px';}
function hearts(){var s='';for(var i=0;i<G.lv.lives;i++)s+=i<G.lives?'❤️':'🖤';$('mu-lives').innerHTML=s;}
function ask(){if(G.over)return;var q=G.qs[G.idx];if(!q){finish();return;}
  var ar=$('mu-arena');if(!ar)return;
  [].forEach.call(ar.querySelectorAll('.mu-t,.mu-help,.mu-fx'),function(e){e.remove();});
  $('mu-msg').innerHTML='';hearts();
  $('mu-prog').textContent=(Math.min(G.idx+1,G.qs.length))+' / '+G.qs.length+(q.retried?' 🔁':'');
  $('mu-q').innerHTML=q.a+' × '+q.b+' ＝ <span class="mu-qm">?</span>';
  $('mu-score').textContent=G.score;$('mu-combo').textContent=G.combo>=2?'🔥×'+G.combo:'';
  var opts=options(q,G.lv);q.opts=opts;
  G.cur={q:q,answered:false,targets:[],tStart:0,tLeft:G.sec,started:false,shownAt:Date.now()};
  var W=ar.clientWidth,sz=G.lv.opts>=5?74:G.lv.opts===4?82:92;sz=Math.round(sz*Math.max(0.85,Math.min(1.25,Math.min(W/700,ar.clientHeight/520))));
  opts.forEach(function(v,i){var el=document.createElement('button');el.className='mu-t k'+(i%5);el.style.width=el.style.height=sz+'px';el.innerHTML='<span>'+v+'</span>';el.setAttribute('data-v',v);el.setAttribute('aria-label','答案 '+v);
    var t={el:el,v:v,lane:i,sz:sz,x:Math.random()*(Math.max(10,W-sz)),dir:Math.random()<0.5?-1:1,sp:G.lv.speed*(0.75+Math.random()*0.5),ph:Math.random()*6.28,dead:false};
    el.addEventListener('pointerdown',function(e){e.preventDefault();shoot(t);});
    ar.appendChild(el);G.cur.targets.push(t);});
  // 每條跑道各一個目標，速度不同；同一題的目標不會重疊
  shuffleLanes();layoutLanes();
  var tb=$('mu-timer');tb.className='mu-timer'+(G.sec?' wait':' off');tb.firstChild.style.width='100%';
  G.lastT=0;loop(G.tok,G.cur);
  setTimeout(function(){if(G.cur&&G.cur.q===q&&!G.cur.answered)say('mq_'+q.a+'_'+q.b,function(){startTimer(q);});},250);
  setTimeout(function(){startTimer(q);},5500);}
function shuffleLanes(){var ls=shuffle(G.cur.targets.map(function(t,i){return i;}));G.cur.targets.forEach(function(t,i){t.lane=ls[i];});}
function layoutLanes(){if(!G||!G.cur)return;var ar=$('mu-arena');if(!ar)return;var H=ar.clientHeight,n=G.cur.targets.length;var usable=H-120;
  G.cur.targets.forEach(function(t){t.y=12+(n===1?0:t.lane*(usable-t.sz)/(Math.max(1,n-1)));});}
function startTimer(q){if(!G||!G.cur||G.cur.q!==q||G.cur.started||G.cur.answered||!G.sec)return;G.cur.started=true;$('mu-timer').className='mu-timer run';}
function loop(tok,cur){var last=0;
  function f(ts){if(!G||G.tok!==tok||G.cur!==cur||G.over)return;var ar=$('mu-arena');if(!ar||!ar.isConnected)return;
    var dt=last?Math.min(0.05,(ts-last)/1000):0;last=ts;if(document.hidden)dt=0;var W=ar.clientWidth;
    if(!cur.answered){cur.targets.forEach(function(t){if(t.dead)return;t.x+=t.dir*t.sp*dt;var mx=W-t.sz;if(t.x<0){t.x=0;t.dir=1;}if(t.x>mx){t.x=mx;t.dir=-1;}t.ph+=dt*2.2;
        t.el.style.transform='translate('+t.x.toFixed(1)+'px,'+(t.y+Math.sin(t.ph)*6).toFixed(1)+'px)';});
      if(cur.started&&G.sec){cur.tLeft-=dt;var p=Math.max(0,cur.tLeft/G.sec);var tb=$('mu-timer');tb.firstChild.style.width=(p*100)+'%';tb.classList.toggle('low',cur.tLeft<=3);
        if(cur.tLeft<=0){miss(null);}}}
    requestAnimationFrame(f);}
  requestAnimationFrame(f);}
function center(el){var ar=$('mu-arena').getBoundingClientRect(),r=el.getBoundingClientRect();return [r.left-ar.left+r.width/2,r.top-ar.top+r.height/2];}
function laser(to){var ar=$('mu-arena'),ship=$('mu-ship');var s=center(ship),t=center(to);var dx=t[0]-s[0],dy=t[1]-s[1];var len=Math.sqrt(dx*dx+dy*dy),ang=Math.atan2(dy,dx)*180/Math.PI;
  ship.style.transform='translateX(-50%) rotate('+(ang+90+(-45))+'deg)';
  var l=document.createElement('div');l.className='mu-laser mu-fx';l.style.left=s[0]+'px';l.style.top=s[1]+'px';l.style.width=len+'px';l.style.transform='rotate('+ang+'deg)';ar.appendChild(l);setTimeout(function(){l.remove();},260);}
function boom(el,good){var ar=$('mu-arena');var c=center(el);for(var i=0;i<(good?14:6);i++){var p=document.createElement('i');p.className='mu-p mu-fx'+(good?'':' bad');p.style.left=c[0]+'px';p.style.top=c[1]+'px';
    var a=Math.random()*6.28,d=40+Math.random()*70;p.style.setProperty('--dx',(Math.cos(a)*d).toFixed(0)+'px');p.style.setProperty('--dy',(Math.sin(a)*d).toFixed(0)+'px');ar.appendChild(p);setTimeout((function(x){return function(){x.remove();};})(p),700);}}
function floatTxt(el,txt,cls){var ar=$('mu-arena');var c=center(el);var f=document.createElement('div');f.className='mu-float mu-fx '+(cls||'');f.style.left=c[0]+'px';f.style.top=c[1]+'px';f.textContent=txt;ar.appendChild(f);setTimeout(function(){f.remove();},900);}
function note(q,v,ok,timeout){try{if(window.ZYCloud)window.ZYCloud.noteAnswer({area:'數學',title:'九九乘法：'+G.lv.name+'・'+pickName(G.lv,G.pick),key:G.key,prompt:q.a+' × '+q.b+' ＝ ?',expected:q.ans,answer:timeout?'⏰超時':String(v),ok:ok,timeout:!!timeout,ms:Date.now()-G.cur.shownAt,retried:!!q.retried});}catch(e){}}
function shoot(t){var cur=G&&G.cur;if(!cur||cur.answered||t.dead||G.over)return;ac();sfx('pew');laser(t.el);
  var q=cur.q;if(t.v===q.ans){cur.answered=true;t.dead=true;sfx('boom');boom(t.el,true);t.el.classList.add('hit');
    if(!q.retried)G.first++;G.combo++;G.maxCombo=Math.max(G.maxCombo,G.combo);var pts=10+Math.min(G.combo-1,5)*2;G.score+=pts;floatTxt(t.el,'+'+pts,'good');
    $('mu-score').textContent=G.score;$('mu-combo').textContent=G.combo>=2?'🔥×'+G.combo:'';$('mu-timer').className='mu-timer stop';
    note(q,t.v,true,false);
    $('mu-q').innerHTML=q.a+' × '+q.b+' ＝ <span class="mu-qa">'+q.ans+'</span>';
    $('mu-msg').innerHTML='<div class="mu-okmsg">✅ '+q.a+' × '+q.b+' ＝ '+q.ans+'<small>口訣「'+kj(q.a,q.b)+'」</small></div>';
    var gone=false;function next(){if(gone)return;gone=true;if(G.cur===cur&&!G.over){G.idx++;ask();}}
    say('mx_'+q.a+'_'+q.b,function(){setTimeout(next,250);});setTimeout(next,3600);}
  else{t.el.classList.add('wrong');floatTxt(t.el,'✖','bad');miss(t);}}
function miss(t){var cur=G.cur;if(cur.answered)return;cur.answered=true;var q=cur.q;var timeout=!t;
  sfx('bad');if(t)boom(t.el,false);G.combo=0;$('mu-combo').textContent='';G.lives--;hearts();$('mu-timer').className='mu-timer stop';
  note(q,t?t.v:'',false,timeout);
  if(!q.retried){G.wrong.push({q:q.a+' × '+q.b,ans:q.ans,input:timeout?'⏰':String(t.v)});var r=Q(q.a,q.b);r.retried=true;G.qs.push(r);}
  cur.targets.forEach(function(x){if(x.v===q.ans)x.el.classList.add('right');});
  var ar=$('mu-arena');var hp=document.createElement('div');hp.className='mu-help';
  hp.innerHTML='<div class="mu-hbox"><div class="mu-htitle">'+(timeout?'⏰ 時間到！':'差一點點！')+' 正確答案是 <b>'+q.ans+'</b></div><div class="mu-bigeq">'+q.a+' × '+q.b+' ＝ '+q.ans+'</div><div class="mu-read">口訣「'+kj(q.a,q.b)+'」・'+q.a+' 有 '+q.b+' 個</div>'+
    '<div class="mu-addline">'+addStr(q.a,q.b)+'</div>'+arrayHTML(q.a,q.b)+(G.lives<=0?'<p class="mu-out">❤️ 用完了，這一回結束</p>':'')+
    '<div class="mu-hbtns"><button class="btn blue" id="mu-hsay">🔊 再聽一次</button><button class="btn" id="mu-hnext">'+(G.lives<=0?'看結果 ➡':'知道了，繼續 ➡')+'</button></div></div>';
  setTimeout(function(){if(!ar.isConnected)return;ar.appendChild(hp);$('mu-hsay').onclick=function(){say('mx_'+q.a+'_'+q.b);};
    $('mu-hnext').onclick=function(){stopSay();if(G.lives<=0)finish();else{G.idx++;ask();}};say('mx_'+q.a+'_'+q.b);},t?650:200);}
function finish(){if(G.over)return;G.over=true;stopSay();window.removeEventListener('resize',onResize);
  var lv=G.lv,d=D(),c=G.first,base=G.base,ended=G.lives<=0&&G.idx<G.qs.length-1;
  var perfect=c===base&&!G.wrong.length;
  var best=d.best[G.key]||0,newBest=G.score>best;if(newBest)d.best[G.key]=G.score;
  d.log.push({date:new Date().toISOString(),key:G.key,lv:lv.id,pick:G.pick,score:G.score,first:c,base:base,combo:G.maxCombo,lives:G.lives,wrong:G.wrong.slice(0,12)});if(d.log.length>60)d.log=d.log.slice(-60);API.save();
  var html='<div class="muted">✖️ 九九乘法 › '+lv.icon+' '+lv.name+'・'+esc(pickName(lv,G.pick))+'</div><div class="card center mu-res"><div class="mu-resbig">'+(ended?'💥 愛心用完了':c>=window.ZYP.passNeed(base)?'🎉 任務完成！':'💪 完成這一回')+'</div>'+
    '<div class="mu-resrow"><span>⭐ 分數 <b>'+G.score+'</b>'+(newBest?' 🏆新紀錄':'')+'</span><span>🎯 第一次就打中 <b>'+c+' / '+base+'</b></span><span>🔥 最高連擊 <b>'+G.maxCombo+'</b></span></div></div><div id="runres"></div>';
  if(G.wrong.length)html+='<div class="card"><b>📝 要再練的算式</b><ul class="list">'+G.wrong.map(function(w){var p=w.q.split(' × ');return '<li>'+w.q+' ＝ <b>'+w.ans+'</b>　<span class="muted">口訣「'+kj(+p[0],+p[1])+'」・你點了 '+esc(w.input)+'</span></li>';}).join('')+'</ul></div>';
  html+='<button class="btn" id="mu-again">🚀 再玩一次（換新題）</button><button class="btn blue" id="mu-tbl">📋 看 '+(segsOf(lv,G.pick).length===1?G.pick+' 的':'')+'口訣表</button><button class="btn ghost" id="mu-hub">⬅ 回九九乘法</button>';
  API.h(html);
  var res=window.ZYP.clear(G.key,{first:c,base:base,perfect:perfect,used:G.sigs,title:'九九乘法：'+lv.name+'・'+pickName(lv,G.pick),src:'數學',into:$('runres')});
  $('runres').insertAdjacentHTML('afterbegin',resHTML(res));
  if(res.ok)sfx('win');say(res.ok?(perfect?'m_ok3':'m_done'):'m_done2');API.hud();
  var g=G;$('mu-again').onclick=function(){start(g.lv.id,g.pick);};$('mu-tbl').onclick=function(){var s=segsOf(g.lv,g.pick);table(s.length===1?s[0]:s[0]);};$('mu-hub').onclick=hub;}

function resHTML(res){var s3=function(n){var s='';for(var i=0;i<3;i++)s+=i<n?'⭐':'☆';return s;};var h='<div class="card center runcard'+(res.ok?' ok':'')+'">';
  if(res.got)h+='<div class="runbig">🌟 闖關 3 / 3，拿到星星！</div><div class="runrow">⭐⭐⭐</div>';
  else if(res.ok)h+='<div class="runbig">✅ 過關！闖關 '+res.runs+' / 3</div><div class="runrow">'+s3(res.runs)+'</div><div class="muted">再過關 '+(3-res.runs)+' 次（題目會換新的）就能拿到 1 顆星</div>';
  else h+='<div class="runbig">💪 這次還沒過關（闖關 '+res.runs+' / 3）</div><div class="runrow">'+s3(res.runs)+'</div><div class="muted">要第一次就打中 '+res.need+' 題以上才算過關</div>';
  return h+'</div>';}

// ---------- 家長專區 ----------
function parentsCard(){var d=D();
  var html='<div class="card"><h2>✖️ 九九乘法紀錄</h2><p class="muted" style="margin:0 0 6px">太空射擊每回 9～10 題，算第一次就打中的題數；過關 3 次拿 1 顆星</p>';
  LV.forEach(function(lv){html+='<p style="margin:6px 0 2px"><b>'+lv.icon+' '+lv.name+'</b></p><div class="muted" style="font-size:14px">'+picksOf(lv).map(function(p){var k=keyOf(lv,p);var x=window.ZYP.peek(k);return esc(pickName(lv,p))+'：'+(x.stars?'🌟×'+x.stars+' ':'')+'闖關 '+x.runs+'/3'+(d.best[k]?'・最高 '+d.best[k]+' 分':'');}).join('<br>')+'</div>';});
  var logs=d.log.slice().reverse().slice(0,12);
  html+='<h3 style="margin:10px 0 4px">最近練習</h3>'+(logs.length?'<ul class="list">'+logs.map(function(g){var dt=new Date(g.date);var ds=(dt.getMonth()+1)+'/'+dt.getDate()+' '+('0'+dt.getHours()).slice(-2)+':'+('0'+dt.getMinutes()).slice(-2);var lv=LVBY[g.lv]||LV[0];
    return '<li style="display:block"><div style="display:flex;justify-content:space-between"><span>'+ds+'　'+lv.icon+' '+esc(pickName(lv,g.pick))+'</span><b>'+g.first+' / '+g.base+'</b></div>'+(g.wrong&&g.wrong.length?'<div class="muted">錯：'+g.wrong.map(function(w){return esc(w.q)+' ＝ '+w.ans+'（點 '+esc(w.input)+'）';}).join('；')+'</div>':'')+'</li>';}).join('')+'</ul>':'<p class="muted">還沒有九九乘法紀錄</p>');
  html+='<button class="btn blue" id="test-voice-mul" style="font-size:18px">🔊 測試九九乘法語音（應唸「七乘以八等於多少？」「七乘以八等於五十六」）</button></div>';
  return html;}
function bindParents(){var b=$('test-voice-mul');if(b)b.onclick=function(){say(['mq_7_8','mx_7_8']);};}
function badges(){return LV.filter(function(lv){return window.ZYP.done(keyOf(lv,'all'));}).length;}

window.ZYMul={init:function(api){API=api;},open:hub,parentsCard:parentsCard,bindParents:bindParents,badges:badges,
  _t:{cn:cn,kj:kj,eqRead:eqRead,textOf:textOf,LV:LV,makeSet:makeSet,options:options,segsOf:segsOf,keyOf:keyOf,picksOf:picksOf,start:start,lesson:lesson,table:table,hub:hub,get G(){return G;},shoot:shoot,TXT:TXT}};
})();
