// タイピング地政学 共通JS（PC版・スマホ版共通）。単体HTMLから外出し（2026-12-29）。
// ロビーチャット（マップ上を右から左へ流れる表示）・オンライン退出・
// BGM/読み上げ/全画面ボタン配線の共通部。
// 通常モードは「公開回線」（hotline）1つ、地政学モードは
// ホットライン（全体・上半分）と暗号通信（自陣専用・下半分）。
// 暗号通信はサーバー側で同陣営の人間にだけ配られる。履歴・ログ欄はない。
function lobbyChatSupported() {
  const st = online.state;
  return !!(st && st.phase === 'lobby' && st.capabilities && st.capabilities.chat);
}
function lobbyChatMode() {
  return online.state && online.state.settings ? online.state.settings.mode : 'geopolitics';
}
function clearLobbyChatFlow(channel) {
  const flow = $('lobby-chat-flow');
  if (!flow) return;
  flow.querySelectorAll('.lobby-chat-flow-item' + (channel ? '.channel-' + channel : ''))
    .forEach(el => el.remove());
}
function clearLobbyChat() {
  online.chatFaction = null;
  online.lastChatChannel = 'hotline';
  clearLobbyChatFlow();
}
function renderLobbyChat() {
  const box = $('lobby-chat');
  const flow = $('lobby-chat-flow');
  if (!box || !flow) return;
  const beginner = lobbyChatMode() === 'beginner';
  // 陣営を変えたら、旧陣営の暗号通信の表示は消す
  const my = G && G.players ? G.players.find(p => p.id === online.myId) : null;
  if (my && online.chatFaction && my.faction !== online.chatFaction) clearLobbyChatFlow('team');
  if (my) online.chatFaction = my.faction;
  if (beginner) clearLobbyChatFlow('team');
  const supported = lobbyChatSupported();
  box.classList.toggle('hidden', !supported);
  flow.classList.toggle('hidden', !supported);
  $('lobby-chat-label-hotline').textContent = beginner ? '公開回線' : 'ホットライン（全体・上半分）';
  $('lobby-chat-label-team').classList.toggle('hidden', beginner);
  $('btn-lobby-chat-send-hotline').textContent = beginner ? '公開回線送信' : 'ホットライン送信';
  $('btn-lobby-chat-send-team').classList.toggle('hidden', beginner);
  $('lobby-chat-input').placeholder = beginner
    ? 'メッセージを入力（100文字まで）' : 'メッセージを入力（100文字まで）';
}
function lobbyChatFontSize() {
  // マップの国名（開始国ラベル）の画面上の大きさに合わせる
  const svg = $('lobby-map');
  const label = svg ? svg.querySelector('.lobby-start-label text') : null;
  if (svg && label && svg.viewBox && svg.viewBox.baseVal.width > 0) {
    const units = parseFloat(getComputedStyle(label).fontSize) || 17;
    const px = units * svg.clientWidth / svg.viewBox.baseVal.width;
    if (px > 0) return Math.max(8, Math.min(24, px));
  }
  return 14;
}
function spawnLobbyChatFlow(msg) {
  const flow = $('lobby-chat-flow');
  if (!flow || flow.classList.contains('hidden')) return;
  const beginner = lobbyChatMode() === 'beginner';
  const item = document.createElement('div');
  item.className = 'lobby-chat-flow-item channel-' + msg.channel;
  item.dataset.channel = msg.channel;
  const lock = msg.channel === 'team' ? '🔒 ' : '';
  // 通常モードは陣営色にせず、送信者プレイヤー自身の色にする
  const sender = beginner && G && G.players
    ? G.players.find(pl => pl.id === msg.playerId) : null;
  const nameStyle = sender ? ` style="color:${sender.color}"` : '';
  item.innerHTML = lock
    + `<span class="chat-name ${msg.faction === 'land' ? 'land' : 'sea'}"${nameStyle}>${escHtml(msg.name)}</span>`
    + `：${escHtml(msg.text)}`;
  item.style.fontSize = lobbyChatFontSize() + 'px';
  // 高さはランダム。地政学はホットライン上半分／暗号通信下半分、
  // 通常（公開回線）はマップ全体。最下部の開始国メッセージは避ける
  const range = beginner ? [0.06, 0.80]
    : msg.channel === 'team' ? [0.56, 0.84] : [0.06, 0.42];
  // ランダムな高さ。ただし右端付近で既存コメントと重なる高さは避ける
  const fontPx = parseFloat(item.style.fontSize) || 14;
  const panelH = flow.clientHeight || 300;
  let topPct = range[0] + Math.random() * (range[1] - range[0]);
  for (let tries = 0; tries < 8; tries++) {
    const candidate = range[0] + Math.random() * (range[1] - range[0]);
    const clash = [...flow.querySelectorAll('.lobby-chat-flow-item')].some(el => {
      const r = el.getBoundingClientRect();
      const fr = flow.getBoundingClientRect();
      return r.right > fr.right - fr.width * 0.45
        && Math.abs(r.top - fr.top - candidate * panelH) < fontPx * 1.45;
    });
    topPct = candidate;
    if (!clash) break;
  }
  item.style.top = topPct * 100 + '%';
  flow.appendChild(item);
  const items = flow.querySelectorAll('.lobby-chat-flow-item');
  if (items.length > 30) items[0].remove();
  const panelW = flow.clientWidth || 600;
  const itemW = item.scrollWidth || item.offsetWidth || 200;
  const distance = panelW + itemW;
  const speed = panelW < 520 ? 85 : 130; // px/秒
  const duration = Math.max(5000, Math.min(16000, distance / speed * 1000));
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) {
    item.style.transform = `translateX(${Math.max(0, panelW - itemW - 12)}px)`;
    setTimeout(() => item.remove(), 6000);
    return;
  }
  const anim = item.animate(
    [{ transform: `translateX(${panelW}px)` }, { transform: `translateX(${-itemW}px)` }],
    { duration, easing: 'linear' });
  anim.onfinish = () => item.remove();
}
function handleLobbyChatMessage(msg) {
  if (!lobbyChatSupported()) return;
  if (msg.channel !== 'team' && msg.channel !== 'hotline') return;
  if (msg.channel === 'team' && lobbyChatMode() === 'beginner') return;
  spawnLobbyChatFlow({
    channel: msg.channel,
    name: String(msg.name || 'プレイヤー'),
    faction: msg.faction, playerId: msg.playerId,
    text: String(msg.text || ''),
  });
}
function sendLobbyChat(channel) {
  if (!lobbyChatSupported()) return;
  if (channel === 'team' && lobbyChatMode() === 'beginner') return;
  const input = $('lobby-chat-input');
  const text = [...input.value.trim()].slice(0, 100).join('');
  if (!text) return;
  const now = Date.now();
  if (now - online.lastChatSentAt < 1000) return; // 1秒に1回まで（両チャンネル合算）
  if (!onlineSend({ type: 'chat', channel, text })) {
    lobbyError('接続されていません');
    return;
  }
  online.lastChatSentAt = now;
  online.lastChatChannel = channel;
  input.value = '';
  document.querySelectorAll('.btn-lobby-chat-send').forEach(btn => {
    btn.disabled = true;
    setTimeout(() => { btn.disabled = false; }, 1000);
  });
  input.focus();
}
['hotline', 'team'].forEach(channel => {
  $('btn-lobby-chat-send-' + channel).addEventListener('click', () => sendLobbyChat(channel));
});
$('lobby-chat-input').addEventListener('keydown', e => {
  // 日本語入力の変換確定Enterでは送信しない。Enterは直前に使った回線へ
  if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
    e.preventDefault();
    sendLobbyChat(lobbyChatMode() === 'beginner' ? 'hotline' : (online.lastChatChannel || 'hotline'));
  }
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
  bgmSetScene('title');
}

$('btn-start').addEventListener('click', startGame);
$('btn-save-image').addEventListener('click', saveResultImage);
$('btn-result-ranking').addEventListener('click', () => {
  window.open('https://geopoliticaltyping.blogspot.com/p/ranking.html', '_blank', 'noopener');
});
$('btn-rematch').addEventListener('click', () => {
  if (G && G.online) { if (isOnlineHost()) onlineSend({ type: 'rematch' }); return; }
  if (G && G.collectionMatch && typeof startCollectionMatch === 'function'
      && startCollectionMatch()) return;
  startGame();
});
$('btn-bgm').addEventListener('click', bgmToggle);
$('btn-bgm-setup').addEventListener('click', bgmToggle);
$('btn-bgm-collection').addEventListener('click', bgmToggle);
bgmSyncButtons();
$('btn-tts').addEventListener('click', ttsToggle);
$('btn-tts-setup').addEventListener('click', ttsToggle);
$('btn-tts-collection').addEventListener('click', ttsToggle);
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
  ['btn-fullscreen', 'btn-fullscreen-setup', 'btn-fullscreen-lobby', 'btn-fullscreen-result', 'btn-fullscreen-tutorial', 'btn-fullscreen-collection'].forEach(id => {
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
  $('btn-fullscreen-tutorial').addEventListener('click', fullscreenToggle);
  $('btn-fullscreen-collection').addEventListener('click', fullscreenToggle);
  document.addEventListener('fullscreenchange', fullscreenSyncButtons);
  document.addEventListener('webkitfullscreenchange', fullscreenSyncButtons);
  fullscreenSyncButtons();
} else {
  $('btn-fullscreen').classList.add('hidden');
  $('btn-fullscreen-setup').classList.add('hidden');
  $('btn-fullscreen-lobby').classList.add('hidden');
  $('btn-fullscreen-result').classList.add('hidden');
  $('btn-fullscreen-tutorial').classList.add('hidden');
  $('btn-fullscreen-collection').classList.add('hidden');
}
// ロゴがタイトル画面リンク（もとのタイトルボタンは削除）。
// 画面ごとに、もとのタイトルボタンと同じ戻り方をする。
$('btn-logo-title').addEventListener('click', () => {
  const collectionScreen = document.getElementById('collection-screen');
  if (collectionScreen && !collectionScreen.classList.contains('hidden')) {
    if (typeof collectionCloseToTitle === 'function') collectionCloseToTitle();
    return;
  }
  if (!$('lobby-screen').classList.contains('hidden')) {
    if (confirm('部屋から退出してタイトルに戻りますか？')) leaveOnline();
    return;
  }
  if (!$('result-screen').classList.contains('hidden')) {
    if (G && G.online) { leaveOnline(); return; }
    $('result-screen').classList.add('hidden');
    $('setup-screen').classList.remove('hidden');
    setTitleView('mode');
    bgmSetScene('title');
    return;
  }
  if (!$('setup-screen').classList.contains('hidden')) {
    if ($('setup-screen').dataset.view !== 'mode') setTitleView('mode');
    return;
  }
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

// ---- マップ自動ズーム（攻撃中は対象国周辺、候補選択・制圧後は全体） ----
// viewBox をアニメーションする。base: 全体表示 {x,y,w,h}、
// center: ズーム中心 [x,y]（null なら全体へ戻す）、zoom: 倍率。
const mapAutoZoomState = { raf: 0, key: '', finishedKey: '' };
function mapAutoZoomView(base, center, zoom) {
  if (!center || !zoom || zoom <= 1) return { ...base };
  const w = base.w / zoom, h = base.h / zoom;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  return {
    x: clamp(center[0] - w / 2, base.x, base.x + base.w - w),
    y: clamp(center[1] - h / 2, base.y, base.y + base.h - h),
    w, h,
  };
}
function setMapViewBox(svg, v) {
  svg.setAttribute('viewBox',
    `${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.w.toFixed(1)} ${v.h.toFixed(1)}`);
}
function currentMapView(svg, base) {
  const parts = (svg.getAttribute('viewBox') || '').split(/\s+/).map(Number);
  return parts.length === 4 && parts.every(Number.isFinite)
    ? { x: parts[0], y: parts[1], w: parts[2], h: parts[3] } : { ...base };
}
function updateMapAutoZoom(svg, base, center, zoom, key) {
  if (!svg) return;
  const target = mapAutoZoomView(base, center, zoom);
  const zoomed = !!center && zoom > 1;
  svg.classList.toggle('map-zoomed', zoomed);
  svg.dataset.zoomTarget = zoomed ? (key || '') : '';
  const sig = [base.x, base.y, base.w, base.h,
    target.x.toFixed(1), target.y.toFixed(1),
    target.w.toFixed(1), target.h.toFixed(1)].join('|');
  if (mapAutoZoomState.key === sig) return;
  mapAutoZoomState.key = sig;
  mapAutoZoomState.finishedKey = '';
  if (mapAutoZoomState.raf) cancelAnimationFrame(mapAutoZoomState.raf);
  const from = currentMapView(svg, base);
  const reduce = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || typeof requestAnimationFrame !== 'function') {
    setMapViewBox(svg, target);
    return;
  }
  let start = null; const dur = 350;
  const step = now => {
    if (mapAutoZoomState.key !== sig ||
        mapAutoZoomState.finishedKey === sig) return;
    if (start === null) start = now;
    const t = Math.max(0, Math.min(1, (now - start) / dur));
    const e = 1 - Math.pow(1 - t, 3);
    setMapViewBox(svg, {
      x: from.x + (target.x - from.x) * e,
      y: from.y + (target.y - from.y) * e,
      w: from.w + (target.w - from.w) * e,
      h: from.h + (target.h - from.h) * e,
    });
    mapAutoZoomState.raf = t < 1 ? requestAnimationFrame(step) : 0;
  };
  mapAutoZoomState.raf = requestAnimationFrame(step);
  // rAFが止まる環境（背面タブ等）でも最終表示に到達させる
  setTimeout(() => {
    if (mapAutoZoomState.key !== sig) return;
    mapAutoZoomState.finishedKey = sig;
    if (mapAutoZoomState.raf) cancelAnimationFrame(mapAutoZoomState.raf);
    mapAutoZoomState.raf = 0;
    setMapViewBox(svg, target);
  }, dur + 60);
}
function resetMapAutoZoom(svg, base) {
  if (!svg) return;
  if (mapAutoZoomState.raf) cancelAnimationFrame(mapAutoZoomState.raf);
  mapAutoZoomState.raf = 0;
  mapAutoZoomState.key = '';
  mapAutoZoomState.finishedKey = '';
  svg.classList.remove('map-zoomed');
  svg.dataset.zoomTarget = '';
  setMapViewBox(svg, base);
}
