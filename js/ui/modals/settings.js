/* 設定視窗：暱稱、語言、音樂 / 音效音量、背景、額外關卡（帳戶與重置資料在各自的模組；「參與排行」在排行榜視窗頂欄） */
import { setLang, applyI18n } from '../../i18n/i18n.js';
import { Sfx } from '../../audio/sfx.js';
import { Music } from '../../audio/music.js';
import { settings, saveSettings, saveSettingsLocal, applyTheme } from '../../state/settings.js';
import { curLevel } from '../../state/state.js';
import { $ } from '../dom.js';
import { refresh } from '../render.js';
import { renderBoard } from '../render-board.js';
import { renderLevels } from '../render-levels.js';
import { setLevel } from '../level-select.js';
import { renderSettings, renderVol } from './settings-view.js';
import { initLangPicker, isLangView, closeLangView } from './lang-picker.js';

const setModal = $('setModal');
// 問題回報：站內回報視窗（見 report.js）
$('swExtra').addEventListener('click', () => {
  settings.extra = !settings.extra; saveSettings();
  if (!settings.extra && curLevel().extra) setLevel(8); else renderLevels();   // 關閉時若停在額外難度就回到 Lv8
  renderSettings();
});
// 輔助模式（設定頁最後一項）：開關後重畫圖板即可顯示 / 隱藏提示線（見 js/ui/aid-layer.js）
$('swAid').addEventListener('click', () => { settings.aid = !settings.aid; saveSettings(); renderBoard(); renderSettings(); });
// 「參與排行」開關已移到排行榜視窗的頂欄（見 js/ui/modals/rank.js）
$('btnSettings').addEventListener('click', () => { renderSettings(); setModal.classList.add('open'); });
$('setClose').addEventListener('click', () => { if (isLangView()) closeLangView(); else setModal.classList.remove('open'); });   // 語言選擇畫面裡的 ✕ = 回到設定畫面
setModal.addEventListener('click', e => { if (e.target === setModal) setModal.classList.remove('open'); });
// 暱稱：輸入中只存本機；輸入完成（離開輸入框 / 按 Enter）才同步，暱稱變更屬於主動同步，不會每打一個字就送出一次
$('nickInput').addEventListener('input', e => { settings.nick = e.target.value.trim().slice(0, 20); saveSettingsLocal(); });
$('nickInput').addEventListener('change', () => saveSettings());
initLangPicker(async lang => {   // 語言選擇畫面點了新語言（語言檔第一次用到時要先載入）
  settings.lang = lang; saveSettings();
  await setLang(lang);
  if (settings.lang !== lang) return;   // 載入期間又選了別的語言：交給最後那一次
  applyI18n(); refresh(); renderSettings();
});
$('segTheme').addEventListener('click', e => {
  const b = e.target.closest('[data-theme]'); if (!b) return;
  settings.theme = b.dataset.theme; saveSettings(); applyTheme(); renderSettings();
});
$('volRange').addEventListener('input', e => { settings.vol = Number(e.target.value); saveSettings(); renderVol(); });
$('musicRange').addEventListener('input', e => { settings.musicVol = Number(e.target.value); saveSettings(); renderVol(); Music.sync(); });   // 音樂音量（0 = 關閉）
$('volRange').addEventListener('change', () => Sfx.click());   // 放開時播一聲，讓人聽到目前音量
