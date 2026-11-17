/* Local Storage 包裝（不可用時改用記憶體）與儲存鍵名 */

export const KEY_BOOK = 'untouchable11.solutions.v1';
export const KEY_BOARDS = 'untouchable11.boards.v1';     // 每個難度目前的盤面（自動暫存；登入時會同步到雲端，換裝置可接續遊玩）
export const KEY_SET = 'untouchable11.settings.v1';      // 暱稱、語言、背景、音量、額外關卡（登入時與雲端同步）
export const KEY_WELCOME = 'untouchable11.welcome.v1';   // 是否已顯示過「規則與資訊」（初次開啟網頁時自動彈出一次）
export const KEY_SYNC = 'untouchable11.sync.v1';         // 雲端同步狀態 { uid, rev, dirty, brev, bdirty }（rev = 設定與解答冊；brev = 盤面）
export const KEY_VISIT = 'untouchable11.visit.v1';       // 造訪紀錄用的裝置代碼與最近記錄日 { id, f, d }（見 cloud/visit.js；隨機代碼，不含個人資料）
export const KEY_QUOTA = 'untouchable11.quota.v1';       // 主動同步的用量 { [uid]: { w = 第幾個 5 分鐘時段, n = 該時段已用次數 } }（每個帳號獨立計；見 cloud/sync.js 的 ACTIVE_LIMIT）
export const KEY_REDIRECT = 'untouchable11.redirect';    // 以跳轉方式登入前先做標記，回來時才知道要載入 Firebase
const PREFIX = 'untouchable11.';
// 寫入失敗（容量已滿 / 無痕模式）的鍵：之後讀取一律以記憶體裡的最新值為準，否則會讀回 localStorage 裡的舊資料（剛收錄的解答會「消失」）
const memOnly = new Set();
let warned = false;
// 版本號：每次寫入 / 刪除（含其他分頁改動）都會加 1，讓上層可以安心快取解析結果（見 storage/book.js）
const ver = {};
const bump = k => { ver[k] = (ver[k] || 0) + 1; };
export const Store = {
  mem: {}, // localStorage 不可用時的記憶體備援
  ver: k => ver[k] || 0,
  get(k, fallback) {
    if (memOnly.has(k)) return k in this.mem ? this.mem[k] : fallback;
    try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; }
    catch { return k in this.mem ? this.mem[k] : fallback; }
  },
  set(k, v) {
    this.mem[k] = v; bump(k);
    try { localStorage.setItem(k, JSON.stringify(v)); memOnly.delete(k); }
    catch {   // 改用記憶體（這次開啟網頁期間仍正常；重新整理後會遺失），並提醒一次
      memOnly.add(k);
      if (!warned) { warned = true; document.dispatchEvent(new Event('u11:storagefull')); }
    }
  },
  remove(k) {
    delete this.mem[k]; memOnly.delete(k); bump(k);
    try { localStorage.removeItem(k); } catch { /* 忽略 */ }
  },
  // 清除本遊戲在這台裝置上的所有資料
  clearAll() {
    this.mem = {}; memOnly.clear(); Object.keys(ver).forEach(bump);
    try { Object.keys(localStorage).filter(k => k.startsWith(PREFIX)).forEach(k => localStorage.removeItem(k)); } catch { /* 忽略 */ }
  },
};
// 其他分頁改了同一份存檔：讓快取失效
window.addEventListener('storage', e => { if (e.key == null) Object.keys(ver).forEach(bump); else bump(e.key); });
// 雲端同步掛鉤：存檔函式寫入本機後會呼叫（由 cloud/sync.js 登入後註冊，未登入時為空）
export const Hooks = { book: null, settings: null, boards: null };
