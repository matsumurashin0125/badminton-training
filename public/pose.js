/* 骨格の登録：自分で撮ったストレッチの動きを棒人間アニメにして、メニュー名ごとに保存する。
 * 骨格の検出は MediaPipe Pose（ブラウザ内で動く）。撮った映像はどこにも送らず、骨格の座標だけを保存する。
 * 1コマ = 13点の [x,y]×13 ＋ 手前側（0=体の左が手前, 1=右が手前）の27個。座標は viewBox 0 0 120 100、地面 y=94。
 * 再生画面では、登録があればピクトグラムの代わりにこのアニメを出す。（右）を撮れば（左）は左右反転で使う。
 */
(function () {
  const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task';
  // 鼻, 肩L R, 肘L R, 手首L R, 腰L R, 膝L R, 足首L R（MediaPipe の番号）
  const IDX = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
  const FPS = 10, MAX_SEC = 5, GROUND = 94;
  const LS_IDX = 'badtore.poseIdx', LS_ONE = 'badtore.pose.';
  let C = null;            // init で受け取る { api, esc, toast, menus(), back(), who() }
  let index = {};          // { 名前: { at, by, sec } }
  const cache = {};        // 名前 → 骨格データ
  try { index = JSON.parse(localStorage.getItem(LS_IDX)) || {}; } catch (e) {}

  // ---- 左右の名前 ----
  const SIDES = [['(右)', '(左)'], ['（右）', '（左）'], ['（片側）', '（反対側）'], ['(片側)', '(反対側)']];
  function partner(name) {
    for (const [a, b] of SIDES) {
      if (name.endsWith(a)) return name.slice(0, -a.length) + b;
      if (name.endsWith(b)) return name.slice(0, -b.length) + a;
    }
    return null;
  }
  // 使う骨格： { name, flip } / null
  function source(name) {
    if (index[name]) return { name, flip: false };
    const o = partner(name);
    return o && index[o] ? { name: o, flip: true } : null;
  }
  const has = name => !!source(String(name || ''));

  function refresh() {
    return C.api('/api/poses').then(r => {
      index = r.items || {};
      try { localStorage.setItem(LS_IDX, JSON.stringify(index)); } catch (e) {}
      return index;
    });
  }
  function load(name) {
    const meta = index[name];
    if (!meta) return Promise.reject(new Error('none'));
    if (cache[name] && cache[name].at === meta.at) return Promise.resolve(cache[name]);
    try {
      const s = JSON.parse(localStorage.getItem(LS_ONE + name));
      if (s && s.at === meta.at) return Promise.resolve(cache[name] = s);
    } catch (e) {}
    return C.api('/api/poses/one?name=' + encodeURIComponent(name)).then(d => {
      cache[name] = d;
      try { localStorage.setItem(LS_ONE + name, JSON.stringify(d)); } catch (e) {}
      return d;
    });
  }

  // ---- 1コマを棒人間（ピクトグラムと同じ見た目）で描く ----
  const L = { nose: 0, sh: [1, 2], el: [3, 4], wr: [5, 6], hip: [7, 8], kn: [9, 10], an: [11, 12] };
  function frameSvg(f, flip) {
    const pt = i => [flip ? 120 - f[i * 2] : f[i * 2], f[i * 2 + 1]];
    // 手前/奥は同じ点のまま（反転は x を裏返すだけ）
    const ns = f[26] ? 1 : 0, fs = 1 - ns;
    const line = (ps, c, w) => `<polyline points="${ps.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const arm = s => [pt(L.sh[s]), pt(L.el[s]), pt(L.wr[s])];
    const leg = s => [pt(L.hip[s]), pt(L.kn[s]), pt(L.an[s])];
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const neck = mid(pt(1), pt(2)), pelvis = mid(pt(7), pt(8));
    const tl = Math.hypot(neck[0] - pelvis[0], neck[1] - pelvis[1]);
    const r = Math.max(5, Math.min(9, tl * 0.25));
    const head = pt(0);
    let s = `<line x1="4" y1="95.5" x2="116" y2="95.5" stroke="#d9d9d9" stroke-width="3" stroke-linecap="round"/>`;
    s += line(leg(fs), '#b9b9b9', 7) + line(arm(fs), '#b9b9b9', 7);
    s += line([pt(1), pt(2)], '#3c3c3c', 6) + line([pt(7), pt(8)], '#3c3c3c', 6);
    s += line([neck, pelvis], '#3c3c3c', 9);
    s += `<circle cx="${head[0].toFixed(1)}" cy="${head[1].toFixed(1)}" r="${r.toFixed(1)}" fill="#3c3c3c"/>`;
    s += line(leg(ns), '#3c3c3c', 7) + line(arm(ns), '#3c3c3c', 7);
    return s;
  }
  // el（svg）でループ再生。el が画面から消えたら止まる
  function play(el, d, flip, opt = {}) {
    if (el._poseTimer) clearInterval(el._poseTimer);
    let i = 0;
    const from = () => opt.from ? opt.from() : 0, to = () => opt.to ? opt.to() : d.frames.length;
    const tick = () => {
      if (!el.isConnected) { clearInterval(el._poseTimer); return; }
      if (i < from() || i >= to()) i = from();
      el.innerHTML = frameSvg(d.frames[i], flip);
      if (opt.onFrame) opt.onFrame(i);
      i++;
    };
    tick();
    el._poseTimer = setInterval(tick, 1000 / (d.fps || FPS));
  }
  const svgBox = (cls, attr = '') => `<svg class="fig-pict pose-anim ${cls || ''}" viewBox="0 0 120 100" ${attr} aria-hidden="true"></svg>`;

  // 再生画面用：figHtml の棒人間の部分を骨格アニメの枠に差し替えた HTML
  function figHtml(name, pict) {
    const src = source(name);
    if (!src) return pict;
    const box = svgBox('', `data-pose="${C.esc(src.name)}" data-flip="${src.flip ? 1 : 0}"`);
    if (pict && /<svg class="fig-pict"[\s\S]*?<\/svg>/.test(pict)) return pict.replace(/<svg class="fig-pict"[\s\S]*?<\/svg>/, box);
    return `<div class="fig"><div class="fig-row">${box}</div><div class="fig-cap"><b>自分たちで撮った動き</b></div></div>`;
  }
  // 中の骨格アニメ枠を動かす
  function start(root) {
    (root || document).querySelectorAll('svg[data-pose]').forEach(el => {
      load(el.dataset.pose).then(d => play(el, d, el.dataset.flip === '1')).catch(() => {});
    });
  }

  /* ================= 登録画面 ================= */
  let S = { step: 'list', name: '', cat: 'stretch' };
  const app = () => document.getElementById('app');
  const CATS = [['stretch', '🧘 ストレッチ'], ['core', '🔥 体幹'], ['foot', '🏸 フットワーク']];

  function render() {
    if (S.step === 'list') renderList();
    else if (S.step === 'view') renderView();
    else if (S.step === 'cam') renderCam();
    else if (S.step === 'review') renderReview();
  }
  function open() {
    S = { step: 'list', name: '', cat: S.cat || 'stretch' };
    render();
    refresh().then(() => { if (S.step === 'list') renderList(); }).catch(() => {});
  }
  function top(title, back) {
    return `<div class="top pose-top"><button class="back" data-pact="${back}">←</button><h2>${title}</h2></div>`;
  }
  function renderList() {
    const all = C.menus();
    const list = all.filter(m => m.category === S.cat);
    const esc = C.esc;
    const row = m => {
      const st = index[m.name] ? `<span class="pose-badge on">✓ 登録済み</span>` : source(m.name) ? `<span class="pose-badge flip">↔ 反対側を反転</span>` : `<span class="pose-badge">未登録</span>`;
      return `<button class="pose-item" data-pact="pick" data-name="${esc(m.name)}">${window.figHtml ? window.figHtml(m.name, true) : ''}<span class="pose-name">${esc(m.name)}</span>${st}</button>`;
    };
    const done = list.filter(m => index[m.name]).length;
    app().innerHTML = `${top('🦴 骨格を登録する', 'home')}
      <p class="pose-lead">撮影する動きを選んでください。スマホを床や台に置き、全身が映る位置で動きます。映像は保存せず、骨格の動きだけを保存します。</p>
      <div class="tabs">${CATS.map(([k, l]) => `<button class="tab ${S.cat === k ? 'on' : ''}" data-pact="cat" data-name="${k}">${l}</button>`).join('')}</div>
      <div class="pose-count">${list.length ? `${list.length}種目中 ${done}種目 登録済み` : 'この種類のメニューはまだありません'}</div>
      <div class="pose-list">${groups(list).map(([g, ms]) => `<div class="pose-group">${esc(g)}</div>${ms.map(row).join('')}`).join('')}</div>`;
    window.scrollTo(0, 0);
  }

  // メニュー（プログラム）ごとにまとめる
  function groups(list) {
    const m = new Map();
    list.forEach(x => { const g = x.prog || 'そのほか'; if (!m.has(g)) m.set(g, []); m.get(g).push(x); });
    return [...m];
  }
  // 登録済みを見る
  function renderView() {
    const src = source(S.name);
    app().innerHTML = `${top(C.esc(S.name), 'list')}
      <div class="card pose-stage">${svgBox('big', 'id="pose-prev"')}</div>
      <p class="pose-meta">${src && src.flip ? `「${C.esc(src.name)}」を左右反転して使っています` : index[S.name] ? `${C.esc(index[S.name].by || '')} が登録・${index[S.name].sec}秒` : ''}</p>
      <div class="pose-btns">
        <button class="btn primary" data-pact="cam">🎥 ${src && !src.flip ? '撮り直す' : 'この種目で撮る'}</button>
        ${src ? `<button class="btn white" data-pact="gif">⬇ GIFでダウンロード</button>` : ''}
        ${src && !src.flip ? `<button class="btn red" data-pact="del">登録を削除</button>` : ''}
      </div>`;
    if (src) load(src.name).then(d => play(document.getElementById('pose-prev'), d, src.flip)).catch(e => C.toast(e.message));
  }

  // ---- 撮影 ----
  let R = null;   // { stream, facing, raf, lm, frames, state, t0, last, countdown }
  let landmarker = null, lmLoading = null;
  function loadLandmarker() {
    if (landmarker) return Promise.resolve(landmarker);
    if (lmLoading) return lmLoading;
    lmLoading = (async () => {
      const v = await import(`${MP}/vision_bundle.mjs`);
      const files = await v.FilesetResolver.forVisionTasks(`${MP}/wasm`);
      const make = delegate => v.PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: 'VIDEO', numPoses: 1 });
      landmarker = await make('GPU').catch(() => make('CPU'));
      return landmarker;
    })();
    lmLoading.catch(() => { lmLoading = null; });
    return lmLoading;
  }
  function stopCam() {
    if (!R) return;
    cancelAnimationFrame(R.raf); clearInterval(R.cdTimer);
    if (R.stream) R.stream.getTracks().forEach(t => t.stop());
    R.stream = null;
  }
  function renderCam() {
    app().innerHTML = `${top(C.esc(S.name), 'list')}
      <div class="pose-cam ${R && R.facing === 'user' ? 'mirror' : ''}">
        <video id="pose-video" playsinline muted autoplay></video>
        <canvas id="pose-canvas"></canvas>
        <div class="pose-status" id="pose-status">カメラを準備しています…</div>
        <div class="pose-cd" id="pose-cd"></div>
      </div>
      <div class="pose-btns">
        <button class="btn primary big" id="pose-rec" data-pact="rec" disabled>● 撮影開始</button>
        <button class="btn ghost" data-pact="flipcam">🔄 カメラ切替</button>
      </div>
      <p class="pose-lead small"><b>体を横向きにして</b>（カメラに体の側面を向けて）全身が映る位置に立ちます。撮影開始を押すと5秒のカウントダウンのあと、${MAX_SEC}秒間記録して自動で止まります。</p>`;
    startCam();
  }
  async function startCam() {
    const facing = R ? R.facing : 'user';
    stopCam();
    R = { facing, frames: [], state: 'idle', last: -1 };
    const status = t => { const el = document.getElementById('pose-status'); if (el) el.textContent = t; };
    try {
      R.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    } catch (e) {
      status('カメラを使えませんでした。ブラウザの設定でカメラを許可してください');
      return;
    }
    const video = document.getElementById('pose-video');
    if (!video) return stopCam();
    video.srcObject = R.stream;
    await video.play().catch(() => {});
    status('骨格の検出を準備しています…（初回は少し時間がかかります）');
    try { await loadLandmarker(); } catch (e) { status('骨格の検出を読み込めませんでした。電波の良いところでもう一度開いてください'); return; }
    status('体を横向きにして、全身が映るように立ってください');
    const btn = document.getElementById('pose-rec');
    if (btn) btn.disabled = false;
    const cvs = document.getElementById('pose-canvas');
    const ctx = cvs.getContext('2d');
    const loop = () => {
      if (!R || !R.stream || !video.isConnected) return stopCam();
      R.raf = requestAnimationFrame(loop);
      if (video.readyState < 2) return;
      const now = performance.now();
      if (now - R.lastDetect < 1000 / 15) return;   // 検出は15回/秒まで（スマホが熱くならないように）
      R.lastDetect = now;
      let res;
      try { res = landmarker.detectForVideo(video, now); } catch (e) { return; }
      const lms = res && res.landmarks && res.landmarks[0];
      if (cvs.width !== video.videoWidth) { cvs.width = video.videoWidth; cvs.height = video.videoHeight; }
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      if (lms) drawLive(ctx, lms, cvs.width, cvs.height);
      if (R.state === 'idle') status(lms ? (visibleAll(lms) ? '✓ 全身が映っています' : '手足の一部が映っていません') : '人が映っていません');
      if (R.state !== 'rec') return;
      const t = (now - R.t0) / 1000;
      status(`● 記録中 あと${Math.max(0, MAX_SEC - t).toFixed(1)}秒`);
      const slot = Math.floor(t * FPS);
      if (slot > R.last) { R.last = slot; R.frames.push(lms ? raw(lms, video.videoWidth / video.videoHeight) : null); }
      if (t >= MAX_SEC) stopRec();
    };
    R.lastDetect = 0;
    loop();
  }
  const visibleAll = lms => IDX.every(i => (lms[i].visibility == null ? 1 : lms[i].visibility) > 0.5 && lms[i].x > 0 && lms[i].x < 1 && lms[i].y > 0 && lms[i].y < 1);
  // 画像の縦横比を戻した座標（横 = aspect、縦 = 1）。見えていない点は null
  function raw(lms, aspect) {
    const f = IDX.map(i => (lms[i].visibility == null || lms[i].visibility > 0.3) ? [lms[i].x * aspect, lms[i].y] : null);
    const z = i => lms[i].z || 0;
    f.near = (z(11) + z(23)) <= (z(12) + z(24)) ? 0 : 1;
    return f;
  }
  function drawLive(ctx, lms, w, h) {
    const P = i => [lms[i].x * w, lms[i].y * h];
    ctx.lineCap = 'round'; ctx.lineWidth = Math.max(4, w / 120); ctx.strokeStyle = '#ff4b4b';
    [[11, 13, 15], [12, 14, 16], [23, 25, 27], [24, 26, 28], [11, 12], [23, 24], [11, 23], [12, 24]].forEach(seg => {
      ctx.beginPath(); seg.forEach((i, k) => { const [x, y] = P(i); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
    });
    ctx.fillStyle = '#fff';
    IDX.forEach(i => { const [x, y] = P(i); ctx.beginPath(); ctx.arc(x, y, ctx.lineWidth * 0.8, 0, 7); ctx.fill(); });
  }
  function startRec() {
    if (!R || R.state !== 'idle') return;
    R.state = 'cd';
    let n = 5;
    const cd = document.getElementById('pose-cd');
    const btn = document.getElementById('pose-rec');
    if (btn) { btn.textContent = '■ 停止'; btn.dataset.pact = 'stop'; }
    const step = () => {
      if (!R || R.state !== 'cd') return;
      if (n === 0) {
        clearInterval(R.cdTimer); if (cd) cd.textContent = '';
        if (window.KosoBeep) KosoBeep(1320, 0.25);
        R.state = 'rec'; R.t0 = performance.now(); R.frames = []; R.last = -1;
        return;
      }
      if (cd) cd.textContent = n;
      if (window.KosoBeep) KosoBeep(880, 0.1);
      n--;
    };
    step();
    R.cdTimer = setInterval(step, 1000);
  }
  function stopRec() {
    if (!R) return;
    if (R.state === 'cd') { clearInterval(R.cdTimer); R.state = 'idle'; renderCam(); return; }
    if (R.state !== 'rec') return;
    R.state = 'done';
    const d = finish(R.frames);
    stopCam();
    if (!d) { C.toast('骨格をうまく取れませんでした。全身が映る位置でもう一度撮ってください'); R = { facing: R.facing }; renderCam(); return; }
    S.rec = d; S.trim = [0, d.frames.length];
    S.step = 'review'; render();
  }

  // 撮った座標を、なめらかにして 120×100 の枠に収める
  function finish(frames) {
    // 最初に人が映ったところから
    let k = frames.findIndex(f => f && f.every(Boolean));
    if (k < 0) k = frames.findIndex(f => f && f.filter(Boolean).length >= 9);
    if (k < 0) return null;
    const out = [];
    let prev = null;
    for (let j = k; j < frames.length; j++) {
      const f = frames[j];
      const cur = IDX.map((_, i) => (f && f[i]) || (prev ? prev[i] : null) || (frames[k][i]) || [0.5, 0.5]);
      cur.near = f ? f.near : prev ? prev.near : 0;
      out.push(cur); prev = cur;
    }
    // ぶれを抑える（前後2コマとの平均）
    const sm = out.map((f, j) => {
      const g = IDX.map((_, i) => {
        let sx = 0, sy = 0, n = 0;
        for (let d = -2; d <= 2; d++) { const q = out[j + d]; if (q) { sx += q[i][0]; sy += q[i][1]; n++; } }
        return [sx / n, sy / n];
      });
      g.near = f.near;
      return g;
    });
    // 手前側は数コマ続いたときだけ切り替える（ちらつき防止）
    let near = sm[0].near, run = 0;
    sm.forEach(f => { if (f.near !== near) { run++; if (run >= 4) { near = f.near; run = 0; } } else run = 0; f.near = near; });
    // 全体の範囲で拡大・位置合わせ（足が一番下に来たところが地面）
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    sm.forEach(f => f.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }));
    const top = 10;   // 頭の丸の分
    const s = Math.min(108 / Math.max(1e-3, x1 - x0), (GROUND - top) / Math.max(1e-3, y1 - y0));
    const ox = 60 - (x0 + x1) / 2 * s, oy = GROUND - y1 * s;
    const r1 = v => Math.round(v * 10) / 10;
    return { fps: FPS, frames: sm.map(f => [...f.flatMap(([x, y]) => [r1(x * s + ox), r1(y * s + oy)]), f.near]) };
  }

  // 撮った動きを確認して、前後を切って保存
  function renderReview() {
    const n = S.rec.frames.length, sec = i => (i / FPS).toFixed(1);
    app().innerHTML = `${top(C.esc(S.name), 'cam')}
      <div class="card pose-stage">${svgBox('big', 'id="pose-prev"')}<div class="pose-time" id="pose-time"></div></div>
      <div class="pose-trim">
        <label>はじめ <b id="trim-a">${sec(S.trim[0])}秒</b><input type="range" id="trim-a-in" min="0" max="${n - 1}" step="1" value="${S.trim[0]}"></label>
        <label>おわり <b id="trim-b">${sec(S.trim[1])}秒</b><input type="range" id="trim-b-in" min="1" max="${n}" step="1" value="${S.trim[1]}"></label>
        <p class="pose-lead small">0.1秒きざみで前後を切り落とせます</p>
      </div>
      <div class="pose-btns">
        <button class="btn primary big" data-pact="save">✓ この動きで登録</button>
        <button class="btn white" data-pact="gif">⬇ GIFでダウンロード</button>
        <button class="btn ghost" data-pact="cam">🎥 撮り直す</button>
      </div>`;
    const el = document.getElementById('pose-prev'), tm = document.getElementById('pose-time');
    play(el, S.rec, false, { from: () => S.trim[0], to: () => S.trim[1], onFrame: i => { tm.textContent = `${sec(i)}秒`; } });
    const a = document.getElementById('trim-a-in'), b = document.getElementById('trim-b-in');
    const upd = () => {
      let x = +a.value, y = +b.value;
      if (y - x < 5) { if (document.activeElement === a) x = Math.max(0, y - 5); else y = Math.min(n, x + 5); a.value = x; b.value = y; }
      S.trim = [x, y];
      document.getElementById('trim-a').textContent = sec(x) + '秒';
      document.getElementById('trim-b').textContent = sec(y) + '秒';
    };
    a.oninput = upd; b.oninput = upd;
  }
  async function save() {
    const frames = S.rec.frames.slice(S.trim[0], S.trim[1]);
    const btn = document.querySelector('[data-pact="save"]');
    if (btn) { btn.disabled = true; btn.textContent = '保存しています…'; }
    try {
      const who = C.who();
      const r = await C.api('/api/poses', { method: 'PUT', body: { name: S.name, fps: FPS, frames, by: who && who.name || '' } });
      index[S.name] = { at: r.at, by: who && who.name || '', sec: Math.round(frames.length / FPS * 10) / 10 };
      cache[S.name] = { name: S.name, fps: FPS, frames, at: r.at };
      try { localStorage.setItem(LS_IDX, JSON.stringify(index)); localStorage.setItem(LS_ONE + S.name, JSON.stringify(cache[S.name])); } catch (e) {}
      C.toast('骨格を登録しました');
      S.step = 'list'; S.rec = null; render();
    } catch (e) {
      C.toast(e.message);
      if (btn) { btn.disabled = false; btn.textContent = '✓ この動きで登録'; }
    }
  }
  async function del() {
    if (!confirm(`「${S.name}」の骨格を削除しますか？`)) return;
    try {
      await C.api('/api/poses?name=' + encodeURIComponent(S.name), { method: 'DELETE' });
      delete index[S.name]; delete cache[S.name];
      try { localStorage.setItem(LS_IDX, JSON.stringify(index)); localStorage.removeItem(LS_ONE + S.name); } catch (e) {}
      C.toast('削除しました'); S.step = 'list'; render();
    } catch (e) { C.toast(e.message); }
  }

  /* ---- GIF 書き出し（別のAIに渡してキャラクター版にする用） ---- */
  // 1コマを canvas に描く（frameSvg と同じ形）。白背景・グレーだけなので256階調のグレーでそのまま GIF にできる
  function drawFrame(ctx, f, flip, k) {
    const pt = i => [(flip ? 120 - f[i * 2] : f[i * 2]) * k, f[i * 2 + 1] * k];
    const ns = f[26] ? 1 : 0, fs = 1 - ns;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 120 * k, 100 * k);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const line = (ps, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w * k; ctx.beginPath(); ps.forEach((q, j) => j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); };
    const arm = s => [pt(L.sh[s]), pt(L.el[s]), pt(L.wr[s])];
    const leg = s => [pt(L.hip[s]), pt(L.kn[s]), pt(L.an[s])];
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const neck = mid(pt(1), pt(2)), pelvis = mid(pt(7), pt(8));
    const r = Math.max(5 * k, Math.min(9 * k, Math.hypot(neck[0] - pelvis[0], neck[1] - pelvis[1]) * 0.25));
    line([[4 * k, 95.5 * k], [116 * k, 95.5 * k]], '#d9d9d9', 3);
    line(leg(fs), '#b9b9b9', 7); line(arm(fs), '#b9b9b9', 7);
    line([pt(1), pt(2)], '#3c3c3c', 6); line([pt(7), pt(8)], '#3c3c3c', 6);
    line([neck, pelvis], '#3c3c3c', 9);
    const h = pt(0); ctx.fillStyle = '#3c3c3c'; ctx.beginPath(); ctx.arc(h[0], h[1], r, 0, Math.PI * 2); ctx.fill();
    line(leg(ns), '#3c3c3c', 7); line(arm(ns), '#3c3c3c', 7);
  }
  function lzw(px) {
    const out = [];
    let cur = 0, bits = 0, size = 9, next = 258;
    const dict = new Map();
    const emit = c => { cur |= c << bits; bits += size; while (bits >= 8) { out.push(cur & 255); cur >>>= 8; bits -= 8; } };
    emit(256);
    let prefix = px[0];
    for (let i = 1; i < px.length; i++) {
      const k = px[i], key = prefix << 8 | k, v = dict.get(key);
      if (v !== undefined) { prefix = v; continue; }
      emit(prefix);
      if (next < 4096) { dict.set(key, next++); if (next > (1 << size) && size < 12) size++; }
      else { emit(256); dict.clear(); next = 258; size = 9; }
      prefix = k;
    }
    emit(prefix); emit(257);
    if (bits > 0) out.push(cur & 255);
    return out;
  }
  function makeGif(frames, fps, flip) {
    const k = 4, W = 480, H = 400;
    const cvs = document.createElement('canvas'); cvs.width = W; cvs.height = H;
    const ctx = cvs.getContext('2d', { willReadFrequently: true });
    const b = [];
    const w16 = v => b.push(v & 255, v >> 8 & 255);
    'GIF89a'.split('').forEach(c => b.push(c.charCodeAt(0)));
    w16(W); w16(H); b.push(0xF7, 0, 0);
    for (let i = 0; i < 256; i++) b.push(i, i, i);
    b.push(0x21, 0xFF, 11, ...'NETSCAPE2.0'.split('').map(c => c.charCodeAt(0)), 3, 1, 0, 0, 0);   // くり返し再生
    const delay = Math.round(100 / (fps || FPS));
    const px = new Uint8Array(W * H);
    frames.forEach(f => {
      drawFrame(ctx, f, flip, k);
      const d = ctx.getImageData(0, 0, W, H).data;
      for (let i = 0; i < px.length; i++) px[i] = d[i * 4];
      b.push(0x21, 0xF9, 4, 0); w16(delay); b.push(0, 0);
      b.push(0x2C); w16(0); w16(0); w16(W); w16(H); b.push(0, 8);
      const data = lzw(px);
      for (let i = 0; i < data.length; i += 255) { const n = Math.min(255, data.length - i); b.push(n); for (let j = 0; j < n; j++) b.push(data[i + j]); }
      b.push(0);
    });
    b.push(0x3B);
    return new Blob([new Uint8Array(b)], { type: 'image/gif' });
  }
  async function downloadGif(btn) {
    const label = btn.textContent;
    btn.disabled = true; btn.textContent = 'GIFを作っています…';
    await new Promise(r => setTimeout(r, 30));
    try {
      let frames, fps, flip = false;
      if (S.step === 'review') { frames = S.rec.frames.slice(S.trim[0], S.trim[1]); fps = S.rec.fps; }
      else { const src = source(S.name); const d = await load(src.name); frames = d.frames; fps = d.fps; flip = src.flip; }
      const blob = makeGif(frames, fps, flip);
      const fname = `${S.name.replace(/[\\/:*?"<>|]/g, '_')}.gif`;
      const file = new File([blob], fname, { type: 'image/gif' });
      // iPhone は共有シートから「画像を保存」やAIアプリに直接送れる
      if (/iP(hone|ad|od)/.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file] }).catch(() => {});
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = fname;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      }
    } catch (e) { C.toast('GIFを作れませんでした'); }
    btn.disabled = false; btn.textContent = label;
  }

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-pact]');
    if (!t || !C) return;
    const a = t.dataset.pact, nm = t.dataset.name;
    if (a === 'home') { stopCam(); R = null; C.back(); }
    else if (a === 'list') { stopCam(); R = null; S.step = 'list'; render(); }
    else if (a === 'cat') { S.cat = nm; renderList(); }
    else if (a === 'pick') { S.name = nm; S.step = has(nm) ? 'view' : 'cam'; if (S.step === 'cam') R = null; render(); }
    else if (a === 'cam') { S.step = 'cam'; R = R && { facing: R.facing }; render(); }
    else if (a === 'flipcam') { if (R && R.state === 'idle' || R && !R.state) { R.facing = R.facing === 'user' ? 'environment' : 'user'; renderCam(); } }
    else if (a === 'rec') startRec();
    else if (a === 'stop') stopRec();
    else if (a === 'save') save();
    else if (a === 'del') del();
    else if (a === 'gif') downloadGif(t);
  });

  window.Pose = {
    init(ctx) { C = ctx; if (navigator.onLine !== false) refresh().catch(() => {}); },
    _finish: finish, _gif: makeGif, _review: d => { S.rec = d; S.trim = [0, d.frames.length]; S.step = "review"; render(); },
    has, figHtml, start, open, render, stop: () => { stopCam(); R = null; },
  };
})();
