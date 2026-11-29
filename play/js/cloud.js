/* 律恩的太空學習基地・🎮 互動區 — ☁️ 雲端接點（預留，尚未接上）
 * 依 /workspace/zhuyin-tools/PARENT_ADMIN_SPEC.md：之後由「爸爸管理網站」配對律恩的 iPad，上傳練習紀錄、套用爸爸的設定。
 * 現在 enabled=false：不連網、不上傳、不改任何畫面或規則；只提供介面讓之後接 Firebase 時不必動關卡程式。
 * ・本機配對資料預定存在 localStorage['zhuyinSpace.cloud']（跟練習存檔 zhuyinSpace.v1 分開；互動區與原站共用）。
 * ・爸爸測試模式（1205）永遠不上傳。 */
(function(){
'use strict';
var CKEY='zhuyinSpace.cloud';
function paired(){try{return JSON.parse(localStorage.getItem(CKEY)||'null');}catch(e){return null;}}
/* 進度摘要（規格 4.2 progress）：不上傳 used[] 題目清單 */
function summary(S){S=S||{};var lv={},p=S.lvp||{};for(var k in p){var x=p[k]||{};lv[k]={runs:x.runs||0,stars:x.stars||0,tries:x.tries||0};}
  var r=S.reward||{};return {updatedAt:new Date().toISOString(),reward:{bal:r.bal||0,earned:r.earned||0},lvpSummary:lv,device:S.device||null};}
var timer=null,uploader=null;
function onSave(S){ // 由 app.js save() 呼叫；尚未接上時什麼都不做
  if(!API.enabled||!uploader||!paired())return;if(window.ZYDad&&window.ZYDad.on())return;
  clearTimeout(timer);timer=setTimeout(function(){try{uploader(summary(S));}catch(e){}},3000);}
var API={enabled:false,KEY:CKEY,paired:paired,summary:summary,onSave:onSave,
  /* 之後接上：ZYCloud.connect({upload:function(summary){...}, settings:function(cb){...}}) */
  connect:function(o){uploader=o&&o.upload||null;API.enabled=!!uploader;},
  pair:function(code){return Promise.reject(new Error('雲端配對尚未開放'));},
  status:function(){return API.enabled?(paired()?'已連線':'未配對'):'尚未開放（只存在這台裝置）';}};
window.ZYCloud=API;
})();
