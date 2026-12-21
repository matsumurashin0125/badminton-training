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
const poseDoc = name => 'poses/' + crypto.createHash('sha1').update(String(name)).digest('hex').slice(0, 20);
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
  if (p.fav === true) out.fav = true;   // お気に入り
  return out;
}
function cleanData(d) {
  return {
    programs: (Array.isArray(d.programs) ? d.programs : []).slice(0, 300).map(cleanProgram),
    history: (Array.isArray(d.history) ? d.history : []).slice(-3000).map(h => ({
      id: str(h.id, 20), day: str(h.day, 10), at: num(h.at, 0, 9e15), programId: str(h.programId, 20),
      name: str(h.name, 40), sec: num(h.sec, 0, 86400), items: num(h.items, 0, 100),
      ...(h.signals ? { signals: num(h.signals, 0, 100000) } : {}),
      ...(h.video ? { video: true } : {}),
      ...(Array.isArray(h.cats) ? { cats: [...new Set(h.cats.filter(c => ['core', 'foot', 'stretch'].includes(c)))] } : {}),
    })).map(h => (h.at ? { ...h, day: tzNow(new Date(h.at)).day } : h))   // 練習時刻から日付を付け直す（夜中1時までは前日）
      .filter(h => /^\d{4}-\d{2}-\d{2}$/.test(h.day)),
    settings: { voice: !(d.settings && d.settings.voice === false), fig: d.settings && d.settings.fig === 'pict' ? 'pict' : 'video' },
    delLog: (Array.isArray(d.delLog) ? d.delLog : []).slice(-3000).map(x => str(x, 20)).filter(Boolean),
    delProgs: (Array.isArray(d.delProgs) ? d.delProgs : []).slice(-3000).map(x => str(x, 20)).filter(Boolean),
    ogaAdded: (Array.isArray(d.ogaAdded) ? d.ogaAdded : []).slice(0, 500).map(x => str(x, 60)).filter(Boolean),
  };
}
// メンバー一覧用の集計（連続日数はクライアント側で days から計算）
// その日にやった種類：t=体幹・フットワーク r=両方（虹） s=ストレッチ o=不明
function kindOf(cats) {
  const t = cats.has('core') || cats.has('foot'), st = cats.has('stretch');
  return t && st ? 'r' : t ? 't' : st ? 's' : 'o';
}
function catEntries(data, since = '') {
  const progs = new Map(data.programs.map(p => [p.id, p]));
  return data.history.filter(h => h.day >= since).map(h => ({ day: h.day, cats: h.cats || ((progs.get(h.programId) || {}).items || []).map(i => i.category || 'core') }));
}
function dayKinds(data, since = '') {
  const by = {};
  for (const e of catEntries(data, since)) { (by[e.day] ||= new Set()); e.cats.forEach(c => by[e.day].add(c)); }
  return Object.fromEntries(Object.entries(by).map(([d, c]) => [d, kindOf(c)]));
}
// 練習した日＋取り返した日（連続日数の計算用）
const effDays = (u, today) => [...Makeup.allDays((u.summary && u.summary.days) || [], (u.summary && u.summary.credits) || {}, today)];
function summarize(data) {
  const days = [...new Set(data.history.map(h => h.day))].sort().slice(-400);
  const last = data.history.reduce((a, h) => Math.max(a, h.at), 0);
  const since = days.length ? days[Math.max(0, days.length - 60)] : '';
  return {
    days, kinds: dayKinds(data, since), credits: Makeup.credits(catEntries(data, since)), total: data.history.length,
    totalSec: data.history.reduce((a, h) => a + h.sec, 0),
    lastAt: last || null, programCount: data.programs.length,
  };
}
const publicUser = u => ({
  id: u.id, name: u.name, createdAt: u.createdAt,
  summary: u.summary || { days: [], kinds: {}, total: 0, totalSec: 0, lastAt: null, programCount: 0 },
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
const emptyPush = () => ({ subs: [], apps: {}, inbox: [], reminder: { enabled: true, hour: 22 }, nudges: {}, praises: {}, lastAutoDay: null });
// Androidアプリ：Web Push の代わりに、通知を受け取り箱（inbox）に入れておき、アプリが15分ごとに取りに来る
const APP_TTL = 21 * 86400000;
const appDevices = d => Object.entries(d.apps || {}).filter(([, t]) => Date.now() - t < APP_TTL).map(([k]) => k);
const canNotify = d => d.subs.length > 0 || appDevices(d).length > 0;
async function deliver(id, payload) {
  let sent = await sendPush(id, payload).catch(() => 0);
  const d = await getPush(id);
  if (appDevices(d).length) {
    d.inbox = [...(d.inbox || []), { at: Date.now(), title: payload.title, body: payload.body, tag: payload.tag || '' }].slice(-20);
    await store.putDoc(pushDocName(id), d);
    sent++;
  }
  return sent;
}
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

// ---- Android（KWGT）用ウィジェット画像：iPhone版（widget.js）と同じ見た目を SVG で組んで PNG にする ----
const Lion = require('./public/lion.js');
const Makeup = require('./public/makeup.js');
const SyncMerge = require('./public/merge.js');
let posesCache = null;
function poses() {
  if (posesCache) return posesCache;
  try { posesCache = JSON.parse(fs.readFileSync(path.join(__dirname, 'public', 'mascot', 'poses.json'), 'utf8')); } catch (e) { posesCache = {}; }
  return posesCache;
}
function lionFor(me, seed) {
  const now = new Date(), hour = tzNow(now).hour;
  const month = Number(new Intl.DateTimeFormat('en-CA', { timeZone: APP_TZ, month: 'numeric' }).format(now));
  return Lion.pick(poses(), { done: !!me.today, st: me.streak, seed, month, hour });
}
// 看板のライオンに「○日達成！」を書き込んだ画像（作ったものは覚えておく）
const signCache = new Map();
async function signPng(id, n) {
  const key = `${id}/${n}`;
  if (signCache.has(key)) return signCache.get(key);
  const v = poses()[id];
  if (!v || !v.sign) throw new HttpError(404, 'not found');
  const sharp = require('sharp');
  const base = fs.readFileSync(path.join(__dirname, 'public', 'mascot', id + '.png'));
  const { width: W, height: H } = await sharp(base).metadata();
  const [x, y, w, h] = v.sign, text = `${n}日達成！`;
  const fs_ = Math.max(10, Math.min(h * 0.55, (w * 0.92) / ([...text].length * 0.98)));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><text x="${x + w / 2}" y="${y + h / 2}" dominant-baseline="central" text-anchor="middle" font-size="${fs_.toFixed(1)}" font-family="Noto Sans CJK JP, Noto Sans JP, Noto Sans CJK SC, sans-serif" font-weight="900" fill="#1d6e2f">${text}</text></svg>`;
  const png = await sharp(base).composite([{ input: Buffer.from(svg), top: 0, left: 0 }]).png().toBuffer();
  if (signCache.size > 500) signCache.clear();
  signCache.set(key, png);
  return png;
}
const xmlEsc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function widgetPng(data, size) {
  const sharp = require('sharp');
  const fam = ['small', 'medium', 'large'].includes(size) ? size : 'medium';
  const me = data.me, st = me.streak, done = me.today;
  const L = data.lion || lionFor(me, data.day + me.name), mile = done && Lion.isMile(st);
  const theme = mile ? ['#ff9600', '#e03131'] : done ? ['#58cc02', '#2f9e44'] : st > 0 ? ['#6a2bb5', '#e0825a'] : ['#0b1a5c', '#2643c8'];
  const msg = done ? (mile ? `${st}日達成！すごい！` : '今日もナイス！') : st > 0 ? `今日やれば ${st + 1}日！` : '今日から始めよう';
  let lion = '';
  try {
    const buf = L.sign ? await signPng(L.id, st) : fs.readFileSync(path.join(__dirname, 'public', 'mascot', L.id + '.png'));
    lion = 'data:image/png;base64,' + buf.toString('base64');
  } catch (e) {}
  const W = fam === 'small' ? 400 : 800, H = fam === 'small' ? 400 : fam === 'large' ? 840 : 376;
  const F = `font-family="Noto Sans CJK JP, Noto Sans JP, Noto Sans CJK SC, sans-serif" font-weight="700"`;
  // 炎とチェックの色：t=体幹・フットワーク（赤） s=ストレッチ（青） r=両方（虹） o=いつもの
  // 炎は public/flame の絵（t=体幹・フットワーク 赤／s=ストレッチ 青／r=両方 虹／o=いつもの）
  const flameUri = {};
  for (const k of ['o', 't', 's', 'r']) { try { flameUri[k] = 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, 'public', 'flame', k + '.png')).toString('base64'); } catch (e) {} }
  const dotFill = k => (k === 'r' ? 'url(#rbd)' : k === 't' ? '#ff4b4b' : k === 's' ? '#1cb0f6' : '#ff9600');
  const flame = (x, y, s, k = 'o') => { const z = 64 * s; return flameUri[k] || flameUri.o ? `<image href="${flameUri[k] || flameUri.o}" x="${x - z / 2}" y="${y - z * 0.6}" width="${z}" height="${z}"/>` : ''; };
  const fsc = d => Lion.flameScale(d, tzNow().hour);
  const todayK = done ? (me.week[me.week.length - 1] || {}).kind || 'o' : 'o';
  const gold = '#ffd43b', soft = 'rgba(255,255,255,.85)';
  let o = `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${theme[0]}"/><stop offset="1" stop-color="${theme[1]}"/></linearGradient><linearGradient id="rb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b44dff"/><stop offset=".25" stop-color="#3b82ff"/><stop offset=".5" stop-color="#22c55e"/><stop offset=".75" stop-color="#facc15"/><stop offset="1" stop-color="#ff3b30"/></linearGradient><linearGradient id="rbd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff4b4b"/><stop offset=".25" stop-color="#ffd43b"/><stop offset=".5" stop-color="#58cc02"/><stop offset=".75" stop-color="#1cb0f6"/><stop offset="1" stop-color="#a560f0"/></linearGradient></defs>`;
  o += `<rect width="${W}" height="${H}" rx="${fam === 'small' ? 44 : 48}" fill="url(#bg)"/>`;
  if (fam === 'small') {
    o += flame(52, 62, 1.2 * fsc(done), todayK) + `<text x="88" y="92" font-size="64" ${F} fill="${done ? gold : '#fff'}">${st}日</text>`;
    o += `<text x="28" y="136" font-size="24" ${F} fill="${soft}">${xmlEsc(msg)}</text>`;
    if (lion) o += `<image href="${lion}" x="150" y="150" width="240" height="240"/>`;
    const days = me.week.slice(-4);
    days.forEach((x, i) => {
      const cx = 40, cy = 186 + i * 52;
      o += `<text x="${cx - 26}" y="${cy + 8}" font-size="20" ${F} fill="#fff">${x.d}</text>`;
      o += `<circle cx="${cx + 18}" cy="${cy}" r="18" fill="${x.done ? dotFill(x.kind) : x.filled ? '#fff' : 'rgba(0,0,0,.22)'}" ${x.filled ? 'stroke="#ff4b4b" stroke-width="3" stroke-dasharray="5 4"' : ''} ${i === days.length - 1 && !x.done ? `stroke="${gold}" stroke-width="3"` : ''}/>`;
      if (x.done) o += `<path d="M${cx + 10} ${cy} l6 6 l11 -12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    });
  } else {
    o += flame(64, 70, 1.5 * fsc(done), todayK) + `<text x="104" y="104" font-size="78" ${F} fill="${done ? gold : '#fff'}">${st}日</text>`;
    o += `<text x="36" y="158" font-size="30" ${F} fill="${soft}">${xmlEsc(msg)}</text>`;
    me.week.forEach((x, i) => {
      const cx = 64 + i * 66, cy = 270;
      o += `<text x="${cx}" y="226" font-size="22" ${F} fill="#fff" text-anchor="middle">${x.d}</text>`;
      o += `<circle cx="${cx}" cy="${cy}" r="25" fill="${x.done ? dotFill(x.kind) : x.filled ? '#fff' : 'rgba(0,0,0,.22)'}" ${x.filled ? 'stroke="#ff4b4b" stroke-width="4" stroke-dasharray="6 5"' : ''} ${i === 6 && !x.done ? `stroke="${gold}" stroke-width="4"` : ''}/>`;
      if (x.filled) o += `<text x="${cx}" y="${cy + 9}" font-size="26" ${F} fill="#ff4b4b" text-anchor="middle">↺</text>`;
      if (x.done) o += `<path d="M${cx - 11} ${cy} l8 8 l14 -16" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
    });
    if (lion) o += `<image href="${lion}" x="530" y="66" width="260" height="260"/>`;
    if (fam === 'large') {
      let y = 400;
      if (data.menus && data.menus.length) {
        o += `<text x="36" y="${y}" font-size="22" ${F} fill="${soft}">よく使うメニュー（タップして選ぶ）</text>`; y += 16;
        data.menus.slice(0, 3).forEach((m, i) => {
          const x = 36 + i * 248;
          o += `<rect x="${x}" y="${y}" width="232" height="92" rx="22" fill="rgba(255,255,255,.2)"/>`;
          o += `<text x="${x + 18}" y="${y + 38}" font-size="20" ${F} fill="${gold}">▶</text>`;
          const nm = [...m.name]; const l1 = nm.slice(0, 9).join(''), l2 = nm.length > 9 ? nm.slice(9, 17).join('') + (nm.length > 17 ? '…' : '') : '';
          o += `<text x="${x + 18}" y="${y + 66}" font-size="24" ${F} fill="#fff">${xmlEsc(l2 ? l1 : m.name)}</text>`;
          if (l2) o += `<text x="${x + 18}" y="${y + 86}" font-size="18" ${F} fill="${soft}">${xmlEsc(l2)}</text>`;
        });
        y += 132;
      }
      if (data.others && data.others.length) {
        o += `<text x="36" y="${y}" font-size="22" ${F} fill="${soft}">みんな</text>`; y += 44;
        data.others.slice(0, data.menus && data.menus.length ? 3 : 4).forEach(x => {
          o += `<text x="36" y="${y}" font-size="30" ${F} fill="#fff">${xmlEsc(x.name.slice(0, 12))}</text>`;
          o += `<text x="560" y="${y}" font-size="24" ${F} fill="${x.today ? gold : soft}" text-anchor="end">${x.today ? '✓今日済' : '—'}</text>`;
          o += flame(640, y - 14, .7 * fsc(x.today), x.today ? x.kind : 'o') + `<text x="664" y="${y}" font-size="28" ${F} fill="${gold}">${x.streak}</text>`;
          y += 52;
        });
      }
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${o}</svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function widgetInfo(id) {
  const users = await store.listUsers();
  const me = users.find(u => u.id === id);
  if (!me) throw new HttpError(404, 'アカウントが見つかりません');
  const { day } = tzNow();
  const shift = (k, n) => { const d = new Date(k + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const info = u => {
    const days = new Set(effDays(u, day));
    let k = days.has(day) ? day : shift(day, -1), n = 0;
    while (days.has(k)) { n++; k = shift(k, -1); }
    const kinds = (u.summary && u.summary.kinds) || {};
    const real = new Set((u.summary && u.summary.days) || []);
    return { id: u.id, name: u.name, streak: n, today: real.has(day), kind: real.has(day) ? (kinds[day] || 'o') : null };
  };
  const fl = Makeup.fill((me.summary && me.summary.days) || [], (me.summary && me.summary.credits) || {}, day).filled;
  const week = [...Array(7)].map((_, i) => { const k = shift(day, i - 6); const done = new Set((me.summary && me.summary.days) || []).has(k); return { d: '日月火水木金土'[new Date(k + 'T00:00:00Z').getUTCDay()], done, filled: !done && !!fl[k], kind: done ? ((me.summary && me.summary.kinds) || {})[k] || 'o' : null }; });
  const others = users.filter(u => u.id !== me.id).sort((a, b) => ((b.summary && b.summary.lastAt) || 0) - ((a.summary && a.summary.lastAt) || 0)).slice(0, 4).map(info);
  // 最近よく使うメニュー（直近40回を新しいほど重く数えて上位3つ。今もあるメニューだけ）
  const data = (await store.getData(me.id).catch(() => null)) || {};
  const progs = new Map((Array.isArray(data.programs) ? data.programs : []).map(x => [x.id, x]));
  const score = new Map();
  (Array.isArray(data.history) ? data.history : []).slice(-40).reverse().forEach((h, i) => {
    if (progs.has(h.programId)) score.set(h.programId, (score.get(h.programId) || 0) + 1 / (1 + i * 0.15));
  });
  const menus = [...score].sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([id]) => {
      const pr = progs.get(id), cs = [...new Set((pr.items || []).map(i => i.category).filter(c => ['core', 'foot', 'stretch'].includes(c)))];
      return { id, name: pr.name, video: !!pr.video, cat: cs.length === 1 ? cs[0] : 'mix' };
    });
  const lion = lionFor({ today: info(me).today, streak: info(me).streak }, day + id);
  return { me: { ...info(me), week }, others, day, menus, lion };
}

async function api(req, res, url) {
  const p = url.pathname, M = req.method;
  if (!store) throw new HttpError(503, '保存先が設定されていません。Cloud Run の環境変数 BUCKET に Cloud Storage のバケット名を設定してください');

  // ホーム画面ウィジェット（Scriptable）用：自分の連続日数・今日済み・今週と、ほかのメンバーの状況
  const wm = p.match(/^\/api\/widget\/([\w-]{1,40})$/);
  if (wm && M === 'GET') return send(res, 200, await widgetInfo(wm[1]));
  // 看板ライオン（○日達成！入り）
  const sm = p.match(/^\/mascot\/sign\/([a-z]\d{2})\/(\d{1,5})\.png$/);
  if (sm && M === 'GET') {
    const png = await signPng(sm[1], Number(sm[2]));
    res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' });
    return res.end(png);
  }
  // Android（KWGT）用：同じ内容を1枚の画像にして返す。?size=small|medium|large
  const wp = p.match(/^\/api\/widget\/([\w-]{1,40})\.png$/);
  if (wp && M === 'GET') {
    const png = await widgetPng(await widgetInfo(wp[1]), url.searchParams.get('size'));
    res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' });
    return res.end(png);
  }

  // 骨格（自分で撮ったストレッチの動き）。メニュー名ごとに1つ、みんなで共有
  if (p === '/api/poses' && M === 'GET') return send(res, 200, { items: (await store.getDoc('poses/index')) || {} });
  if (p === '/api/poses/one' && M === 'GET') {
    const doc = await store.getDoc(poseDoc(str(url.searchParams.get('name'), 60)));
    if (!doc) throw new HttpError(404, 'まだ登録されていません');
    return send(res, 200, doc);
  }
  if (p === '/api/poses' && M === 'PUT') {
    const b = await readBody(req);
    const name = str(b.name, 60).trim();
    const fps = num(b.fps, 1, 30);
    const frames = Array.isArray(b.frames) ? b.frames.slice(0, 1200) : [];
    if (!name || frames.length < 2 || !frames.every(f => Array.isArray(f) && f.length === 27 && f.every(v => typeof v === 'number' && isFinite(v))))
      throw new HttpError(400, '骨格のデータが正しくありません');
    const doc = { name, fps, frames: frames.map(f => f.map(v => Math.round(v * 10) / 10)), by: str(b.by, 30), at: Date.now() };
    await store.putDoc(poseDoc(name), doc);
    const idx = (await store.getDoc('poses/index')) || {};
    idx[name] = { at: doc.at, by: doc.by, sec: Math.round(frames.length / fps * 10) / 10 };
    await store.putDoc('poses/index', idx);
    return send(res, 200, { ok: true, at: doc.at });
  }
  if (p === '/api/poses' && M === 'DELETE') {
    const name = str(url.searchParams.get('name'), 60);
    const idx = (await store.getDoc('poses/index')) || {};
    delete idx[name];
    await store.putDoc('poses/index', idx);
    await store.deleteDoc(poseDoc(name)).catch(() => {});
    return send(res, 200, { ok: true });
  }

  // アカウント一覧
  if (p === '/api/users' && M === 'GET') {
    const [users, pushes] = await Promise.all([store.listUsers(), store.listDocs('push/').catch(() => [])]);
    const pushOn = new Set(pushes.filter(x => canNotify(Object.assign(emptyPush(), x.doc))).map(x => x.name.slice(5)));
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
      if (!d.reminder.enabled || d.reminder.hour !== atHour || d.lastAutoDay === day || !canNotify(d)) continue;
      checked++;
      await store.putDoc(name, { ...d, lastAutoDay: day });
      const u = await store.getUser(id);
      if (!u) continue;
      const days = (u.summary && u.summary.days) || [];
      if (days.includes(day)) continue;               // 今日もう練習した人には送らない
      sent += await deliver(id, reminderPayload(effDays(u, day), day));
    }
    return send(res, 200, { ok: true, day, hour: atHour, checked, sent });
  }

  const m = userPath.exec(p);
  if (m) {
    const id = m[1], sub = m[2] || '', isData = sub === '/data';
    if (sub && !['/data', '/push', '/push/test', '/push/app', '/push/inbox', '/reminder', '/nudge', '/praise', '/handoff'].includes(sub)) throw new HttpError(404, 'Not found');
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
      // 古い端末から送られても記録が消えないよう、サーバーにある分と足し合わせて保存する
      const incoming = cleanData(await readBody(req));
      const old = await store.getData(id);
      const data = cleanData(SyncMerge.merge(old ? cleanData(old) : {}, incoming, true));
      const updatedAt = Date.now();
      await store.setData(id, { ...data, updatedAt });
      await store.updateUser(id, { summary: summarize(data) });
      return send(res, 200, { ok: true, updatedAt, data });
    }

    // ---- 通知 ----
    if (sub === '/push' && M === 'GET') {     // 通知の設定状況（ep = この端末の登録のハッシュ）
      const d = await getPush(id), ep = url.searchParams.get('ep'), app = url.searchParams.get('app');
      return send(res, 200, { devices: d.subs.length + appDevices(d).length, reminder: d.reminder,
        thisDevice: (!!ep && d.subs.some(x => sha(x.endpoint) === ep)) || (!!app && appDevices(d).includes(app)) });
    }
    if (sub === '/push/app' && M === 'PUT') {     // Androidアプリをこの人の通知先に登録 { device }
      const b = await readBody(req), dev = str(b.device, 40);
      if (!/^[\w-]{8,40}$/.test(dev)) throw new HttpError(400, 'bad device');
      const d = await getPush(id); d.apps = { ...(d.apps || {}), [dev]: Date.now() };
      await store.putDoc(pushDocName(id), d);
      return send(res, 200, { ok: true });
    }
    if (sub === '/handoff' && M === 'GET') {     // ウィジェットから預かった操作を受け取る（2分以内・1回だけ）
      const h = await store.getDoc('handoff/' + id);
      if (h) await store.deleteDoc('handoff/' + id);
      return send(res, 200, { action: h && Date.now() - h.at < 120000 ? { start: h.start || null, nudge: h.nudge || null, praise: h.praise || null, pick: !!h.pick } : null });
    }
    if (sub === '/push/app' && M === 'DELETE') {  // Androidアプリの通知をやめる ?device=
      const dev = url.searchParams.get('device') || '';
      const d = await getPush(id); if (d.apps) delete d.apps[dev];
      await store.putDoc(pushDocName(id), d);
      return send(res, 200, { ok: true });
    }
    if (sub === '/push/inbox' && M === 'GET') {   // Androidアプリが取りに来る通知 ?since=ミリ秒&device=
      const since = Number(url.searchParams.get('since')) || 0, dev = url.searchParams.get('device') || '';
      const d = await getPush(id);
      if (/^[\w-]{8,40}$/.test(dev) && d.apps && d.apps[dev] && Date.now() - d.apps[dev] > 3600000) {   // 1時間に1回だけ「まだ使っている」を記録
        d.apps[dev] = Date.now(); await store.putDoc(pushDocName(id), d);
      }
      return send(res, 200, { items: (d.inbox || []).filter(x => x.at > since), now: Date.now() });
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
      const sent = await deliver(id, { title: 'KOSO REN TRAINING', body: '通知のテストです。これが届けば設定完了！', tag: 'test', url: '/' });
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
      const { day } = tzNow(), days = effDays(u, day);
      if (days.includes(day)) throw new HttpError(409, `${u.name}さんは今日もう練習済みです 👏`);
      const d = await getPush(id);
      if (!canNotify(d)) throw new HttpError(409, `${u.name}さんは通知をオンにしていません`);
      // 何回でもつつける。連打で通知が重ならないよう、同じ相手へは30秒あける
      const last = typeof d.nudges[fromId] === 'number' ? d.nudges[fromId] : 0;
      if (Date.now() - last < NUDGE_GAP_MS) throw new HttpError(429, `${u.name}さんをつついたばかりです。少し待ってからもう一度どうぞ`);
      const st = streakOf(days, day);
      const sent = await deliver(id, {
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
    if (sub === '/praise' && M === 'POST') {  // ❤️ ほめる { from }：今日できた人へ、ほめるメッセージを届ける
      const b = await readBody(req), fromId = str(b.from, 20);
      const from = ID_RE.test(fromId) ? await store.getUser(fromId) : null;
      if (!from) throw new HttpError(400, '送る人のアカウントが見つかりません');
      if (fromId === id) throw new HttpError(400, '自分には送れません');
      const { day } = tzNow(), days = effDays(u, day);
      if (!days.includes(day)) throw new HttpError(409, `${u.name}さんはまだ今日の練習前です`);
      const d = await getPush(id);
      if (!canNotify(d)) throw new HttpError(409, `${u.name}さんは通知をオンにしていません`);
      const praises = d.praises || {}, last = typeof praises[fromId] === 'number' ? praises[fromId] : 0;
      if (Date.now() - last < NUDGE_GAP_MS) throw new HttpError(429, `${u.name}さんに送ったばかりです。少し待ってからもう一度どうぞ`);
      const st = streakOf(days, day);
      const PRAISE = ['今日もえらい！その積み重ねが強さになる', 'ナイスコソ練！かっこいい！', 'やりきったね！最高！', 'コツコツ続けてて本当にすごい！', '今日もちゃんとやった！さすが！'];
      const sent = await deliver(id, {
        title: `❤️ ${from.name}さんから`,
        body: (st >= 2 ? `🔥${st}日連続すごい！` : '') + PRAISE[Math.floor(Math.random() * PRAISE.length)],
        tag: `praise-${fromId}`, url: '/',
      });
      if (!sent) throw new HttpError(409, `${u.name}さんに届けられませんでした`);
      const d2 = await getPush(id);
      d2.praises = Object.assign(d2.praises || {}, { [fromId]: Date.now() });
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
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/mascot/sign/')) {
    try { await api(req, res, url); }
    catch (e) {
      if (!(e instanceof HttpError)) console.error(e);
      send(res, e.status || 500, { error: e.status ? e.message : 'サーバーエラーが発生しました' });
    }
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  // iPhoneウィジェットから：操作を預かって、ホーム画面のアプリ（webapp://）を開く。開けなければ今までどおりSafariで続ける
  if (url.pathname === '/go' && req.method === 'GET') {
    const q = url.searchParams, as = q.get('as') || '';
    const clean = v => (v && /^[\w-]{1,40}$/.test(v) ? v : null);
    const action = { start: clean(q.get('start')), nudge: clean(q.get('nudge')), praise: clean(q.get('praise')), pick: q.get('pick') === '1', at: Date.now() };
    const fb = '/?' + new URLSearchParams(Object.fromEntries([['as', as], ...['start', 'nudge', 'praise', 'pick'].filter(k => q.get(k)).map(k => [k, q.get(k)])])).toString();
    // iPhoneでは webapp:// が「アドレスが無効」になって開けなかったので、そのまま Safari で続ける
    res.writeHead(302, { Location: fb, 'Cache-Control': 'no-store' });
    return res.end();
  }
  // Androidアプリがこのサイトを自分のものとして開くための証明（Trusted Web Activity）
  if (url.pathname === '/.well-known/assetlinks.json') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify([{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: 'com.kosoren.training',
      sha256_cert_fingerprints: ['3A:F2:87:FD:96:AB:16:55:32:8F:4B:C8:D8:9B:BF:FE:68:E4:8B:43:F5:DC:04:75:FE:33:34:AD:D3:71:95:6E'] } }]));
  }
  // Androidアプリ（GitHub Actions が作ってリリースに置いた最新のAPK）
  if (url.pathname === '/android') { res.writeHead(302, { Location: 'https://github.com/matsumurashin0125/badminton-training/releases/download/android-latest/koso-ren.apk' }); return res.end(); }
  serveStatic(req, res, url);
}).listen(PORT, () => { console.log(`listening on :${PORT}`); redateAll().catch(e => console.error('redate', e)).then(() => resummarize()).catch(e => console.error('resummarize', e)); });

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
// 起動時に一度だけ：メンバー一覧の集計に「その日にやった種類（色）」を足す
async function resummarize() {
  if (!store || !(await store.createDoc('migrations/kinds4', { at: Date.now() }))) return;
  let n = 0;
  for (const u of await store.listUsers()) {
    const d = await store.getData(u.id);
    if (!d) continue;
    await store.updateUser(u.id, { summary: summarize(cleanData(d)) }); n++;
  }
  console.log(`resummarized ${n} users`);
}
