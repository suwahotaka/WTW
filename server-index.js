// 世界タイピング戦争(WTW) 部屋サーバー
// Cloudflare Workers + Durable Objects（無料枠前提）
// 仕様: ~/workspace/goals/wtw/files/WTW-multiplayer-spec-v2.0.md（勝敗は勢力単位、リムランド要衝20カ国のGPシェアを競う。海路隣接133組＋シーパワー長距離遠征＋攻撃矢印配信＋定期試合）
// プロトコル詳細: ../PROTOCOL.md
import { COUNTRIES, START_COUNTRIES, START_COUNTRY_NAMES, START_COUNTRY_GP, RIMLAND, KEYPOINT_GP, KEYPOINT_TOTAL_GP, COUNTRY_GP, seaDistanceKm } from "./countries.js";

const ALLOWED_ORIGINS = [
  "https://geopoliticaltyping.blogspot.com",
  "https://worldtypingwar.blogspot.com",
  "https://suwahotaka.github.io",
];
const MAX_PLAYERS = 10;
const MAX_PER_FACTION = 5;
const MIN_ATTACK_INTERVAL_MS = 500; // 簡易不正防止: 制圧間隔の下限
const RECONNECT_GRACE_MS = 30_000; // 仮置き提案（仕様書4章）: 切断後30秒は復帰可能
const ROOM_CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // 紛らわしい文字を除く
const MAX_ROOM_NAME_LEN = 30;
const MAX_PASSWORD_LEN = 64;
const MAX_PASSWORD_ATTEMPTS = 5; // 同一接続でのパスワード失敗上限（超えたら切断）
const REGISTRY_STALE_MS = 2 * 60 * 60 * 1000; // 2時間更新のない部屋は一覧から除去
const VERSION = "0.19.0";
const DEFENDED_GRACE_MS = 2000; // 防衛成功直後に届く進行中attackの拒否猶予（競合対策）
const EXPEDITION_MIN_KM = 800; // 長距離遠征（シーパワー特権）: 最寄り自領地から海路800km超
const SCHEDULED_INTERVAL_MS = 15 * 60 * 1000; // 定期試合: 15分ごと（毎時0/15/30/45分。UTC区切り＝JSTでも同じ区切り）
const SCHEDULED_FILL_PER_FACTION_MIN = 3; // 定期試合: CPU補充の下限は3対3（合計6人）
const RANKING_KEEP = 24; // ランキング掲示板: 最新の過去24回分を保持・表示する
const RANKING_TOP = 3; // ランキング掲示板: リムランド獲得GP上位3か国（同点は両方載せる）
const CHAT_MAX_LEN = 100; // ロビーチャット: 1発言の最大文字数
const CHAT_MIN_INTERVAL_MS = 1000; // ロビーチャット: 同じ人の連続送信は1秒に1回まで（両チャンネル合算）

// 次の定期試合スロット開始時刻（ms）。ちょうど開始時刻の場合は次スロット。
function nextScheduledStart(now = Date.now()) {
  return (Math.floor(now / SCHEDULED_INTERVAL_MS) + 1) * SCHEDULED_INTERVAL_MS;
}
// スロットごとの部屋コード（決定的。同じスロットは全員同じ部屋に入る）
function scheduledCode(startsAt) {
  return "S" + Math.floor(startsAt / 1000).toString(36).toUpperCase();
}

function originAllowed(origin) {
  if (!origin) return true; // curl等のOriginなしは許可（ヘルスチェック用）
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  try {
    const u = new URL(origin);
    return u.hostname === "localhost" || u.hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

function corsHeaders(origin) {
  const h = { "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
  if (origin && originAllowed(origin)) h["Access-Control-Allow-Origin"] = origin;
  return h;
}

function json(body, status = 200, origin = null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(origin) },
  });
}

function randomCode(len = 6) {
  const buf = new Uint8Array(len);
  crypto.getRandomValues(buf);
  return [...buf].map((b) => ROOM_CODE_CHARS[b % ROOM_CODE_CHARS.length]).join("");
}

function cleanRoomName(name) {
  return typeof name === "string" ? name.trim().slice(0, MAX_ROOM_NAME_LEN) : "";
}
function cleanPassword(password) {
  return typeof password === "string" && password.length > 0 ? password.slice(0, MAX_PASSWORD_LEN) : null;
}
function bytesToHex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
// パスワードは平文保存しない: salt付きSHA-256ハッシュのみ保持する
async function hashPassword(password, saltHex) {
  const data = new TextEncoder().encode(`${saltHex}:${password}`);
  return bytesToHex(await crypto.subtle.digest("SHA-256", data));
}
async function makePasswordHash(password) {
  const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, hash: await hashPassword(password, salt) };
}
async function verifyPassword(password, stored) {
  if (!stored || typeof password !== "string" || password.length === 0) return false;
  const hash = await hashPassword(password.slice(0, MAX_PASSWORD_LEN), stored.salt);
  if (hash.length !== stored.hash.length) return false;
  let diff = 0;
  for (let i = 0; i < hash.length; i++) diff |= hash.charCodeAt(i) ^ stored.hash.charCodeAt(i);
  return diff === 0;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    if (!originAllowed(origin)) return json({ error: "origin_not_allowed" }, 403, origin);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(origin) });

    if (url.pathname === "/" || url.pathname === "/health") {
      return json({ ok: true, service: "wtw-rooms", version: VERSION }, 200, origin);
    }

    if (url.pathname === "/rooms" && request.method === "GET") {
      // 参加待ち（ロビー中）の部屋一覧。Origin制限は共通処理で適用済み
      const stub = env.REGISTRY.get(env.REGISTRY.idFromName("registry"));
      const res = await stub.fetch("https://registry/list");
      const data = await res.json();
      return json(data, 200, origin);
    }

    if (url.pathname === "/rooms" && request.method === "POST") {
      // { name?: 部屋名, password?: 入室パスワード }（どちらも省略可。旧クライアント互換）
      let body = {};
      try { body = (await request.json()) || {}; } catch { body = {}; }
      const name = cleanRoomName(body.name);
      const password = cleanPassword(body.password);
      const passwordHash = password ? await makePasswordHash(password) : null;
      for (let i = 0; i < 5; i++) {
        const code = randomCode();
        const stub = env.ROOM.get(env.ROOM.idFromName(code));
        const res = await stub.fetch("https://room/init", {
          method: "POST",
          body: JSON.stringify({ code, name, passwordHash }),
        });
        if (res.ok) return json({ code }, 201, origin);
      }
      return json({ error: "room_create_failed" }, 500, origin);
    }

    if (url.pathname === "/scheduled" && request.method === "POST") {
      // 定期試合: 次スロット（15分ごと）の部屋を用意して返す。地政学・3分固定。
      // テスト用に開始までの秒数・試合時間を指定できるのは
      // SCHEDULED_TEST_MODE が有効なローカル環境のみ（本番では無効）。
      let body = {};
      try { body = (await request.json()) || {}; } catch { body = {}; }
      let startsAt = nextScheduledStart();
      let durationSec = 180;
      if (env.SCHEDULED_TEST_MODE) {
        if (Number.isFinite(body.startsInSec)) startsAt = Date.now() + Math.max(1, Math.min(3600, body.startsInSec)) * 1000;
        if (Number.isFinite(body.durationSec)) durationSec = Math.min(900, Math.max(5, Math.round(body.durationSec)));
      }
      const code = scheduledCode(startsAt);
      const stub = env.ROOM.get(env.ROOM.idFromName(code));
      const res = await stub.fetch("https://room/init", {
        method: "POST",
        body: JSON.stringify({ code, name: "定期試合", kind: "scheduled", scheduledStartAt: startsAt, durationSec }),
      });
      if (!res.ok) return json({ error: "scheduled_create_failed" }, 500, origin);
      return json({ code, startsAt, serverNow: Date.now(), mode: "geopolitics", durationSec }, 200, origin);
    }

    if (url.pathname === "/ranking/scheduled" && request.method === "GET") {
      // ランキング掲示板（Blogger記事）用・読み取り専用。最新の過去24回分を新しい順に返す。
      // Origin許可は共通処理で適用済み（新Blogger geopoliticaltyping.blogspot.com 含む）。
      const limitParam = Number(url.searchParams.get("limit"));
      const limit = Number.isFinite(limitParam) && limitParam > 0
        ? Math.min(RANKING_KEEP, Math.floor(limitParam)) : RANKING_KEEP;
      const stub = env.REGISTRY.get(env.REGISTRY.idFromName("registry"));
      const res = await stub.fetch(`https://registry/ranking-list?limit=${limit}`);
      const data = await res.json();
      return json(data, 200, origin);
    }

    const m = url.pathname.match(/^\/rooms\/([A-Za-z0-9]{4,10})\/ws$/);
    if (m) {
      if (request.headers.get("Upgrade") !== "websocket") return json({ error: "websocket_required" }, 426, origin);
      const code = m[1].toUpperCase();
      const stub = env.ROOM.get(env.ROOM.idFromName(code));
      return stub.fetch(request);
    }

    return json({ error: "not_found" }, 404, origin);
  },
};

function defaultSettings() {
  return { format: "ffa", mode: "geopolitics", durationSec: 180 };
}

export class Room {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.state = null;
  }

  async load() {
    if (!this.state) this.state = (await this.ctx.storage.get("state")) || null;
    return this.state;
  }

  async save() {
    await this.ctx.storage.put("state", this.state);
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/init" && request.method === "POST") {
      const body = await request.json();
      const existing = await this.load();
      if (existing) {
        // 定期試合スロット部屋は全員で共有するので、同じスロットなら既存を返す
        if (body.kind === "scheduled" && existing.kind === "scheduled"
            && existing.scheduledStartAt === body.scheduledStartAt) {
          return json({ ok: true, code: existing.code, existing: true }, 200);
        }
        return json({ error: "exists" }, 409);
      }
      const { code, name, passwordHash } = body;
      const scheduled = body.kind === "scheduled";
      this.state = {
        code,
        name: cleanRoomName(name),
        passwordHash: passwordHash || null, // {salt,hash} のみ。平文は保持しない
        kind: scheduled ? "scheduled" : "instant", // instant=即時試合（部屋方式）/ scheduled=定期試合
        scheduledStartAt: scheduled ? body.scheduledStartAt : null,
        createdAt: Date.now(),
        phase: "lobby", // lobby | playing | finished
        settings: scheduled
          ? { format: "ffa", mode: "geopolitics", durationSec: body.durationSec || 180 }
          : defaultSettings(),
        hostId: null,
        players: [], // {id,name,faction,startCountry,ready,connected,isCpu,eliminated,abandoned,attackTargetId,token,disconnectedAt,lastAttackAt}
        owners: {}, // countryId -> playerId
        startedAt: null,
        endsAt: null,
        result: null,
        seq: 0,
      };
      await this.save();
      if (scheduled) await this.ctx.storage.setAlarm(this.state.scheduledStartAt);
      return json({ ok: true, code }, 201);
    }

    const state = await this.load();
    if (!state) return json({ error: "room_not_found" }, 404);

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ playerId: null });
    return new Response(null, { status: 101, webSocket: client });
  }

  // ---- helpers ----
  playerById(id) {
    return this.state.players.find((p) => p.id === id) || null;
  }

  publicState() {
    const s = this.state;
    return {
      code: s.code,
      name: s.name || "",
      hasPassword: !!s.passwordHash,
      phase: s.phase,
      settings: s.settings,
      hostId: s.hostId,
      kind: s.kind || "instant",
      scheduledStartAt: s.scheduledStartAt || null,
      capabilities: { attackArrows: true, scheduledMatch: true, defense: true, ranking: true, chat: true, typingStats: true },
      attackArrowsSupported: true,
      players: s.players.map(({ token, lastAttackAt, lastAttackTargetAt, lastChatAt, lastTypingStatsAt, disconnectedAt, ...p }) => ({
        ...p, captures: p.captures || 0, attackTargetId: p.attackTargetId || null,
      })),
      owners: s.owners,
      startedAt: s.startedAt,
      endsAt: s.endsAt,
      serverNow: Date.now(),
      result: s.result,
      seq: s.seq,
    };
  }

  broadcast(msg) {
    const text = JSON.stringify(msg);
    for (const ws of this.ctx.getWebSockets()) {
      try { ws.send(text); } catch { /* closed */ }
    }
  }

  broadcastState(event = null) {
    this.state.seq++;
    this.broadcast({ type: "state", event, state: this.publicState() });
  }

  // 部屋一覧（Registry DO）へ現在のロビー状態を反映する。
  // ロビー中で人間プレイヤーがいる部屋だけ載せ、それ以外（対戦中・終了・空）は除去する。
  async syncRegistry() {
    const s = this.state;
    if (!s || !this.env.REGISTRY) return;
    try {
      const stub = this.env.REGISTRY.get(this.env.REGISTRY.idFromName("registry"));
      const humans = s.players.filter((p) => !p.isCpu);
      if (s.phase === "lobby" && humans.length > 0 && s.kind !== "scheduled") {
        const host = this.playerById(s.hostId);
        await stub.fetch("https://registry/upsert", {
          method: "POST",
          body: JSON.stringify({
            code: s.code,
            name: s.name || "",
            hostName: host ? host.name : null,
            playerCount: s.players.length,
            maxPlayers: s.settings.format === "duel" ? 2 : MAX_PLAYERS,
            mode: s.settings.mode,
            timeLimitSec: s.settings.durationSec,
            hasPassword: !!s.passwordHash,
            createdAt: s.createdAt || Date.now(),
          }),
        });
      } else {
        await stub.fetch("https://registry/remove", { method: "POST", body: JSON.stringify({ code: s.code }) });
      }
    } catch { /* 一覧反映の失敗で対戦を止めない */ }
  }

  send(ws, msg) {
    try { ws.send(JSON.stringify(msg)); } catch { /* closed */ }
  }

  error(ws, code, message) {
    this.send(ws, { type: "error", code, message });
  }

  territoryCount(playerId) {
    return Object.values(this.state.owners).filter((o) => o === playerId).length;
  }

  // 個人GP合計（所有国のGP合計。全177カ国GP表 COUNTRY_GP で計算する）
  personalGp(playerId) {
    let sum = 0;
    for (const [cid, owner] of Object.entries(this.state.owners)) {
      if (owner === playerId) sum += COUNTRY_GP[cid] || 0;
    }
    return sum;
  }

  keypointSet() {
    // 仕様書v2.0: リムランド要衝20カ国のGPシェアを競う。
    // 地政学・初心者共通、15分も要衝20で統一（全土判定・領地数判定は廃止）。
    return RIMLAND;
  }

  keypointCount(player) {
    return this.keypointSet().filter((c) => this.state.owners[c] === player.id).length;
  }

  // プレイヤーの保有要衝GP合計
  keypointGp(player) {
    return this.keypointSet()
      .filter((c) => this.state.owners[c] === player.id)
      .reduce((sum, c) => sum + (KEYPOINT_GP[c] || 0), 0);
  }

  // 勢力集計（仕様書v1.1: 勝敗は勢力単位。同勢力メンバーの合計で判定する）
  factionStats() {
    const s = this.state;
    const stats = {};
    for (const faction of ["sea", "land"]) {
      const members = s.players.filter((p) => p.faction === faction);
      const ids = new Set(members.map((p) => p.id));
      const set = this.keypointSet();
      const held = set.filter((c) => ids.has(s.owners[c]));
      const keypointGp = held.reduce((sum, c) => sum + (KEYPOINT_GP[c] || 0), 0);
      stats[faction] = {
        faction,
        playerIds: members.map((p) => p.id),
        territory: Object.values(s.owners).filter((o) => ids.has(o)).length,
        keypoints: held.length,
        keypointTotal: set.length,
        keypointGp,
        keypointTotalGp: KEYPOINT_TOTAL_GP,
        keypointShare: KEYPOINT_TOTAL_GP ? keypointGp / KEYPOINT_TOTAL_GP : 0,
        // 互換用: keypointRateは要衝GPシェアと同値（v0.10で保有数比率から変更）
        keypointRate: KEYPOINT_TOTAL_GP ? keypointGp / KEYPOINT_TOTAL_GP : 0,
        captures: members.reduce((sum, p) => sum + (p.captures || 0), 0),
      };
    }
    return stats;
  }

  // 勢力の判定指標: 両モード共通でリムランド要衝20カ国のGP合計（シェア）
  factionMetric(stats) {
    return stats.keypointGp;
  }

  // 攻撃可能判定（クライアント attackInfo と同一。仕様書v1.5〜）:
  // 陸・海隣接（海路隣接は133組・双方向）、またはシーパワーで
  // 最寄り自領地から海路800km超の長距離遠征。ランドパワーは800km超を直接攻められない。
  // 800km以内でも隣接でなければ攻められない（中継国を取って隣接させる）。
  attackableBy(actor, countryId) {
    let nearestSeaKm = null;
    for (const [cid, owner] of Object.entries(this.state.owners)) {
      if (owner !== actor.id) continue;
      const c = COUNTRIES[cid];
      if (c && (c.neighbors.includes(countryId) || c.seaNeighbors.includes(countryId))) return true;
      const km = seaDistanceKm(cid, countryId);
      if (km !== null && km > 0 && (nearestSeaKm === null || km < nearestSeaKm)) nearestSeaKm = km;
    }
    return actor.faction === "sea" && nearestSeaKm !== null && nearestSeaKm > EXPEDITION_MIN_KM;
  }

  // 攻撃矢印: 対象を消して通知する（state配信は呼び出し側のbroadcastStateに任せる場合はnotifyOnly）
  clearAttackTarget(player, { notify = true } = {}) {
    if (!player || !player.attackTargetId) return false;
    const countryId = player.attackTargetId;
    player.attackTargetId = null;
    if (notify) this.broadcast({ type: "attack_ended", playerId: player.id, countryId, reason: "cleared" });
    return true;
  }

  clearAllAttackTargets() {
    for (const p of this.state.players) this.clearAttackTarget(p);
  }

  autoAssign() {
    // 勢力の人数が少ない方を優先し、空いている開始国を割り当てる
    const counts = { sea: 0, land: 0 };
    const used = new Set();
    for (const p of this.state.players) {
      if (p.faction) counts[p.faction]++;
      if (p.startCountry) used.add(p.startCountry);
    }
    const order = counts.sea <= counts.land ? ["sea", "land"] : ["land", "sea"];
    for (const faction of order) {
      if (counts[faction] >= MAX_PER_FACTION) continue;
      const free = START_COUNTRIES[faction].find((c) => !used.has(c));
      if (free) return { faction, startCountry: free };
    }
    return { faction: null, startCountry: null };
  }

  // 定期試合のCPU補充計画（v0.12、GP表はv0.13で国価値表v4に更新）:
  // - 両陣営の人数が等しくなるようCPUで埋める。下限は3対3。
  //   目標人数 = max(3, シーパワー人数, ランドパワー人数)（上限5）。
  //   人が片陣営に5人偏っても、反対陣営をCPU5人で埋めて5対5にできる
  //   （開始国も各陣営5カ国あるため、常に同人数にできる）。
  // - CPUの開始国は、補充後の両陣営の開始国GP合計の差が最小になる
  //   組み合わせを全探索で選ぶ（空き開始国は各陣営最大5カ国なので軽い）。
  //   同点の場合は合計GPが大きい組み合わせ、それも同点なら開始国リスト順。
  planScheduledCpuFill() {
    const counts = { sea: 0, land: 0 };
    const gp = { sea: 0, land: 0 };
    const used = new Set();
    for (const p of this.state.players) {
      if (!p.faction) continue;
      counts[p.faction]++;
      gp[p.faction] += START_COUNTRY_GP[p.startCountry] || 0;
      if (p.startCountry) used.add(p.startCountry);
    }
    const target = Math.min(MAX_PER_FACTION,
      Math.max(SCHEDULED_FILL_PER_FACTION_MIN, counts.sea, counts.land));
    const need = { sea: target - counts.sea, land: target - counts.land };
    if (need.sea <= 0 && need.land <= 0) return [];
    const free = {
      sea: START_COUNTRIES.sea.filter((c) => !used.has(c)),
      land: START_COUNTRIES.land.filter((c) => !used.has(c)),
    };
    const combos = (arr, k) => {
      if (k === 0) return [[]];
      if (arr.length < k) return [];
      const out = [];
      const pick = (start, acc) => {
        if (acc.length === k) { out.push([...acc]); return; }
        for (let i = start; i <= arr.length - (k - acc.length); i++) {
          acc.push(arr[i]); pick(i + 1, acc); acc.pop();
        }
      };
      pick(0, []);
      return out;
    };
    const sumGp = (list) => list.reduce((s, c) => s + (START_COUNTRY_GP[c] || 0), 0);
    let best = null;
    for (const seaPick of combos(free.sea, need.sea)) {
      for (const landPick of combos(free.land, need.land)) {
        const seaGp = gp.sea + sumGp(seaPick);
        const landGp = gp.land + sumGp(landPick);
        const diff = Math.abs(seaGp - landGp);
        const total = seaGp + landGp;
        if (!best || diff < best.diff || (diff === best.diff && total > best.total)) {
          best = { diff, total, seaPick, landPick };
        }
      }
    }
    if (!best) return [];
    return [
      ...best.seaPick.map((startCountry) => ({ faction: "sea", startCountry })),
      ...best.landPick.map((startCountry) => ({ faction: "land", startCountry })),
    ];
  }

  validateProfile(player, faction, startCountry) {
    if (!START_COUNTRIES[faction]) return "勢力が不正です";
    if (!START_COUNTRIES[faction].includes(startCountry)) return "開始国が勢力と合いません";
    const others = this.state.players.filter((p) => p.id !== player.id);
    if (others.filter((p) => p.faction === faction).length >= MAX_PER_FACTION) return "同勢力は最大5人です";
    if (others.some((p) => p.startCountry === startCountry)) return "開始国が重複しています";
    return null;
  }

  async finish(reason) {
    const s = this.state;
    if (s.phase !== "playing") return;
    s.phase = "finished";
    this.clearAllAttackTargets();
    const standings = s.players.map((p) => {
      const territory = this.territoryCount(p.id);
      const kp = this.keypointCount(p);
      const kpTotal = this.keypointSet().length;
      const kpGp = this.keypointGp(p);
      const personalGp = this.personalGp(p.id);
      const startCountryGp = COUNTRY_GP[p.startCountry] || 0;
      return {
        playerId: p.id, name: p.name, faction: p.faction, isCpu: p.isCpu,
        startCountry: p.startCountry,
        startCountryName: START_COUNTRY_NAMES[p.startCountry] || p.startCountry,
        territory, keypoints: kp, keypointTotal: kpTotal,
        keypointGp: kpGp, keypointTotalGp: KEYPOINT_TOTAL_GP,
        personalGp, startCountryGp,
        // 個人成績ΔGP = 個人GP合計 − 開始国GP（結果画面の個人順位用。ランキングは keypointGp で評価）
        deltaGp: personalGp - startCountryGp,
        captures: p.captures || 0,
        // タイピング速度（打/分）。クライアント申告（typing_stats）の最終値。未申告は null
        typingSpeed: (typeof p.typingSpeed === "number" ? p.typingSpeed : null),
        score: KEYPOINT_TOTAL_GP ? kpGp / KEYPOINT_TOTAL_GP : 0,
        eliminated: p.eliminated,
      };
    }).sort((a, b) => b.deltaGp - a.deltaGp || b.personalGp - a.personalGp);
    // 勝敗は勢力単位（仕様書v1.1）。同点は引き分け（winnerFaction=null）
    const factions = this.factionStats();
    let winnerFaction = null;
    if (reason === "keypoints_complete") {
      winnerFaction = ["sea", "land"].find((f) => factions[f].playerIds.length && factions[f].keypoints >= factions[f].keypointTotal) || null;
    } else if (reason === "last_survivor") {
      // 相手勢力全滅: 領地が残っている勢力の勝ち（reason名はクライアント互換のため従来どおり）
      const alive = ["sea", "land"].filter((f) => factions[f].territory > 0);
      winnerFaction = alive.length === 1 ? alive[0] : null;
    } else {
      const sea = this.factionMetric(factions.sea);
      const land = this.factionMetric(factions.land);
      winnerFaction = sea === land ? null : sea > land ? "sea" : "land";
    }
    // winnersは互換用: 勝利勢力の全メンバー（引き分けは空）
    const winners = winnerFaction ? factions[winnerFaction].playerIds : [];
    s.result = {
      reason, winnerFaction, draw: winnerFaction === null,
      winners, factions, standings, finishedAt: Date.now(),
    };
    await this.ctx.storage.deleteAlarm();
    await this.save();
    // ランキング掲示板: 定期試合のみ、終了時点でサーバーが記録する
    // （クライアント申告では記録しない。0人スロットは finish を通らないため記録されない）
    if (s.kind === "scheduled") await this.recordRanking(reason, winnerFaction, standings);
    this.broadcastState({ kind: "finished", reason });
  }

  // ランキング1回分を Registry DO へ記録する。スロット開始時刻をキーにして
  // 二重記録を防ぐ。リムランド獲得GP（終了時点で保有するリムランド20カ国のGP合計、
  // standings.keypointGp）上位3か国（CPU含む、同点は同順位で両方載せる）。
  // ΔGPは結果画面の個人順位用に残すが、ランキング評価には使わない。
  async recordRanking(reason, winnerFaction, standings) {
    const s = this.state;
    if (!this.env.REGISTRY || !s.scheduledStartAt) return;
    try {
      const sorted = [...standings].sort((a, b) => b.keypointGp - a.keypointGp || b.deltaGp - a.deltaGp || b.personalGp - a.personalGp);
      const top = [];
      for (const st of sorted) {
        const rank = 1 + sorted.filter((x) => x.keypointGp > st.keypointGp).length;
        if (rank > RANKING_TOP) break;
        top.push({
          rank,
          name: st.isCpu ? st.startCountryName : (st.name && st.name.trim() ? st.name : "名無し"),
          isCpu: !!st.isCpu,
          startCountry: st.startCountry,
          startCountryName: st.startCountryName,
          faction: st.faction,
          rimlandGp: st.keypointGp,
          keypointGp: st.keypointGp,
          keypoints: st.keypoints,
          keypointTotalGp: st.keypointTotalGp,
          deltaGp: st.deltaGp,
          personalGp: st.personalGp,
          startCountryGp: st.startCountryGp,
          territory: st.territory,
          captures: st.captures,
        });
      }
      const entry = {
        metric: "rimlandGp",
        scheduledStartAt: s.scheduledStartAt,
        finishedAt: s.result.finishedAt,
        reason,
        winnerFaction, // sea | land | null（引き分け）
        humanCount: s.players.filter((p) => !p.isCpu).length,
        playerCount: s.players.length,
        top,
      };
      const stub = this.env.REGISTRY.get(this.env.REGISTRY.idFromName("registry"));
      await stub.fetch("https://registry/ranking-add", {
        method: "POST", body: JSON.stringify(entry),
      });
    } catch { /* ランキング記録の失敗で対戦終了を止めない */ }
  }

  async checkInstantWin(player) {
    const s = this.state;
    // 両モード共通: リムランド要衝20カ国すべてを勢力合計で保有したら即時勝利（GPシェア100%。仲間と分担してよい）
    const stats = this.factionStats()[player.faction];
    if (stats.keypoints >= stats.keypointTotal) {
      await this.finish("keypoints_complete");
      return true;
    }
    // 相手勢力全滅: 片勢力の全員が領地ゼロになったら終了（同勢力複数人が残っていても決着）
    const factions = this.factionStats();
    const present = ["sea", "land"].filter((f) => factions[f].playerIds.length > 0);
    const alive = present.filter((f) => factions[f].territory > 0);
    if (present.length === 2 && alive.length === 1) {
      await this.finish("last_survivor");
      return true;
    }
    return false;
  }

  // 試合開始の共通処理（即時試合のホスト開始／定期試合の自動開始）
  async beginMatch(eventKind = "started") {
    const s = this.state;
    s.phase = "playing";
    s.owners = {};
    for (const p of s.players) {
      p.eliminated = false;
      p.abandoned = false;
      p.captures = 0;
      p.attackTargetId = null;
      p.lastAttackAt = 0;
      p.typingSpeed = null;
      p.lastTypingStatsAt = 0;
      s.owners[p.startCountry] = p.id;
    }
    s.startedAt = Date.now();
    s.endsAt = s.startedAt + s.settings.durationSec * 1000;
    s.result = null;
    await this.ctx.storage.setAlarm(s.endsAt);
    await this.save();
    await this.syncRegistry();
    this.broadcastState({ kind: eventKind, scheduled: s.kind === "scheduled" });
  }

  // 定期試合の自動開始（alarm発火）。参加者が1人でも開始し、両陣営同人数・
  // 最低3対3になるようCPU補充する（開始国は陣営GPが均等に近づく組み合わせ）。
  async startScheduled() {
    const s = this.state;
    if (!s || s.kind !== "scheduled" || s.phase !== "lobby") return;
    const humans = s.players.filter((p) => !p.isCpu);
    if (humans.length === 0) {
      // 0人のスロットは開始しない（誰もいないので結果表示も不要だが状態は閉じる）
      s.phase = "finished";
      s.result = { reason: "scheduled_cancelled", winnerFaction: null, draw: true, winners: [], factions: this.factionStats(), standings: [], finishedAt: Date.now() };
      await this.ctx.storage.deleteAlarm();
      await this.save();
      this.broadcastState({ kind: "finished", reason: "scheduled_cancelled" });
      return;
    }
    // CPU代理は最初の参加者（ホスト扱い）のクライアントが行う。
    // ホストが切断中なら接続中の最初の人間に付け替える。
    const host = this.playerById(s.hostId);
    if (!host || host.isCpu || !host.connected) {
      const firstConnected = humans.find((p) => p.connected) || humans[0];
      s.hostId = firstConnected.id;
    }
    // 両陣営同人数（最低3対3）になるようCPU補充。開始国はGP均等の組み合わせ。
    for (const { faction, startCountry } of this.planScheduledCpuFill()) {
      s.players.push({
        id: crypto.randomUUID(),
        name: START_COUNTRY_NAMES[startCountry] || startCountry,
        faction, startCountry,
        ready: true, connected: true, isCpu: true,
        eliminated: false, abandoned: false, captures: 0, attackTargetId: null,
        token: null, disconnectedAt: null, lastAttackAt: 0,
      });
    }
    await this.beginMatch("started");
  }

  async alarm() {
    const s = await this.load();
    if (!s) return;
    if (s.kind === "scheduled" && s.phase === "lobby" && Date.now() >= s.scheduledStartAt) {
      await this.startScheduled();
      return;
    }
    if (s.phase === "playing" && Date.now() >= s.endsAt) {
      await this.finish("time_up");
    }
  }

  // ---- websocket events ----
  async webSocketMessage(ws, raw) {
    const s = await this.load();
    if (!s) return;
    let msg;
    try { msg = JSON.parse(raw); } catch { return this.error(ws, "bad_json", "JSONが不正です"); }
    const att = ws.deserializeAttachment() || {};
    const me = att.playerId ? this.playerById(att.playerId) : null;

    // 時間切れの取りこぼし防止
    if (s.phase === "playing" && Date.now() >= s.endsAt) await this.finish("time_up");

    switch (msg.type) {
      case "ping":
        return this.send(ws, { type: "pong", serverNow: Date.now() });

      case "join": {
        if (me) return this.send(ws, { type: "welcome", playerId: me.id, token: me.token, state: this.publicState() });
        // 再接続
        if (msg.token) {
          const p = s.players.find((x) => x.token === msg.token);
          if (p) {
            const withinGrace = !p.disconnectedAt || Date.now() - p.disconnectedAt <= RECONNECT_GRACE_MS;
            p.connected = true;
            if (!withinGrace && s.phase === "playing" && !p.isCpu) {
              p.abandoned = true; // 猶予超過は観戦のみ（仮置き）
              this.clearAttackTarget(p);
            }
            p.disconnectedAt = null;
            ws.serializeAttachment({ playerId: p.id });
            await this.save();
            this.send(ws, { type: "welcome", playerId: p.id, token: p.token, reconnected: true, state: this.publicState() });
            return this.broadcastState({ kind: "player_reconnected", playerId: p.id });
          }
        }
        if (s.passwordHash) {
          if (typeof msg.password !== "string" || msg.password.length === 0) {
            return this.error(ws, "password_required", "この部屋は入室パスワードが必要です");
          }
          if (!(await verifyPassword(msg.password, s.passwordHash))) {
            const fails = (att.pwFails || 0) + 1;
            ws.serializeAttachment({ playerId: null, pwFails: fails });
            this.error(ws, "password_incorrect", "入室パスワードが違います");
            if (fails >= MAX_PASSWORD_ATTEMPTS) {
              try { ws.close(1008, "too many password attempts"); } catch { /* closed */ }
            }
            return;
          }
        }
        if (s.kind === "scheduled" && s.phase === "lobby" && Date.now() >= s.scheduledStartAt) {
          // alarm発火前でも開始時刻を過ぎたら途中参加不可
          return this.error(ws, "scheduled_started", "定期試合は開始済みです。次の定期試合（15分ごと）に参加してください");
        }
        if (s.phase !== "lobby") {
          return this.error(ws, "already_started", s.kind === "scheduled"
            ? "定期試合は開始済みです。次の定期試合（15分ごと）に参加してください"
            : "対戦が始まっているため参加できません（観戦は未対応）");
        }
        if (s.players.length >= MAX_PLAYERS) {
          return this.error(ws, "room_full", s.kind === "scheduled"
            ? "定期試合が満員です（最大10人）。次の定期試合（15分ごと）に参加してください"
            : "部屋が満員です（最大10人）");
        }
        const { faction, startCountry } = this.autoAssign();
        const player = {
          id: crypto.randomUUID(),
          name: String(msg.name || "プレイヤー").slice(0, 20),
          faction, startCountry,
          ready: false, connected: true, isCpu: false,
          eliminated: false, abandoned: false, captures: 0, attackTargetId: null,
          token: crypto.randomUUID(), disconnectedAt: null, lastAttackAt: 0,
        };
        s.players.push(player);
        if (!s.hostId) s.hostId = player.id;
        ws.serializeAttachment({ playerId: player.id });
        await this.save();
        this.send(ws, { type: "welcome", playerId: player.id, token: player.token, state: this.publicState() });
        await this.syncRegistry();
        return this.broadcastState({ kind: "player_joined", playerId: player.id });
      }

      case "set_profile": {
        if (!me) return this.error(ws, "not_joined", "先にjoinしてください");
        if (s.phase !== "lobby") return this.error(ws, "not_lobby", "ロビーでのみ変更できます");
        const target = msg.asPlayerId ? this.playerById(msg.asPlayerId) : me;
        if (!target || (target.isCpu && me.id !== s.hostId) || (!target.isCpu && target.id !== me.id)) {
          return this.error(ws, "forbidden", "変更できません");
        }
        let name = msg.name !== undefined ? String(msg.name).slice(0, 20) : target.name;
        if (target.isCpu && msg.name === undefined && msg.startCountry && msg.startCountry !== target.startCountry) {
          name = START_COUNTRY_NAMES[msg.startCountry] || msg.startCountry;
        }
        const faction = msg.faction || target.faction;
        const startCountry = msg.startCountry || target.startCountry;
        const err = this.validateProfile(target, faction, startCountry);
        if (err) return this.error(ws, "invalid_profile", err);
        Object.assign(target, { name, faction, startCountry });
        await this.save();
        await this.syncRegistry();
        return this.broadcastState({ kind: "profile_changed", playerId: target.id });
      }

      case "set_settings": {
        if (s.kind === "scheduled") return this.error(ws, "scheduled_fixed", "定期試合は地政学・3分固定です");
        if (!me || me.id !== s.hostId) return this.error(ws, "not_host", "ホストのみ設定できます");
        if (s.phase !== "lobby") return this.error(ws, "not_lobby", "ロビーでのみ変更できます");
        const next = { ...s.settings };
        if (["duel", "ffa"].includes(msg.format)) next.format = msg.format;
        if (["beginner", "geopolitics"].includes(msg.mode)) next.mode = msg.mode;
        if (Number.isFinite(msg.durationSec)) next.durationSec = Math.min(900, Math.max(5, Math.round(msg.durationSec)));
        s.settings = next;
        await this.save();
        await this.syncRegistry();
        return this.broadcastState({ kind: "settings_changed" });
      }

      case "add_cpu": {
        if (s.kind === "scheduled") return this.error(ws, "scheduled_fixed", "定期試合では開始時にCPUが自動補充されます");
        if (!me || me.id !== s.hostId) return this.error(ws, "not_host", "ホストのみCPUを追加できます");
        if (s.phase !== "lobby") return this.error(ws, "not_lobby", "ロビーでのみ追加できます");
        if (s.players.length >= MAX_PLAYERS) return this.error(ws, "room_full", "部屋が満員です（最大10人）");
        const { faction, startCountry } = this.autoAssign();
        const cpu = {
          id: crypto.randomUUID(),
          name: String(msg.name || START_COUNTRY_NAMES[startCountry] || startCountry).slice(0, 20),
          faction, startCountry,
          ready: true, connected: true, isCpu: true,
          eliminated: false, abandoned: false, captures: 0, attackTargetId: null,
          token: null, disconnectedAt: null, lastAttackAt: 0,
        };
        s.players.push(cpu);
        await this.save();
        await this.syncRegistry();
        return this.broadcastState({ kind: "cpu_added", playerId: cpu.id });
      }

      case "remove_cpu": {
        if (s.kind === "scheduled") return this.error(ws, "scheduled_fixed", "定期試合ではCPUを外せません");
        if (!me || me.id !== s.hostId) return this.error(ws, "not_host", "ホストのみCPUを外せます");
        if (s.phase !== "lobby") return this.error(ws, "not_lobby", "ロビーでのみ変更できます");
        s.players = s.players.filter((p) => !(p.id === msg.playerId && p.isCpu));
        await this.save();
        await this.syncRegistry();
        return this.broadcastState({ kind: "cpu_removed", playerId: msg.playerId });
      }

      case "ready": {
        if (!me) return this.error(ws, "not_joined", "先にjoinしてください");
        me.ready = !!msg.ready;
        await this.save();
        return this.broadcastState({ kind: "ready_changed", playerId: me.id });
      }

      case "start": {
        if (s.kind === "scheduled") return this.error(ws, "scheduled_fixed", "定期試合は開始時刻に自動で始まります");
        if (!me || me.id !== s.hostId) return this.error(ws, "not_host", "ホストのみ開始できます");
        if (s.phase !== "lobby") return this.error(ws, "not_lobby", "開始できる状態ではありません");
        const maxP = s.settings.format === "duel" ? 2 : MAX_PLAYERS;
        if (s.players.length < 2) return this.error(ws, "need_players", "2人以上必要です（CPU補充可）");
        if (s.players.length > maxP) return this.error(ws, "too_many", `この形式は最大${maxP}人です`);
        for (const p of s.players) {
          const err = this.validateProfile(p, p.faction, p.startCountry);
          if (err) return this.error(ws, "invalid_profile", `${p.name}: ${err}`);
          if (!p.isCpu && p.id !== s.hostId && !p.ready) return this.error(ws, "not_ready", `${p.name} が準備完了していません`);
        }
        await this.beginMatch("started");
        return;
      }

      case "attack_started":
      case "attack_ended": {
        if (!me || s.phase !== "playing") return;
        // CPU代理: ホストがCPUプレイヤーの攻撃開始/終了を送る（attackと同じ権限）
        const actor = msg.asPlayerId ? this.playerById(msg.asPlayerId) : me;
        if (!actor || (actor.isCpu && me.id !== s.hostId) || (!actor.isCpu && actor.id !== me.id)) return;
        if (msg.type === "attack_ended") {
          if (!actor.attackTargetId) return;
          if (msg.countryId && msg.countryId !== actor.attackTargetId) return;
          const countryId = actor.attackTargetId;
          actor.attackTargetId = null;
          await this.save();
          this.broadcast({ type: "attack_ended", playerId: actor.id, countryId, reason: msg.reason || "cancelled" });
          return this.broadcastState({ kind: "attack_ended", playerId: actor.id, countryId });
        }
        // attack_started: 攻撃可否を検証し、不正なら静かに無視する（競合時の誤表示防止）
        const countryId = msg.countryId;
        if (actor.eliminated || actor.abandoned || !COUNTRIES[countryId]) return;
        const currentOwner = s.owners[countryId] || null;
        if (currentOwner === actor.id) return;
        if (currentOwner) {
          const owner = this.playerById(currentOwner);
          if (owner && owner.faction === actor.faction) return; // 仲間所有は攻撃対象にならない
        }
        if (!this.attackableBy(actor, countryId)) return;
        if (actor.attackTargetId === countryId) return;
        const now = Date.now();
        if (now - (actor.lastAttackTargetAt || 0) < 100) return; // 連打・スパム防止
        actor.lastAttackTargetAt = now;
        actor.attackTargetId = countryId;
        // 防衛で退けられた後の新規攻撃開始は正当な再攻撃として扱う
        if (s.defended && s.defended.countryId === countryId) {
          s.defended.repelled = s.defended.repelled.filter((id) => id !== actor.id);
        }
        await this.save();
        this.broadcast({ type: "attack_started", playerId: actor.id, countryId });
        return this.broadcastState({ kind: "attack_started", playerId: actor.id, countryId });
      }

      case "defense_started":
      case "defense_succeeded": {
        if (!me || s.phase !== "playing") return;
        // CPU代理: ホストがCPUプレイヤーの防衛を送る（attackと同じ権限）
        const actor = msg.asPlayerId ? this.playerById(msg.asPlayerId) : me;
        if (!actor || (actor.isCpu && me.id !== s.hostId) || (!actor.isCpu && actor.id !== me.id)) return;
        const countryId = msg.countryId;
        // 防衛できるのは自分の母国（開始国）だけ。所有していない場合は無効
        if (actor.eliminated || actor.abandoned || actor.startCountry !== countryId) return;
        if (s.owners[countryId] !== actor.id) return;
        if (msg.type === "defense_started") {
          this.broadcast({ type: "defense_started", playerId: actor.id, countryId });
          return;
        }
        // 防衛成功: その母国を攻撃中の全員の攻撃を退ける
        const repelled = [];
        for (const p of s.players) {
          if (p.attackTargetId === countryId) { repelled.push(p.id); this.clearAttackTarget(p); }
        }
        s.defended = { countryId, playerId: actor.id, at: Date.now(), repelled };
        await this.save();
        this.broadcast({ type: "defense_succeeded", playerId: actor.id, countryId });
        return this.broadcastState({ kind: "defense_succeeded", playerId: actor.id, countryId });
      }

      case "attack": {
        if (!me) return this.error(ws, "not_joined", "先にjoinしてください");
        if (s.phase !== "playing") return this.error(ws, "not_playing", "対戦中ではありません");
        // CPU代理: ホストがCPUプレイヤーの制圧を送る
        const actor = msg.asPlayerId ? this.playerById(msg.asPlayerId) : me;
        if (!actor || (actor.isCpu && me.id !== s.hostId) || (!actor.isCpu && actor.id !== me.id)) {
          return this.error(ws, "forbidden", "そのプレイヤーとして攻撃できません");
        }
        if (actor.eliminated) return this.error(ws, "eliminated", "脱落しています（観戦中）");
        if (actor.abandoned) return this.error(ws, "abandoned", "復帰猶予を過ぎたため観戦のみです");
        const countryId = msg.countryId;
        if (!COUNTRIES[countryId]) return this.error(ws, "unknown_country", "国が存在しません");
        const currentOwner = s.owners[countryId] || null;
        // 防衛成功直後に届いた、退けられた攻撃者の進行中attackは拒否する（競合対策）
        if (s.defended && s.defended.countryId === countryId
          && Date.now() - s.defended.at < DEFENDED_GRACE_MS
          && s.defended.repelled.includes(actor.id)) {
          return this.send(ws, { type: "attack_failed", reason: "defended", countryId, owner: currentOwner, asPlayerId: actor.id });
        }
        if (currentOwner === actor.id) return this.error(ws, "already_owned", "自分の領地です");
        // 同時攻撃の先着判定: クライアントが見ていた所有者と現在が違えば負け
        // （攻撃中に仲間が先に取った場合もここで taken になり、候補選び直しになる）
        if ((msg.expectedOwner ?? null) !== currentOwner) {
          if (actor.attackTargetId === countryId) { this.clearAttackTarget(actor); await this.save(); }
          return this.send(ws, { type: "attack_failed", reason: "taken", countryId, owner: currentOwner, asPlayerId: actor.id });
        }
        // 同勢力は仲間: 仲間所有の国は制圧できない（仕様書v0.8）
        if (currentOwner) {
          const owner = this.playerById(currentOwner);
          if (owner && owner.faction === actor.faction) {
            if (actor.attackTargetId === countryId) { this.clearAttackTarget(actor); await this.save(); }
            return this.send(ws, { type: "attack_failed", reason: "ally", countryId, owner: currentOwner, asPlayerId: actor.id });
          }
        }
        if (!this.attackableBy(actor, countryId)) {
          if (actor.attackTargetId === countryId) { this.clearAttackTarget(actor); await this.save(); }
          return this.send(ws, { type: "attack_failed", reason: "not_adjacent", countryId, owner: currentOwner, asPlayerId: actor.id });
        }
        const now = Date.now();
        if (now - (actor.lastAttackAt || 0) < MIN_ATTACK_INTERVAL_MS) {
          if (actor.attackTargetId === countryId) { this.clearAttackTarget(actor); await this.save(); }
          return this.send(ws, { type: "attack_failed", reason: "too_fast", countryId, owner: currentOwner, asPlayerId: actor.id });
        }
        actor.lastAttackAt = now;
        actor.captures = (actor.captures || 0) + 1;
        const victimId = currentOwner;
        s.owners[countryId] = actor.id;
        let eliminatedId = null;
        if (victimId) {
          const victim = this.playerById(victimId);
          if (victim && this.territoryCount(victimId) === 0 && !victim.eliminated) {
            victim.eliminated = true;
            eliminatedId = victimId;
          }
        }
        // 攻撃矢印: 制圧者と、同勢力で同じ国を攻めていた仲間の矢印を消す
        // （敵勢力の矢印は奪還攻撃として有効なため残す）。脱落者も消す。
        for (const p of s.players) {
          if (p.attackTargetId === countryId && p.faction === actor.faction) this.clearAttackTarget(p);
          if (eliminatedId && p.id === eliminatedId) this.clearAttackTarget(p);
        }
        await this.save();
        this.broadcastState({ kind: "captured", countryId, from: victimId, to: actor.id, eliminatedId });
        await this.checkInstantWin(actor);
        return;
      }

      case "chat": {
        // ロビーチャット: 暗号通信（自陣専用 channel=team）とホットライン（全体用 channel=hotline）。
        // ロビー中のみ・人間本人のみ（CPU代理 asPlayerId では送れない）。履歴は保存しない。
        // 暗号通信はサーバー側で同陣営の人間にだけ配り、敵陣営の接続には一切送らない。
        if (!me || me.isCpu || msg.asPlayerId) return;
        if (s.phase !== "lobby") return;
        if (msg.channel !== "team" && msg.channel !== "hotline") return;
        if (typeof msg.text !== "string") return;
        const text = [...msg.text.trim()].slice(0, CHAT_MAX_LEN).join("");
        if (!text) return;
        const now = Date.now();
        if (me.lastChatAt && now - me.lastChatAt < CHAT_MIN_INTERVAL_MS) return;
        me.lastChatAt = now;
        const payload = {
          type: "chat", channel: msg.channel, playerId: me.id, name: me.name,
          faction: me.faction, startCountry: me.startCountry, text, sentAt: now,
        };
        const textJson = JSON.stringify(payload);
        for (const ws2 of this.ctx.getWebSockets()) {
          const att2 = ws2.deserializeAttachment() || {};
          if (!att2.playerId) continue;
          const recipient = this.playerById(att2.playerId);
          if (!recipient || recipient.isCpu) continue;
          if (msg.channel === "team" && recipient.faction !== me.faction) continue;
          try { ws2.send(textJson); } catch { /* closed */ }
        }
        return;
      }

      case "typing_stats": {
        // 結果画面の各プレイヤーのタイピング速度（打/分）表示用。
        // 人間は本人のみ、CPUはホストが代理申告する。値はクライアント申告のため
        // 表示専用で、勝敗・ランキングには使わない。配信はせず、終了時の
        // standings と state.players に含めて返す。
        if (!me || s.phase !== "playing") return;
        const actor = msg.asPlayerId ? this.playerById(msg.asPlayerId) : me;
        if (!actor || (actor.isCpu && me.id !== s.hostId) || (!actor.isCpu && actor.id !== me.id)) return;
        if (typeof msg.typingSpeed !== "number" || !Number.isFinite(msg.typingSpeed)) return;
        const now = Date.now();
        if (now - (actor.lastTypingStatsAt || 0) < 1000) return; // 連打防止
        actor.lastTypingStatsAt = now;
        actor.typingSpeed = Math.max(0, Math.min(2000, Math.round(msg.typingSpeed)));
        await this.save();
        return;
      }

      case "rematch": {
        if (s.kind === "scheduled") return this.error(ws, "scheduled_fixed", "定期試合は再戦できません。次の定期試合に参加してください");
        if (!me || me.id !== s.hostId) return this.error(ws, "not_host", "ホストのみ再戦を始められます");
        if (s.phase !== "finished") return this.error(ws, "not_finished", "終了後に再戦できます");
        s.phase = "lobby";
        s.owners = {};
        s.startedAt = null;
        s.endsAt = null;
        s.result = null;
        for (const p of s.players) {
          p.ready = p.isCpu;
          p.eliminated = false;
          p.abandoned = false;
          p.attackTargetId = null;
          p.typingSpeed = null;
          p.lastTypingStatsAt = 0;
        }
        await this.save();
        await this.syncRegistry();
        return this.broadcastState({ kind: "rematch_lobby" });
      }

      case "leave": {
        if (!me) return;
        if (s.phase === "lobby") {
          s.players = s.players.filter((p) => p.id !== me.id);
          if (s.hostId === me.id) {
            const next = s.players.find((p) => !p.isCpu);
            s.hostId = next ? next.id : null;
          }
        } else {
          me.connected = false;
          me.disconnectedAt = Date.now();
          this.clearAttackTarget(me);
          if (s.hostId === me.id) {
            // ホスト退出でCPU代理が止まるため、CPU分の矢印も消す
            for (const p of s.players) if (p.isCpu) this.clearAttackTarget(p);
          }
        }
        ws.serializeAttachment({ playerId: null });
        await this.save();
        await this.syncRegistry();
        return this.broadcastState({ kind: "player_left", playerId: me.id });
      }

      default:
        return this.error(ws, "unknown_type", `不明なメッセージ: ${msg.type}`);
    }
  }

  async webSocketClose(ws) {
    const s = await this.load();
    if (!s) return;
    const att = ws.deserializeAttachment() || {};
    const p = att.playerId ? this.playerById(att.playerId) : null;
    if (!p) return;
    // 同じプレイヤーの別接続が残っていれば切断扱いにしない
    const stillConnected = this.ctx.getWebSockets().some(
      (other) => other !== ws && (other.deserializeAttachment() || {}).playerId === p.id
    );
    if (stillConnected) return;
    p.connected = false;
    p.disconnectedAt = Date.now();
    this.clearAttackTarget(p);
    if (s.hostId === p.id) {
      // ホスト切断でCPU代理が止まるため、CPU分の矢印も消す
      for (const x of s.players) if (x.isCpu) this.clearAttackTarget(x);
    }
    await this.save();
    if (s.phase === "lobby" && !s.players.some((x) => !x.isCpu && x.connected)) {
      // 誰もいないロビーは一覧から外す（再接続・再参加で再び載る）
      try {
        const stub = this.env.REGISTRY.get(this.env.REGISTRY.idFromName("registry"));
        await stub.fetch("https://registry/remove", { method: "POST", body: JSON.stringify({ code: s.code }) });
      } catch { /* ignore */ }
    }
    this.broadcastState({ kind: "player_disconnected", playerId: p.id });
  }

  async webSocketError(ws) {
    return this.webSocketClose(ws);
  }
}

// 部屋一覧レジストリ（シングルトンDO）。参加待ち部屋の公開情報だけを保持する。
// パスワード・ハッシュはここには一切入れない。
export class Registry {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  async loadRooms() {
    return (await this.ctx.storage.get("rooms")) || {};
  }

  async loadRanking() {
    const ranking = (await this.ctx.storage.get("rankingScheduled")) || [];
    // 評価指標をΔGPからリムランド獲得GPへ変更したため、旧基準の記録は
    // 掲示・保持件数のどちらにも含めない（次回記録時に保存からも除かれる）。
    return ranking.filter((x) => x && x.metric === "rimlandGp");
  }

  async fetch(request) {
    const url = new URL(request.url);
    const rooms = await this.loadRooms();
    const now = Date.now();
    // 掃除: 2時間以上更新のない部屋を除去
    let pruned = false;
    for (const [code, entry] of Object.entries(rooms)) {
      if (now - (entry.updatedAt || entry.createdAt || 0) > REGISTRY_STALE_MS) {
        delete rooms[code];
        pruned = true;
      }
    }
    if (url.pathname === "/upsert" && request.method === "POST") {
      const e = await request.json();
      if (e && typeof e.code === "string") {
        rooms[e.code] = {
          code: e.code,
          name: cleanRoomName(e.name),
          hostName: typeof e.hostName === "string" ? e.hostName.slice(0, 20) : null,
          playerCount: Math.max(0, Math.min(MAX_PLAYERS, e.playerCount | 0)),
          maxPlayers: e.maxPlayers === 2 ? 2 : MAX_PLAYERS,
          mode: ["beginner", "geopolitics"].includes(e.mode) ? e.mode : "geopolitics",
          timeLimitSec: Number.isFinite(e.timeLimitSec) ? e.timeLimitSec : 180,
          hasPassword: !!e.hasPassword,
          createdAt: Number.isFinite(e.createdAt) ? e.createdAt : now,
          updatedAt: now,
        };
      }
      await this.ctx.storage.put("rooms", rooms);
      return json({ ok: true });
    }
    if (url.pathname === "/remove" && request.method === "POST") {
      const { code } = await request.json().catch(() => ({}));
      if (code && rooms[code]) delete rooms[code];
      await this.ctx.storage.put("rooms", rooms);
      return json({ ok: true });
    }
    if (url.pathname === "/ranking-add" && request.method === "POST") {
      const e = await request.json().catch(() => null);
      if (e && Number.isFinite(e.scheduledStartAt) && Array.isArray(e.top)) {
        let ranking = await this.loadRanking();
        // 同じスロットは二重記録しない（既存があれば置き換えず捨てる）
        if (!ranking.some((x) => x.scheduledStartAt === e.scheduledStartAt)) {
          ranking.push(e);
          ranking.sort((a, b) => b.scheduledStartAt - a.scheduledStartAt);
          ranking = ranking.slice(0, RANKING_KEEP);
          await this.ctx.storage.put("rankingScheduled", ranking);
        }
      }
      return json({ ok: true });
    }
    if (url.pathname === "/ranking-list") {
      const limitParam = Number(url.searchParams.get("limit"));
      const limit = Number.isFinite(limitParam) && limitParam > 0
        ? Math.min(RANKING_KEEP, Math.floor(limitParam)) : RANKING_KEEP;
      const ranking = (await this.loadRanking())
        .sort((a, b) => b.scheduledStartAt - a.scheduledStartAt)
        .slice(0, limit);
      return json({ ranking });
    }
    if (url.pathname === "/list") {
      if (pruned) await this.ctx.storage.put("rooms", rooms);
      const list = Object.values(rooms)
        .filter((e) => e.playerCount > 0)
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 100)
        .map(({ updatedAt, ...e }) => e);
      return json({ rooms: list });
    }
    return json({ error: "not_found" }, 404);
  }
}
