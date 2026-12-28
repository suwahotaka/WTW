// タイピング地政学 共通JS（PC版・スマホ版共通）。単体HTMLから外出し（2026-12-29）。
// ロビーチャット受信/送信・オンライン退出・BGM/読み上げ/全画面ボタン配線の共通部。
function handleLobbyChatMessage(msg) {
  if (!lobbyChatSupported()) return;
  if (msg.channel !== 'team' && msg.channel !== 'hotline') return;
  const entry = { name: String(msg.name || 'プレイヤー'), faction: msg.faction,
    startCountry: msg.startCountry, text: String(msg.text || '') };
  const lines = online.chatLogs[msg.channel];
  lines.push(entry);
  if (lines.length > 50) lines.splice(0, lines.length - 50);
  renderLobbyChatLog(msg.channel);
}
function sendLobbyChat(channel) {
  if (!lobbyChatSupported()) return;
  if (channel === 'team' && online.state && online.state.settings && online.state.settings.mode === 'beginner') return;
  const input = $('lobby-chat-input-' + channel);
  const text = [...input.value.trim()].slice(0, 100).join('');
  if (!text) return;
  const now = Date.now();
  if (now - online.lastChatSentAt < 1000) return; // 1秒に1回まで（両チャンネル合算）
  if (!onlineSend({ type: 'chat', channel, text })) {
    lobbyError('接続されていません');
    return;
  }
  online.lastChatSentAt = now;
  input.value = '';
  document.querySelectorAll('.btn-lobby-chat-send').forEach(btn => {
    btn.disabled = true;
    setTimeout(() => { btn.disabled = false; }, 1000);
  });
  input.focus();
}
['hotline', 'team'].forEach(channel => {
  $('btn-lobby-chat-send-' + channel).addEventListener('click', () => sendLobbyChat(channel));
  $('lobby-chat-input-' + channel).addEventListener('keydown', e => {
    // 日本語入力の変換確定Enterでは送信しない
    if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      sendLobbyChat(channel);
    }
  });
});
function leaveOnline() {
  online.intentionalClose = true;
  clearTimeout(online.reconnectTimer);
  if (online.code) localStorage.removeItem('wtw-online-' + online.code);
  onlineSend({ type: 'leave' });
  if (online.ws) { try { online.ws.close(); } catch (e) {} }
  online.ws = null; online.code = null; online.myId = null; online.token = null; online.state = null;
  online.cpuStrengthById = {}; online.pendingCpuAdds = [];
  clearLobbyChat();
  if (online.tickTimer) { clearInterval(online.tickTimer); online.tickTimer = null; }
  G = null;
  $('lobby-screen').classList.add('hidden');
  $('result-screen').classList.add('hidden');
  $('warning').classList.add('hidden');
  $('spectate').classList.add('hidden');
  $('setup-screen').classList.remove('hidden');
  setTitleView('mode');
  $('btn-rematch').disabled = false;
  $('btn-rematch').textContent = '再戦（同じ設定）';
  $('btn-setup').textContent = 'タイトル';
  bgmSetScene('title');
}

$('btn-start').addEventListener('click', startGame);
$('btn-save-image').addEventListener('click', saveResultImage);
$('btn-result-ranking').addEventListener('click', () => {
  window.open('https://geopoliticaltyping.blogspot.com/p/ranking.html', '_blank', 'noopener');
});
$('btn-rematch').addEventListener('click', () => {
  if (G && G.online) { if (isOnlineHost()) onlineSend({ type: 'rematch' }); return; }
  startGame();
});
$('btn-setup').addEventListener('click', () => {
  if (G && G.online) { leaveOnline(); return; }
  $('result-screen').classList.add('hidden');
  $('setup-screen').classList.remove('hidden');
  setTitleView('mode');
  bgmSetScene('title');
});
$('btn-bgm').addEventListener('click', bgmToggle);
$('btn-bgm-setup').addEventListener('click', bgmToggle);
bgmSyncButtons();
$('btn-tts').addEventListener('click', ttsToggle);
$('btn-tts-setup').addEventListener('click', ttsToggle);
ttsSyncButtons();
// ---- 全画面（Blogger iframe内でも大きく遊べるように） ----
// iframe側に allowfullscreen がない等で拒否されても、エラーで落ちず通常表示のままにする。
function fullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}
function fullscreenSupported() {
  const el = document.documentElement;
  return !!(el && (el.requestFullscreen || el.webkitRequestFullscreen));
}
function fullscreenSyncButtons() {
  const active = !!fullscreenElement();
  ['btn-fullscreen', 'btn-fullscreen-setup', 'btn-fullscreen-lobby', 'btn-fullscreen-result'].forEach(id => {
    const b = $(id);
    if (!b) return;
    b.textContent = active ? '全画面解除' : '全画面';
    b.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}
async function fullscreenToggle() {
  try {
    if (fullscreenElement()) {
      if (document.exitFullscreen) await document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    } else {
      const el = document.documentElement;
      if (el.requestFullscreen) await el.requestFullscreen();
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    }
  } catch (e) { /* 全画面化できない環境では通常表示のまま */ }
  fullscreenSyncButtons();
}
if (fullscreenSupported()) {
  $('btn-fullscreen').addEventListener('click', fullscreenToggle);
  $('btn-fullscreen-setup').addEventListener('click', fullscreenToggle);
  $('btn-fullscreen-lobby').addEventListener('click', fullscreenToggle);
  $('btn-fullscreen-result').addEventListener('click', fullscreenToggle);
  document.addEventListener('fullscreenchange', fullscreenSyncButtons);
  document.addEventListener('webkitfullscreenchange', fullscreenSyncButtons);
  fullscreenSyncButtons();
} else {
  $('btn-fullscreen').classList.add('hidden');
  $('btn-fullscreen-setup').classList.add('hidden');
  $('btn-fullscreen-lobby').classList.add('hidden');
  $('btn-fullscreen-result').classList.add('hidden');
}
// 対戦中にタイトルへ戻る（確認あり）
$('btn-title').addEventListener('click', () => {
  if (G && G.tutorial) { exitTutorial(); return; }
  if (G && G.online) {
    if (!confirm('対戦から退出してタイトルに戻りますか？')) return;
    leaveOnline();
    return;
  }
  if (!G || !G.playing || G.finished) return;
  if (!confirm('対戦を終了してタイトルに戻りますか？')) return;
  clearInterval(G.timer);
  G.playing = false;
  G.finished = true;
  $('warning').classList.add('hidden');
  $('spectate').classList.add('hidden');
  $('result-screen').classList.add('hidden');
  $('setup-screen').classList.remove('hidden');
  setTitleView('mode');
  bgmSetScene('title');
});

// ---- タイトル入口UI配線 ----
// タイトル画面は通常モード（個人戦）／地政学モード（チーム戦）の選択だけ（＋地図表示）。
// モードを選ぶとそのモードの入口（チュートリアル／CPU対戦／オンライン対戦）へ進む。
// 定期対戦は両モード別スロット。
// view: 'mode'（モード選択）/ 'entrance'（入口）/ 'cpu'（開始国マップ＋設定）/ 'room'（部屋対戦）/ 'scheduled'（定期対戦）
let titleView = 'mode';
