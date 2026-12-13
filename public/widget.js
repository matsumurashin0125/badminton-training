// ウィジェットを押したとき：Safariを開かず、Scriptable の中でコソ練を全画面で開く（タブが増えない）
const Q = (typeof args !== 'undefined' && args.queryParameters) || {};
if (!config.runsInWidget && Q.go) {
  const qs = ['start', 'nudge', 'praise'].filter(k => Q[k]).map(k => `&${k}=${encodeURIComponent(Q[k])}`).join('');
  const wv = new WebView();
  await wv.loadURL(`${BASE}/?as=${encodeURIComponent(ID)}&sc=1${qs}`);
  await wv.present(true);
  return;
}
// ウィジェットのボタンの行き先（Scriptable で開く。名前が取れないときは Safari）
const SNAME = (() => { try { return Script.name(); } catch (e) { return ''; } })();
const openUrl = (q = '') => SNAME ? `scriptable:///run/${encodeURIComponent(SNAME)}?go=1${q}` : `${BASE}/?as=${encodeURIComponent(ID)}${q}`;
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
// ライオンはサーバーが選んだ絵（看板の日は「○日達成！」入り）。古いデータのときは自分で選ぶ
const pick = (arr) => { const k = ((data && data.day) || '') + ID; let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0; return arr[h % arr.length]; };
const FALLBACK = { done: ['a05', 'a12', 'e02'], pending: ['i02', 'h01', 'a01'], rest: ['f01', 'a06'] };
const lion = (data && data.lion) || { src: `mascot/${pick(!me ? FALLBACK.rest : done ? FALLBACK.done : st > 0 ? FALLBACK.pending : FALLBACK.rest)}.png`, sign: false };
const mile = !!(lion.sign);
const loadLion = src => cached(`lion-${src.replace(/[^\w]/g, '_')}`, () => new Request(`${BASE}/${src}`).loadImage(),
  (f, v) => fm.writeImage(f, v), f => fm.readImage(f));
let img = null;
for (const src of [lion.src, `mascot/${pick(FALLBACK.done)}.png`].filter((x, i, a) => x && a.indexOf(x) === i)) { img = await loadLion(src); if (img) break; }

// 炎とチェックの色：t=体幹・フットワーク（赤） s=ストレッチ（青） r=両方（虹） o=いつもの
const KCOL = { t: '#ff4b4b', s: '#1cb0f6', o: '#ff9600' };
const flames = {};
for (const k of ['o', 't', 's', 'r']) flames[k] = await cached(`flame-${k}.png`, () => new Request(`${BASE}/flame/${k}.png`).loadImage(), (f, v) => fm.writeImage(f, v), f => fm.readImage(f));
// まだの日は夕方にかけて炎が小さくなる（アプリと同じ：12時まで100% → 22時に65%）
const HOUR = new Date().getHours();
const fScale = d => d || (HOUR >= 1 && HOUR < 12) ? 1 : HOUR >= 12 ? Math.max(0.6, 1 - 0.35 * (HOUR - 12) / 10) : 0.6;
function addFlame(stack, k, size) {
  const im = flames[k || 'o'] || flames.o;
  if (im) { const i = stack.addImage(im); i.imageSize = new Size(size, size); } else txt(stack, '🔥', size * 0.9, GOLD);
}
function paintDot(dot, k) {
  if (k === 'r') { const g = new LinearGradient(); g.colors = ['#ff4b4b', '#ffd43b', '#58cc02', '#1cb0f6', '#a560f0'].map(c => new Color(c)); g.locations = [0, .25, .5, .75, 1]; g.startPoint = new Point(0, 0); g.endPoint = new Point(1, 1); dot.backgroundGradient = g; }
  else dot.backgroundColor = new Color(KCOL[k] || KCOL.o);
}
const THEME = mile ? ['#ff9600', '#e03131']
  : done ? ['#58cc02', '#2f9e44'] : st > 0 ? ['#6a2bb5', '#e0825a'] : ['#0b1a5c', '#2643c8'];
const w = new ListWidget();
const g = new LinearGradient(); g.colors = THEME.map(c => new Color(c)); g.locations = [0, 1];
g.startPoint = new Point(0, 0); g.endPoint = new Point(1, 1); w.backgroundGradient = g;
w.url = openUrl();           // 開いても自分のアカウントのまま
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
addFlame(head, done ? ((me.week || []).slice(-1)[0] || {}).kind : 'o', (fam === 'small' ? 22 : 30) * fScale(done)); head.addSpacer(4);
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
    if (x.done) paintDot(dot, x.kind);
    else if (x.filled) { dot.backgroundColor = new Color('#ffffff', 0.92); dot.borderColor = new Color('#ff4b4b'); dot.borderWidth = 2; }   // 取り返した日
    else dot.backgroundColor = new Color('#000000', 0.22);
    if (today && !x.done) { dot.borderColor = GOLD; dot.borderWidth = 2; }
    if (x.done) { dot.addSpacer(); txt(dot, '✓', sz * 0.55, WHITE); dot.addSpacer(); }
    else if (x.filled) { dot.addSpacer(); txt(dot, '↺', sz * 0.55, new Color('#ff4b4b')); dot.addSpacer(); }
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
  txt(w, '▶ すぐはじめる', 12, SOFT, 'semi'); w.addSpacer(5);
  // 種類ごとの色とアイコン
  const CATS = { core: ['🧘', '#a560f0', '#f3e8ff'], foot: ['🏸', '#1cb0f6', '#e0f5ff'], stretch: ['🤸', '#58cc02', '#e9f9dc'], mix: ['🔥', '#ff9600', '#fff1dc'] };
  const ms = w.addStack(); ms.spacing = 8;
  for (const m of data.menus.slice(0, 3)) {
    const [emo, col, pale] = CATS[m.cat] || CATS.mix;
    const b = ms.addStack(); b.layoutVertically(); b.size = new Size(0, 66);
    b.backgroundColor = new Color('#ffffff', 0.96); b.cornerRadius = 16; b.setPadding(7, 8, 7, 8);
    b.url = openUrl(`&start=${encodeURIComponent(m.id)}`);
    const top = b.addStack(); top.centerAlignContent();
    const ic = top.addStack(); ic.size = new Size(24, 24); ic.cornerRadius = 12; ic.backgroundColor = new Color(pale); ic.centerAlignContent();
    const et = ic.addText(emo); et.font = Font.systemFont(13);
    if (m.video) { top.addSpacer(3); const v = top.addText('📺'); v.font = Font.systemFont(10); }
    top.addSpacer();
    const pl = top.addStack(); pl.size = new Size(22, 22); pl.cornerRadius = 11; pl.backgroundColor = new Color(col); pl.centerAlignContent();
    const pt = pl.addText('▶'); pt.font = Font.heavySystemFont(9); pt.textColor = WHITE;
    b.addSpacer(4);
    const t = b.addText(m.name.replace(/（OGATORE）|\(OGATORE\)/, '')); t.font = Font.heavyRoundedSystemFont(12); t.textColor = new Color('#3c3c3c'); t.lineLimit = 2; t.minimumScaleFactor = 0.7;
    b.addSpacer();
  }
  if (data.menus.length < 3) ms.addSpacer();
}
if (fam === 'large' && data && data.others && data.others.length) {
  w.addSpacer(10);
  txt(w, '👥 みんな', 12, SOFT, 'semi'); w.addSpacer(5);
  const AV = ['#ff9600', '#1cb0f6', '#58cc02', '#a560f0', '#ff4b8b', '#00c2a8'];
  const avCol = id => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return AV[h % AV.length]; };
  for (const o of data.others.slice(0, data.menus && data.menus.length ? 3 : 4)) {
    const r = w.addStack(); r.centerAlignContent(); r.setPadding(5, 6, 5, 6); r.cornerRadius = 16;
    r.backgroundColor = new Color('#ffffff', 0.16);
    const av = r.addStack(); av.size = new Size(26, 26); av.cornerRadius = 13; av.backgroundColor = new Color(avCol(o.id || o.name)); av.centerAlignContent();
    const at = av.addText([...(o.name || '?')][0]); at.font = Font.heavyRoundedSystemFont(13); at.textColor = WHITE;
    r.addSpacer(8);
    txt(r, o.name, 15, WHITE); r.addSpacer();
    addFlame(r, o.today ? o.kind : 'o', 16 * fScale(o.today)); r.addSpacer(2); txt(r, `${o.streak}`, 14, GOLD); r.addSpacer(8);
    const pill = r.addStack(); pill.size = new Size(76, 26); pill.cornerRadius = 13; pill.centerAlignContent();
    if (o.today && o.id) {   // できた人は「❤️」：タップするとアプリが開いて、ほめるメッセージを送る
      pill.backgroundColor = new Color('#ffffff'); pill.url = openUrl(`&praise=${encodeURIComponent(o.id)}`);
      const p = pill.addText('❤️'); p.font = Font.heavyRoundedSystemFont(14); p.textColor = new Color('#ff4b6e');
    }
    else if (o.today) { pill.backgroundColor = new Color('#58cc02'); const p = pill.addText('✓ できた'); p.font = Font.heavyRoundedSystemFont(12); p.textColor = WHITE; }
    else if (o.id) {   // まだの人は「👉 つつく」：タップするとアプリが開いてそのままつつく
      pill.backgroundColor = new Color('#ffffff'); pill.url = openUrl(`&nudge=${encodeURIComponent(o.id)}`);
      const p = pill.addText('👉 つつく'); p.font = Font.heavyRoundedSystemFont(12); p.textColor = new Color('#7b4bc2');
    } else { const p = pill.addText('—'); p.font = Font.semiboldSystemFont(12); p.textColor = SOFT; }
    w.addSpacer(5);
  }
}
w.addSpacer();
if (config.runsInWidget) Script.setWidget(w);
else if (fam === 'small') await w.presentSmall(); else if (fam === 'large') await w.presentLarge(); else await w.presentMedium();
