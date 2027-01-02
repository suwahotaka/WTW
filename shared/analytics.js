// タイピング地政学 共通JS（PC版・スマホ版共通）。GA4イベント計測（2026-12-29）。
// 測定ID G-0C0CQDSMHV。gtag.js本体とconfigは各HTMLの<head>で読み込む
// （send_page_view:false。画面遷移はscreen_viewで送り、Blogger側の
// ページビューと二重に数えない）。
// イベント: app_start / mode_select / tutorial_start / tutorial_complete /
// match_start / match_finish / screen_view / screen_exit（離脱画面）。
// コレクション: collection_slot_create / collection_open /
// collection_match_start / collection_match_finish / collection_buy_country /
// collection_reward_scheduled / collection_tutorial_bonus /
// collection_weakness_hit。
// 共通パラメータ: platform（pc|smartphone）、app_version。
let wtwCurrentScreen = 'title';
let wtwExitSent = false;
function trackEvent(name, params) {
  try {
    if (typeof gtag !== 'function') return;
    const base = { platform: window.WTW_PLATFORM || '' };
    try { base.app_version = APP_VERSION; } catch (e) { /* 版表示前は空 */ }
    gtag('event', name, Object.assign(base, params || {}));
  } catch (e) { /* 計測失敗でゲームを止めない */ }
}
function setAnalyticsScreen(screen, params) {
  if (wtwCurrentScreen === screen) return; // 同じ画面の再送を防ぐ（ロビー状態更新等）
  wtwCurrentScreen = screen;
  trackEvent('screen_view', Object.assign({ screen_name: screen }, params || {}));
}
function sendScreenExit() {
  if (wtwExitSent) return;
  wtwExitSent = true;
  trackEvent('screen_exit', { screen_name: wtwCurrentScreen });
}
window.addEventListener('pagehide', sendScreenExit);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') sendScreenExit();
  else wtwExitSent = false;
});
document.addEventListener('DOMContentLoaded', () => {
  trackEvent('app_start');
  trackEvent('screen_view', { screen_name: wtwCurrentScreen });
});
