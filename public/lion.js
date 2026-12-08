// コソ練ライオンの選び方（アプリ・サーバー共通）。mascot/poses.json の分類を使う
//   できた日：記念の日数なら看板（「○日達成！」入り）、それ以外は「できた日」の絵
//   まだの日（連続中）：「まだの日」「あいさつ」の絵（季節もの・朝ものはその時だけ）
//   連続が切れている：「おやすみ」の絵
(function (root) {
  const SEASON = m => (m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter');
  const MILES = [3, 5, 7, 10, 14, 21, 30, 50, 77, 100, 150, 200, 365, 500, 1000];
  const isMile = st => MILES.includes(st) || (st >= 20 && st % 10 === 0);
  function hash(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
  // poses: poses.json の中身 / opts: { done, st, seed, month(1-12), hour(0-23), sign(trueで看板を必ず使う) }
  function pick(poses, opts) {
    const { done, st, seed = '', month = 1, hour = 12 } = opts;
    const season = SEASON(month), morning = hour >= 4 && hour < 11;
    const ok = v => (!v.season || v.season === season) && (!v.time || (v.time === 'morning' && morning));
    const ids = g => Object.keys(poses).filter(k => g.includes(poses[k].group) && ok(poses[k]));
    const h = hash(seed);
    const one = a => a.length ? a[h % a.length] : null;
    if (done && st >= 2 && (opts.sign || isMile(st))) {
      const s = one(ids(['sign']));
      if (s) return { id: s, src: `mascot/sign/${s}/${st}.png`, sign: true };
    }
    const id = one(ids(done ? ['done'] : st > 0 ? ['pending', 'hello'] : ['rest'])) || one(Object.keys(poses)) || 'a05';
    return { id, src: `mascot/${id}.png`, sign: false };
  }
  // まだ練習していない日は、夕方にかけて炎が小さくなる（12時まで100% → 22時に65%、夜中0時台は60%）
  // 1日の区切りは夜中1時なので、1時〜12時は新しい日の始まりとして100%
  function flameScale(done, hour) {
    if (done || (hour >= 1 && hour < 12)) return 1;
    if (hour >= 12) return Math.max(0.6, 1 - 0.35 * (hour - 12) / 10);
    return 0.6;
  }
  // 動くライオン（mascot/anim/anim.json）から、指定した用途のものを1つ選ぶ（季節もの・朝ものはその時だけ）
  function pickAnim(anim, groups, opts = {}) {
    const { seed = '', month = 1, hour = 12 } = opts;
    const season = SEASON(month), morning = hour >= 4 && hour < 11;
    const ok = v => (!v.season || v.season === season) && (!v.time || (v.time === 'morning' && morning));
    const ids = Object.keys(anim || {}).filter(k => groups.includes(anim[k].group) && ok(anim[k]));
    return ids.length ? `mascot/anim/${ids[hash(seed) % ids.length]}.webp` : null;
  }
  const api = { pick, pickAnim, isMile, SEASON, flameScale };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Lion = api;
})(typeof window !== 'undefined' ? window : globalThis);
