// タイピング地政学 共通JS（PC版・スマホ版共通）。
// コレクションモード限定の新3項目データ（穀物自給率・エネルギー自給率・
// 軍事費）。本編 data.js の既存ルールには影響しない。
// 出典・基準年:
// - 穀物自給率: 穀物（食用＋飼料用）の国内生産量÷国内消費仕向量
//   （重量ベース、%）。各国は FAO Food Balance Sheets「穀物（ビール
//   除く）」生産量÷国内供給量の2021-2023年平均、日本のみ農林水産省
//   「食料需給表」2024年度29%。欠損21件は出題しない。
// - エネルギー自給率: IEA Energy Statistics / World Bank WDI
//   EG.IMP.CONS.ZS（エネルギー純輸入%）から 100-純輸入% で算出。
//   原則2024年（国により2004-2023年の最新値）。欠損39件は出題しない。
// - 軍事費: SIPRI / World Bank WDI MS.MIL.XPND.CD（ドル換算絶対額、
//   原則2025年、国により最新年）。出題は億ドルの数字だけを打つ形
//   （10億ドル以上は整数、10億ドル未満は小数第1位まで四捨五入）。
//   弱点・反撃の判定には絶対額の世界順位も併せて使う。
//   順位0は非武装（常備軍なし）。欠損8件（台湾・グリーンランド・
//   スリナム・ブータン・モルディブ・サントメ・プリンシペ・コモロ・南極）
//   は出題しない（欠損＝非武装ではない）。
// 分割地域（シベリア・沿海州・樺太・カムチャッカ／中国東北・チベット・
// 新疆ウイグル）は統計単位の都合上、本国（ロシア／中国）の値を使う。
// ゲーム上の分割であり政治的主張ではない。
// 配列は COUNTRY_DATA（181カ国・地域）と同じ順。nullは未収録。
const COLLECTION_GRAIN_PCT = [120.7,185.4,null,62.6,null,35.1,36,51.1,182.6,99.7,60,47.9,133.1,87.6,200.1,38.7,258.6,171,5.3,78.2,36.3,23.3,125.7,97.7,103.7,17.4,50.8,null,182.3,null,26.4,8.4,61.6,101.5,35.2,null,79.2,57.5,null,null,0,129.4,163.5,165.8,138.2,null,147.1,63.8,145.8,null,2.3,62,74.6,66,176.2,269.4,191.4,350.7,95.2,226.9,254.3,286,6.8,155.3,155.3,155.3,155.3,155.3,68.9,32.9,27.2,65.2,54.3,11.9,4.4,2.2,38.7,61,7.5,10.3,8.7,0.5,0.1,0,1.8,191.8,70.9,77,73.3,51.4,52.1,120.7,114.5,82.8,25.6,86.9,74,0,58.6,90.3,90.3,90.3,90.3,null,22.4,29,22.4,89.4,102.5,106.4,115.6,127.6,22.8,null,null,67.8,85.6,24.1,390.3,52.1,2.1,2.9,7.4,null,0,0,57.4,9.4,23.5,21.1,38.8,68.2,43,88.7,77.5,83.8,54.2,10.9,0,51,73.2,77.7,27.1,49.2,79,68.2,64.5,50.3,83.7,65.3,null,null,3.7,13.1,6.1,76.2,null,0,91.3,null,null,87,51.1,63.6,null,102.1,null,64.7,115.2,99.7,53.4,18.8,12.9,63.5,101.6,26.9,28.1,80.6,8.6,0.3,null];
const COLLECTION_ENERGY_PCT = [109.8,195,null,72.6,30.7,-103.7,247.1,200.6,null,86.2,160.9,84.5,110.8,125.6,83.3,38.5,113.9,62.1,79.5,52.4,12.8,829,72.3,66.1,55.5,25.8,21.6,null,58.2,null,11.5,11.6,-9.8,29.7,52,null,43.8,20.8,null,null,-287.2,53.2,60,46.9,50.5,54,37.3,72.1,58.8,null,65.8,70.9,34.3,6.5,69.6,56.7,14.9,76.8,28.9,93.9,69.4,31.2,-9.9,170.7,170.7,170.7,170.7,170.7,29.9,18.9,23.8,354.7,57.7,10.5,95.3,18.3,323.3,127.8,251.4,28.3,302.7,239.6,495.5,148.5,318.7,212.4,72.3,205.3,59.3,68,null,69.6,64,72.2,null,51.5,40.5,null,598.3,76,76,76,76,95,16.8,12.7,null,51.7,159.1,33.4,42.7,110,91.5,-193.9,303.8,42.3,192.8,null,311.2,64.8,null,null,null,null,null,null,73.6,285.8,34,219.3,6.1,84.7,null,null,126.9,274.3,23.6,null,null,null,null,null,null,87.9,null,105.1,82,56.2,183.1,126.5,null,419.6,null,320,470.8,98.9,65.2,null,89.7,null,604,90.2,77.6,88,null,84.9,null,435.5,87.3,null,286.5,38.2,74.7,84.8,113.6,null,82.7,86.3,null,null,null];
const COLLECTION_ENERGY_YEAR = [2024,2024,null,2024,2024,2024,2024,2024,null,2024,2024,2024,2024,2024,2024,2024,2024,2024,2009,2024,2024,2024,2024,2024,2024,2024,2024,null,2024,null,2024,2024,2024,2024,2024,null,2024,2024,null,null,2024,2024,2024,2024,2024,2024,2024,2024,2024,null,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,null,2024,2024,2024,null,2024,2024,null,2024,2024,2024,2024,2024,2024,2024,2024,null,2024,2024,2023,2024,2024,2024,2024,2024,2024,2024,null,2024,2024,null,null,null,null,null,null,2024,2024,2024,2024,2024,2024,null,null,2024,2024,2024,null,null,null,null,null,null,2024,null,2024,2018,2024,2024,2024,null,2024,null,2024,2024,2024,2004,null,2024,null,2024,2024,2024,2024,null,2024,null,2024,2024,null,2024,2024,2024,2024,2024,null,2024,2017,null,null,null];
const COLLECTION_MILITARY_RANK = [1,16,null,31,135,0,30,66,119,null,60,61,21,95,111,48,53,69,0,6,77,24,25,37,28,47,15,0,9,0,29,19,91,4,38,0,43,12,0,0,136,14,40,56,50,87,68,122,59,121,132,100,114,35,34,62,139,7,70,75,71,57,96,3,3,3,3,3,18,97,72,51,65,92,11,63,41,39,8,73,45,22,26,80,36,84,82,140,102,120,118,32,5,110,null,54,83,null,124,2,2,2,2,74,13,10,null,33,152,94,46,49,52,23,105,42,27,145,17,58,141,0,143,0,0,0,64,76,78,20,44,115,117,89,108,98,104,155,154,153,103,149,146,93,90,107,126,125,67,99,144,137,null,116,127,86,130,148,106,128,131,85,79,129,123,88,150,81,113,133,109,112,101,134,55,147,142,138,null,151,null];
const COLLECTION_MILITARY_OKU = [9543.87,374.942,null,136.477,1.2861,0,145.027,21.2794,2.4764,null,27.356,25.9624,239.499,6.8831,4.211,53.2789,38.7575,19.5432,0,889.775,15.5111,170.336,164.735,80.8158,149.488,58.6129,402.118,null,680.076,null,145.32,289.443,8.5541,1135.86,75.9141,null,63.5336,481.436,null,null,1.2466,467.601,70.5148,31.1833,50.0198,12.2166,21.0162,2.314,27.813,2.345,1.7654,6.2361,3.7475,83.8842,97.2535,25.8916,1.1329,841.091,19.3859,15.7593,17.3161,29.5219,6.6331,1904.17,1904.17,1904.17,1904.17,1904.17,299.867,6.5788,17.2521,49.39,24.9489,8.283,482.813,25.5535,64.4796,73.9606,831.813,17.1483,59.883,227.551,154.121,14.6815,80.8828,13.0855,14.4047,1.1192,6.0113,2.4693,2.7825,118.714,920.57,4.2829,null,38.2663,13.9073,null,2.2132,3355.24,3355.24,3355.24,3355.24,16.0444,477.709,621.581,null,104.873,0.2276,7.3895,59.8398,50.1127,49.3318,174.385,5.6027,63.7876,150.254,0.4792,353.266,28.5573,1.0648,null,0.8116,null,null,null,25.0175,15.7297,14.8486,254.388,63.3073,3.6944,3.2176,9.529,4.8889,6.4881,5.6687,0.1474,0.2008,0.2236,6.0054,0.3218,0.4421,7.5944,8.9156,5.0665,2.0495,2.1691,21.0168,6.2747,0.7419,1.2073,null,3.5611,2.0492,12.2525,1.8158,0.3627,5.2811,1.9947,1.7842,12.9699,14.6968,1.9119,2.2662,10.3046,0.2838,14.5915,4.0586,1.6282,4.6806,4.1052,6.1435,1.5964,31.7387,0.3991,0.9336,1.1968,null,0.2384,null]; // 億ドル（非武装で欠損の国は順位0から0として扱う）
const COLLECTION_MILITARY_YEAR = [2025,2025,null,2025,2018,2025,2025,2017,2025,null,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,null,2025,null,2025,2025,2025,2025,2025,null,2025,2025,null,null,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2011,2025,2025,2025,2025,2025,2025,2014,2025,2014,2022,2025,2025,2025,2018,1999,2025,2025,2021,2025,2025,2025,null,2025,2025,null,2025,2025,2025,2025,2025,2018,2025,2025,null,2025,2013,2025,2025,2024,2025,2025,2024,2025,2025,2025,2025,2025,2025,null,2025,null,null,null,2025,2023,2025,2025,2025,2021,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,null,2025,2025,2025,2003,2008,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,2025,null,2025,null];
const COLLECTION_BASE_DAMAGE = 15;
const COLLECTION_NONARMED_IDS = ['Iceland', 'Panama', 'Monaco',
  'Liechtenstein', 'Andorra', 'Palau', 'Micronesia', 'MarshallIslands',
  'SanMarino', 'Vatican', 'SolomonIslands'];
function collectionStatIndex(countryId) {
  return COUNTRY_DATA.findIndex(c => c.id === countryId);
}
function collectionStats(countryId) {
  const i = collectionStatIndex(countryId);
  if (i < 0) return { grain: null, energy: null, energyYear: null,
    militaryRank: null, militaryYear: null, militaryOku: null };
  return {
    grain: COLLECTION_GRAIN_PCT[i],
    energy: COLLECTION_ENERGY_PCT[i],
    energyYear: COLLECTION_ENERGY_YEAR[i],
    militaryRank: COLLECTION_MILITARY_RANK[i],
    militaryYear: COLLECTION_MILITARY_YEAR[i],
    militaryOku: COLLECTION_MILITARY_OKU[i],
  };
}
// 自給率ラベル。表示は整数%（四捨五入、負値は0%）。輸出国も
// 100%で頭打ちにせず、250%のように実割合のまま表示・出題する。入力は
// 「37pa-asento」形式（37pa-sento・37paasento・37% も受け付ける）。
// スマホ版のかなは kana（37ぱーせんと）を使い、音声入力は
// 「さんじゅうななぱーせんと」「37ぱーせんと」でも受け付ける。
// 弱点・耐性の倍率は従来どおり実数で判定する
// （45%未満×2.0、95%以上×0.8）。
function collectionSelfSufficiencyLabel(pct) {
  if (pct === null || pct === undefined) return null;
  const num = Math.max(0, Math.round(pct));
  const kana = collectionNumberKana(String(num));
  return {
    jp: `${num}%`,
    keys: [`${num}pa-asento`, `${num}pa-sento`, `${num}paasento`, `${num}%`],
    kana: `${num}ぱーせんと`,
    voice: [kana + 'ぱーせんと', `${num}ぱーせんと`],
    mult: pct < 45 ? 2.0 : pct >= 95 ? 0.8 : 1.0,
    weakness: pct < 45,
  };
}
// 数字の読み（音声入力用）。例: 622→ろっぴゃくにじゅうに、0.1→れいてんいち
function collectionNumberKana(numStr) {
  const ones = ['れい', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
  const intKana = n => {
    if (n === 0) return 'れい';
    let out = '';
    const sen = Math.floor(n / 1000), hyaku = Math.floor(n % 1000 / 100);
    const juu = Math.floor(n % 100 / 10), ichi = n % 10;
    if (sen) out += sen === 1 ? 'せん' : sen === 3 ? 'さんぜん'
      : sen === 8 ? 'はっせん' : ones[sen] + 'せん';
    if (hyaku) out += hyaku === 1 ? 'ひゃく' : hyaku === 3 ? 'さんびゃく'
      : hyaku === 6 ? 'ろっぴゃく' : hyaku === 8 ? 'はっぴゃく' : ones[hyaku] + 'ひゃく';
    if (juu) out += juu === 1 ? 'じゅう' : ones[juu] + 'じゅう';
    if (ichi) out += ones[ichi];
    return out;
  };
  const [intPart, decPart] = String(numStr).split('.');
  let out = intKana(Number(intPart));
  if (decPart) out += 'てん' + [...decPart].map(d => ones[Number(d)]).join('');
  return out;
}
// 軍事費ラベル。出題・入力は億ドルの数字だけ（例: 表示「622億ドル」、
// 打つのは「622」）。10億ドル以上は整数、10億ドル未満は小数第1位まで。
// 非武装は「0億ドル」。弱点倍率は従来どおり世界順位で判定する
// （61位以下・非武装×1.5、1〜10位×0.8）。
function collectionMilitaryLabel(rank, oku) {
  if (rank === null || rank === undefined) return null;
  let num;
  if (rank === 0 || oku === null || oku === undefined) num = '0';
  else if (oku >= 10) num = String(Math.round(oku));
  else num = String(Math.round(oku * 10) / 10);
  const kana = collectionNumberKana(num);
  return {
    jp: `${num}億ドル`,
    keys: [num],
    voice: [kana, kana + 'おくどる'],
    rank,
    mult: rank === 0 || rank > 60 ? 1.5 : rank <= 10 ? 0.8 : 1.0,
    weakness: rank === 0 || rank > 60,
  };
}
// 新3項目の攻撃カード（データがある項目のみ）。
function collectionStatCards(countryId) {
  const st = collectionStats(countryId);
  const cards = [];
  const grain = collectionSelfSufficiencyLabel(st.grain);
  if (grain) cards.push({ kind: 'grain', label: '穀物自給率', jp: grain.jp,
    keys: grain.keys, kana: grain.kana, voice: grain.voice, mult: grain.mult,
    weaknessKind: grain.weakness ? 'grain' : null,
  });
  const energy = collectionSelfSufficiencyLabel(st.energy);
  if (energy) cards.push({ kind: 'energy', label: 'エネルギー自給率',
    jp: energy.jp, keys: energy.keys, kana: energy.kana, voice: energy.voice,
    mult: energy.mult,
    weaknessKind: energy.weakness ? 'energy' : null,
  });
  const military = collectionMilitaryLabel(st.militaryRank, st.militaryOku);
  if (military) cards.push({ kind: 'military', label: '軍事費',
    jp: military.jp, keys: military.keys, voice: military.voice, mult: military.mult,
    weaknessKind: military.weakness ? 'military' : null,
  });
  return cards;
}
// 反撃レート（GP/秒）。軍事費ランク連動、未収録は0.15。
function collectionCounterRate(countryId) {
  const rank = collectionStats(countryId).militaryRank;
  if (rank === 0) return 0;
  if (rank === null || rank === undefined || rank > 60) return 0.15;
  if (rank > 30) return 0.25;
  if (rank > 10) return 0.35;
  return 0.50;
}
