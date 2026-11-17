/* 拖曳與點擊吸附 —— 從拼圖盤或底板拿起拼圖、預覽吸附位置、放下 */
import { Sfx } from '../../audio/sfx.js';
import { evaluate } from '../../game/solve.js';
import { pushHistory } from '../../storage/history.js';
import { state, curPieces, dims, getP, shapeOf, clamp, clonePieces, colorOf } from '../../state/state.js';
import { els } from '../dom.js';
import { miniSVG, cellRects } from '../svg.js';
import { cellsOf } from '../../core/matrix.js';
import { settings } from '../../state/settings.js';
import { zoneRects } from '../aid-layer.js';
import { renderBoard } from '../render-board.js';
import { renderTray } from '../render-tray.js';
import { dismissHint } from '../hint.js';

// 滑鼠位置 -> 底板格座標（可為小數）
function pointerToGrid(cx, cy) {
  const r = els.board.getBoundingClientRect(), D = dims();
  // 外框 2px 邊框不屬於格子區：扣掉邊框後再換算（SVG 為 content-box，內容區正好 = 格數 × 每格像素）
  const bx = els.board.clientLeft, by = els.board.clientTop, w = els.board.clientWidth, h = els.board.clientHeight;
  return { u: (cx - r.left - bx) / w * D.cols, v: (cy - r.top - by) / h * D.rows };
}
// 依指標位置算出吸附結果：以拼圖「中心」對準指標，四捨五入到整數格，再夾進底板內。
// 指標不在底板上則回傳 null（代表放回拼圖盤）。
function snapFromPointer(cx, cy, p) {
  const D = dims(), { u, v } = pointerToGrid(cx, cy);
  if (u < 0 || v < 0 || u > D.cols || v > D.rows) return null;
  const m = shapeOf(p), w = m[0].length, h = m.length;
  return { x: clamp(Math.round(u - w / 2), 0, D.cols - w), y: clamp(Math.round(v - h / 2), 0, D.rows - h) };
}

// ---- 拖曳 ----
export function startDrag(e, id, fromTray) {
  if (e.button > 0) return;
  e.preventDefault();
  dismissHint();   // 開始玩這一關：消除骰子 / 星星按鈕的高光與提示字樣
  state.selected = id; state.chain = null;
  state.drag = { id, pid:e.pointerId, fromTray:!!fromTray, sx:e.clientX, sy:e.clientY, cx:e.clientX, cy:e.clientY, moved:false, ghost:null, before:clonePieces(curPieces()) };
  renderBoard(); renderTray();
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}
export function updateGhost() {
  const d = state.drag, p = getP(d.id);
  const m = shapeOf(p), pal = colorOf(p.id);
  if (settings.aid) {   // 輔助模式：殘影四周多 0.5 格同色透明的延伸範圍
    const cells = cellsOf(m), w = m[0].length + 1, h = m.length + 1;
    d.ghost.innerHTML = `<svg viewBox="-.5 -.5 ${w} ${h}" width="${w * state.cell}" height="${h * state.cell}" aria-hidden="true">${zoneRects(cells, pal.fill)}${cellRects(cells, pal)}</svg>`;
  } else d.ghost.innerHTML = miniSVG(m, state.cell, pal);
  placeGhost();
}
function placeGhost() {
  const d = state.drag, m = shapeOf(getP(d.id)), pad = settings.aid ? 1 : 0;   // 輔助模式的殘影四周各多 0.5 格
  // 用 transform 移動（不觸發重新排版；殘影帶有陰影濾鏡，改 left / top 每一幀都要重排重繪）
  const x = d.cx - (m[0].length + pad) * state.cell / 2, y = d.cy - (m.length + pad) * state.cell / 2;
  d.ghost.style.transform = `translate(${x}px,${y}px)`;
}
// 底板上的半透明吸附預覽
export function movePreview() {
  const d = state.drag, p = getP(d.id), snap = snapFromPointer(d.cx, d.cy, p);
  const key = snap ? [p.rot, p.flip, snap.x, snap.y, settings.aid].join() : '';
  if (key === d.prevKey) return;   // 吸附位置沒變：不重畫預覽
  d.prevKey = key;
  if (!snap) { els.gPreview.innerHTML = ''; return; }
  const cells = cellsOf(shapeOf(p)).map(([x, y]) => [snap.x + x, snap.y + y]);
  const pal = colorOf(p.id);
  els.gPreview.innerHTML = (settings.aid ? zoneRects(cells, pal.fill) : '') + `<g opacity=".55">${cellRects(cells, pal)}</g>`;   // 輔助模式：預覽也帶 0.5 格延伸範圍
}
function onMove(e) {
  const d = state.drag; if (!d) return;
  if (d.pid != null && e.pointerId !== d.pid) return;   // 多點觸控：忽略其他手指
  d.cx = e.clientX; d.cy = e.clientY;
  if (!d.moved) {
    if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 5) return; // 小位移視為點擊
    d.moved = true;
    getP(d.id).placed = false; // 拖起時先離開盤面（放開後再決定去向）
    d.ghost = document.createElement('div');
    d.ghost.className = 'ghost';
    document.body.appendChild(d.ghost);
    updateGhost();
    renderBoard(); renderTray();
  }
  if (!moveRaf) moveRaf = requestAnimationFrame(() => { moveRaf = 0; if (state.drag && state.drag.ghost) { placeGhost(); movePreview(); } });   // 指標事件可能比畫面更新頻繁：每個影格只更新一次
}
let moveRaf = 0;
function onUp(e) {
  if (state.drag && state.drag.pid != null && e.pointerId !== state.drag.pid) return;   // 其他手指離開不結束拖曳
  window.removeEventListener('pointermove', onMove);
  window.removeEventListener('pointerup', onUp);
  window.removeEventListener('pointercancel', onUp);
  const d = state.drag; state.drag = null;
  if (!d) return;
  if (!d.moved) {
    // 單純點擊：點方框內的拼圖＝選取它（可用工具列調整）；點拼圖盤的卡片＝不動作
    if (d.fromTray || e.type === 'pointercancel') state.selected = null;
    renderBoard(); renderTray();
    return;
  }
  finishPlace(d, e.clientX, e.clientY);
}
// 放下拖曳 / 吸附中的拼圖：在方框內就對齊格線放置，否則回拼圖盤並恢復預設方向
function finishPlace(d, x, y) {
  d.ghost.remove();
  els.gPreview.innerHTML = '';
  const p = getP(d.id), snap = snapFromPointer(x, y, p);
  if (snap) { p.placed = true; p.x = snap.x; p.y = snap.y; Sfx.place(); } // 吸附對齊格線；允許與他片接觸，不強制阻擋
  else { p.placed = false; p.rot = 0; p.flip = false; Sfx.back(); }
  state.selected = null; // 放下後不顯示工具列，要再調整請點一下該拼圖
  if (d.before && JSON.stringify(d.before) !== JSON.stringify(curPieces())) pushHistory(d.before);
  renderBoard(); renderTray();
  evaluate();
}
window.addEventListener('contextmenu', e => {
  if (e.target.closest && e.target.closest('.card, .pc')) e.preventDefault();   // 長按拼圖不跳出系統選單
});

// ---- 事件綁定：拼圖盤 / 底板 ----
els.tray.addEventListener('pointerdown', e => {
  const c = e.target.closest('.card'); if (c) startDrag(e, c.dataset.id, true);
});
els.gPieces.addEventListener('pointerdown', e => {
  const g = e.target.closest('.pc'); if (g) startDrag(e, g.dataset.id);
});
// 點底板空白處取消選取
els.board.addEventListener('pointerdown', e => {
  if (e.target.closest('.pc') || !state.selected) return;
  state.selected = null; renderBoard(); renderTray();
});
