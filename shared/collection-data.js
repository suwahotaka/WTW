// タイピング地政学 共通JS（PC版・スマホ版共通）。
// コレクションモード限定の新3項目データ（食料自給率・エネルギー自給率・
// 軍事費）。本編 data.js の既存ルールには影響しない。
// 出典・基準年:
// - 食料自給率: FAO Food Balance Sheets（Our World in Data 経由）の
//   2021-2023年平均（カロリーベース自給率、%）。欠損15件は出題しない。
// - エネルギー自給率: IEA Energy Statistics / World Bank WDI
//   EG.IMP.CONS.ZS（エネルギー純輸入%）から 100-純輸入% で算出。
//   原則2024年（国により2004-2023年の最新値）。欠損39件は出題しない。
// - 軍事費: SIPRI / World Bank WDI MS.MIL.XPND.CD（ドル換算絶対額、
//   原則2025年、国により最新年）から絶対額の世界順位を算出。
//   順位0は非武装（常備軍なし）。欠損8件（台湾・グリーンランド・
//   スリナム・ブータン・モルディブ・サントメ・プリンシペ・コモロ・南極）
//   は出題しない（欠損＝非武装ではない）。
// 分割地域（シベリア・沿海州・樺太・カムチャッカ／中国東北・チベット・
// 新疆ウイグル）は統計単位の都合上、本国（ロシア／中国）の値を使う。
// ゲーム上の分割であり政治的主張ではない。
// 配列は COUNTRY_DATA（181カ国・地域）と同じ順。nullは未収録。
const COLLECTION_FOOD_PCT = [117.4,177.8,null,71.1,null,65.9,75.9,60.8,127.6,62.1,101.9,77.2,155.7,119.1,209.9,60,152.2,197.2,110.9,68.9,62.1,33.3,76.9,82.1,103.2,43.7,63.9,null,132.9,null,51.7,42.3,58.7,88,54.4,null,77.7,56.2,null,null,10.3,112.8,125.2,119.3,130.3,60.8,118.3,61,133.8,null,15.7,68.1,62,78.5,144,173.3,181.7,220.4,108.5,159.6,165.4,175.3,25.2,131.3,131.3,131.3,131.3,131.3,77.4,46.8,49.2,68.5,59,33.1,22.9,17.5,33.2,62.5,21.4,20.2,24.1,25.7,4.4,7.3,11.4,143.7,79.6,86,77.2,61.3,54.6,94.9,101.3,80.1,33.7,73.2,67.1,16.9,71.6,79.8,79.8,79.8,79.8,null,29.5,41.5,30.1,81.2,122.8,107.4,122.4,114.8,164.1,null,null,77.2,142.3,29.7,254.3,155.8,157.4,113.6,85.5,null,134.7,76.2,62.9,20.6,45.6,32.8,48.1,82.9,40.1,92.7,87.4,92.8,73.5,21.8,13.1,77.7,80.9,90.6,52.2,110.2,92.6,94,80.7,81.8,90.5,88.4,96.9,null,67.7,88,56.4,91,null,1,86.6,25.6,87.7,92.8,65.2,76.7,90.5,100.2,57.8,77.3,110.4,101.5,81.7,42.5,21.1,77.4,99.4,35.9,129.7,81.1,39.1,67.2,null];
const COLLECTION_ENERGY_PCT = [109.8,195,null,72.6,30.7,-103.7,247.1,200.6,null,86.2,160.9,84.5,110.8,125.6,83.3,38.5,113.9,62.1,79.5,52.4,12.8,829,72.3,66.1,55.5,25.8,21.6,null,58.2,null,11.5,11.6,-9.8,29.7,52,null,43.8,20.8,null,null,-287.2,53.2,60,46.9,50.5,54,37.3,72.1,58.8,null,65.8,70.9,34.3,6.5,69.6,56.7,14.9,76.8,28.9,93.9,69.4,31.2,-9.9,170.7,170.7,170.7,170.7,170.7,29.9,18.9,23.8,354.7,57.7,10.5,95.3,18.3,323.3,127.8,251.4,28.3,302.7,239.6,495.5,148.5,318.7,212.4,72.3,205.3,59.3,68,null,69.6,64,72.2,null,51.5,40.5,null,598.3,76,76,76,76,95,16.8,12.7,null,51.7,159.1,33.4,42.7,110,91.5,-193.9,303.8,42.3,192.8,null,311.2,64.8,null,null,null,null,null,null,73.6,285.8,34,219.3,6.1,84.7,null,null,126.9,274.3,23.6,null,null,null,null,null,null,87.9,null,105.1,82,56.2,183.1,126.5,null,419.6,null,320,470.8,98.9,65.2,null,89.7,null,604,90.2,77.6,88,null,84.9,null,435.5,87.3,null,286.5,38.2,74.7,84.8,113.6,null,82.7,86.3,null,null,null];
const COLLECTION_ENERGY_YEAR = [2024,2024,null,2024,2024,2024,2024,2024,null,2024,2024,2024,2024,2024,2024,2024,2024,2024,2009,2024,2024,2024,2024,2024,2024,2024,2024,null,2024,null,2024,2024,2024,2024,2024,null,2024,2024,null,null,2024,2024,2024,2024,2024,2024,2024,2024,2024,null,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,2024,null,2024,2024,2024,null,2024,2024,null,2024,2024,2024,2024,2024,2024,2024,2024,null,2024,2024,2023,2024,2024,2024,2024,2024,2024,2024,null,2024,2024,null,null,null,null,null,null,2024,2024,2024,2024,2024,2024,null,null,2024,2024,2024,null,null,null,null,null,null,2024,null,2024,2018,2024,2024,2024,null,2024,null,2024,2024,2024,2004,null,2024,null,2024,2024,2024,2024,null,2024,null,2024,2024,null,2024,2024,2024,2024,2024,null,2024,2017,null,null,null];
const COLLECTION_MILITARY_RANK = [1,16,null,31,135,0,30,66,119,null,60,61,21,95,111,48,53,69,0,6,77,24,25,37,28,47,15,0,9,0,29,19,91,4,38,0,43,12,0,0,136,14,40,56,50,87,68,122,59,121,132,100,114,35,34,62,139,7,70,75,71,57,96,3,3,3,3,3,18,97,72,51,65,92,11,63,41,39,8,73,45,22,26,80,36,84,82,140,102,120,118,32,5,110,null,54,83,null,124,2,2,2,2,74,13,10,null,33,152,94,46,49,52,23,105,42,27,145,17,58,141,0,143,0,0,0,64,76,78,20,44,115,117,89,108,98,104,155,154,153,103,149,146,93,90,107,126,125,67,99,144,137,null,116,127,86,130,148,106,128,131,85,79,129,123,88,150,81,113,133,109,112,101,134,55,147,142,138,null,151,null];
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
  if (i < 0) return { food: null, energy: null, energyYear: null,
    militaryRank: null, militaryYear: null };
  return {
    food: COLLECTION_FOOD_PCT[i],
    energy: COLLECTION_ENERGY_PCT[i],
    energyYear: COLLECTION_ENERGY_YEAR[i],
    militaryRank: COLLECTION_MILITARY_RANK[i],
    militaryYear: COLLECTION_MILITARY_YEAR[i],
  };
}
// 自給率ラベル（向きは「自給率」で統一）。keys[0]は純ローマ字
// （スマホ版 romajiToKana 互換）、数字混在も受け付ける。
function collectionSelfSufficiencyLabel(pct) {
  if (pct === null || pct === undefined) return null;
  if (pct < 15) return { jp: '1割未満', keys: ['ichiwarimiman', '1warimiman'], mult: 2.0, weakness: true };
  if (pct < 25) return { jp: '2割', keys: ['niwari', '2wari'], mult: 2.0, weakness: true };
  if (pct < 35) return { jp: '3割', keys: ['sanwari', '3wari'], mult: 2.0, weakness: true };
  if (pct < 45) return { jp: '4割', keys: ['yonwari', '4wari'], mult: 2.0, weakness: true };
  if (pct < 55) return { jp: '5割', keys: ['gowari', '5wari'], mult: 1.0 };
  if (pct < 65) return { jp: '6割', keys: ['rokuwari', '6wari'], mult: 1.0 };
  if (pct < 75) return { jp: '7割', keys: ['nanawari', '7wari'], mult: 1.0 };
  if (pct < 85) return { jp: '8割', keys: ['hachiwari', '8wari'], mult: 1.0 };
  if (pct < 95) return { jp: '9割', keys: ['kyuuwari', '9wari'], mult: 1.0 };
  if (pct < 120) return { jp: '完全自給', keys: ['kanzenjikyuu', 'juuwari', '10wari'], mult: 0.8 };
  if (pct < 200) return { jp: '輸出国', keys: ['yushutsukoku'], mult: 0.8 };
  return { jp: '輸出大国', keys: ['yushutsutaikoku'], mult: 0.8 };
}
function collectionNumberRomaji(n) {
  const ones = ['', 'ichi', 'ni', 'san', 'yon', 'go', 'roku', 'nana', 'hachi', 'kyuu'];
  if (n < 10) return ones[n];
  const tens = Math.floor(n / 10), rest = n % 10;
  return (tens > 1 ? ones[tens] : '') + 'juu' + (rest ? ones[rest] : '');
}
// 軍事費ラベル（絶対額の世界順位・実順位表示）。
function collectionMilitaryLabel(rank) {
  if (rank === null || rank === undefined) return null;
  if (rank === 0) return { jp: '非武装', keys: ['hibusou'], mult: 1.5, weakness: true };
  if (rank > 60) return { jp: '小規模', keys: ['shoukibo'], mult: 1.5, weakness: true };
  return {
    jp: `世界${rank}位`,
    keys: [`sekai${collectionNumberRomaji(rank)}i`, `sekai${rank}i`],
    mult: rank <= 10 ? 0.8 : 1.0,
  };
}
// 新3項目の攻撃カード（データがある項目のみ）。
function collectionStatCards(countryId) {
  const st = collectionStats(countryId);
  const cards = [];
  const food = collectionSelfSufficiencyLabel(st.food);
  if (food) cards.push({ kind: 'food', label: '食料自給率', jp: food.jp,
    keys: food.keys, mult: food.mult,
    weaknessKind: food.weakness ? 'food' : null,
  });
  const energy = collectionSelfSufficiencyLabel(st.energy);
  if (energy) cards.push({ kind: 'energy', label: 'エネルギー自給率',
    jp: energy.jp, keys: energy.keys, mult: energy.mult,
    weaknessKind: energy.weakness ? 'energy' : null,
  });
  const military = collectionMilitaryLabel(st.militaryRank);
  if (military) cards.push({ kind: 'military', label: '軍事費',
    jp: military.jp, keys: military.keys, mult: military.mult,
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
