/* 共用的 AudioContext：背景音樂（music.js）與音效（sfx.js）用同一個，不必各開一個音訊管線
 *   第一次需要時才建立；瀏覽器不支援 Web Audio 時回傳 null。 */
let ctx = null;
export function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) { try { ctx = new AC(); } catch { /* 無法建立（例如裝置沒有音訊輸出）：維持 null */ } }
  }
  return ctx;
}
