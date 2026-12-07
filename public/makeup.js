// 取り返し：練習できなかった日を、前後1週間以内に「余分に」やった分で埋める
//   余分 = その日にやったメニュー（種類は問わない）の3つめ以降（1つごとに1日分）
//   埋められるのは昨日までの空いた日。昨日から古い方へ順に、使える余分を1つずつ使う
(function (root) {
  const WINDOW = 7, LOOKBACK = 60;
  const sh = (k, n) => { const d = new Date(k + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  // entries: [{ day, cats:[...] }] → { 'YYYY-MM-DD': 余分の回数 }
  function credits(entries) {
    const n = {};
    for (const e of entries) n[e.day] = (n[e.day] || 0) + 1;
    const out = {};
    for (const [d, c] of Object.entries(n)) if (c >= 3) out[d] = c - 2;
    return out;
  }
  // days: 練習した日の一覧 / cred: credits() の結果 / today: 'YYYY-MM-DD'
  // → { filled: { 埋めた日: 使った余分の日 }, left: 残っている余分の数 }
  function fill(days, cred, today) {
    const done = new Set(days || []), left = { ...(cred || {}) };
    const first = [...done].sort()[0];
    const filled = {};
    if (!first) return { filled, left: 0 };
    // 新しい日から順に埋める（古い穴に先に使ってしまうと、今の連続がつながらないため）
    const start = sh(today, -LOOKBACK) < first ? first : sh(today, -LOOKBACK);
    for (let k = sh(today, -1); k >= start; k = sh(k, -1)) {
      if (done.has(k)) continue;
      for (let j = -WINDOW; j <= WINDOW; j++) {
        const c = sh(k, j);
        if (c > today || !left[c]) continue;
        left[c]--; filled[k] = c; break;
      }
    }
    return { filled, left: Object.entries(left).filter(([d]) => d >= sh(today, -WINDOW)).reduce((a, [, v]) => a + v, 0) };
  }
  // 練習した日 ＋ 取り返した日
  const allDays = (days, cred, today) => new Set([...(days || []), ...Object.keys(fill(days, cred, today).filled)]);
  const api = { credits, fill, allDays, WINDOW };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Makeup = api;
})(typeof window !== 'undefined' ? window : globalThis);
