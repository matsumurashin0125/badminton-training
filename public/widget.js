// KOSO REN TRAINING ホーム画面ウィジェット本体（Scriptable）。
// 貼り付けたスクリプトが毎回これを読み込むので、ここを直せば全員のウィジェットが更新される。ID / BASE は呼び出し側から渡る
const fm = FileManager.local(), dir = fm.joinPath(fm.cacheDirectory(), 'kosoren');
if (!fm.fileExists(dir)) fm.createDirectory(dir);
async function cached(name, load, save, read) {   // 取れなければ前回の分を使う
  const f = fm.joinPath(dir, name);
  try { const v = await load(); save(f, v); return v; } catch (e) { return fm.fileExists(f) ? read(f) : null; }
}
const data = await cached(`data-${ID}.json`, () => new Request(`${BASE}/api/widget/${ID}`).loadJSON(),
  (f, v) => fm.writeString(f, JSON.stringify(v)), f => JSON.parse(fm.readString(f)));
const fam = config.widgetFamily || 'medium';
const me = data && data.me;
const st = me ? me.streak : 0, done = !!(me && me.today);
// その日の状況で表情を選ぶ（同じ日は同じ絵）
const POSES = {'done': ['cheer', 'clap', 'thumbsup', 'love', 'smash', 'fire', 'dance', 'peace', 'flex', 'hips', 'medal', 'banzai', 'hachimaki', 'cap', 'cake', 'shy', 'flagwin', 'sparkle', 'loveheart', 'trophyhug', 'raceflag', 'nicewink', 'best', 'kiss', 'genki', 'crown', 'gutspose'], 'pending': ['worried', 'think', 'remind', 'pout', 'surprise', 'sorry', 'cmon', 'waiting', 'peek', 'lonely', 'angrypoint', 'tap', 'nervous', 'shock', 'please', 'alarm', 'doubt', 'sweaty', 'remindclock', 'pleading', 'stomp', 'wave', 'run', 'stretch', 'sidestretch', 'meditate', 'lift', 'drink', 'serve', 'hello2', 'night', 'salute', 'point', 'ready', 'shuttlehold', 'racketback', 'jumprope', 'onigiri', 'megaphone', 'idea', 'read', 'clockcheck', 'warmup', 'cool', 'sunny', 'rainy', 'autumn', 'winter', 'spring', 'summer', 'bow', 'thanks', 'hellowave'], 'rest': ['tired', 'sad', 'sleep', 'yawn', 'nap', 'bath', 'stargaze', 'rainyday', 'exhausted', 'cryrain', 'blanket', 'restday', 'dream', 'melt', 'ache', 'coldrest', 'thinkrest', 'stretchlazy', 'teabreak']};
// 全ポーズの一覧を読み込めたら差し替える（読めなければ前回の分、それもなければ上の一覧）
const meta = await cached('poses.json', () => new Request(`${BASE}/mascot/poses.json`).loadJSON(),
  (f, v) => fm.writeString(f, JSON.stringify(v)), f => JSON.parse(fm.readString(f)));
if (meta) {
  const g = { done: [], pending: [], rest: [] };
  for (const k of Object.keys(meta)) { if (k === 'trophy') continue; const gr = meta[k].group === 'hello' ? 'pending' : meta[k].group; if (g[gr]) g[gr].push(k); }
  if (g.done.length && g.pending.length && g.rest.length) Object.assign(POSES, g);
}
const pick = (arr) => { const k = ((data && data.day) || '') + ID; let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0; return arr[h % arr.length]; };
const pose = !me ? 'sleep' : done ? (st > 0 && st % 7 === 0 ? 'trophy' : pick(POSES.done)) : st > 0 ? pick(POSES.pending) : pick(POSES.rest);
const img = await cached(`${pose}.png`, () => new Request(`${BASE}/mascot/${pose}.png`).loadImage(),
  (f, v) => fm.writeImage(f, v), f => fm.readImage(f));

const THEME = ['trophy', 'fire', 'smash'].includes(pose) ? ['#ff9600', '#e03131']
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
  : done ? (pose === 'trophy' ? `${st}日達成！すごい！` : '今日もナイス！')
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
  const wk = L.addStack(); wk.spacing = fam === 'small' ? 4 : 6;
  days.forEach((x, i) => {
    const col = wk.addStack(); col.layoutVertically(); col.centerAlignContent();
    const lab = col.addStack(); lab.addSpacer(); txt(lab, x.d, 11, WHITE); lab.addSpacer();
    col.addSpacer(3);
    const sz = fam === 'small' ? 16 : 24;
    const dot = col.addStack(); dot.size = new Size(sz, sz); dot.cornerRadius = sz / 2; dot.centerAlignContent();
    const today = i === days.length - 1;
    dot.backgroundColor = x.done ? new Color('#ff9600') : new Color('#000000', 0.22);
    if (today && !x.done) { dot.borderColor = GOLD; dot.borderWidth = 2; }
    if (x.done) { dot.addSpacer(); txt(dot, '✓', sz * 0.55, WHITE); dot.addSpacer(); }
  });
}
row.addSpacer();
if (img) {
  const R = row.addStack(); R.layoutVertically(); R.addSpacer();
  const im = R.addImage(img); const s = fam === 'small' ? 56 : 118; im.imageSize = new Size(s, s);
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
