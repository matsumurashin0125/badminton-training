// KOSO REN TRAINING ホーム画面ウィジェット本体（Scriptable）。
// 貼り付けたスクリプトが毎回これを読み込むので、ここを直せば全員のウィジェットが更新される。ID / BASE は呼び出し側から渡る
const fm = FileManager.local(), dir = fm.joinPath(fm.cacheDirectory(), 'kosoren');
if (!fm.fileExists(dir)) fm.createDirectory(dir);
let lastErr = '';
async function cached(name, load, save, read) {   // 取れなければ前回の分を使う（保存に失敗しても取れた分は使う）
  const f = fm.joinPath(dir, name);
  let v = null;
  try { v = await load(); } catch (e) { lastErr = String(e && e.message || e).slice(0, 60); }
  if (v != null) { try { save(f, v); } catch (e) {} return v; }
  try { return fm.fileExists(f) ? read(f) : null; } catch (e) { return null; }
}
const data = await cached(`data-${ID}.json`, () => new Request(`${BASE}/api/widget/${ID}`).loadJSON(),
  (f, v) => fm.writeString(f, JSON.stringify(v)), f => JSON.parse(fm.readString(f)));
const fam = config.widgetFamily || 'medium';
const me = data && data.me;
const st = me ? me.streak : 0, done = !!(me && me.today);
// その日の状況で表情を選ぶ（同じ日は同じ絵）
const POSES = {"done": ["a01", "a02", "a03", "a04", "a07", "a09", "a10", "a11", "b05", "b06", "c02", "c07", "c08", "c10", "c11", "c12", "d05", "d08", "d09", "d10", "d12", "e05", "e09", "e12", "f03", "f05", "f08", "f09", "f12", "g02", "g03", "g05", "g08"], "pending": ["a05", "a06", "a12", "b01", "b02", "b03", "c01", "c03", "c04", "c06", "d02", "d03", "d04", "d07", "d11", "e02", "e03", "e04", "e07", "e08", "e10", "e11", "f02", "f04", "f07", "f10", "f11", "g04", "g06", "h01", "h02", "h03", "h04", "h05", "h06", "h07", "h08", "h09", "h10", "h11", "h12", "i03", "i05", "i06", "i07", "i08", "i09", "i10", "i11", "i12"], "rest": ["a08", "b04", "b07", "b08", "b09", "c09", "d06", "e06", "f06", "i01", "i02", "i04"]};
const DAYS = {"3": ["c05", "j01"], "7": ["b10", "j02"], "10": ["d01", "j03"], "14": ["j04"], "30": ["e01", "j05"], "50": ["b11", "j06"], "100": ["b12", "f01", "j07"], "150": ["g01"], "200": ["j08"], "300": ["j09"], "365": ["j10"], "500": ["j11"], "1000": ["j12"]};
// 全ポーズの一覧を読み込めたら差し替える（読めなければ前回の分、それもなければ上の一覧）
const meta = await cached('poses.json', () => new Request(`${BASE}/mascot/poses.json`).loadJSON(),
  (f, v) => fm.writeString(f, JSON.stringify(v)), f => JSON.parse(fm.readString(f)));
if (meta) {
  const g = { done: [], pending: [], rest: [] }; for (const d in DAYS) delete DAYS[d];
  for (const k of Object.keys(meta)) { const v = meta[k]; if (v.group === 'milestone') { if (v.days) (DAYS[v.days] ||= []).push(k); continue; } const gr = v.group === 'hello' ? 'pending' : v.group; if (g[gr]) g[gr].push(k); }
  if (g.done.length && g.pending.length && g.rest.length) Object.assign(POSES, g);
}
const pick = (arr) => { const k = ((data && data.day) || '') + ID; let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0; return arr[h % arr.length]; };
const mile = !!(me && done && DAYS[st]);
const pose = !me ? pick(POSES.rest) : mile ? pick(DAYS[st]) : done ? pick(POSES.done) : st > 0 ? pick(POSES.pending) : pick(POSES.rest);
// ライオンの画像。読めなければ同じグループのほかの絵 → 最初の絵の順に試す
const loadLion = k => cached(`lion-${k}.png`, () => new Request(`${BASE}/mascot/${k}.png`).loadImage(),
  (f, v) => fm.writeImage(f, v), f => fm.readImage(f));
let img = null;
for (const k of [pose, pick(POSES.done), 'a01'].filter((x, i, a) => x && a.indexOf(x) === i)) { img = await loadLion(k); if (img) break; }

const THEME = mile ? ['#ff9600', '#e03131']
  : done ? ['#58cc02', '#2f9e44'] : st > 0 ? ['#6a2bb5', '#e0825a'] : ['#0b1a5c', '#2643c8'];
const w = new ListWidget();
const g = new LinearGradient(); g.colors = THEME.map(c => new Color(c)); g.locations = [0, 1];
g.startPoint = new Point(0, 0); g.endPoint = new Point(1, 1); w.backgroundGradient = g;
w.url = `${BASE}/?as=${encodeURIComponent(ID)}`;           // 開いても自分のアカウントのまま
w.setPadding(14, 16, 12, 10);
w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
const WHITE = Color.white(), SOFT = new Color('#ffffff', 0.82), GOLD = new Color('#ffd43b');
const txt = (st_, s, size, color, weight = 'heavy') => {
  const t = st_.addText(s); t.font = weight === 'heavy' ? Font.heavyRoundedSystemFont(size) : Font.semiboldRoundedSystemFont(size);
  t.textColor = color; t.lineLimit = 1; t.minimumScaleFactor = 0.5; return t;
};
const msg = !me ? '読み込めませんでした'
  : done ? (mile ? `${st}日達成！すごい！` : '今日もナイス！')
  : st > 0 ? `今日やれば ${st + 1}日！` : '今日から始めよう';

const row = w.addStack(); row.layoutHorizontally();
const L = row.addStack(); L.layoutVertically();
const head = L.addStack(); head.centerAlignContent();
txt(head, '🔥', fam === 'small' ? 22 : 28, GOLD); head.addSpacer(4);
txt(head, `${st}日`, fam === 'small' ? 28 : 36, done ? GOLD : WHITE);
L.addSpacer(2);
txt(L, msg, fam === 'small' ? 12 : 15, SOFT, 'semi');
L.addSpacer(8);
if (me && me.week) {
  const days = fam === 'small' ? me.week.slice(-5) : me.week;
  const wk = L.addStack(); wk.spacing = fam === 'small' ? 3 : 4;
  days.forEach((x, i) => {
    const col = wk.addStack(); col.layoutVertically(); col.centerAlignContent();
    const lab = col.addStack(); lab.addSpacer(); txt(lab, x.d, 11, WHITE); lab.addSpacer();
    col.addSpacer(3);
    const sz = fam === 'small' ? 16 : 22;
    const dot = col.addStack(); dot.size = new Size(sz, sz); dot.cornerRadius = sz / 2; dot.centerAlignContent();
    const today = i === days.length - 1;
    dot.backgroundColor = x.done ? new Color('#ff9600') : new Color('#000000', 0.22);
    if (today && !x.done) { dot.borderColor = GOLD; dot.borderWidth = 2; }
    if (x.done) { dot.addSpacer(); txt(dot, '✓', sz * 0.55, WHITE); dot.addSpacer(); }
  });
}
row.addSpacer();
{
  const R = row.addStack(); R.layoutVertically(); R.addSpacer();
  const s = fam === 'small' ? 56 : 100;   // 中・大でも曜日の列が切れない大きさに
  if (img) { const im = R.addImage(img); im.imageSize = new Size(s, s); }
  else {   // 画像が読めないときも場所はとって、理由を小さく出す
    const ph = R.addStack(); ph.size = new Size(s, s); ph.layoutVertically(); ph.centerAlignContent();
    const t = ph.addText('🦁'); t.font = Font.systemFont(s * 0.5); t.centerAlignText();
    if (lastErr) { const e = ph.addText(lastErr); e.font = Font.systemFont(8); e.textColor = SOFT; e.lineLimit = 2; }
  }
}
if (fam === 'large' && data && data.menus && data.menus.length) {   // よく使うメニューをタップですぐ開始
  w.addSpacer(10);
  txt(w, 'すぐはじめる', 12, SOFT, 'semi'); w.addSpacer(5);
  const ms = w.addStack(); ms.spacing = 8;
  for (const m of data.menus.slice(0, 3)) {
    const b = ms.addStack(); b.layoutVertically(); b.size = new Size(0, 58);
    b.backgroundColor = new Color('#ffffff', 0.2); b.cornerRadius = 14; b.setPadding(7, 9, 7, 9);
    b.url = `${BASE}/?as=${encodeURIComponent(ID)}&start=${encodeURIComponent(m.id)}`;
    const top = b.addStack(); txt(top, m.video ? '▶︎ 📺' : '▶︎', 13, GOLD); top.addSpacer();
    b.addSpacer(2);
    const t = b.addText(m.name); t.font = Font.heavyRoundedSystemFont(13); t.textColor = WHITE; t.lineLimit = 2; t.minimumScaleFactor = 0.6;
    b.addSpacer();
  }
  if (data.menus.length < 3) ms.addSpacer();
}
if (fam === 'large' && data && data.others && data.others.length) {
  w.addSpacer(10);
  txt(w, 'みんな', 12, SOFT, 'semi'); w.addSpacer(4);
  for (const o of data.others.slice(0, data.menus && data.menus.length ? 3 : 4)) {
    const r = w.addStack(); r.centerAlignContent();
    txt(r, o.name, 15, WHITE); r.addSpacer();
    txt(r, `🔥${o.streak}`, 14, GOLD); r.addSpacer(10);
    if (o.today) { const d = r.addStack(); d.size = new Size(78, 26); d.centerAlignContent(); txt(d, '✓今日済', 13, GOLD, 'semi'); }
    else if (o.id) {   // まだの人は「👉 つつく」：タップするとアプリが開いてそのままつつく
      const b = r.addStack(); b.size = new Size(78, 26); b.cornerRadius = 13; b.centerAlignContent();
      b.backgroundColor = new Color('#ffffff', 0.25);
      b.url = `${BASE}/?as=${encodeURIComponent(ID)}&nudge=${encodeURIComponent(o.id)}`;
      txt(b, '👉 つつく', 13, WHITE);
    } else { const d = r.addStack(); d.size = new Size(78, 26); d.centerAlignContent(); txt(d, '—', 13, SOFT, 'semi'); }
    w.addSpacer(4);
  }
}
w.addSpacer();
if (config.runsInWidget) Script.setWidget(w);
else if (fam === 'small') await w.presentSmall(); else if (fam === 'large') await w.presentLarge(); else await w.presentMedium();
