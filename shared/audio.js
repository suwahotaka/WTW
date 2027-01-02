// タイピング地政学 共通JS（PC版・スマホ版共通）。単体HTMLから外出し（2026-12-29）。
// BGM（WebAudio合成）・母国防衛アラート・読み上げ（chibi-tts）・戦況アナウンス。
// 読み上げボタンの文言は window.WTW_TTS_LABEL_PREFIX で版ごとに指定する。
let audioCtx = null;
function ensureAudio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
function beep(freq, dur, type) {
  try {
    const ctx = ensureAudio();
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.16, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur);
  } catch (e) { /* 音が出なくても続行 */ }
}
// ---- BGM（WebAudioで生成するループ曲。外部音源なし）----
// 共通のテーマ旋律（短調: ラ・ド・ミ・ド・レ・ド・ラ・ソ／長調は明るく変奏）を
// ページごとに編成・テンポ・調を変えて演奏する。
// ページ切り替えでは曲を止めず、音量を下げて次の曲へつなぐ（クロスフェード）。
// ブラウザの自動再生制限のため、最初のクリック／キー入力後に再生を始める。
const BGM = {
  enabled: true, scene: 'title', started: false,
  timer: null, step: 0, nextTime: 0, master: null, noiseBuf: null,
};
// テーマ旋律のモチーフ（短調: ラ・ド・ミ／長調: ド・ミ・ソ）を各曲で変奏する。
// 旋律は4小節（8分音符32ステップ）の音程（ルートからの半音）。nullは休符。
// chords: 小節ごとのコード（midi、7th等を含む）。melodyRoot: 旋律のルート。
// lead: 旋律の楽器 / pad: コードの持続音 / arp: アルペジオ {inst, pattern(8ステップのコード音index), octave}
// staccato: 弦の刻み（staccatoPatternで刻むコード音indexを指定）
// bassLine: 8ステップのベース音（コードルートからの半音、nullは休符）。なければ bass 間隔で刻む
// drumPattern: {kick,snare,hat,clap,timpani} 鳴らすステップ(0-7)。なければ drum/clap の従来パターン
// harmony: 旋律に重ねる音程（半音）/ brassBeats: 低い金管を鳴らすステップ
const BGM_SONGS = {
  // タイトル（モード選択）: レガシー版 title（テンポ60、パッド＋ランダムベル）
  title: { tempo: 60, volume: 0.4, legacy: 'title' },
  // 通常モード入口: 採用曲ベル・ドライブ（2026-12-29候補C、テンポ128、Am→F→C→G）
  // ベルのまばらな旋律＋プラックの高速アルペジオ＋4つ打ち。電子的に速い
  'entrance-beginner': { tempo: 128, volume: 0.4, lead: 'bell',
    melodyRoot: 69,
    melody: [12,null,7,null,3,null,7,null, 8,null,12,null,15,null,12,null,
             15,null,12,null,7,null,3,null, 10,null,14,null,10,null,7,null],
    arp: { inst: 'pluck', pattern: [0,1,2,1,0,1,2,1], octave: 12 },
    bassLine: [0,0,null,0,7,null,0,null],
    drumPattern: { kick: [0,2,4,6], snare: [2,6], hat: [1,3,5,7] },
    chords: [[57,60,64],[53,57,60],[60,64,67],[55,59,62]] }, // Am F C G

  // 地政学モード入口: 採用曲3-C 弦オスティナート（テンポ88、Cm→Ab→Eb→G）
  // 弦の刻みが追い立てる。緊張感と推進力
  'entrance-geopolitics': { tempo: 88, volume: 0.4, lead: 'strings', harmony: 7,
    staccato: true, staccatoPattern: [0, 1, 2, 1, 0, 1, 2, 1], brassBeats: [0],
    melodyRoot: 72,
    melody: [0,null,3,0,7,null,3,null, 8,null,7,3,0,null,-4,null,
             3,null,7,10,7,null,3,null, 11,null,7,2,0,null,null,null],
    bassLine: [0,null,0,7,0,null,7,null],
    drumPattern: { kick: [0,4], hat: [0,2,4,6], timpani: [0,6] },
    chords: [[60,63,67],[56,60,63],[51,55,58],[55,59,62]] }, // Cm Ab Eb G

  // 通常モードチュートリアル: 採用曲候補B 世界を駆けるプラック
  // （2026-12-29、テンポ132、Dm→Bb→F→C）
  // プラックの高速旋律＋マリンバのアルペジオ＋駆けるベース。冒険が始まる疾走感
  'tutorial-beginner': { tempo: 132, volume: 0.4, lead: 'pluck',
    melodyRoot: 74,
    melody: [0,3,7,null,12,10,7,3, 8,null,3,0,-4,null,0,3,
             3,7,10,null,12,10,7,3, 10,null,5,2,5,7,9,null],
    arp: { inst: 'marimba', pattern: [0,1,2,1,0,1,2,1], octave: 12 },
    bassLine: [0,0,7,0,0,0,7,10],
    drumPattern: { kick: [0,2,4,6], snare: [2,6], hat: [1,3,5,7], clap: [6] },
    chords: [[62,65,69],[58,62,65],[53,57,60],[60,64,67]] }, // Dm Bb F C
  // 地政学モードチュートリアル: 落ち着いて聞ける。ピアノだけ、下降する
  // アルペジオ、長調寄りで穏やか（従来の tutorial のまま）
  tutorial: { tempo: 66, volume: 0.4, lead: 'piano', bass: 8, drum: 0,
    melodyRoot: 72,
    melody: [7,null,4,null,0,null,4,null, 5,null,4,null,2,null,null,null,
             7,null,4,null,0,null,-1,null, 0,null,null,null,null,null,null,null],
    arp: { inst: 'piano', pattern: [2,null,1,null,0,null,1,null], octave: 0 },
    chords: [[60,64,67],[57,60,64],[62,65,69],[55,59,62]] }, // C Am Dm G
  // CPU対戦の準備: そわそわする。プラックのシンコペーション＋小さな太鼓
  'cpu-setup': { tempo: 104, volume: 0.4, lead: 'pluck', staccato: true,
    staccatoPattern: [0,2,1,2,0,2,1,2],
    melodyRoot: 69,
    melody: [0,null,0,3,null,7,null,3, 5,null,5,3,null,0,null,null,
             0,null,0,3,null,10,null,7, 5,3,null,0,null,null,null,null],
    bassLine: [0,null,null,7,null,0,null,null],
    drumPattern: { kick: [0,4], hat: [2,6] },
    chords: [[62,65,69],[58,62,65],[53,57,60],[57,61,64]] }, // Dm Bb F A
  // 部屋ロビー: 採用曲6-B 弦楽四重奏（既存代替案サンプルから再現、Am→F→C→G）
  // 弦の旋律＋内声アルペジオ＋チェロ風ベース。待つ時間を穏やかに
  lobby: { tempo: 72, volume: 0.4, lead: 'strings', harmony: -5, pad: 'strings',
    melodyRoot: 69,
    melody: [0,null,3,null,7,null,3,null, 8,null,7,null,3,null,0,null,
             3,null,7,null,10,null,7,null, 10,null,7,null,5,null,3,null],
    arp: { inst: 'strings', pattern: [0,null,1,null,2,null,1,null], octave: 0 },
    bassLine: [0,null,null,null,7,null,null,null],
    chords: [[57,60,64],[53,57,60],[48,52,55],[55,59,62]] }, // Am F C G

  // 定期対戦の待機: カウントダウンの緊張。弦のオスティナート＋時計のようなハット
  'scheduled-wait': { tempo: 92, volume: 0.4, lead: 'strings', staccato: true,
    staccatoPattern: [0,0,1,1,2,2,1,1],
    melodyRoot: 69,
    melody: [0,null,0,null,3,null,3,null, 5,null,5,null,7,null,7,null,
             10,null,7,null,5,null,3,null, 0,null,null,null,0,null,null,null],
    bassLine: [0,null,0,null,0,null,7,null],
    drumPattern: { kick: [0,4], hat: [0,2,4,6] },
    chords: [[57,60,64],[55,59,62],[53,57,60],[52,56,59]] }, // Am G F E
  // 定期対戦の待機（開始30秒前）: 速く、太鼓の刻みを細かく、旋律は連打で焦らせる
  'scheduled-wait-final': { tempo: 118, volume: 0.4, lead: 'strings', staccato: true,
    staccatoPattern: [2,1,2,1,2,1,2,1], brassBeats: [0,4],
    melodyRoot: 69,
    melody: [0,0,3,3,7,7,3,3, 5,5,3,3,0,0,-2,-2,
             0,0,3,3,10,10,7,7, 5,3,0,-2,0,null,0,null],
    bassLine: [0,0,null,0,0,0,null,7],
    drumPattern: { kick: [0,2,4,6], hat: [0,1,2,3,4,5,6,7], snare: [4] },
    chords: [[57,60,64],[57,60,64],[53,57,60],[52,56,59]] }, // Am Am F E
  // 対戦中（通常）: レガシー版 normal（テンポ110）
  'play-beginner': { tempo: 110, volume: 0.4, legacy: 'normal' },
  // 対戦中（地政学）: レガシー版 normal（テンポ110、通常と共通）
  'play-geopolitics': { tempo: 110, volume: 0.4, legacy: 'normal' },
  // 残り30秒: レガシー版 hurry（テンポ160、残り30秒で切替）
  'play-final': { tempo: 160, volume: 0.4, legacy: 'hurry' },
  // 結果（勝利）: 採用曲12-B マーチ（既存代替案サンプルから再現、C→G→C→F）
  // 金管の行進旋律＋弦の刻み＋スネア。勝ちを祝う行進
  'result-win': { tempo: 120, volume: 0.4, lead: 'brass', harmony: -5,
    staccato: true, staccatoPattern: [0,1,2,1,0,1,2,1],
    melodyRoot: 72,
    melody: [0,null,4,null,7,null,4,null, 2,null,7,null,9,null,7,null,
             5,null,4,null,2,null,0,null, 4,null,7,null,11,null,12,null],
    bassLine: [0,null,7,null,0,null,7,null],
    drumPattern: { kick: [0,4], snare: [2,6], hat: [0,2,4,6], timpani: [0] },
    chords: [[60,64,67],[55,59,62],[60,64,67],[53,57,60]] }, // C G C F

  // 結果（敗北・引き分け）: 静かに。ピアノの下降旋律＋合唱パッドでテーマに戻る
  'result-lose': { tempo: 64, volume: 0.4, lead: 'piano', pad: 'choir', bass: 8, drum: 0,
    melodyRoot: 69,
    melody: [7,null,null,5,null,null,3,null, 0,null,null,-2,null,null,0,null,
             3,null,null,0,null,null,-5,null, 0,null,null,null,null,null,null,null],
    arp: { inst: 'bell', pattern: [null,null,null,1,null,null,null,null], octave: 12 },
    chords: [[57,60,64],[52,55,59],[53,57,60],[57,60,64]] }, // Am Em F Am
};
const midiFreq = m => 440 * Math.pow(2, (m - 69) / 12);
// 楽器らしい音の合成: piano=三角波＋倍音の減衰 / strings=のこぎり波＋ローパス＋緩い立ち上がり
// marimba=正弦波＋倍音の短い減衰 / brass=のこぎり波＋ローパス / bass=正弦波
// bell=正弦波＋非整数倍音の長い減衰 / pluck=三角波の短い減衰 / flute=正弦波＋弱い倍音
// choir=のこぎり波＋低いローパス＋緩い立ち上がり（合唱パッド）
function bgmNote(midi, time, dur, instrument, vol) {
  const ctx = audioCtx;
  const g = ctx.createGain();
  g.connect(BGM.master);
  const mk = (type, freq, gainScale, filterFreq) => {
    const o = ctx.createOscillator();
    o.type = type; o.frequency.value = freq;
    let node = o;
    if (filterFreq) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = filterFreq;
      o.connect(f); node = f;
    }
    const og = ctx.createGain(); og.gain.value = gainScale;
    node.connect(og); og.connect(g);
    o.start(time); o.stop(time + dur + 0.1);
    return o;
  };
  const freq = midiFreq(midi);
  let attack = 0.02;
  if (instrument === 'piano') { mk('triangle', freq, 1); mk('sine', freq * 2, 0.35); }
  else if (instrument === 'marimba') { mk('sine', freq, 1); mk('sine', freq * 4, 0.18); dur = Math.min(dur, 0.45); }
  else if (instrument === 'strings') { attack = Math.min(0.18, dur * 0.4); mk('sawtooth', freq, 0.5, 1400); mk('sawtooth', freq * 1.003, 0.35, 1200); }
  else if (instrument === 'brass') { attack = 0.05; mk('sawtooth', freq, 0.55, 1800); mk('square', freq, 0.12, 900); }
  else if (instrument === 'bell') { mk('sine', freq, 0.8); mk('sine', freq * 2.76, 0.3); mk('sine', freq * 5.4, 0.1); dur = Math.max(dur, 1.2); }
  else if (instrument === 'pluck') { mk('triangle', freq, 1); mk('sine', freq * 3, 0.25); dur = Math.min(dur, 0.35); }
  else if (instrument === 'flute') { attack = 0.08; mk('sine', freq, 0.9); mk('sine', freq * 2, 0.15); }
  else if (instrument === 'choir') { attack = Math.min(0.4, dur * 0.5); mk('sawtooth', freq, 0.35, 800); mk('sawtooth', freq * 1.005, 0.25, 700); }
  else { mk('sine', freq, 1); mk('triangle', freq, 0.4); } // bass
  g.gain.setValueAtTime(0.0001, time);
  g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), time + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
}
// 太鼓・手拍子: ノイズと正弦波のピッチ落下で合成する
function bgmDrum(kind, time, vol) {
  const ctx = audioCtx;
  if (kind === 'timpani') {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(110, time);
    o.frequency.exponentialRampToValueAtTime(55, time + 0.35);
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.5);
    o.connect(g); g.connect(BGM.master);
    o.start(time); o.stop(time + 0.55);
    return;
  }
  if (kind === 'kick') {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(140, time);
    o.frequency.exponentialRampToValueAtTime(45, time + 0.14);
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
    o.connect(g); g.connect(BGM.master);
    o.start(time); o.stop(time + 0.22);
    return;
  }
  if (!BGM.noiseBuf) {
    BGM.noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
    const data = BGM.noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource(); src.buffer = BGM.noiseBuf;
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  if (kind === 'hat') { f.type = 'highpass'; f.frequency.value = 7000; }
  else if (kind === 'snare') { f.type = 'bandpass'; f.frequency.value = 3000; f.Q.value = 0.6; }
  else { f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.8; } // clap
  const dur = kind === 'hat' ? 0.05 : (kind === 'snare' ? 0.12 : 0.16);
  g.gain.setValueAtTime(vol, time);
  g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
  src.connect(f); f.connect(g); g.connect(BGM.master);
  src.start(time); src.stop(time + dur + 0.02);
}

// ---- レガシー版（旧・世界タイピング戦争 v2.4）BGM ----
// 出典: v2.4から無変更で引き継がれた v2.5試作単一HTML
// (~/workspace/proactivity/wtp-improved/WTW-v2.5-prototype-single.html) の SoundFX。
// title=テンポ60のパッド＋ランダムベル / normal=テンポ110の4つ打ち＋裏打ちベース＋
// コード刻み＋アルペジオ / hurry=テンポ160の高速ドラム＋半音ベース＋警告音シーケンス。
// 16分音符刻み・周波数・楽器・ゲイン比はレガシー版どおり。出力はBGM.master（音量0.4）を
// 通す。ゲインは5倍して渡すため、音量0.2時代（レガシー版の絶対値）の2倍になる。
function bgmLegacyPad(time, freqs, dur) {
  const ctx = audioCtx, g = ctx.createGain();
  g.connect(BGM.master);
  g.gain.setValueAtTime(0, time);
  g.gain.linearRampToValueAtTime(0.1 * 5, time + 1);
  g.gain.exponentialRampToValueAtTime(0.001 * 5, time + dur);
  freqs.forEach(f => {
    const o = ctx.createOscillator();
    o.type = 'sawtooth'; o.frequency.value = f;
    o.connect(g); o.start(time); o.stop(time + dur);
  });
}
function bgmLegacyKick(time) {
  const ctx = audioCtx, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(150, time);
  o.frequency.exponentialRampToValueAtTime(0.01, time + 0.5);
  g.gain.setValueAtTime(0.3 * 5, time);
  g.gain.exponentialRampToValueAtTime(0.001 * 5, time + 0.5);
  o.connect(g); g.connect(BGM.master);
  o.start(time); o.stop(time + 0.5);
}
function bgmLegacyBass(time, freq) {
  const ctx = audioCtx, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'square'; o.frequency.setValueAtTime(freq, time);
  g.gain.setValueAtTime(0.1 * 5, time);
  g.gain.exponentialRampToValueAtTime(0.001 * 5, time + 0.3);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 600;
  o.connect(filter); filter.connect(g); g.connect(BGM.master);
  o.start(time); o.stop(time + 0.3);
}
function bgmLegacyChord(time, freqs, dur) {
  const ctx = audioCtx, g = ctx.createGain();
  g.gain.setValueAtTime(0.05 * 5, time);
  g.gain.exponentialRampToValueAtTime(0.001 * 5, time + dur);
  g.connect(BGM.master);
  freqs.forEach(f => {
    const o = ctx.createOscillator();
    o.type = 'triangle'; o.frequency.value = f;
    o.connect(g); o.start(time); o.stop(time + dur);
  });
}
function bgmLegacyLead(time, freq, type) {
  const ctx = audioCtx, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, time);
  g.gain.setValueAtTime(0.05 * 5, time);
  g.gain.exponentialRampToValueAtTime(0.001 * 5, time + 0.2);
  o.connect(g); g.connect(BGM.master);
  o.start(time); o.stop(time + 0.2);
}
function bgmLegacyBell(time, freq) {
  const ctx = audioCtx, g = ctx.createGain();
  const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
  const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 2.5;
  g.gain.setValueAtTime(0, time);
  g.gain.linearRampToValueAtTime(0.1 * 5, time + 0.05);
  g.gain.exponentialRampToValueAtTime(0.001 * 5, time + 1.5);
  o.connect(g); o2.connect(g); g.connect(BGM.master);
  o.start(time); o2.start(time); o.stop(time + 1.5); o2.stop(time + 1.5);
}
function bgmLegacyNoise(time) {
  const ctx = audioCtx;
  if (!BGM.noiseBuf) {
    BGM.noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
    const data = BGM.noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource(); src.buffer = BGM.noiseBuf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass'; filter.frequency.value = 5000;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.05 * 5, time);
  g.gain.exponentialRampToValueAtTime(0.001 * 5, time + 0.05);
  src.connect(filter); filter.connect(g); g.connect(BGM.master);
  src.start(time); src.stop(time + 0.1);
}
// レガシー版 playBeat と同じ演奏（beatは16分音符の通し番号）
function bgmLegacyBeat(time, beat, type) {
  const bar16 = beat % 16;
  const bar32 = beat % 32;
  if (type === 'title') {
    if (bar32 === 0) bgmLegacyPad(time, [110, 164.8, 196], 4); // Am7
    if (bar32 === 16) bgmLegacyPad(time, [87.3, 130.8, 174.6], 4); // Fmaj7
    if (Math.random() < 0.2) {
      const notes = [523, 659, 784, 1046];
      bgmLegacyBell(time, notes[Math.floor(Math.random() * notes.length)]);
    }
  } else if (type === 'normal') {
    if (bar16 % 4 === 0) bgmLegacyKick(time);
    const bassNote = (bar32 < 16) ? 110 : 146.8; // A -> D
    if (bar16 === 2 || bar16 === 10 || bar16 === 14) bgmLegacyBass(time, bassNote);
    if (bar16 % 2 === 0) {
      const chord = (bar32 < 16) ? [440, 523, 659] : [587, 739, 880]; // Am -> D
      bgmLegacyChord(time, chord, 0.1);
    }
    const arp = [523, 659, 784, 880];
    if (beat % 2 === 0) bgmLegacyLead(time, arp[(beat / 2) % 4]);
  } else if (type === 'hurry') {
    if (bar16 % 2 === 0) bgmLegacyKick(time);
    if (bar16 % 2 !== 0) bgmLegacyNoise(time);
    const pNotes = [110, 116, 110, 103]; // A -> Bb -> A -> G#
    if (bar16 % 4 === 0) bgmLegacyBass(time, pNotes[Math.floor(bar16 / 4)]);
    if (bar16 % 2 === 0) bgmLegacyLead(time, (beat % 8 === 0) ? 880 : 830, 'sawtooth');
  }
}
function bgmScheduleLegacy(song) {
  const stepDur = 60 / song.tempo / 4; // 16分音符（レガシー版どおり）
  if (BGM.nextTime < audioCtx.currentTime) BGM.nextTime = audioCtx.currentTime + 0.05;
  while (BGM.nextTime < audioCtx.currentTime + 0.35) {
    bgmLegacyBeat(BGM.nextTime, BGM.step, song.legacy);
    BGM.step++;
    BGM.nextTime += stepDur;
  }
}
function bgmSchedule() {
  const song = BGM_SONGS[BGM.scene];
  if (!song || !audioCtx) return;
  if (song.legacy) { bgmScheduleLegacy(song); return; }
  const stepDur = 60 / song.tempo / 2; // 8分音符
  if (BGM.nextTime < audioCtx.currentTime) BGM.nextTime = audioCtx.currentTime + 0.05;
  while (BGM.nextTime < audioCtx.currentTime + 0.35) {
    const bar = Math.floor(BGM.step / 8) % song.chords.length;
    const beat = BGM.step % 8;
    const chord = song.chords[bar];
    const tr = song.transpose || 0;
    const t = BGM.nextTime;
    // 旋律（曲ごとの4小節パターン。ファンファーレは後半ピアノで演奏）
    const mel = song.melody[BGM.step % song.melody.length];
    if (mel !== null && mel !== undefined) {
      const inst = (song.fanfare && bar >= 2) ? 'piano' : song.lead;
      bgmNote(song.melodyRoot + mel + tr, t, stepDur * 1.9, inst, 0.42);
      if (song.harmony) bgmNote(song.melodyRoot + mel + song.harmony + tr, t, stepDur * 1.9, inst, 0.16);
    }
    // 持続音（パッド）: 小節頭にコード全体を長く
    if (song.pad && beat === 0) {
      chord.forEach(n => bgmNote(n - 12 + tr, t, stepDur * 8, song.pad, 0.16));
    }
    // アルペジオ: コードトーンをパターンで拾う
    if (song.arp) {
      const ai = song.arp.pattern[beat];
      if (ai !== null && ai !== undefined && chord[ai] !== undefined) {
        bgmNote(chord[ai] + (song.arp.octave || 0) + tr, t, stepDur * 1.9, song.arp.inst, 0.20);
      }
    }
    // 弦の刻み: コードトーンを8分音符で刻む
    if (song.staccato) {
      const pat = song.staccatoPattern || [0, 1, 2, 1, 0, 1, 2, 1];
      const arpIdx = Math.min(pat[beat], chord.length - 1);
      bgmNote(chord[arpIdx] + tr, t, stepDur * 0.9, 'strings', 0.20);
    }
    // 低い金管: 指定ステップにルート
    const brassBeats = song.brassBeats || (song.brass ? [0, 4] : null);
    if (brassBeats && brassBeats.includes(beat)) {
      bgmNote(chord[0] - 12 + tr, t, stepDur * 3.2, 'brass', 0.30);
    }
    // ベース: bassLine（8ステップ）優先、なければ間隔で刻む
    if (song.bassLine) {
      const b = song.bassLine[beat];
      if (b !== null && b !== undefined) {
        bgmNote(chord[0] - 24 + b + tr, t, stepDur * 1.8, 'bass', 0.5);
      }
    } else if (song.bass && beat % song.bass === 0) {
      const fifth = (beat % 8 === 4 && song.bass <= 4) ? 7 : 0;
      bgmNote(chord[0] - 24 + fifth + tr, t, stepDur * Math.min(song.bass, 4) * 0.95, 'bass', 0.5);
    }
    // 太鼓・手拍子: drumPattern優先、なければ従来パターン
    if (song.drumPattern) {
      const dp = song.drumPattern;
      if (dp.kick && dp.kick.includes(beat)) bgmDrum('kick', t, 0.55);
      if (dp.snare && dp.snare.includes(beat)) bgmDrum('snare', t, 0.28);
      if (dp.hat && dp.hat.includes(beat)) bgmDrum('hat', t, 0.14);
      if (dp.clap && dp.clap.includes(beat)) bgmDrum('clap', t, 0.22);
      if (dp.timpani && dp.timpani.includes(beat)) bgmDrum('timpani', t, 0.6);
    } else {
      if (song.drum === 1 && (beat === 0 || beat === 4)) bgmDrum('kick', t, 0.5);
      if (song.drum === 2) {
        if (beat % 2 === 0) bgmDrum('kick', t, 0.55);
        if (beat === 2 || beat === 6) bgmDrum('hat', t, 0.16);
      }
      if (song.drum === 3) {
        if (beat % 2 === 0) bgmDrum('kick', t, 0.65);
        bgmDrum('hat', t, beat % 2 ? 0.10 : 0.18);
      }
      if (song.clap && (beat === 2 || beat === 6)) bgmDrum('clap', t, 0.22);
    }
    BGM.step++;
    BGM.nextTime += stepDur;
  }
}
function bgmStart() {
  if (!BGM.enabled || BGM.timer) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  if (!BGM.master) {
    BGM.master = ctx.createGain();
    BGM.master.gain.value = 0;
    BGM.master.connect(ctx.destination);
  }
  const song = BGM_SONGS[BGM.scene];
  if (!song) return;
  BGM.master.gain.setTargetAtTime(song.volume, ctx.currentTime, 0.25);
  BGM.nextTime = Math.max(BGM.nextTime, ctx.currentTime + 0.05);
  BGM.started = true;
  BGM.timer = setInterval(bgmSchedule, 120);
  bgmSchedule();
}
function bgmStop() {
  if (BGM.timer) { clearInterval(BGM.timer); BGM.timer = null; }
  if (BGM.master && audioCtx) BGM.master.gain.setTargetAtTime(0, audioCtx.currentTime, 0.08);
}
function bgmSetScene(scene) {
  if (!BGM_SONGS[scene]) return;
  const changed = BGM.scene !== scene;
  BGM.scene = scene;
  if (changed && BGM_SONGS[scene].legacy) BGM.step = 0; // レガシー版は曲頭から
  document.documentElement.dataset.bgmScene = scene;
  if (!BGM.started || !BGM.enabled) return;
  if (!BGM.timer) { bgmStart(); return; }
  if (!changed || !audioCtx || !BGM.master) return;
  // 曲を止めず、音量を下げて次の曲へつなぐ（クロスフェード）。
  // スケジューラとステップは継続するのでテーマ旋律の流れは途切れない。
  const song = BGM_SONGS[scene];
  const now = audioCtx.currentTime;
  BGM.master.gain.cancelScheduledValues(now);
  BGM.master.gain.setTargetAtTime(song.volume * 0.35, now, 0.12);
  BGM.master.gain.setTargetAtTime(song.volume, now + 0.35, 0.25);
}
function bgmToggle() {
  BGM.enabled = !BGM.enabled;
  if (BGM.enabled) { BGM.started = true; bgmStart(); } else { bgmStop(); }
  bgmSyncButtons();
}
function bgmSyncButtons() {
  const label = 'BGM: ' + (BGM.enabled ? 'ON' : 'OFF');
  ['btn-bgm', 'btn-bgm-setup', 'btn-bgm-collection'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = label;
  });
}
// 最初のユーザー操作でBGM開始（自動再生制限対策）
function bgmFirstInteraction() {
  if (!BGM.started) { BGM.started = true; bgmStart(); }
  ttsEnsureLoad(); // 読み上げ資産も最初の操作後にバックグラウンドで読み込む
}
document.addEventListener('pointerdown', bgmFirstInteraction);
document.addEventListener('keydown', bgmFirstInteraction);
document.documentElement.dataset.bgmScene = BGM.scene;
const sfx = {
  key: () => beep(880, 0.05),
  error: () => beep(160, 0.15, 'square'),
  capture: () => { beep(660, 0.12); setTimeout(() => beep(990, 0.18), 90); },
  lose: () => { beep(392, 0.2, 'triangle'); setTimeout(() => beep(262, 0.35, 'triangle'), 160); },
  warn: () => { beep(1175, 0.12, 'square'); setTimeout(() => beep(1175, 0.12, 'square'), 160); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.25), i * 140)),
  // 攻撃効果音（コレクション戦で1単語打ち終えたとき）: 砲撃の「ドン」。
  // ノイズの破裂音＋低い正弦波のピッチ落下。弱点ヒット時は強め・長め。
  attack: (strong) => {
    try {
      const ctx = ensureAudio();
      if (!ctx) return;
      const t = ctx.currentTime;
      const dur = strong ? 0.42 : 0.28;
      const vol = strong ? 0.5 : 0.34;
      // 破裂音（ノイズ＋ローパス）
      const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      }
      const src = ctx.createBufferSource(); src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(strong ? 2600 : 1800, t);
      f.frequency.exponentialRampToValueAtTime(220, t + dur);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(vol, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(f); f.connect(ng); ng.connect(ctx.destination);
      src.start(t);
      // 低い衝撃音
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(strong ? 190 : 160, t);
      o.frequency.exponentialRampToValueAtTime(48, t + dur);
      og.gain.setValueAtTime(vol, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(og); og.connect(ctx.destination);
      o.start(t); o.stop(t + dur + 0.05);
    } catch (e) { /* 音が出なくても続行 */ }
  },
};
// 母国攻撃アラート音: A案の2音サイレン（880Hz/660Hzを交互に3回、ゲイン0.5）。効果音なので
// BGM OFF・読み上げOFFでも鳴る。攻撃開始時と攻撃者が増えたときだけ鳴らし、
// 攻撃が続いている間は鳴らし続けない。防衛成功・母国陥落・攻撃終了で止まる。
const HOMELAND_ALERT = { playing: false, timers: [], nodes: [] };
function homelandAlertStop() {
  HOMELAND_ALERT.timers.forEach(t => clearTimeout(t));
  HOMELAND_ALERT.timers = [];
  HOMELAND_ALERT.nodes.forEach(n => { try { n.stop(); } catch (e) { /* 停止済み */ } });
  HOMELAND_ALERT.nodes = [];
  HOMELAND_ALERT.playing = false;
  document.documentElement.dataset.homelandAlert = 'off';
}
function homelandAlertPlay() {
  homelandAlertStop();
  HOMELAND_ALERT.playing = true;
  document.documentElement.dataset.homelandAlert = 'on';
  try {
    const ctx = ensureAudio();
    // 音が出せない環境でも状態は再生中として扱い、下のタイマーで止める
    // 2音（880Hz→660Hz）を3回繰り返す。ゲイン0.5（BGM音量0.4とは別）
    for (let i = 0; ctx && i < 3; i++) {
      [880, 660].forEach((freq, j) => {
        const t = ctx.currentTime + i * 0.36 + j * 0.18;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'square'; o.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.5, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.2);
        HOMELAND_ALERT.nodes.push(o);
      });
    }
  } catch (e) { /* 音が出なくても続行 */ }
  HOMELAND_ALERT.timers.push(setTimeout(homelandAlertStop, 1200));
}
sfx.homelandAlert = homelandAlertPlay;

// ---- 戦況読み上げ（chibi-tts、遅延読み込み＋Web Speechフォールバック）----
// 資産は本体HTMLと同じ場所の chibi/ 配下に配置する想定（運営側でHTMLと一緒に配置）。
// 読み上げONでも、最初のユーザー操作後にバックグラウンドで読み込む（ゲーム開始をブロックしない）。
// 資産が無い環境（file://等）では speechSynthesis にフォールバックする。
const TTS = {
  enabled: true, voice: 'yamato', speed: 1.15,
  status: 'idle', // idle | loading | ready | fallback
  worker: null, queue: [], speaking: false, seq: 0,
  pending: new Map(), currentSource: null, currentUtterance: null,
  lastByKey: {}, loadPromise: null,
};
const TTS_ASSET_BASE = (() => {
  try { return new URL('chibi/', location.href).href; }
  catch (e) { return 'chibi/'; }
})();
function ttsSyncButtons() {
  const label = (window.WTW_TTS_LABEL_PREFIX || '読み: ') + (TTS.enabled ? 'ON' : 'OFF');
  ['btn-tts', 'btn-tts-setup', 'btn-tts-collection'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = label;
  });
}
function ttsStopCurrent() {
  if (TTS.currentSource) { try { TTS.currentSource.stop(); } catch (e) {} TTS.currentSource = null; }
  if (window.speechSynthesis) { try { speechSynthesis.cancel(); } catch (e) {} }
  TTS.currentUtterance = null;
}
function ttsToggle() {
  TTS.enabled = !TTS.enabled;
  if (!TTS.enabled) { TTS.queue = []; ttsStopCurrent(); TTS.speaking = false; }
  else { ttsEnsureLoad(); }
  ttsSyncButtons();
}
async function ttsFetch(path, asText) {
  const res = await fetch(TTS_ASSET_BASE + path);
  if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + path);
  return asText ? res.text() : res.arrayBuffer();
}
function ttsEnsureLoad() {
  if (!TTS.enabled || TTS.status === 'ready' || TTS.status === 'loading' || TTS.status === 'fallback') {
    return TTS.loadPromise;
  }
  TTS.status = 'loading';
  TTS.loadPromise = (async () => {
    try {
      const [workerSrc, ttsWasm, yomiWasm, ttsModel, yomiModel, words] = await Promise.all([
        ttsFetch('chibi-worker-bundle.js', true),
        ttsFetch('chibi_tts_bg.wasm'), ttsFetch('chibi_yomi_bg.wasm'),
        ttsFetch('chibi-tts-int4.gguf'), ttsFetch('chibi-yomi-int4.gguf'),
        ttsFetch('words.tsv', true),
      ]);
      const workerUrl = URL.createObjectURL(new Blob([workerSrc], { type: 'text/javascript' }));
      const worker = new Worker(workerUrl);
      TTS.worker = worker;
      await new Promise((resolve, reject) => {
        const onMessage = ev => {
          const msg = ev.data || {};
          if (msg.type === 'ready') { worker.removeEventListener('message', onMessage); resolve(msg); }
          else if (msg.type === 'error' && msg.init) {
            worker.removeEventListener('message', onMessage);
            reject(new Error(msg.message || 'chibi-tts初期化エラー'));
          }
        };
        worker.addEventListener('message', onMessage);
        worker.addEventListener('error', e => reject(new Error(e.message || 'chibi-tts workerエラー')), { once: true });
        worker.postMessage({
          type: 'init',
          ttsWasm: new Uint8Array(ttsWasm), yomiWasm: new Uint8Array(yomiWasm),
          ttsModel: new Uint8Array(ttsModel), yomiModel: new Uint8Array(yomiModel),
          words,
        });
      });
      worker.addEventListener('message', ev => {
        const msg = ev.data || {};
        const pending = TTS.pending.get(msg.id);
        if (!pending) return;
        TTS.pending.delete(msg.id);
        if (msg.type === 'audio') pending.resolve(msg);
        else pending.reject(new Error(msg.message || '合成エラー'));
      });
      TTS.status = 'ready';
    } catch (e) {
      // 資産が無い・読めない環境ではWeb Speech APIにフォールバック
      TTS.status = 'fallback';
      if (TTS.worker) { try { TTS.worker.terminate(); } catch (err) {} TTS.worker = null; }
    }
    ttsProcessQueue();
  })();
  return TTS.loadPromise;
}
// 読み上げをキューに入れる。opts: {priority, key, minIntervalMs}
// 読み上げ用に記号を読める言葉へ置換する（画面表示はそのまま）
function ttsText(text) {
  return String(text)
    // 分数（4/16等）は読み間違えるため、達成率のパーセントで読む
    .replace(/リムランド\s*(\d+)\/(\d+)/g,
      (m, n, total) => `リムランドを${Math.round(Number(n) / Number(total) * 100)}％達成しました`)
    // 「GPシェア」は実況で聞き取りづらいため、読み上げでは「リムランドシェア」と読む
    // （画面表示の「リムランドGPシェア」「GPシェア」はそのまま）
    .replace(/リムランドGPシェア/g, 'リムランドシェア')
    .replace(/GPシェア/g, 'リムランドシェア')
    // 「世界島」は「せかいとう」と読む（画面表示はそのまま）
    .replace(/世界島/g, 'せかいとう')
    // 「入り方」は「はいりかた」、「縁」は「ふち」と読む（画面表示はそのまま）
    .replace(/入り方/g, 'はいりかた')
    .replace(/縁/g, 'ふち')
    .replace(/★/g, '星')
    .replace(/⚓/g, '')
    .replace(/●/g, '')
    .replace(/／/g, '、');
}
function narrate(text, opts) {
  if (!TTS.enabled || !text) return;
  text = ttsText(text);
  opts = opts || {};
  const now = Date.now();
  if (opts.key && opts.minIntervalMs &&
      now - (TTS.lastByKey[opts.key] || 0) < opts.minIntervalMs) return;
  if (opts.key) TTS.lastByKey[opts.key] = now;
  if (opts.priority) { TTS.queue = []; }
  else if (TTS.queue.length >= 2) return; // 溜まりすぎたら間引く
  TTS.queue.push({ text, at: now, priority: !!opts.priority });
  ttsEnsureLoad();
  ttsProcessQueue();
}
async function ttsProcessQueue() {
  if (TTS.speaking || !TTS.enabled) return;
  const item = TTS.queue[0];
  if (!item) return;
  if (TTS.status === 'loading' && Date.now() - item.at < 8000) return; // 準備待ち（古くなったら落とす）
  TTS.queue.shift();
  if (Date.now() - item.at > 12000 && !item.priority) { ttsProcessQueue(); return; }
  TTS.speaking = true;
  try {
    if (TTS.status === 'ready' && TTS.worker) await ttsSpeakChibi(item.text);
    else await ttsSpeakFallback(item.text);
  } catch (e) {
    try { await ttsSpeakFallback(item.text); } catch (err) { /* 読み上げ失敗は無視 */ }
  }
  TTS.speaking = false;
  ttsProcessQueue();
}
function ttsSpeakChibi(text) {
  return new Promise((resolve, reject) => {
    const id = ++TTS.seq;
    TTS.pending.set(id, {
      resolve: msg => {
        try {
          const ctx = ensureAudio();
          if (!ctx) { resolve(); return; }
          const audio = new Float32Array(msg.audio);
          const buffer = ctx.createBuffer(1, audio.length, msg.sampleRate);
          buffer.copyToChannel(audio, 0);
          const src = ctx.createBufferSource();
          src.buffer = buffer;
          const gain = ctx.createGain();
          gain.gain.value = 1.0;
          src.connect(gain).connect(ctx.destination);
          TTS.currentSource = src;
          src.onended = () => { if (TTS.currentSource === src) TTS.currentSource = null; resolve(); };
          src.start();
        } catch (e) { reject(e); }
      },
      reject,
    });
    TTS.worker.postMessage({ type: 'speak', id, text, voice: TTS.voice, speed: TTS.speed });
    setTimeout(() => {
      if (TTS.pending.has(id)) { TTS.pending.delete(id); reject(new Error('chibi-tts合成タイムアウト')); }
    }, 15000);
  });
}
function ttsSpeakFallback(text) {
  return new Promise(resolve => {
    if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') { resolve(); return; }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ja-JP';
    u.rate = 1.1;
    TTS.currentUtterance = u;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    speechSynthesis.speak(u);
    setTimeout(resolve, 10000); // onendが来ない環境向けの保険
  });
}
// ---- 勢力表示・戦況アナウンスの共通ヘルパー ----
const factionLabel = f => f === 'sea' ? 'シーパワー' : 'ランドパワー';
// 表示名: 人間プレイヤーは「名前（開始国名）」と併記する（「あなた」だけでは国名が分からないため）。
// CPUは既に開始国名が名前なのでそのまま。オンラインの人間も同じ形に揃える。
function startCountryName(player) {
  return player && byId[player.startCountry] ? byId[player.startCountry].name : (player ? player.name : '');
}
function displayName(player) {
  if (!player) return '';
  const country = startCountryName(player);
  if (player.isCpu || !country || player.name === country ||
      player.name.includes(`（${country}）`)) return player.name;
  return `${player.name}（${country}）`;
}
// 脱落文言は国名で表示・読み上げする（例:「日本が滅亡しました。」）
function eliminatedText(player) {
  return `${startCountryName(player)}が滅亡しました。`;
}
function showSpectate() {
  const el = $('spectate');
  el.textContent = `${eliminatedText(me())}結果が出るまで観戦中です`;
  el.classList.remove('hidden');
}
function factionSummaryLine(state) {
  if (state.mode === 'beginner') {
    const top = beginnerTopPlayers(state);
    return top.length === 1
      ? `1位 ${displayName(top[0])} 国力${playerGp(state, top[0])}`
      : `1位タイ ${top.map(pl => displayName(pl)).join('・')}`;
  }
  return `リムランドGP${factionKeyGp(state, 'sea')}（${keySharePctText(state, 'sea')}）${starsText(factionHoldingCount(state, 'sea', state.durationMin))}` +
    ` 対 リムランドGP${factionKeyGp(state, 'land')}（${keySharePctText(state, 'land')}）${starsText(factionHoldingCount(state, 'land', state.durationMin))}`;
}
function narrateAdvantage() {
  if (!G || !G.playing) return;
  if (G.mode === 'beginner') {
    // 通常モードは陣営の優勢ではなく、個人1位の交代を読み上げる
    const top = beginnerTopPlayers(G);
    const leader = top.length === 1 ? top[0] : null;
    if (G.leaderId === undefined) { G.leaderId = leader ? leader.id : null; return; }
    if (leader && leader.id !== G.leaderId) {
      G.leaderId = leader.id;
      narrate(`${displayName(leader)}が1位になりました。国力は${playerGp(G, leader)}です。`,
        { key: 'leader', minIntervalMs: 15000 });
    } else if (leader) {
      G.leaderId = leader.id;
    }
    return;
  }
  const diff = factionMetric(G, 'sea') - factionMetric(G, 'land');
  const sign = diff > 0 ? 1 : diff < 0 ? -1 : 0;
  if (G.advantageSign === undefined) { G.advantageSign = sign; return; }
  if (sign !== 0 && sign !== G.advantageSign) {
    G.advantageSign = sign;
    narrate(`${factionLabel(sign > 0 ? 'sea' : 'land')}が優勢になりました。` +
      `リムランドGPシェアはシーパワー${keySharePctText(G, 'sea')}、ランドパワー${keySharePctText(G, 'land')}です。`,
      { key: 'advantage', minIntervalMs: 15000 });
  } else if (sign !== 0) {
    G.advantageSign = sign;
  }
}
function narrateCapture(capturer, countryId, prevOwner) {
  if (!G || !capturer) return;
  const country = byId[countryId];
  if (!country) return;
  const isKey = isRimland(countryId);
  if (prevOwner === G.myId && capturer.id !== G.myId) {
    narrate(`${country.name}を奪われました。`, { priority: true, key: 'lost', minIntervalMs: 4000 });
  } else if (isKey && capturer.id === G.myId) {
    narrate(`リムランドの${country.name}を制圧しました。`, { key: 'key-mine', minIntervalMs: 3000 });
  } else if (isKey) {
    narrate(`${factionLabel(capturer.faction)}がリムランドの${country.name}を制圧しました。`,
      { key: 'key-' + capturer.faction, minIntervalMs: 5000 });
  }
  narrateAdvantage();
}
function narrateTimeLeft() {
  if (!G || !G.playing) return;
  if (!G.announced60 && G.timeLeft <= 60 && G.timeLeft > 55) {
    G.announced60 = true;
    narrate('残り1分です。', { priority: true });
  }
  if (!G.announced30 && G.timeLeft <= 30 && G.timeLeft > 25) {
    G.announced30 = true;
    narrate('残り30秒です。', { priority: true });
  }
  if (G.timeLeft <= 30 && !G.tutorial) bgmSetScene('play-final');
}

