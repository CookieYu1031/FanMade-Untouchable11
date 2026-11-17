/* DOM 取用 */

export const $ = id => document.getElementById(id);
// 要放進 innerHTML 的玩家輸入（隨機挑戰的代碼可以是任意 4 個字）一律先跳脫
export const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
// 由右至左的語言（希伯來文 / 阿拉伯文）：版面左右對調，「上一頁」按鈕在右邊、「下一頁」在左邊
export const isRtl = () => document.documentElement.dir === 'rtl';
// 翻頁方向：← 或 A = -1（上一頁）、→ 或 D = +1（下一頁）；其他按鍵（或正在輸入文字、按著 Ctrl / Alt 時）= 0
// 由右至左的語言：方向鍵跟著按鈕位置對調（← = 下一頁、→ = 上一頁）；A / D 是旋轉拼圖的快捷鍵，不受影響
export const pageDir = e => {
  if (e.ctrlKey || e.metaKey || e.altKey || /^(TEXTAREA|INPUT)$/.test(e.target && e.target.tagName)) return 0;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === 'ArrowLeft') return isRtl() ? 1 : -1;
  if (k === 'ArrowRight') return isRtl() ? -1 : 1;
  return k === 'a' ? -1 : k === 'd' ? 1 : 0;
};
// 視窗大小改變：拖動視窗邊框時 resize 會連續觸發很多次，這裡合併成「每個畫面影格最多執行一次」（每個 fn 各自合併）
export function onResize(fn) {
  let raf = 0;
  window.addEventListener('resize', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; fn(); }); });
}
// 翻頁快捷鍵（← → 或 A D，見 pageDir）：isOn() 為真（該視窗開著且可翻頁）時呼叫 step(-1 / +1) 並攔下按鍵
export function onPageKey(isOn, step) {
  window.addEventListener('keydown', e => {
    const d = pageDir(e);
    if (!d || !isOn()) return;
    step(d); e.preventDefault();
  });
}
// 一般視窗的關閉方式：✕ 按鈕、點視窗外的暗色背景（extra = 其他也算「背景」的元素，例如外層的排版容器）；close 預設為移除 .open
export function bindModal(modal, closeBtns, close = () => modal.classList.remove('open'), extra = []) {
  [].concat(closeBtns).forEach(b => b.addEventListener('click', close));
  modal.addEventListener('click', e => { if (e.target === modal || extra.includes(e.target)) close(); });
  return close;
}
export const els = {
  board: $('board'), gGrid: $('gGrid'), gAid: $('gAid'), gPieces: $('gPieces'), gPreview: $('gPreview'), gOverlay: $('gOverlay'),
  wrap: $('boardWrap'), tray: $('tray'), title: $('levelTitle'),
  levels: $('levels'), bookInfo: $('bookInfo'), bookThumbs: $('bookThumbs'), toast: $('toast'), tools: $('pieceTools'),
};
