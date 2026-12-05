'use strict';
/* =========================================================
   KOSO REN TRAINING サーバー
   - public/ の静的ファイル配信
   - /api/* : アカウント（追加・名前変更・削除）、データ同期、メンバー閲覧、
              プッシュ通知（つつく・毎日の自動リマインド）
     ※ パスワードなし。最初にアカウントを選ぶだけの簡易方式
   保存先: Cloud Run 上では Cloud Storage（環境変数 BUCKET）、ローカルでは data/db.json
   ========================================================= */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 8080;
const PUBLIC = path.join(__dirname, 'public');
const MAX_BODY = 900 * 1024;

/* ---------------- storage ---------------- */
function fileStore() {
  const file = process.env.DATA_FILE || path.join(__dirname, 'data', 'db.json');
  let db = { users: {}, userdata: {}, docs: {} };
  try { db = Object.assign(db, JSON.parse(fs.readFileSync(file, 'utf8'))); } catch (e) {}
  let timer = null;
  const persist = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(db));
    }, 50);
  };
  const clone = v => (v === undefined ? null : JSON.parse(JSON.stringify(v)));
  return {
    async getUser(id) { return clone(db.users[id]); },
    async createUser(u) { if (db.users[u.id]) return false; db.users[u.id] = u; persist(); return true; },
    async updateUser(id, patch) { Object.assign(db.users[id], patch); persist(); },
    async listUsers() { return Object.values(db.users).map(clone); },
    async getData(id) { return clone(db.userdata[id]); },
    async setData(id, data) { db.userdata[id] = data; persist(); },
    async deleteUser(id) { delete db.users[id]; delete db.userdata[id]; persist(); },
    // 汎用ドキュメント（通知の登録など）
    async getDoc(name) { return clone(db.docs[name]); },
    async putDoc(name, obj) { db.docs[name] = clone(obj); persist(); },
    async createDoc(name, obj) { if (db.docs[name]) return false; db.docs[name] = clone(obj); persist(); return true; },
    async listDocs(prefix) { return Object.keys(db.docs).filter(k => k.startsWith(prefix)).map(k => ({ name: k, doc: clone(db.docs[k]) })); },
    async deleteDoc(name) { delete db.docs[name]; persist(); },
  };
}

// Cloud Storage: バケットに users/<id>.json と userdata/<id>.json を置く
function gcsStore(bucketName) {
  const { Storage } = require('@google-cloud/storage');
  const bucket = new Storage().bucket(bucketName);
  const uFile = id => bucket.file(`users/${id}.json`);
  const dFile = id => bucket.file(`userdata/${id}.json`);
  const opts = { contentType: 'application/json; charset=utf-8', resumable: false, metadata: { cacheControl: 'no-store' } };
  async function read(file) {
    try { const [buf] = await file.download(); return JSON.parse(buf.toString('utf8')); }
    catch (e) { if (e.code === 404) return null; throw e; }
  }
  const write = (file, obj) => file.save(JSON.stringify(obj), opts);
  return {
    getUser: id => read(uFile(id)),
    async createUser(u) {
      // ifGenerationMatch: 0 = まだ存在しないときだけ作成（同じIDの上書き防止）
      try { await uFile(u.id).save(JSON.stringify(u), { ...opts, preconditionOpts: { ifGenerationMatch: 0 } }); return true; }
      catch (e) { if (e.code === 412) return false; throw e; }
    },
    async updateUser(id, patch) {
      const u = await read(uFile(id));
      if (u) await write(uFile(id), { ...u, ...patch });
    },
    async listUsers() {
      const [files] = await bucket.getFiles({ prefix: 'users/' });
      const list = await Promise.all(files.filter(f => f.name.endsWith('.json')).map(f => read(f).catch(() => null)));
      return list.filter(Boolean);
    },
    getData: id => read(dFile(id)),
    setData: (id, data) => write(dFile(id), data),
    async deleteUser(id) {
      await dFile(id).delete({ ignoreNotFound: true });
      await uFile(id).delete({ ignoreNotFound: true });
    },
    // 汎用ドキュメント: <name>.json（通知の登録など）
    getDoc: name => read(bucket.file(`${name}.json`)),
    putDoc: (name, obj) => write(bucket.file(`${name}.json`), obj),
    async createDoc(name, obj) {
      try { await bucket.file(`${name}.json`).save(JSON.stringify(obj), { ...opts, preconditionOpts: { ifGenerationMatch: 0 } }); return true; }
      catch (e) { if (e.code === 412) return false; throw e; }
    },
    async listDocs(prefix) {
      const [files] = await bucket.getFiles({ prefix });
      const list = await Promise.all(files.filter(f => f.name.endsWith('.json'))
        .map(async f => ({ name: f.name.slice(0, -5), doc: await read(f).catch(() => null) })));
      return list.filter(x => x.doc);
    },
    deleteDoc: name => bucket.file(`${name}.json`).delete({ ignoreNotFound: true }),
  };
}

// 保存先の決定: BUCKET があれば Cloud Storage、ローカルではファイル。
// Cloud Run で BUCKET 未設定だとデータが消えるので、API を止めて知らせる
const BUCKET = process.env.BUCKET;
const STORE = process.env.STORE || (BUCKET ? 'gcs' : process.env.K_SERVICE ? 'none' : 'file');
const store = STORE === 'gcs' ? gcsStore(BUCKET) : STORE === 'file' ? fileStore() : null;
console.log(`storage: ${STORE}${BUCKET ? ' (' + BUCKET + ')' : ''}`);

/* ---------------- helpers ---------------- */
const ID_RE = /^[a-z0-9_-]{3,20}$/;
class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }

function send(res, status, body) {
  const json = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(json);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > MAX_BODY) { reject(new HttpError(413, 'データが大きすぎます')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch (e) { reject(new HttpError(400, 'JSONが不正です')); }
    });
    req.on('error', reject);
  });
}
const str = (v, max) => String(v == null ? '' : v).slice(0, max);
const num = (v, min, max) => Math.min(max, Math.max(min, Math.round(Number(v) || 0)));

// クライアントから来たデータを整形（想定外の値を捨てる）
function cleanItem(i) {
  const out = { id: str(i.id, 20), category: ['foot', 'stretch'].includes(i.category) ? i.category : 'core', name: str(i.name, 40), sec: num(i.sec, 1, 3600), interval: num(i.interval, 0, 3600) };
  if (i.at != null && Number.isFinite(Number(i.at))) out.at = Math.round(Math.min(36000, Math.max(0, Number(i.at))) * 10) / 10;   // 動画の中の場面（秒）
  if (i.type === 'random6') {           // ランダム6点
    const pts = [...new Set((Array.isArray(i.points) ? i.points : []).map(Number).filter(n => n >= 1 && n <= 6))].sort();
    Object.assign(out, {
      category: 'foot', type: 'random6', sets: num(i.sets, 1, 10), setRest: num(i.setRest, 0, 600),
      tempo: Math.min(5, Math.max(0.8, Math.round((Number(i.tempo) || 2) * 10) / 10)),
      points: pts.length >= 2 ? pts : [1, 2, 3, 4, 5, 6],
    });
  }
  return out;
}
function cleanProgram(p) {
  const out = { id: str(p.id, 20), name: str(p.name, 40), items: (Array.isArray(p.items) ? p.items : []).slice(0, 50).map(cleanItem) };
  if (p.from) out.from = { id: str(p.from.id, 20), name: str(p.from.name, 30) };
  if (typeof p.video === 'string' && /^https:\/\/([\w-]+\.)?(youtube\.com|youtu\.be)\//.test(p.video)) out.video = str(p.video, 200);
  if (!out.items.length && ['core', 'foot', 'stretch'].includes(p.cat)) out.cat = p.cat;
  if (p.synced === true) out.synced = true;
  if (p.fix5 === true) out.fix5 = true;   // 動画タイミングを確定済み
  if (typeof p.tpl === 'string' && /^[\w-]{1,20}@\d{1,3}$/.test(p.tpl)) out.tpl = p.tpl;
  return out;
}
function cleanData(d) {
  return {
    programs: (Array.isArray(d.programs) ? d.programs : []).slice(0, 100).map(cleanProgram),
    history: (Array.isArray(d.history) ? d.history : []).slice(-3000).map(h => ({
      id: str(h.id, 20), day: str(h.day, 10), at: num(h.at, 0, 9e15), programId: str(h.programId, 20),
      name: str(h.name, 40), sec: num(h.sec, 0, 86400), items: num(h.items, 0, 100),
      ...(h.signals ? { signals: num(h.signals, 0, 100000) } : {}),
      ...(h.video ? { video: true } : {}),
    })).map(h => (h.at ? { ...h, day: tzNow(new Date(h.at)).day } : h))   // 練習時刻から日付を付け直す（夜中1時までは前日）
      .filter(h => /^\d{4}-\d{2}-\d{2}$/.test(h.day)),
    settings: { voice: !(d.settings && d.settings.voice === false), fig: d.settings && d.settings.fig === 'pict' ? 'pict' : 'video' },
  };
}
// メンバー一覧用の集計（連続日数はクライアント側で days から計算）
function summarize(data) {
  const days = [...new Set(data.history.map(h => h.day))].sort().slice(-400);
  const last = data.history.reduce((a, h) => Math.max(a, h.at), 0);
  return {
    days, total: data.history.length,
    totalSec: data.history.reduce((a, h) => a + h.sec, 0),
    lastAt: last || null, programCount: data.programs.length,
  };
}
const publicUser = u => ({
  id: u.id, name: u.name, createdAt: u.createdAt,
  summary: u.summary || { days: [], total: 0, totalSec: 0, lastAt: null, programCount: 0 },
});

/* ---------------- プッシュ通知 ---------------- */
// 鍵(VAPID)は環境変数があればそれを、なければ初回に作って保存先(config/vapid)に保管する
const APP_TZ = process.env.APP_TZ || 'Asia/Tokyo';
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'https://github.com/matsumurashin0125/badminton-training';
const PUSH_HOST_RE = /^https:\/\/([a-z0-9-]+\.)*(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)(:\d+)?\//i;
let webpush = null, vapidPublic = null;
async function initPush() {
  if (vapidPublic) return vapidPublic;
  let keys = process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY
    ? { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY } : null;
  webpush = webpush || require('web-push');
  if (!keys) {
    keys = await store.getDoc('config/vapid');
    if (!keys) {
      const k = webpush.generateVAPIDKeys();
      keys = (await store.createDoc('config/vapid', k)) ? k : await store.getDoc('config/vapid');
    }
  }
  webpush.setVapidDetails(VAPID_SUBJECT, keys.publicKey, keys.privateKey);
  return (vapidPublic = keys.publicKey);
}
// 日本時間の「練習日」と「今の時」。夜中の1時までは前日として数える（アプリと同じ区切り）
const DAY_START_MS = 3600 * 1000;
function tzNow(d = new Date()) {
  const parts = x => Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: APP_TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
    .formatToParts(x).map(y => [y.type, y.value]));
  const f = parts(new Date(d.getTime() - DAY_START_MS)), h = parts(d);
  return { day: `${f.year}-${f.month}-${f.day}`, hour: Number(h.hour) };
}
function prevDay(key) { const d = new Date(key + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); }
function streakOf(days, today) {
  const set = new Set(days || []);
  let k = set.has(today) ? today : prevDay(today), n = 0;
  while (set.has(k)) { n++; k = prevDay(k); }
  return n;
}
const pushDocName = id => `push/${id}`;
const NUDGE_GAP_MS = 30 * 1000;
const emptyPush = () => ({ subs: [], reminder: { enabled: true, hour: 22 }, nudges: {}, lastAutoDay: null });
async function getPush(id) { return Object.assign(emptyPush(), await store.getDoc(pushDocName(id))); }
// 登録された全端末へ送る。無効になった端末(404/410)は登録から外す
async function sendPush(id, payload) {
  await initPush();
  const doc = await getPush(id);
  let sent = 0; const alive = [];
  for (const sub of doc.subs) {
    try {
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, JSON.stringify(payload), { TTL: 6 * 3600, urgency: 'normal' });
      sent++; alive.push(sub);
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) continue;
      console.error('push error', e.statusCode, e.body || e.message);
      alive.push(sub);
    }
  }
  if (alive.length !== doc.subs.length) await store.putDoc(pushDocName(id), { ...doc, subs: alive });
  return sent;
}
function reminderPayload(days, today) {
  const st = streakOf(days, today);
  return {
    // st = 昨日までの連続日数。今日やれば st + 1 日連続になる
    title: st > 0 ? `🔥 ${st + 1}日連続がかかってるよ！` : 'KOSO REN TRAINING',
    body: st > 0 ? '今日のトレーニングがまだです。1メニューだけでも続けよう！' : '今日のコソ練、まだだよ！1メニューから始めよう',
    tag: 'daily-reminder', url: '/',
  };
}

/* ---------------- API ---------------- */
const userPath = /^\/api\/users\/([a-z0-9_-]{3,20})(\/[a-z]+(?:\/[a-z]+)?)?$/;
const newId = () => 'u' + crypto.randomBytes(4).toString('hex');
const sha = v => crypto.createHash('sha256').update(String(v)).digest('hex');

async function api(req, res, url) {
  const p = url.pathname, M = req.method;
  if (!store) throw new HttpError(503, '保存先が設定されていません。Cloud Run の環境変数 BUCKET に Cloud Storage のバケット名を設定してください');

  // ホーム画面ウィジェット（Scriptable）用：自分の連続日数・今日済み・今週と、ほかのメンバーの状況
  const wm = p.match(/^\/api\/widget\/([\w-]{1,40})$/);
  if (wm && M === 'GET') {
    const users = await store.listUsers();
    const me = users.find(u => u.id === wm[1]);
    if (!me) throw new HttpError(404, 'アカウントが見つかりません');
    const { day } = tzNow();
    const shift = (k, n) => { const d = new Date(k + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
    const info = u => {
      const days = new Set((u.summary && u.summary.days) || []);
      let k = days.has(day) ? day : shift(day, -1), n = 0;
      while (days.has(k)) { n++; k = shift(k, -1); }
      return { name: u.name, streak: n, today: days.has(day) };
    };
    const week = [...Array(7)].map((_, i) => { const k = shift(day, i - 6); return { d: '日月火水木金土'[new Date(k + 'T00:00:00Z').getUTCDay()], done: new Set((me.summary && me.summary.days) || []).has(k) }; });
    const others = users.filter(u => u.id !== me.id).sort((a, b) => ((b.summary && b.summary.lastAt) || 0) - ((a.summary && a.summary.lastAt) || 0)).slice(0, 4).map(info);
    // 最近よく使うメニュー（直近40回を新しいほど重く数えて上位3つ。今もあるメニューだけ）
    const data = (await store.getData(me.id).catch(() => null)) || {};
    const progs = new Map((Array.isArray(data.programs) ? data.programs : []).map(x => [x.id, x]));
    const score = new Map();
    (Array.isArray(data.history) ? data.history : []).slice(-40).reverse().forEach((h, i) => {
      if (progs.has(h.programId)) score.set(h.programId, (score.get(h.programId) || 0) + 1 / (1 + i * 0.15));
    });
    const menus = [...score].sort((a, b) => b[1] - a[1]).slice(0, 3)
      .map(([id]) => ({ id, name: progs.get(id).name, video: !!progs.get(id).video }));
    return send(res, 200, { me: { ...info(me), week }, others, day, menus });
  }

  // アカウント一覧
  if (p === '/api/users' && M === 'GET') {
    const [users, pushes] = await Promise.all([store.listUsers(), store.listDocs('push/').catch(() => [])]);
    const pushOn = new Set(pushes.filter(x => x.doc.subs && x.doc.subs.length).map(x => x.name.slice(5)));
    const list = users.map(u => ({ ...publicUser(u), pushOn: pushOn.has(u.id) }))
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    return send(res, 200, { users: list, today: tzNow().day });
  }

  // アカウント追加 { name, id?, data? }
  if (p === '/api/users' && M === 'POST') {
    const b = await readBody(req);
    const name = str(b.name, 30).trim();
    if (!name) throw new HttpError(400, '名前を入力してください');
    let id = str(b.id, 40).trim().toLowerCase();
    if (id && !ID_RE.test(id)) throw new HttpError(400, 'IDは半角英数字・_・- の3〜20文字にしてください（空欄なら自動で決めます）');
    const data = cleanData(b.data || {});
    for (let i = 0; i < 5; i++) {
      const uidv = id || newId();
      const user = { id: uidv, name, createdAt: Date.now(), summary: summarize(data) };
      if (await store.createUser(user)) {
        await store.setData(uidv, { ...data, updatedAt: Date.now() });
        return send(res, 200, { user: publicUser(user) });
      }
      if (id) throw new HttpError(409, 'そのIDはすでに使われています');
    }
    throw new HttpError(500, 'IDを作れませんでした。もう一度試してください');
  }

  // 通知の公開鍵
  if (p === '/api/push/key' && M === 'GET') return send(res, 200, { publicKey: await initPush() });

  // 毎時、Cloud Scheduler から呼ぶ：設定した時刻に、今日まだの人へ自動リマインド（1日1回まで）
  if (p === '/api/cron/reminders' && (M === 'POST' || M === 'GET')) {
    if (process.env.CRON_SECRET && req.headers['x-cron-secret'] !== process.env.CRON_SECRET && url.searchParams.get('key') !== process.env.CRON_SECRET) {
      throw new HttpError(403, 'forbidden');
    }
    const { day, hour } = tzNow();
    const force = url.searchParams.get('hour');
    const atHour = force != null && force !== '' ? Number(force) : hour;
    let checked = 0, sent = 0;
    for (const { name, doc } of await store.listDocs('push/')) {
      const id = name.slice(5), d = Object.assign(emptyPush(), doc);
      if (!d.reminder.enabled || d.reminder.hour !== atHour || d.lastAutoDay === day || !d.subs.length) continue;
      checked++;
      await store.putDoc(name, { ...d, lastAutoDay: day });
      const u = await store.getUser(id);
      if (!u) continue;
      const days = (u.summary && u.summary.days) || [];
      if (days.includes(day)) continue;               // 今日もう練習した人には送らない
      sent += await sendPush(id, reminderPayload(days, day));
    }
    return send(res, 200, { ok: true, day, hour: atHour, checked, sent });
  }

  const m = userPath.exec(p);
  if (m) {
    const id = m[1], sub = m[2] || '', isData = sub === '/data';
    if (sub && !['/data', '/push', '/push/test', '/reminder', '/nudge'].includes(sub)) throw new HttpError(404, 'Not found');
    const u = await store.getUser(id);
    if (!u) throw new HttpError(404, 'そのアカウントは見つかりません（削除された可能性があります）');

    if (sub === '' && M === 'GET') {        // その人のメニューと記録
      const data = (await store.getData(id)) || cleanData({});
      return send(res, 200, { user: publicUser(u), programs: data.programs, history: data.history, settings: data.settings });
    }
    if (sub === '' && M === 'PUT') {        // 名前変更
      const b = await readBody(req);
      const name = str(b.name, 30).trim();
      if (!name) throw new HttpError(400, '名前を入力してください');
      await store.updateUser(id, { name });
      return send(res, 200, { user: publicUser({ ...u, name }) });
    }
    if (sub === '' && M === 'DELETE') {     // アカウント削除（記録・通知登録も消える）
      await store.deleteUser(id);
      await store.deleteDoc(pushDocName(id));
      return send(res, 200, { ok: true });
    }
    if (isData && M === 'PUT') {           // データ保存
      const data = cleanData(await readBody(req));
      const updatedAt = Date.now();
      await store.setData(id, { ...data, updatedAt });
      await store.updateUser(id, { summary: summarize(data) });
      return send(res, 200, { ok: true, updatedAt });
    }

    // ---- 通知 ----
    if (sub === '/push' && M === 'GET') {     // 通知の設定状況（ep = この端末の登録のハッシュ）
      const d = await getPush(id), ep = url.searchParams.get('ep');
      return send(res, 200, { devices: d.subs.length, reminder: d.reminder, thisDevice: !!ep && d.subs.some(x => sha(x.endpoint) === ep) });
    }
    if (sub === '/push' && M === 'PUT') {     // この端末を通知先に登録
      const b = await readBody(req), s = b.subscription || {};
      if (!PUSH_HOST_RE.test(str(s.endpoint, 1000)) || !s.keys || !s.keys.p256dh || !s.keys.auth) throw new HttpError(400, '通知の登録情報が正しくありません');
      const entry = { endpoint: str(s.endpoint, 1000), keys: { p256dh: str(s.keys.p256dh, 200), auth: str(s.keys.auth, 100) }, addedAt: Date.now() };
      const d = await getPush(id);
      d.subs = d.subs.filter(x => x.endpoint !== entry.endpoint).concat(entry).slice(-10);
      await store.putDoc(pushDocName(id), d);
      return send(res, 200, { ok: true, devices: d.subs.length, reminder: d.reminder });
    }
    if (sub === '/push' && M === 'DELETE') {  // この端末の登録を外す
      const b = await readBody(req), d = await getPush(id);
      d.subs = d.subs.filter(x => x.endpoint !== str(b.endpoint, 1000));
      await store.putDoc(pushDocName(id), d);
      return send(res, 200, { ok: true, devices: d.subs.length });
    }
    if (sub === '/push/test' && M === 'POST') {
      const sent = await sendPush(id, { title: 'KOSO REN TRAINING', body: '通知のテストです。これが届けば設定完了！', tag: 'test', url: '/' });
      if (!sent) throw new HttpError(409, '通知を送れる端末がありません。もう一度「通知をオンにする」を押してください');
      return send(res, 200, { ok: true, sent });
    }
    if (sub === '/reminder' && M === 'PUT') { // 毎日の自動リマインド設定
      const b = await readBody(req), d = await getPush(id);
      d.reminder = { enabled: !!b.enabled, hour: num(b.hour, 5, 23) };
      await store.putDoc(pushDocName(id), d);
      return send(res, 200, { ok: true, reminder: d.reminder });
    }
    if (sub === '/nudge' && M === 'POST') {   // つつく { from }
      const b = await readBody(req), fromId = str(b.from, 20);
      const from = ID_RE.test(fromId) ? await store.getUser(fromId) : null;
      if (!from) throw new HttpError(400, 'つつく人のアカウントが見つかりません');
      if (fromId === id) throw new HttpError(400, '自分はつつけません');
      const { day } = tzNow(), days = (u.summary && u.summary.days) || [];
      if (days.includes(day)) throw new HttpError(409, `${u.name}さんは今日もう練習済みです 👏`);
      const d = await getPush(id);
      if (!d.subs.length) throw new HttpError(409, `${u.name}さんは通知をオンにしていません`);
      // 何回でもつつける。連打で通知が重ならないよう、同じ相手へは30秒あける
      const last = typeof d.nudges[fromId] === 'number' ? d.nudges[fromId] : 0;
      if (Date.now() - last < NUDGE_GAP_MS) throw new HttpError(429, `${u.name}さんをつついたばかりです。少し待ってからもう一度どうぞ`);
      const st = streakOf(days, day);
      const sent = await sendPush(id, {
        title: `👉 ${from.name}さんがつついています`,
        body: st > 0 ? `🔥${st + 1}日連続がかかってるよ！今日のコソ練をしよう` : '一緒にコソ練しよう！今日の1メニューから',
        tag: `nudge-${fromId}`, url: '/',
      });
      if (!sent) throw new HttpError(409, `${u.name}さんに通知を届けられませんでした`);
      const d2 = await getPush(id);           // 届いたときだけ「今日つついた」を記録
      d2.nudges[fromId] = Date.now();
      await store.putDoc(pushDocName(id), d2);
      return send(res, 200, { ok: true });
    }
  }

  throw new HttpError(404, 'Not found');
}

/* ---------------- static ---------------- */
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json',
};
function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/index.html';
  let file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    file = path.join(PUBLIC, 'index.html');
  }
  const ext = path.extname(file);
  // アプリ本体（html/js/css/manifest）は毎回更新を確認する。画像だけ1時間キャッシュ
  const noCache = ['.html', '.js', '.css', '.webmanifest'].includes(ext);
  res.writeHead(200, {
    'Content-Type': TYPES[ext] || 'application/octet-stream',
    'Cache-Control': noCache ? 'no-cache' : 'public, max-age=3600',
    'X-Content-Type-Options': 'nosniff',
  });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
}

/* ---------------- server ---------------- */
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    try { await api(req, res, url); }
    catch (e) {
      if (!(e instanceof HttpError)) console.error(e);
      send(res, e.status || 500, { error: e.status ? e.message : 'サーバーエラーが発生しました' });
    }
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  serveStatic(req, res, url);
}).listen(PORT, () => { console.log(`listening on :${PORT}`); redateAll().catch(e => console.error('redate', e)); });

// 起動時に一度だけ：全員の記録を「夜中1時までは前日」の区切りで付け直し、メンバー一覧の集計も作り直す
// （本人がアプリを開いて保存するまで古い日付のままだった人の分も直す）
async function redateAll() {
  if (!store || !(await store.createDoc('migrations/day1am', { at: Date.now() }))) return;
  let n = 0;
  for (const u of await store.listUsers()) {
    const old = await store.getData(u.id);
    if (!old) continue;
    const data = cleanData(old);
    await store.setData(u.id, { ...data, updatedAt: old.updatedAt || Date.now() });
    await store.updateUser(u.id, { summary: summarize(data) });
    n++;
  }
  console.log(`redated history for ${n} users`);
}
