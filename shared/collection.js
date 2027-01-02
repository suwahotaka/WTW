// タイピング地政学 共通JS（PC版・スマホ版共通）。
// コレクションモード（最大3セーブスロット＋GP通貨＋隣接・遠征購入＋
// 定期試合報酬連携）。サーバー変更なし、localStorage完結。
// コレクション資産は通常対戦には持ち込めない。GPが増える経路は
// チュートリアル完了ボーナス（スロットごと初回+100）／
// コレクション戦の制圧分／定期試合（通常・地政学両モード）完走報酬のみ。
const COLLECTION_KEY = 'wtw-collection-v1';
const COLLECTION_GOLD = '#f1c40f';
const COLLECTION_BUYABLE_FILL = '#aeb6bf';
const COLLECTION_UNOWNED_FILL = '#3d4a57';
let collectionUi = { tab: 'map', filter: 'buyable', createSlotId: null,
  selectedCountryId: null, strength: 'normal', lastResultText: '',
  lastResultKey: '' };

function collectionStartIds() {
  return [...START_COUNTRIES.sea, ...START_COUNTRIES.land];
}
function collectionFactionOf(id) {
  if (START_COUNTRIES.sea.includes(id)) return 'sea';
  if (START_COUNTRIES.land.includes(id)) return 'land';
  return byId[id] && byId[id].type === 'land' ? 'land' : 'sea';
}
function collectionEmptyData() {
  return { version: 1, activeSlotId: null, slots: [null, null, null] };
}
function collectionSanitizeSlot(raw, id) {
  if (!raw || typeof raw !== 'object') return null;
  if (!collectionStartIds().includes(raw.homeland)) return null;
  const owned = [];
  (Array.isArray(raw.owned) ? raw.owned : []).forEach(cid => {
    if (byId[cid] && !owned.includes(cid)) owned.push(cid);
  });
  if (!owned.includes(raw.homeland)) owned.unshift(raw.homeland);
  const now = Date.now();
  return {
    id,
    homeland: raw.homeland,
    owned,
    gpWallet: Math.max(0, Math.floor(Number(raw.gpWallet) || 0)),
    tutorialBonusGranted: !!raw.tutorialBonusGranted,
    createdAt: Number(raw.createdAt) || now,
    updatedAt: Number(raw.updatedAt) || now,
    rewardedScheduledKeys: (Array.isArray(raw.rewardedScheduledKeys)
      ? raw.rewardedScheduledKeys.filter(k => typeof k === 'string') : []).slice(-30),
    meta: raw.meta && typeof raw.meta === 'object' && !Array.isArray(raw.meta)
      ? raw.meta : {},
  };
}
function collectionLoad() {
  try {
    const raw = localStorage.getItem(COLLECTION_KEY);
    if (!raw) return collectionEmptyData();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return collectionEmptyData();
    const slots = [0, 1, 2].map(i =>
      collectionSanitizeSlot(Array.isArray(parsed.slots) ? parsed.slots[i] : null, i));
    let activeSlotId = [0, 1, 2].includes(parsed.activeSlotId)
      ? parsed.activeSlotId : null;
    if (activeSlotId !== null && !slots[activeSlotId]) activeSlotId = null;
    return { version: 1, activeSlotId, slots };
  } catch (e) {
    return collectionEmptyData(); // 破損JSON・localStorage無効でも止めない
  }
}
function collectionSave(data) {
  try {
    localStorage.setItem(COLLECTION_KEY, JSON.stringify(data));
    return true;
  } catch (e) { return false; }
}
function collectionActiveSlot(data) {
  const d = data || collectionLoad();
  return d.activeSlotId === null ? null : d.slots[d.activeSlotId];
}
function collectionSlotById(data, slotId) {
  return data && [0, 1, 2].includes(slotId) ? data.slots[slotId] : null;
}
function collectionCounts(slot) {
  if (!slot) return { owned: 0, rimland: 0, chokepoint: 0 };
  return {
    owned: slot.owned.length,
    rimland: slot.owned.filter(id => isRimland(id)).length,
    chokepoint: slot.owned.filter(id => CHOKEPOINTS[id]).length,
  };
}
// 出撃編成: 保有国から母国1国＋参戦国最大2カ国（合計最大3カ国）。
// 未選択・初期状態は母国1国のみ。選択は slot.meta.sortie に保存する。
function collectionSortieSelection(slot) {
  if (!slot) return { startId: null, bases: [], territory: [] };
  const saved = slot.meta && slot.meta.sortie ? slot.meta.sortie : {};
  let startId = saved.startId;
  if (!slot.owned.includes(startId)
      || !collectionStartIds().includes(startId)) startId = slot.homeland;
  const bases = [];
  (Array.isArray(saved.bases) ? saved.bases : []).forEach(id => {
    if (id !== startId && slot.owned.includes(id)
        && !bases.includes(id) && bases.length < 2) bases.push(id);
  });
  return { startId, bases, territory: [startId, ...bases] };
}
function collectionSetSortieStart(countryId) {
  const data = collectionLoad();
  const slot = collectionActiveSlot(data);
  if (!slot || !slot.owned.includes(countryId)
      || !collectionStartIds().includes(countryId)) return false;
  const sel = collectionSortieSelection(slot);
  slot.meta.sortie = {
    startId: countryId,
    bases: sel.bases.filter(id => id !== countryId),
  };
  slot.updatedAt = Date.now();
  collectionSave(data);
  collectionRender();
  return true;
}
function collectionToggleSortieBase(countryId) {
  const data = collectionLoad();
  const slot = collectionActiveSlot(data);
  if (!slot || !slot.owned.includes(countryId)) return false;
  const sel = collectionSortieSelection(slot);
  if (countryId === sel.startId) return false;
  if (!sel.bases.includes(countryId) && sel.bases.length >= 2) {
    collectionToast('参戦国は最大2カ国までです');
    return false;
  }
  let bases = sel.bases.includes(countryId)
    ? sel.bases.filter(id => id !== countryId)
    : [...sel.bases, countryId];
  slot.meta.sortie = { startId: sel.startId, bases };
  slot.updatedAt = Date.now();
  collectionSave(data);
  collectionRender();
  return true;
}
function collectionPrice(countryId) { return countryValue(countryId) * 10; }
// 購入可否: 隣接（陸路・海路）または海路800km超の遠征先。
// 遠征は、保有国に沿岸国（海の適性）がある場合に対象になる。
function collectionPurchaseInfo(slot, countryId) {
  const country = byId[countryId];
  if (!slot || !country) return { buyable: false, reason: 'no_slot' };
  if (slot.owned.includes(countryId)) return { buyable: false, reason: 'owned' };
  let adjacent = false, seaKm = null;
  slot.owned.forEach(id => {
    const c = byId[id];
    if ((c.neighbors || []).includes(countryId)
        || (c.seaNeighbors || []).includes(countryId)) adjacent = true;
    const km = typeof seaDistanceKm === 'function' ? seaDistanceKm(id, countryId) : null;
    if (km !== null && km > 0 && (seaKm === null || km < seaKm)) seaKm = km;
  });
  const hasCoast = slot.owned.some(id => byId[id] && byId[id].type === 'coast');
  const expedition = !adjacent && hasCoast && seaKm !== null && seaKm > 800;
  return {
    buyable: adjacent || expedition,
    adjacent, expedition, seaKm,
    reason: adjacent || expedition ? '' : 'not_adjacent',
    price: collectionPrice(countryId),
  };
}
function collectionBuyableIds(slot) {
  if (!slot) return [];
  return COUNTRY_DATA.map(c => c.id)
    .filter(id => collectionPurchaseInfo(slot, id).buyable);
}
function collectionEsc(s) {
  return String(s ?? '').replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function collectionFmt(n) { return Number(n || 0).toLocaleString('ja-JP'); }
function collectionToast(msg) {
  const el = document.getElementById('collection-toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(collectionToast.t);
  collectionToast.t = setTimeout(() => el.classList.add('hidden'), 4200);
}

// ===== スロット操作 =====
function collectionCreateSlot(slotId, homeland) {
  const data = collectionLoad();
  if (![0, 1, 2].includes(slotId) || data.slots[slotId]) return null;
  if (!collectionStartIds().includes(homeland)) return null;
  const now = Date.now();
  data.slots[slotId] = {
    id: slotId, homeland, owned: [homeland], gpWallet: 0,
    tutorialBonusGranted: false, createdAt: now, updatedAt: now,
    rewardedScheduledKeys: [], meta: {},
  };
  data.activeSlotId = slotId;
  collectionSave(data);
  if (typeof trackEvent === 'function') {
    trackEvent('collection_slot_create', { slot_id: slotId, homeland });
  }
  collectionUi.createSlotId = null;
  collectionRefreshAll();
  return data.slots[slotId];
}
function collectionSelectSlot(slotId) {
  const data = collectionLoad();
  if (!data.slots[slotId]) return false;
  data.activeSlotId = slotId;
  collectionSave(data);
  collectionUi.createSlotId = null;
  collectionRefreshAll();
  return true;
}
function collectionDeleteSlot(slotId) {
  const data = collectionLoad();
  const slot = data.slots[slotId];
  if (!slot) return false;
  if (!confirm(`スロット${slotId + 1}（${byId[slot.homeland].name}・保有${slot.owned.length}/181・${collectionFmt(slot.gpWallet)} GP）を削除しますか？`)) return false;
  data.slots[slotId] = null;
  if (data.activeSlotId === slotId) {
    const next = data.slots.findIndex(s => !!s);
    data.activeSlotId = next >= 0 ? next : null;
  }
  collectionSave(data);
  collectionUi.createSlotId = null;
  collectionRefreshAll();
  return true;
}
function collectionBuyCountry(countryId) {
  const data = collectionLoad();
  const slot = collectionActiveSlot(data);
  if (!slot) return { ok: false, reason: 'no_slot' };
  const info = collectionPurchaseInfo(slot, countryId);
  if (!info.buyable) return { ok: false, reason: info.reason };
  if (slot.gpWallet < info.price) return { ok: false, reason: 'insufficient' };
  slot.gpWallet -= info.price;
  slot.owned.push(countryId);
  slot.updatedAt = Date.now();
  collectionSave(data);
  if (typeof trackEvent === 'function') {
    trackEvent('collection_buy_country', {
      country_id: countryId, price: info.price,
      owned_count: slot.owned.length, remaining_gp: slot.gpWallet,
    });
  }
  collectionRefreshAll();
  return { ok: true, slot, price: info.price };
}

// ===== GP付与 =====
function collectionTutorialBonus() {
  const data = collectionLoad();
  const slot = collectionActiveSlot(data);
  if (!slot || slot.tutorialBonusGranted) return 0;
  slot.tutorialBonusGranted = true;
  slot.gpWallet += 100;
  slot.updatedAt = Date.now();
  collectionSave(data);
  if (typeof trackEvent === 'function') {
    trackEvent('collection_tutorial_bonus', { amount: 100 });
  }
  collectionToast(`チュートリアル完了ボーナス +100 GP（財布合計 ${collectionFmt(slot.gpWallet)} GP）`);
  collectionRefreshAll();
  return 100;
}
function collectionFinishMatch(state) {
  if (!state || !state.collectionMatch || state.collectionRewardGranted) return null;
  state.collectionRewardGranted = true;
  const data = collectionLoad();
  const slot = collectionSlotById(data, state.collectionSlotId)
    || collectionActiveSlot(data);
  const capturedGp = Math.max(0, Math.floor(state.collectionCapturedGp || 0));
  const captures = Math.max(0, Math.floor(state.collectionCaptures || 0));
  const top = typeof beginnerTopPlayers === 'function' ? beginnerTopPlayers(state) : [];
  const won = top.some(pl => pl.id === state.myId);
  const bonus = won ? Math.floor(capturedGp * 0.2) : 0;
  const earned = capturedGp + bonus;
  let wallet = null;
  if (slot) {
    slot.gpWallet += earned;
    slot.updatedAt = Date.now();
    wallet = slot.gpWallet;
    collectionSave(data);
  }
  const text = slot
    ? `獲得 +${collectionFmt(earned)} GP（財布合計 ${collectionFmt(wallet)} GP）`
      + (bonus ? `　制圧GP ${collectionFmt(capturedGp)} + 勝利20% (+${collectionFmt(bonus)})` : '')
    : `獲得 +${collectionFmt(earned)} GP（スロットがありません）`;
  state.collectionResultText = text;
  collectionUi.lastResultText = text;
  collectionUi.lastResultKey = 'collection:' + (state.resultFinishedAt || Date.now());
  if (typeof trackEvent === 'function') {
    trackEvent('collection_match_finish', {
      earned_gp: earned, captures, won: won ? 1 : 0,
      owned_count: slot ? slot.owned.length : 0,
    });
  }
  collectionRefreshEntrance();
  collectionRefreshTitleMap();
  return { earned, capturedGp, bonus, captures, won, wallet, text };
}
function collectionRewardScheduled(state, result, beginnerTop, winnerFaction) {
  if (!state || state.kind !== 'scheduled') return null;
  const key = (state.code || '') + ':'
    + (state.scheduledStartAt || (result && result.finishedAt) || '');
  if (collectionUi.lastResultKey === 'scheduled:' + key
      && collectionUi.lastResultText) {
    return { text: collectionUi.lastResultText, duplicate: true };
  }
  const data = collectionLoad();
  const slot = collectionActiveSlot(data);
  const standings = (result && result.standings) || [];
  const myStanding = standings.find(st => st.playerId === G.myId);
  const captures = myStanding && typeof myStanding.captures === 'number'
    ? myStanding.captures
    : (me() && me().captures) || 0;
  let topBonus = false;
  if (G.mode === 'beginner') {
    topBonus = !!(beginnerTop && beginnerTop.some(pl => pl.id === G.myId));
  } else {
    const idx = standings.findIndex(st => st.playerId === G.myId);
    topBonus = (winnerFaction && me() && winnerFaction === me().faction)
      || (idx >= 0 && idx < 3);
  }
  let text;
  if (!slot) {
    text = '定期試合報酬は、コレクションのスロット作成後に受け取れます';
  } else if (slot.rewardedScheduledKeys.includes(key)) {
    text = `定期試合報酬は受取済みです（財布合計 ${collectionFmt(slot.gpWallet)} GP）`;
  } else if (captures < 1) {
    // 完走しても1国も制圧していない場合は付与しない（キーも記録しない）
    text = '定期試合報酬 +0 GP（1国以上制圧で +100 GP）';
    collectionUi.lastResultText = text;
    collectionUi.lastResultKey = 'scheduled:' + key;
    return { amount: 0, text };
  } else {
    const amount = 100 + (topBonus ? 100 : 0);
    slot.gpWallet += amount;
    slot.updatedAt = Date.now();
    slot.rewardedScheduledKeys.push(key);
    slot.rewardedScheduledKeys = slot.rewardedScheduledKeys.slice(-30);
    collectionSave(data);
    text = `定期試合報酬 +${collectionFmt(amount)} GP（コレクション財布に追加・財布合計 ${collectionFmt(slot.gpWallet)} GP）`;
    if (typeof trackEvent === 'function') {
      trackEvent('collection_reward_scheduled', {
        amount, won: topBonus ? 1 : 0, mode: G.mode,
      });
    }
  }
  collectionUi.lastResultText = text;
  collectionUi.lastResultKey = 'scheduled:' + key;
  if (G) G.collectionResultText = text;
  collectionRefreshEntrance();
  collectionRefreshTitleMap();
  return { text };
}
function collectionClearResultText() {
  collectionUi.lastResultText = '';
  collectionUi.lastResultKey = '';
  if (typeof G !== 'undefined' && G) G.collectionResultText = '';
  collectionRenderResultNote();
}
function collectionResultText() {
  if (typeof G !== 'undefined' && G && G.collectionResultText) {
    return G.collectionResultText;
  }
  return collectionUi.lastResultText || '';
}
function collectionRenderResultNote() {
  const note = document.getElementById('result-collection-note');
  const btn = document.getElementById('btn-result-collection');
  const text = collectionResultText();
  const isPc = window.WTW_PLATFORM === 'pc';
  if (note) {
    // PC版は結果画面の帯（common.js resultScreenHtml）に出すため重ねない
    note.textContent = isPc ? '' : text;
    note.classList.toggle('hidden', isPc || !text);
  }
  if (btn) btn.classList.toggle('hidden', !text);
}

// ===== タイトル地図・入口ボタン =====
function collectionTitleView() {
  const setupEl = document.getElementById('setup-screen');
  return setupEl ? setupEl.dataset.view : 'mode';
}
function collectionRefreshTitleMap(view) {
  const svg = document.getElementById('title-map');
  if (!svg) return;
  const v = view || collectionTitleView();
  const setupEl = document.getElementById('setup-screen');
  const showCollection = v === 'mode'
    || (v === 'entrance' && setupEl && setupEl.dataset.mode === 'beginner');
  const data = collectionLoad();
  const slot = collectionActiveSlot(data);
  const buyable = slot && showCollection ? new Set(collectionBuyableIds(slot)) : new Set();
  const owned = slot && showCollection ? new Set(slot.owned) : new Set();
  COUNTRY_DATA.forEach(c => {
    [document.getElementById('title-map-' + c.id),
     document.getElementById('title-map-' + c.id + '-wrap')].forEach(path => {
      if (!path) return;
      if (slot && showCollection) {
        if (owned.has(c.id)) {
          path.setAttribute('fill', COLLECTION_GOLD);
          path.style.stroke = '#ffffff';
          path.style.strokeWidth = '1.2';
          path.style.strokeDasharray = '';
        } else if (buyable.has(c.id)) {
          path.setAttribute('fill', COLLECTION_BUYABLE_FILL);
          path.style.stroke = '#ecf0f1';
          path.style.strokeWidth = '1.2';
          path.style.strokeDasharray = '4 3';
        } else {
          path.setAttribute('fill', COLLECTION_UNOWNED_FILL);
          path.style.stroke = '#1a252f';
          path.style.strokeWidth = '.5';
          path.style.strokeDasharray = '';
        }
      } else {
        path.setAttribute('fill',
          ALL_RIMLAND.includes(c.id) ? NEUTRAL_KEY_FILL : '#5d6d7e');
        path.style.stroke = '';
        path.style.strokeWidth = '';
        path.style.strokeDasharray = '';
      }
    });
  });
  const legend = document.getElementById('collection-title-legend');
  if (legend) legend.classList.toggle('hidden', !(slot && showCollection));
}
function collectionRefreshEntrance() {
  const sub = document.getElementById('collection-entrance-sub');
  if (!sub) return;
  const slot = collectionActiveSlot();
  sub.textContent = slot
    ? `${slot.owned.length}/181・${collectionFmt(slot.gpWallet)} GP`
    : '世界を集めよう';
}
function collectionRefreshAll() {
  collectionRefreshEntrance();
  collectionRefreshTitleMap();
  const screen = document.getElementById('collection-screen');
  if (screen && !screen.classList.contains('hidden')) collectionRender();
}

// ===== コレクション画面 =====
function collectionOpen(source) {
  const screen = document.getElementById('collection-screen');
  if (!screen) return;
  screen.classList.remove('hidden');
  const slot = collectionActiveSlot();
  if (typeof trackEvent === 'function') {
    trackEvent('collection_open', {
      source: source || 'entrance',
      owned_count: slot ? slot.owned.length : 0,
      gp_wallet: slot ? slot.gpWallet : 0,
    });
  }
  if (typeof setAnalyticsScreen === 'function') setAnalyticsScreen('collection');
  collectionRender();
}
function collectionCloseToTitle() {
  const screen = document.getElementById('collection-screen');
  if (screen) screen.classList.add('hidden');
  const result = document.getElementById('result-screen');
  if (result) result.classList.add('hidden');
  const setupEl = document.getElementById('setup-screen');
  if (setupEl) setupEl.classList.remove('hidden');
  if (typeof setTitleView === 'function') setTitleView('mode');
  if (typeof bgmSetScene === 'function') bgmSetScene('title');
  collectionRefreshAll();
}
function collectionCountryBadges(id, slot) {
  let html = '';
  if (slot && slot.owned.includes(id)) html += '<span class="collection-badge owned">保有済み</span>';
  if (isRimland(id)) html += '<span class="collection-badge">リムランド</span>';
  if (CHOKEPOINTS[id]) html += '<span class="collection-badge choke">チョークポイント</span>';
  return html;
}
function collectionRender() {
  const data = collectionLoad();
  const slot = collectionActiveSlot(data);
  const counts = collectionCounts(slot);
  const slotsEl = document.getElementById('collection-slots');
  if (slotsEl) {
    slotsEl.innerHTML = data.slots.map((s, i) => {
      const label = s
        ? `スロット${i + 1} ${collectionEsc(byId[s.homeland].name)} ${s.owned.length}/181`
        : `スロット${i + 1} 空き`;
      return `<button type="button" class="collection-slot${data.activeSlotId === i ? ' sel' : ''}" data-collection-slot="${i}">${label}</button>`;
    }).join('')
      + (slot ? '<button type="button" class="collection-slot danger" id="btn-collection-delete">削除</button>' : '');
    slotsEl.querySelectorAll('[data-collection-slot]').forEach(btn => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.collectionSlot);
        if (data.slots[i]) collectionSelectSlot(i);
        else { collectionUi.createSlotId = i; collectionRender(); }
      });
    });
    const del = document.getElementById('btn-collection-delete');
    if (del) del.addEventListener('click', () => collectionDeleteSlot(data.activeSlotId));
  }
  const stats = document.getElementById('collection-stats');
  if (stats) {
    stats.innerHTML = slot
      ? `<span>所持 <b>${collectionFmt(slot.gpWallet)} GP</b></span>`
        + `<span>保有 <b>${counts.owned}/181</b></span>`
        + `<span>リムランド <b>${counts.rimland}/59</b></span>`
        + `<span>チョークポイント <b>${counts.chokepoint}/10</b></span>`
      : '<span>スロットを作成すると、GPを貯めて国を集められます</span>';
  }
  const sortie = document.getElementById('btn-collection-sortie');
  if (sortie) sortie.disabled = !slot;
  document.querySelectorAll('[data-collection-strength]').forEach(btn => {
    btn.classList.toggle('sel', btn.dataset.collectionStrength === collectionUi.strength);
  });
  document.querySelectorAll('[data-collection-tab]').forEach(btn => {
    btn.classList.toggle('sel', btn.dataset.collectionTab === collectionUi.tab);
  });
  const mapPanel = document.getElementById('collection-map-panel');
  const listPanel = document.getElementById('collection-list-panel');
  if (mapPanel) mapPanel.classList.toggle('hidden', collectionUi.tab !== 'map');
  if (listPanel) listPanel.classList.toggle('hidden', collectionUi.tab !== 'list');
  collectionRenderCreate(data);
  collectionRenderSortie(slot);
  collectionRenderMap(slot);
  collectionRenderList(slot);
  collectionRefreshEntrance();
}
function collectionRenderSortie(slot) {
  const panel = document.getElementById('collection-sortie');
  if (!panel) return;
  panel.classList.toggle('hidden', !slot);
  if (!slot) { panel.innerHTML = ''; return; }
  const sel = collectionSortieSelection(slot);
  const startChoices = slot.owned.filter(id => collectionStartIds().includes(id));
  const baseChoices = slot.owned.filter(id => id !== sel.startId);
  panel.innerHTML =
    '<div class="collection-sortie-title">出撃編成（初期領土 最大3カ国）'
    + `<span>母国 ${collectionEsc(byId[sel.startId].name)}`
    + (sel.bases.length
      ? ` ＋ 参戦国 ${sel.bases.map(id => collectionEsc(byId[id].name)).join('・')}`
      : ' のみ')
    + '</span></div>'
    + '<div class="collection-sortie-row"><span class="collection-sortie-label">母国</span>'
    + startChoices.map(id =>
      `<button type="button" data-collection-sortie-start="${id}" class="${id === sel.startId ? 'sel' : ''}">${collectionEsc(byId[id].name)}</button>`).join('')
    + '</div>'
    + '<div class="collection-sortie-row"><span class="collection-sortie-label">参戦国（最大2）</span>'
    + (baseChoices.length ? baseChoices.map(id =>
      `<button type="button" data-collection-sortie-base="${id}" class="${sel.bases.includes(id) ? 'sel' : ''}">${collectionEsc(byId[id].name)}</button>`).join('')
      : '<span class="collection-sortie-none">保有国が増えると選べます</span>')
    + '</div>';
  panel.querySelectorAll('[data-collection-sortie-start]').forEach(btn => {
    btn.addEventListener('click', () =>
      collectionSetSortieStart(btn.dataset.collectionSortieStart));
  });
  panel.querySelectorAll('[data-collection-sortie-base]').forEach(btn => {
    btn.addEventListener('click', () =>
      collectionToggleSortieBase(btn.dataset.collectionSortieBase));
  });
}
function collectionRenderCreate(data) {
  const panel = document.getElementById('collection-create');
  if (!panel) return;
  const slotId = collectionUi.createSlotId;
  const show = slotId !== null && !data.slots[slotId];
  panel.classList.toggle('hidden', !show);
  if (!show) return;
  const grid = document.getElementById('collection-create-grid');
  if (!grid) return;
  grid.innerHTML = collectionStartIds().map(id =>
    `<button type="button" data-collection-homeland="${id}">${collectionEsc(byId[id].name)}`
    + `<span>${collectionFactionOf(id) === 'sea' ? 'シーパワー' : 'ランドパワー'}</span></button>`).join('');
  grid.querySelectorAll('[data-collection-homeland]').forEach(btn => {
    btn.addEventListener('click', () =>
      collectionCreateSlot(slotId, btn.dataset.collectionHomeland));
  });
}
function collectionRenderMap(slot) {
  const svg = document.getElementById('collection-map');
  if (!svg) return;
  const buyable = slot ? new Set(collectionBuyableIds(slot)) : new Set();
  const owned = slot ? new Set(slot.owned) : new Set();
  const NS = 'http://www.w3.org/2000/svg';
  svg.setAttribute('viewBox', '45.5 -2 1000 437');
  svg.innerHTML = '';
  const draw = (c, wrap) => {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', c.path);
    path.setAttribute('class', 'collection-country');
    path.dataset.countryId = c.id;
    if (wrap) path.setAttribute('transform', 'translate(1000 0)');
    if (owned.has(c.id)) {
      path.setAttribute('fill', COLLECTION_GOLD);
      path.style.stroke = '#ffffff'; path.style.strokeWidth = '1.1';
    } else if (buyable.has(c.id)) {
      path.setAttribute('fill', COLLECTION_BUYABLE_FILL);
      path.style.stroke = '#ecf0f1'; path.style.strokeWidth = '1.1';
      path.style.strokeDasharray = '4 3';
    } else {
      path.setAttribute('fill', slot ? COLLECTION_UNOWNED_FILL
        : (ALL_RIMLAND.includes(c.id) ? NEUTRAL_KEY_FILL : '#5d6d7e'));
    }
    const title = document.createElementNS(NS, 'title');
    title.textContent = c.name;
    path.appendChild(title);
    path.addEventListener('click', () => collectionShowCountry(c.id));
    svg.appendChild(path);
  };
  COUNTRY_DATA.forEach(c => draw(c, false));
  ['Cuba', 'Panama'].forEach(id => { if (byId[id]) draw(byId[id], true); });
}
function collectionRenderList(slot) {
  const filtersEl = document.getElementById('collection-filters');
  const listEl = document.getElementById('collection-list');
  if (!listEl) return;
  const filters = [
    ['all', 'すべて'], ['buyable', '購入可能（隣接・遠征）'],
    ['owned', '保有済み'], ['unowned', '未保有'],
    ['rimland', 'リムランド'], ['chokepoint', 'チョークポイント'],
  ];
  if (filtersEl) {
    filtersEl.innerHTML = filters.map(([key, label]) =>
      `<button type="button" data-collection-filter="${key}" class="${collectionUi.filter === key ? 'sel' : ''}">${label}</button>`).join('');
    filtersEl.querySelectorAll('[data-collection-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        collectionUi.filter = btn.dataset.collectionFilter;
        collectionRender();
      });
    });
  }
  const buyable = slot ? new Set(collectionBuyableIds(slot)) : new Set();
  let rows = [...COUNTRY_DATA];
  if (collectionUi.filter === 'buyable') rows = rows.filter(c => buyable.has(c.id));
  else if (collectionUi.filter === 'owned') rows = rows.filter(c => slot && slot.owned.includes(c.id));
  else if (collectionUi.filter === 'unowned') rows = rows.filter(c => !slot || !slot.owned.includes(c.id));
  else if (collectionUi.filter === 'rimland') rows = rows.filter(c => isRimland(c.id));
  else if (collectionUi.filter === 'chokepoint') rows = rows.filter(c => CHOKEPOINTS[c.id]);
  rows.sort((a, b) => {
    const rank = c => slot && slot.owned.includes(c.id) ? 2 : buyable.has(c.id) ? 0 : 1;
    return rank(a) - rank(b) || countryValue(b.id) - countryValue(a.id);
  });
  listEl.innerHTML = rows.length ? rows.map(c => {
    const owned = slot && slot.owned.includes(c.id);
    const canBuy = buyable.has(c.id);
    const right = owned ? '<span class="collection-owned-label">保有済み</span>'
      : canBuy ? `<span class="collection-price">${collectionFmt(collectionPrice(c.id))} GPで購入</span>`
      : `<span class="collection-price dim">${collectionFmt(collectionPrice(c.id))} GP</span>`;
    return `<button type="button" class="collection-row" data-collection-country="${c.id}">`
      + `<span class="collection-row-name">${collectionEsc(c.name)}</span>`
      + `<span class="collection-row-gp">GP ${countryValue(c.id)}</span>`
      + `<span class="collection-row-badges">${collectionCountryBadges(c.id, slot)}</span>`
      + right + '</button>';
  }).join('') : '<div class="collection-empty">該当する国・地域がありません</div>';
  listEl.querySelectorAll('[data-collection-country]').forEach(btn => {
    btn.addEventListener('click', () => collectionShowCountry(btn.dataset.collectionCountry));
  });
}
const COLLECTION_SPLIT_IDS = ['China', 'ChinaNortheast', 'Tibet', 'Xinjiang',
  'Primorsky', 'Siberia', 'Karafuto', 'Kamchatka'];
function collectionShowCountry(countryId) {
  collectionUi.selectedCountryId = countryId;
  const data = collectionLoad();
  const slot = collectionActiveSlot(data);
  const c = byId[countryId];
  const dialog = document.getElementById('collection-dialog');
  const body = document.getElementById('collection-dialog-body');
  if (!c || !dialog || !body) return;
  const info = slot ? collectionPurchaseInfo(slot, countryId)
    : { buyable: false, reason: 'no_slot', price: collectionPrice(countryId) };
  const staple = STAPLES[STAPLE_OF[countryId]];
  const industry = INDUSTRIES[INDUSTRY_OF[countryId]];
  const kinds = [];
  if (isRimland(countryId)) kinds.push('リムランド ★');
  if (CHOKEPOINTS[countryId]) kinds.push(`チョークポイント（${CHOKEPOINTS[countryId]}）`);
  if (slot && slot.owned.includes(countryId)) kinds.push('保有済み');
  const route = info.adjacent ? '隣接国'
    : info.expedition ? `遠征先（海路約${collectionFmt(info.seaKm)}km）` : '';
  let action = '';
  if (!slot) action = '<p class="collection-dialog-note">スロットを作成すると購入できます</p>';
  else if (info.reason === 'owned') action = '<p class="collection-dialog-note">保有済みです</p>';
  else if (!info.buyable) action = '<p class="collection-dialog-note">保有国に隣接していないため、まだ購入できません</p>';
  else if (slot.gpWallet < info.price) {
    action = `<p class="collection-dialog-note">GPが足りません（あと ${collectionFmt(info.price - slot.gpWallet)} GP）</p>`;
  }
  const canBuy = slot && info.buyable && slot.gpWallet >= info.price;
  body.innerHTML =
    `<h2>${collectionEsc(c.name)}</h2>`
    + (kinds.length || route
      ? `<p class="collection-dialog-kinds">${collectionEsc([...kinds, route].filter(Boolean).join('／'))}</p>` : '')
    + '<table class="collection-dialog-table">'
    + `<tr><th>GP</th><td>${countryValue(countryId)}（${countryValueRank(countryId)}位）</td></tr>`
    + `<tr><th>首都</th><td>${c.noCapital ? 'なし' : collectionEsc(c.capitalName || 'なし')}</td></tr>`
    + `<tr><th>主食</th><td>${collectionEsc(staple ? staple.name : '')}</td></tr>`
    + `<tr><th>主要産業</th><td>${collectionEsc(industry ? industry.name : '')}</td></tr>`
    + '</table>'
    + (COLLECTION_SPLIT_IDS.includes(countryId)
      ? '<p class="collection-dialog-note">公式の行政区分・自然地理に基づくゲーム上の分割であり、政治的主張ではありません</p>' : '')
    + (info.reason === 'owned' ? '' :
      `<div class="collection-dialog-price"><span>購入価格（GP×10）</span><b>${collectionFmt(info.price)} GP</b></div>`
      + (slot ? `<div class="collection-dialog-wallet"><span>所持GP → 購入後</span><span>${collectionFmt(slot.gpWallet)} → <b>${collectionFmt(slot.gpWallet - info.price)} GP</b></span></div>` : ''))
    + action
    + '<div class="collection-dialog-btns">'
    + `<button type="button" id="btn-collection-dialog-close" class="big-btn sub">${info.reason === 'owned' ? '閉じる' : 'やめる'}</button>`
    + (info.reason === 'owned' ? '' :
      `<button type="button" id="btn-collection-buy" class="big-btn" ${canBuy ? '' : 'disabled'}>${collectionFmt(info.price)} GPで購入</button>`)
    + '</div>';
  dialog.classList.remove('hidden');
  document.getElementById('btn-collection-dialog-close')
    .addEventListener('click', () => dialog.classList.add('hidden'));
  const buyBtn = document.getElementById('btn-collection-buy');
  if (buyBtn) buyBtn.addEventListener('click', () => {
    const result = collectionBuyCountry(countryId);
    if (result.ok) {
      dialog.classList.add('hidden');
      collectionToast(`${c.name}を購入しました（保有 ${result.slot.owned.length}/181）`);
      collectionRender();
    } else {
      collectionShowCountry(countryId);
    }
  });
}

// ===== コレクション戦 =====
function startCollectionMatch() {
  const data = collectionLoad();
  const slot = collectionActiveSlot(data);
  if (!slot || typeof startGame !== 'function') return false;
  const screen = document.getElementById('collection-screen');
  if (screen) screen.classList.add('hidden');
  if (typeof trackEvent === 'function') {
    trackEvent('collection_match_start', {
      owned_count: slot.owned.length, gp_wallet: slot.gpWallet,
    });
  }
  const sel = collectionSortieSelection(slot);
  startGame({
    collection: true,
    slotId: slot.id,
    homeland: sel.startId,
    initialTerritory: sel.territory,
    owned: [...slot.owned],
    strength: collectionUi.strength,
  });
  return true;
}

function collectionInjectStyles() {
  if (document.getElementById('collection-styles')) return;
  const style = document.createElement('style');
  style.id = 'collection-styles';
  const sp = window.WTW_PLATFORM === 'smartphone';
  style.textContent = `
/* コレクション画面は既存画面の見た目をベースにする:
   背景・オーバーレイ・入口ボタン・big-btn・seg・small-btn は
   既存クラスをそのまま使い、ここでは配置と不足分だけを足す。 */
#entrance-beginner .entrance-btns{grid-template-columns:repeat(4,1fr)}
#entrance-beginner .entrance-btns .btn-main{font-size:clamp(.78rem,1.35vw,.98rem)}
#entrance-beginner .entrance-btns button{padding:6px 2px}
/* タイトル・通常入口では自国以外の国名と陣営説明を出さない
   （地政学入口・開始国選択では従来どおり） */
#setup-screen[data-view="mode"] .faction-sign,
#setup-screen[data-view="entrance"][data-mode="beginner"] .faction-sign{display:none}
#setup-screen[data-view="mode"] .title-start-label:not(.sel),
#setup-screen[data-view="entrance"][data-mode="beginner"] .title-start-label:not(.sel){display:none}
#setup-screen[data-view="mode"] .title-start-label rect{stroke:#ecf0f1}
#setup-screen[data-view="mode"] .title-label-name{fill:#ffffff}
#collection-title-legend{position:absolute;left:10px;top:10px;z-index:5;background:rgba(0,0,0,.55);border-radius:9px;padding:5px 10px;color:#ecf0f1;font-size:.78rem;font-weight:bold;pointer-events:none}
#collection-title-legend .sw{display:inline-block;width:14px;height:10px;border-radius:2px;margin:0 4px 0 8px;vertical-align:-1px}
#collection-title-legend .sw:first-child{margin-left:0}
#collection-screen{z-index:120;justify-content:flex-start;align-items:stretch;padding:58px 16px 20px;overflow-y:auto;background:var(--bg)}
.collection-inner{width:min(980px,100%);margin:0 auto;display:flex;flex-direction:column;gap:8px;min-height:0}
.collection-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.collection-head h1{margin:0;font-size:clamp(1.05rem,2.6vw,1.5rem);white-space:nowrap}
#btn-collection-title{padding:7px 16px;font-weight:bold}
#collection-slots{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap}
.collection-slot{padding:8px 14px;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.25);color:#fff;border-radius:8px;cursor:pointer;font-size:.95rem;font-family:inherit}
.collection-slot.sel{background:var(--hl);color:#2c3e50;font-weight:bold;border-color:var(--hl)}
.collection-slot.danger{color:#f5b7b1}
.collection-main-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
#collection-stats{display:flex;gap:6px;flex-wrap:wrap;align-items:stretch}
#collection-stats span{background:rgba(0,0,0,.22);border:1px solid #34495e;border-radius:10px;padding:8px 12px;color:#d5dbdb}
#collection-stats b{color:var(--hl)}
.collection-actions{margin-left:auto;display:flex;gap:10px;flex-wrap:wrap}
.collection-actions .big-btn{margin:0;padding:10px 24px;line-height:1.35}
.collection-actions .big-btn small{display:block;font-size:.72rem;font-weight:normal}
.collection-strength{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.collection-strength .label{color:#bdc3c7;font-weight:bold}
.collection-tabs{margin-left:auto}
#collection-sortie{background:rgba(0,0,0,.22);border:1px solid #34495e;border-radius:10px;padding:8px 12px;display:flex;flex-direction:column;gap:6px}
.collection-sortie-title{font-weight:bold}
.collection-sortie-title span{color:#bdc3c7;margin-left:10px;font-weight:normal}
.collection-sortie-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;max-height:92px;overflow-y:auto}
.collection-sortie-label{color:#bdc3c7;font-weight:bold;min-width:8.5em}
.collection-sortie-row button{padding:5px 12px;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.25);color:#fff;border-radius:8px;cursor:pointer;font-size:.9rem;font-family:inherit}
.collection-sortie-row button.sel{background:var(--hl);color:#2c3e50;font-weight:bold;border-color:var(--hl)}
.collection-sortie-none{color:#95a5a6}
#collection-map-panel{position:relative;background:var(--mapbg);border:1px solid #34495e;border-radius:12px;overflow:hidden}
#collection-map{display:block;width:100%;height:auto;max-height:58dvh}
.collection-country{stroke:#2c3e50;stroke-width:.5;cursor:pointer}
.collection-map-legend{position:absolute;left:10px;bottom:10px;background:rgba(0,0,0,.55);border-radius:9px;padding:5px 10px;color:#ecf0f1;font-size:.78rem;font-weight:bold;pointer-events:none}
.collection-map-legend .sw{display:inline-block;width:14px;height:10px;border-radius:2px;margin:0 4px 0 8px;vertical-align:-1px}
.collection-map-legend .sw:first-child{margin-left:0}
.collection-map-hint{position:absolute;right:10px;bottom:10px;background:rgba(0,0,0,.55);border-radius:9px;padding:5px 10px;color:#ecf0f1;font-size:.78rem;font-weight:bold;pointer-events:none}
#collection-filters{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}
#collection-filters button{padding:5px 12px;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.25);color:#fff;border-radius:8px;cursor:pointer;font-size:.9rem;font-family:inherit}
#collection-filters button.sel{background:var(--hl);color:#2c3e50;font-weight:bold;border-color:var(--hl)}
#collection-list{background:rgba(0,0,0,.22);border:1px solid #34495e;border-radius:10px;overflow-y:auto;max-height:52dvh}
.collection-row{display:flex;align-items:center;gap:14px;width:100%;background:none;border:none;border-bottom:1px solid rgba(255,255,255,.09);color:#ecf0f1;padding:11px 16px;cursor:pointer;font-family:inherit;text-align:left;font-size:1rem}
.collection-row:hover{background:rgba(255,255,255,.07)}
.collection-row-name{font-weight:bold;min-width:9em}
.collection-row-gp{color:#bdc3c7;min-width:4.5em}
.collection-row-badges{flex:1;display:flex;gap:6px;flex-wrap:wrap}
.collection-badge{border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.25);color:#d5dbdb;border-radius:8px;padding:1px 10px;font-size:.75rem;font-weight:bold}
.collection-badge.owned{background:var(--hl);border-color:var(--hl);color:#2c3e50}
.collection-badge.choke{color:#f9e79f}
.collection-price{border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.25);color:var(--hl);border-radius:8px;padding:4px 14px;font-weight:bold;white-space:nowrap}
.collection-price.dim{color:#95a5a6}
.collection-owned-label{background:var(--hl);color:#2c3e50;border-radius:8px;padding:3px 14px;font-weight:bold;white-space:nowrap}
.collection-empty{padding:22px;text-align:center;color:#bdc3c7}
#collection-create{background:rgba(0,0,0,.22);border:1px solid #34495e;border-radius:10px;padding:12px}
#collection-create h2{margin:0 0 6px;font-size:1.15rem}
#collection-create p{margin:0 0 10px;color:#d5dbdb}
#collection-create-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
#collection-create-grid button{border:2px solid rgba(255,255,255,.45);background:rgba(0,0,0,.28);color:#fff;border-radius:14px;padding:10px 6px;font-weight:bold;cursor:pointer;font-family:inherit}
#collection-create-grid button:hover{background:rgba(255,255,255,.14)}
#collection-create-grid button span{display:block;color:#bdc3c7;font-size:.72rem;font-weight:normal;margin-top:2px}
#collection-dialog{position:fixed;inset:0;z-index:140;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px}
#collection-dialog.hidden{display:none}
#collection-dialog-body{background:var(--bg);border:1px solid #34495e;border-radius:12px;padding:20px;width:min(440px,100%);color:#ecf0f1;max-height:92dvh;overflow-y:auto}
#collection-dialog-body h2{margin:0 0 4px;font-size:1.6rem}
.collection-dialog-kinds{margin:0 0 12px;color:#d5dbdb}
.collection-dialog-table{width:100%;border-collapse:collapse;margin-bottom:12px}
.collection-dialog-table th,.collection-dialog-table td{border-bottom:1px solid rgba(255,255,255,.14);padding:8px 4px;text-align:left}
.collection-dialog-table th{color:#95a5a6;width:7em}
.collection-dialog-price,.collection-dialog-wallet{display:flex;justify-content:space-between;gap:12px;background:rgba(0,0,0,.22);border:1px solid #34495e;border-radius:10px;padding:12px 14px;margin-bottom:8px}
.collection-dialog-price b,.collection-dialog-wallet b{color:var(--hl);font-size:1.15rem}
.collection-dialog-note{color:#f9e79f;font-weight:bold}
.collection-dialog-btns{display:flex;gap:10px;margin-top:14px}
.collection-dialog-btns .big-btn{flex:1;margin:0;padding:13px 8px;font-size:1rem}
#collection-toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:160;background:rgba(0,0,0,.55);border:1.5px solid var(--hl);color:var(--hl);border-radius:9px;padding:8px 18px;font-weight:bold;max-width:92vw;text-align:center}
#result-collection-note{flex:none;margin:0;padding:8px 12px;background:rgba(0,0,0,.22);color:#f9e79f;font-weight:bold;text-align:center}
.result-collection-line{color:#f9e79f;font-weight:bold;margin-top:4px}
${sp ? `
#entrance-beginner .entrance-btns{grid-template-columns:1fr 1fr;height:auto}
#setup-screen[data-view="entrance"] #entrance-beginner .entrance-btns{height:118px}
#collection-screen{padding:52px 10px 16px}
#collection-slots{margin-left:0}
.collection-actions{margin-left:0;width:100%}
.collection-actions button{flex:1}
#collection-create-grid{grid-template-columns:repeat(2,1fr)}
.collection-row{gap:8px;padding:10px}
.collection-row-name{min-width:6.5em}
.collection-map-hint{display:none}
` : ''}`;
  document.head.appendChild(style);
}
function collectionInit() {
  collectionInjectStyles();
  const entranceBtn = document.getElementById('btn-collection-entrance');
  if (entranceBtn && !entranceBtn.dataset.collectionWired) {
    entranceBtn.dataset.collectionWired = '1';
    entranceBtn.addEventListener('click', () => collectionOpen('entrance'));
  }
  const titleBtn = document.getElementById('btn-collection-title');
  if (titleBtn && !titleBtn.dataset.collectionWired) {
    titleBtn.dataset.collectionWired = '1';
    titleBtn.addEventListener('click', collectionCloseToTitle);
  }
  const sortie = document.getElementById('btn-collection-sortie');
  if (sortie && !sortie.dataset.collectionWired) {
    sortie.dataset.collectionWired = '1';
    sortie.addEventListener('click', startCollectionMatch);
  }
  document.querySelectorAll('[data-collection-tab]').forEach(btn => {
    if (btn.dataset.collectionWired) return;
    btn.dataset.collectionWired = '1';
    btn.addEventListener('click', () => {
      collectionUi.tab = btn.dataset.collectionTab;
      collectionRender();
    });
  });
  document.querySelectorAll('[data-collection-strength]').forEach(btn => {
    if (btn.dataset.collectionWired) return;
    btn.dataset.collectionWired = '1';
    btn.addEventListener('click', () => {
      collectionUi.strength = btn.dataset.collectionStrength;
      collectionRender();
    });
  });
  const resultBtn = document.getElementById('btn-result-collection');
  if (resultBtn && !resultBtn.dataset.collectionWired) {
    resultBtn.dataset.collectionWired = '1';
    resultBtn.addEventListener('click', () => collectionOpen('result'));
  }
  const titleMap = document.getElementById('title-map');
  if (titleMap && !titleMap.dataset.collectionWired) {
    titleMap.dataset.collectionWired = '1';
    titleMap.addEventListener('click', event => {
      const view = collectionTitleView();
      const setupEl = document.getElementById('setup-screen');
      const beginnerEntrance = view === 'entrance'
        && setupEl && setupEl.dataset.mode === 'beginner';
      if (view !== 'mode' && !beginnerEntrance) return;
      const slot = collectionActiveSlot();
      if (!slot) return;
      let el = event.target;
      while (el && el !== titleMap && !(el.id || '').startsWith('title-')) {
        el = el.parentNode;
      }
      if (!el || el === titleMap) return;
      const id = el.id.replace(/^title-(map|label|hit)-/, '').replace(/-wrap$/, '');
      if (!slot.owned.includes(id)) return;
      event.stopPropagation();
      event.preventDefault();
      collectionShowCountry(id);
    }, true);
  }
  collectionRefreshEntrance();
  collectionRefreshTitleMap();
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', collectionInit);
} else {
  setTimeout(collectionInit, 0);
}
