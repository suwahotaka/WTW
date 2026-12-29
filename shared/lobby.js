// タイピング地政学 共通JS（PC版・スマホ版共通）。単体HTMLから外出し（2026-12-29）。
// ロビー参加者カード・ロビー描画・ロビーチャット表示の共通部。
function lobbyCardHtml(p, state, host) {
  const mine = p.id === G.myId;
  const ready = p.ready || p.isCpu;
  const nameHtml = mine
    ? `<input id="lobby-name" class="text-input" maxlength="16" value="${escHtml(p.name)}" aria-label="あなたの名前">` +
      `<button id="btn-lobby-name" class="small-btn" type="button">変更</button>`
    : `<span class="lobby-card-name">${escHtml(p.name)}</span>`;
  const strength = online.cpuStrengthById[p.id];
  // ホストの追放ボタン: 部屋ロビーの人間参加者のみ（切断中のまま残った参加者への対応）。
  // 定期試合はホスト不在のため出さない。旧サーバーでは capabilities が無いので出さない。
  const kickHtml = (host && !p.isCpu && !mine && state.kind !== 'scheduled'
      && state.capabilities && state.capabilities.hostKick)
    ? ` <button class="small-btn" data-kick-player="${escHtml(p.id)}" type="button" title="この参加者を部屋から退出させる（再参加はできます）">追放</button>`
    : '';
  const cpuHtml = !p.isCpu ? ''
    : host
      ? ` <button class="small-btn" data-cpu-strength-cycle="${escHtml(p.id)}" type="button" title="クリックで強さを変更">CPU・強さ：${CPU_STRENGTH_LABEL[strength || online.cpuStrength]}</button>` +
        ` <button class="small-btn" data-remove-cpu="${escHtml(p.id)}" type="button">削除</button>`
      : ' CPU';
  return `<div class="lobby-card" data-player-id="${escHtml(p.id)}" style="border-color:${p.color}">` +
    `<div class="lobby-card-main"><span class="dot${patternClassFor(p)}" style="background-color:${p.color}"></span>${nameHtml}` +
    `<span class="lobby-ready ${ready ? 'ok' : 'wait'}">${ready ? '準備OK' : '準備中…'}</span></div>` +
    `<div class="lobby-card-sub">開始国：${byId[p.startCountry] ? byId[p.startCountry].name : escHtml(p.startCountry)}` +
    `${p.id === state.hostId ? '（ホスト）' : ''}${cpuHtml}` +
    `${!p.connected && !p.isCpu ? ' 切断中' : ''}${kickHtml}</div></div>`;
}
function lobbyEmptyHtml(faction, host) {
  if (online.state && online.state.kind === 'scheduled') {
    return `<div class="lobby-empty"><div class="lobby-empty-main">空き枠</div>` +
      `<div class="lobby-empty-note">参加者を待っています。${online.state.settings && online.state.settings.mode === 'beginner' ? '開始時に最低6人になるようCPUが自動補充されます' : '開始時に両陣営同人数（最低3対3）になるようCPUが自動補充されます'}</div></div>`;
  }
  const total = G.players.length;
  const factionCount = G.players.filter(p => p.faction === faction).length;
  if (total >= MAX_PLAYERS) {
    return `<div class="lobby-empty disabled"><div class="lobby-empty-main">空き枠なし</div>` +
      `<div class="lobby-empty-note">合計${MAX_PLAYERS}人です</div></div>`;
  }
  if (factionCount >= MAX_PER_FACTION) {
    return `<div class="lobby-empty disabled"><div class="lobby-empty-main">空き枠なし</div>` +
      `<div class="lobby-empty-note">同陣営は最大${MAX_PER_FACTION}人です</div></div>`;
  }
  if (!host) {
    return `<div class="lobby-empty"><div class="lobby-empty-main">空き枠</div>` +
      `<div class="lobby-empty-note">ホストがこの陣営にCPUを追加できます</div></div>`;
  }
  const takenStarts = new Set(G.players.map(p => p.startCountry));
  const choice = online.lobbyCpuChoice[faction];
  if (!choice.country || takenStarts.has(choice.country)
      || !START_COUNTRIES[faction].includes(choice.country)) {
    choice.country = START_COUNTRIES[faction].find(id => !takenStarts.has(id)) || null;
  }
  const pending = online.pendingCpuAdds.some(p => p.faction === faction);
  const countryBtns = START_COUNTRIES[faction].map(id =>
    `<button data-lobby-cpu-country="${faction}:${id}" class="${choice.country === id ? 'sel' : ''}" ` +
    `${takenStarts.has(id) ? 'disabled title="使用中"' : ''} type="button">${byId[id].name}</button>`).join('');
  const strengthBtns = ['weak', 'normal', 'strong'].map(v =>
    `<button data-lobby-cpu-strength="${faction}:${v}" class="${choice.strength === v ? 'sel' : ''}" type="button">${CPU_STRENGTH_LABEL[v]}</button>`).join('');
  return `<div class="lobby-empty"><div class="lobby-empty-main"><span>空き枠</span>` +
    `<button class="lobby-add-cpu" id="btn-add-cpu-${faction}" data-add-cpu="${faction}" type="button" ` +
    `${pending || !choice.country ? 'disabled' : ''}>${pending ? '追加中…' : '＋CPU追加'}</button></div>` +
    `<div class="lobby-empty-note">この陣営側から国を選んで追加（${choice.country ? byId[choice.country].name : '空きなし'}・強さ選択）</div>` +
    `<div class="lobby-empty-controls"><div class="lobby-mini-seg">${countryBtns}</div>` +
    `<div class="lobby-mini-seg">${strengthBtns}</div></div></div>`;
}
function renderLobby() {
  const state = online.state;
  if (!state || !G) return;
  // 名前入力中に入力値・フォーカスを失わないよう退避する
  const nameInput = $('lobby-name');
  const nameDraft = nameInput && document.activeElement === nameInput
    ? { value: nameInput.value, start: nameInput.selectionStart } : null;
  $('lobby-code').textContent = state.code || online.code;
  $('lobby-room-name').textContent = state.name ? `部屋名：${state.name}` : '';
  $('invite-link').value = inviteText(state.code || online.code, state.name);
  const host = isOnlineHost();
  const humanCount = G.players.filter(p => !p.isCpu).length;
  const cpuCount = G.players.filter(p => p.isCpu).length;
  $('lobby-count').textContent = `人間 ${humanCount}人／CPU ${cpuCount}体（最大${MAX_PLAYERS}人）`;
  const scheduled = state.kind === 'scheduled';
  document.querySelector('#lobby-top h1').textContent = scheduled ? `定期試合ロビー（${modeShortLabel(state.settings.mode)}）` : 'ロビー';
  $('lobby-code-wrap').classList.toggle('hidden', scheduled);
  $('invite-link').classList.toggle('hidden', scheduled);
  $('btn-copy-invite').classList.toggle('hidden', scheduled);
  $('lobby-scheduled-countdown').classList.toggle('hidden', !scheduled);
  $('lobby-footnote').textContent = state.settings.mode === 'beginner'
    ? (scheduled ? '国を取り合って、国力1位を目指せ！ 開始時刻になると自動で始まります。開始国は地図から変更できます'
                 : '国を取り合って、国力1位を目指せ！ 自分の名前・開始国は、自分のカードと地図から変更できます')
    : (scheduled ? 'GP＝地政学視点の国力。開始時刻になると自動で始まります。開始国は地図から変更できます'
                 : 'GP＝地政学視点の国力。自分の名前・開始国は、自分のカードと地図から変更できます');
  // 通常モードは陣営名・陣営色で表示しない（開始国の地形タイプで分ける）
  $('lobby-screen').dataset.mode = state.settings.mode;
  document.querySelector('#lobby-col-land h2').textContent =
    state.settings.mode === 'beginner' ? '大陸の国から開始' : 'ランドパワー';
  document.querySelector('#lobby-col-sea h2').textContent =
    state.settings.mode === 'beginner' ? '島国から開始' : 'シーパワー';
  updateScheduledCountdowns();
  renderLobbyChat();
  // 下段左＝ランドパワー、中央＝シーパワー。陣営変更でカードは反対側へ移る
  for (const faction of ['land', 'sea']) {
    const members = G.players.filter(p => p.faction === faction);
    $(`lobby-${faction}-count`).textContent =
      `${factionLabel(faction)} ${members.length}人`;
    $(`lobby-${faction}-players`).innerHTML =
      members.map(p => lobbyCardHtml(p, state, host)).join('');
    $(`lobby-${faction}-empty`).innerHTML = lobbyEmptyHtml(faction, host);
  }
  if (nameDraft) {
    const restored = $('lobby-name');
    if (restored) {
      restored.value = nameDraft.value;
      restored.focus();
      try { restored.setSelectionRange(nameDraft.start, nameDraft.start); } catch (e) {}
    }
  }
  const nameBtn = $('btn-lobby-name');
  if (nameBtn) nameBtn.addEventListener('click', () => {
    const name = $('lobby-name').value.trim();
    if (name) onlineSend({ type: 'set_profile', name });
  });
  document.querySelectorAll('[data-remove-cpu]').forEach(b => {
    b.addEventListener('click', () => {
      delete online.cpuStrengthById[b.dataset.removeCpu];
      onlineSend({ type: 'remove_cpu', playerId: b.dataset.removeCpu });
    });
  });
  document.querySelectorAll('[data-kick-player]').forEach(b => {
    b.addEventListener('click', () => {
      const target = playerById(G, b.dataset.kickPlayer);
      const name = target ? target.name : '参加者';
      if (!confirm(`「${name}」を部屋から退出させますか？（再参加はできます）`)) return;
      onlineSend({ type: 'kick_player', playerId: b.dataset.kickPlayer });
    });
  });
  document.querySelectorAll('[data-cpu-strength-cycle]').forEach(b => {
    b.addEventListener('click', () => {
      const order = ['weak', 'normal', 'strong'];
      const current = online.cpuStrengthById[b.dataset.cpuStrengthCycle] || online.cpuStrength;
      const next = order[(order.indexOf(current) + 1) % order.length];
      online.cpuStrengthById[b.dataset.cpuStrengthCycle] = next;
      online.cpuStrength = next;
      const cpu = playerById(G, b.dataset.cpuStrengthCycle);
      if (cpu) cpu.speed = CPU_SPEEDS[next];
      renderLobby();
    });
  });
  document.querySelectorAll('[data-lobby-cpu-country]').forEach(b => {
    b.addEventListener('click', () => {
      const [faction, country] = b.dataset.lobbyCpuCountry.split(':');
      online.lobbyCpuChoice[faction].country = country;
      renderLobby();
    });
  });
  document.querySelectorAll('[data-lobby-cpu-strength]').forEach(b => {
    b.addEventListener('click', () => {
      const [faction, strength] = b.dataset.lobbyCpuStrength.split(':');
      online.lobbyCpuChoice[faction].strength = strength;
      renderLobby();
    });
  });
  document.querySelectorAll('[data-add-cpu]').forEach(b => {
    b.addEventListener('click', () => {
      const faction = b.dataset.addCpu;
      const choice = online.lobbyCpuChoice[faction];
      if (!choice.country || G.players.length >= MAX_PLAYERS
          || G.players.filter(p => p.faction === faction).length >= MAX_PER_FACTION
          || G.players.some(p => p.startCountry === choice.country)) return;
      const pending = { faction, country: choice.country, strength: choice.strength,
        existingIds: G.players.map(p => p.id), at: Date.now() };
      online.pendingCpuAdds.push(pending);
      if (!onlineSend({ type: 'add_cpu' })) {
        online.pendingCpuAdds = online.pendingCpuAdds.filter(p => p !== pending);
        lobbyError('接続されていません');
        return;
      }
      lobbyError('');
      renderLobby();
    });
  });
  // 右側: 部屋設定（形式・モード・制限時間）。定期試合は固定＋待機案内
  if (scheduled) {
    $('lobby-settings-title').textContent = `定期試合（${modeShortLabel(state.settings.mode)}・3分固定）`;
    // 広告枠の差し込み口: H5ゲーム広告が承認されたら、この待機案内の位置に
    // 任意リワード広告（「広告を見て待つ」）等を置く想定。現時点は案内表示のみ。
    $('lobby-settings').innerHTML =
      `<div class="scheduled-waiting">開始まで待機中<br>` +
      `<span id="scheduled-waiting-countdown"></span><br>` +
      `<span class="note">${state.settings.mode === 'beginner' ? '最低6人になるようCPUが補充されます。' : '両陣営同人数（最低3対3）になるようCPUが補充され、開始国はGPが均等に近づくよう選ばれます。'}<br>` +
      `開始後の途中参加はできません。</span></div>`;
    $('lobby-action-row').classList.add('hidden');
    updateLobbyMap();
    updateScheduledCountdowns();
    return;
  }
  $('lobby-action-row').classList.remove('hidden');
  $('lobby-settings-title').textContent =
    host ? '部屋の設定（ホスト）' : '部屋の設定（ホストのみ変更可）';
  const st = state.settings;
  const seg = (key, options, current) => `<div class="seg">` + options.map(([v, label]) =>
    `<button data-setting="${key}" data-v="${v}" class="${String(current) === String(v) ? 'sel' : ''}" ${host ? '' : 'disabled'} type="button">${label}</button>`).join('') + `</div>`;
  $('lobby-settings').innerHTML =
    `<div class="lobby-setting-row"><span class="label">形式</span>${seg('format', [['duel', '1対1'], ['ffa', '2〜10人']], st.format)}</div>` +
    `<div class="lobby-setting-row"><span class="label">モード</span>${seg('mode', [['beginner', '通常'], ['geopolitics', '地政学']], st.mode)}</div>` +
    `<div class="lobby-setting-row"><span class="label">時間</span>${seg('durationSec', [[60, '1分'], [180, '3分'], [600, '10分']], st.durationSec)}</div>`;
  document.querySelectorAll('[data-setting]').forEach(b => {
    b.addEventListener('click', () => {
      const key = b.dataset.setting;
      const value = key === 'durationSec' ? Number(b.dataset.v) : b.dataset.v;
      onlineSend({ type: 'set_settings', [key]: value });
    });
  });
  // 準備OK・対戦開始（開始はホストのみ。ホストも準備OKを押せる）
  const my = me();
  const readyBtn = $('btn-ready');
  readyBtn.textContent = my && my.ready ? '準備OK✓' : '準備OK';
  readyBtn.classList.toggle('is-ready', !!(my && my.ready));
  const startBtn = $('btn-lobby-start');
  startBtn.disabled = !host;
  startBtn.title = host ? '' : 'ホストのみ開始できます';
  updateLobbyMap();
}

