// タイピング地政学 共通JS（PC版・スマホ版共通）。単体HTMLから外出し（2026-12-29）。
// オンライン対戦（部屋サーバー接続・定期試合・ロビー状態同期・攻撃/防衛通知）。
// 候補選択の案内文は window.WTW_CANDIDATE_SELECT_LOG、攻撃送信時の版固有処理は window.WTW_ON_ONLINE_ATTACK。
// ===== オンライン対戦（部屋サーバー接続） =====
// 接続先は本番。開発時は ?server=http://127.0.0.1:8799 のように上書きできる。
const ONLINE_BASE = (() => {
  const q = new URLSearchParams(location.search).get('server');
  return (q || 'https://wtw-rooms.wtw-2c1.workers.dev').replace(/\/$/, '');
})();
const online = {
  ws: null, code: null, myId: null, token: null, state: null,
  intentionalClose: false, reconnectTimer: null, reconnectAttempts: 0,
  clockOffset: 0, cpuStrength: 'normal', tickTimer: null, pendingTimer: null,
  joinPassword: '', roomListTimer: null, selectedRoomCode: null, scheduledStartsAt: null,
  // ロビー: CPUごとの強さ（ホストのクライアント内のみ）、追加直後に陣営・開始国を
  // set_profile（asPlayerId）で指定するための待ち行列、空き枠での選択状態
  cpuStrengthById: {}, pendingCpuAdds: [], remoteAttacks: {},
  // チート対策の too_fast 再送用: 自分の送信中制圧と、ホスト代理CPU分の送信中制圧
  pendingAttackInfo: null, pendingCpuAttacks: {},
  lobbyCpuChoice: { land: { country: null, strength: 'normal' }, sea: { country: null, strength: 'normal' } },
  // ロビーチャット: 公開回線/ホットライン（hotline）と暗号通信（team）。
  // マップ上を流れる表示のみで履歴は保存しない
  chatFaction: null, lastChatSentAt: 0, lastChatChannel: 'hotline',
  pendingRoomMode: null, // 入口で選んだモード（部屋作成直後にホストが初期値として設定）
};
const escHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function onlineStatus(msg) { $('online-status').textContent = msg || ''; }
function lobbyError(msg) { $('lobby-error').textContent = msg || ''; }
function onlineSend(obj) {
  if (online.ws && online.ws.readyState === WebSocket.OPEN) {
    online.ws.send(JSON.stringify(obj));
    return true;
  }
  return false;
}
function isOnlineHost() { return online.state && online.state.hostId === online.myId; }
// 部屋名の初期値は百人一首の上の句の最初の五音からランダムに選ぶ
// （例: 秋の田の）。「部屋」の漢字は付けず、表示は「部屋名：秋の田の」。
// 五音で重なる3組（わたの原／君がため／朝ぼらけ）は決まり字の6音形。
const HYAKUNIN_ROOM_NAMES = [
  '秋の田の', '春過ぎて', 'あしびきの', '田子の浦に', '奥山に',
  'かささぎの', '天の原', 'わが庵は', '花の色は', 'これやこの',
  'わたの原や', '天つ風', '筑波嶺の', '陸奥の', '君がためは',
  '立ち別れ', 'ちはやぶる', '住の江の', '難波潟', 'わびぬれば',
  '今来むと', '吹くからに', '月見れば', 'このたびは', '名にし負はば',
  '小倉山', 'みかの原', '山里は', '心あてに', '有明の',
  '朝ぼらけあ', '山川に', 'ひさかたの', '誰をかも', '人はいさ',
  '夏の夜は', '白露に', '忘らるる', '浅茅生の', 'しのぶれど',
  '恋すてふ', '契りきな', '逢ひ見ての', '逢ふことの', 'あはれとも',
  '由良のとを', '八重むぐら', '風をいたみ', 'みかきもり', '君がためを',
  'かくとだに', '明けぬれば', '嘆きつつ', '忘れじの', '滝の音は',
  'あらざらむ', 'めぐり逢ひて', '有馬山', 'やすらはで', '大江山',
  'いにしへの', '夜をこめて', '今はただ', '朝ぼらけう', '恨みわび',
  'もろともに', '春の夜の', '心にも', '嵐吹く', 'さびしさに',
  '夕されば', '音に聞く', '高砂の', '憂かりける', '契りおきし',
  'わたの原こ', '瀬をはやみ', '淡路島', '秋風に', '長からむ',
  'ほととぎす', '思ひわび', '世の中よ', 'ながらへば', '夜もすがら',
  '嘆けとて', '村雨の', '難波江の', '玉の緒よ', '見せばやな',
  'きりぎりす', 'わが袖は', '世の中は', 'み吉野の', 'おほけなく',
  '花さそふ', '来ぬ人を', '風そよぐ', '人もをし', 'ももしきや',
];
function randomRoomName() {
  return HYAKUNIN_ROOM_NAMES[Math.floor(Math.random() * HYAKUNIN_ROOM_NAMES.length)];
}
function fillRandomRoomNameIfEmpty() {
  const input = $('room-name-input');
  if (input && !input.value.trim()) input.value = randomRoomName();
  return input ? input.value.trim() : '';
}
// 招待はBloggerトップページ経由にする（広告収入のため）。?room=CODEはiframe内に
// 渡らないので付けず、部屋名／部屋コードを添えて「今ある部屋」一覧から選んでもらう。
// 直接リンク（?room=CODE）で開かれた場合の参加自体は従来どおり動く。
const INVITE_PAGE_URL = 'https://geopoliticaltyping.blogspot.com/';
function inviteText(code, roomName) {
  const name = (roomName || '').trim();
  if (name) return `タイピング地政学 部屋名：${name} で対戦しよう ${INVITE_PAGE_URL} （今ある部屋の一覧から選んでください）`;
  return `タイピング地政学 部屋コード ${code || ''} で対戦しよう ${INVITE_PAGE_URL} （今ある部屋の一覧から選んでください）`;
}
// ===== 定期試合（15分ごと・両モード3分固定・別スロット） =====
// 次スロットは毎時0/15/30/45分。サーバーがスロット部屋を用意し、
// 開始時刻に自動開始する（両陣営同人数・最低3対3になるようCPUが補充され、
// CPUの開始国は両陣営の開始国GP合計の差が最小になる組み合わせが選ばれる）。
const SCHEDULED_INTERVAL_MS = 15 * 60 * 1000;
function nextScheduledStart(now = Date.now()) {
  return (Math.floor(now / SCHEDULED_INTERVAL_MS) + 1) * SCHEDULED_INTERVAL_MS;
}
function formatCountdown(ms) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  return `あと${Math.floor(sec / 60)}分${String(sec % 60).padStart(2, '0')}秒`;
}
function formatClock(ms) {
  const d = new Date(ms);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
}
function updateScheduledCountdowns() {
  const next = nextScheduledStart();
  // 定期対戦の待機BGM: 開始30秒前から速く・細かい刻みに切り替える
  if (BGM.scene === 'scheduled-wait' || BGM.scene === 'scheduled-wait-final') {
    const st0 = online.state;
    const remainMs = (st0 && st0.kind === 'scheduled' && st0.phase === 'lobby' && st0.scheduledStartAt)
      ? st0.scheduledStartAt - (Date.now() + online.clockOffset)
      : next - Date.now();
    bgmSetScene(remainMs <= 30000 ? 'scheduled-wait-final' : 'scheduled-wait');
  }
  const el = $('scheduled-countdown');
  if (el) el.textContent = `次回 ${formatClock(next)} 開始（${formatCountdown(next - Date.now())}）`;
  const lobbyEl = $('lobby-scheduled-countdown');
  const st = online.state;
  if (lobbyEl && st && st.kind === 'scheduled' && st.phase === 'lobby' && st.scheduledStartAt) {
    const remain = st.scheduledStartAt - (Date.now() + online.clockOffset);
    lobbyEl.textContent = remain > 0
      ? `${formatClock(st.scheduledStartAt)} 開始（${formatCountdown(remain)}）`
      : 'まもなく開始します…';
    const waiting = $('scheduled-waiting-countdown');
    if (waiting) waiting.textContent = lobbyEl.textContent;
  }
}
setInterval(updateScheduledCountdowns, 1000);
async function joinScheduled(mode) {
  // 注意: ボタンのclickハンドラとして直接登録すると第1引数にMouseEventが渡る。
  // 文字列のモード名以外は無視し、選択中モードを使う（Eventを送ると
  // JSONでは {"mode":{}} になりサーバーが400 invalid_modeを返す）。
  const scheduledMode = (mode === 'beginner' || mode === 'geopolitics')
    ? mode
    : (setup.mode === 'beginner' ? 'beginner' : 'geopolitics');
  online.scheduledMode = scheduledMode;
  const name = $('online-name').value.trim() || 'プレイヤー';
  onlineStatus('定期試合の部屋に接続しています…');
  try {
    const res = await fetch(ONLINE_BASE + '/scheduled', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: scheduledMode }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error('HTTP ' + res.status + (err && err.error ? ' ' + err.error : ''));
    }
    const data = await res.json();
    online.scheduledStartsAt = data.startsAt;
    connectRoom(data.code, name, '');
  } catch (e) {
    onlineStatus('定期試合に接続できませんでした（' + e.message + '）。Blogger／GitHub Pages／localhostから開いているか確認してください。');
  }
}
async function createRoom() {
  const name = $('online-name').value.trim() || 'プレイヤー';
  online.pendingRoomMode = setup.mode;
  // 空欄なら百人一首の名前をランダムに入れて、その名前で作成する
  const roomName = fillRandomRoomNameIfEmpty();
  const password = $('room-password-input').value;
  onlineStatus('部屋を作成しています…');
  try {
    const body = { name: roomName };
    if (password) body.password = password;
    const res = await fetch(ONLINE_BASE + '/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    connectRoom(data.code, name, password);
  } catch (e) {
    onlineStatus('部屋を作成できませんでした（' + e.message + '）。Blogger／GitHub Pages／localhostから開いているか確認してください。');
  }
}
function joinRoomFromInput() {
  const code = $('room-code-input').value.trim().toUpperCase();
  const name = $('online-name').value.trim() || 'プレイヤー';
  if (!code) { onlineStatus('部屋コードを入力してください。'); return; }
  connectRoom(code, name, $('join-password-input').value);
}
function connectRoom(code, name, password) {
  online.code = code.toUpperCase();
  online.intentionalClose = false;
  online.myName = name;
  online.joinPassword = password || '';
  const saved = localStorage.getItem('wtw-online-' + online.code);
  online.token = saved || null;
  stopRoomListAutoRefresh();
  openWebSocket();
}
// ---- 今ある部屋一覧 ----
function roomModeLabel(mode) {
  return mode === 'beginner' ? '通常' : mode === 'geopolitics' ? '地政学' : (mode || '');
}
function renderRoomList(rooms) {
  const box = $('room-list');
  if (!rooms || rooms.length === 0) {
    box.innerHTML = '<div id="room-list-empty">今、参加できる部屋はありません。「部屋を作る」から新しい部屋を作れます。</div>';
    return;
  }
  box.innerHTML = rooms.map(r => {
    const mins = Math.round(((r.timeLimitSec ?? r.durationSec) || 180) / 60);
    const lock = r.hasPassword ? '🔒 ' : '';
    const sel = online.selectedRoomCode === r.code ? ' sel' : '';
    return `<button class="room-row${sel}" type="button" data-code="${escHtml(r.code)}" data-locked="${r.hasPassword ? '1' : ''}">`
      + `<span class="rname">${lock}部屋名：${escHtml(r.name || '名前のない部屋')}</span>`
      + `<span class="rmeta">ホスト: ${escHtml(r.hostName || '?')}</span>`
      + `<span class="rmeta">${r.playerCount ?? '?'} / ${r.maxPlayers ?? MAX_PLAYERS}人</span>`
      + `<span class="rmeta">${escHtml(roomModeLabel(r.mode))}・${mins}分</span>`
      + `</button>`;
  }).join('');
  box.querySelectorAll('.room-row').forEach(btn => {
    btn.addEventListener('click', () => selectRoomFromList(btn.dataset.code, btn.dataset.locked === '1'));
  });
}
function selectRoomFromList(code, locked) {
  online.selectedRoomCode = code;
  $('room-code-input').value = code;
  document.querySelectorAll('#room-list .room-row').forEach(b =>
    b.classList.toggle('sel', b.dataset.code === code));
  if (locked) {
    $('join-password-row').classList.remove('hidden');
    onlineStatus('この部屋は入室パスワードが必要です。パスワードを入れて「部屋に入る」を押してください。');
    $('join-password-input').focus();
    return;
  }
  $('join-password-row').classList.add('hidden');
  $('join-password-input').value = '';
  const name = $('online-name').value.trim() || 'プレイヤー';
  connectRoom(code, name, '');
}
async function refreshRoomList() {
  try {
    const res = await fetch(ONLINE_BASE + '/rooms');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const rooms = Array.isArray(data) ? data : (data.rooms || []);
    renderRoomList(rooms);
  } catch (e) {
    $('room-list').innerHTML = '<div id="room-list-empty">部屋一覧を取得できませんでした。部屋コードでの参加は使えます。</div>';
  }
}
function startRoomListAutoRefresh() {
  stopRoomListAutoRefresh();
  refreshRoomList();
  online.roomListTimer = setInterval(() => {
    if (!$('online-panel').classList.contains('hidden')
        && !$('setup-screen').classList.contains('hidden')) refreshRoomList();
  }, 5000);
}
function stopRoomListAutoRefresh() {
  if (online.roomListTimer) { clearInterval(online.roomListTimer); online.roomListTimer = null; }
}
function openWebSocket() {
  const wsBase = ONLINE_BASE.replace(/^http/, 'ws');
  onlineStatus('部屋 ' + online.code + ' に接続しています…');
  let ws;
  try { ws = new WebSocket(wsBase + '/rooms/' + encodeURIComponent(online.code) + '/ws'); }
  catch (e) { onlineStatus('接続できませんでした: ' + e.message); return; }
  online.ws = ws;
  ws.onopen = () => {
    online.reconnectAttempts = 0;
    const joinMsg = online.token
      ? { type: 'join', token: online.token }
      : { type: 'join', name: online.myName || 'プレイヤー' };
    if (online.joinPassword) joinMsg.password = online.joinPassword;
    onlineSend(joinMsg);
  };
  ws.onmessage = ev => {
    let msg;
    try { msg = JSON.parse(ev.data); } catch (e) { return; }
    handleOnlineMessage(msg);
  };
  ws.onclose = () => {
    if (online.intentionalClose || !online.code) return;
    online.reconnectAttempts++;
    if (online.reconnectAttempts > 15) {
      onlineStatus('接続が切れました。再接続できませんでした。');
      lobbyError('接続が切れました。再接続できませんでした。');
      return;
    }
    const wait = Math.min(1000 * online.reconnectAttempts, 5000);
    lobbyError('接続が切れました。再接続しています…');
    onlineStatus('接続が切れました。再接続しています…');
    clearTimeout(online.reconnectTimer);
    online.reconnectTimer = setTimeout(openWebSocket, wait);
  };
  ws.onerror = () => { /* oncloseで再接続する */ };
}
function handleOnlineMessage(msg) {
  if (msg.type === 'welcome') {
    online.myId = msg.playerId;
    online.token = msg.token;
    if (online.code && msg.token) localStorage.setItem('wtw-online-' + online.code, msg.token);
    onlineStatus('');
    syncOnlineState(msg.state, { kind: msg.reconnected ? 'player_reconnected' : 'player_joined' });
    return;
  }
  if (msg.type === 'state') { syncOnlineState(msg.state, msg.event || {}); return; }
  if (msg.type === 'chat') { handleLobbyChatMessage(msg); return; }
  if (msg.type === 'attack_failed') { handleAttackFailed(msg); return; }
  if (msg.type === 'attack_started' || msg.type === 'attack_ended') {
    if (msg.playerId !== undefined && msg.playerId !== online.myId) {
      if (msg.type === 'attack_started' && msg.countryId) {
        online.remoteAttacks[msg.playerId] = msg.countryId;
      } else {
        delete online.remoteAttacks[msg.playerId];
      }
      if (G && G.online) {
        G.remoteAttacks = online.remoteAttacks;
        renderMap();
        checkHomelandWarning();
        renderCandidates();
      }
    }
    return;
  }
  // 母国防衛の通知（サーバー対応時）。防衛成功で、その母国への攻撃は全て失敗する。
  if (msg.type === 'defense_started' || msg.type === 'defense_succeeded' || msg.type === 'defense_failed') {
    if (G && G.online) handleDefenseMessage(msg);
    return;
  }
  if (msg.type === 'error') {
    if (msg.code === 'kicked') {
      // ホストに追放された。自動再接続で入り直さないよう切断して入口に戻る。
      // 再参加は妨げられていないので、部屋コードは残して入り直せるようにする。
      const code = online.code;
      const mode = (online.state && online.state.settings && online.state.settings.mode) || setup.mode;
      leaveOnline();
      setTitleView('room', mode);
      if (code) $('room-code-input').value = code;
      onlineStatus(msg.message || 'ホストにより部屋から退出させられました。再参加できます。');
      return;
    }
    if (msg.code === 'password_required' || msg.code === 'password_incorrect') {
      online.intentionalClose = true;
      if (online.ws) { try { online.ws.close(); } catch (e) {} online.ws = null; }
      $('setup-screen').classList.remove('hidden');
      $('lobby-screen').classList.add('hidden');
      setTitleView('room', setup.mode);
      $('join-password-row').classList.remove('hidden');
      onlineStatus(msg.code === 'password_required'
        ? 'この部屋は入室パスワードが必要です。パスワードを入れて「部屋に入る」を押してください。'
        : '入室パスワードが違います。もう一度入力して「部屋に入る」を押してください。');
      $('join-password-input').focus();
      $('join-password-input').select();
      return;
    }
    if (msg.code === 'scheduled_started' || msg.code === 'already_started' || msg.code === 'room_full') {
      // 定期試合の開始後・満員など参加できない場合は入口に戻して案内する
      online.intentionalClose = true;
      if (online.ws) { try { online.ws.close(); } catch (e) {} online.ws = null; }
      online.code = null; online.state = null;
      $('setup-screen').classList.remove('hidden');
      $('lobby-screen').classList.add('hidden');
      setTitleView('scheduled', setup.mode);
      onlineStatus(msg.message || '参加できませんでした。');
      return;
    }
    const text = msg.message || ('エラー: ' + msg.code);
    if (!$('lobby-screen').classList.contains('hidden')) lobbyError(text);
    else if (G && G.online && G.playing) { showWarning(text); logMsg(text); }
    else onlineStatus(text);
    return;
  }
  if (msg.type === 'pong') {
    online.clockOffset = msg.serverNow - Date.now();
  }
}
function syncOnlineState(state, event) {
  if (!state) return;
  const prevPhase = online.state ? online.state.phase : null;
  online.state = state;
  if (state.serverNow) online.clockOffset = state.serverNow - Date.now();
  const prevLocal = {};
  if (G && G.online) G.players.forEach(p => { prevLocal[p.id] = p; });
  const factionCount = { sea: 0, land: 0 };
  const players = state.players.map((sp, playerIndex) => {
    const idx = factionCount[sp.faction]++;
    const prev = prevLocal[sp.id] || {};
    return {
      id: sp.id,
      // CPUのデフォルト名は開始国名にする（サーバー側の名前が数字でも表示を国名に置き換える）
      name: (sp.isCpu && byId[sp.startCountry]) ? byId[sp.startCountry].name : sp.name,
      faction: sp.faction, startCountry: sp.startCountry,
      color: playerColor(state.settings.mode, sp.faction, idx, playerIndex),
      pattern: playerPattern(state.settings.mode, idx, playerIndex), isCpu: !!sp.isCpu,
      alive: !sp.eliminated && !sp.abandoned, eliminated: !!sp.eliminated, abandoned: !!sp.abandoned,
      ready: !!sp.ready, connected: sp.connected !== false,
      targetId: prev.targetId || null, expectedOwner: prev.expectedOwner ?? null,
      attackTargetId: ('attackTargetId' in sp ? sp.attackTargetId
        : ('targetId' in sp ? sp.targetId : (prev.attackTargetId || null))),
      progress: prev.progress || 0, progressTotal: prev.progressTotal || 1,
      defending: !!prev.defending, defenseProgress: prev.defenseProgress || 0,
      defenseTotal: prev.defenseTotal || 1, defenseDecided: !!prev.defenseDecided,
      pendingAttack: !!prev.pendingAttack, pendingSince: prev.pendingSince || 0,
      speed: CPU_SPEEDS[online.cpuStrengthById[sp.id] || online.cpuStrength], captures: prev.captures || 0,
      typingSpeed: (typeof sp.typingSpeed === 'number' ? sp.typingSpeed : (prev.typingSpeed ?? null)),
      accuracy: (typeof sp.accuracy === 'number' ? sp.accuracy : (prev.accuracy ?? null)),
      inputType: (['pc', 'smartphone', 'voice', 'cpu'].includes(sp.inputType) ? sp.inputType : (prev.inputType ?? null)),
    };
  });
  const owner = {};
  COUNTRY_DATA.forEach(c => { owner[c.id] = null; });
  Object.entries(state.owners || {}).forEach(([cid, pid]) => { owner[cid] = pid; });
  const keep = (G && G.online) ? G : null;
  G = {
    mode: state.settings.mode, durationMin: state.settings.durationSec / 60,
    players, owner, timeLeft: onlineTimeLeft(state),
    playing: state.phase === 'playing', finished: state.phase === 'finished',
    candidates: keep ? keep.candidates : [], target: keep ? keep.target : null,
    typed: keep ? keep.typed : '', phaseIndex: keep ? keep.phaseIndex : 0,
    keystrokes: keep ? keep.keystrokes : 0, errors: keep ? keep.errors : 0,
    voiceAttempts: keep ? (keep.voiceAttempts || 0) : 0,
    voiceSuccesses: keep ? (keep.voiceSuccesses || 0) : 0,
    voiceChars: keep ? (keep.voiceChars || 0) : 0,
    lastWarnAt: keep ? keep.lastWarnAt : 0, log: keep ? keep.log : [],
    online: true, myId: online.myId, pendingAttack: keep ? !!keep.pendingAttack : false,
    resultTitle: keep ? keep.resultTitle : null, resultReason: keep ? keep.resultReason : null,
    resultFinishedAt: keep ? keep.resultFinishedAt : null,
    announced60: keep ? !!keep.announced60 : false, announced30: keep ? !!keep.announced30 : false,
    advantageSign: keep ? keep.advantageSign : undefined,
    leaderId: keep ? keep.leaderId : undefined,
    homelandWarned: keep && keep.homelandWarned ? keep.homelandWarned : new Set(),
    remoteAttacks: online.remoteAttacks,
  };
  applyPendingCpuAdds(state, event);
  if (state.phase !== 'playing') online.remoteAttacks = {};
  if (state.phase === 'lobby') {
    $('setup-screen').classList.add('hidden');
    $('result-screen').classList.add('hidden');
    $('lobby-screen').classList.remove('hidden');
    $('spectate').classList.add('hidden');
    bgmSetScene(state.kind === 'scheduled' ? 'scheduled-wait' : 'lobby');
    if (event.kind === 'rematch_lobby') clearLobbyChat();
    if (online.pendingRoomMode && state.kind !== 'scheduled' && isOnlineHost()) {
      const wantMode = online.pendingRoomMode;
      online.pendingRoomMode = null;
      if (state.settings.mode !== wantMode) onlineSend({ type: 'set_settings', mode: wantMode });
    }
    setAnalyticsScreen('lobby', { mode: state.settings.mode, match_type: state.kind || 'room' });
    renderLobby();
    if (event.kind === 'rematch_lobby') logMsg('ロビーに戻りました');
    return;
  }
  $('lobby-screen').classList.add('hidden');
  $('setup-screen').classList.add('hidden');
  if (state.phase === 'playing') {
    $('result-screen').classList.add('hidden');
    if (prevPhase !== 'playing') {
      clearLobbyChat();
      G.keystrokes = 0; G.errors = 0; G.log = []; G.target = null; G.candidates = []; G.pendingAttack = false;
      G.announced60 = false; G.announced30 = false; G.advantageSign = undefined; G.leaderId = undefined;
      G.homelandWarned = new Set();
      G.players.forEach(pl => { pl.captures = 0; });
      $('warning').classList.add('hidden');
      if (me().alive) $('spectate').classList.add('hidden'); else showSpectate();
      bgmSetScene(G.mode === 'beginner' ? 'play-beginner' : 'play-geopolitics');
      initMap();
      newCandidates();
      logMsg(window.WTW_CANDIDATE_SELECT_LOG || '対戦開始！ 数字キーで攻める国を選んでください');
      trackEvent('match_start', { mode: G.mode, match_type: state.kind || 'room' });
      setAnalyticsScreen('match', { mode: G.mode, match_type: state.kind || 'room' });
      narrateAdvantage();
      narrate(G.mode === 'beginner' ? '対戦開始。国力1位を目指してください。' : '対戦開始。シーパワー対ランドパワーです。', { priority: true });
    }
    handleOnlineEvent(event);
    refreshHomelandProtectionSelection();
    checkHomelandWarning();
    renderAll();
    renderCandidates();
    if (!G.pendingAttack) renderTarget();
    startOnlineTick();
    return;
  }
  if (state.phase === 'finished') {
    handleOnlineEvent(event);
    finishOnline(state);
  }
}
// 攻撃中・候補提示中に相手が母国だけへ戻って保護が復活したら選び直す。
function refreshHomelandProtectionSelection() {
  if (!G || !G.playing || G.pendingAttack || !me() || !me().alive) return false;
  if (G.target && !G.target.defense &&
      isProtectedHomeland(G, G.target.countryId, me())) {
    logMsg(`${byId[G.target.countryId].name} は母国保護中なので選び直し`);
    newCandidates();
    return true;
  }
  if (!G.target && G.candidates.some(c => isProtectedHomeland(G, c.countryId, me()))) {
    newCandidates();
    return true;
  }
  return false;
}
function onlineTimeLeft(state) {
  if (!state.endsAt) return state.settings.durationSec;
  return Math.max(0, (state.endsAt - (Date.now() + online.clockOffset)) / 1000);
}
function handleOnlineEvent(event) {
  if (!event || !G) return;
  if (event.kind === 'captured') {
    delete online.remoteAttacks[event.to];
    const capturer = playerById(G, event.to);
    if (capturer) capturer.attackTargetId = null;
    if (capturer) {
      capturer.captures = (capturer.captures || 0) + 1;
      logMsg(`${capturer.name} が ${byId[event.countryId].name} を制圧`);
      narrateCapture(capturer, event.countryId, event.from ?? null);
    }
    if (event.to === G.myId) {
      G.pendingAttack = false;
      clearTimeout(online.pendingTimer);
      sfx.capture();
      if (G.playing && me().alive) newCandidates();
    } else if (G.target && G.target.countryId === event.countryId && !G.pendingAttack) {
      if (G.target.defense) {
        sfx.lose();
        logMsg(`防衛失敗…母国${byId[event.countryId].name}を失った`);
        narrate(`母国${byId[event.countryId].name}を失いました。`, { priority: true });
      } else if (G.mode !== 'beginner' && capturer && capturer.faction === me().faction) {
        logMsg(`仲間の ${capturer.name} が ${byId[event.countryId].name} を制圧。選び直し`);
      } else {
        sfx.lose();
        logMsg(`${byId[event.countryId].name} を先に取られた！ 選び直し`);
      }
      newCandidates();
    } else if (!G.target && G.playing && me().alive &&
        (G.candidates.length === 0 || G.candidates.some(c => G.owner[c.countryId] === G.myId || isAllyOwner(G, me(), G.owner[c.countryId]) || isProtectedHomeland(G, c.countryId, me())))) {
      newCandidates();
    }
    if (event.eliminatedId) {
      const p = playerById(G, event.eliminatedId);
      if (p) logMsg(eliminatedText(p));
      if (event.eliminatedId === G.myId) {
        narrate(`${eliminatedText(p)}観戦に移ります。`, { priority: true });
        showSpectate();
        G.candidates = []; G.target = null;
        renderCandidates(); renderTarget();
      }
    }
  }
  if (event.kind === 'defense_success' || event.kind === 'defense_succeeded') {
    handleDefenseMessage({ type: 'defense_succeeded', playerId: event.playerId, countryId: event.countryId });
  }
  if (event.kind === 'player_disconnected') logMsg('参加者の接続が切れました');
  if (event.kind === 'player_reconnected') logMsg('参加者が再接続しました');
}
function handleAttackFailed(msg) {
  if (!G || !G.online) return;
  if (msg.asPlayerId && msg.asPlayerId !== G.myId) {
    const cpu = playerById(G, msg.asPlayerId);
    // チート対策の経過時間下限（too_fast）: サーバーが示す待ち時間だけ待って再送する
    // （通信ゆらぎ等で僅かに下回った場合にCPUの制圧が消えないため。最大3回）
    const pendingCpu = online.pendingCpuAttacks[msg.asPlayerId];
    if (msg.reason === 'too_fast' && cpu && pendingCpu
        && pendingCpu.countryId === msg.countryId && pendingCpu.retries < 3
        && Number.isFinite(msg.retryAfterMs) && msg.retryAfterMs >= 0 && msg.retryAfterMs <= 3000) {
      pendingCpu.retries++;
      cpu.pendingAttack = true;
      cpu.pendingSince = Date.now();
      setTimeout(() => {
        if (G && G.online && G.playing) {
          onlineSend({ type: 'attack', countryId: pendingCpu.countryId,
            expectedOwner: pendingCpu.expectedOwner, asPlayerId: msg.asPlayerId });
        }
      }, msg.retryAfterMs + 50);
      return;
    }
    delete online.pendingCpuAttacks[msg.asPlayerId];
    if (cpu) { cpu.pendingAttack = false; cpu.targetId = null; cpu.progress = 0; }
    return;
  }
  // 自分の制圧が経過時間下限（too_fast）で拒否された場合も、待ち時間後に再送する
  if (msg.reason === 'too_fast' && online.pendingAttackInfo
      && online.pendingAttackInfo.countryId === msg.countryId
      && online.pendingAttackInfo.retries < 3
      && Number.isFinite(msg.retryAfterMs) && msg.retryAfterMs >= 0 && msg.retryAfterMs <= 3000) {
    const pending = online.pendingAttackInfo;
    pending.retries++;
    logMsg('制圧の確認を待っています…');
    clearTimeout(online.pendingTimer);
    setTimeout(() => {
      if (G && G.online && G.playing && G.pendingAttack) {
        onlineSend({ type: 'attack', countryId: pending.countryId,
          expectedOwner: pending.expectedOwner });
        clearTimeout(online.pendingTimer);
        online.pendingTimer = setTimeout(() => {
          if (G && G.online && G.pendingAttack) {
            G.pendingAttack = false;
            online.pendingAttackInfo = null;
            logMsg('制圧の応答がありません。選び直し');
            if (G.playing && me().alive) newCandidates();
            renderAll();
          }
        }, 4000);
      }
    }, msg.retryAfterMs + 50);
    renderAll();
    return;
  }
  online.pendingAttackInfo = null;
  G.pendingAttack = false;
  clearTimeout(online.pendingTimer);
  const cname = byId[msg.countryId] ? byId[msg.countryId].name : msg.countryId;
  if (msg.reason === 'taken') {
    const owner = playerById(G, msg.owner);
    if (G.mode !== 'beginner' && owner && owner.faction === me().faction) {
      logMsg(`仲間が先に ${cname} を制圧。選び直し`);
    } else {
      sfx.lose();
      logMsg(`${cname} を先に取られた！ 選び直し`);
      narrate(`${cname}を先に取られました。`, { key: 'taken', minIntervalMs: 5000 });
    }
  } else if (msg.reason === 'protected') {
    logMsg(`${cname} は母国保護中なので攻撃できません。選び直し`);
  } else if (msg.reason === 'ally') {
    logMsg(`${cname} は仲間の領地なので奪えません。選び直し`);
  } else if (msg.reason === 'not_adjacent') {
    logMsg(`${cname} には隣接していないため制圧できません。選び直し`);
  } else if (msg.reason === 'defended') {
    sfx.lose();
    logMsg(`${cname} の母国防衛に退けられた！ 選び直し`);
    narrate(`${cname}の防衛に退けられました。`, { key: 'defended', minIntervalMs: 5000 });
  } else if (msg.reason === 'too_fast') {
    logMsg('制圧の間隔が短すぎます。選び直し');
  }
  if (G.playing && me().alive) newCandidates();
  renderAll();
}
// サーバーが攻撃矢印に対応している場合だけ、自分の攻撃開始/終了を通知する。
// 対応の有無は state.capabilities.attackArrows か state.attackArrowsSupported で示す想定。
function onlineAttackArrowsSupported() {
  const st = online.state;
  return !!(st && ((st.capabilities && st.capabilities.attackArrows) || st.attackArrowsSupported));
}
function onlineNotifyAttackStarted(countryId) {
  if (G && G.online && onlineAttackArrowsSupported()) {
    onlineSend({ type: 'attack_started', countryId });
  }
}
function onlineNotifyAttackEnded(countryId, reason) {
  if (G && G.online && onlineAttackArrowsSupported()) {
    onlineSend({ type: 'attack_ended', countryId: countryId || null, reason: reason || 'cancelled' });
  }
}
// サーバーが母国防衛に対応している場合だけ防衛開始/成功を通知する。
// 対応の有無は state.capabilities.defense か state.defenseSupported で示す想定。
// 未対応サーバーでは、オンラインの防衛成功は自分の画面表示のみで、
// 攻撃側の制圧を止めるにはサーバー側の判定追加が必要（引き渡しメモ参照）。
function onlineDefenseSupported() {
  const st = online.state;
  return !!(st && ((st.capabilities && st.capabilities.defense) || st.defenseSupported));
}
function onlineNotifyDefenseStarted(countryId, asPlayerId) {
  if (G && G.online && onlineDefenseSupported()) {
    const msg = { type: 'defense_started', countryId };
    if (asPlayerId !== undefined && asPlayerId !== null) msg.asPlayerId = asPlayerId;
    onlineSend(msg);
  }
}
function onlineNotifyDefenseSucceeded(countryId, asPlayerId) {
  if (G && G.online && onlineDefenseSupported()) {
    const msg = { type: 'defense_succeeded', countryId };
    if (asPlayerId !== undefined && asPlayerId !== null) msg.asPlayerId = asPlayerId;
    onlineSend(msg);
  }
}
// 他人の母国防衛通知の受け口。防衛成功なら、その母国への攻撃（自分の分含む）を退ける。
function handleDefenseMessage(msg) {
  if (!G || !msg.countryId || !byId[msg.countryId]) return;
  const defender = msg.playerId !== undefined ? playerById(G, msg.playerId) : null;
  if (msg.type === 'defense_started') {
    if (defender && defender.id !== G.myId && G.target && !G.target.defense &&
        G.target.countryId === msg.countryId) {
      logMsg(`${defender.name} が母国防衛に入った！ 先に打ち終えろ`);
      narrate(`${defender.name}が母国防衛に入りました。`, { key: 'cpu-defense', minIntervalMs: 8000 });
    }
    return;
  }
  if (msg.type === 'defense_failed') return; // 制圧イベント側で処理する
  // defense_succeeded
  Object.entries(online.remoteAttacks).forEach(([pid, cid]) => {
    if (cid === msg.countryId) delete online.remoteAttacks[pid];
  });
  G.players.forEach(pl => {
    if (pl.attackTargetId === msg.countryId) pl.attackTargetId = null;
    if (pl.isCpu && pl.targetId === msg.countryId) { pl.targetId = null; pl.progress = 0; pl.pendingAttack = false; }
  });
  if (defender && defender.id !== G.myId) {
    logMsg(`${defender.name} が母国防衛に成功！ 攻撃を退けられた`);
  }
  if (G.target && !G.target.defense && G.target.countryId === msg.countryId && !G.pendingAttack) {
    sfx.lose();
    newCandidates();
  }
  checkHomelandWarning();
  renderAll();
  renderCandidates();
}
// 結果画面・結果保存画像で各プレイヤーの正確性・速度・入力別
// （PC／スマホ／音声）を出すため、対戦中に自分の分（ホストはCPU分も）を
// サーバーへ申告する。音声入力の正確性は聞き取り成功率、速度は字/分。
// サーバーが capabilities.typingStats を示す場合だけ送る（未対応サーバー・
// 旧クライアントの他プレイヤーは正確性・速度・入力別とも「―」表示）。
function onlineTypingStatsSupported() {
  const st = online.state;
  return !!(st && st.capabilities && st.capabilities.typingStats);
}
function onlineReportTypingStats() {
  if (!G || !G.online || !G.playing || !onlineTypingStatsSupported()) return;
  const now = Date.now();
  if (now - (online.lastTypingStatsAt || 0) < 5000) return;
  online.lastTypingStatsAt = now;
  onlineSend({ type: 'typing_stats', typingSpeed: playerTypingSpeed(me()),
    accuracy: playerAccuracy(me()), inputType: playerInputType(me()) });
  if (isOnlineHost()) {
    for (const cpu of G.players.filter(pl => pl.isCpu)) {
      // CPUはミスなしで打つため精度100%として申告する
      onlineSend({ type: 'typing_stats', asPlayerId: cpu.id,
        typingSpeed: Math.round((cpu.speed || 2.2) * 60), accuracy: 100,
        inputType: 'cpu' });
    }
  }
}
function onlineSendAttack(countryId, expectedOwner) {
  G.pendingAttack = true;
  online.pendingAttackInfo = { countryId, expectedOwner: expectedOwner ?? null, retries: 0 };
  $('candidates').innerHTML = `<div class="hint">${byId[countryId].name} の制圧を送信中…</div>`;
  if (window.WTW_ON_ONLINE_ATTACK) window.WTW_ON_ONLINE_ATTACK();
  onlineSend({ type: 'attack', countryId, expectedOwner: expectedOwner ?? null });
  clearTimeout(online.pendingTimer);
  online.pendingTimer = setTimeout(() => {
    if (G && G.online && G.pendingAttack) {
      G.pendingAttack = false;
      online.pendingAttackInfo = null;
      logMsg('制圧の応答がありません。選び直し');
      if (G.playing && me().alive) newCandidates();
      renderAll();
    }
  }, 4000);
}
function startOnlineTick() {
  if (online.tickTimer) return;
  online.tickTimer = setInterval(() => {
    if (!G || !G.online || !online.state) return;
    G.timeLeft = onlineTimeLeft(online.state);
    narrateTimeLeft();
    if (G.playing && isOnlineHost()) {
      for (const cpu of G.players.filter(p => p.isCpu)) {
        if (cpu.pendingAttack && Date.now() - cpu.pendingSince > 4000) {
          cpu.pendingAttack = false; cpu.targetId = null; cpu.progress = 0;
        }
        const events = tickCpuOnline(G, cpu, 0.1);
        for (const ev of events) {
          if (ev.type === 'cpuDefenseStart') {
            onlineNotifyDefenseStarted(ev.countryId, cpu.id);
            if (G.target && !G.target.defense && G.target.countryId === ev.countryId) {
              logMsg(`${cpu.name} が母国防衛に入った！ 先に打ち終えろ`);
              narrate(`${cpu.name}が母国防衛に入りました。`, { key: 'cpu-defense', minIntervalMs: 8000 });
            }
          }
          if (ev.type === 'defenseSuccess') {
            onlineNotifyDefenseSucceeded(ev.countryId, cpu.id);
            logMsg(`${cpu.name} が母国防衛に成功！ 攻撃を退けられた`);
            if (G.target && !G.target.defense && G.target.countryId === ev.countryId && !G.pendingAttack) {
              sfx.lose();
              newCandidates();
            }
          }
          if (ev.type === 'cpuTarget' && G.owner[ev.countryId] === G.myId &&
              ev.countryId !== me().startCountry) {
            const now = Date.now();
            if (now - G.lastWarnAt > 3000) {
              G.lastWarnAt = now;
              sfx.warn();
              showWarning(`⚠ ${byId[ev.countryId].name} が ${cpu.name} に攻められています！`);
              narrate(`${byId[ev.countryId].name}が攻められています。`,
                { key: 'warn-' + ev.countryId, minIntervalMs: 10000 });
            }
          }
          if (ev.type === 'cpuAttack') {
            online.pendingCpuAttacks[cpu.id] = { countryId: ev.countryId,
              expectedOwner: ev.expectedOwner ?? null, retries: 0 };
            onlineSend({ type: 'attack', countryId: ev.countryId, expectedOwner: ev.expectedOwner, asPlayerId: cpu.id });
          }
        }
      }
    }
    if (G.playing) { checkHomelandWarning(); onlineReportTypingStats(); }
    if (G.playing || G.finished) renderAll();
  }, 100);
}
function finishOnline(state) {
  if (!G) return;
  homelandAlertStop();
  const already = G.finished && !$('result-screen').classList.contains('hidden');
  if (!already) { trackEvent('match_finish', { mode: G.mode, match_type: state.kind || 'room' }); setAnalyticsScreen('result', { mode: G.mode, match_type: state.kind || 'room' }); }
  G.finished = true;
  G.playing = false;
  G.pendingAttack = false;
  const result = state.result || { winners: [], draw: true, standings: [], reason: '' };
  // 勝敗は地政学モードがリムランド59カ国・地域のGPシェア（陣営）、通常モードが
  // 個人GP最大（自国GP最大化）で判定する。サーバーresultに依存しすぎず、
  // ownersから判定を計算して表示する。サーバー側も同じ判定に合わせる
  // 必要がある（未対応サーバーでは終了タイミング・勝者がずれる）。
  let winnerFaction = winnerFactionAtTimeUp(G);
  if (result.reason === 'last_survivor') {
    const aliveFactions = ['sea', 'land'].filter(f =>
      factionPlayers(G, f).some(pl => pl.alive));
    if (aliveFactions.length === 1) winnerFaction = aliveFactions[0];
  }
  if (result.reason === 'keypoints_complete') {
    winnerFaction = instantWinnerFaction(G) || winnerFaction;
  }
  const myFaction = me() ? me().faction : null;
  // 通常モードは個人1位（サーバーの winnerPlayerIds があればそれを正とし、なければ owners から計算）
  let beginnerTop = null;
  if (G.mode === 'beginner') {
    const ids = Array.isArray(result.winnerPlayerIds) ? result.winnerPlayerIds : [];
    beginnerTop = ids.map(id => playerById(G, id)).filter(Boolean);
    if (!beginnerTop.length) beginnerTop = beginnerTopPlayers(G);
  }
  bgmSetScene(beginnerTop
    ? (beginnerTop.length === 1 && beginnerTop[0].id === G.myId ? 'result-win' : 'result-lose')
    : (winnerFaction && winnerFaction === myFaction ? 'result-win' : 'result-lose'));
  if (!already) {
    if (beginnerTop) {
      if (beginnerTop.some(pl => pl.id === G.myId)) sfx.win(); else sfx.lose();
      narrate(beginnerTop.length === 1
        ? `${displayName(beginnerTop[0])}の勝利です。` : '引き分けです。同率1位です。',
        { priority: true });
    } else {
      if (winnerFaction && winnerFaction === myFaction) sfx.win();
      else if (winnerFaction) sfx.lose();
      narrate(!winnerFaction ? '引き分けです。' : `${factionLabel(winnerFaction)}の勝利です。`,
        { priority: true });
    }
  }
  const reasonMap = {
    time_up: G.mode === 'beginner' ? '時間切れ判定（国力）' : '時間切れ判定（リムランドGPシェア）',
    keypoints_complete: '地政学モード勝利',
    last_survivor: G.mode === 'beginner' ? '生き残り1人' : '相手陣営の全滅',
  };
  const reasonText = reasonMap[result.reason] || result.reason || '';
  // サーバーstandingsの正確性・速度・入力別を取り込む（結果表示用）
  (result.standings || []).forEach(st => {
    const pl = playerById(G, st.playerId);
    if (pl && typeof st.typingSpeed === 'number') pl.typingSpeed = st.typingSpeed;
    if (pl && typeof st.accuracy === 'number') pl.accuracy = st.accuracy;
    if (pl && ['pc', 'smartphone', 'voice', 'cpu'].includes(st.inputType)) pl.inputType = st.inputType;
  });
  if (state.kind === 'scheduled' && typeof collectionRewardScheduled === 'function') {
    collectionRewardScheduled(state, result, beginnerTop, winnerFaction);
  } else if (typeof collectionClearResultText === 'function') {
    collectionClearResultText();
  }
  if (beginnerTop) {
    showFactionResult(null, reasonText,
      beginnerTop.length === 1 ? `${displayName(beginnerTop[0])}の勝利` : '引き分け');
  } else {
    showFactionResult(winnerFaction, reasonText);
  }
  const rematchBtn = $('btn-rematch');
  if (state.kind === 'scheduled') { rematchBtn.textContent = '次の定期試合はタイトルから参加'; rematchBtn.disabled = true; const rn = $('result-ranking-note'); rn.innerHTML = (G.mode === 'beginner' ? 'この定期試合の国力上位3人は' : 'この定期試合のリムランド獲得GP上位3人は') + '<a href="https://geopoliticaltyping.blogspot.com/p/ranking.html" target="_top" rel="noopener">ランキング掲示板</a>に載ります（過去24回分）。'; rn.classList.remove('hidden'); $('btn-result-ranking').classList.remove('hidden'); }
  else if (isOnlineHost()) { rematchBtn.textContent = '再戦（ロビーに戻る）'; rematchBtn.disabled = false; }
  else { rematchBtn.textContent = 'ホストの再戦待ち'; rematchBtn.disabled = true; }
  $('result-screen').classList.remove('hidden');
  initMapIfNeeded();
  renderMap();
}
let mapInitialized = false;
function initMapIfNeeded() {
  if (!document.getElementById('map-Japan')) initMap();
}
// ===== ロビー（案2改「上地図＋左右2陣営」） =====
// 上部地図で開始国を選び（タイトル画面と同じ方式）、下段は左＝ランドパワー、
// 中央＝シーパワー、右＝部屋設定。陣営を変えるとカードは反対側の列へ移る。
const CPU_STRENGTH_LABEL = { weak: '弱', normal: '普通', strong: '強' };
// CPUの陣営・開始国指定: add_cpuは自動割当のみなので、追加で増えたCPUを
// 特定して set_profile（asPlayerId指定・ホストのみ可）で上書きする。
// 強さはプロトコルに無いためホストのクライアント内（cpuStrengthById）で保持する。
function applyPendingCpuAdds(state, event) {
  if (!online.pendingCpuAdds.length || state.phase !== 'lobby') return;
  const now = Date.now();
  const claimed = new Set();
  const remaining = [];
  for (const pending of online.pendingCpuAdds) {
    if (now - pending.at > 15000) continue; // 追加に失敗した待ちは捨てる
    let cpu = null;
    if (event && event.kind === 'cpu_added' && event.playerId
        && !pending.existingIds.includes(event.playerId)) {
      cpu = state.players.find(p => p.id === event.playerId && p.isCpu) || null;
    }
    if (!cpu) {
      cpu = state.players.find(p => p.isCpu
        && !pending.existingIds.includes(p.id) && !claimed.has(p.id)) || null;
    }
    if (!cpu) { remaining.push(pending); continue; }
    claimed.add(cpu.id);
    online.cpuStrengthById[cpu.id] = pending.strength;
    const local = playerById(G, cpu.id);
    if (local) local.speed = CPU_SPEEDS[pending.strength];
    onlineSend({ type: 'set_profile', asPlayerId: cpu.id,
      name: byId[pending.country] ? byId[pending.country].name : undefined,
      faction: pending.faction, startCountry: pending.country });
  }
  online.pendingCpuAdds = remaining;
}
function selectLobbyStart(faction, id) {
  if (!G || !online.state || online.state.phase !== 'lobby') return;
  const my = me();
  if (!my || my.startCountry === id) return;
  const owner = G.players.find(p => p.id !== G.myId && p.startCountry === id);
  if (owner) {
    lobbyError(`${byId[id].name}は${owner.name}が選択中です`);
    return;
  }
  if (faction !== my.faction
      && G.players.filter(p => p.faction === faction).length >= MAX_PER_FACTION) {
    lobbyError(`${factionLabel(faction)}は最大${MAX_PER_FACTION}人です`);
    return;
  }
  lobbyError('');
  onlineSend({ type: 'set_profile', faction, startCountry: id });
}
