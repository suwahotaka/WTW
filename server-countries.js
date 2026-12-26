// CPU試作 WTW-cpu-prototype.html から抽出した隣接判定用データ（177カ国、仕様書v1.7。海路隣接は最短海路距離で再定義した133組・双方向）。
// id / type(coast|land) / neighbors(陸) / seaNeighbors(海) のみ。表示用データはクライアント側が持つ。
export const COUNTRIES = {
  "USA": { type: "coast", neighbors: ["Canada","Mexico"], seaNeighbors: ["Cuba", "Siberia", "Kamchatka"] },
  "Canada": { type: "coast", neighbors: ["USA"], seaNeighbors: ["Greenland"] },
  "Greenland": { type: "coast", neighbors: [], seaNeighbors: ["Canada", "Iceland"] },
  "Mexico": { type: "coast", neighbors: ["USA"], seaNeighbors: ["Cuba"] },
  "Cuba": { type: "coast", neighbors: [], seaNeighbors: ["USA", "Mexico", "Colombia"] },
  "Panama": { type: "coast", neighbors: ["Colombia"], seaNeighbors: ["Ecuador"] },
  "Colombia": { type: "coast", neighbors: ["Venezuela","Brazil","Peru","Ecuador","Panama"], seaNeighbors: ["Cuba"] },
  "Venezuela": { type: "coast", neighbors: ["Colombia","Brazil","Guyana"], seaNeighbors: [] },
  "Guyana": { type: "coast", neighbors: ["Venezuela","Brazil","Suriname"], seaNeighbors: [] },
  "Suriname": { type: "coast", neighbors: ["Guyana","Brazil"], seaNeighbors: [] },
  "Ecuador": { type: "coast", neighbors: ["Colombia","Peru"], seaNeighbors: ["Panama"] },
  "Peru": { type: "coast", neighbors: ["Ecuador","Colombia","Brazil","Bolivia","Chile"], seaNeighbors: [] },
  "Brazil": { type: "coast", neighbors: ["Colombia","Venezuela","Guyana","Suriname","Peru","Bolivia","Paraguay","Argentina","Uruguay"], seaNeighbors: [] },
  "Bolivia": { type: "land", neighbors: ["Brazil","Paraguay","Argentina","Chile","Peru"], seaNeighbors: [] },
  "Paraguay": { type: "land", neighbors: ["Bolivia","Brazil","Argentina"], seaNeighbors: [] },
  "Chile": { type: "coast", neighbors: ["Peru","Bolivia","Argentina"], seaNeighbors: ["Antarctica"] },
  "Argentina": { type: "coast", neighbors: ["Chile","Bolivia","Paraguay","Brazil","Uruguay"], seaNeighbors: [] },
  "Uruguay": { type: "coast", neighbors: ["Brazil","Argentina"], seaNeighbors: [] },
  "Iceland": { type: "coast", neighbors: [], seaNeighbors: ["Greenland", "UK"] },
  "UK": { type: "coast", neighbors: ["Ireland"], seaNeighbors: ["Iceland", "Norway", "France", "Belgium", "Netherlands"] },
  "Ireland": { type: "coast", neighbors: ["UK"], seaNeighbors: [] },
  "Norway": { type: "coast", neighbors: ["Sweden","Finland","Russia"], seaNeighbors: ["UK", "Denmark", "Netherlands"] },
  "Sweden": { type: "coast", neighbors: ["Norway","Finland"], seaNeighbors: ["Denmark", "Germany", "Poland", "Estonia", "Latvia", "Lithuania", "Russia"] },
  "Finland": { type: "coast", neighbors: ["Sweden","Norway","Russia"], seaNeighbors: ["Estonia"] },
  "Denmark": { type: "coast", neighbors: ["Germany"], seaNeighbors: ["Norway", "Sweden", "Netherlands", "Poland"] },
  "Portugal": { type: "coast", neighbors: ["Spain"], seaNeighbors: ["Morocco"] },
  "Spain": { type: "coast", neighbors: ["Portugal","France","Andorra","UK"], seaNeighbors: ["Italy", "Algeria", "Morocco"] },
  "Andorra": { type: "land", neighbors: ["Spain","France"], seaNeighbors: [] },
  "France": { type: "coast", neighbors: ["Spain","Andorra","Belgium","Luxembourg","Germany","Switzerland","Italy","Monaco"], seaNeighbors: ["UK", "Netherlands"] },
  "Monaco": { type: "coast", neighbors: ["France"], seaNeighbors: ["Italy"] },
  "Belgium": { type: "coast", neighbors: ["France","Luxembourg","Germany","Netherlands"], seaNeighbors: ["UK"] },
  "Netherlands": { type: "coast", neighbors: ["Belgium","Germany"], seaNeighbors: ["UK", "Norway", "Denmark", "France"] },
  "Luxembourg": { type: "land", neighbors: ["Belgium","France","Germany"], seaNeighbors: [] },
  "Germany": { type: "coast", neighbors: ["Netherlands","Belgium","Luxembourg","France","Switzerland","Austria","Czechia","Poland","Denmark"], seaNeighbors: ["Sweden"] },
  "Switzerland": { type: "land", neighbors: ["France","Germany","Austria","Liechtenstein","Italy"], seaNeighbors: [] },
  "Liechtenstein": { type: "land", neighbors: ["Switzerland","Austria"], seaNeighbors: [] },
  "Austria": { type: "land", neighbors: ["Germany","Czechia","Slovakia","Hungary","Slovenia","Italy","Switzerland","Liechtenstein"], seaNeighbors: [] },
  "Italy": { type: "coast", neighbors: ["France","Switzerland","Austria","Slovenia","SanMarino","Vatican"], seaNeighbors: ["Spain", "Monaco", "Malta", "Croatia", "Bosnia", "Montenegro", "Albania", "Greece", "Libya", "Tunisia", "Algeria"] },
  "SanMarino": { type: "land", neighbors: ["Italy"], seaNeighbors: [] },
  "Vatican": { type: "land", neighbors: ["Italy"], seaNeighbors: [] },
  "Malta": { type: "coast", neighbors: [], seaNeighbors: ["Italy", "Libya"] },
  "Poland": { type: "coast", neighbors: ["Germany","Czechia","Slovakia","Ukraine","Belarus","Lithuania","Russia"], seaNeighbors: ["Sweden", "Denmark", "Latvia"] },
  "Czechia": { type: "land", neighbors: ["Germany","Poland","Slovakia","Austria"], seaNeighbors: [] },
  "Slovakia": { type: "land", neighbors: ["Czechia","Poland","Ukraine","Hungary","Austria"], seaNeighbors: [] },
  "Hungary": { type: "land", neighbors: ["Slovakia","Ukraine","Romania","Serbia","Croatia","Slovenia","Austria"], seaNeighbors: [] },
  "Slovenia": { type: "coast", neighbors: ["Italy","Austria","Hungary","Croatia"], seaNeighbors: [] },
  "Croatia": { type: "coast", neighbors: ["Slovenia","Hungary","Serbia","Bosnia","Montenegro"], seaNeighbors: ["Italy", "Albania"] },
  "Bosnia": { type: "coast", neighbors: ["Croatia","Serbia","Montenegro"], seaNeighbors: ["Italy", "Albania"] },
  "Serbia": { type: "land", neighbors: ["Hungary","Romania","Bulgaria","NorthMacedonia","Kosovo","Montenegro","Bosnia","Croatia"], seaNeighbors: [] },
  "Kosovo": { type: "land", neighbors: ["Serbia","NorthMacedonia","Albania","Montenegro"], seaNeighbors: [] },
  "Montenegro": { type: "coast", neighbors: ["Bosnia","Serbia","Kosovo","Albania"], seaNeighbors: ["Italy"] },
  "Albania": { type: "coast", neighbors: ["Montenegro","Kosovo","NorthMacedonia","Greece"], seaNeighbors: ["Italy", "Croatia", "Bosnia"] },
  "NorthMacedonia": { type: "land", neighbors: ["Kosovo","Serbia","Bulgaria","Greece","Albania"], seaNeighbors: [] },
  "Greece": { type: "coast", neighbors: ["Albania","NorthMacedonia","Bulgaria","Turkey"], seaNeighbors: ["Italy", "Egypt", "Libya"] },
  "Romania": { type: "coast", neighbors: ["Hungary","Ukraine","Moldova","Bulgaria","Serbia"], seaNeighbors: ["Russia", "Turkey"] },
  "Bulgaria": { type: "coast", neighbors: ["Romania","Serbia","NorthMacedonia","Greece","Turkey"], seaNeighbors: ["Ukraine"] },
  "Moldova": { type: "land", neighbors: ["Romania","Ukraine"], seaNeighbors: [] },
  "Ukraine": { type: "coast", neighbors: ["Poland","Slovakia","Hungary","Romania","Moldova","Russia","Belarus"], seaNeighbors: ["Bulgaria"] },
  "Belarus": { type: "land", neighbors: ["Poland","Lithuania","Latvia","Russia","Ukraine"], seaNeighbors: [] },
  "Estonia": { type: "coast", neighbors: ["Latvia","Russia"], seaNeighbors: ["Sweden", "Finland"] },
  "Latvia": { type: "coast", neighbors: ["Estonia","Russia","Belarus","Lithuania"], seaNeighbors: ["Sweden", "Poland"] },
  "Lithuania": { type: "coast", neighbors: ["Latvia","Belarus","Poland","Russia"], seaNeighbors: ["Sweden"] },
  "Cyprus": { type: "coast", neighbors: [], seaNeighbors: ["Turkey", "Syria", "Lebanon", "Israel", "Egypt"] },
  "Russia": { type: "coast", neighbors: ["Norway","Finland","Estonia","Latvia","Belarus","Ukraine","Georgia","Azerbaijan","Kazakhstan","Siberia"], seaNeighbors: ["Sweden", "Romania", "Turkey"] },
  "Siberia": { type: "coast", neighbors: ["Russia","Kazakhstan","Mongolia","China","NorthKorea","Karafuto","Kamchatka"], seaNeighbors: ["USA", "SouthKorea", "Japan"] },
  "Karafuto": { type: "coast", neighbors: ["Siberia"], seaNeighbors: ["Japan"] },
  "Kamchatka": { type: "coast", neighbors: ["Siberia"], seaNeighbors: ["USA"] },
  "Turkey": { type: "coast", neighbors: ["Greece","Bulgaria","Georgia","Armenia","Iran","Iraq","Syria"], seaNeighbors: ["Romania", "Cyprus", "Russia", "Lebanon", "Egypt"] },
  "Georgia": { type: "coast", neighbors: ["Russia","Turkey","Armenia","Azerbaijan"], seaNeighbors: [] },
  "Armenia": { type: "land", neighbors: ["Turkey","Georgia","Azerbaijan","Iran"], seaNeighbors: [] },
  "Azerbaijan": { type: "coast", neighbors: ["Russia","Georgia","Armenia","Iran"], seaNeighbors: ["Kazakhstan", "Turkmenistan"] },
  "Syria": { type: "coast", neighbors: ["Turkey","Iraq","Jordan","Israel","Lebanon"], seaNeighbors: ["Cyprus"] },
  "Lebanon": { type: "coast", neighbors: ["Syria","Israel"], seaNeighbors: ["Cyprus", "Turkey"] },
  "Israel": { type: "coast", neighbors: ["Lebanon","Syria","Jordan","Egypt"], seaNeighbors: ["Cyprus"] },
  "Jordan": { type: "land", neighbors: ["Syria","Iraq","SaudiArabia","Israel"], seaNeighbors: [] },
  "Iraq": { type: "coast", neighbors: ["Turkey","Iran","Kuwait","SaudiArabia","Jordan","Syria"], seaNeighbors: [] },
  "Iran": { type: "coast", neighbors: ["Armenia","Azerbaijan","Turkmenistan","Afghanistan","Pakistan","Iraq","Turkey"], seaNeighbors: ["SaudiArabia", "Oman", "UAE", "Qatar", "Bahrain", "Kuwait"] },
  "SaudiArabia": { type: "coast", neighbors: ["Jordan","Iraq","Kuwait","Qatar","UAE","Oman","Yemen"], seaNeighbors: ["Iran", "Bahrain", "Egypt", "Sudan", "Eritrea"] },
  "Yemen": { type: "coast", neighbors: ["SaudiArabia","Oman"], seaNeighbors: ["Eritrea", "Djibouti", "Somalia"] },
  "Oman": { type: "coast", neighbors: ["UAE","SaudiArabia","Yemen"], seaNeighbors: ["Iran", "Pakistan"] },
  "UAE": { type: "coast", neighbors: ["SaudiArabia","Oman"], seaNeighbors: ["Iran", "Qatar"] },
  "Qatar": { type: "coast", neighbors: ["SaudiArabia"], seaNeighbors: ["Iran", "UAE", "Bahrain"] },
  "Bahrain": { type: "coast", neighbors: [], seaNeighbors: ["Iran", "SaudiArabia", "Qatar"] },
  "Kuwait": { type: "coast", neighbors: ["Iraq","SaudiArabia"], seaNeighbors: ["Iran"] },
  "Kazakhstan": { type: "land", neighbors: ["Russia","Siberia","China","Kyrgyzstan","Uzbekistan","Turkmenistan"], seaNeighbors: ["Azerbaijan"] },
  "Uzbekistan": { type: "land", neighbors: ["Kazakhstan","Kyrgyzstan","Tajikistan","Afghanistan","Turkmenistan"], seaNeighbors: [] },
  "Turkmenistan": { type: "coast", neighbors: ["Kazakhstan","Uzbekistan","Afghanistan","Iran"], seaNeighbors: ["Azerbaijan"] },
  "Kyrgyzstan": { type: "land", neighbors: ["Kazakhstan","China","Tajikistan","Uzbekistan"], seaNeighbors: [] },
  "Tajikistan": { type: "land", neighbors: ["Kyrgyzstan","China","Afghanistan","Uzbekistan"], seaNeighbors: [] },
  "Afghanistan": { type: "land", neighbors: ["Turkmenistan","Uzbekistan","Tajikistan","China","Pakistan","Iran"], seaNeighbors: [] },
  "Pakistan": { type: "coast", neighbors: ["Iran","Afghanistan","China","India"], seaNeighbors: ["Oman"] },
  "India": { type: "coast", neighbors: ["Pakistan","China","Nepal","Bhutan","Bangladesh","Myanmar"], seaNeighbors: ["SriLanka", "Maldives", "Thailand", "Indonesia"] },
  "Nepal": { type: "land", neighbors: ["China","India"], seaNeighbors: [] },
  "Bhutan": { type: "land", neighbors: ["China","India"], seaNeighbors: [] },
  "Bangladesh": { type: "coast", neighbors: ["India","Myanmar"], seaNeighbors: [] },
  "SriLanka": { type: "coast", neighbors: [], seaNeighbors: ["India", "Maldives"] },
  "Maldives": { type: "coast", neighbors: [], seaNeighbors: ["India", "SriLanka"] },
  "Mongolia": { type: "land", neighbors: ["Siberia","China"], seaNeighbors: [] },
  "China": { type: "coast", neighbors: ["Siberia","Mongolia","Kazakhstan","Kyrgyzstan","Tajikistan","Afghanistan","Pakistan","India","Nepal","Bhutan","Myanmar","Laos","Vietnam","NorthKorea"], seaNeighbors: ["SouthKorea", "Japan", "Taiwan", "Philippines"] },
  "NorthKorea": { type: "coast", neighbors: ["China","Siberia","SouthKorea"], seaNeighbors: [] },
  "SouthKorea": { type: "coast", neighbors: ["NorthKorea"], seaNeighbors: ["Siberia", "China", "Japan"] },
  "Japan": { type: "coast", neighbors: [], seaNeighbors: ["Siberia", "Karafuto", "China", "SouthKorea", "Taiwan", "Philippines"] },
  "Taiwan": { type: "coast", neighbors: [], seaNeighbors: ["China", "Japan", "Philippines"] },
  "Vietnam": { type: "coast", neighbors: ["China","Laos","Cambodia"], seaNeighbors: ["Thailand", "Malaysia", "Indonesia"] },
  "Laos": { type: "land", neighbors: ["China","Vietnam","Cambodia","Thailand","Myanmar"], seaNeighbors: [] },
  "Cambodia": { type: "coast", neighbors: ["Laos","Vietnam","Thailand"], seaNeighbors: [] },
  "Thailand": { type: "coast", neighbors: ["Myanmar","Laos","Cambodia","Malaysia"], seaNeighbors: ["India", "Vietnam", "Indonesia"] },
  "Myanmar": { type: "coast", neighbors: ["China","Laos","Thailand","India","Bangladesh"], seaNeighbors: [] },
  "Malaysia": { type: "coast", neighbors: ["Thailand","Brunei","Indonesia"], seaNeighbors: ["Vietnam", "Philippines"] },
  "Singapore": { type: "coast", neighbors: ["Malaysia"], seaNeighbors: ["Indonesia"] },
  "Brunei": { type: "coast", neighbors: ["Malaysia"], seaNeighbors: [] },
  "Philippines": { type: "coast", neighbors: [], seaNeighbors: ["China", "Japan", "Taiwan", "Malaysia", "Indonesia", "Palau"] },
  "Indonesia": { type: "coast", neighbors: ["Malaysia","PapuaNewGuinea","TimorLeste"], seaNeighbors: ["India", "Vietnam", "Thailand", "Singapore", "Philippines", "Australia", "Palau"] },
  "TimorLeste": { type: "coast", neighbors: ["Indonesia"], seaNeighbors: ["Australia"] },
  "Australia": { type: "coast", neighbors: [], seaNeighbors: ["Indonesia", "TimorLeste", "NewZealand", "PapuaNewGuinea"] },
  "NewZealand": { type: "coast", neighbors: [], seaNeighbors: ["Australia", "Fiji"] },
  "PapuaNewGuinea": { type: "coast", neighbors: ["Indonesia"], seaNeighbors: ["Australia", "SolomonIslands", "Micronesia"] },
  "SolomonIslands": { type: "coast", neighbors: [], seaNeighbors: ["PapuaNewGuinea", "Fiji"] },
  "Fiji": { type: "coast", neighbors: [], seaNeighbors: ["NewZealand", "SolomonIslands"] },
  "Palau": { type: "coast", neighbors: [], seaNeighbors: ["Philippines", "Indonesia", "Micronesia"] },
  "Micronesia": { type: "coast", neighbors: [], seaNeighbors: ["PapuaNewGuinea", "Palau", "MarshallIslands"] },
  "MarshallIslands": { type: "coast", neighbors: [], seaNeighbors: ["Micronesia"] },
  "Egypt": { type: "coast", neighbors: ["Libya","Sudan"], seaNeighbors: ["Greece", "Cyprus", "Turkey", "SaudiArabia"] },
  "Libya": { type: "coast", neighbors: ["Egypt","Sudan","Chad","Niger","Algeria","Tunisia"], seaNeighbors: ["Italy", "Malta", "Greece"] },
  "Tunisia": { type: "coast", neighbors: ["Algeria","Libya"], seaNeighbors: ["Italy"] },
  "Algeria": { type: "coast", neighbors: ["Tunisia","Libya","Niger","Mali","Mauritania","Morocco"], seaNeighbors: ["Spain", "Italy"] },
  "Morocco": { type: "coast", neighbors: ["Algeria","Mauritania"], seaNeighbors: ["Portugal", "Spain", "CapeVerde"] },
  "Sudan": { type: "coast", neighbors: ["Egypt","Libya","Chad","CentralAfricanRepublic","SouthSudan","Ethiopia","Eritrea"], seaNeighbors: ["SaudiArabia"] },
  "Mauritania": { type: "coast", neighbors: ["Morocco","Algeria","Mali","Senegal"], seaNeighbors: ["CapeVerde"] },
  "Mali": { type: "land", neighbors: ["Algeria","Niger","BurkinaFaso","IvoryCoast","Guinea","Senegal","Mauritania"], seaNeighbors: [] },
  "Niger": { type: "land", neighbors: ["Algeria","Libya","Chad","Nigeria","Benin","BurkinaFaso","Mali"], seaNeighbors: [] },
  "Chad": { type: "land", neighbors: ["Libya","Sudan","CentralAfricanRepublic","Cameroon","Nigeria","Niger"], seaNeighbors: [] },
  "Senegal": { type: "coast", neighbors: ["Mauritania","Mali","Guinea","GuineaBissau","Gambia"], seaNeighbors: ["CapeVerde"] },
  "Gambia": { type: "coast", neighbors: ["Senegal"], seaNeighbors: ["GuineaBissau"] },
  "CapeVerde": { type: "coast", neighbors: [], seaNeighbors: ["Morocco", "Mauritania", "Senegal", "GuineaBissau"] },
  "GuineaBissau": { type: "coast", neighbors: ["Senegal","Guinea"], seaNeighbors: ["Gambia", "CapeVerde"] },
  "Guinea": { type: "coast", neighbors: ["GuineaBissau","Senegal","Mali","IvoryCoast","SierraLeone","Liberia"], seaNeighbors: [] },
  "SierraLeone": { type: "coast", neighbors: ["Guinea","Liberia"], seaNeighbors: [] },
  "Liberia": { type: "coast", neighbors: ["SierraLeone","Guinea","IvoryCoast"], seaNeighbors: [] },
  "IvoryCoast": { type: "coast", neighbors: ["Liberia","Guinea","Mali","BurkinaFaso","Ghana"], seaNeighbors: [] },
  "BurkinaFaso": { type: "land", neighbors: ["Mali","Niger","Benin","Togo","Ghana","IvoryCoast"], seaNeighbors: [] },
  "Ghana": { type: "coast", neighbors: ["IvoryCoast","BurkinaFaso","Togo"], seaNeighbors: ["Benin", "Nigeria"] },
  "Togo": { type: "coast", neighbors: ["Ghana","BurkinaFaso","Benin"], seaNeighbors: ["Nigeria"] },
  "Benin": { type: "coast", neighbors: ["Togo","BurkinaFaso","Niger","Nigeria"], seaNeighbors: ["Ghana"] },
  "Nigeria": { type: "coast", neighbors: ["Benin","Niger","Chad","Cameroon"], seaNeighbors: ["Ghana", "Togo", "EquatorialGuinea", "SaoTomeAndPrincipe"] },
  "Cameroon": { type: "coast", neighbors: ["Nigeria","Chad","CentralAfricanRepublic","Congo","Gabon","EquatorialGuinea"], seaNeighbors: [] },
  "CentralAfricanRepublic": { type: "land", neighbors: ["Chad","Sudan","SouthSudan","DRC","Congo","Cameroon"], seaNeighbors: [] },
  "EquatorialGuinea": { type: "coast", neighbors: ["Cameroon","Gabon"], seaNeighbors: ["Nigeria", "SaoTomeAndPrincipe"] },
  "SaoTomeAndPrincipe": { type: "coast", neighbors: [], seaNeighbors: ["Nigeria", "EquatorialGuinea", "Gabon"] },
  "Gabon": { type: "coast", neighbors: ["EquatorialGuinea","Cameroon","Congo"], seaNeighbors: ["SaoTomeAndPrincipe", "Angola"] },
  "Congo": { type: "coast", neighbors: ["Gabon","Cameroon","CentralAfricanRepublic","DRC","Angola"], seaNeighbors: [] },
  "DRC": { type: "coast", neighbors: ["Congo","CentralAfricanRepublic","SouthSudan","Uganda","Rwanda","Burundi","Tanzania","Zambia","Angola"], seaNeighbors: [] },
  "Eritrea": { type: "coast", neighbors: ["Sudan","Ethiopia","Djibouti"], seaNeighbors: ["SaudiArabia", "Yemen"] },
  "Djibouti": { type: "coast", neighbors: ["Eritrea","Ethiopia","Somalia"], seaNeighbors: ["Yemen"] },
  "Ethiopia": { type: "land", neighbors: ["Eritrea","Djibouti","Somalia","Kenya","SouthSudan","Sudan"], seaNeighbors: [] },
  "Somalia": { type: "coast", neighbors: ["Djibouti","Ethiopia","Kenya"], seaNeighbors: ["Yemen"] },
  "SouthSudan": { type: "land", neighbors: ["Sudan","Ethiopia","Kenya","Uganda","DRC","CentralAfricanRepublic"], seaNeighbors: [] },
  "Uganda": { type: "land", neighbors: ["SouthSudan","Kenya","Tanzania","Rwanda","DRC"], seaNeighbors: [] },
  "Kenya": { type: "coast", neighbors: ["Ethiopia","Somalia","Tanzania","Uganda","SouthSudan"], seaNeighbors: [] },
  "Rwanda": { type: "land", neighbors: ["Uganda","Tanzania","Burundi","DRC"], seaNeighbors: [] },
  "Burundi": { type: "land", neighbors: ["Rwanda","Tanzania","DRC"], seaNeighbors: [] },
  "Tanzania": { type: "coast", neighbors: ["Kenya","Mozambique","Malawi","Zambia","DRC","Burundi","Rwanda","Uganda"], seaNeighbors: ["Seychelles", "Comoros"] },
  "Seychelles": { type: "coast", neighbors: [], seaNeighbors: ["Tanzania", "Madagascar", "Comoros", "Mauritius"] },
  "Angola": { type: "coast", neighbors: ["DRC","Zambia","Namibia"], seaNeighbors: ["Gabon"] },
  "Zambia": { type: "land", neighbors: ["DRC","Tanzania","Malawi","Mozambique","Zimbabwe","Botswana","Namibia","Angola"], seaNeighbors: [] },
  "Malawi": { type: "land", neighbors: ["Tanzania","Mozambique","Zambia"], seaNeighbors: [] },
  "Mozambique": { type: "coast", neighbors: ["Tanzania","Malawi","Zambia","Zimbabwe","SouthAfrica","Eswatini"], seaNeighbors: ["Madagascar", "Comoros"] },
  "Namibia": { type: "coast", neighbors: ["Angola","Zambia","Botswana","SouthAfrica"], seaNeighbors: [] },
  "Botswana": { type: "land", neighbors: ["Namibia","Zambia","Zimbabwe","SouthAfrica"], seaNeighbors: [] },
  "Zimbabwe": { type: "land", neighbors: ["Zambia","Mozambique","SouthAfrica","Botswana"], seaNeighbors: [] },
  "SouthAfrica": { type: "coast", neighbors: ["Namibia","Botswana","Zimbabwe","Mozambique","Eswatini","Lesotho"], seaNeighbors: [] },
  "Lesotho": { type: "land", neighbors: ["SouthAfrica"], seaNeighbors: [] },
  "Eswatini": { type: "land", neighbors: ["Mozambique","SouthAfrica"], seaNeighbors: [] },
  "Madagascar": { type: "coast", neighbors: [], seaNeighbors: ["Seychelles", "Mozambique", "Comoros", "Mauritius"] },
  "Comoros": { type: "coast", neighbors: [], seaNeighbors: ["Tanzania", "Seychelles", "Mozambique", "Madagascar"] },
  "Mauritius": { type: "coast", neighbors: [], seaNeighbors: ["Seychelles", "Madagascar"] },
  "Antarctica": { type: "coast", neighbors: [], seaNeighbors: ["Chile"] },
};

export const START_COUNTRY_NAMES = { Japan: "日本", USA: "アメリカ", UK: "イギリス", India: "インド", Australia: "オーストラリア", Russia: "ロシア", China: "中国", Germany: "ドイツ", Kazakhstan: "カザフスタン", Ukraine: "ウクライナ" };
export const START_COUNTRIES = { sea: ['Japan', 'USA', 'UK', 'India', 'Australia'], land: ['Russia', 'China', 'Germany', 'Kazakhstan', 'Ukraine'] };
// 開始国のGP（クライアント国価値表v4の整数GPと同一。要衝GP表とは別で、定期試合のCPU補充で
// 両陣営の開始国GP合計を均等に近づけるために使う）
export const START_COUNTRY_GP = { Japan: 57, USA: 68, UK: 62, India: 62, Australia: 50, Russia: 57, China: 73, Germany: 58, Kazakhstan: 44, Ukraine: 43 };
// 仕様書v2.5 要衝セット（ハートランド9＝ロシア+シベリア含む、リムランド要衝20カ国＝
// 従来16＋インドネシア・イタリア・樺太・カムチャッカ）
export const HEARTLAND = ["Germany","Poland","Ukraine","Belarus","Russia","Siberia","Kazakhstan","Mongolia","China"];
export const RIMLAND = ["UK","Denmark","Spain","Italy","Turkey","Egypt","SaudiArabia","Yemen","Iran","India","Singapore","Vietnam","Philippines","Taiwan","SouthKorea","Japan","Panama","Indonesia","Karafuto","Kamchatka"];
// 要衝GP表（仕様書v2.5、クライアントの国価値表v4と同一。合計1080）
// 勝利条件は要衝GPシェア（保有要衝のGP合計が多い陣営の勝ち、全20カ国で即時勝利、同率は引き分け）
export const KEYPOINT_GP = { Spain: 76, Egypt: 75, Turkey: 65, Italy: 64, Iran: 63, India: 62, UK: 62, Indonesia: 60, Yemen: 59, SaudiArabia: 58, Japan: 57, Philippines: 51, Vietnam: 49, Singapore: 49, Denmark: 47, SouthKorea: 45, Taiwan: 43, Panama: 41, Karafuto: 27, Kamchatka: 27 };
export const KEYPOINT_TOTAL_GP = Object.values(KEYPOINT_GP).reduce((a, b) => a + b, 0); // 1080
// 全177カ国のGP表（国価値表v4整数GP、クライアント COUNTRY_VALUE_PACKED と同一）。
// 個人成績ΔGP（個人GP合計−開始国GP）のサーバー計算に使う。GP表を更新するときは
// クライアントとサーバーを両方更新すること（ランキング掲示板の数字と結果画面を一致させるため）。
export const COUNTRY_GP = {
  USA: 68, Canada: 47, Greenland: 21, Mexico: 44, Cuba: 46, Panama: 41, Colombia: 50, Venezuela: 38,
  Guyana: 24, Suriname: 16, Ecuador: 31, Peru: 45, Brazil: 55, Bolivia: 31, Paraguay: 26, Chile: 43,
  Argentina: 41, Uruguay: 28, Iceland: 31, UK: 62, Ireland: 35, Norway: 48, Sweden: 49, Finland: 36,
  Denmark: 47, Portugal: 36, Spain: 76, Andorra: 16, France: 62, Monaco: 20, Belgium: 41, Netherlands: 49,
  Luxembourg: 29, Germany: 58, Switzerland: 45, Liechtenstein: 19, Austria: 46, Italy: 64, SanMarino: 12, Vatican: 1,
  Malta: 26, Poland: 50, Czechia: 39, Slovakia: 37, Hungary: 41, Slovenia: 33, Croatia: 36, Bosnia: 29,
  Serbia: 38, Kosovo: 22, Montenegro: 26, Albania: 32, NorthMacedonia: 28, Greece: 48, Romania: 46, Bulgaria: 39,
  Moldova: 22, Ukraine: 43, Belarus: 31, Estonia: 27, Latvia: 29, Lithuania: 30, Cyprus: 31, Russia: 57,
  Siberia: 50, Karafuto: 27, Kamchatka: 27, Turkey: 65, Georgia: 29, Armenia: 28, Azerbaijan: 36, Syria: 30,
  Lebanon: 29, Israel: 42, Jordan: 31, Iraq: 40, Iran: 63, SaudiArabia: 58, Yemen: 59, Oman: 43,
  UAE: 37, Qatar: 33, Bahrain: 26, Kuwait: 31, Kazakhstan: 44, Uzbekistan: 36, Turkmenistan: 33, Kyrgyzstan: 27,
  Tajikistan: 26, Afghanistan: 31, Pakistan: 47, India: 62, Nepal: 25, Bhutan: 15, Bangladesh: 34, SriLanka: 36,
  Maldives: 18, Mongolia: 23, China: 73, NorthKorea: 24, SouthKorea: 45, Japan: 57, Taiwan: 43, Vietnam: 49,
  Laos: 29, Cambodia: 26, Thailand: 43, Myanmar: 40, Malaysia: 50, Singapore: 49, Brunei: 20, Philippines: 51,
  Indonesia: 60, TimorLeste: 13, Australia: 50, NewZealand: 40, PapuaNewGuinea: 33, SolomonIslands: 18, Fiji: 18, Palau: 13,
  Micronesia: 14, MarshallIslands: 5, Egypt: 75, Libya: 42, Tunisia: 27, Algeria: 46, Morocco: 47, Sudan: 42,
  Mauritania: 30, Mali: 35, Niger: 33, Chad: 33, Senegal: 36, Gambia: 14, CapeVerde: 21, GuineaBissau: 18,
  Guinea: 34, SierraLeone: 18, Liberia: 21, IvoryCoast: 37, BurkinaFaso: 31, Ghana: 37, Togo: 22, Benin: 30,
  Nigeria: 44, Cameroon: 36, CentralAfricanRepublic: 27, EquatorialGuinea: 25, SaoTomeAndPrincipe: 14, Gabon: 31, Congo: 29, DRC: 41,
  Eritrea: 25, Djibouti: 25, Ethiopia: 38, Somalia: 31, SouthSudan: 31, Uganda: 34, Kenya: 41, Rwanda: 23,
  Burundi: 16, Tanzania: 43, Seychelles: 21, Angola: 38, Zambia: 35, Malawi: 21, Mozambique: 35, Namibia: 29,
  Botswana: 27, Zimbabwe: 31, SouthAfrica: 49, Lesotho: 13, Eswatini: 17, Madagascar: 28, Comoros: 18, Mauritius: 22,
  Antarctica: 1,
};
// 15分地政学モードの全土セット（試作のHEARTLAND_FULL/RIMLAND_FULL、暫定）
export const HEARTLAND_FULL = ["Germany","Poland","Czechia","Slovakia","Hungary","Austria","Liechtenstein","Switzerland","Slovenia","Croatia","Bosnia","Serbia","Kosovo","Montenegro","Albania","NorthMacedonia","Greece","Romania","Bulgaria","Moldova","Ukraine","Belarus","Lithuania","Latvia","Estonia","Russia","Siberia","Georgia","Armenia","Azerbaijan","Kazakhstan","Uzbekistan","Turkmenistan","Kyrgyzstan","Tajikistan","Afghanistan","Mongolia","China","NorthKorea","Nepal","Bhutan","Laos"];
export const RIMLAND_FULL = ["Iceland","UK","Ireland","Norway","Sweden","Finland","Denmark","Portugal","Spain","Andorra","France","Monaco","Belgium","Netherlands","Luxembourg","Italy","SanMarino","Vatican","Malta","Cyprus","Turkey","Syria","Lebanon","Israel","Jordan","Iraq","Iran","SaudiArabia","Yemen","Oman","UAE","Qatar","Bahrain","Kuwait","Pakistan","India","Bangladesh","SriLanka","Maldives","SouthKorea","Japan","Karafuto","Kamchatka","Taiwan","Vietnam","Cambodia","Thailand","Myanmar","Malaysia","Singapore","Brunei","Philippines","Indonesia","TimorLeste","Panama"];

// 海路距離データ（クライアント埋め込みと同一。WTW-sea-distances.csv由来、北極海航路なし、陸路隣接ペアは0）
// 沿岸国134カ国の上三角行列を、1組=36進数3桁（km）で詰めたもの。"zzz"=海路なし（カスピ海から外洋など）。
// 長距離遠征判定（シーパワー特権、最寄り自領地から海路800km超）に使う。
export const SEA_DIST_IDS = ["USA", "Canada", "Greenland", "Mexico", "Cuba", "Panama", "Colombia", "Venezuela", "Guyana", "Suriname", "Ecuador", "Peru", "Brazil", "Chile", "Argentina", "Uruguay", "Iceland", "UK", "Ireland", "Norway", "Sweden", "Finland", "Denmark", "Portugal", "Spain", "France", "Monaco", "Belgium", "Netherlands", "Germany", "Italy", "Malta", "Poland", "Slovenia", "Croatia", "Bosnia", "Montenegro", "Albania", "Greece", "Romania", "Bulgaria", "Ukraine", "Estonia", "Latvia", "Lithuania", "Cyprus", "Russia", "Siberia", "Karafuto", "Kamchatka", "Turkey", "Georgia", "Azerbaijan", "Syria", "Lebanon", "Israel", "Iraq", "Iran", "SaudiArabia", "Yemen", "Oman", "UAE", "Qatar", "Bahrain", "Kuwait", "Kazakhstan", "Turkmenistan", "Pakistan", "India", "Bangladesh", "SriLanka", "Maldives", "China", "NorthKorea", "SouthKorea", "Japan", "Taiwan", "Vietnam", "Cambodia", "Thailand", "Myanmar", "Malaysia", "Singapore", "Brunei", "Philippines", "Indonesia", "TimorLeste", "Australia", "NewZealand", "PapuaNewGuinea", "SolomonIslands", "Fiji", "Palau", "Micronesia", "MarshallIslands", "Egypt", "Libya", "Tunisia", "Algeria", "Morocco", "Sudan", "Mauritania", "Senegal", "Gambia", "CapeVerde", "GuineaBissau", "Guinea", "SierraLeone", "Liberia", "IvoryCoast", "Ghana", "Togo", "Benin", "Nigeria", "Cameroon", "EquatorialGuinea", "SaoTomeAndPrincipe", "Gabon", "Congo", "DRC", "Eritrea", "Djibouti", "Somalia", "Kenya", "Tanzania", "Seychelles", "Angola", "Mozambique", "Namibia", "SouthAfrica", "Madagascar", "Comoros", "Mauritius", "Antarctica"];
export const SEA_DIST_PACKED =
  "00029t00002h1fh15a1ih2cv2ns3fw4fp32h61284x7tl37s3fr3jj49s4ov5jd4kc2fe3n13u95ex4br4dm4nn5ae5oo5106qr6cv6cv6av66f65n7l87g5" +
  "7pz5gg5c25b470i5a30051pw0kh6sk845zzz78v79i79oe5jd01du4d2scybdcddsgduye3wzzzzzzcof9pnayxakdb0i3vf2t72yl1u348q5k96jk6mj6vl" +
  "5qzaj163j4iw4e75ys4yn5hv3k13nx3jp4d72it1ig6no5t65974h744vems48u4jt4p23yf4rz4zj5735fv5vi6a26pi6r06tg7927747797f27r37x9e1j" +
  "dztd9idagcqxc7l7vwb2h89e96wbukcn1bl381r08h1lp21u37m2rz2dj30439b4zb5z43ir7kh8827wp1uf2472a82wz3cc46t37s1km2os2ol4hj35p37l" +
  "3ba4cz4r93og5tc5fh5fh5dh5905886nu6iq6sk43w3zi3yk6343xk2v74l83dm5v576qzzz6bg6c46c9gv3fvxfiuehgex3g1lgi0gkigtgzzzzzzfuycw6" +
  "e5gdqwe716qr5ok5tx4pf7428fl9ew9hw9qy8pwdpk8yw7e87vs95b8lx8u278372d6xc7gz66w58k5q94vr4bs3js386fs83em3q33vq37k3ys46f4dz4ms" +
  "52f5h05wg5xx60e6fz6e16e66m06y0746f6zf5acyhcr8c7pcf772uaj97gc8k6bbdc3tcgf9qd4l93y551n4l14394m04psfpzeei4sjaiy9138pq06m146" +
  "1f31471uq2p71q61uv2aw1zo4a21zg1uu1tz45j4jt26u5lw58058056051k50s6gd6ba6l42mb2hw2gz5vn2fyn5snrbo8d5np6zazzz64064n64thhdgi7" +
  "g54f3qfjdgnuh4ah6rhfqzzzzzzgj3fqehp8g09f63lgompwmaxllvlikld2loghdyhc7hghhypkv1jwngxgibygiigivjosjfji8qjsekl1kmg5it4ob44c" +
  "3cc329geh3ra46s4fe3ws4jq4s34zn58m5o962u6i96jr6m771t6zv70077t7ju7q0ft9frjdkqddictzd1h7oob5i82696gbxmcq3d2oajf04a0xf0n91kv" +
  "2ow2zs12b1wa3eo3mz6q48815j85r75uy6l770b7us6vr4jc5g965o7hm6n66p26z37d27rc7cg8tf8fk8fk8dk89388b9nx9it9sn7rw7ni7mk9377lj4t0" +
  "6fn5bf8v8a6tzzz9bj9c79cci2zh3sgqpfpbg4yh9ghpvhsdi1bzzzzzzh4pe85fhff2vfiz8kg7i87nm6iz8xra9ab8lbbkbkma87f1jaqs9648x7aha8xl" +
  "77y7wu7946jb8v76vt60a8qc7vu7bv6jp5meh035m65sd5w252f5yc65d6cx6lk7177fs7v87wp7z68er8ct8cz8ks8ws92ygeugd5e6cdz4dfkdn291mbr4" +
  "9f4a1mcj8dbodoa7420vl0kv0rv1p7204e7ccvv2et90c7ih7744vn52e5595x26bw76d67c3pp4ir5fe6mt5x35yy6906i96wj6o07ym7kr7kr7ir7ea7di" +
  "8t48o08xu73h6z26y588e6x4me0n5vmpq80f9c0zzz8gq8he8hjh21g2vfpseoef41g8igoygrfh0ezzzzzzg3sfb2h9wfkxeqskyrm7zlt0l3yl0mkv5l6j" +
  "gymgwvh15hjdkd4jeqgi4hv0fsyf08im5hwwgq3jahjh8j3u7vj7116h25ou4jzfz64jr4q74tx40a4w75385ar5jf5z26dm6t26uk6x07cm7ao7at7im7un" +
  "80tfdxfc7d5ecy6cencm57zhaq78cz90pbiacarcnd90s0000q31ur25o0i60wj2kk2ns5vo7el5yi62462p6yd7ck8717804j359r6bn7fb6tt6vp75q7ar" +
  "7p17oo8r48d98d98b986s8609lm9gi9qd8447zq7ys90w7xs8j6a5n91l8sxa4jzzz99899w9a1h9igacfx9evvfbigfzgwfgywh7vzzzzzzgb8fijhhdfse" +
  "ey8cacb85bdia8vcnndz6eyhf1hfajdh8hque11cqmbwuddaaup8l8ar29rz8rjc1m9q58ww8o17tj79k6ha5a7g6m59h55r56y4jw5955f85ms5ve6b16pm" +
  "75276j7907ol7mn7mt7um86n8ctflefjodcvd5ncm4ctm8bgaxo8md985bprci8cut6b700015w1gt0000ii1vp29r5ho6pp5fr5j15j06fc6tj7o06oz3xk" +
  "4my5rg6te69u6bp6lq6ov73475n8577rc7rc7pc7kv7k38zp8um94g7l47gp7fs8ez7er8sqaf89b68719imzzz8nc8nz8o5gkmflgf8de6zemmfr4g7jga1" +
  "gizzzzzzzfmdetngsif3ie9dcjxbhqbn3aigcx8e8rf58f68fh9dlqh1ze5kczsbyndbpaqh8efarh9qa8pccaz9uh93h82577n6nn5vc4mvfhr4lr4i04j6" +
  "3w84kd4qd4xw56j5m660q6g66ho6k46zq6xs6xx75q7hr7nxewieutco0cgrbx8c4q7mka8s7xh8jab0wbtcc5y5x60000b2cnnbc60t77gn5yr5nf4x14xm" +
  "4wo5ui68n7346443973x554j64l5n55p15z26026ec6ks7gf72j72j70j6w36vb8aw85t8fn7086vu6uw7q66tvkualm5l617i88ttzzz7yj7z67zcficej5" +
  "e62d4pdkceotf59f7qfgpzzzzzzek2drdfq7e18d72jf2ko9k9bjk9jgxjbgjmufexfd6fhffzoitfhv0eyfgbae99dgjh2ggd7f6ehqrhxihk47dc6iu5yv" +
  "56j3vtefg3ta3pa3pz33z3pn3t73x24554ks4zd5et5ga5ir5yc5we5wk64d6ge6mkdu8dsiblpbehauyb2g6l796h6v67gz9ylar2b3n7h3000cc5b0o0hl" +
  "7555na5bx5es5ag55a67f6lg7fx6c03fn3u25bo6545uw5ws66t60l6ev6xk7gy7327327126wm6vu8bf86c8g67d178m77p7qp76okitlaokuk7ir8uczzz" +
  "7z27zp7zvf6ue7odulct7d8uedbetrew8f57zzzzzze8ldfvfepdpqcvlj3kkcsjxtj8rj5gizyjbcf3ff1of5yfo6ihxhjjemyfztdxrd51gqzg1peuwhfa" +
  "hm1h8n7dv6jd5ze56y3rae3z3o93k13kr2yw3kc3nu3r13v649w4oh53x55e57v5ng5li5ln5th65h6bndiqdh0ba7b2zajgaqy6ab8v06jp75i9n3afkas6" +
  "75lc1capv0006uc5cg5145h755r52067o6h57bm66x3gv3ly5655xv5pt5rp61q5tb67l6ta79o6vt6vt6tt6pc6ok8467z288x78q74c73e7jg72dk7zkzu" +
  "kjq7bh8n3zzz7rs7sg7slew1dwudjrciecy1e2ieiyelfeuezzzzzzdxrd52f3wdexckrisrk1yjn0ixyiumip5j0jesmeqvev4fddi74h8pec4fozdmycu8" +
  "gg5fqwek3h4ghb7gxt76l6c35s44zo3iodt53fa3ax3bo2pv3b63en3hs3lv3z84dt4t94uq4x75cs5au5b05it5uu60xd7wd67azeas6a8nag55zn8k668v" +
  "6uo9caa4rahc6us00073r1t150y6xtg3cffyffygisgp5hjngexdmddcxfczfn6fxufzpg9qfimfwwh1agyzgl4gl4gj3gengdvhtghodhy7hgqhcchbeh8q" +
  "had8429q78mhh0sicdzzzhh3hhqhhwht8gu1ggyffkfv7gzphg4himhrkzzzzzzguyfxfh6pg15f7ebuoashaxu9ssc7zdjiec2ed2eo3cskgqtdcec6uaz1" +
  "cbb9s27hz9qw8pz7pebi191b8acgvwg1efhfeovcvngqccffc45c6zc2bc0ybylbtvbqtbr7c0kcarcbzcdcceubxxc3ic0vbz8bxfg53g3edwldpdd5tddb" +
  "b31bhdaiya97c32d1xczx5gg5sa0003ph5mcerve4ge4hf7bfdog86f3gcavc1ge1ieboemdeo8ey9e75elffptfnif9mf9mf7mf36f2eghzgcwgmqg59g0v" +
  "fzxfx9fyw95farw9nufpbh0wzzzg5mg69g6fghqfikf5he43ejqfo8g4ng75gg3zzzzzzfjhenagdhepodvxcwlbuebzrav4d9welffh1fi1fqpdxjg7tehd" +
  "dbqbuod089yr7n9ago9eo8cecmxa6a9fbfkfepxe5ydddbk6fevb3yasoaviaquaphan4aieafcafqap3azab0ib1vb3damfas1apeanralyetmerxcl4cdv" +
  "bucc1u9rka5w97g8xqarlbqgbog44z1ur0b70005fg4ov4pb5rk5xy6sf5nq2v22ln4lr4vz56m58i5ij4rg55q6a267t5ty5ty5rx5nh5mp72a6x77716pj" +
  "6l56k76hk6j6faeg29fm569m7l7zzz6px6qk6qqbpcaq5ad29bo9rbavtbc9beqbnozzzzzzar29ycbx7a889e2fhlgieg2xe6ifjgfdzfpdblxbk5bofc6o" +
  "evydxkb5fcef9gc7wnbikatb9midtbcdmc0864q5a84q93xo24kamg1oj1f51g61b61f21ib1kt1on1xs2cd2rt2ta2vr3bc31f31l39f3l63r4a179zi7sp" +
  "7lh71x79f3c95dh3b73pm65l6y17an2bm0001oeawca8ya8xbbvbi9ccqb818fp86aa64agoaqxastb2uac4aqebudbshbembembcmb85b7dcmzchvcrqc9u" +
  "c5fc4ic29c3haplcbtb80buad5wzzzcalcb9cbeculbvebibagyawlc12chicjzcsyzzzzzzbwbb0scr9b3da9kdmjde5djibondefdlne3ac1cc4zc3vcm3" +
  "d3mc1ha1lb5l78t5l396h8em77abo19xe9i9bpeauwaax9id7p8brp7946xw70p6vu6uq6sf6nq6m96nt6y779j7as7cc7ek6xm73770v6z96xgb6gb4r8xy" +
  "8qq8778ep63j6iq5ju5ab74s83b82g0l90009eg8r38r29u0a0dauv9q56xw6oh8o88yx9929ax9ky8ud98naciaaq9wv9wv9uv9qe9pmb58b05b9zaryank" +
  "ammakialld7ldzgdjcacjbo5zzzasvatiatncqkbrebebacxaskbx1cdhcfycoxzzzzzzbsaax3cnuazua60dvfefle04c3pdoqdrte9gbyrc2fc1acjjd9s" +
  "c7na7rbaw7e55u39fz8qi7jpbu7aat9xfa7o9d58t680m67ibno5rf5g85j15e35d35as56356l5bx5oi61x63a65a6fa5y763766266y663b2gb0q8tx8mp" +
  "8368ao5k26ep5b356570x7za7z90mb9348fq8fp9in9p1aji9et6mj6d58cw8nk8xp8zl99m8j18xba159ze9li9li9ji9f29eaatvaosaymagmac7abaa95" +
  "aa9f4gfwbfg7a17bcszzzahiai5aibctrbulbhiag4avrc08cgocj5cs4zzzzzzbvib2sd1mbcnaiififgcgfwze0kfkafetfq7cnfcohcpyd86ewsdydbw7" +
  "cgn9ae7qobcmanc9gkdqic7obua9wb91t8hu7p95w5bqw5g254v57o52r51q4zf4uq4v850u5dk5r55sj5uk65b5o75t55wd5xm5wvb5nb3x8x48pw86d8dv" +
  "5bo6hx5475227a082h8f227p0ia0s80st1dh27y18x1wt1rn1go3t61gf1c31ck3on42x1pl5504r54r54p44ko4jw5zh5ue64825120n1zp5er1yon0gnlz" +
  "oar56t6iezzz5n45nr5nxhc1gcvfzseyefe1giigyyh1fhaezzzzzzgdsfl2hjwfuxf0slbcmkkm5llgjld8l7qlj5h8mh6vhb5htdkppjrbgs4i6ngd6gw8" +
  "jjgjswim3jn2kfpkzt51x47f3ng2vg2ldg953ln4154a33zd4ee4mr4ub53a5ix5xi6cy6ef6gw6wh6uj6up72i7ei7kofnxfm7dfed86concw57jcb077wu" +
  "914bsackrcxdaws00007h0lh1fy0ex0pn0hx00x2m902702p09u2hq2w00xl3y33k73k73i73dr3cz4sk4nh4xb1d118n17p47u16om2kmo3ncv3zw5bhzzz" +
  "4g74gu4h0ge5fezf1we0ieg5fkng12g3kgcizzzzzzffwen6gm1ex1e2wkdhlmol7qkiokfck9vkl9gaqg8zgd9gvijruitffu9h8rffag8tillj5hhypip6" +
  "jhtkcf3v030i2gj1oj1egfba2nq3393c73543gj3ow3wf45f4l24zm5f25gk5j05yl5wo5wt64m6gn6mteq1eocchjcaabqrby96lga2b6yy838aufbmvbzh" +
  "a5l0ui18i22z13z0sq0mz09z2p70p70r31142ko2yx1kn4113n53n53l53gp3fw4vi4qf5092031vp1ur4as1tqm49mpsnek42u5efzzz4j54js4jygfufgo" +
  "f3le27ehufmbg2rg58ge7zzzzzzfhleovgnpeyqe4lkf5lodl9fkkdkh1kbjkmygcfgaogeygx6jtiiv4fvxhagfgzg8uin9j5ihypiqvjjikcf3xy33g2jh" +
  "1rh1hdfcz2pg34y3dw3673i73qk3y44734mq51b5gr5i85kp60a5yc5yi66b6ic6oierqeq0cj7cbzbsgbzy6n5a4070n84xaw3bokc16a6s0000y80351ra" +
  "1iq0ll3nx0kp0cg07r3jd3xn0fv4zq4lv4lv4jv4fe4em5u85p45yy0vb0qx0pz59i000n4onq8of051j6d4zzz5hu5ii5inhgagh3g40f2mfi9gmrh36h5o" +
  "hemzzzzzzgi0fpaho5fz6f50lflmosm9ulkslhglbzlndhcvhb3hfdhxmktyjvjgwdiavghehbojnpk8cj1jjrakjxlf94wn4253i62q62g3gde3pr4594eb" +
  "47i4in4r04yj57j5n661q6h66io6l470p6ys6yx76q7ir7oxfs5fqgdjndcfcsvd0d7nkb4f81295cbwjcozd1lb7t0000051xo1p40r23ua0q40hq0213pr" +
  "44002k5644s84s84q84ls4kz60l5vi65c03k02z04v5fv05hnb2nwlold57x6jizzz5o85ov5p1hmngnhgaef90fongt4h9khc1hl0zzzzzzgoefvohuig5j" +
  "fbdllymv6mg7lr5lnulicltrhj8hhhhlri3zl0bk1xh2qih9gnshi1ju2kepj7wjxokqblln53148j3ok2wk2mggjr3w44bn4ko4dv4p04xd54x5dw5tj684" +
  "6nk6p16ri77375575a7d47p47vafyjfwtdq0discz9d6r7tybat87g9bqc2wcvdd7zbe70i12s52jl1lj4or1kl1c70lk4k84yi0fl60l5mq5mq5kp5g95fh" +
  "6v26pz6zt01805q0br6ac000o5jor2pfu62e7dzzzz6ip6jc6jiih4hhyh4vg3hgj4hnli41i6iifhzzzzzzhivgq5iozh00g5vmggnpnnapmlnmibmctmo8" +
  "idpibyig8iygluskwehx8jbqhi9icjkojl97k2eks5lksmg45xi5304j13r13gyhe94ql5645f658d5jh5ru5ze68d6o072l7i17ji7lz81k7zm7zs87l8jm" +
  "8psgt0graekhed9dtqe188ofc5a91xa67cxddpue2gc8o1ng1ew0gi3k20fk05m0003fj3ts02n4vw4i04i04g04bk4ar5qd5la5v40f50ar09i55n07sn0u" +
  "nmdob54xp69azzz5e05en5ethcfgd9g06eysfefgiwgzch1thaszzzzzzge5flghkafvbf15lbqmkym5zlgxldml84ljjh90h79hbjhtrkq3jrpgsii71gdk" +
  "h7tjjuk4hixojngkg3lbf4st3yb3eb2mc2c8g9j3lw41f4ag43n4es4n54up53o5jb5xw6dc6et6ha6wv6ux6v272w7ew7l2fobfmldfsd8kcp1cwj7jqb0l" +
  "7x891ibsocl5cxrb3z0000l61c316c1871i917k1lt29s2nx2a12a128123l22s3ie3db3n52p82ku2jw2xo2ivk6tksclh42pq41bzzz36136o36ueiedj8" +
  "d65c4rckedove5be7segrzzzzzzdk4crfeq9d1ac74ihpjqxjbyimwijkie3ipheezed8ehhezqhw2gxodyhfczdjjef8gpthbwg53gtfhm2iiu2ku1qc16d" +
  "0ed04hdfi0rz17i1gf1aa1kr1t420o29n2pa33v3ja3ks3n842u40w41148u4kv4r1cuacskalraej9v0a2i4pp86j53767g8yn9r4a3p8a00000a70xs0zn" +
  "19p0800rr2181tu1fz1fz1dz19i18q2oc2j82t22go2ca2bc23m2abjxzkjil8a1vn378zzz2by2cm2cre9kdaecxbbvxcbkdg1dwhdyye7xzzzzzzdbacil" +
  "ehfcsgbyai8vji3j34ie2iari59igoe65e4ee8oeqwhn8goudpnf46dape5tggzh2hfvogklhd8i9f1qr0wb0d200l000d6o0jk0z317l10v1bx1ka1ru20t" +
  "2gg2v13ah3by3ef3u03s23s74004c14i7clgcjqacxa5p9m69to4gv7xq4ud5yn8pt9ia9uw80m00000001j0b90000k61371m918e18e16e11x1152gr2bn" +
  "2lh1in1e91db1w11calyimk2n8u1o22znzzz24d251256ga4faxexudwgec3fglfx1fzig8gzzzzzzfbuej4ghzet0dyuk9fliml3okemkbak5tkh7g6pg4x" +
  "g97grgjnsipefq7h4pfb8g5vihjj2jhvqil5jdrk9h1j60qx0co0da0quf782j92ys38531l3ch3ku3sd41d4h04vk5b05ci5ey5uk5sm5sr60k6cl6irelz" +
  "ekacdhc69bmpbu76he9y96uw7z6aqdbiubvfa1q32y34u3ev0070w646f1y91ke1ke1ie1dx1d52sr2nn2xi4lv4hh4gj2812ymm72mslnhd2023bozzz2gd" +
  "2h12h6ginfjhf6ee50eknfp5g5kg82gh0zzzzzzfkeerogqjf1je7ekhzlr6lc8kn6kjukedkprgf8gdhghrh00jwcixxfyrhd9fjsgg1iq3jcpi5witojmb" +
  "kjn1v710q0ji0j50z6ffs2rt37c3gp3av3l13te40x49x4pk5445jk5l25ni63361661b6946l56rbeujesucm1cesbv9c2r6pya6t73g87qayxbrdc3zaaa" +
  "0000ab2yf3cp1294es40x40x3yw3ug3to5995465e01hp1db1cd4oj1bcmjqn59nu14gl5s6zzz4ww4xj4xpgvbfw5fj2ehoexbg1sgi8gkpgtozzzzzzfx2" +
  "f4ch36fe7ek2kunm3ulowkzukwikr0l2fgrwgq5gufhcnk90jalgbfhpxfwggqqj2qjneiglj6cjyzkub4bp3h72x82581v5fsg34s3kb3td3mk3xo4614dl" +
  "4mk5275gs5w85xp6066fr6dt6dz6ls6xt73zf77f5hcyocrgc7xcff72majh7g48kebbkc41cgnamv00030a3ek0tu4gn42s42s40s3wb3vj5b55625fw19b" +
  "14x13z4qf12ymlmn75nvx4ig5u2zzz4ys4zf4zkgx7fy1fkyejkez7g3ogk4gmlgvkzzzzzzfyxf68h52fg3elxkwim5qlqrl1pkydkswl4agtsgs1gwbhej" +
  "kavjchgdahrsfycgslj4mjp9iigj88k0vkw64dl3j22z32741x0fub36o3m63v83of3zk47x4fh4og5435io5y35zl6216hn6fp6fu6nn6zo75uf93f7dd0k" +
  "ctcc9tchb74ialc7i08m9bdgc5xciiaor3ac3ol0004qp4ct4ct4at46d45k5l65g35px0io0ea0d350g0b0mvnnh6o5y4si643zzz58t59g59mh78g82fuz" +
  "etlf98gdpgu5gwmh5lzzzzzzg8yfg9hf3fq4evyl6jmfrm0slbql8fl2xlech3th22h6chokkkwjmignbi1ug8dh2mjenjzaishji9kawl684nm3t43942h5" +
  "271g4c3gp3w84593yg49l4hy4pi4yh5e45sp68569m6c36ro6pq6pv6xp79p7fvfj4fhedald3dcjucrc7ejave7s18wbbnhcfycskays02a41v00000c03k" +
  "02y02102v1ps1kp1uj4hc4cx4c01531vnm2jmo2ncu0x428pzzz1df1e21e8ge4feyf1ve0heg4fklg11g3igchzzzzzzffuen5glzex0e2ukdflmnl7okim" +
  "kfbk9tkl7gapg8ygd8gvgjrsitefu7h8pff9gbiiljj86i1dip5jhskf30th06d01y04u0tmfb82na32s3c536b3gh3ou3we45d4l04zl5f05gi5iy5yk5wm" +
  "5wr64k6gl6mreq0eoachhca9bqqby86lfa296yx837audbmubzfa5q4g51100n50n50l50go0fw1tx1ou1yo4vl4r74q91971zsmgsn2cnr41192cuzzz1hk" +
  "1i71idgseft7fg4eeqeuefyvgfbghsgqqzzzzzzfu4f1fh09fbaeh4krpm0wllykwwktkko3kzhgozgn7grhh9qk62j7og8hhmzftjgpsiztjmgifnj3fjw2" +
  "ktd0wb08e06r0f517vfpi31j3h23qf3kl3ur4344an4jn4za5du5ta5us5x86cu6aw6b16iu6uv711f49f2kcvrcojc50cch6zoagj7d68hgb8nc14cdpak0" +
  "5i854d54d52d4xw4x46cq67m6hg09u04j0335s0000nn6o8qoxi5k16vmzzz60c610615hysgzlgmifl4g0rh59hloho6hx4zzzzzzh0ig7si6nghofnily3" +
  "n7amscm3alzyluhm5vhvdhtlhxvig4lcgke1hevitdgzwhu6k67kqujk1k9sl2flxr5f54kn40o38o2ylgvw4894nr4wt4q051559i5h15q165o6k86zo716" +
  "73m7j77ha7hf7p881987fgang8ye25duxdbddiv862bmx8jk9nucf1d7hdk3bqb0000el0g90j10mt2c42712gv5xo5ta5sc1re2hzniwo4fot71jf2v1zzz" +
  "1zr20e20khuhgvagi7fgufwhh0yhhehjvhsuzzzzzzgw7g3ii2cgddfj7ltsn30mo1lyzlvnlq6m1khr2hpbhtkibtl85k9rhakip2gvmhrvk1wkojjhqk5i" +
  "ky5lvg1g318o18v1h829ygrl43n4j54si4mo4wu5575cq5lq61d6fx6vd6wv6zb7ex7cz7d47kx7wy834g6cg4ndxudqmd73del81rbim8f99jjcaqd37dfs" +
  "bm300000002s08c1y81t522z5jt5ff5eh1di243n50nqkofc15k2h5zzz1lv1mi1mohgmghfg4cf2yfilgn3h3ih60heyzzzzzzgicfpmhohfzif5clfxmp4" +
  "ma6ll4lhslcblnphd7hbfhfphxykuajvvgwpib7ghqhdzjo1kanj3vjrmkk9lhl1270ut0uz13d1w3gdq3pr45a4en48t4iz4rc4yv57v5ni6226hi6j06lg" +
  "7116z46z97727j37p9fshfqsdjzdcrct7d0p7nwb4r81e95obwvcpbd1xb8800002s08c1y81t522z5jt5ff5eh1di243n50nqkofc15k2h5zzz1lv1mi1mo" +
  "hgmghfg4cf2yfilgn3h3ih60heyzzzzzzgicfpmhohfzif5clfxmp4ma6ll4lhslcblnphd7hbfhfphxykuajvvgwpib7ghqhdzjo1kanj3vjrmkk9lhl127" +
  "0ut0uz13d1w3gdq3pr45a4en48t4iz4rc4yv57v5ni6226hi6j06lg7116z46z97727j37p9fshfqsdjzdcrct7d0p7nwb4r81e95obwvcpbd1xb8800005w" +
  "1vr1qo20i5ht5df5ch1b221mn30nojodb1332eozzz1je1k11k7helgffg2cf0yfglgl3h1ih40hcyzzzzzzggcfnmhmhfxhf3cldxmn4m86lj4lfslabllp" +
  "hb6h9fhdphvyksajtvgupi97gfqhbzjm1k8nj1ujpmki9lfl0zq0sc0sz11d1u3gbq3nr43a4cn46s4gz4pc4wv55v5li6026fi6h06jg6z16x46x97527h3" +
  "7n9fqhfosdhzdaqcr7cyp7lwb2r7ze93obuvcnbczxb680001oh1je1t85dc58y58013s1ucmyknk3o8v0vt27ezzz1c41cr1cxha5gayfxvewifc5ggmgx2" +
  "gzjh8izzzzzzgbvfj6hi0ft1eyvl9gmiom3plenlbbl5ulh8h6qh4zh98hrhkntjpfgq8i4qgbah7jjhkk47ixejl6kdtlb40sg0l20oj0ww1pmg793jb3yt" +
  "48642c4ci4kv4se51e5h15vl6b16cj6ez6ul6sn6ss70l7cm7isfm1fkbddid6acmrcu97hfaya7ux8z7bqecivcvgb1r0ho0cl0mf5ck5865780a70njmxr" +
  "njbo8300010lzzz0ht0js0k1h9dga6fx3evpfbcgfugwagyrh7pzzzzzzgb3fiehh8fs9ey3l8omhvm2xldvlajl52lggh5yh46h8ghqpkn1jongpgi3ygah" +
  "h6rjgsk3fiwmjkekd1lac08n0620nr0w41oug6h3ii3y147e41k4bq4k34rm50m5g95ut6a96br6e76tt6rv6s06zt7bu7i0fl8fjjdcqd5iclzctg7gnaxi" +
  "7u58yfbpmci3cuob0z0000006s66ns6mu1do057oddoywpno05e0nwzzz1lv1nd1njioyhpshcpgbbgqyhvfibviecinbzzzzzzhqpgxziwth7ugdpmoanxh" +
  "nijmthmq5mknmw2iljijsio2j6am2nl48i52jjkhq3imckwelj0kc7kzzlsmmpy1dg1d422g2bq34fhm34y45dn5n05h55rc5zo6786g86vu7af7pv7rc7tt" +
  "89e87g87m8ff8rg8xmh0ugz5escel3e1ke928w9cd499rae1d57dxoeaacgl0516n36io6hr18l09oo8aottpil0000oazzz1gr1ia1ifijvhkph7mg68glv" +
  "hqci6si99ii8zzzzzzhlmgswirqh2rg8lmj6nsendfmodml2mfkmqziggiepiizj17lxjkz5hzyjehhl0ih9kraldxk74kuwlnjmku18c1811xd26n2zchgz" +
  "4t158j5hw5c25m85ul6256b46qr75c7ks7m97oq84b82d82i8ac8mc8sigvrgu1en8eg0dwhe3z8r6c8194oa8yd04dsle57cbh6wx6si6rl1if000oi4p3n" +
  "psf0af0lfzzz1ql1s41s9itphujhhggg2gvpi06igmij3is2zzzzzzhvgh2qj1khclgigmt0o28nn9my7muwmpen0tiqaiojistjb1m7dl8zi9sjobhuuir3" +
  "l14lnrkgyl4qlxdmuo1i61hv2772gh396hqt52v5id5rr5lw5w264f6bz6ky70l7f67um7w37yk8e58c78cd8k68w692ch5lh3vex2epue6bedt910chv9ei" +
  "aisd9ye2fef1clb00005p67g000o2noo6pcy5zh7b3zzz6ft6gg6gmie8hf2h1zg0lgg8hkpi15i3miclzzzzzzhfygn9im3gx4g2ymdjnmrn7smiqmffm9x" +
  "mlbiati92idcivklrwktihubj8uhfdi9mklnl6ajzhkp9lhwmd85um5034g43o53e1hbc4np5375c955g5gl5oy5wi65h6l46zp7f47gm7j27yo7wq7wv84o" +
  "8gp8mvgq4goeehleaddqudyc8ljc2d8z1a3bcuhdmydzjc5s000632018ny8ojsp8k5v376pzzz6be6c26c7i9uhangxkfw6gbthgbhwrhz8i86zzzzzzhbk" +
  "giuihpgsqfykm95nicn3emecmb0m5jmgxi6fi4ni8xir6lnikp3hpxj4fhayi58kh9l1wjv3kkvldhm8t5q74vp4bq3jq39nh6y4jb4yt57v5125c75kk5s3" +
  "6136gq6va7aq7c87eo7ua7sc7sh80a8cb8ihglpgk0ed7e5zdmfdtx8h4bxz8um9ywcq3dijdv5c1d624000nxboiup7m5u675rzzz6ah6b46bai8wh9qgwn" +
  "fv9gawhfdhvthyai79zzzzzzhamghxigrgrsfxmm87nhfn2gmdema3m4lmg0i5hi3qi80iq8lmkko6hozj3iha1i4akgbl0yju5kjxlckm7w5pa4us4as3it" +
  "38ph604id4xw56x5045b95jm5r66056fs6ud79t7ba7dq7tc7re7rj7zc8bd8hjgksgj2ec9e51dlidt08g7bx18tp9xzcp5dhmdu7c0g1jjnsnoe6p2y02m" +
  "1wlzzz03103704ti48h52grzfqlg68haqhr5htni2lzzzzzzh5zgd9ic4gn4fszm3kncrmxtm8rm5flzymbci0thz2i3cilllhxkjihkciyuh5di1mkbokya" +
  "jrhkf9l7wm5808n0l51gb1r02jqh1d4de4sx52a4wf56m5ez5mi5vi6b56pp75576m7937oo7mr7mw7up86q8cwgg4gefe7me0ddgudoc8bjbse8p19tbcki" +
  "dcydpkbvv003ohtp6l0580000001rp1t81tei7v0elgvmfu8g9vhechushx9i6800008kh9lggwifqgqrfwlm76ngen1fmcdm92m3kmezi4gi2pi6zip7llj" +
  "kn5hnyj2hh90i39kfakzxjt4kiwlbjm6v1ja1iz28b2hl37oh4z4hc4wv55w4z35a85il5q55z46er6tc78s7a97cp7sb7qd7qi7yb8ac8gigjrgi1eb8e40" +
  "dkhdrz8f6bw08so9wyco4dgldt6bzf003001nkpowazzzo10o1no1tcozbjgcdkbm7bhqbvtcbwcedcnczzzzzzb7v8939id93t9jy19b0000bh00j1nh2y7" +
  "3y64154a73cp92h3lj20937o4fl4pe7a53v04he5mc3472zh30wdjxmlbm1cl8rjfad67iyqil6iorj1gif4i7bhxzhknhhfheqhf9hegh2tgx3gmygqsg9w" +
  "g60g3eckzcj9bsyc6sbyqar1f43bxce03cj1b59bmca4j9mm0mwo68phtzzzomjon6oncdaic50cz3c7qc3achccxfczwd8vzzzzzzbte8uma3w9pca5h1vs" +
  "0tl0yy0182933kn4jy4mx4vz3ye9o04792lv3t75145ax7m247l4te5y53mv3cc3cre5gn6ummvluak0tdrqjk9j6qjabjmzj0nisuijii66i2yi09i0si00" +
  "hodhimh8hhcbgvfgrjgoyd6id4scehcscck9bckfpmcivelnd4kbqtc7vaq29ypov0q6lzzzpbbpbypc4dzactsdnvcwics2d64dm7doodxnzzzzzzci69je" +
  "asoae4au92x61uz20c0vv3ah4m15lc5ob5xd4wcacs55b3kn4jn5ri5xe7js4ix4uu5u342z3n43adeu8nvmnbnmj2kplegik91jvijz3kbrjpfjhmj8aiuy" +
  "irqip1ipkiosid5i7ehx9i13hk7hgbhdqdvadtkd39dh4d91c1cgeed7nfafdtccflcwnbeua1a000zzz00003w097hwagx4gk1finfyah2rhj7hlohunzzz" +
  "zzzgy0g5bi45gf6fl0lvln4tmpum0slxhlrzm3dhsvhr4hveidml9ykbkhcdiqvgxfhtok3pkqcjjjk7bkzylx90cz0f819s1j12brgte45g4ky4ub4oh4yn" +
  "5705ek5nj6366hr6x66yo7147gq7es7ex7mq7yr84xg86g6gdzndsfd8wdge83lbkf8h39lcccjd50dhlbnwzzz24r26a26fj7vi8phvmgu8h9vieciusix9" +
  "j68zzzzzzi9mhgwjfqhqrgwmn76ogeo1gncen92n3knezj4gj2pj6zjp7mljln5inyk2hi90j59lfam1xkv4liwmbjn8u1wc1w12ld2un3nci505h15wj65x" +
  "6026a86il6q56z47er7tc88s8a98cq8sb8qd8qj8yc9ad9gihjrhi1fb8f40ekherz9f6cw19soawydo4eglet7czhzzzzzzzzzzzz000zzzzzzzzzzzzzzz" +
  "zzzzzz04t03rzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz" +
  "zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz00004giclhdfh0cfyygelhj2hzi" +
  "i1ziayzzzzzzhebglmikggvhg1bmbwnl4n65mh3mdsm8amjpi96i7fibpitxlq9krvhsoj77hdqi9zkk0l6njzuknmlg9mdk0ar0u21q31zd2s2h9p4lr519" +
  "5am54s5ey5nb5uv63u6jh6y27di7ez7hg7x17v37v88318f28l8gohgmrefye8qdp7dwp8jwc0r8xea1ocsudlbdxxc47000id8he2h0zfzlgf8hjpi05i2m" +
  "iblzzzzzzhezgm9il3gw4g1zmcknlrn6tmhrmefm8xmkci9ti82icciuklqxksihtcj7uhediamkknl7ak0hko9lgwme805p0qa1nr2002sphad4me51x5ba" +
  "55f5fm5ny5vi64i6k46yp7e57fm7i37xo7vq7vw83p8fq8lwgp4gnfegme9ddpudxc8kjc1e8y1a2bcthdlydykc4videhe8h15fzrgfehjvi0bi2sibrzzz" +
  "zzzhf4gmfil9gwag24mcpnlxn6ymhwmelm93mkii9zi88iciiuqlr2ksohthj80hejiaskktl7gk0nkoflh2med0000nm1no2062svhai4mk5225bf55l5fr" +
  "5o45vo64n6ka6yv7eb7fs7i87xu7vw7w183u8fv8m1gpagnkegre9jdq0dxi8kpc1j8y7a2hctndm4dypc5000003321x0oq0iy0cr0bi000zzzzzz17g1rb" +
  "55j3bi2x4azwc93bu5b53b1raw9b7o51q4u754a5mjae99fu4po7pn78bbhu98ialrcc79bla48c6240mgwwgcxfkcdqv3mwdabcwsd0ddd1cqpciwc9kbw8" +
  "bt0bqbbqubq2befb8oayjb2dalhahlaf031o3072dj3xc47x3ke9fo4oc8bp6ax4hj4n843u8t203112r01d01n03b03x00p0bu0000000jb4012601v39ud" +
  "b3kaom9zk9w89qra253w73oo3yr4h098q8ac3k56k562safn8309g9b6p8638ypb0j31gfxqfdqel6crp2nqcb5bxlc16cdvbrjbjqbaeax2atuar5aroaqv" +
  "af8a9i9zda369mb9if9ft22h2101ec2y638r2l78gi3p67ci5br3ic3o234n7tk0000db00000000h000zzzzzz0w11fw4u43032lpaogbxobiqatoaqcaku" +
  "aw94qb4is4sv5b3a2t94f4e97e86wvb648x3aacc0s9069stbun007fknf0ne83cem03zby2bkibo3c0sbegb6naxbajzagrae2aeladsa259wf9ma9q3998" +
  "95c92q03f0b30th2l32vo2hy83f3c36zf4yo3593az33c7pl00018f1ou1rc20azzzzzz13o1f842r28q1ox9x4b6barda2b9yz9tia4w3yy3rf41i4jr9bh" +
  "8d23mw6mv62r9yy85r9izb9f88t91gb3a0noej9dzad6pbd80cqawoaj4ampazead2a599vx9il9fd9co9d79ce90r8v18kw8oq87u83y81c00t00j02n1jp" +
  "1ua1df7212ap5y13xa23v29l1yt6np0000bn0e50n3zzzzzz0830my3ya2491le9snb1uamw9xu9ui9p1a0f3uh3my3x14fa97088l3if6ie612a6l81a9ej" +
  "b4z84c8wzayt1ygeyweexdmcbsv1kqbcbaysb2cbf1aspakwabk9y89v09sb9su9s19gf9ao90j94d8nh8jl8gz0zh0y10fi1zc29x1qv7ho2qc6do4cx2ji" +
  "2p82c872i00x06w0fzzzzzzz0e90y54cd2ic23ma6pbfxb0yabwa8la33aeh48j4114b44tc9l28mo3wi6wh6f4aoc8fc9slbj18if9b2bcw373g3dfjeequ" +
  "cxc2tdcgsc39c6ucjibx6bpdbg2b2qaziawsaxbawjakwaf5a50a8u9ry9o39lh28526o1k033t3ee2qv8m53uu7i65hf3o03tp3ab7zj001093zzzzzz0ud" +
  "1e84sg2yf2k1amtbw0bh2as0aooaj6aul4on4h44r759ga1592r4cl7ck6v8b4r8vfa8obz48yi9r5bsz3njgjtfzuf79dds39tcx8cjpcnaczycdmc5tbwh" +
  "bj5bfxbd8bdrbczb1cavlalgapaa8ea4ia1x2ok2n420g3k93uu37b92l4b97ym5xu44g4a53qq8fz07uzzzzzz0wu1gp4ux30w2miapabyhbjjauhar5alo" +
  "ax24r44jl4to5bxa3n9584f27f16xpb788xxab5c1l90z9tmbvg3q0gmag2bf9rdg93caczpcm6cprd2fcg3c8abyzblnbifbfpbg8bfgb3tay2anxarraav" +
  "a70a4e2r22pl22x3mq3xb39s9524dr81360b46x4cm3t88igzzzzzz15t1po53w39v2vhay8c7gbshb3fb04aumb615034sk52n5kvacl9e74o17o076nbg7" +
  "96vak4cak99ya2lc4f3yzgv9gbafipdp83l9d8ocv4cypdbecp2ch9c7xbulbrdboobp7boebcrb71awwb0qajuafyadc3002yj2bv3vp46a3iq9e14mp8a1" +
  "69a4fv4ll4268rf000zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz" +
  "zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz" +
  "zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz" +
  "zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz0003of1ue1jl9isarzad19nz9kn9f59qk3km3d33n645f8x57yq38k68j5r7" +
  "a427re94nav37uh8n4aoy32cfymfenem3csl2oncc2byic23cesbsgbknbbbaxzauras1askarsag5aafa09a439n89jc9gq23e21x1f92z339n2m48hf3q3" +
  "7df5co3j93oz35k7s300000s02h6k07t77e96p76lv6gd6rs0c40000gk0zc5yc4zy03839j31b7r94sm65v7wb4vp5oc7q63dxf5xelydtdbzw307bjcb5t" +
  "b9dbm2azqarxaila59a219zc9zv9z29ng9hp97k9be8ui8qm8o02ey2dh1pb30338w1v47op3dr6kq4ku2oc33x24s66m19d28f7t992h8nj7yh7v57pn812" +
  "13t0001g321m77m6981bs4it4al90k61w7f595l64z6xm8zg60hh4rgksfs8dyq5mrdi6d4nd88dkwcykcqrchgc44c0wby6bypbxxbmabgjb6eba8atcaph" +
  "amv51j4zt49p5925hu43o9nj5lt8jk6os4w55bt49b7dn0ic7eq8nx88z7jx7gl7b37mi1cz1581hn2056t35uo14244f3nr8585nc70l8r15qf6j28kw46g" +
  "ffsevte38c9r3sqbt7bfobj9bvxb9lb1sasgaf4abwa97a9qa8y9xb9rk9hf9l994d90h8xw37i35s2fo3iz3rr2dl7yk3vt6ul4zc3673lu2jb67i7uu942" +
  "8p38017wq7r882n24l1x22762pe7976at1sk4kt41881d63h7gq97666k6z79113mmelme1nd93bfl38waz2aliap3b1rafga7n9yb9kz9hr9f19fk9es935" +
  "8xf8n98r38a886c83q2nn2ly1vq2pd2xw1jr74f31v60f45a2c82rw1pd5q200003x07g00800013h16g1fi0v37de0ze0df0zx2qh3516xd2zg44f5xd1x2" +
  "2183xcbutkw7kc8jjohq6bh4h9mgw3gzohccgq0gi7g8wfvkfscfpmfq5fpdfdqf80exuf1oektegxeebavvau6a3uahpa9m91xdf0a88cb0aty9g69x88ff" +
  "88r0000cr13t2ej3eh3hh3qj2t08ml31u1gl2re3zp4c27k33us4qk65b2r42ql450d41m5fllgksvizecqbiiui5ai8vilkhz8hrfhi3h4rh1jgyugzdgyk" +
  "gmxgh7g72gawfu0fq4fnic53c3dbd2bqwbiuab5eo7bhgdk7c35apdb6g9on9hz01h0qz21p31o34n3dp2g787n2p113s2cg3kr3x374r3fk4b75q52c22bg" +
  "3pucp2lqgl6hkdxikfcbdi3whqchtxi6lhk9hcgh35gptgmlgjvgkegjmg7zg29fs3fvxff2fb6f8kbq4bofay3bbyb3v9w6e99b2id59bo7aafarh99o930" +
  "0301g72ai2dh2mj1mq7il1vo09x1ne2vp3865i32862oc3vy1k318j1eic01l1ekhfjovhvdbmbheuh1ah4vhhjgv7gnege3g0rfxjfutfvcfukfixfd7f31" +
  "f6veq0em4ejib12azda91amwaet974dk7adgcg7az59lda2g8km7ta11o1za22a2bc1c97f91l602z1k22sd3586p82px3wp5sa1lc1rq3ugbwpky3ke3jlj" +
  "hs2bizhbigxyh1jhe8grwgk3garfxffu7frhfs0fr8fflf9vezqf3jemoeiseg6axqaw1a5qajkabi93tdgvaa4ccvavt9i19z48ha8an0000520d208p79r" +
  "0mh0pp0c52l031e6w93544mm6kh23r2s34z2br7kslk8mjg2hmkbdhh60gshgw2h8qgmegelg5afryfoqfm0fmjflrfa4f4deu8ey2eh6edbeapas9aqja08" +
  "ae3a608ybdbda4mc7eaqc9ck9tm8bt85500008q0cq7l612l17d0kz2tu3ct7dx3mr5497242le39q5mrc2ml3zkk0jrghxzbowhhfh3vh7ghk5gxtgq0ggo" +
  "g3cg04fxefxxfx5fliffsf5nf9gesleopem3b3nb1yabnaphahf99qdmsag1cisb1q9nya518n78gk0000000l010t19n04d2kg33e7a23ns55972i2me3aq" +
  "5nr5wogthg9ifgxdng5iyd6wctdcwyd9mcnacfhc65bstbplbmwbnfbmnbb0b59av4ayyai2ae6abl4xp4w045v5595e13zu9c95hn88a6gp4rl57e3uu6gl" +
  "0bn0x61en1je0cv32q3dl7py3yt5gb7e62xf3lr5ys5p5grqg7rff6dlp5bfd55crlcv6d7vcljcdqc4ebr2bnubl5blobkvb98b3iatdax7agbacfa9t4q6" +
  "4oh3yc4xq56i3sb9ai5ah86i6cl4kt50h3w16k80020000110001ia1zj5ue23a3ks5in11w1q84395z8gw0gc0fjgdpz5lid9fcvvczgdc5cptci0c8obvc" +
  "bs4bpebpybp5bdib7saxnb1gaklagpae350a4yk48g57t5gl42f9es5k58as6j84u459x3xd6j46rr5tc00j42x3up8kp5m06z98pp5p36hq8jk6hghe8gu9" +
  "g1pe8763rdrnde4dhpdudd81d08cqxcdlcadc7nc86c7ebvrbq0bfvbjpb2tayyawc5ii5gt4qo5q15yu4kn9x062e8t171g5cc5s54fl71c09c0ej24u2je" +
  "6e92n344l62g1lq2a24n3b96kakjqliy1h4javhgnzgagge1gqpg4dfwkfn9f9xf6pf3zf4if3qes3emdec7eg1dz5dvadsoaa8a8j9i79w29nz8gactc9ml" +
  "bpda8b8uj9bl7ts7n402l16g1kz5c41ih2zw4xr0h40yq3anaasjc6is7hzmg659x2fplfc2ffmfsbf5zey6eouebie8ae5le64e5cdtpdnyddtdhnd0rcwv" +
  "cu99bu9a48jt8xo8pl7hwbuy8o7aqz99w7w48d76ve6oq00003b3c70001e834n04c0u82jl5kmgczft0f0gd6y56wcqfccvcggct4c6sbyzbpobccb94b6e" +
  "b6xb65auiaosaemaiga1l9xp9v34lo4jy3tu4rg4zw3ls8vs5347rs6144cy4st3fu4vg0ar4hr14s2jr4a714u1xh4428klhrhh7igeyelh86ve4xdrdduy" +
  "e7ndlbddid46cqucnmckwclfcknc90c3abt5bwybg3bc7b9l7ln7jx6tt78972c5sbaaa72096a7oo6a96r759p5711c700712x1q219o1pv2n77zsfy1fe2" +
  "elhcs07m2cbgbxxc1hce6brubk1bapaxdau5argarzar6afka9t9zoa3i9mm9iq9g470t6z468d6h368j53l8gt6067ct61o52k5v440g2cx2f71wy12m4yo" +
  "3gw3d3bt8guagabfhqdojbfid8acx1czucv7ctucrhcmrcjpcigcfrcgacfhc3vby4bnzbrtbaxb71b4fau9ask9uk9um9k58nea548is91588281797j7gp" +
  "1mu00b1wf0wy0br1eua3gj4bikchrsfya9pqfhqf47f7sfkgey4eqbeh0e3oe0gdxqdy9dxhdludg3d5yd9scswcp1cmf94i92s8ch8qc8i97akbn38gvaj4" +
  "9227ol85u6nl4q30nj2bc0n518rbgpjqyj6zieegl7b2zg4zftpfwifrvfqifo5fgzf3nf0fexpey8exgelteg3e5xe9rdswdp0dmeahrag19pqa3l9vi8nt" +
  "cn39u4bj3afb91u9j380u4n54981yx1pbd75ik5i06h7lfeectfey6emwepqel2ejpehcecme9ke9yejbem0el8e9le3vdtpdxjdgodcsda6c87c6hbeebhg" +
  "b89a7tcavajab6vach9v4aut92i3zx0ag2nla6jj7xinyhvdg1w9stflcf7tfbefo2f1qetxekle79e41e1ce1ve13dpgdjpd9kddecwicsmcq197l95v8fk" +
  "8tf8lc7dnbqp8jyamq95n7rv88y6r56kh0e5az6k0kjglio0gujalggdzg0gg40ggpfudfmkfd8ezwewoetzeuietpei3ecce27e61dp5dl9dina089yi987" +
  "9m29dz86acjc9clbfd9ya8ki91l7js5tld10kxvkdwjlchs4cnahbwh0mh3ggysgxggv3gqcgnagnpglqgmaglhg9ug44ftzfxsfgxfd1fafc22c0cba1bnw" +
  "bfta84eb4befd74bzlam5b3e9l564g0001151e626v00040k4g24pf4jl4tr52459o5in5ya6cv6sb6ts6w97bu79w7a27hv7tv8010cc0y71gk3863ir351" +
  "7yp3z77mj5lr3sd3y23qf8cp0000jn1cdfu03623lk3ux3p33z947m4f64o553s5id5xs5za61q6hc6fe6fj6nc6zd75jf8sf72d09ct1c9ich0747al17hp" +
  "8lybd5c5mci7aoi0000sefa12m331l3ay3543fa3nn3v64464jt4yd5dt5fb5hr5xd5vf5vk63d6fe6lkeosen3cgac92bpjbx16k7a126xp81zat6blnby8" +
  "a4j000ehh1ti2912ie2ck2mq2v332m3bm3r945t4l94mr4p754s52v5305at5mu5t0dw8dujbnqbghawyb4g5rn98i65579fa0mat2b5o9bzcnz0040fi0ow" +
  "0lb0t811l1951i41xr2cc2rs2t92vp3bb39d39i3hb3tc3zic2rc119u89n093h9az3y67f04bo5fy8748zl9c67ihc7gbtwbxhca5bntbg0b6patdaq5anf" +
  "anyan6abja5t9vn9zh9im9eq9c40000kh12u2ug3512rb8ct3lh78t5823en3kd3cp7yz00008d0h60co0l10sl11k1h71vs2b82cp2f62ur2st2sz30s3ct" +
  "3izbm7bkh9do96g8mx8uf3hm6yh3v44ze7qk8j18vn71x0000fc00007i0f10o113o1i81xo1z621m2h82fa2ff2n82z935fb8nb6y9058sx89e8gv3426kx" +
  "3hk4lu7d185i8i36qd0iz02q0b30im0rm1791lt21922r2572kt2iv2j02qt32u390bc8baj93q8wi8cy8kg37n6oi3l54pf7gm8928lo6ta0l60s50zp18c" +
  "1nz22j2hz2jh2lx31j2zl2zq37j3jk3pqboxbn79ge9968pn8x53od71741u5247ta8lr8yd6rc00007k0hy0xl1c61rm1t31vk2b529729d2h62t62zcb2l" +
  "b0v8u28mu83b8at2y06ev3bi4fs76y7zf8c16n20000a50ps14d1jt1la1nr23c21e21k29d2ld2rjausat28m98f17vi8302q767233p47z6z57rm8486ju" +
  "0000f10tl1911aj1cz1sl1qn1qs1yl2am2gsalgajr8cy85p7m67to2ff5xq2ud3yn6pu7ia7uw6ep0000d30sj0u00wh1cb1ae1aj1ic1ud20ja84a6f7zm" +
  "7sd78u7gc1z65ke2gz3la6ci74y7hk6aw0000em0g40ik0z60x80xd1561h71nfa4wa377we7p575m7d41m25h62dl3hy69a71q7ec6b600001h03y0nu0o4" +
  "0mg0tw16m1d9a27a0h7to7mg72x7af1bi5eg2al3f466k6z17bm6ea00002u0mi0ms0le0sk1601dpa2qa107u77mz73g7ay1bm5ez2b33fm6736zk7c56i5" +
  "0000jg0jp0ic0pi1531csa1xa087tf7m772n7a51ap5e72a73es66b6yr7bd6ir00002r06t0an0sn10c9qa9ol7hs7ak6r16yi0y952k1xy32x5uo6n56zq" +
  "6ck00005t03m0mw0ul9kk9iu7c174t6la6ss0sh4wu1s72x65ox6he6u067p0440000i80oh9af98p71w6uo6b56in0n34mp1id2n55es6796jv5up04l0h8" +
  "0ok9e89cj75q6yi6ez6mh0mg4qi1m22qx5im6b36no5zl00006u8xd8vn6ou6hm5y365l04q49n14n29u51q5u766t5mz0248th8rs6kz6dq5u761p00045r" +
  "10p25x4xv5qb62x5jf8qv8p66id6b55rl5z30004350y323b4v95np60b5gt0000hm2982jt2637rk3086nk4mt2te2z42rh7dq0fn27i2i324d7pu2yj6lv" +
  "4l42rp2xe2pr7c10000ap0rt5j10r74f22e713k0u61e25kr0000p05bt0ix47u26z1080oe1iw5ei0gy4sa0003oa1nf0l20821be4uz4zs0gu3vs1v007b" +
  "08608n4wf33u0001403vx4oe5104hi1zu0000a806o1ar3jj0002ry3kf3x03hf0vi1jl22t2yu09u0l23hh10n4nu3vh";
const SEA_DIST_INDEX = {};
SEA_DIST_IDS.forEach((id, i) => { SEA_DIST_INDEX[id] = i; });
export function seaDistanceKm(a, b) {
  if (a === b) return 0;
  let i = SEA_DIST_INDEX[a], j = SEA_DIST_INDEX[b];
  if (i === undefined || j === undefined) return null;
  if (i > j) { const t = i; i = j; j = t; }
  const n = SEA_DIST_IDS.length;
  const idx = i * n - i * (i + 1) / 2 + (j - i - 1);
  const s = SEA_DIST_PACKED.substr(idx * 3, 3);
  if (s === "zzz") return null;
  return parseInt(s, 36);
}
