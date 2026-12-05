/* 🎮 互動區門禁：要先輸入爸爸模式密碼（預設 0810）才能用。
 * ・通過後這次瀏覽期間可以進出互動區（sessionStorage 記最後活動時間）。
 * ・重新整理、或閒置 30 分鐘 → 要重新輸入。按「✖」會回原本的學習基地。
 * ・原站其他區域不需要密碼。 */
(function(){
'use strict';
var K='zyPlayGate',IDLE=30*60*1000,open=false,lastW=0;
function now(){return Date.now();}
function get(){try{return +sessionStorage.getItem(K)||0;}catch(e){return 0;}}
function set(t){try{if(t)sessionStorage.setItem(K,String(t));else sessionStorage.removeItem(K);}catch(e){}}
function valid(){var t=get();return t>0&&now()-t<IDLE;}
function pinOK(v){var R=window.ZYReward&&window.ZYReward.R?window.ZYReward.R():{};return v===(R.dadPin||'0810');}
function lock(why){open=false;set(0);document.body.classList.add('pg-locked');
  var ask=function(){window.ZYReward._pin('進入 🎮 互動區',function(){open=true;set(now());document.body.classList.remove('pg-locked');},function(){location.href='../';},
    {sub:(why?why+'・':'')+'請爸爸輸入密碼',check:pinOK,force:true});};
  if(window.ZYReward&&window.ZYReward._pin)ask();else setTimeout(function(){lock(why);},200);}
function touch(){if(!open)return;var t=now();if(t-lastW>5000){lastW=t;set(t);}}
function boot(){
  try{var n=performance.getEntriesByType('navigation')[0];if(n&&n.type==='reload')set(0);}catch(e){}
  if(valid()){open=true;set(now());}else lock('');
  ['pointerdown','keydown'].forEach(function(ev){document.addEventListener(ev,touch,true);});
  setInterval(function(){if(open&&!valid())lock('閒置超過 30 分鐘');},20000);}
window.ZYGate={valid:valid,lock:lock,K:K};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(boot,0);});else setTimeout(boot,0);
})();
