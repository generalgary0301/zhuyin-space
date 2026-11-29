/* v11 互動回饋（原型 A 的小太空人）＋拖曳工具（原型 B）
 * ・ZYFX.track(i,n)：題目上方的火箭進度（小太空人坐火箭飛向星球）
 * ・答對（.feedback 變成 ok）：火箭往前衝、燃料 ⛽ 飛進上方計數器；答錯：小太空人歪頭想一想
 * ・選擇題的答案按鈕都可以「拖到答題區」，也可以直接點（點選替代）
 * ・ZYFX.drag(el, targets, onDrop, onTap)：通用拖曳（手指／滑鼠），沒移動就當成點一下
 * 只做畫面效果，不改任何計分、存檔或計時規則。 */
(function(){
function $(id){return document.getElementById(id);}
function track(i,n){n=Math.max(1,n);var p=Math.max(0,Math.min(1,i/n));
  return '<div class="rtrack" data-i="'+i+'" data-n="'+n+'"><div class="rline"><i style="width:'+(p*100)+'%"></i></div>'+
    '<span class="rkt" style="left:calc('+p+' * (100% - 96px) + 4px)"><span class="rkt-r">🚀</span><span class="rkt-a">👨‍🚀</span></span><span class="rgoal">🪐</span></div>';}
function advance(){var t=document.querySelector('#app .rtrack');if(!t)return;var i=+t.getAttribute('data-i')+1,n=+t.getAttribute('data-n');var p=Math.min(1,i/n);
  var r=t.querySelector('.rkt');r.style.left='calc('+p+' * (100% - 96px) + 4px)';t.querySelector('.rline i').style.width=(p*100)+'%';
  r.classList.remove('boost');void r.offsetWidth;r.classList.add('boost');}
function think(){var t=document.querySelector('#app .rtrack .rkt');if(!t)return;t.classList.remove('think');void t.offsetWidth;t.classList.add('think');}
function fly(from,to,txt,cb){if(!from||!to){if(cb)cb();return;}var a=from.getBoundingClientRect(),b=to.getBoundingClientRect();var d=document.createElement('div');d.className='fx-flyer';d.textContent=txt||'⭐';
  d.style.left=(a.left+a.width/2-20)+'px';d.style.top=(a.top+a.height/2-20)+'px';document.body.appendChild(d);
  requestAnimationFrame(function(){requestAnimationFrame(function(){d.style.transform='translate('+(b.left+b.width/2-a.left-a.width/2)+'px,'+(b.top+b.height/2-a.top-a.height/2)+'px) scale(.6)';d.style.opacity='.3';});});
  setTimeout(function(){d.remove();to.classList.remove('fx-pop');void to.offsetWidth;to.classList.add('fx-pop');if(cb)cb();},750);}
function confetti(n){for(var i=0;i<(n||24);i++){var c=document.createElement('div');c.className='fx-confetti';c.textContent=['⭐','✨','🌟','💫'][i%4];c.style.left=(Math.random()*100)+'vw';c.style.animationDelay=(Math.random()*.4)+'s';document.body.appendChild(c);(function(x){setTimeout(function(){x.remove();},2300);})(c);}}
function hit(t,x,y){var r=t.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;}
function drag(el,targets,onDrop,onTap){var sx=0,sy=0,moved=false,pid=null;el.style.touchAction='none';el.classList.add('fx-drag');
  el.addEventListener('pointerdown',function(e){if(el.disabled||el.classList.contains('fx-used'))return;pid=e.pointerId;sx=e.clientX;sy=e.clientY;moved=false;
    window.addEventListener('pointermove',mv);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',cc);});
  function up(e){end(e,false);}function cc(e){end(e,true);}
  function mv(e){if(e.pointerId!==pid)return;var dx=e.clientX-sx,dy=e.clientY-sy;
    if(!moved&&Math.abs(dx)+Math.abs(dy)>12){moved=true;try{el.setPointerCapture(pid);}catch(_){}el.classList.add('fx-dragging');}
    if(moved){el.style.transform='translate('+dx+'px,'+dy+'px) scale(1.06)';targets().forEach(function(t){t.classList.toggle('fx-over',hit(t,e.clientX,e.clientY));});}}
  function end(e,cancel){if(e.pointerId!==pid)return;pid=null;window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',cc);var was=moved;moved=false;el.classList.remove('fx-dragging');
    var tg=(!cancel&&was)?targets().filter(function(t){return hit(t,e.clientX,e.clientY);})[0]:null;targets().forEach(function(t){t.classList.remove('fx-over');});
    if(!was)return; // 沒拖動：交給原本的 click（點選替代）
    var ok=tg?onDrop(tg):false; // 先處理放下（可能會程式點一下按鈕），再擋掉瀏覽器補送的 click
    el.__fxNoClick=Date.now();el.style.transition='transform .25s';el.style.transform='';setTimeout(function(){el.style.transition='';},270);
    if(!ok&&tg&&onTap){} }
  // 拖完放開時瀏覽器可能再送一個 click，擋掉避免重複
  el.addEventListener('click',function(e){if(el.__fxNoClick&&Date.now()-el.__fxNoClick<400){e.stopImmediatePropagation();e.preventDefault();}},true);}
// 選擇題：答案按鈕可拖到答題區（.fx-dock），放下＝點那個答案
function wireOpts(){var opts=document.querySelector('#app .opts');if(!opts||opts.__fx)return;var bs=opts.querySelectorAll('.opt');if(!bs.length)return;opts.__fx=1;
  if(opts.classList.contains('baskets'))return; // 翻牌題：拖的是卡片，由題目自己處理
  var dock=document.createElement('div');dock.className='fx-dock';dock.innerHTML='👆 點答案，或把答案<b>拖到這裡</b>';opts.parentNode.insertBefore(dock,opts);
  bs.forEach(function(b){drag(b,function(){return [dock];},function(){if(b.disabled)return false;b.click();return true;});});}
// 監看答題回饋
var lastFb=null;
function onFb(fb){if(fb===lastFb&&fb.__fxCls===fb.className)return;lastFb=fb;fb.__fxCls=fb.className;
  if(/\bok\b/.test(fb.className)){advance();var src=document.querySelector('#app .opt.ok')||document.querySelector('#app .nk.ok')||fb;var to=$('hud-fuel');fly(src,to?to.parentNode:null,'⛽');}
  else if(/\bbad\b/.test(fb.className))think();}
function scan(){var fb=document.querySelector('#app .feedback.ok, #app .feedback.bad');if(fb)onFb(fb);else lastFb=null;wireOpts();}
var pend=false;
function init(){var app=$('app');if(!app||!window.MutationObserver)return;
  new MutationObserver(function(){if(pend)return;pend=true;requestAnimationFrame(function(){pend=false;scan();});}).observe(app,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
  // 存摺拿到星星：⭐ 飛進存摺
  document.addEventListener('click',function(e){var t=e.target;if(t&&t.id==='rw-pop-ok'){var box=t.closest('.rw-pop');if(box&&/\+\s*\d/.test(box.textContent)){var bk=$('hud-bank-btn');fly(t,bk,'⭐');confetti(18);}}},true);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.ZYFX={track:track,advance:advance,think:think,fly:fly,confetti:confetti,drag:drag,hit:hit};
})();
