// タイピング地政学 共通JS（PC版・スマホ版共通）。
// PC版/スマホ版HTMLにコピーされていた完全一致の処理を移したもの
// （2027-01-02 共通化第一弾。台本・QR生成・結果画面HTML・対戦進行等）。
// 読み込み順: analytics.js → data.js → core.js → common.js →（各版HTMLの
// メインスクリプト）。関数内の $ / G / setup / APP_VERSION 等は各版HTML側の
// グローバルを呼び出し時点で参照する。版で異なる処理（入力判定・
// renderResultCanvas・tutRender 等）は各版HTMLに残す。

// ===== チュートリアル台本・状態 =====
// ===== チュートリアル（台本固定・約2分） =====
// マップ上の大きな指示文で「次にやること」を1つだけ示し、実際に操作してもらう。
// 制限時間なし・失敗なし。候補と敵イベントは台本どおりに進む。
const TUT = { active: false, stepIndex: 0, step: null, variant: 'beginner', steps: [], snapshots: [],
  effectTimers: [], effectStage: 0, stepSucceeded: false };
// 通常モード（個人戦）（9コマ）: ユーザー提示台本どおり（2026-12-29差し替え）。
// 指示文・参謀セリフ・読み上げは台本の文言そのまま。GP定義カードは出さない。
const TUT_STEPS_BEGINNER = [
  { kind: 'message', instruction: 'すべてがタイピングで決まる世界へようこそ',
    advisor: '参謀「ここは文字の速さで領地が決まる架空の世界。国を集めて、国力1位を目指しましょう」' },
  { kind: 'message', instruction: '今回、あなたの国は日本です', highlight: 'Japan' },
  { kind: 'select', instruction: '3つの候補から、フィリピンを選んでください',
    advisor: '参謀「近い国2つと、ランダム1つです」',
    highlight: 'Philippines', targetId: 'Philippines',
    candidates: [{ countryId: 'Philippines', digit: 3 }, { countryId: 'Mongolia', digit: 5 }, { countryId: 'Indonesia', digit: 8, expedition: true, seaKm: 4600 }] },
  { kind: 'type', instruction: 'フィリピンを打ってください',
    advisor: '参謀「表示どおりに打てば獲得できます。明るい色の重要地域は、首都も必要です」',
    highlight: 'Philippines', targetId: 'Philippines',
    phaseInstructions: ['フィリピンを打ってください', '首都も打ってください'] },
  { kind: 'message', instruction: '獲得しました！ 国力が増えました', highlight: 'Philippines', gauge: true,
    advisor: '参謀「棒グラフの青い区間があなたです。国力が増えるほど伸びます」' },
  { kind: 'type', instruction: '次は内陸国モンゴルを打ってください',
    advisor: '参謀「島国は内陸が苦手なので、首都も必要です」',
    highlight: 'Mongolia', targetId: 'Mongolia',
    phaseInstructions: ['次は内陸国モンゴルを打ってください', '首都も打ってください'],
    successInstruction: 'モンゴルを獲得しました' },
  { kind: 'type', instruction: 'フィリピンが取られました。取り戻しましょう',
    advisor: '参謀「取られた国を取り戻すときは、主食も打ちます」',
    highlight: 'Philippines', targetId: 'Philippines',
    phaseInstructions: ['フィリピンが取られました。取り戻しましょう', '首都も打ってください', '主食も打ってください'],
    successInstruction: 'フィリピンを取り戻しました',
    onEnter: () => { G.owner.Philippines = -1; sfx.warn(); setTimeout(() => sfx.lose(), 250); logMsg('フィリピンが取られました'); } },
  { kind: 'defense', instruction: '母国日本がねらわれています！ 守ってください',
    advisor: '参謀「守れるのは自分の母国だけです。先に打ち終えれば防げます」',
    highlight: 'Japan',
    phaseInstructions: ['母国日本がねらわれています！ 守ってください', '日本と打ってください'],
    successInstruction: '日本を守りました',
    onEnter: () => { sfx.homelandAlert(); logMsg('母国日本がねらわれています！'); } },
  { kind: 'finish', instruction: '1試合は3分です。まずはCPU対戦へ',
    advisor: '参謀「定期試合は15分ごとに始まります」' },
];
// 地政学モード（チーム戦）（10コマ）: ユーザー提示台本どおり（2026-12-29差し替え）。
// 指示文・参謀セリフ・読み上げは台本の文言そのまま。
// 母国防衛・3択操作・主食は通常モードで覚えている前提で繰り返さない。
const TUT_STEPS_INTERMEDIATE = [
  { kind: 'message', instruction: '2陣営でリムランドを争奪！',
    advisor: '参謀「ここはチーム戦です。地政学を学びながらルールを覚えましょう」' },
  { kind: 'message', instruction: '人口と資源が集中するユーラシア大陸を世界島と呼びます',
    effectStages: [
      { at: 0, regionGlow: ['worldisland'] },
      { at: 2800, regionGlow: ['worldisland', 'heartland'] },
    ],
    advisor: '参謀「その世界島の心臓部がハートランドです」' },
  { kind: 'message', instruction: '陸の国がランドパワー、海から囲む島国がシーパワーです',
    effectStages: [
      { at: 0, regionGlow: ['landpower'] },
      { at: 2600, regionGlow: ['landpower', 'seapower'] },
      { at: 5400, regionGlow: ['landpower'] },
      { at: 8000, regionGlow: ['landpower', 'seapower'] },
    ],
    advisor: '参謀「ランドパワーは大陸、シーパワーは海を進むのが得意です」' },
  { kind: 'message', instruction: '世界島を囲む重要地域がリムランドです',
    effectStages: [
      { at: 0, regionGlow: 'rimland' },
      { at: 2600, regionGlow: 'rimland', rimlandArrows: true },
    ],
    advisor: '参謀「両陣営ともここをねらいます。59カ国・地域あり、明るい色と★が目印です」' },
  { kind: 'message', instruction: '勝敗はリムランドのGPシェアで決まります', gpCard: true,
    effectStages: [
      { at: 0, gauge: 'faction' },
      { at: 3200, gauge: 'players' },
    ],
    advisor: '参謀「下のバーで情勢が分かります。個人成績もリムランド獲得GP順です」' },
  { kind: 'select', instruction: '候補3択から、中国を選んでください', gpCard: true,
    advisor: '参謀「カードの金枠と★がリムランドの目印です。中国はすぐ内側、ランドパワーの要です」',
    highlight: 'China', targetId: 'China',
    candidates: [{ countryId: 'China', digit: 3 }, { countryId: 'Taiwan', digit: 5 }, { countryId: 'Siberia', digit: 8 }] },
  { kind: 'type', instruction: '中国と打ってください',
    advisor: '参謀「沿岸の中国はシーパワーなら国名だけ。ランドパワーは沿岸が苦手で首都も必要です。リムランドは両陣営とも首都が要ります」',
    highlight: 'China', targetId: 'China',
    phaseInstructions: ['中国と打ってください'] },
  { kind: 'selectType', instruction: '遠いインドネシアへ遠征しましょう → 国名 → 首都 → 主要産業', expedition: true,
    advisor: '参謀「シーパワーは海路800km超へ遠征できます。⚓遠征に距離が出て、中継国を取ると近くなります」',
    highlight: 'Indonesia', targetId: 'Indonesia',
    candidates: [{ countryId: 'Indonesia', digit: 7, expedition: true, seaKm: 4600 }, { countryId: 'NorthKorea', digit: 2 }, { countryId: 'Siberia', digit: 8 }],
    phaseInstructions: ['遠いインドネシアへ遠征しましょう', '国名を打ってください', '首都も打ってください', '主要産業も打ってください'] },
  { kind: 'message', instruction: 'オンライン対人対戦がアツい！', gauge: true,
    advisor: '参謀「部屋を作るか、部屋一覧から参加できます。定期試合は両モードとも15分ごとに開始、上位3人はランキングに載ります」' },
  { kind: 'finish', instruction: '準備は整いました。むき出しの地政学を体感せよ',
    advisor: '参謀「地政学モード（マニアック）の対戦・オンライン・定期試合へどうぞ」' },
];
const TUT_VARIANTS = {
  beginner: { label: '通常モード（個人戦）', mode: 'beginner', steps: TUT_STEPS_BEGINNER },
  intermediate: { label: '地政学モード（チーム戦）', mode: 'geopolitics', steps: TUT_STEPS_INTERMEDIATE },
};

// ===== 結果画面・結果保存画像の共通部（QR生成含む） =====
function playerInputType(p) {
  if (!p) return null;
  if (p.isCpu) return 'cpu';
  if (p.id === G.myId) return myInputType();
  return ['pc', 'smartphone', 'voice'].includes(p.inputType) ? p.inputType : null;
}

function inputTypeLabel(p) {
  return { pc: 'PC', smartphone: 'スマホ', voice: '音声', cpu: 'CPU' }[playerInputType(p)] || '―';
}

function speedUnitText(p) {
  return playerInputType(p) === 'voice' ? '字/分' : '打/分';
}

// 結果保存画像のプレイヤー行の既存の速度欄に、正確性＋速度を出す
function typingSpeedText(p) {
  const acc = playerAccuracy(p);
  const v = playerTypingSpeed(p);
  return `${acc === null ? '―' : acc}%・${v === null ? '―' : v}${speedUnitText(p)}`;
}

// 結果画面タイルの既存表示「（98%,178打/分）」の末尾に入力別を足す。
// CPUは名前側に「CPU」と出るため重ねて出さない。不明な人間は「・―」。
function accuracySpeedText(p) {
  const acc = playerAccuracy(p);
  const spd = playerTypingSpeed(p);
  const input = p.isCpu ? '' : `・${inputTypeLabel(p)}`;
  return `（${acc === null ? '―' : acc}%,${spd === null ? '―' : spd}${speedUnitText(p)}${input}）`;
}

function resultRowsHtml(title) {
  return resultScreenHtml(title || G.resultTitle || '結果');
}

// 結果画面（画面いっぱい表示）:
// 上段は横幅いっぱいの最終地図＋中央の半透明横帯（勝敗・リムランドGP
// シェア・陣営バー・モード・時間・試合日時・バージョン。精度・速度は
// 帯には出さない）。下段は株価ヒートマップ風ツリーマップで、陣営で
// 大きく区切り、プレイヤータイルの面積はΔGPに厳密に比例させる
// （母国はタイルに入れない）。タイル内は制圧した国ごとの小タイル
// （面積はその国のGP比例、大きい国は国名、小さい国は色だけ）。
// 黒背景（プレイヤー情報・国名・陣営名）は透明度50%。
// 正確性・速度・入力別は各プレイヤーのΔGPのとなりに
// 「（98%,178打/分・PC）」形式（音声は字/分・音声、不明は・―、CPUは入力別なし）。
// タイルが小さくて見えないプレイヤーと、ΔGPが0以下で面積比例の
// タイルを持てないプレイヤーの情報は、マップ右下に表示する。
// 通常モードは陣営バー・陣営区切りなしで、帯は個人1位表示にする。
// 結果保存画像（renderResultCanvas）も既存レイアウトのまま文字だけ追加する。
function resultScreenHtml(title) {
  const sorted = sortedResultPlayers(G);
  const metric = pl => G.mode === 'beginner' ? playerGp(G, pl) : playerRimlandGp(G, pl);
  const rankOf = pl => 1 + sorted.filter(q => metric(q) > metric(pl)).length;
  const infos = sorted.map(pl => ({
    player: pl, rank: rankOf(pl), delta: playerDeltaGp(G, pl),
    gp: playerGp(G, pl), rimlandGp: playerRimlandGp(G, pl),
  }));
  const hiddenInfos = [];
  const tileHtml = info => {
    const pl = info.player;
    const countries = territoryOf(G, pl.id)
      .filter(id => id !== pl.startCountry)
      .map(id => ({ id, name: byId[id].name, value: countryValue(id) }))
      .filter(c => c.value > 0)
      .sort((a, b) => b.value - a.value);
    const factors = [1, .78, 1.22, .62, 1.42, .88, 1.1];
    const countryTiles = treemapLayout(countries, 1.6).map((c, i) => {
      const showName = c.w >= 16 && c.h >= 20;
      return `<div class="result-country-tile${patternClassFor(pl)}" title="${escHtml(c.name)} ${valueLabel(G.mode)}${c.value}" ` +
        `style="left:${c.x}%;top:${c.y}%;width:${c.w}%;height:${c.h}%;background-color:${shadeHex(pl.color, factors[i % factors.length])}">` +
        (showName ? `<span class="result-country-name">${escHtml(c.name)}</span>` : '') + `</div>`;
    }).join('');
    const label = `<div class="result-player-label"><div class="rpl-name">${info.rank} ${escHtml(displayName(pl))}${pl.isCpu ? ' CPU' : ''}</div>` +
      `<div class="rpl-delta">${deltaValueText(G.mode, info.delta)} ${accuracySpeedText(pl)}</div></div>`;
    return { countryTiles, label };
  };
  const playerTile = (info, rect) => {
    const pl = info.player;
    const { countryTiles, label } = tileHtml(info);
    // ラベルが読める大きさでなければ、情報はマップ右下へ回す
    const labeled = rect.w >= 8.5 && rect.h >= 26;
    if (!labeled) hiddenInfos.push(info);
    return `<div class="result-player-tile${pl.id === G.myId ? ' mine' : ''}" ` +
      `title="${escHtml(displayName(pl))} ${deltaValueText(G.mode, info.delta)} ${accuracySpeedText(pl)}" ` +
      `style="left:${rect.x}%;top:${rect.y}%;width:${rect.w}%;height:${rect.h}%;background-color:${pl.color}">` +
      countryTiles + (labeled ? label : '') + `</div>`;
  };
  let treemapInner = '';
  const positive = infos.filter(i => i.delta > 0);
  infos.filter(i => i.delta <= 0).forEach(i => hiddenInfos.push(i));
  if (G.mode === 'beginner') {
    // 通常モード: 陣営区切りなし。全員を1つのツリーマップに並べる
    treemapInner = treemapLayout(
      positive.map(i => ({ value: i.delta, info: i })), 4.2)
      .map(r => playerTile(r.info, r)).join('');
  } else {
    // 地政学: 陣営で大きく区切り（面積は陣営のΔGP合計比例）、
    // その中をプレイヤーごとに分ける
    const groups = ['sea', 'land'].map(faction => ({
      faction,
      members: positive.filter(i => i.player.faction === faction),
    })).map(g => ({ ...g, value: g.members.reduce((a, i) => a + i.delta, 0) }))
      .filter(g => g.value > 0);
    treemapInner = treemapLayout(groups, 4.2).map(gr => {
      const inner = treemapLayout(
        gr.members.map(i => ({ value: i.delta, info: i })), 2.2)
        .map(r => playerTile(r.info, r)).join('');
      return `<div class="result-faction-group ${gr.faction}" ` +
        `style="left:${gr.x}%;top:${gr.y}%;width:${gr.w}%;height:${gr.h}%">` +
        inner +
        `<div class="result-faction-name">${factionLabel(gr.faction)}</div></div>`;
    }).join('');
  }
  if (!positive.length) {
    treemapInner = `<div class="result-faction-name" style="position:static;background:none">${G.mode === 'beginner' ? '差分プラスのプレイヤーがいません' : 'ΔGPプラスのプレイヤーがいません'}</div>`;
  }
  // 帯（マップ中央の半透明横帯）
  const d = new Date(G.resultFinishedAt || Date.now());
  const pad = n => String(n).padStart(2, '0');
  const dateText = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const modeLabelText = modeLabel(G.mode, G.collectionMatch);
  let bandRight, bandSub;
  if (G.mode === 'beginner') {
    const top = beginnerTopPlayers(G);
    bandSub = top.length === 1
      ? `国力最大が1位（${escHtml(displayName(top[0]))} 国力${playerGp(G, top[0])}）`
      : '国力最大が1位（同点は同順位）';
    bandRight = beginnerBarHtml(G, '');
  } else {
    const bar = factionBarValues(G);
    bandSub = `リムランドGPシェア ${keySharePctText(G, 'sea')} 対 ${keySharePctText(G, 'land')}`;
    const starClass = n => 'faction-stars' + (n > 8 ? ' many' : '');
    bandRight = `<div class="result-band-factions"><span class="sea">シーパワー ${keySharePctText(G, 'sea')}</span>` +
      `<span class="land">${keySharePctText(G, 'land')} ランドパワー</span></div>` +
      `<div class="faction-bar" aria-label="シーパワー ${bar.seaLabel}${starsText(bar.seaStars)} 対 ランドパワー ${bar.landLabel}${starsText(bar.landStars)}">` +
      `<div class="faction-bar-sea" style="width:${bar.seaPct}%"></div>` +
      `<div class="faction-bar-land" style="width:${bar.landPct}%"></div>` +
      `<div class="faction-bar-label sea"><span class="${starClass(bar.seaStars)}">${starsText(bar.seaStars)}</span></div>` +
      `<div class="faction-bar-label land"><span class="${starClass(bar.landStars)}">${starsText(bar.landStars)}</span></div></div>`;
  }
  const band = `<div class="result-band">` +
    `<div class="result-band-left"><div class="result-band-mode">${modeLabelText}・${G.durationMin}分</div>` +
    `<div class="result-band-meta">${dateText}　${APP_VERSION}</div></div>` +
    `<div class="result-band-center"><div class="result-band-title">${escHtml(title)}</div>` +
    `<div class="result-band-sub">${bandSub}</div>`
    + (typeof collectionResultText === 'function' && collectionResultText()
      ? `<div class="result-collection-line">${collectionEsc(collectionResultText())}</div>` : '')
    + '</div>' +
    `<div class="result-band-right">${bandRight}</div></div>`;
  const hiddenBox = hiddenInfos.length
    ? `<div class="result-hidden-players">` + hiddenInfos
        .sort((a, b) => a.rank - b.rank)
        .map(i => `<div><span class="dot${patternClassFor(i.player)}" style="background-color:${i.player.color}"></span>` +
          `${i.rank} ${escHtml(displayName(i.player))}${i.player.isCpu ? ' CPU' : ''}　${deltaValueText(G.mode, i.delta)} ${accuracySpeedText(i.player)}</div>`)
        .join('') + `</div>`
    : '';
  const mapSvg = buildResultSvg().replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ');
  return `<div class="result-map-wrap">${mapSvg}${band}${hiddenBox}</div>` +
    `<div class="result-treemap" role="img" aria-label="差分面積比例ツリーマップ">${treemapInner}</div>`;
}

// ツリーマップ配置（squarified treemap）。items は {value, ...} の配列で、
// 戻り値は各要素に x/y/w/h（%）を付けた配列。面積は value に厳密に比例する
// （座標は % なので、コンテナの縦横比によらず面積比は保たれる）。
function treemapLayout(items, aspect) {
  const total = items.reduce((a, it) => a + it.value, 0);
  if (!items.length || total <= 0) return [];
  const W = 100, H = 100 / (aspect || 4);
  const scaled = items.map(it => ({ ...it, area: it.value / total * W * H }));
  const out = [];
  let x = 0, y = 0, w = W, h = H;
  const worst = (row, side) => {
    const sum = row.reduce((a, r) => a + r.area, 0);
    if (!sum || !side) return Infinity;
    let mx = 0, mn = Infinity;
    row.forEach(r => { mx = Math.max(mx, r.area); mn = Math.min(mn, r.area); });
    return Math.max(side * side * mx / (sum * sum), sum * sum / (side * side * mn));
  };
  const layoutRow = row => {
    const sum = row.reduce((a, r) => a + r.area, 0);
    if (w >= h) {
      const rowW = sum / h;
      let cy = y;
      row.forEach(r => {
        const rh = r.area / rowW;
        out.push({ ...r, x: x / W * 100, y: cy / H * 100, w: rowW / W * 100, h: rh / H * 100 });
        cy += rh;
      });
      x += rowW; w -= rowW;
    } else {
      const rowH = sum / w;
      let cx = x;
      row.forEach(r => {
        const rw = r.area / rowH;
        out.push({ ...r, x: cx / W * 100, y: y / H * 100, w: rw / W * 100, h: rowH / H * 100 });
        cx += rw;
      });
      y += rowH; h -= rowH;
    }
  };
  let row = [];
  scaled.forEach(it => {
    const side = Math.min(w, h);
    if (row.length && worst(row, side) < worst([...row, it], side)) {
      layoutRow(row);
      row = [it];
    } else {
      row.push(it);
    }
  });
  if (row.length) layoutRow(row);
  return out;
}

const RESULT_QR_URL = 'https://geopoliticaltyping.blogspot.com/';

function makeQrModules(text) {
  const bytes = [...new TextEncoder().encode(text)];
  if (bytes.length > 42) return null; // バージョン3-Mのバイト容量
  // GF(256)（原始多項式 0x11d）
  const exp = new Array(512), log = new Array(256);
  for (let i = 0, x = 1; i < 255; i++) {
    exp[i] = x; log[x] = i;
    x <<= 1; if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) exp[i] = exp[i - 255];
  const gmul = (a, b) => (a && b) ? exp[log[a] + log[b]] : 0;
  // データコードワード（44個）
  const bits = [];
  const appendBits = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  appendBits(0b0100, 4); appendBits(bytes.length, 8);
  bytes.forEach(b => appendBits(b, 8));
  appendBits(0, Math.min(4, 44 * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  for (let i = 0; bits.length < 44 * 8; i++) appendBits(i % 2 ? 0x11 : 0xec, 8);
  const dataCw = [];
  for (let i = 0; i < bits.length; i += 8)
    dataCw.push(bits.slice(i, i + 8).reduce((v, b) => (v << 1) | b, 0));
  // Reed-Solomon誤り訂正コードワード（26個）
  const divisor = new Array(25).fill(0).concat([1]);
  for (let i = 0, root = 1; i < 26; i++) {
    for (let j = 0; j < divisor.length; j++) {
      divisor[j] = gmul(divisor[j], root);
      if (j + 1 < divisor.length) divisor[j] ^= divisor[j + 1];
    }
    root = gmul(root, 0x02);
  }
  const ecc = new Array(26).fill(0);
  dataCw.forEach(b => {
    const factor = b ^ ecc.shift();
    ecc.push(0);
    divisor.forEach((coef, i) => { ecc[i] ^= gmul(coef, factor); });
  });
  const allBits = [];
  dataCw.concat(ecc).forEach(b => { for (let i = 7; i >= 0; i--) allBits.push((b >>> i) & 1); });
  for (let i = 0; i < 7; i++) allBits.push(0); // バージョン3の剰余ビット
  const size = 29;
  const maskBit = (mask, x, y) => [
    (x + y) % 2 === 0, y % 2 === 0, x % 3 === 0, (x + y) % 3 === 0,
    (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x * y) % 2 + (x * y) % 3 === 0,
    ((x * y) % 2 + (x * y) % 3) % 2 === 0,
    ((x + y) % 2 + (x * y) % 3) % 2 === 0,
  ][mask];
  function build(mask) {
    const mod = Array.from({ length: size }, () => new Array(size).fill(false));
    const func = Array.from({ length: size }, () => new Array(size).fill(false));
    const setFunc = (x, y, v) => {
      if (0 <= x && x < size && 0 <= y && y < size) { mod[y][x] = !!v; func[y][x] = true; }
    };
    for (let i = 0; i < size; i++) { setFunc(6, i, i % 2 === 0); setFunc(i, 6, i % 2 === 0); }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(([cx, cy]) => {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        setFunc(cx + dx, cy + dy, d !== 2 && d !== 4);
      }
    });
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++)
      setFunc(22 + dx, 22 + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    // 形式情報の場所を予約
    for (let i = 0; i < 6; i++) { func[i][8] = true; func[8][i] = true; }
    func[7][8] = func[8][8] = func[8][7] = true;
    for (let i = 9; i < 15; i++) func[8][14 - i] = true;
    for (let i = 0; i < 8; i++) func[8][size - 1 - i] = true;
    for (let i = 8; i < 15; i++) func[size - 15 + i][8] = true;
    func[size - 8][8] = true;
    let idx = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
          if (!func[y][x]) {
            let bit = idx < allBits.length ? allBits[idx] : 0;
            idx++;
            if (maskBit(mask, x, y)) bit ^= 1;
            mod[y][x] = !!bit;
          }
        }
      }
    }
    // 形式情報（誤り訂正レベルM=00＋マスク、BCH＋マスク0x5412）
    let rem = mask;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ (((rem >>> 9) & 1) * 0x537);
    const format = ((mask << 10) | rem) ^ 0x5412;
    const fbit = k => (format >>> k) & 1;
    for (let k = 0; k < 6; k++) setFunc(8, k, fbit(k));
    setFunc(8, 7, fbit(6)); setFunc(8, 8, fbit(7)); setFunc(7, 8, fbit(8));
    for (let k = 9; k < 15; k++) setFunc(14 - k, 8, fbit(k));
    for (let k = 0; k < 8; k++) setFunc(size - 1 - k, 8, fbit(k));
    for (let k = 8; k < 15; k++) setFunc(8, size - 15 + k, fbit(k));
    setFunc(8, size - 8, 1); // ダークモジュール
    return mod;
  }
  function penalty(mod) {
    let pen = 0;
    for (const transpose of [false, true]) {
      for (let y = 0; y < size; y++) {
        let run = 1, col = transpose ? mod[0][y] : mod[y][0];
        for (let x = 1; x < size; x++) {
          const c = transpose ? mod[x][y] : mod[y][x];
          if (c === col) run++;
          else { if (run >= 5) pen += 3 + run - 5; col = c; run = 1; }
        }
        if (run >= 5) pen += 3 + run - 5;
      }
    }
    for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++)
      if (mod[y][x] === mod[y][x + 1] && mod[y][x] === mod[y + 1][x] && mod[y][x] === mod[y + 1][x + 1]) pen += 3;
    const pat1 = '10111010000', pat2 = '00001011101';
    for (const transpose of [false, true]) {
      for (let y = 0; y < size; y++) {
        let row = '';
        for (let x = 0; x < size; x++) row += (transpose ? mod[x][y] : mod[y][x]) ? '1' : '0';
        for (let x = 0; x + 11 <= size; x++) {
          const s = row.slice(x, x + 11);
          if (s === pat1 || s === pat2) pen += 40;
        }
      }
    }
    const dark = mod.flat().filter(Boolean).length, total = size * size;
    pen += Math.max(Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1, 0) * 10;
    return pen;
  }
  let best = null, bestPen = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const mod = build(mask), pen = penalty(mod);
    if (pen < bestPen) { bestPen = pen; best = mod; }
  }
  return best;
}

function drawResultQr(ctx, mapX, mapY, mapW, mapH) {
  const modules = makeQrModules(RESULT_QR_URL);
  if (!modules) return;
  const unit = 6; // 1モジュール6px、クワイエットゾーン4モジュール込みで222px四方
  const box = (modules.length + 8) * unit;
  // QRはマップ右下に重ねる（下段の成績表を横幅いっぱいに使えるようにするため）
  const x0 = mapX + mapW - 24 - box, y0 = mapY + mapH - 24 - box;
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = 'rgba(26,37,47,.75)';
  ctx.fillRect(x0, y0 - 42, box, 36);
  ctx.fillStyle = '#f1c40f';
  ctx.fillText('対戦はこちら', x0 + box / 2, y0 - 12);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x0, y0, box, box);
  ctx.fillStyle = '#000000';
  modules.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) ctx.fillRect(x0 + (x + 4) * unit, y0 + (y + 4) * unit, unit, unit);
  }));
}

function resultCanvasKey() {
  if (!G) return '';
  return [G.resultTitle, G.resultReason, G.mode, G.durationMin, G.keystrokes, G.errors,
    G.resultFinishedAt || '',
    G.players.map(p => p.id + ':' + playerGp(G, p) + ':' + (p.alive ? 1 : 0) + ':' +
      (playerTypingSpeed(p) ?? '') + ':' + (playerAccuracy(p) ?? '') + ':' + (playerInputType(p) || '')).join(','),
  ].join('|');
}

function saveResultImage() {
  // 結果画面に表示している画像とまったく同じcanvasを保存する。
  renderResultCanvas(canvas => {
    if (!canvas || !canvas.toBlob) return;
    canvas.toBlob(blob => {
      if (!blob) return;
      const now = new Date();
      const pad = n => String(n).padStart(2, '0');
      const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `WTW-result-${stamp}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }, 'image/png');
  });
}

// ===== 対戦進行・攻撃表示の共通部 =====
function me() { return playerById(G, G.myId); }

function currentPhase() {
  return G.target ? G.target.phases[G.phaseIndex] : null;
}

function homelandUnderAttack() { return myHomelandAttackers().length > 0; }

// ===== 母国防衛（人間プレイヤー） =====
function myHomelandAttackers() {
  if (!G || !G.players || !me() || !me().startCountry) return [];
  if (G.owner[me().startCountry] !== G.myId) return [];
  return currentAttacks()
    .filter(a => !a.mine && a.targetId === me().startCountry)
    .map(a => a.player);
}

function logMsg(msg) {
  G.log.unshift(msg);
  G.log = G.log.slice(0, 5);
  $('log').innerHTML = G.log.map(m => `<div>${m}</div>`).join('');
}

function showWarning(msg) {
  const w = $('warning');
  w.textContent = msg;
  w.classList.remove('hidden');
  clearTimeout(showWarning.t);
  showWarning.t = setTimeout(() => w.classList.add('hidden'), 3000);
}

function handleEvents(events) {
  for (const ev of events) {
    if (ev.type === 'eliminated') {
      const p = playerById(G, ev.playerId);
      logMsg(eliminatedText(p));
      if (ev.playerId === G.myId) {
        narrate(`${eliminatedText(p)}観戦に移ります。`, { priority: true });
        showSpectate();
        G.candidates = [];
        G.target = null;
        renderCandidates(); renderTarget();
      }
    }
    if (ev.type === 'instantWin') {
      finishGame(ev.faction, 'keypoints_complete');
    }
    if (ev.type === 'eliminated' && !G.finished) {
      if (G.mode === 'beginner') {
        const alivePlayers = G.players.filter(pl => pl.alive);
        if (alivePlayers.length <= 1) finishGame(null, 'last_survivor');
      } else {
        const aliveFactions = ['sea', 'land'].filter(f =>
          factionPlayers(G, f).some(pl => pl.alive));
        if (aliveFactions.length === 1) finishGame(aliveFactions[0], 'last_survivor');
      }
    }
  }
}

// ---- 進行 ----
function tick() {
  if (!G || G.finished) return;
  // setInterval の発火回数ではなく実経過時間で進める。
  // バックグラウンドタブ等でタイマーが間引かれても、残り時間と
  // CPU進行が実時間どおりに進む（オンライン版の endsAt 方式と同じ考え方）。
  const now = Date.now();
  const dt = G.lastTickAt ? Math.max(0, (now - G.lastTickAt) / 1000) : 0.1;
  G.lastTickAt = now;
  G.timeLeft -= dt;
  narrateTimeLeft();
  if (G.timeLeft <= 0) {
    G.timeLeft = 0;
    renderAll();
    finishGame(winnerFactionAtTimeUp(G), 'timeup');
    return;
  }
  for (const cpu of G.players.filter(p => p.isCpu)) {
    const events = tickCpu(G, cpu, dt);
    for (const ev of events) {
      if (ev.type === 'cpuDefenseStart' && G.target && !G.target.defense &&
          G.target.countryId === ev.countryId) {
        logMsg(`${cpu.name} が母国防衛に入った！ 先に打ち終えろ`);
        narrate(`${cpu.name}が母国防衛に入りました。`, { key: 'cpu-defense', minIntervalMs: 8000 });
      }
      if (ev.type === 'defenseSuccess') {
        logMsg(`${cpu.name} が母国防衛に成功！ 攻撃を退けられた`);
        if (G.target && !G.target.defense && G.target.countryId === ev.countryId) {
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
      if (ev.type === 'capture') {
        logMsg(`${cpu.name} が ${byId[ev.countryId].name} を制圧`);
        narrateCapture(cpu, ev.countryId, ev.prevOwner);
        // 自分が攻めていた国を取られたら選び直し（敵なら負け音、仲間なら音なし）
        if (G.target && G.target.countryId === ev.countryId) {
          if (G.target.defense) {
            sfx.lose();
            logMsg(`防衛失敗…母国${byId[ev.countryId].name}を失った`);
            narrate(`母国${byId[ev.countryId].name}を失いました。`, { priority: true });
          } else if (G.mode !== 'beginner' && cpu.faction === me().faction) {
            logMsg(`仲間の ${cpu.name} が ${byId[ev.countryId].name} を制圧。選び直し`);
          } else {
            sfx.lose();
            logMsg(`${byId[ev.countryId].name} を先に取られた！ 選び直し`);
          }
          newCandidates();
        }
        // 候補が自分や仲間の国になった場合、候補が空の場合も選び直し
        if (!G.target && (G.candidates.length === 0 ||
            G.candidates.some(c => G.owner[c.countryId] === G.myId || isAllyOwner(G, me(), G.owner[c.countryId]) || isProtectedHomeland(G, c.countryId, me())))) {
          newCandidates();
        }
      }
    }
    handleEvents(events.filter(ev => ev.type !== 'capture'));
    if (G.finished) return;
  }
  if (!G.finished && me() && me().alive &&
      ((G.target && !G.target.defense && isProtectedHomeland(G, G.target.countryId, me())) ||
       (!G.target && G.candidates.some(c => isProtectedHomeland(G, c.countryId, me()))))) {
    if (G.target) logMsg(`${byId[G.target.countryId].name} は母国保護中なので選び直し`);
    newCandidates();
  }
  // コレクション戦の反撃（攻撃元が0になるとその試合ではその国を失う）
  if (G.collectionMatch && typeof collectionCounterTick === 'function') {
    const counter = collectionCounterTick(G, dt);
    if (counter) {
      logMsg(`${byId[counter.lostSource].name} を反撃で失った`);
      if (counter.defeated) {
        renderAll();
        finishGame(null, 'last_survivor');
        return;
      }
      newCandidates();
    }
  }
  checkHomelandWarning();
  renderAll();
  if (typeof collectionRenderBattleNote === 'function') {
    collectionRenderBattleNote();
  }
}

// ===== 攻撃矢印 =====
// 攻撃中の全プレイヤーについて、最寄りの自領地から被侵略国へ矢印を引く。
// 色は陣営で統一（シーパワー青／ランドパワー赤）、縁取りなし、矢じりは三角形、
// 凡例なし、不透明。自分の攻撃だけ太く光らせ、対象国にリングを付けて区別する。
// オンラインで他人の人間プレイヤーの攻撃は、サーバーが
// state.players[].attackTargetId（または attack_started / attack_ended 通知）を
// 送るようになればそのまま表示される。現行サーバーは送らないため、
// オンラインでは自分とホスト代理CPU分だけが見える。
function currentAttacks() {
  if (!G || !G.players) return [];
  const byPlayer = new Map();
  const add = (player, targetId) => {
    if (!player || !targetId || !byId[targetId] || !player.alive) return;
    if (G.owner[targetId] === player.id) return;
    if (isAllyOwner(G, player, G.owner[targetId])) return;
    byPlayer.set(player.id, { player, targetId, mine: player.id === G.myId });
  };
  if (G.target) add(me(), G.target.countryId);
  const remoteFirst = G.remoteAttacks || {};
  G.players.forEach(pl => {
    if (pl.id === G.myId) return;
    // attack_started通知の方がstateより新しいので優先する
    add(pl, remoteFirst[pl.id] || pl.attackTargetId || pl.targetId || null);
  });
  // サーバー通知で受けた他人の攻撃（将来対応。playerId -> countryId）
  const remote = G.remoteAttacks || {};
  Object.entries(remote).forEach(([pid, targetId]) => {
    const pl = playerById(G, isNaN(+pid) ? pid : +pid) || playerById(G, pid);
    if (pl && pl.id !== G.myId && !byPlayer.has(pl.id)) add(pl, targetId);
  });
  return [...byPlayer.values()];
}

// 矢印の始点: 自領地の中で対象国に最も近い国（地図座標距離、左右継ぎ目を考慮）
function nearestOwnedCountry(player, target) {
  const mine = territoryOf(G, player.id);
  let best = null, bestDist = Infinity;
  mine.forEach(id => {
    const c = byId[id];
    if (!c) return;
    const dxRaw = Math.abs(target.x - c.x);
    const d = Math.hypot(Math.min(dxRaw, 1000 - dxRaw), target.y - c.y);
    if (d < bestDist) { bestDist = d; best = c; }
  });
  return best;
}

function renderCpuProgress() {
  const wrap = $('cpu-progress-wrap');
  if (!G.target) {
    if (RENDER_CACHE.cpuProgress !== '') {
      RENDER_CACHE.cpuProgress = '';
      wrap.classList.add('hidden');
    }
    return;
  }
  const rival = G.players.find(p => p.isCpu && p.targetId === G.target.countryId);
  if (!rival) {
    if (RENDER_CACHE.cpuProgress !== '') {
      RENDER_CACHE.cpuProgress = '';
      wrap.classList.add('hidden');
    }
    return;
  }
  const pct = Math.min(100, Math.round(rival.progress / Math.max(1, rival.progressTotal) * 100));
  const cpuSig = rival.id + '|' + pct + '|' + rival.color;
  if (RENDER_CACHE.cpuProgress === cpuSig) return;
  RENDER_CACHE.cpuProgress = cpuSig;
  $('cpu-progress-label').textContent = `${rival.name} も同じ国を攻撃中`;
  $('cpu-progress-bar').style.width = pct + '%';
  $('cpu-progress-bar').style.background = rival.color;
  wrap.classList.remove('hidden');
}

// ===== セットアップ・タイトル開始国選択の共通部 =====
// ---- セットアップ画面 ----
function segWire(id, key, parse) {
  $(id).querySelectorAll('button').forEach(b => {
    b.addEventListener('click', () => {
      setup[key] = parse ? parse(b.dataset.v) : b.dataset.v;
      $(id).querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b));
    });
  });
}

function titleStartFaction(id) {
  if (START_COUNTRIES.sea.includes(id)) return 'sea';
  if (START_COUNTRIES.land.includes(id)) return 'land';
  return null;
}

function selectTitleStart(faction, id) {
  setup.faction = faction;
  setup.startId = id;
  updateTitleStartSelection();
}

// ===== チュートリアル演出の共通部 =====
// 発光用パスから、地図の継ぎ目で生じる細長い退化ポリゴン（横に長く縦に
// ほぼ潰れた輪）を除く。ノルウェーのパスに北極海を横切る輪
// （x571〜914、y0〜0.6）が混入し、リムランド発光時に北極海が光って
// 見えたため（2026-12-26）。データ側の輪も除去済みだが、再発防止に残す。
function tutGlowPathData(d) {
  return d.split(/(?=M)/).filter(ring => {
    const nums = ring.match(/-?\d+\.\d+|-?\d+/g);
    if (!nums || nums.length < 4) return false;
    const xs = [], ys = [];
    for (let i = 0; i + 1 < nums.length; i += 2) {
      xs.push(Number(nums[i])); ys.push(Number(nums[i + 1]));
    }
    const w = Math.max(...xs) - Math.min(...xs);
    const h = Math.max(...ys) - Math.min(...ys);
    return !(w > 100 && h < 3);
  }).join('');
}

function tutScheduleEffectStages(step) {
  tutClearEffectTimers();
  if (!step || !step.effectStages) return;
  step.effectStages.forEach((stage, i) => {
    if (!stage.at) return;
    TUT.effectTimers.push(setTimeout(() => {
      if (!TUT.active || TUT.step !== step) return;
      TUT.effectStage = i;
      tutApplyEffectStage(step, i);
    }, stage.at));
  });
}

// 段階エフェクト（地政学モード コマ2〜5）: ナレーションの順に、
// 発光・矢印・強調を時間差で切り替える。戻る／スキップ／次へでは
// tutShowStep / exitTutorial がタイマーを止め、前のコマの表示を残さない。
function tutClearEffectTimers() {
  (TUT.effectTimers || []).forEach(id => clearTimeout(id));
  TUT.effectTimers = [];
}

function tutBack() {
  if (!TUT.active || TUT.stepIndex <= 0) return;
  tutShowStep(TUT.stepIndex - 1, { restore: true });
}

function tutNext() { tutShowStep(TUT.stepIndex + 1); }
