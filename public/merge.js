// 端末とサーバーのデータを合わせる（記録は消さずに足し合わせる）
//   history: id ごとに両方を足す。削除した記録は delLog（削除済みID）で消す
//   programs: 片方にしかないメニューも残す。同じIDは prefer 側を使う。削除したメニューは delProgs で消す
(function (root) {
  const ids = (a, b) => [...new Set([...(a || []), ...(b || [])])].slice(-3000);
  function merge(base, other, preferOther) {
    base = base || {}; other = other || {};
    const delLog = ids(base.delLog, other.delLog), delProgs = ids(base.delProgs, other.delProgs);
    const dl = new Set(delLog), dp = new Set(delProgs);
    const hist = new Map();
    for (const h of [...(base.history || []), ...(other.history || [])]) if (h && h.id && !dl.has(h.id) && !hist.has(h.id)) hist.set(h.id, h);
    const history = [...hist.values()].sort((a, b) => (a.at || 0) - (b.at || 0));
    const progs = new Map();
    for (const p of base.programs || []) if (p && p.id && !dp.has(p.id)) progs.set(p.id, p);
    for (const p of other.programs || []) if (p && p.id && !dp.has(p.id) && (preferOther || !progs.has(p.id))) progs.set(p.id, p);
    const ogaAdded = [...new Set([...(base.ogaAdded || []), ...(other.ogaAdded || [])])];
    return { ...base, ...(preferOther ? other : {}), programs: [...progs.values()], history, delLog, delProgs, ogaAdded };
  }
  const api = { merge };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SyncMerge = api;
})(typeof window !== 'undefined' ? window : globalThis);
