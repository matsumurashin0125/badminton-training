'use strict';
// iPhoneウィジェットから Scriptable の中で開いたとき（?sc=1）は、上の「×」「共有」ボタンの分だけ下げる
try { if (new URLSearchParams(location.search).get('sc')) sessionStorage.setItem('in-sc', '1'); if (sessionStorage.getItem('in-sc')) document.documentElement.classList.add('in-sc'); } catch (e) {}
/* =========================================================
   KOSO REN TRAINING — バドミントン基礎トレのカウントダウン＆記録アプリ
   アカウントを選ぶとサーバー(Cloud Storage)に同期、選ばなければ端末だけに保存
   ========================================================= */

const KEY = 'badtore.v1';                 // ログインなし（この端末のみ）で使うときの保存先
const SESSION_KEY = 'badtore.current';    // 選んでいるアカウント
const PREP_SEC = 5;          // 開始前カウント
const REST_COUNT_FROM = 5;   // インターバル残り何秒から音声カウントするか
const WORK_COUNT_FROM = 3;   // トレーニング残り何秒から音声カウントするか

const CAT = {
  core: { label: '体幹', emoji: '🧘' },
  foot: { label: 'フットワーク', emoji: '🏸' },
  stretch: { label: 'ストレッチ', emoji: '🤸' },
  mix:  { label: 'ミックス', emoji: '🔥' },
};
const PRESETS = {
  core: ['プランク', 'サイドプランク(右)', 'サイドプランク(左)', 'バックブリッジ', 'バードドッグ', 'ドローイン', 'レッグレイズ', 'クランチ', 'マウンテンクライマー'],
  foot: ['前後フットワーク', 'サイドステップ', '6点フットワーク', '4点フットワーク', 'シャドー', '反復横跳び', 'もも上げ', 'ランジ', 'スプリットステップ'],
  stretch: ['太もも前(右)', '太もも前(左)', 'ハムストリングス', 'ふくらはぎ(右)', 'ふくらはぎ(左)', 'アキレス腱', '股関節(開脚)', '股関節(あぐら)', 'お尻(右)', 'お尻(左)', '体側(右)', '体側(左)', '肩(右)', '肩(左)', '二の腕・肩甲骨', '手首・前腕', '背中・腰', '首'],
};

/* ---------------- おすすめメニュー ---------------- */
// at = 動画の中でその種目の30秒カウントが始まる位置（秒）。再生画面の「動画」表示はここに本番開始を合わせる
const withAt = (items, ats) => items.map((x, i) => ats[i] == null ? x : { ...x, at: ats[i] });
// オガトレ「開脚できるようになるストレッチ」の18種目（動画と同じ順番）
function ogatoreItems() {
  const it = (name, sec, interval = 5) => ({ id: uid(), category: 'stretch', name, sec, interval });
  const lr = (name, sec) => [it(`${name}(右)`, sec), it(`${name}(左)`, sec)];
  return [
    ...lr('お尻①（大臀筋）', 30), ...lr('お尻②（大臀筋）', 30),
    ...lr('もも裏①（ハムストリングス）', 30), ...lr('もも裏②（内側ハム）', 30),
    it('もも裏③（ハムストリングス）', 30),
    ...lr('内もも①（内転筋）', 30), ...lr('内もも②（内転筋）', 30),
    it('内もも③（合せき）', 30), it('股関節ひねり', 30),
    it('開脚①', 30), it('開脚②', 30), it('開脚③', 30, 0),
  ].map((x, i, a) => withAt([x], [[27, 69, 115, 154, 207, 244, 290, 332, 373, 419, 460, 508, 547, 600, 652, 689, 738, 789][i]])[0]);
}
// オガトレ「肩甲骨が『超』硬い人向け（基本版12分）」：①〜⑥は動画の「30秒キープ」を左右、W・Tは10回、仕上げは肩すくめ10秒→脱力
function ogatoreShoulderItems() {
  const it = (name, sec, interval = 5) => ({ id: uid(), category: 'stretch', name, sec, interval });
  const lr = (name, sec) => [it(`${name}(右)`, sec), it(`${name}(左)`, sec)];
  return [...lr('①僧帽筋上部', 30), ...lr('②肩甲挙筋', 30), ...lr('③僧帽筋中部', 30), ...lr('④頭板状筋', 30),
    ...lr('⑤広頸筋', 30), ...lr('⑥胸鎖乳突筋', 30),
    it('⑦Wエクササイズ（10回）', 80), it('⑧Tエクササイズ（10回）', 55), it('⑨仕上げ（肩すくめ10秒→脱力）', 40, 0)]
    .map((x, i) => withAt([x], [[26, 66, 111, 151, 193, 232, 274, 306, 353, 389, 434, 479, 515, 611, 680][i]])[0]);
}
// オガトレ「朝専用 疲れないカラダを作る10分ストレッチ」：動画のセリフの秒数（言っていない種目は動いている時間）
function ogatoreMorningItems() {
  const it = (name, sec, interval = 5) => ({ id: uid(), category: 'stretch', name, sec, interval });
  const lr = (name, sec) => [it(`${name}(右)`, sec), it(`${name}(左)`, sec)];
  return [...lr('骨盤調整（片側）', 30), it('骨盤調整（両側）', 30), ...lr('骨盤調整（縦方向）', 10),
    it('背骨ひねり(右)', 25), it('肩甲骨ほぐし(右)', 10), it('背骨ひねり(左)', 25), it('肩甲骨ほぐし(左)', 10),
    ...lr('仙骨調整（片側）', 10), it('仙骨調整（両側）', 30), ...lr('股関節の調整', 30),
    it('背骨（前後屈）', 30), it('背骨（側屈）', 20), ...lr('広背筋ストレッチ', 30), it('首まわり', 35),
    it('深呼吸＋Wエクササイズ（5回）', 30, 0)]
    .map((x, i) => withAt([x], [[4, 40, 75, 109, 126, 144, 180, 197, 239, 257, 271, 285, 321, 360, 400, 435, 470, 507, 544, 584][i]])[0]);
}
// オガトレ「股関節が『超』硬い人向け」：どの種目も動画で「30秒キープ」と言っている。腸腰筋だけ左から
function ogatoreHipItems() {
  const it = (name, sec, interval = 5) => ({ id: uid(), category: 'stretch', name, sec, interval });
  const lr = (name, sec) => [it(`${name}(右)`, sec), it(`${name}(左)`, sec)];
  return [...lr('大臀筋①（足を組む）', 30), ...lr('大臀筋②（膝を抱える）', 30), ...lr('大臀筋③（前脚を横に）', 30),
    ...lr('ハムストリングス（片脚）', 30), ...lr('外側ハムストリングス', 30), ...lr('長内転筋', 30),
    it('短内転筋（合せき）', 30), it('腸腰筋(左)', 30), it('腸腰筋(右)', 30, 0)]
    .map((x, i) => withAt([x], [[30, 67, 119, 158, 212, 253, 301, 342, 388, 434, 484, 522, 567, 614, 654][i]])[0]);
}
// オガトレ「じっくりカラダが変わる骨盤矯正」：どの動きも「30秒でスタート」。左右の順は動画で言っていないので片側／反対側
function ogatorePelvisItems() {
  const it = (name, sec, interval = 5) => ({ id: uid(), category: 'stretch', name, sec, interval });
  const both = (name, sec) => [it(`${name}（片側）`, sec), it(`${name}（反対側）`, sec)];
  return [...both('仰向け片膝倒し', 30), it('仰向け両膝交互倒し', 30), ...both('うつ伏せ片膝ゆらし', 30), it('うつ伏せ両膝ゆらし', 30),
    ...both('大転子ほぐし', 30),
    it('横向き骨盤下制（片側）', 30), it('横向き体幹回旋（片側）', 30), it('横向き骨盤下制（反対側）', 30), it('横向き体幹回旋（反対側）', 30),
    it('クラムシェル（片側）', 30), it('かかと上げ（片側）', 30), it('クラムシェル（反対側）', 30), it('かかと上げ（反対側）', 30),
    it('合せき膝パタパタ', 30, 0)]
    .map((x, i) => withAt([x], [[17, 57, 98, 154, 194, 236, 294, 334, 394, 449, 499, 545, 600, 644, 691, 728, 784][i]])[0]);
}
// オガトレ「肩甲骨が『超超』硬い人向け」：どの種目も「30秒」
function ogatoreShoulder2Items() {
  const it = (name, sec, interval = 5) => ({ id: uid(), category: 'stretch', name, sec, interval });
  const both = (name, sec) => [it(`${name}（片側）`, sec), it(`${name}（反対側）`, sec)];
  return [...both('三角筋ほぐし', 30), ...both('三角筋後部ストレッチ', 30), it('四つ這いで肩甲骨を感じる', 30),
    it('背骨（丸める・反らす）', 30), it('背骨（左右に曲げる）', 30), ...both('大胸筋ストレッチ', 30), ...both('菱形筋ストレッチ', 30),
    ...both('広背筋（片手）', 30), it('広背筋（両手）', 30, 0)]
    .map((x, i) => withAt([x], [[25, 60, 105, 146, 197, 240, 286, 338, 384, 431, 470, 517, 558, 611][i]])[0]);
}
// オガトレ「寝る前の脚のむくみ解消ストレッチ」：どれも仰向けで「30秒」。左右の順は言っていないので片側／反対側
function ogatoreLegItems() {
  const it = (name, sec, interval = 5) => ({ id: uid(), category: 'stretch', name, sec, interval });
  const both = (name, sec) => [it(`${name}（片側）`, sec), it(`${name}（反対側）`, sec)];
  return [...both('ふくらはぎほぐし', 30), ...both('長腓骨筋ほぐし', 30), ...both('足指グーパー', 30), ...both('足首の曲げ伸ばし', 30),
    ...both('もも裏の曲げ伸ばし', 30), ...both('内もも開閉', 30), it('手足ブラブラ', 30), it('手足グーパー', 30), it('仰向け深呼吸', 30, 0)]
    .map((x, i) => withAt([x], [[8, 45, 87, 122, 157, 193, 232, 268, 305, 342, 383, 415, 441, 496, 530][i]])[0]);
}
// オガトレ「体が硬い人の究極ストレッチ【2026年版】」：どれも「30秒キープ」
function ogatore2026Items() {
  const it = (name, sec, interval = 5) => ({ id: uid(), category: 'stretch', name, sec, interval });
  const both = (name, sec) => [it(`${name}（片側）`, sec), it(`${name}（反対側）`, sec)];
  return [...both('広背筋（四つ這い）', 30), ...both('大臀筋（肘をつく）', 30), ...both('ハムストリングス（膝立ち）', 30), ...both('腸腰筋（膝立ち）', 30),
    ...both('内転筋（肘で膝を押す）', 30), ...both('体側（立って）', 30), ...both('内転筋（片脚しゃがみ）', 30), it('立位前屈', 30, 0)]
    .map((x, i) => withAt([x], [[19, 57, 96, 131, 170, 205, 242, 280, 322, 359, 398, 438, 477, 512, 553][i]])[0]);
}
// オガトレのおすすめ（2026年12月追加の10本）：[種目名, 秒, 動画の開始秒, インターバル]
// 字幕で「30秒スタート」を確認したもの以外は、チャプターの位置から開始秒を合わせている（ずれはアプリで0.1秒単位で調整）
const OG_MORE = [
  { name: '朝専用・ベッドで全身（OGATORE）', video: 'https://youtu.be/rDYfhTEGBmo', tpl: 'og-bed@1', rows: [
    ['膝抱え（片側）', 30, 7], ['膝抱え（反対側）', 30, 45], ['脚倒しひねり（片側）', 30, 83], ['横向き肘回し（片側）', 30, 118], ['脚倒しひねり（反対側）', 30, 156], ['横向き肘回し（反対側）', 30, 192],
    ['もも裏の曲げ伸ばし（片側）', 30, 228], ['もも裏の曲げ伸ばし（反対側）', 30, 268], ['お尻をかかとへ（腰丸め）', 30, 310], ['胸を床へ（背中反らし）', 30, 348],
    ['四つ這いひねり（片側）', 30, 388], ['四つ這いひねり（反対側）', 30, 425], ['膝立ちひねり（左右交互）', 30, 456], ['Wエクササイズ', 30, 492, 0]] },
  { name: '朝5分・肩甲骨（OGATORE）', video: 'https://youtu.be/VTMYfFnkHh4', tpl: 'og-am-shoulder@1', rows: [
    ['肘回し（両肩）', 30, 13], ['胸開き', 30, 50], ['肩の外旋', 30, 85], ['側屈リーチ（片側）', 30, 127], ['側屈リーチ（反対側）', 30, 165],
    ['体ひねり肘回し（片側）', 30, 200], ['体ひねり肘回し（反対側）', 30, 236], ['Wエクササイズ', 45, 291], ['肩すくめ脱力', 25, 345, 0]] },
  { name: '背骨をほぐす7分（OGATORE）', video: 'https://youtu.be/MPmTn5MTcMw', tpl: 'og-spine@1', rows: [
    ['背骨 丸め反らし（四つ這い）', 25, 9], ['片膝立ち 丸め反らし（片側）', 30, 47], ['片膝立ち 横曲げ（片側）', 25, 83], ['片膝立ち ひねり（片側）', 25, 114],
    ['片膝立ち 丸め反らし（反対側）', 30, 150], ['片膝立ち 横曲げ（反対側）', 25, 184], ['片膝立ち ひねり（反対側）', 25, 217], ['3点支持ひねり（片側）', 25, 256], ['3点支持ひねり（反対側）', 25, 291],
    ['つま先タッチ（交互）', 30, 330], ['バックランジひねり（交互）', 30, 368], ['四股で体ひねり', 30, 410, 0]] },
  { name: '朝専用・元気になる全身9分（OGATORE）', video: 'https://youtu.be/H9ctJbhTR0Y', tpl: 'og-am-aqua@1', rows: [
    ['座って片膝倒し（片側）', 30, 11], ['座って片膝倒し（反対側）', 30, 47], ['座って両膝交互倒し', 30, 86], ['つま先伸ばし（片側）', 10, 121], ['つま先伸ばし（反対側）', 10, 138],
    ['脚組みひねり（片側）', 30, 158], ['座って肘回し（片側）', 10, 188], ['脚組みひねり（反対側）', 30, 211], ['座って肘回し（反対側）', 10, 241], ['うつ伏せ両膝ゆらし', 30, 265],
    ['大転子ほぐし（片側）', 10, 300], ['大転子ほぐし（反対側）', 10, 316], ['背骨 丸め反らし（四つ這い）', 30, 334], ['四つ這い 横曲げ', 30, 374],
    ['広背筋（四つ這い）（片側）', 30, 412], ['広背筋（四つ這い）（反対側）', 30, 448], ['首回し', 30, 493], ['Wエクササイズ', 30, 528, 0]] },
  { name: '夜の全身リセット9分（OGATORE）', video: 'https://youtu.be/_2g_qWssAEI', tpl: 'og-night-ice@1', rows: [
    ['広背筋（片側）', 30, 11], ['広背筋（反対側）', 30, 47], ['大臀筋（片側）', 30, 87], ['大臀筋（反対側）', 30, 123], ['梨状筋（片側）', 30, 161], ['梨状筋（反対側）', 30, 197],
    ['内転筋', 30, 232], ['腸腰筋（片側）', 30, 271], ['腸腰筋（反対側）', 30, 307], ['ハムストリングス（片脚）（片側）', 30, 345], ['ハムストリングス（片脚）（反対側）', 30, 381],
    ['ハムストリングス（両脚）', 30, 416], ['僧帽筋上部（片側）', 30, 461], ['僧帽筋上部（反対側）', 30, 497], ['肩甲挙筋（すくめて脱力）', 40, 537, 0]] },
  { name: '股関節が超硬い人向け・和室版（OGATORE）', video: 'https://youtu.be/LMz4DV66bV8', tpl: 'og-hip-washitsu@1', rows: [
    ['大臀筋①（足を組む）(右)', 30, 10], ['大臀筋①（足を組む）(左)', 30, 46], ['大臀筋②（膝を抱える）(右)', 30, 83], ['大臀筋②（膝を抱える）(左)', 30, 119],
    ['大臀筋③（前脚を横に）(右)', 30, 157], ['大臀筋③（前脚を横に）(左)', 30, 193], ['ハムストリングス（片脚）(右)', 30, 231], ['ハムストリングス（片脚）(左)', 30, 267],
    ['外側ハムストリングス(右)', 30, 306], ['外側ハムストリングス(左)', 30, 342], ['長内転筋(右)', 30, 380], ['長内転筋(左)', 30, 416],
    ['短内転筋（合せき）', 30, 454], ['腸腰筋(左)', 30, 491], ['腸腰筋(右)', 30, 527, 0]] },
  { name: '座ってできる全身7分（OGATORE）', video: 'https://youtu.be/aIIU5R2l-kQ', tpl: 'og-seated@1', rows: [
    ['準備運動（座って）', 30, 10], ['お尻（片側）', 30, 54], ['お尻（反対側）', 30, 90], ['内もも（合せき）', 30, 132], ['お尻レベルアップ（片側）', 30, 175], ['お尻レベルアップ（反対側）', 30, 211],
    ['体側（座って）（片側）', 30, 254], ['体側（座って）（反対側）', 30, 290], ['僧帽筋上部（片側）', 30, 333], ['僧帽筋上部（反対側）', 30, 369], ['大胸筋（片側）', 30, 412], ['大胸筋（反対側）', 30, 448, 0]] },
  { name: '肩こり解消12分（OGATORE）', video: 'https://youtu.be/7FY6SR6cyts', tpl: 'og-katakori@1', rows: [
    ['肩回し（前・後ろ）', 60, 19], ['僧帽筋上部（片側）', 30, 108], ['僧帽筋上部（反対側）', 30, 144], ['肩甲挙筋（片側）', 30, 187], ['肩甲挙筋（反対側）', 30, 223],
    ['僧帽筋中部（片側）', 30, 261], ['僧帽筋中部（反対側）', 30, 297], ['頭板状筋（片側）', 30, 334], ['頭板状筋（反対側）', 30, 370], ['広頸筋（片側）', 30, 408], ['広頸筋（反対側）', 30, 444],
    ['胸鎖乳突筋（片側）', 30, 482], ['胸鎖乳突筋（反対側）', 30, 518], ['広背筋（片側）', 30, 556], ['広背筋（反対側）', 30, 592], ['菱形筋', 30, 633], ['大胸筋', 30, 675],
    ['Tエクササイズ', 30, 716], ['肩すくめ脱力', 25, 761, 0]] },
  { name: '夜の全身ストレッチ9分・うみの杜（OGATORE）', video: 'https://youtu.be/NrJIhK_gOXc', tpl: 'og-night-umi@1', rows: [
    ['広背筋（片側）', 30, 12], ['広背筋（反対側）', 30, 48], ['大臀筋（片側）', 30, 87], ['大臀筋（反対側）', 30, 123], ['梨状筋（片側）', 30, 161], ['梨状筋（反対側）', 30, 197],
    ['内転筋', 30, 234], ['腸腰筋（片側）', 30, 273], ['腸腰筋（反対側）', 30, 309], ['ハムストリングス（片脚）（片側）', 30, 347], ['ハムストリングス（片脚）（反対側）', 30, 383],
    ['ハムストリングス（両脚）', 30, 420], ['僧帽筋上部（片側）', 30, 464], ['僧帽筋上部（反対側）', 30, 500], ['肩甲挙筋（すくめて脱力）', 40, 542, 0]] },
  { name: '自律神経を整える夜10分（OGATORE）', video: 'https://youtu.be/pwQUNwuFr4A', tpl: 'og-nerve@1', rows: [
    ['座って深呼吸', 30, 8], ['広背筋と体側（片側）', 30, 62], ['広背筋と体側（反対側）', 30, 98], ['僧帽筋上部（片側）', 30, 141], ['僧帽筋上部（反対側）', 30, 177],
    ['背骨 丸め反らし', 60, 218], ['背中を丸める（脊柱起立筋）', 30, 288], ['お腹を伸ばす（腹直筋）', 30, 328], ['背骨ひねり・強（片側）', 30, 443], ['背骨ひねり・強（反対側）', 30, 479],
    ['背骨ひねり・弱（片側）', 30, 522], ['背骨ひねり・弱（反対側）', 30, 558], ['仰向け深呼吸', 30, 601, 0]] },
  // ---- 2026年12月 さらに20本（どれもチャプターの位置から開始秒を推定。ずれはアプリで0.1秒単位で調整） ----
  { name: '反り腰を改善するストレッチ（OGATORE）', video: 'https://youtu.be/IPvnqtokBMk', tpl: 'og-sorigoshi@1', rows: [
    ['腰丸め（お腹に力）', 30, 19], ['腰丸めブリッジ', 30, 65], ['腰丸め（正座）', 30, 106], ['腰丸め（四つ這い）', 30, 159], ['パピーポジション', 30, 214],
    ['大腿直筋（うつ伏せ）（片側）', 30, 274], ['大腿直筋（うつ伏せ）（反対側）', 30, 310], ['大腿直筋（両脚）', 30, 377],
    ['大腿直筋（膝立ち）（片側）', 30, 439], ['大腿直筋（膝立ち）（反対側）', 30, 475], ['腰丸め（仕上げ）', 30, 534, 0]] },
  { name: '全身の疲れを取る夜12分（OGATORE）', video: 'https://youtu.be/9mCCZ39Gb5c', tpl: 'og-night12@1', rows: [
    ['広背筋（片側）', 30, 12], ['広背筋（反対側）', 30, 48], ['大臀筋（片側）', 30, 98], ['大臀筋（反対側）', 30, 134], ['梨状筋（片側）', 30, 188], ['梨状筋（反対側）', 30, 224],
    ['内転筋', 30, 276], ['腸腰筋（片側）', 30, 322], ['腸腰筋（反対側）', 30, 358], ['ハムストリングス（片脚）（片側）', 30, 408], ['ハムストリングス（片脚）（反対側）', 30, 444],
    ['ハムストリングス（両脚）', 30, 498], ['僧帽筋上部（片側）', 30, 551], ['僧帽筋上部（反対側）', 30, 587], ['肩甲挙筋（片側）', 30, 637], ['肩甲挙筋（反対側）', 30, 673, 0]] },
  { name: '頭痛・首こり解消7分（OGATORE）', video: 'https://youtu.be/8rOq_AqiNaw', tpl: 'og-headache@1', rows: [
    ['首ほぐし', 30, 11], ['首〜後頭部ほぐし', 30, 54], ['僧帽筋中部', 30, 93], ['肩甲挙筋（片側）', 30, 146], ['肩甲挙筋（反対側）', 30, 182],
    ['頭ストレッチ', 30, 228], ['側頭筋ほぐし', 30, 272], ['後頭筋ほぐし', 30, 326], ['首エクササイズ', 45, 374, 0]] },
  { name: '腰痛を根本から解消5分（OGATORE）', video: 'https://youtu.be/p1e5WRtTvVI', tpl: 'og-lowback5@1', rows: [
    ['梨状筋（左）', 30, 14], ['大臀筋＋骨盤矯正（左）', 30, 59], ['梨状筋（右）', 30, 103], ['大臀筋＋骨盤矯正（右）', 30, 143],
    ['広背筋（右）', 30, 179], ['広背筋（左）', 30, 237], ['広背筋＋背骨矯正（右）', 30, 278], ['広背筋＋背骨矯正（左）', 30, 329, 0]] },
  { name: '朝5分・ガチガチをほぐす（OGATORE）', video: 'https://youtu.be/gMIlRS_lbYA', tpl: 'og-am5@1', rows: [
    ['背骨ひねり（片側）', 30, 13], ['背骨ひねり（反対側）', 30, 49], ['背骨反らし（広背筋）', 30, 86], ['背骨丸め（菱形筋）', 25, 122], ['背骨横曲げ（腰方形筋）', 30, 156],
    ['横曲げリーチ（片側）', 30, 197], ['横曲げリーチ（反対側）', 30, 233], ['頭板状筋（片側）', 30, 264], ['頭板状筋（反対側）', 30, 300], ['Wエクササイズ', 30, 328, 0]] },
  { name: '風呂上がり20分・全身（OGATORE）', video: 'https://youtu.be/JdPVMVfmdzc', tpl: 'og-bath20@1', rows: [
    ['広背筋（片側）', 30, 15], ['広背筋（反対側）', 30, 51], ['大臀筋（片側）', 30, 105], ['大臀筋（反対側）', 30, 141], ['梨状筋（片側）', 30, 208], ['梨状筋（反対側）', 30, 244],
    ['広背筋（両手）', 30, 302], ['内転筋（レベル1）', 30, 361], ['内転筋（レベル2）', 30, 426], ['腸腰筋（片側）', 30, 485], ['腸腰筋（反対側）', 30, 521],
    ['ハムストリングス（片脚）（片側）', 30, 580], ['ハムストリングス（片脚）（反対側）', 30, 616], ['股関節ストレッチ（片側）', 30, 688], ['股関節ストレッチ（反対側）', 30, 724],
    ['ふくらはぎ（片側）', 30, 787], ['ふくらはぎ（反対側）', 30, 823], ['大胸筋（片側）', 30, 933], ['大胸筋（反対側）', 30, 969], ['仰向け深呼吸', 60, 1020], ['ジャックナイフ', 30, 1127, 0]] },
  { name: '腰痛改善12分・骨盤と背骨（OGATORE）', video: 'https://youtu.be/vZ4LYE0Ahe8', tpl: 'og-lowback12@1', rows: [
    ['腰丸め', 30, 11], ['股関節内旋', 45, 53], ['体幹回旋（片側）', 30, 123], ['体幹回旋（反対側）', 30, 159], ['ハムストリングス（片脚）（片側）', 30, 201], ['ハムストリングス（片脚）（反対側）', 30, 237],
    ['腸腰筋（片側）', 30, 275], ['腸腰筋（反対側）', 30, 311], ['脊柱起立筋', 40, 350], ['大臀筋（片側）', 30, 429], ['大臀筋（反対側）', 30, 465],
    ['梨状筋（片側）', 30, 508], ['梨状筋（反対側）', 30, 544], ['広背筋（片側）', 30, 582], ['広背筋（反対側）', 30, 618], ['腸腰筋・仕上げ（片側）', 30, 657], ['腸腰筋・仕上げ（反対側）', 30, 693, 0]] },
  { name: '夜のぐっすり10分（OGATORE）', video: 'https://youtu.be/XkgsF39kkRw', tpl: 'og-sleep10@1', rows: [
    ['座って深呼吸', 45, 26], ['背中とわき腹（片側）', 30, 104], ['背中とわき腹（反対側）', 30, 140], ['背骨 丸め反らし（四つ這い）', 45, 197],
    ['四つ這い 横曲げ（片側）', 30, 282], ['四つ這い 横曲げ（反対側）', 30, 318], ['背中を丸める（脊柱起立筋）', 60, 381],
    ['背骨ひねり・強（片側）', 45, 487], ['背骨ひねり・強（反対側）', 45, 543], ['背骨ひねり・弱（片側）', 45, 614], ['背骨ひねり・弱（反対側）', 45, 670, 0]] },
  { name: '座って8分・背中首肩（OGATORE）', video: 'https://youtu.be/bzGMeDoGpeA', tpl: 'og-seated8@1', rows: [
    ['肩すくめ脱力', 15, 15], ['僧帽筋上部（片側）', 30, 40], ['僧帽筋上部（反対側）', 30, 76], ['僧帽筋中部', 45, 113], ['菱形筋（座って）', 30, 187], ['大胸筋（座って）', 30, 224],
    ['脊柱起立筋', 30, 261], ['Tエクササイズ', 30, 302], ['逆Tエクササイズ', 30, 343], ['オールマイトエクササイズ', 30, 381], ['Wエクササイズ', 30, 417],
    ['肩甲骨回し', 30, 454], ['肩甲骨すくめて脱力', 30, 491, 0]] },
  { name: '夜の快眠9分（OGATORE）', video: 'https://youtu.be/09C7ti0xY4k', tpl: 'og-sleep9@1', rows: [
    ['広背筋（正座）', 30, 11], ['内転筋（仰向け）', 30, 49], ['脊柱起立筋', 30, 86], ['内転筋（片側）', 30, 124], ['腹斜筋（片側）', 30, 160], ['内転筋（反対側）', 30, 197], ['腹斜筋（反対側）', 30, 234],
    ['股関節内旋', 30, 271], ['ふくらはぎ（寝たまま）', 60, 309], ['内転筋（仕上げ）', 30, 382], ['手足グーパー', 30, 420], ['仰向け深呼吸', 45, 457, 0]] },
  { name: 'もも裏が超硬い人へ9分（OGATORE）', video: 'https://youtu.be/3_z8R2l4CKE', tpl: 'og-ham9@1', rows: [
    ['ハム遠位（片側）', 30, 28], ['ハム遠位（反対側）', 30, 64], ['ハム近位（片側）', 30, 123], ['ハム近位（反対側）', 30, 159], ['お尻（外旋筋群）（片側）', 30, 215], ['お尻（外旋筋群）（反対側）', 30, 251],
    ['ハム＋大内転筋（片側）', 30, 305], ['ハム＋大内転筋（反対側）', 30, 341], ['もも裏＋深呼吸（片側）', 30, 415], ['もも裏＋深呼吸（反対側）', 30, 475, 0]] },
  { name: 'もも裏・最新版7分（OGATORE）', video: 'https://youtu.be/CyWthETY73s', tpl: 'og-ham7@1', rows: [
    ['ハム近位（片膝立ち）（片側）', 30, 16], ['ハム近位（片膝立ち）（反対側）', 30, 52], ['ハム遠位（片膝立ち）（片側）', 30, 94], ['ハム遠位（片膝立ち）（反対側）', 30, 130],
    ['梨状筋（片側）', 30, 168], ['梨状筋（反対側）', 30, 204], ['ハム＋大内転筋（片側）', 30, 247], ['ハム＋大内転筋（反対側）', 30, 283], ['立位前屈', 30, 322], ['立位前屈＋深呼吸', 30, 365, 0]] },
  { name: '巻き肩を治す9分（OGATORE）', video: 'https://youtu.be/YfK_r3PeP6Q', tpl: 'og-makigata@1', rows: [
    ['小円筋・棘下筋（片側）', 30, 21], ['小円筋・棘下筋（反対側）', 30, 57], ['大胸筋・上腕二頭筋（片側）', 30, 122], ['大胸筋・上腕二頭筋（反対側）', 30, 158],
    ['胸椎を反らす（大胸筋）', 45, 209], ['Tエクササイズ', 45, 278], ['Wエクササイズ', 45, 345], ['肩の外旋', 45, 408, 0]] },
  { name: '内もも・脚のすき間11分（OGATORE）', video: 'https://youtu.be/IRcgH6VcLkQ', tpl: 'og-innerthigh@1', rows: [
    ['内もも全体', 30, 27], ['骨盤まわりほぐし', 45, 79], ['肛門挙筋トレーニング', 45, 160], ['大内転筋トレーニング（片側）', 30, 277], ['大内転筋トレーニング（反対側）', 30, 313],
    ['大内転筋・膝窩筋トレ（片側）', 30, 392], ['大内転筋・膝窩筋トレ（反対側）', 30, 428], ['大内転筋・膝窩筋トレ2（片側）', 30, 485], ['大内転筋・膝窩筋トレ2（反対側）', 30, 521], ['重心調整トレーニング', 45, 589, 0]] },
  { name: '夜の肩甲骨15分（OGATORE）', video: 'https://youtu.be/HCVb47eWgqA', tpl: 'og-night-shoulder@1', rows: [
    ['僧帽筋上部（片側）', 30, 16], ['僧帽筋上部（反対側）', 30, 52], ['僧帽筋上部・斜め（片側）', 30, 94], ['僧帽筋上部・斜め（反対側）', 30, 130], ['僧帽筋中部（片側）', 30, 168], ['僧帽筋中部（反対側）', 30, 204],
    ['肩甲挙筋（片側）', 30, 242], ['肩甲挙筋（反対側）', 30, 278], ['頭板状筋（片側）', 30, 316], ['頭板状筋（反対側）', 30, 352], ['広頸筋（片側）', 30, 391], ['広頸筋（反対側）', 30, 427],
    ['胸鎖乳突筋（片側）', 30, 469], ['胸鎖乳突筋（反対側）', 30, 505], ['広背筋（片側）', 30, 543], ['広背筋（反対側）', 30, 579], ['菱形筋（片側）', 30, 623], ['菱形筋（反対側）', 30, 659],
    ['大胸筋（片側）', 30, 697], ['大胸筋（反対側）', 30, 733], ['腹斜筋（片側）', 30, 771], ['腹斜筋（反対側）', 30, 807, 0]] },
  { name: 'デスクワーク肩首9分（OGATORE）', video: 'https://youtu.be/6_iaW_Td1cU', tpl: 'og-desk9@1', rows: [
    ['菱形筋（座って）', 30, 6], ['棘上筋', 30, 52], ['僧帽筋上部（片側）', 30, 91], ['僧帽筋上部（反対側）', 30, 127], ['大胸筋・鎖骨部', 30, 163],
    ['大胸筋・腹部Lv1（片側）', 30, 202], ['大胸筋・腹部Lv1（反対側）', 30, 238], ['大胸筋・腹部Lv2', 30, 279], ['広頸筋（片側）', 30, 319], ['広頸筋（反対側）', 30, 355],
    ['前腕伸筋（片側）', 30, 397], ['前腕伸筋（反対側）', 30, 433], ['逆Tエクササイズ', 30, 475], ['Wエクササイズ', 30, 512, 0]] },
  { name: '股関節15分・グアム（OGATORE）', video: 'https://youtu.be/7nJDNqpbJUU', tpl: 'og-hip-guam@1', rows: [
    ['ハムストリングス（膝立ち）Lv1（片側）', 30, 11], ['ハムストリングス（膝立ち）Lv1（反対側）', 30, 47], ['ハムストリングス（膝立ち）Lv2（片側）', 30, 86], ['ハムストリングス（膝立ち）Lv2（反対側）', 30, 122],
    ['腸腰筋（膝立ち）Lv1（片側）', 30, 160], ['腸腰筋（膝立ち）Lv1（反対側）', 30, 196], ['腸腰筋（膝立ち）Lv2（片側）', 30, 239], ['腸腰筋（膝立ち）Lv2（反対側）', 30, 275],
    ['内転筋（ランジ）Lv1（片側）', 30, 314], ['内転筋（ランジ）Lv1（反対側）', 30, 350], ['内転筋（ランジ）Lv2（片側）', 30, 394], ['内転筋（ランジ）Lv2（反対側）', 30, 430],
    ['内転筋（膝立ち）（片側）', 30, 469], ['腹斜筋（膝立ち）（片側）', 30, 510], ['内転筋（膝立ち）（反対側）', 30, 548], ['腹斜筋（膝立ち）（反対側）', 30, 585],
    ['内転筋＋腸腰筋Lv1（片側）', 30, 622], ['内転筋＋腸腰筋Lv1（反対側）', 30, 658], ['内転筋＋腸腰筋Lv2（片側）', 30, 705], ['内転筋＋腸腰筋Lv2（反対側）', 30, 741],
    ['内転筋＋腸腰筋Lv3（片側）', 30, 779], ['内転筋＋腸腰筋Lv3（反対側）', 30, 815], ['立位前屈Lv1', 30, 851], ['立位前屈Lv2', 30, 897], ['立位前屈Lv3', 30, 935, 0]] },
  { name: 'やる気がある日の全身22分（OGATORE）', video: 'https://youtu.be/oV0Rqt76bhM', tpl: 'og-full22@1', rows: [
    ['背骨丸め（低強度）', 30, 9], ['背骨反らし', 30, 49], ['背骨横曲げ', 30, 86], ['背骨ひねり（片側）', 30, 125], ['背骨ひねり（反対側）', 30, 161], ['背中反らしエクササイズ', 30, 197],
    ['大臀筋（片側）', 30, 236], ['大臀筋（反対側）', 30, 272], ['梨状筋（片側）', 30, 315], ['梨状筋（反対側）', 30, 351], ['広背筋（片側）', 30, 390], ['広背筋（反対側）', 30, 426],
    ['ハムストリングス（片脚）（片側）', 45, 464], ['ハムストリングス（片脚）（反対側）', 45, 543], ['短内転筋（片側）', 30, 617], ['短内転筋（反対側）', 30, 653],
    ['長内転筋（片側）', 30, 691], ['長内転筋（反対側）', 30, 727], ['内転筋群（片側）', 30, 766], ['内転筋群（反対側）', 30, 802], ['腸腰筋（片側）', 30, 840], ['腸腰筋（反対側）', 30, 876],
    ['脊柱起立筋', 45, 914], ['僧帽筋上部（片側）', 30, 994], ['僧帽筋上部（反対側）', 30, 1030], ['頭板状筋（片側）', 30, 1068], ['頭板状筋（反対側）', 30, 1104],
    ['広頸筋（片側）', 30, 1142], ['広頸筋（反対側）', 30, 1178], ['胸鎖乳突筋（片側）', 30, 1216], ['胸鎖乳突筋（反対側）', 30, 1252], ['側頭筋ほぐし', 30, 1288], ['Wエクササイズ', 30, 1326, 0]] },
  { name: '全身じっくり30分（OGATORE）', video: 'https://youtu.be/sQNv7j0N0sw', tpl: 'og-full30@1', rows: [
    ['広背筋（片側）', 30, 20], ['広背筋（反対側）', 30, 56], ['大臀筋（片側）', 30, 97], ['大臀筋（反対側）', 30, 133], ['梨状筋（片側）', 30, 180], ['梨状筋（反対側）', 30, 216],
    ['わき腹（腹斜筋・腰方形筋）（片側）', 30, 263], ['わき腹（腹斜筋・腰方形筋）（反対側）', 30, 299], ['腸腰筋（片側）', 30, 351], ['腸腰筋（反対側）', 30, 387],
    ['ハムストリングス（片脚）（片側）', 30, 430], ['ハムストリングス（片脚）（反対側）', 30, 466], ['大腿直筋・腹斜筋', 30, 516], ['内転筋', 30, 564], ['腕立て内転筋', 30, 608],
    ['卍ストレッチ（片側）', 30, 661], ['卍ストレッチ（反対側）', 30, 697], ['膝立ち外旋筋群（片側）', 30, 757], ['膝立ち外旋筋群（反対側）', 30, 793],
    ['前面（腸腰筋・腹筋）（片側）', 30, 854], ['前面（腸腰筋・腹筋）（反対側）', 30, 890], ['横腹（腸腰筋・腹斜筋）（片側）', 30, 937], ['横腹（腸腰筋・腹斜筋）（反対側）', 30, 973],
    ['ひねり（腸腰筋・腹斜筋）（片側）', 30, 1015], ['ひねり（腸腰筋・腹斜筋）（反対側）', 30, 1051], ['三角ストレッチ（もも裏）', 30, 1094],
    ['片足三角（ふくらはぎ）（片側）', 30, 1134], ['片足三角（ふくらはぎ）（反対側）', 30, 1170], ['あぐら（臀筋群）（片側）', 30, 1221], ['あぐら（臀筋群）（反対側）', 30, 1257],
    ['もも裏（片側）', 30, 1302], ['もも裏（反対側）', 30, 1338], ['内もも（片側）', 30, 1381], ['内もも（反対側）', 30, 1417],
    ['前腕・手の甲（片側）', 30, 1462], ['前腕・手の甲（反対側）', 30, 1498], ['前腕つけ根ほぐし（片側）', 30, 1553], ['前腕つけ根ほぐし（反対側）', 30, 1589], ['前腕・手のひら', 30, 1655],
    ['ふくらはぎ（片側）', 30, 1703], ['ふくらはぎ（反対側）', 30, 1739], ['仰向け深呼吸', 45, 1790, 0]] },
  { name: '外ももの張り解消9分（OGATORE）', video: 'https://youtu.be/4P3mr9fU6DA', tpl: 'og-outerthigh@1', rows: [
    ['大腿筋膜張筋（片側）', 30, 12], ['大腿筋膜張筋（反対側）', 30, 48], ['中殿筋（片側）', 30, 121], ['中殿筋（反対側）', 30, 157], ['大殿筋（片側）', 30, 218], ['大殿筋（反対側）', 30, 254],
    ['外側広筋（片側）', 30, 309], ['外側広筋（反対側）', 30, 345], ['ブリッジ（中殿筋）', 45, 407], ['アブダクション（片側）', 30, 471], ['アブダクション（反対側）', 30, 507],
    ['クラムシェル（片側）', 30, 569], ['クラムシェル（反対側）', 30, 605, 0]] },
  // ---- 2026年12月 さらに14本（どれもチャプターの位置から開始秒を推定。ずれはアプリで0.1秒単位で調整） ----
  { name: 'X脚を治す7分（OGATORE）', video: 'https://youtu.be/0d087RnndqY', tpl: 'og-xleg@1', rows: [
    ['内もも付け根ほぐし', 30, 13], ['内もも（片側）', 30, 56], ['内もも（反対側）', 30, 92], ['内もも（両側）', 30, 133], ['内ももひねり（片側）', 30, 177], ['内ももひねり（反対側）', 30, 213],
    ['お尻トレーニング①（片側）', 30, 252], ['お尻トレーニング①（反対側）', 30, 288], ['お尻トレーニング②（片側）', 30, 331], ['お尻トレーニング②（反対側）', 30, 367], ['O字スクワット', 45, 422, 0]] },
  { name: '開脚12分・シドニー（OGATORE）', video: 'https://youtu.be/wdLngKCYJ5E', tpl: 'og-split-sydney@1', rows: [
    ['大臀筋（片側）', 30, 8], ['大臀筋（反対側）', 30, 44], ['お尻レベルアップ（片側）', 30, 86], ['お尻レベルアップ（反対側）', 30, 122],
    ['ハムストリングス（片脚）（片側）', 30, 160], ['ハムストリングス（片脚）（反対側）', 30, 196], ['長内転筋（片側）', 30, 235], ['長内転筋（反対側）', 30, 271],
    ['ハムストリングス（両脚）', 45, 309], ['内もも②（片側）', 30, 383], ['内もも②（反対側）', 30, 419], ['外側ハム', 30, 455], ['合せき', 30, 493], ['骨盤まわりほぐし', 45, 532], ['開脚③', 45, 615, 0]] },
  { name: 'ボールで背中とお尻5分（OGATORE）', video: 'https://youtu.be/w0L6plNnuig', tpl: 'og-ball@1', rows: [
    ['菱形筋（ボール）（片側）', 30, 11], ['菱形筋（ボール）（反対側）', 30, 47], ['大臀筋（ボール）（片側）', 30, 88], ['大臀筋（ボール）（反対側）', 30, 124],
    ['中殿筋（ボール）（片側）', 30, 167], ['中殿筋（ボール）（反対側）', 30, 203], ['多裂筋（ボール）', 30, 243], ['頭板状筋（ボール）', 30, 286, 0]] },
  { name: '膝下O脚5分・脚（OGATORE）', video: 'https://youtu.be/hn2YonRHXG4', tpl: 'og-oleg@1', rows: [
    ['大臀筋（片側）', 30, 11], ['大臀筋（反対側）', 30, 47], ['骨盤調整（片側）', 45, 87], ['骨盤調整（両側）', 30, 163],
    ['大腿筋膜張筋Lv1（片側）', 30, 203], ['大腿筋膜張筋Lv1（反対側）', 30, 239], ['大腿筋膜張筋Lv2（片側）', 30, 282], ['大腿筋膜張筋Lv2（反対側）', 30, 318, 0]] },
  { name: '腰痛を消す8分・広背筋（OGATORE）', video: 'https://youtu.be/laNHVUwdxZM', tpl: 'og-lats8@1', rows: [
    ['広背筋①（片側）', 30, 183], ['広背筋①（反対側）', 30, 219], ['広背筋②（片側）', 30, 275], ['広背筋②（反対側）', 30, 311],
    ['背面ストレッチ（片側）', 30, 367], ['背面ストレッチ（反対側）', 30, 403, 0]] },
  { name: '朝9分・背骨を整える（OGATORE）', video: 'https://youtu.be/0wZ5nElZaRA', tpl: 'og-am-spine9@1', rows: [
    ['背骨丸め（四つ這い）', 30, 13], ['背骨 丸め反らし（四つ這い）', 30, 55], ['四つ這い 横曲げ', 30, 91], ['四つ這いひねり（片側）', 30, 129], ['四つ這いひねり（反対側）', 30, 165],
    ['背骨反らし（四つ這い）', 30, 202], ['広背筋（四つ這い）（片側）', 30, 240], ['広背筋（四つ這い）（反対側）', 30, 276], ['腹斜筋（膝立ち）（片側）', 30, 319], ['腹斜筋（膝立ち）（反対側）', 30, 355],
    ['立って背骨（前後屈）', 45, 399], ['立って背骨（側屈）', 45, 466], ['首まわり（立って）', 45, 532], ['Wエクササイズ', 45, 595, 0]] },
  { name: '肩こり解消9分・デスク版2（OGATORE）', video: 'https://youtu.be/8jqmWDjjERM', tpl: 'og-desk9b@1', rows: [
    ['菱形筋（座って）', 30, 12], ['棘上筋', 30, 52], ['棘下筋Lv1（片側）', 30, 91], ['棘下筋Lv1（反対側）', 30, 127], ['棘下筋Lv2（片側）', 30, 165], ['棘下筋Lv2（反対側）', 30, 201],
    ['大胸筋・鎖骨部（片側）', 30, 239], ['大胸筋・鎖骨部（反対側）', 30, 275], ['大胸筋・鎖骨部Lv2', 30, 312], ['大胸筋腹部＋胸鎖乳突筋（片側）', 30, 351], ['大胸筋腹部＋胸鎖乳突筋（反対側）', 30, 387],
    ['大胸筋・腹部Lv2', 30, 429], ['逆Tエクササイズ', 30, 469], ['Wエクササイズ', 30, 506, 0]] },
  { name: '座って3分・首肩背中（OGATORE）', video: 'https://youtu.be/rVVbuNMLcN8', tpl: 'og-seated3@1', rows: [
    ['菱形筋（座って）', 30, 13], ['脊柱起立筋', 30, 51], ['ジャックナイフ', 25, 89], ['Wエクササイズ', 25, 117], ['オールマイトエクササイズ', 25, 148], ['背骨ひねり（座って）', 45, 179, 0]] },
  { name: '寝ながら3分・坐骨神経痛と腰（OGATORE）', video: 'https://youtu.be/SMgzF7AntsM', tpl: 'og-sciatica3@1', rows: [
    ['股関節内旋エクササイズ（仰向け）', 30, 17], ['梨状筋ダイレクト（片側）', 30, 52], ['梨状筋ダイレクト（反対側）', 30, 84],
    ['梨状筋（片側）', 30, 123], ['梨状筋（反対側）', 30, 159], ['背骨 丸め反らし（四つ這い）', 45, 200, 0]] },
  { name: 'リラックス10分・全身（OGATORE）', video: 'https://youtu.be/mRz5ZZAi9dU', tpl: 'og-relax10@1', rows: [
    ['広背筋（片側）', 30, 14], ['広背筋（反対側）', 30, 46], ['大臀筋（片側）', 30, 87], ['大臀筋（反対側）', 30, 119], ['背骨エクササイズ（前後屈）', 30, 157], ['背骨エクササイズ（左右）', 30, 194],
    ['大転子ほぐし（片側）', 30, 232], ['大転子ほぐし（反対側）', 30, 268], ['股関節内旋', 30, 304], ['骨盤下制（片側）', 30, 342], ['体幹回旋（片側）', 30, 378],
    ['骨盤下制（反対側）', 30, 414], ['体幹回旋（反対側）', 30, 450], ['腹斜筋（片側）', 30, 489], ['腹斜筋（反対側）', 30, 521], ['肩のホールドリラックス', 45, 562, 0]] },
  { name: '集中力が上がる3分・肩首（OGATORE）', video: 'https://youtu.be/vSNkKGCACbo', tpl: 'og-focus3@1', rows: [
    ['僧帽筋上部（片側）', 30, 12], ['僧帽筋上部（反対側）', 30, 48], ['菱形筋', 30, 91], ['逆Tエクササイズ', 30, 133], ['Wエクササイズ', 30, 175], ['肩のホールドリラックス', 45, 218, 0]] },
  { name: '顔まわりスッキリ4分・首（OGATORE）', video: 'https://youtu.be/97cqdGPox5w', tpl: 'og-face4@1', rows: [
    ['耳上ほぐし（側頭筋）', 30, 6], ['耳たぶほぐし（側頭筋）', 30, 42], ['ほっぺたほぐし（咬筋）', 30, 78], ['アゴ下ほぐし（内側翼突筋）', 30, 115],
    ['首横のばし（胸鎖乳突筋）（片側）', 30, 151], ['首横のばし（胸鎖乳突筋）（反対側）', 30, 183], ['アゴゆらしエクササイズ', 30, 222], ['アゴ開きエクササイズ', 30, 259, 0]] },
  { name: '反り腰と猫背8分（OGATORE）', video: 'https://youtu.be/PELD32K0oXA', tpl: 'og-sway8@1', rows: [
    ['背中とわき腹（片側）', 30, 31], ['背中とわき腹（反対側）', 30, 75], ['背骨 丸め反らし（四つ這い）', 60, 132], ['腰丸めエクササイズ', 90, 263, 0]] },
  { name: '猫背改善5分・背中（OGATORE）', video: 'https://youtu.be/aSrdZ4aNRmg', tpl: 'og-catback5@1', rows: [
    ['背中ストレッチ①（片側）', 30, 20], ['背中ストレッチ①（反対側）', 30, 60], ['背中ストレッチ②', 45, 119], ['背中ストレッチ③（片側）', 45, 185], ['背中ストレッチ③（反対側）', 45, 260, 0]] },
];
const ogRows = rows => rows.map(([name, sec, at, interval = 5]) => ({ id: uid(), category: 'stretch', name, sec, interval, at }));
function samples() {
  const it = (category, name, sec, interval) => ({ id: uid(), category, name, sec, interval });
  const lr = (name, sec, interval = 5) => [it('stretch', `${name}(右)`, sec, interval), it('stretch', `${name}(左)`, sec, interval)];
  return [
    ...seed().programs,
    { id: uid(), name: '開脚ストレッチ（OGATORE）', video: 'https://youtu.be/Re5FPU5_37g', tpl: 'og-split@6', items: ogatoreItems() },
    { id: uid(), name: '肩甲骨ストレッチ（OGATORE）', video: 'https://youtu.be/ZYTlwh_FhoU', tpl: 'og-shoulder@5', items: ogatoreShoulderItems() },
    { id: uid(), name: '朝ストレッチ（OGATORE）', video: 'https://youtu.be/2EfFlQev4rg', tpl: 'og-morning@4', items: ogatoreMorningItems() },
    { id: uid(), name: '股関節ストレッチ（OGATORE）', video: 'https://youtu.be/0jhnX8BPzes', tpl: 'og-hip@3', items: ogatoreHipItems() },
    { id: uid(), name: '骨盤矯正（OGATORE）', video: 'https://youtu.be/QAXrsiUVDNk', tpl: 'og-pelvis@3', items: ogatorePelvisItems() },
    { id: uid(), name: '肩甲骨・超超硬い人向け（OGATORE）', video: 'https://youtu.be/Qxqcjj_k0WE', tpl: 'og-shoulder2@3', items: ogatoreShoulder2Items() },
    { id: uid(), name: '脚のむくみ解消・寝る前（OGATORE）', video: 'https://youtu.be/4SsJx5W8hNQ', tpl: 'og-legs@1', items: ogatoreLegItems() },
    { id: uid(), name: '体が硬い人の全身ストレッチ2026（OGATORE）', video: 'https://youtu.be/q8jr0KhoML4', tpl: 'og-2026@1', items: ogatore2026Items() },
    ...OG_MORE.map(m => ({ id: uid(), name: m.name, video: m.video, tpl: m.tpl, items: ogRows(m.rows) })),
  ];
}

/* ---------------- storage ---------------- */
const uid = () => Math.random().toString(36).slice(2, 10);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function seed() {
  const it = (category, name, sec, interval) => ({ id: uid(), category, name, sec, interval });
  return {
    settings: { voice: true },
    history: [],
    programs: [
      { id: uid(), name: '体幹ベーシック', items: [
        it('core', 'プランク', 30, 15), it('core', 'サイドプランク(右)', 30, 15),
        it('core', 'サイドプランク(左)', 30, 15), it('core', 'バックブリッジ', 30, 0) ] },
      { id: uid(), name: 'フットワーク基礎', items: [
        it('foot', '前後フットワーク', 30, 20), it('foot', 'サイドステップ', 30, 20),
        it('foot', '6点フットワーク', 45, 30), it('foot', 'シャドー', 60, 0) ] },
      { id: uid(), name: '練習後ストレッチ', items: [
        it('stretch', '太もも前(右)', 30, 5), it('stretch', '太もも前(左)', 30, 5),
        it('stretch', 'ハムストリングス', 30, 5), it('stretch', 'ふくらはぎ(右)', 30, 5),
        it('stretch', 'ふくらはぎ(左)', 30, 5), it('stretch', '肩(右)', 20, 5),
        it('stretch', '肩(左)', 20, 5), it('stretch', '手首・前腕', 20, 0) ] },
    ],
  };
}
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

let session = lsGet(SESSION_KEY);   // 選んでいるアカウント { id, name } / { local: true } / null = 未選択
const online = () => !!(session && session.id);
const cacheKey = (id = session && session.id) => id ? `badtore.u.${id}` : KEY;
const dirtyKey = (id = session && session.id) => `badtore.dirty.${id}`;

function practiceDayOf(ms) {   // normalize は起動直後に呼ばれるので pad/dayKey に頼らない
  const d = new Date(ms - 3600 * 1000), z = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
function normalize(d) {
  if (!d || !Array.isArray(d.programs)) return null;
  // 過去の記録も練習時刻から日付を付け直す（夜中1時までは前日）
  const history = (Array.isArray(d.history) ? d.history : []).map(h => h.at ? { ...h, day: practiceDayOf(h.at) } : h);
  const arr = a => (Array.isArray(a) ? a : []);
  return { programs: d.programs, history, settings: Object.assign({ voice: true }, d.settings), delLog: arr(d.delLog), delProgs: arr(d.delProgs), ogaAdded: arr(d.ogaAdded) };
}
function load() { return normalize(lsGet(cacheKey())) || seed(); }
function save() {
  lsSet(cacheKey(), db);
  if (online()) { lsSet(dirtyKey(), 1); scheduleSync(); }
}
let db = load();

/* ---------------- server API / 同期 ---------------- */
async function api(path, opt = {}) {
  let res;
  try {
    res = await fetch(path, {
      method: opt.method || 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: opt.body ? JSON.stringify(opt.body) : undefined,
    });
  } catch (e) { const er = new Error('通信できませんでした。電波の良いところで試してください'); er.offline = true; throw er; }
  let json = {};
  try { json = await res.json(); } catch (e) {}
  if (!res.ok) { const er = new Error(json.error || `エラーが発生しました (${res.status})`); er.status = res.status; throw er; }
  return json;
}
const userUrl = id => '/api/users/' + encodeURIComponent(id);
let syncTimer = null, syncing = null;
function scheduleSync() { clearTimeout(syncTimer); syncTimer = setTimeout(syncNow, 800); }
function syncNow() {
  if (syncing) return syncing;
  if (!online() || !lsGet(dirtyKey())) return Promise.resolve();
  const id = session.id, snapshot = JSON.stringify(db);
  setSync('…');
  syncing = (async () => {
    try {
      const r = await api(userUrl(id) + '/data', { method: 'PUT', body: JSON.parse(snapshot) });
      if (!online() || session.id !== id || JSON.stringify(db) === snapshot) {
        lsSet(dirtyKey(id), null);
        // サーバーで足し合わせた結果（ほかの端末の記録も入っている）に合わせる
        if (online() && session.id === id && r.data) {
          const nd = normalize(r.data);
          if (nd && JSON.stringify(nd) !== snapshot) { db = nd; lsSet(cacheKey(), db); if (view === 'home' || view === 'history') render(); }
        }
      }
      setSync('ok');
    } catch (e) {
      setSync('err');
      if (e.status === 404 && online() && session.id === id) accountGone();
    }
    syncing = null;
    if (online() && lsGet(dirtyKey()) && navigator.onLine !== false) scheduleSync();
  })();
  return syncing;
}
function setSync(st) {
  const el = document.getElementById('sync');
  if (!el) return;
  el.textContent = st === 'ok' ? '☁' : st === 'err' ? '⚠' : '…';
  el.className = 'sync ' + st;
}
window.addEventListener('online', syncNow);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });

async function pullFromServer() {
  if (!online()) return;
  const id = session.id;
  try {
    const r = await api(userUrl(id));
    if (!online() || session.id !== id) return;
    session.name = r.user.name; lsSet(SESSION_KEY, session);
    // この端末にしかない記録・メニューは消さずに足す（未送信の変更があればこの端末側を優先）
    const dirty = !!lsGet(dirtyKey()), server = normalize(r) || seed();
    db = normalize(SyncMerge.merge(server, db, dirty)) || server;
    lsSet(cacheKey(), db);
    const extra = db.history.length !== server.history.length || db.programs.length !== server.programs.length;
    if (dirty || extra) { lsSet(dirtyKey(), 1); syncNow(); }
    if (view === 'home' || view === 'history') render();
    setSync('ok');
  } catch (e) {
    setSync('err');
    if (e.status === 404 && online() && session.id === id) accountGone();
  }
}
function setSession(s) { session = s; lsSet(SESSION_KEY, s); }
function accountGone() {
  if (P) stopPlayer();
  lsSet(cacheKey(), null); lsSet(dirtyKey(), null);
  setSession(null); view = 'accounts'; render();
  toast('このアカウントは削除されています');
}

/* ---------------- dates / streak ---------------- */
const pad = n => String(n).padStart(2, '0');
// 練習日は夜中の1時で切り替わる（0:00〜0:59 の練習は前日に数える）
const practiceNow = () => new Date(Date.now() - 3600 * 1000);
const dayKey = (d = practiceNow()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const doneDays = () => new Set(db.history.map(h => h.day));
// その日にやった種類の色：t=体幹・フットワーク（赤） s=ストレッチ（青） r=両方（虹） o=わからない（オレンジ）
const catsOf = p => [...new Set(p.items.map(i => CAT[i.category] && i.category !== 'mix' ? i.category : 'core'))];
function kindOf(cats) { const t = cats.has('core') || cats.has('foot'), st = cats.has('stretch'); return t && st ? 'r' : t ? 't' : st ? 's' : 'o'; }
function dayKinds() {
  const by = {};
  for (const h of db.history) {
    const p = db.programs.find(x => x.id === h.programId);
    const cats = h.cats || (p ? catsOf(p) : []);
    (by[h.day] ||= new Set()); cats.forEach(c => by[h.day].add(c));
  }
  return Object.fromEntries(Object.entries(by).map(([d, c]) => [d, kindOf(c)]));
}
// 取り返し（makeup.js）：同じ日にメニューを3つ以上やった分で、それより前1週間の空いた日を埋める
function catEntries() {
  return db.history.map(h => { const p = db.programs.find(x => x.id === h.programId); return { day: h.day, cats: h.cats || (p ? catsOf(p) : []) }; });
}
const makeupOf = () => Makeup.fill([...doneDays()], Makeup.credits(catEntries()), dayKey());
const streakDays = () => new Set([...doneDays(), ...Object.keys(makeupOf().filled)]);
const memberDays = u => Makeup.allDays(u.summary.days, u.summary.credits || {}, dayKey());
const flameImg = (k, cls = 'fl', sc = 1) => `<img class="${cls}${k === 'off' ? ' off' : ''}"${sc < 1 ? ` style="transform:scale(${sc.toFixed(2)});transform-origin:50% 90%"` : ''} src="flame/${k && k !== 'off' ? k : 'o'}-anim.png" alt="🔥">`;
// コソ練ライオンの表情：今日やった／連続がかかってる／0日 で選ぶ（同じ日は同じ絵）
// ライオンの絵（分類は mascot/poses.json、選び方は lion.js）
let POSES = { a05: { group: 'done' }, h01: { group: 'hello' }, f01: { group: 'rest' } };
fetch('mascot/poses.json').then(r => r.json()).then(m => { POSES = m; if (view === 'home') render(); }).catch(() => {});
// 動くライオン：アプリの中（ホーム・完了・インターバル・みんな）はこちら。ウィジェットと記念日の看板は止まった絵
let ANIM = {};
fetch('mascot/anim/anim.json').then(r => r.json()).then(m => { ANIM = m; if (view === 'home' || view === 'members') render(); }).catch(() => {});
function animSrc(groups, seed = dayKey() + (session && session.id || '')) {
  const now = new Date();
  return Lion.pickAnim(ANIM, groups, { seed, month: now.getMonth() + 1, hour: now.getHours() });
}
function lionSrc(done, st, sign = false, seed = dayKey() + (session && session.id || '')) {
  const now = new Date();
  const L = Lion.pick(POSES, { done, st, seed, month: now.getMonth() + 1, hour: now.getHours(), sign });
  if (L.sign) return L.src;   // 記念日は「○日達成！」の看板
  return animSrc(done ? ['done', 'cheer'] : st > 0 ? ['pending', 'hello'] : ['rest'], seed) || L.src;
}
function streak(s = streakDays()) {
  let d = practiceNow();
  if (!s.has(dayKey(d))) d = addDays(d, -1);   // 今日まだでも昨日までの連続は維持
  let n = 0;
  while (s.has(dayKey(d))) { n++; d = addDays(d, -1); }
  return n;
}
function bestStreak(set = streakDays()) {
  const days = [...set].sort();
  let best = 0, cur = 0, prev = null;
  for (const k of days) {
    cur = (prev && dayKey(addDays(prev, 1)) === k) ? cur + 1 : 1;
    best = Math.max(best, cur);
    prev = new Date(k + 'T00:00:00');
  }
  return best;
}
const fmt = sec => { const m = Math.floor(sec / 60), s = sec % 60; return m ? `${m}分${s ? s + '秒' : ''}` : `${s}秒`; };
const totalSec = p => p.items.reduce((a, it, i) => a + (it.type === 'random6' ? it.sets * it.sec + (it.sets - 1) * (it.setRest || 0) : it.sec) + (i < p.items.length - 1 ? (it.interval || 0) : 0), PREP_SEC);
// YouTube の URL から動画IDを取り出す（youtu.be / watch?v= / shorts / embed / live）
const ytId = u => { const m = String(u || '').match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/); return m ? m[1] : null; };
const progCat = p => { if (!p.items.length) return CAT[p.cat] ? p.cat : 'stretch'; const c = new Set(p.items.map(i => CAT[i.category] ? i.category : 'core')); return c.size === 1 ? [...c][0] : 'mix'; };

/* ---------------- audio / voice ---------------- */
let ac = null, jaVoice = null;
function pickVoice() {
  try {
    const vs = speechSynthesis.getVoices();
    jaVoice = vs.find(v => /^ja[-_]JP/i.test(v.lang)) || vs.find(v => (v.lang || '').startsWith('ja')) || null;
  } catch (e) {}
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function unlockAudio() {   // iOSはタップ操作の中で一度鳴らす必要がある
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {}
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) {}
  pickVoice();
}
function speak(text, cancel = false) {
  if (!db.settings.voice) return;
  try {
    if (cancel) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ja-JP'; if (jaVoice) u.voice = jaVoice; u.rate = 1.1;
    speechSynthesis.speak(u);
  } catch (e) {}
}
function beep(freq = 880, dur = 0.12, vol = 0.3) {
  if (!ac) return;
  try {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination);
    o.start(); o.stop(ac.currentTime + dur);
  } catch (e) {}
}
const vib = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
const KANA = ['', 'いち', 'に', 'さん', 'よん', 'ご'];
function countVoice(s) { beep(s === 1 ? 990 : 660, 0.1, 0.25); speak(KANA[s] || String(s), true); }

let wakeLock = null;
async function requestWake() { try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch (e) {} }
function releaseWake() { try { wakeLock && wakeLock.release(); } catch (e) {} wakeLock = null; }
document.addEventListener('visibilitychange', () => { if (P && document.visibilityState === 'visible') requestWake(); });

/* ---------------- dialogs (確認・アクションシート・トースト) ---------------- */
function dialog({ title = '', msg = '', buttons = [], fields = [] }) {
  return new Promise(resolve => {
    const m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = `<div class="sheet card" role="dialog" aria-modal="true">
      ${title ? `<div class="sheet-title">${esc(title)}</div>` : ''}
      ${msg ? `<div class="sheet-msg">${esc(msg)}</div>` : ''}
      ${fields.map(f => `<div class="field" style="margin:12px 0 0"><label>${esc(f.label)}</label>
        <input class="input ${f.pin ? 'pin' : ''}" data-f="${f.key}" value="${esc(f.value || '')}" ${f.pin ? 'type="password" inputmode="numeric" maxlength="4" autocomplete="off"' : 'autocomplete="off"'}></div>`).join('')}
      <div class="sheet-btns">${buttons.map((b, i) => `<button class="btn ${b.style || ''}" data-i="${i}">${esc(b.label)}</button>`).join('')}</div>
    </div>`;
    const close = v => {
      dialog.values = {};
      m.querySelectorAll('[data-f]').forEach(i => { dialog.values[i.dataset.f] = i.value.trim(); });
      m.classList.add('out'); setTimeout(() => m.remove(), 150); resolve(v);
    };
    m.addEventListener('click', e => {
      const b = e.target.closest('[data-i]');
      if (b) close(buttons[+b.dataset.i].value);
      else if (e.target === m) close(null);
    });
    document.body.appendChild(m);
    const first = m.querySelector('[data-f]'); if (first) setTimeout(() => first.focus(), 50);
  });
}
async function formDialog(title, fields, ok = '保存') {
  const v = await dialog({ title, fields, buttons: [{ label: ok, value: true }, { label: 'キャンセル', value: false, style: 'white' }] });
  return v === true ? dialog.values : null;
}
const confirmDlg = (title, msg, ok = 'OK', danger = false) =>
  dialog({ title, msg, buttons: [{ label: ok, value: true, style: danger ? 'danger' : '' }, { label: 'キャンセル', value: false, style: 'white' }] })
    .then(v => v === true);
function toast(text, ms = 2200) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = text; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), ms);
}

/* ---------------- program actions ---------------- */
async function programMenu(id) {
  const p = db.programs.find(x => x.id === id);
  if (!p) return;
  const v = await dialog({
    title: p.name,
    msg: p.items.length ? `${p.items.length}種目・約${fmt(totalSec(p))}${p.video ? '・📺動画あり' : ''}` : '📺 動画のみ',
    buttons: [
      ...(p.video ? [{ label: '📺 動画を見ながらやる', value: 'video' }] : []),
      ...(p.items.length ? [{ label: p.video ? '⏱ タイマーでやる' : '▶ 開始', value: 'start' }] : []),
      { label: '✎ 編集', value: 'edit', style: 'blue' },
      { label: '⧉ 複製', value: 'dup', style: 'white' },
      { label: '🗑 削除', value: 'del', style: 'red' },
      { label: '閉じる', value: null, style: 'ghost' },
    ],
  });
  if (v === 'start') startProgram(id);
  else if (v === 'video') openVideo(id);
  else if (v === 'edit') openEditor(id);
  else if (v === 'dup') duplicateProgram(id);
  else if (v === 'del') { if (await deleteProgram(id)) render(); }
}
function duplicateProgram(id) {
  const p = db.programs.find(x => x.id === id);
  const copy = { ...p, id: uid(), name: p.name + '（コピー）', items: p.items.map(i => ({ ...i, id: uid() })) }; delete copy.from;
  db.programs.splice(db.programs.indexOf(p) + 1, 0, copy);
  save(); render(); toast('複製しました');
}
async function deleteProgram(id) {
  const p = db.programs.find(x => x.id === id);
  if (!p) return false;
  if (!(await confirmDlg('メニューを削除', `「${p.name}」を削除しますか？\n（これまでの記録は残ります）`, '削除する', true))) return false;
  db.programs = db.programs.filter(x => x.id !== id);
  db.delProgs = [...(db.delProgs || []), id].slice(-3000);   // ほかの端末から戻ってこないよう、消したことを覚えておく
  save(); toast('削除しました');
  return true;
}

/* ---------------- router ---------------- */
const app = document.getElementById('app');
let view = 'home', homeFilter = 'all', calMonth = new Date(), lastDone = null;
let E = null;   // editor state
let P = null;   // player state

function render() {
  if (!session && view !== 'accounts') view = 'accounts';
  if (view !== 'poses' && window.Pose) Pose.stop();
  if (window.KosoAndroid && session) try { KosoAndroid.setAccount(session.id); } catch (e) {}   // Androidアプリのウィジェットに今のアカウントを伝える
  if (view === 'accounts') renderAccounts();
  else if (view === 'members') renderMembers();
  else if (view === 'member') renderMember();
  else if (view === 'home') renderHome();
  else if (view === 'editor') renderEditor();
  else if (view === 'history') renderHistory();
  else if (view === 'done') renderDone();
  else if (view === 'android') renderAndroidGuide();
  else if (view === 'poses') { Pose.render(); return; }
  else if (view === 'video') { renderVideo(); return; }
  window.scrollTo(0, 0);
}
function nav(active) {
  return `<nav class="nav"><div class="nav-in">
    <button data-act="go-home" class="${active === 'home' ? 'on' : ''}"><span>🏠</span>ホーム</button>
    <button data-act="go-members" class="${active === 'members' ? 'on' : ''}"><span>👥</span>みんな</button>
    <button data-act="go-history" class="${active === 'history' ? 'on' : ''}"><span>📅</span>記録</button>
  </div></nav>`;
}

/* ---------------- home ---------------- */
// オガトレのメニュー（おすすめから追加したもの・名前に OGATORE / オガトレ）
const isOga = p => /OGATORE|オガトレ/.test(p.name || '') || String(p.tpl || '').startsWith('og-');
const tabOf = p => isOga(p) ? 'oga' : progCat(p);
// オガトレの系統（メニュー名から）
const OGA_GROUPS = [['body', '🧍 全身'], ['shoulder', '💪 肩・肩甲骨・首'], ['hip', '🦵 股関節・開脚'], ['pelvis', '🌀 骨盤・腰・背中'], ['leg', '🦶 脚'], ['other', '✨ そのほか']];
function ogaGroup(p) {
  const n = String(p.name || '');
  return /全身|朝|夜|硬い人の/.test(n) && !/肩|股関節|骨盤|脚/.test(n) ? 'body'
    : /肩|首/.test(n) ? 'shoulder' : /股関節|開脚/.test(n) ? 'hip' : /骨盤|腰|背/.test(n) ? 'pelvis' : /脚|ふくらはぎ|足|もも|ハム/.test(n) ? 'leg' : 'other';
}
// オガトレのシリーズ（メニュー名から。1つのメニューが複数のシリーズに入ることもある）
const OGA_SERIES = [['all', 'すべて', null], ['am', '☀️ 朝', /朝/], ['pm', '🌙 夜', /夜|寝る前|快眠|ぐっすり|風呂上がり/],
  ['stiff', '🪨 硬い人向け', /硬い|ガチガチ|開脚|股関節/], ['tired', '🛁 疲労回復', /疲れ|リセット|リラックス|むくみ|自律神経|風呂上がり|じっくり|やる気|集中力|元気|ぐっすり|快眠/],
  ['rehab', '🩹 リハビリ', /腰痛|頭痛|首こり|肩こり|巻き肩|反り腰|猫背|O脚|X脚|坐骨|骨盤矯正|張り|デスク|すき間/]];
const inSeries = (p, k) => { const s = OGA_SERIES.find(x => x[0] === k); return !s || !s[2] || s[2].test(p.name || ''); };
let ogaSeries = 'all';
const ogaOpen = new Set();
// 最近よくやったメニュー（新しい記録ほど重く数える）。足りない分は登録順で埋める
function oftenUsed(n) {
  const score = new Map();
  db.history.slice(-60).reverse().forEach((h, i) => {
    if (db.programs.some(p => p.id === h.programId)) score.set(h.programId, (score.get(h.programId) || 0) + 1 / (1 + i * 0.1));
  });
  const used = [...score].sort((a, b) => b[1] - a[1]).map(([id]) => db.programs.find(p => p.id === id));
  return [...used, ...db.programs.filter(p => !score.has(p.id))].slice(0, n);
}
function renderHome() {
  const st = streak(), days = doneDays(), today = practiceNow(), doneToday = days.has(dayKey()), kinds = dayKinds(), mu = makeupOf();
  const W = '日月火水木金土';
  let week = '';
  for (let i = 6; i >= 0; i--) {
    const d = addDays(today, -i), on = days.has(dayKey(d));
    const fl = !on && mu.filled[dayKey(d)];
    week += `<div class="day">${W[d.getDay()]}<div class="dot ${on ? `on k-${kinds[dayKey(d)] || 'o'}` : fl ? 'fill' : ''} ${i === 0 ? 'today' : ''}" ${fl ? 'title="取り返し"' : ''}>${on ? '✓' : fl ? '↺' : ''}</div></div>`;
  }
  const msg = doneToday ? '今日のトレーニング達成！この調子！'
    : st > 0 ? `今日やれば ${st + 1}日連続！記録を途切れさせないで` : '今日から連続記録をスタートしよう';
  // おすすめから追加済みのメニューに、あとから付いた動画URLを補う
  let filled = false;
  // オガトレのおすすめは最初から自分のメニューに入れておく（一度入れたものは、消したらもう戻さない）
  db.ogaAdded = db.ogaAdded || [];
  samples().forEach(sp => {
    if (!isOga(sp) || db.ogaAdded.includes(sp.name)) return;
    if (!db.programs.some(q => q.name === sp.name)) db.programs.push(sp);
    db.ogaAdded.push(sp.name); filled = true;
  });
  samples().forEach(sp => { if (sp.video) db.programs.forEach(q => { if (q.name === sp.name && !q.video) { q.video = sp.video; filled = true; } }); });
  // おすすめのオガトレメニューを最新の秒数に更新（自分で編集したものは tpl が外れるので触らない）
  const TPL = { '開脚ストレッチ（OGATORE）': ['og-split', 6, ogatoreItems], '肩甲骨ストレッチ（OGATORE）': ['og-shoulder', 5, ogatoreShoulderItems], '朝ストレッチ（OGATORE）': ['og-morning', 4, ogatoreMorningItems],
    '股関節ストレッチ（OGATORE）': ['og-hip', 3, ogatoreHipItems], '骨盤矯正（OGATORE）': ['og-pelvis', 3, ogatorePelvisItems], '肩甲骨・超超硬い人向け（OGATORE）': ['og-shoulder2', 3, ogatoreShoulder2Items],
    '脚のむくみ解消・寝る前（OGATORE）': ['og-legs', 1, ogatoreLegItems], '体が硬い人の全身ストレッチ2026（OGATORE）': ['og-2026', 1, ogatore2026Items] };
  OG_MORE.forEach(m => { const [k, v] = m.tpl.split('@'); TPL[m.name] = [k, +v, () => ogRows(m.rows)]; });
  db.programs.forEach(q => {
    const t = TPL[q.name]; if (!t) return;
    const [key, ver, make] = t;
    if (q.tpl === `${key}@${ver}`) return;
    if (q.tpl && !q.tpl.startsWith(key + '@')) return;
    q.items = make(); q.tpl = `${key}@${ver}`; filled = true;
  });
  // 一度だけ：インターバル中も動画を流していた頃に合わせた値は、ちょうど5秒ずれているので戻す
  db.programs.forEach(q => {
    if (q.fix5 || !q.video) return;
    const sp = samples().find(x => x.video === q.video); if (!sp) return;
    q.items.forEach(i => {
      const b = sp.items.find(x => x.name === i.name);
      if (!b || b.at == null || i.at == null) return;
      const d = i.at - b.at;
      if (Math.abs(Math.abs(d) - 5) <= 1) i.at = Math.round((i.at - Math.sign(d) * 5) * 10) / 10;
    });
    q.fix5 = true; filled = true;
  });
  if (filled) save();
  const shown = p => homeFilter === 'oga' ? p.name.replace(/[（(]OGATORE[)）]/, '').trim() : p.name;   // オガトレのタブでは（OGATORE）を省く
  // 「よく使う」は最近よくやったメニューを5つまで。ほかは種類のタブ（オガトレはオガトレのタブ）
  const list = homeFilter === 'all' ? oftenUsed(5) : homeFilter === 'fav' ? db.programs.filter(p => p.fav)
    : db.programs.filter(p => tabOf(p) === homeFilter && (homeFilter !== 'oga' || inSeries(p, ogaSeries)));
  const rest = homeFilter === 'all' ? db.programs.length - list.length : 0;
  const progCard = p => {
    const c = progCat(p);
    return `<div class="card prog" data-act="start" data-id="${p.id}">
      <div class="prog-ic ${c}">${CAT[c].emoji}</div>
      <div class="prog-body">
        <div class="prog-name">${esc(shown(p))}</div>
        <div class="prog-meta"><span class="badge ${c}">${CAT[c].label}</span>　${p.items.length ? `${p.items.length}種目・約${fmt(totalSec(p))}` : '動画のみ'}${p.video ? '・📺' : ''}${p.from ? `・👤${esc(p.from.name)}` : ''}</div>
      </div>
      <button class="fav-btn ${p.fav ? 'on' : ''}" data-act="fav" data-id="${p.id}" aria-label="${p.fav ? 'お気に入りから外す' : 'お気に入りに入れる'}">${p.fav ? '★' : '☆'}</button>
      <button class="edit" data-act="more" data-id="${p.id}" aria-label="編集・削除">⋯</button>
      <div class="play">▶</div>
    </div>`;
  };
  const sampleCard = ({ sp, i }) => `
    <div class="card prog sample-card" data-act="add-sample" data-id="${i}">
      <div class="prog-ic ${progCat(sp)}">${CAT[progCat(sp)].emoji}</div>
      <div class="prog-body"><div class="prog-name">${esc(shown(sp))}</div>
        <div class="prog-meta">${sp.items.length}種目・約${fmt(totalSec(sp))}</div></div>
      <div class="add-pill">＋追加</div></div>`;
  const sugg = homeFilter === 'all' || homeFilter === 'fav' || homeFilter === 'mix' ? [] : samples().map((sp, i) => ({ sp, i })).filter(({ sp }) => tabOf(sp) === homeFilter && !db.programs.some(q => q.name === sp.name));
  // オガトレは系統ごと（全身・肩・股関節…）に、追加済みとおすすめをまとめて並べる
  // 部位のタブ（押すと開く）。シリーズを選んでいるときは全部開いておく
  const ogaHtml = () => `<div class="series">${OGA_SERIES.map(([k, l]) =>
    `<button class="chip ${ogaSeries === k ? 'on' : ''}" data-act="oga-series" data-id="${k}">${l}</button>`).join('')}</div>`
    + (OGA_GROUPS.map(([g, label]) => {
      const own = list.filter(p => ogaGroup(p) === g), sp = sugg.filter(x => ogaGroup(x.sp) === g && inSeries(x.sp, ogaSeries));
      const n = own.length + sp.length; if (!n) return '';
      const open = ogaSeries !== 'all' || ogaOpen.has(g);
      return `<button class="oga-group ${open ? 'open' : ''}" data-act="oga-open" data-id="${g}" aria-expanded="${open}">${label}<span class="oga-n">${n}</span><span class="oga-arrow">›</span></button>`
        + (open ? `<div class="oga-list">${own.map(progCard).join('')}${sp.map(sampleCard).join('')}</div>` : '');
    }).join('') || `<div class="empty">このシリーズのメニューはまだありません</div>`)
    + (sugg.length ? `<div class="more-note">＋追加 を押すと自分のメニューに入ります</div>` : '');
  const progs = homeFilter === 'oga' ? ogaHtml() : list.length ? list.map(progCard).join('') + (rest > 0 ? `<div class="more-note">ほかに ${rest} 個のメニューがあります。上のタブから開けます</div>` : '')
    : homeFilter === 'all' ? `<div class="empty">メニューがありません。<br>右下の＋から作成しよう</div>`
    : homeFilter === 'fav' ? `<div class="empty">メニューの ☆ を押すと、ここに入ります</div>`
    : `<div class="empty">${homeFilter === 'oga' ? '下のおすすめからオガトレのメニューを追加できます' : 'この種類のメニューはまだありません'}</div>`;
  const suggHtml = sugg.length && homeFilter !== 'oga' ? `<div class="sec-title">おすすめ<span class="muted">タップで自分のメニューに追加</span></div><div class="wrap">${sugg.map(sampleCard).join('')}</div>` : '';

  app.innerHTML = `
    <div class="top"><h1 class="brand"><img src="icon-192.png" alt="" width="34" height="34">KOSO REN <span>TRAINING</span></h1>
      ${online() ? `<button class="me-chip" data-act="switch-acct" aria-label="${esc(session.name)}（アカウント切り替え）">${avatar(session, false, true)}<span class="chip-name">${esc(session.name)}</span><span id="sync" class="sync">☁</span></button>` : `<button class="me-chip" data-act="switch-acct">アカウント</button>`}</div>
    <div class="card streak">
      <img class="mascot ${doneToday ? 'on' : ''}" src="${lionSrc(doneToday, st)}" alt="">
      <div><div class="streak-num">${flameImg(doneToday ? kinds[dayKey()] : (st ? 'o' : 'off'), 'fl big', Lion.flameScale(doneToday, new Date().getHours()))}${st}<small>日連続</small></div><div class="streak-msg">${msg}</div></div>
    </div>
    <div class="card week">${week}${Object.keys(mu.filled).length ? `<div class="makeup-note">↺ 取り返し：同じ日にメニューを3つ以上やると（ストレッチもOK）、3つめから1つにつき、その日より前1週間の休んだ日を1日埋められます</div>` : ''}</div>
    <div class="sec-title">メニュー（タップで開始）</div>
    <div class="tabs">
      ${[['all', '🕘 よく使う'], ['fav', '⭐ お気に入り'], ['oga', 'オガトレ'], ['core', '体幹'], ['stretch', 'ストレッチ'], ['foot', 'フットワーク'], ['mix', 'ミックス']].map(([k, l]) =>
        `<button class="tab ${homeFilter === k ? 'on' : ''}" data-act="filter" data-id="${k}">${l}</button>`).join('')}
    </div>
    <div class="wrap">${progs}</div>
    ${suggHtml}
    ${online() ? `<button class="pose-reg-btn" data-act="go-poses">🦴 骨格を登録する<small>ストレッチの動きを撮って、再生画面の棒人間にする</small></button>` : ''}
    <button class="fab" data-act="new" aria-label="新規作成">＋</button>
    ${nav('home')}`;
  // 選んでいるタブが横スクロールの外に隠れないように
  const tabOn = app.querySelector('.tabs .tab.on'), tabs = tabOn && tabOn.parentElement;
  if (tabs) tabs.scrollLeft = Math.max(0, tabOn.offsetLeft - tabs.offsetLeft - (tabs.clientWidth - tabOn.offsetWidth) / 2);
  const chOn = app.querySelector('.series .chip.on'), chs = chOn && chOn.parentElement;
  if (chs) chs.scrollLeft = Math.max(0, chOn.offsetLeft - chs.offsetLeft - (chs.clientWidth - chOn.offsetWidth) / 2);
}

/* ---------------- editor ---------------- */
function openEditor(id) {
  const p = id ? db.programs.find(x => x.id === id) : null;
  E = {
    id: p ? p.id : null,
    name: p ? p.name : '',
    video: p && p.video ? p.video : '',
    synced: !!(p && p.synced),
    items: p ? p.items.map(i => ({ ...i })) : [],
    form: blankForm(p && p.items.length ? p.items[p.items.length - 1].category : 'core'),
    editIndex: null,   // 種目を編集中ならその番号
  };
  view = 'editor'; render();
}
function blankForm(category = 'core') {
  return { category, name: '', sec: 30, useInt: true, intSec: 15, kind: 'normal', sets: 3, tempo: 2.0, setRest: 30, points: [1, 2, 3, 4, 5, 6] };
}
const keepScroll = fn => { const y = window.scrollY; fn(); window.scrollTo(0, y); };
/* ---- ランダム6点 ---- */
const R6_ALL = [1, 2, 3, 4, 5, 6];
const R6_PRESETS = [['all', '6点ぜんぶ', R6_ALL], ['front', '前の2点', [1, 4]], ['back', '後ろの2点', [3, 6]], ['side', '横の2点', [2, 5]], ['corner', '四隅', [1, 3, 4, 6]]];
const isR6 = it => it && it.type === 'random6';
const r6Sec = it => it.sets * it.sec + (it.sets - 1) * (it.setRest || 0);
const r6Sub = it => `${it.sets}セット×${it.sec}秒・${Number(it.tempo).toFixed(1)}秒ごと${(it.points || R6_ALL).length < 6 ? `・${(it.points || R6_ALL).join('')}番` : ''}`;
// 左列 1・2・3、右列 4・5・6、上がネット側
function courtHtml(lit, points, small) {
  const cell = n => `<div class="r6-cell ${lit === n ? 'lit' : ''} ${points && !points.includes(n) ? 'off' : ''}" data-n="${n}">${n}</div>`;
  return `<div class="r6-court ${small ? 'small' : ''}">${[1, 4, 2, 5, 3, 6].map(cell).join('')}</div>`;
}
function readForm() {
  const f = E.form;
  const q = s => app.querySelector(s);
  if (q('#f-name')) f.name = q('#f-name').value.trim();
  if (q('#f-sec')) f.sec = Math.max(0, parseInt(q('#f-sec').value, 10) || 0);
  if (q('#f-int')) f.intSec = Math.max(0, parseInt(q('#f-int').value, 10) || 0);
  if (q('#p-name')) E.name = q('#p-name').value.trim();
  if (q('#p-video')) E.video = q('#p-video').value.trim();
  if (q('#f-sets')) f.sets = Math.min(10, Math.max(1, parseInt(q('#f-sets').value, 10) || 1));
  if (q('#f-tempo')) f.tempo = Math.round(Math.min(5, Math.max(0.8, parseFloat(q('#f-tempo').value) || 2)) * 10) / 10;
  if (q('#f-srest')) f.setRest = Math.min(600, Math.max(0, parseInt(q('#f-srest').value, 10) || 0));
}
function renderEditor() {
  const f = E.form;
  const editing = E.editIndex !== null;
  const items = E.items.map((it, i) => `
    <div class="card item ${E.editIndex === i ? 'editing' : ''}" data-act="edit-item" data-id="${i}">
      <div class="item-n">${i + 1}</div>${window.figHtml ? figHtml(it.name, true) : ''}
      <div class="item-body"><div class="item-name">${esc(it.name)}</div>
        <div class="item-sub"><span class="badge ${it.category}">${isR6(it) ? '🎯 ランダム6点' : CAT[it.category].label}</span>　${isR6(it) ? r6Sub(it) : `${it.sec}秒`}${E.editIndex === i ? '　<b class="edit-tag">編集中</b>' : ''}</div></div>
      <button data-act="edit-item" data-id="${i}" aria-label="編集">✎</button>
      <button data-act="up" data-id="${i}" aria-label="上へ" ${i === 0 ? 'disabled' : ''}>▲</button>
      <button data-act="down" data-id="${i}" aria-label="下へ" ${i === E.items.length - 1 ? 'disabled' : ''}>▼</button>
      <button data-act="del-item" data-id="${i}" aria-label="削除">🗑</button>
    </div>
    ${i < E.items.length - 1 ? `<div class="int-line">${it.interval ? `⏸ インターバル ${it.interval}秒` : `⏩ すぐ次へ`}</div>` : ''}`).join('');

  app.innerHTML = `
    <div class="top"><button class="x" data-act="cancel-edit" aria-label="閉じる">✕</button>
      <h1>${E.id ? 'メニューを編集' : 'メニューを作成'}</h1><div style="width:40px"></div></div>
    <div class="wrap">
      <div class="field"><label>トレーニング名</label>
        <input id="p-name" class="input" placeholder="例：朝の体幹セット" value="${esc(E.name)}"></div>
      <div class="field"><label>📺 動画（YouTube の URL・任意）</label>
        <input id="p-video" class="input" inputmode="url" autocomplete="off" placeholder="https://youtu.be/…" value="${esc(E.video)}">
        <div class="muted" style="margin-top:6px">入れておくと、動画を見ながらやって記録できます。動画だけならメニューの追加は不要です</div>
        ${E.synced ? `<label class="muted" style="display:flex;gap:6px;align-items:center;margin-top:8px"><input type="checkbox" id="p-resync"> 動画とカウントのタイミングを調整し直す</label>` : ''}</div>

      ${E.items.length ? `<div class="sec-title">追加済み（${E.items.length}種目）<span class="muted">タップで編集</span></div><div class="items">${items}</div>` : ''}

      <div class="sec-title" id="form-title">${editing ? `${E.editIndex + 1}番目のメニューを編集` : E.items.length ? '次のメニュー' : '1つ目のメニュー'}</div>
      <div class="card form-box ${editing ? 'editing' : ''}">
        <div class="field"><label>種類</label>
          <div class="seg">
            <button class="core ${f.category === 'core' ? 'on' : ''}" data-act="cat" data-id="core">🧘 体幹</button>
            <button class="foot ${f.category === 'foot' ? 'on' : ''}" data-act="cat" data-id="foot">🏸 フットワーク</button>
            <button class="stretch ${f.category === 'stretch' ? 'on' : ''}" data-act="cat" data-id="stretch">🤸 ストレッチ</button>
          </div></div>
        ${f.category === 'foot' ? `<div class="field"><label>やり方</label>
          <div class="seg">
            <button class="plain ${f.kind !== 'random6' ? 'on' : ''}" data-act="kind" data-id="normal">⏱ カウントダウン</button>
            <button class="plain ${f.kind === 'random6' ? 'on' : ''}" data-act="kind" data-id="random6">🎯 ランダム6点</button>
          </div>
          ${f.kind === 'random6' ? '<div class="muted" style="margin-top:6px">光った番号の位置へ動いてセンターに戻る。合図はランダムに出ます</div>' : ''}</div>` : ''}
        <div class="field"><label>メニュー名</label>
          <input id="f-name" class="input" placeholder="${f.kind === 'random6' ? 'ランダム6点' : 'メニュー名を入力'}" value="${esc(f.name)}">
          ${f.kind === 'random6' ? '' : `<div class="chips">${PRESETS[f.category].map(n => `<button class="chip" data-act="preset" data-id="${esc(n)}">${esc(n)}</button>`).join('')}</div>`}
          ${window.figHtml && figHtml(f.name) ? `<div class="fig-preview">${figHtml(f.name)}</div>` : ''}
        </div>
        ${f.kind === 'random6' ? `
        <div class="field"><label>セット数</label>
          <div class="stepper"><button data-act="sets" data-id="-1">−</button>
            <input id="f-sets" class="input" type="number" inputmode="numeric" min="1" max="10" value="${f.sets}">
            <button data-act="sets" data-id="1">＋</button></div></div>` : ''}
        <div class="field"><label>${f.kind === 'random6' ? '1セットの秒数' : '秒数'}</label>
          <div class="stepper"><button data-act="sec" data-id="-5">−</button>
            <input id="f-sec" class="input" type="number" inputmode="numeric" min="1" value="${f.sec}">
            <button data-act="sec" data-id="5">＋</button></div>
          <div class="quick">${[20, 30, 45, 60, 90].map(s => `<button data-act="sec-set" data-id="${s}">${s}秒</button>`).join('')}</div>
        </div>
        ${f.kind === 'random6' ? `
        <div class="field"><label>合図の間隔（秒）</label>
          <div class="stepper"><button data-act="tempo" data-id="-0.1">−</button>
            <input id="f-tempo" class="input" type="number" inputmode="decimal" step="0.1" min="0.8" max="5" value="${Number(f.tempo).toFixed(1)}">
            <button data-act="tempo" data-id="0.1">＋</button></div>
          <div class="quick">${[1.0, 1.5, 2.0, 2.5, 3.0].map(t => `<button data-act="tempo-set" data-id="${t}">${t.toFixed(1)}</button>`).join('')}</div>
          <div class="muted" style="margin-top:6px">小さいほど速い（0.8〜5.0秒）</div></div>
        <div class="field"><label>セット間の休憩（秒）</label>
          <div class="stepper"><button data-act="srest" data-id="-5">−</button>
            <input id="f-srest" class="input" type="number" inputmode="numeric" min="0" value="${f.setRest}">
            <button data-act="srest" data-id="5">＋</button></div>
          <div class="quick">${[0, 15, 30, 45, 60].map(s => `<button data-act="srest-set" data-id="${s}">${s ? s + '秒' : 'なし'}</button>`).join('')}</div></div>
        <div class="field"><label>使う点（タップで切り替え）</label>
          <div class="r6-pick">${courtHtml(null, f.points, true).replace(/class="r6-cell/g, 'data-act="pt-toggle" class="r6-cell').replace(/data-n="(\d)"/g, 'data-id="$1"')}
            <div class="chips r6-presets">${R6_PRESETS.map(([k, label, pts]) => `<button class="chip ${pts.join() === f.points.join() ? 'on' : ''}" data-act="pt-preset" data-id="${k}">${label}</button>`).join('')}</div>
          </div></div>` : ''}
        <div class="field" style="margin-bottom:${f.useInt ? 14 : 0}px"><label>次のメニューまでのインターバル</label>
          <div class="seg">
            <button class="plain ${!f.useInt ? 'on' : ''}" data-act="int" data-id="0">なし</button>
            <button class="plain ${f.useInt ? 'on' : ''}" data-act="int" data-id="1">あり</button>
          </div></div>
        ${f.useInt ? `<div class="field" style="margin:0"><label>インターバル秒数</label>
          <div class="stepper"><button data-act="isec" data-id="-5">−</button>
            <input id="f-int" class="input" type="number" inputmode="numeric" min="1" value="${f.intSec}">
            <button data-act="isec" data-id="5">＋</button></div>
          <div class="quick">${[10, 15, 20, 30, 60].map(s => `<button data-act="isec-set" data-id="${s}">${s}秒</button>`).join('')}</div>
        </div>` : ''}
      </div>

      <div class="actions">
        ${editing
          ? `<button class="btn blue" data-act="update-item">✓ この種目を更新</button>
             <button class="btn white" data-act="cancel-item">編集をやめる</button>`
          : `<button class="btn blue" data-act="add-next">＋ 次のメニューを追加</button>`}
        <button class="btn" data-act="finish-edit">終了して保存</button>
        ${E.id ? `<button class="btn red" data-act="del-prog">このトレーニングを削除</button>` : ''}
      </div>
    </div>`;
}
function formToItem() {
  readForm();
  const f = E.form;
  if (f.category === 'foot' && f.kind === 'random6') {
    if (f.sec <= 0 || f.points.length < 2) return null;
    return { id: uid(), category: 'foot', type: 'random6', name: f.name || 'ランダム6点', sec: f.sec, interval: f.useInt ? f.intSec : 0,
      sets: f.sets, tempo: f.tempo, setRest: f.setRest, points: f.points.slice().sort() };
  }
  if (!f.name || f.sec <= 0) return null;
  return { id: uid(), category: f.category, name: f.name, sec: f.sec, interval: f.useInt ? f.intSec : 0 };
}
function addNext() {
  const it = formToItem();
  if (!it) { toast(E.form.kind === 'random6' ? '秒数を入れて、使う点を2つ以上選んでください' : 'メニュー名と秒数を入力してください'); return; }
  E.items.push(it);
  E.form.name = '';
  render();
  setTimeout(() => { const el = document.querySelector('#f-name'); el && el.scrollIntoView({ block: 'center' }); }, 50);
}
function startEditItem(i) {
  readForm();
  const it = E.items[i];
  E.editIndex = i;
  E.form = { ...blankForm(it.category), category: it.category, name: it.name, sec: it.sec, useInt: it.interval > 0, intSec: it.interval || 15 };
  if (isR6(it)) Object.assign(E.form, { kind: 'random6', sets: it.sets, tempo: it.tempo, setRest: it.setRest, points: (it.points || R6_ALL).slice() });
  render();
  setTimeout(() => { const el = document.getElementById('form-title'); el && el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 50);
}
function updateItem() {
  const it = formToItem();
  if (!it) { toast('メニュー名と秒数を入力してください'); return false; }
  const old = E.items[E.editIndex];
  it.id = old.id;
  if (old.at != null && old.name === it.name) it.at = old.at;   // 動画の場面は名前が同じなら引き継ぐ
  E.items[E.editIndex] = it;
  E.editIndex = null; E.form = blankForm(it.category);
  return true;
}
function cancelItem() { readForm(); E.editIndex = null; E.form = blankForm(E.form.category); render(); }
function moveItem(i, d) {
  readForm();
  const j = i + d;
  if (j < 0 || j >= E.items.length) return;
  [E.items[i], E.items[j]] = [E.items[j], E.items[i]];
  if (E.editIndex === i) E.editIndex = j; else if (E.editIndex === j) E.editIndex = i;
  render();
}
async function deleteItem(i) {
  readForm();
  if (!(await confirmDlg('種目を削除', `「${E.items[i].name}」をこのトレーニングから削除しますか？`, '削除する', true))) return;
  E.items.splice(i, 1);
  if (E.editIndex === i) { E.editIndex = null; E.form = blankForm(E.form.category); }
  else if (E.editIndex !== null && E.editIndex > i) E.editIndex--;
  render();
}
function finishEdit() {
  if (E.editIndex !== null) { if (!updateItem()) return; }
  else { const it = formToItem(); if (it) E.items.push(it); }
  readForm();
  if (E.video && !ytId(E.video)) { toast('YouTube の URL を確認してください'); return; }
  if (!E.items.length && !E.video) { toast('メニューを1つ以上追加してください'); return; }
  const d = new Date();
  const name = E.name || `トレーニング ${d.getMonth() + 1}/${d.getDate()}`;
  let p = E.id && db.programs.find(x => x.id === E.id);
  if (!p) { p = { id: uid() }; db.programs.unshift(p); }
  if (p.tpl && JSON.stringify(p.items.map(i => [i.name, i.sec, i.interval])) !== JSON.stringify(E.items.map(i => [i.name, i.sec, i.interval]))) delete p.tpl;
  p.name = name; p.items = E.items;
  if (E.video) p.video = E.video; else delete p.video;
  if (document.getElementById('p-resync')?.checked) delete p.synced;
  if (!E.items.length) p.cat = E.form.category; else delete p.cat;
  save(); E = null; view = 'home'; render();
}

/* ---------------- player ---------------- */
function buildPhases(p) {
  const ph = [{ type: 'prep', sec: PREP_SEC, item: p.items[0], idx: 0, first: true }];
  p.items.forEach((item, i) => {
    if (isR6(item)) {          // ランダム6点：セットの数だけくり返し、間にセット間の休憩
      for (let k = 1; k <= item.sets; k++) {
        ph.push({ type: 'work', sec: item.sec, item, idx: i, set: k, sets: item.sets });
        if (k < item.sets && item.setRest > 0) ph.push({ type: 'rest', sec: item.setRest, item, idx: i, setRest: true, set: k, sets: item.sets });
      }
    } else ph.push({ type: 'work', sec: item.sec, item, idx: i });
    const nx = p.items[i + 1];
    if (!nx) return;
    if (item.interval > 0) ph.push({ type: 'rest', sec: item.interval, item: nx, idx: i + 1 });
  });
  // インターバルなしの種目は、準備時間を入れずにそのまま次の種目へ
  ph.forEach((x, k) => { if (x.type === 'work' && k > 0 && ph[k - 1].type === 'work') x.chain = true; });
  ph.forEach((x, k) => { if (x.type === 'work' && ph[k + 1] && ph[k + 1].chain) x.nextChain = ph[k + 1].item; });
  return ph;
}
const C = 2 * Math.PI * 140;
// ---- 小窓（ピクチャ・イン・ピクチャ）：カウントを描いたキャンバスを動画にして小窓で出す ----
//   ほかのアプリ（YouTube など）を見ながらでも残り秒数が見える。小窓の ⏯ で一時停止/再開、⏭ でスキップ
//   iPhone 対策：
//   ・動画はトレーニング開始時に用意して再生しておく（タップの時点で準備できていないと小窓が開かない）
//   ・小窓はタップの処理の中ですぐ開く（await をはさむと iPhone では許可されない）
//   ・動画は ⧉ ボタンの中に小さく見せておく（見えていない動画は小窓にできないことがある）
//   ・小窓の間は無音の音声を流し続けて、アプリを離れてもカウントが止まらないようにする
const Pip = (() => {
  let cv, cx, video, worker, audio, on = false;
  const W = 480, H = 270, COL = { prep: '#ff9600', work: '#58cc02', rest: '#1cb0f6', r6: '#0f2a1c' };
  const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const webkitPip = () => !!(video && typeof video.webkitSupportsPresentationMode === 'function' && video.webkitSupportsPresentationMode('picture-in-picture'));
  const ok = () => !!(HTMLCanvasElement.prototype.captureStream
    && (document.pictureInPictureEnabled || typeof HTMLVideoElement.prototype.webkitSetPresentationMode === 'function'));
  const isPip = () => !!video && (document.pictureInPictureElement === video || video.webkitPresentationMode === 'picture-in-picture');
  function draw() {
    if (!cx || !P) return;
    const ph = P.phases[P.i]; if (!ph) return;
    const r6 = isR6(ph.item) && ph.type === 'work';
    const left = P.paused ? P.remain : Math.max(0, P.end - performance.now());
    const s = Math.ceil(left / 1000) || (P.paused ? 0 : 1);
    cx.fillStyle = COL[r6 ? 'r6' : ph.type] || '#58cc02'; cx.fillRect(0, 0, W, H);
    // 残り時間のリング
    const R = 92, ox = 128, oy = H / 2;
    cx.lineWidth = 16; cx.lineCap = 'round';
    cx.strokeStyle = 'rgba(255,255,255,.28)'; cx.beginPath(); cx.arc(ox, oy, R, 0, Math.PI * 2); cx.stroke();
    cx.strokeStyle = '#fff'; cx.beginPath(); cx.arc(ox, oy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, left / (ph.sec * 1000))); cx.stroke();
    cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.font = `900 ${s >= 100 ? 64 : 84}px system-ui, -apple-system, sans-serif`; cx.fillText(P.paused ? '⏸' : String(s), ox, oy + 4);
    // 右側：今のフェーズ・種目名・何種目め
    const label = ph.type === 'prep' ? (ph.first ? 'まもなく開始' : '次のメニュー') : ph.type === 'work' ? (r6 ? `SET ${ph.set}/${ph.sets}` : 'スタート！') : ph.setRest ? 'セット間の休憩' : 'インターバル';
    const name = ph.type === 'rest' && !ph.setRest ? `次：${ph.item.name}` : ph.item.name;
    cx.textAlign = 'left'; cx.textBaseline = 'alphabetic';
    cx.globalAlpha = .85; cx.font = '800 24px system-ui, -apple-system, sans-serif'; cx.fillText(P.paused ? '一時停止中' : label, 248, 92); cx.globalAlpha = 1;
    const lines = ['']; cx.font = '900 30px system-ui, -apple-system, sans-serif';
    for (const ch of [...name]) { const t = lines[lines.length - 1] + ch; if (cx.measureText(t).width > 216 && lines.length < 2) lines.push(ch); else lines[lines.length - 1] = t; }
    if (cx.measureText(lines[lines.length - 1]).width > 216) { let t = lines[lines.length - 1]; while (t && cx.measureText(t + '…').width > 216) t = t.slice(0, -1); lines[lines.length - 1] = t + '…'; }
    lines.forEach((t, k) => cx.fillText(t, 248, 136 + k * 36));
    cx.globalAlpha = .85; cx.font = '700 20px system-ui, -apple-system, sans-serif';
    cx.fillText(`${ph.idx + 1} / ${P.p.items.length} 種目`, 248, 228); cx.globalAlpha = 1;
  }
  // トレーニング開始時に、⧉ ボタンの中で動画を用意して流しておく
  function prepare() {
    const btn = document.getElementById('pl-pip');
    if (!btn || !ok()) return;
    if (!cv) { cv = document.createElement('canvas'); cv.width = W; cv.height = H; cx = cv.getContext('2d'); }
    draw();
    if (!video) {
      video = document.createElement('video');
      video.muted = true; video.defaultMuted = true; video.playsInline = true; video.autoplay = true;
      ['muted', 'playsinline', 'webkit-playsinline', 'autoplay', 'autopictureinpicture'].forEach(a => video.setAttribute(a, ''));
      video.srcObject = cv.captureStream(10);
      video.addEventListener('enterpictureinpicture', () => { on = true; mark(); });
      video.addEventListener('leavepictureinpicture', () => { if (on) stopKeepAlive(); on = false; mark(); });
      video.addEventListener('webkitpresentationmodechanged', () => {
        const now = video.webkitPresentationMode === 'picture-in-picture';
        if (!now && on) stopKeepAlive();
        on = now; mark();
      });
      // 小窓の ⏯ が動画そのものを止めたときも、トレーニングの一時停止として扱う
      video.addEventListener('pause', () => { if (!on || !P || !isPip()) return; togglePause(); draw(); video.play().catch(() => {}); });
    }
    btn.prepend(video);
    video.play().catch(() => {});
  }
  // 画面を離れても止まらないよう、ワーカーから時計を進める（裏ではメインのタイマーが間引かれるため）
  function startWorker() {
    if (worker || !window.Worker) return;
    try {
      worker = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 250)'], { type: 'text/javascript' })));
      worker.onmessage = () => { if (document.hidden || on) tick(); };
    } catch (e) { worker = null; }
  }
  // iPhone はアプリを離れると処理が止まるので、無音の音声を流し続けて動かしておく
  function silentWav() {
    const sr = 8000, n = sr, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const w = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  }
  function keepAlive() {
    try {
      if (!audio) { audio = new Audio(silentWav()); audio.loop = true; audio.setAttribute('playsinline', ''); }
      audio.play().catch(() => {});
    } catch (e) {}
  }
  function stopKeepAlive() {
    try { audio && audio.pause(); } catch (e) {}
    if (worker) { worker.terminate(); worker = null; }
    if ('mediaSession' in navigator) ['play', 'pause', 'nexttrack'].forEach(a => { try { navigator.mediaSession.setActionHandler(a, null); } catch (e) {} });
  }
  function media() {
    if (!('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    try {
      ms.metadata = new MediaMetadata({ title: P ? P.p.name : 'コソ練', artist: 'KOSO REN TRAINING' });
      ms.setActionHandler('play', () => { if (P && P.paused) togglePause(); });
      ms.setActionHandler('pause', () => { if (P && !P.paused) togglePause(); });
      ms.setActionHandler('nexttrack', () => { if (P) { if (P.paused) togglePause(); nextPhase(); } });
    } catch (e) {}
  }
  // 開けなかった理由（コード）も出して、原因を追えるようにする
  const fail = e => {
    on = false; mark(); stopKeepAlive();
    const code = !e ? '' : typeof e === 'string' ? e : (e.name || 'Error') + (e.message ? ': ' + e.message.slice(0, 60) : '');
    const how = iOS ? '「設定 > 一般 > ピクチャ・イン・ピクチャ」がオンか確認してください'
      : '「設定 > アプリ > Chrome > ピクチャー イン ピクチャー」が許可になっているか確認してください';
    toast(`小窓を開けませんでした。${how}${code ? `［${code}］` : ''}`, 6000);
  };
  // タップの処理の中で、待たずにすぐ小窓を開く
  function open() {
    if (!P) return;
    if (on || isPip()) return close();
    if (!video) prepare();
    if (!video) return fail('no-video');
    draw();
    keepAlive(); startWorker(); media();
    if (video.paused) video.play().catch(() => {});
    try {
      if ((iOS || !document.pictureInPictureEnabled) && webkitPip()) {
        video.webkitSetPresentationMode('picture-in-picture');
        on = true; mark();
        setTimeout(() => { if (!isPip()) fail('webkit-pm=' + video.webkitPresentationMode + ' rs=' + video.readyState); }, 1500);
      } else if (video.requestPictureInPicture) {
        video.requestPictureInPicture().then(() => { on = true; mark(); }).catch(fail);
      } else fail('no-api');
    } catch (e) { fail(e); }
  }
  function close() {
    on = false;
    try {
      if (document.pictureInPictureElement) document.exitPictureInPicture().catch(() => {});
      else if (video && video.webkitPresentationMode === 'picture-in-picture') video.webkitSetPresentationMode('inline');
    } catch (e) {}
    stopKeepAlive(); mark();
  }
  // トレーニングを終えたら片付ける
  function teardown() { close(); try { video && video.pause(); } catch (e) {} if (video) video.remove(); }
  function mark() { const b = document.getElementById('pl-pip'); if (b) b.classList.toggle('on', on); }
  return { ok, open, close, prepare, teardown, draw, get on() { return on; } };
})();
function startProgram(id) {
  const p = db.programs.find(x => x.id === id);
  if (!p || !p.items.length) return;
  unlockAudio(); requestWake();
  if (p.items.some(isR6)) { try { const d = document.documentElement; (d.requestFullscreen || d.webkitRequestFullscreen)?.call(d, { navigationUI: 'hide' })?.catch?.(() => {}); } catch (e) {} }
  P = { p, phases: buildPhases(p), i: 0, end: 0, remain: 0, paused: false, lastSec: null, timer: null, startedAt: Date.now(), signals: 0, sigIdx: -1, sigHist: [] };
  view = 'player';
  app.innerHTML = `
    <div class="player prep" id="pl">
      <div class="bar">
        <button data-act="quit" aria-label="中止">✕</button>
        <div class="prog-bar"><i id="pl-bar" style="width:0"></i></div>
        ${Pip.ok() ? `<button data-act="pip" id="pl-pip" aria-label="小窓で表示" title="小窓（ピクチャ・イン・ピクチャ）"><span>⧉</span></button>` : ''}
        <button data-act="voice" id="pl-voice" aria-label="音声">${db.settings.voice ? '🔊' : '🔇'}</button>
      </div>
      <div class="ph-label" id="pl-label">準備</div>
      <div class="ph-name" id="pl-name"></div>
      <div class="pl-fig" id="pl-fig"></div>
      <img class="pl-anim" id="pl-anim" alt="" hidden>
      <div class="ring">
        <svg viewBox="0 0 300 300"><circle cx="150" cy="150" r="140" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="16"/>
          <circle id="pl-ring" cx="150" cy="150" r="140" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round"
            stroke-dasharray="${C}" stroke-dashoffset="0"/></svg>
        <div class="num" id="pl-num"></div>
        <div class="paused-tag" id="pl-paused" hidden>一時停止中</div>
      </div>
      <div class="r6-wrap" id="pl-r6" data-act="pause" hidden>
        ${courtHtml(null, null)}
        <div class="r6-time" id="pl-r6time"></div>
        <div class="r6-paused" id="pl-r6paused" hidden><b>一時停止中</b><small>画面タップで再開</small></div>
      </div>
      <div class="ph-next" id="pl-next"></div>
      <div class="ph-step" id="pl-step"></div>
      <div class="ctrls">
        <button data-act="pause" id="pl-pause">一時停止</button>
        <button data-act="skip">スキップ ⏭</button>
      </div>
    </div>`;
  enterPhase(0);
  Pip.prepare();
  P.timer = setInterval(tick, 100);
}
function enterPhase(i) {
  P.i = i;
  const ph = P.phases[i];
  P.end = performance.now() + ph.sec * 1000;
  P.lastSec = null;
  const pl = document.getElementById('pl');
  const r6 = ph.type === 'work' && isR6(ph.item);
  pl.className = 'player ' + ph.type + (r6 ? ' r6' : '');
  document.querySelector('#pl .ring').hidden = r6;
  document.getElementById('pl-r6').hidden = !r6;
  if (r6) { P.sigIdx = -1; P.sigHist = []; lightCell(null); }
  document.getElementById('pl-label').textContent = ph.type === 'prep' ? (ph.first ? 'まもなく開始' : '次のメニュー')
    : ph.type === 'work' ? (r6 ? '🎯 ランダム6点' : CAT[ph.item.category].label) : ph.setRest ? 'セット間の休憩' : 'インターバル';
  document.getElementById('pl-name').textContent = r6 ? `SET ${ph.set}/${ph.sets}` : ph.setRest ? `次は SET ${ph.set + 1}/${ph.sets}` : ph.type === 'rest' ? '休憩' : ph.item.name;
  const nextWork = P.p.items[ph.type === 'work' || ph.setRest ? ph.idx + 1 : ph.idx];
  const descr = it => isR6(it) ? `${it.sets}セット×${it.sec}秒` : `${it.sec}秒`;
  // インターバル中は、動くライオン（ラケットを振る・水を飲むなど）を小さく出す
  const pa = document.getElementById('pl-anim');
  if (pa) {
    const show = ph.type === 'rest' && !r6;
    if (show) { const src = animSrc(['interval'], String(P.i) + P.p.id); if (src && !pa.src.endsWith(src)) pa.src = src; }
    pa.hidden = !show || !pa.getAttribute('src');
  }
  // ピクトグラムと意識する筋肉（準備・インターバル中は次の種目を出す）
  const figItem = r6 || ph.setRest ? null : ph.type === 'work' || ph.type === 'prep' ? ph.item : nextWork;
  renderPlFig(figItem);
  document.getElementById('pl-next').textContent =
    r6 && ph.set < ph.sets ? `このあと SET ${ph.set + 1}/${ph.sets}`
    : ph.setRest ? `${ph.item.name}・${Number(ph.item.tempo).toFixed(1)}秒ごと`
    : ph.type === 'work' ? (nextWork ? `次：${nextWork.name}` : 'これがラスト！') : `次：${ph.item.name}（${descr(ph.item)}）`;
  document.getElementById('pl-step').textContent = `${ph.idx + 1} / ${P.p.items.length} 種目`;
  const done = P.phases.slice(0, i).filter(x => x.type === 'work' && (!x.sets || x.set === x.sets)).length;
  document.getElementById('pl-bar').style.width = (done / P.p.items.length * 100) + '%';
  onPhaseStart(ph);
  tick();
}
function onPhaseStart(ph) {
  vib(ph.type === 'work' ? [200] : [80]);
  if (ph.type === 'prep') {
    beep(520, 0.15);
    const d = isR6(ph.item) ? `${ph.item.sets}セット` : `${ph.item.sec}秒`;
    speak(ph.first ? `${ph.item.name}、${d}。${isR6(ph.item) ? 'センターで構えてください' : '準備してください'}` : `終了。次は、${ph.item.name}、${d}`, true);
  } else if (ph.type === 'work' && isR6(ph.item)) {
    beep(1200, 0.25, 0.3);          // 読み上げは最初の合図の番号で行う
  } else if (ph.type === 'work') {
    beep(1200, 0.35, 0.35);
    speak(ph.chain ? ph.item.name : 'スタート', true);   // 続けて始まる種目は名前で知らせる
  } else if (ph.setRest) {
    beep(520, 0.3);
    speak(`セット${ph.set}、終了。休憩、${ph.sec}秒`, true);
  } else {
    beep(520, 0.3);
    speak(ph.sec > REST_COUNT_FROM + 2 ? `終了。インターバル、${ph.sec}秒。次は、${ph.item.name}` : 'インターバル', true);
  }
}
function onSecond(ph, s) {
  if (ph.type === 'prep') {
    if (s <= 3) countVoice(s); else beep(440, 0.06, 0.15);
  } else if (ph.type === 'work' && isR6(ph.item)) {
    // 合図の読み上げとかぶるので、残り秒数の読み上げはしない
  } else if (ph.type === 'work') {
    if (s <= WORK_COUNT_FROM) countVoice(s);
    else if (s === 10 && ph.sec >= 20) speak(ph.nextChain ? `ラスト10秒。次は、${ph.nextChain.name}` : 'ラスト10秒', true);
  } else {
    if (s <= REST_COUNT_FROM) countVoice(s);
  }
}
function tick() {
  if (!P || P.paused) return;
  const rem = P.end - performance.now();
  if (rem <= 0) { nextPhase(); return; }
  const ph = P.phases[P.i];
  if (P.clip) syncClip(ph);
  const s = Math.ceil(Math.max(0, P.end - performance.now()) / 1000) || 1;
  if (ph.type === 'work' && isR6(ph.item)) {
    const tempoMs = ph.item.tempo * 1000, elapsed = ph.sec * 1000 - rem, k = Math.floor(elapsed / tempoMs);
    if (k > P.sigIdx) { P.sigIdx = k; fireSignal(ph.item); }
    else if (elapsed - k * tempoMs > tempoMs - 150) lightCell(null);   // 同じ番号が続いても分かるよう、次の合図の直前に消す
    if (s !== P.lastSec) { P.lastSec = s; { const ph = P.phases[P.i]; document.getElementById('pl-r6time').textContent = `SET ${ph.set}/${ph.sets}・残り ${s}秒`; } }
    Pip.draw();
    return;
  }
  const num = document.getElementById('pl-num');
  if (s !== P.lastSec) {
    if (P.lastSec !== null) onSecond(ph, s);   // フェーズ開始直後は開始アナウンスを優先
    P.lastSec = s;
    num.textContent = s;
    num.classList.remove('beat'); void num.offsetWidth; num.classList.add('beat');
  }
  Pip.draw();
  const left = Math.min(ph.sec * 1000, Math.max(0, P.end - performance.now()));
  document.getElementById('pl-ring').setAttribute('stroke-dashoffset', C * (1 - left / (ph.sec * 1000)));
}
const R6_KANA = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく'];
function lightCell(n) {
  document.querySelectorAll('#pl-r6 .r6-cell').forEach(c => {
    const on = Number(c.dataset.n) === n;
    if (on) { c.classList.remove('lit'); void c.offsetWidth; }
    c.classList.toggle('lit', on);
  });
}
// ランダムに1点を選んで光らせる（同じ番号は3回続けない）
function fireSignal(item) {
  const pts = (item.points && item.points.length >= 2) ? item.points : R6_ALL;
  const h = P.sigHist;
  let n;
  do { n = pts[Math.floor(Math.random() * pts.length)]; } while (h.length >= 2 && h.at(-1) === n && h.at(-2) === n);
  h.push(n); if (h.length > 2) h.shift();
  P.signals++;
  lightCell(n);
  beep(980, 0.08, 0.3); vib(60);
  speak(R6_KANA[n], true);
}
// 図（ピクトグラム）と動画の切り抜きを切り替えて表示する
// 場面の秒数がない古いコピーでも、同じ動画のおすすめメニューに同名の種目があればその秒数を使う
let atIndex = null;
function atFor(vid, item) {
  if (item.at != null) return item.at;
  if (!atIndex) { atIndex = {}; samples().forEach(sp => { const v = ytId(sp.video); if (v) sp.items.forEach(i => { if (i.at != null) atIndex[v + '|' + i.name] = i.at; }); }); }
  return atIndex[vid + '|' + item.name];
}
function clipFor(item) {
  const id = P && ytId(P.p.video);
  const at = id && item ? atFor(id, item) : null;
  return at != null && navigator.onLine !== false ? { id, at, end: at + (item.sec || 30) + 3 } : null;
}
// 今のフェーズから、その種目の本番が始まるまでの残り秒（本番中は 0）
function untilWork(i) {
  let t = 0;
  for (let k = i + 1; k < P.phases.length && P.phases[k].type !== 'work'; k++) t += P.phases[k].sec;
  return t;
}
function renderPlFig(item) {
  const box = document.getElementById('pl-fig');
  const pl = document.getElementById('pl');
  const pict0 = item && window.figHtml ? figHtml(item.name) : '';
  const pict = item && window.Pose ? Pose.figHtml(item.name, pict0) : pict0;   // 自分たちで撮った骨格があればそれを動かす
  const working = P.phases[P.i] && P.phases[P.i].type === 'work';   // 動画は本番中だけ（準備・インターバルは図）
  const clip = clipFor(item);
  const mode = clip && working && (db.settings.fig !== 'pict' || !pict) ? 'video' : 'pict';
  const canToggle = !!(clip && pict && working);
  const key = item ? `${mode}:${canToggle ? 1 : 0}:${item.id}` : '';   // 準備→本番で切り替えボタンが出るときは作り直す
  const has = !!item && (mode === 'video' || !!pict);
  pl.classList.toggle('has-fig', has);               // enterPhase がクラスを付け直すので毎回つける
  pl.classList.toggle('has-video', has && mode === 'video');
  if (box.dataset.key === key) return;   // 準備→本番で同じ種目なら作り直さない（動画が頭から戻らないように）
  box.dataset.key = key;
  stopClip();
  const toggle = canToggle ? `<div class="fig-tabs"><button class="${mode === 'video' ? 'on' : ''}" data-act="fig-mode" data-mode="video">🎬 動画</button><button class="${mode === 'pict' ? 'on' : ''}" data-act="fig-mode" data-mode="pict">🧍 図</button></div>` : '';
  const body = !item ? '' : mode === 'video' ? `<div class="fig-video"><div id="pl-clip"></div></div>` : pict;
  const adj = mode === 'video' && body && !P.p.synced
    ? `<div class="clip-adj"><div class="clip-adj-row"><button data-act="clip-adj" data-d="-1">−1</button><button data-act="clip-adj" data-d="-0.1">−0.1</button><span id="pl-adj-val"></span><button data-act="clip-adj" data-d="0.1">＋0.1</button><button data-act="clip-adj" data-d="1">＋1</button></div><button class="clip-ok" data-act="clip-ok">✓ このメニューのタイミングを確定</button></div>` : '';
  box.innerHTML = body ? toggle + body + adj : '';
  if (mode === 'video' && body) startClip(item, clip);
  else if (window.Pose) Pose.start(box);
  updAdj();
}
// 動画とアプリのカウントのずれを0.1秒単位で直す（確定するまで表示）。＋でアプリの数字が増える
function updAdj() {
  const el = document.getElementById('pl-adj-val'), c = P && P.clip;
  if (el && c) el.textContent = `アプリの秒数 ${c.at.toFixed(1)}s`;
}
function adjustClip(d) {
  const c = P && P.clip;
  if (!c) return;
  const it = P.p.items.find(x => x.id === c.item.id);
  c.at = Math.max(0, Math.round((c.at + d) * 10) / 10);
  if (it) it.at = c.at;
  delete P.p.tpl;          // 自分で合わせたので、おすすめの更新で上書きしない
  save(); updAdj();
}
// 動画の切り抜き：本番の開始にちょうど動画のカウントが始まるよう、準備・インターバルの分だけ手前から流す。
// 再生中は動画の再生位置に合わせてアプリのカウントを補正する（読み込み待ちで動画が止まってもずれない）
function startClip(item, clip) {
  const ph = P.phases[P.i];
  const lead = ph.type === 'work' ? 0 : Math.max(0, (P.end - performance.now()) / 1000) + untilWork(P.i);
  const from = Math.max(0, Math.floor(clip.at - lead));
  const c = P.clip = { item, at: clip.at, player: null, ready: false };
  loadYT().then(() => {
    if (P.clip !== c || !document.getElementById('pl-clip')) return;
    c.player = new YT.Player('pl-clip', {
      videoId: clip.id,
      playerVars: { start: from, end: clip.end, autoplay: 1, mute: 1, controls: 0, playsinline: 1, rel: 0, disablekb: 1, fs: 0, iv_load_policy: 3 },
      events: {
        onReady: e => {   // 読み込みに時間がかかった分は、今のアプリの位置まで動画を進める
          c.ready = true; e.target.mute();
          const ph = P.phases[P.i], rem = Math.max(0, (P.paused ? P.remain : P.end - performance.now()) / 1000);
          const t = ph.type === 'work' ? c.at + ph.sec - rem : c.at - rem - untilWork(P.i);
          if (t > from + 0.5) e.target.seekTo(t, true);
          if (P.paused) e.target.pauseVideo(); else e.target.playVideo();
        },
      },
    });
  }).catch(() => {});
}
function stopClip() {
  const c = P && P.clip;
  if (c && c.player) try { c.player.destroy(); } catch (e) {}
  if (P) P.clip = null;
}
function clipCmd(func) {
  const c = P && P.clip;
  try { c && c.ready && c.player[func](); } catch (e) {}
}
// tick から呼ぶ：動画が再生中なら、アプリの残り時間を動画の位置に合わせる
function syncClip(ph) {
  const c = P.clip;
  if (!c || !c.ready || isR6(ph.item)) return;
  let st, t;
  try { st = c.player.getPlayerState(); t = c.player.getCurrentTime(); } catch (e) { return; }
  const upcoming = ph.type === 'work' ? ph.item : P.p.items[ph.idx];
  if (!upcoming || upcoming.id !== c.item.id || typeof t !== 'number') return;
  const want = ph.type === 'work' ? c.at + ph.sec - t : c.at - t - untilWork(P.i);
  const now = performance.now();
  if (st === 3) { P.end = now + Math.max(0.2, P.end - now) + 100; return; }   // 読み込み中は止めて待つ（0.1秒ずつ延ばす）
  if (st !== 1) return;
  if (want > ph.sec + 5 || want < -2) return;            // 想定外の位置（シーク前など）は無視
  if (Math.abs((P.end - now) / 1000 - want) > 0.08) P.end = now + Math.max(0, want) * 1000;
}
function nextPhase() {
  if (P.i + 1 >= P.phases.length) { finishProgram(); return; }
  enterPhase(P.i + 1);
}
function togglePause() {
  if (!P) return;
  P.paused = !P.paused;
  if (P.paused) { P.remain = P.end - performance.now(); try { speechSynthesis.cancel(); } catch (e) {} }
  else { P.end = performance.now() + P.remain; }
  clipCmd(P.paused ? 'pauseVideo' : 'playVideo');
  document.getElementById('pl-pause').textContent = P.paused ? '再開 ▶' : '一時停止';
  document.getElementById('pl-paused').hidden = !P.paused;
  document.getElementById('pl-r6paused').hidden = !P.paused;
  document.getElementById('pl').classList.toggle('paused', P.paused);
  Pip.draw();
}
function stopPlayer() {
  Pip.teardown();
  if (P) clearInterval(P.timer);
  stopClip();
  try { speechSynthesis.cancel(); } catch (e) {}
  releaseWake(); P = null;
  try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
}
function finishProgram() {
  const p = P.p, sec = Math.round((Date.now() - P.startedAt) / 1000), signals = P.signals || 0;
  const hadToday = doneDays().has(dayKey());
  stopPlayer();
  beep(880, 0.15); setTimeout(() => beep(1320, 0.4), 160);
  vib([100, 80, 300]);
  speak('終了。お疲れさまでした');
  db.history.push({ id: uid(), day: dayKey(), at: Date.now(), programId: p.id, name: p.name, sec, items: p.items.length, cats: catsOf(p), ...(signals ? { signals } : {}) });
  save();
  lastDone = { name: p.name, sec, items: p.items.length, newDay: !hadToday, signals };
  if (window.KosoAndroid) setTimeout(() => { try { KosoAndroid.refreshWidget(); } catch (e) {} }, 5000);   // 記録が届いてからウィジェットを更新
  view = 'done'; render();
}

/* ---------------- 動画を見ながら ---------------- */
let V = null;
async function startOrChoose(id) {
  const p = db.programs.find(x => x.id === id);
  if (!p) return;
  if (!p.video) return startProgram(id);
  if (!p.items.length) return openVideo(id);
  const v = await dialog({ title: p.name, msg: 'どちらでやりますか？', buttons: [
    { label: '📺 動画を見ながらやる', value: 'video' },
    { label: '⏱ タイマーでやる', value: 'timer', style: 'blue' },
    { label: '閉じる', value: null, style: 'ghost' } ] });
  if (v === 'video') openVideo(id); else if (v === 'timer') startProgram(id);
}
function loadYT() {
  if (window.YT && YT.Player) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev && prev(); resolve(); };
    if (!document.getElementById('yt-api')) {
      const sc = document.createElement('script'); sc.id = 'yt-api'; sc.src = 'https://www.youtube.com/iframe_api'; sc.onerror = reject;
      document.head.appendChild(sc);
    }
    setTimeout(reject, 10000);
  });
}
function openVideo(id) {
  const p = db.programs.find(x => x.id === id);
  const vid = p && ytId(p.video);
  if (!vid) { toast('動画の URL が正しくありません'); return; }
  V = { p, vid, watched: 0, playing: false, last: performance.now(), opened: Date.now(), api: false, timer: null, player: null };
  view = 'video'; render(); window.scrollTo(0, 0);
  requestWake();
  V.timer = setInterval(videoTick, 500);
  const v = V;
  loadYT().then(() => {
    if (V !== v) return;
    v.player = new YT.Player('yt', { events: {
      onReady: () => { if (V !== v) return; v.api = true; v.watched = 0; v.last = performance.now(); videoTick(); },
      onStateChange: e => { if (V !== v) return; videoTick(); v.playing = e.data === 1; v.last = performance.now(); videoTick(); },
    } });
  }).catch(() => {});
}
// 再生中の時間だけ数える（YouTube の API が使えないときは開いていた時間）
function videoTick() {
  if (!V) return;
  const now = performance.now();
  if (V.api) { if (V.playing) V.watched += (now - V.last) / 1000; }
  else V.watched = (Date.now() - V.opened) / 1000;
  V.last = now;
  const t = document.getElementById('v-time'), l = document.getElementById('v-lbl'), st = document.getElementById('v-state');
  if (t) t.textContent = fmtClock(V.watched);
  if (l) l.textContent = V.api ? '再生した時間' : '経過時間';
  if (st) st.textContent = V.api ? (V.playing ? '▶ 再生中' : '⏸ 停止中') : '';
}
const fmtClock = s => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? `${h}:${pad(m)}` : `${m}`) + ':' + pad(s % 60); };
function renderVideo() {
  if (!V) { view = 'home'; return render(); }
  if (document.getElementById('yt') && app.dataset.vid === V.vid) return;   // 再描画で動画が止まらないように
  const p = V.p;
  app.dataset.vid = V.vid;
  app.innerHTML = `
    <div class="vmode">
      <div class="vbar"><button data-act="video-quit" aria-label="閉じる">✕</button><div class="vtitle">📺 ${esc(p.name)}</div></div>
      <div class="yt-box"><iframe id="yt" src="https://www.youtube.com/embed/${V.vid}?enablejsapi=1&playsinline=1&rel=0&origin=${encodeURIComponent(location.origin)}"
        title="${esc(p.name)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>
      <div class="wrap">
        <div class="card vstat"><div><div class="muted" id="v-lbl">経過時間</div><div class="vtime" id="v-time">0:00</div></div><div class="vstate" id="v-state"></div></div>
        ${p.items.length ? `<details class="card vitems"><summary>メニュー（${p.items.length}種目）</summary><ol class="mitems">${p.items.map(i => `<li>${window.figHtml ? figHtml(i.name, true) : ''}${esc(i.name)} <b>${i.sec}秒</b></li>`).join('')}</ol></details>` : ''}
        <button class="btn" data-act="video-done">✓ 終わった！記録する</button>
        <div class="muted" style="text-align:center;margin-top:10px">動画を再生している時間だけ数えます</div>
      </div>
    </div>`;
  videoTick();
}
function closeVideo() {
  if (!V) return;
  clearInterval(V.timer);
  try { V.player && V.player.destroy && V.player.destroy(); } catch (e) {}
  V = null; delete app.dataset.vid; releaseWake();
}
async function quitVideo() {
  videoTick();
  if (V && V.watched >= 60 && !(await confirmDlg('記録せずに閉じる', 'まだ記録していません。記録せずに閉じますか？', '閉じる', true))) return;
  closeVideo(); view = 'home'; render();
}
async function finishVideo() {
  if (!V) return;
  videoTick();
  const p = V.p, sec = Math.round(V.watched);
  if (sec < 60 && !(await confirmDlg('記録する', `${V.api ? '再生した時間' : '経過時間'}が${fmt(sec)}です。このまま記録しますか？`, '記録する'))) return;
  const hadToday = doneDays().has(dayKey());
  closeVideo();
  beep(880, 0.15); setTimeout(() => beep(1320, 0.4), 160); vib([100, 80, 300]);
  db.history.push({ id: uid(), day: dayKey(), at: Date.now(), programId: p.id, name: p.name, sec, items: p.items.length, cats: catsOf(p), video: true });
  save();
  lastDone = { name: p.name, sec, items: p.items.length, newDay: !hadToday, video: true };
  if (window.KosoAndroid) setTimeout(() => { try { KosoAndroid.refreshWidget(); } catch (e) {} }, 5000);   // 記録が届いてからウィジェットを更新
  view = 'done'; render();
}

/* ---------------- done ---------------- */
function renderDone() {
  const st = streak(), d = lastDone || { name: '', sec: 0, items: 0, newDay: false };
  app.innerHTML = `
    <div class="done">
      <img class="big-mascot" src="${lionSrc(true, st, !!d.newDay, String(Math.random()))}" alt="">
      <h2>${d.newDay ? `${st}日連続 達成！` : 'トレーニング完了！'}</h2>
      <div class="muted">${d.newDay ? (st === 1 ? '連続記録スタート！明日も続けよう' : '連続記録を更新しました') : `今日も${st}日連続をキープ中`}</div>
      <div class="stats">
        ${d.video ? `<div class="card"><span class="muted">動画</span><b>📺</b></div>` : ''}${d.items ? `<div class="card"><span class="muted">メニュー</span><b>${d.items}種目</b></div>` : ''}
        ${d.signals ? `<div class="card"><span class="muted">合図</span><b>${d.signals}回</b></div>` : ''}
        <div class="card"><span class="muted">時間</span><b>${fmt(d.sec)}</b></div>
        <div class="card"><span class="muted">累計</span><b>${db.history.length}回</b></div>
      </div>
      <div class="muted" style="margin-bottom:24px">${esc(d.name)}</div>
      <button class="btn" data-act="go-home">続ける</button>
    </div>`;
}

/* ---------------- history ---------------- */
function renderHistory() {
  const days = doneDays(), totalS = db.history.reduce((a, h) => a + (h.sec || 0), 0);
  const y = calMonth.getFullYear(), m = calMonth.getMonth();
  const first = new Date(y, m, 1).getDay(), last = new Date(y, m + 1, 0).getDate(), tk = dayKey();
  let cal = '日月火水木金土'.split('').map(w => `<div class="w">${w}</div>`).join('');
  for (let i = 0; i < first; i++) cal += '<div></div>';
  for (let d = 1; d <= last; d++) {
    const k = `${y}-${pad(m + 1)}-${pad(d)}`;
    cal += `<div class="c ${days.has(k) ? 'on' : ''} ${k === tk ? 'today' : ''}">${d}</div>`;
  }
  const logs = db.history.slice().reverse().slice(0, 50).map(h => {
    const dt = new Date(h.at);
    return `<div class="card log"><div><b>${esc(h.name)}</b><div class="muted">${dt.getMonth() + 1}/${dt.getDate()} ${pad(dt.getHours())}:${pad(dt.getMinutes())}${h.items ? `・${h.items}種目` : ''}${h.video ? '・📺動画' : ''}${h.signals ? `・🎯合図${h.signals}回` : ''}</div></div>
      <div class="log-r"><span class="muted">${fmt(h.sec || 0)}</span><button class="log-del" data-act="del-log" data-id="${h.id}" aria-label="記録を削除">🗑</button></div></div>`;
  }).join('') || '<div class="empty">まだ記録がありません</div>';

  app.innerHTML = `
    <div class="top"><h1>📅 記録</h1></div>
    <div class="wrap">
      <div class="tiles">
        <div class="card tile"><div class="v" style="color:var(--orange)">${flameImg(dayKinds()[dayKey()], 'fl', Lion.flameScale(doneDays().has(dayKey()), new Date().getHours()))} ${streak()}</div><div class="k">現在の連続日数</div></div>
        <div class="card tile"><div class="v">🏆 ${bestStreak()}</div><div class="k">最高連続日数</div></div>
        <div class="card tile"><div class="v">${db.history.length}</div><div class="k">合計トレーニング回数</div></div>
        <div class="card tile"><div class="v">${Math.round(totalS / 60)}<small style="font-size:14px">分</small></div><div class="k">合計時間</div></div>
      </div>
      <div class="sec-title">カレンダー</div>
      <div class="card cal">
        <div class="cal-head"><button data-act="cal" data-id="-1">‹</button>${y}年${m + 1}月<button data-act="cal" data-id="1">›</button></div>
        <div class="cal-grid">${cal}</div>
      </div>
      <div class="sec-title">アカウント</div>
      ${accountCard()}
      <div class="sec-title">通知</div>
      ${notifCard()}
      <div class="sec-title">設定</div>
      <div class="card switch"><b>音声ガイド</b>
        <button class="tab ${db.settings.voice ? 'on' : ''}" data-act="voice-set">${db.settings.voice ? 'ON' : 'OFF'}</button></div>
      <div class="sec-title">履歴</div>
      ${logs}
    </div>
    ${nav('history')}`;
}

/* ---------------- accounts (最初に選ぶだけ) ---------------- */
let accts = lsGet('badtore.accts'), acctsErr = '', acctManage = false;
async function loadAccounts() {
  acctsErr = '';
  try { accts = (await api('/api/users')).users; lsSet('badtore.accts', accts); }
  catch (e) { acctsErr = e.message + (e.status >= 500 ? '\n（サーバーの準備ができていない可能性があります）' : ''); }
  if (view === 'accounts') renderAccounts();
}
function renderAccounts() {
  const list = accts || [];
  app.innerHTML = `
    <div class="acc">
      <div class="login-hero"><img src="icon-192.png" alt="KOSO REN TRAINING" width="96" height="96"><h1>誰がトレーニングする？</h1>
        <p class="muted">${acctManage ? '✎で名前変更、🗑で削除できます' : 'アカウントを選んでください'}</p></div>
      ${acctsErr ? `<div class="err">${esc(acctsErr)}</div>` : ''}
      <div class="acc-grid">
        ${list.map(u => `<div class="acc-tile ${session && session.id === u.id ? 'cur' : ''} ${acctManage ? 'manage' : ''}" ${acctManage ? '' : `data-act="pick-acct" data-id="${esc(u.id)}"`}>
          ${avatar(u, true)}
          <div class="acc-name">${esc(u.name)}</div>
          <div class="acc-sub">🔥${streak(memberDays(u))}・${u.summary.total}回</div>
          ${acctManage ? `<div class="acc-ops"><button data-act="rename-acct" data-id="${esc(u.id)}" aria-label="名前を変更">✎</button><button data-act="del-acct" data-id="${esc(u.id)}" aria-label="削除">🗑</button></div>` : ''}
        </div>`).join('')}
        ${acctManage ? '' : `<button class="acc-tile add" data-act="add-acct"><div class="avatar big plus">＋</div><div class="acc-name">追加</div><div class="acc-sub">新しい人</div></button>`}
      </div>
      ${accts === null && !acctsErr ? '<div class="empty">読み込み中…</div>' : ''}
      <div class="acc-foot">
        ${list.length ? `<button class="btn ${acctManage ? '' : 'white'}" data-act="manage-acct">${acctManage ? '完了' : 'アカウントを管理'}</button>` : ''}
        ${session ? `<button class="btn white" data-act="go-home">もどる</button>` : ''}
        <button class="local-link" data-act="use-local">サーバーを使わず、この端末だけで使う</button>
      </div>
    </div>`;
}
function openAccounts() { acctManage = false; view = 'accounts'; render(); loadAccounts(); }
async function pickAccount(id) {
  const u = (accts || []).find(x => x.id === id);
  if (!u) return;
  const oldId = online() ? session.id : null;
  if (online()) await syncNow();
  setSession({ id: u.id, name: u.name });
  pushState = null;
  db = load(); view = 'home'; render();
  followPushToAccount(oldId, u.id);
  toast(`${u.name}さんで始めます`);
  pullFromServer();
}
async function addAccount() {
  const v = await formDialog('アカウントを追加', [
    { key: 'name', label: '名前（みんなに表示されます）' },
    { key: 'id', label: 'ID（任意・半角英数字。空欄なら自動）' },
  ], '追加する');
  if (!v) return;
  if (!v.name) { toast('名前を入力してください'); return; }
  let data = seed();
  const legacy = normalize(lsGet(KEY));
  if (legacy && legacy.history.length && !lsGet('badtore.imported')) {
    if (await confirmDlg('記録の引き継ぎ', `この端末にある記録（${legacy.history.length}回分）とメニューを「${v.name}」に引き継ぎますか？`, '引き継ぐ')) {
      data = legacy; lsSet('badtore.imported', 1);
    }
  }
  try {
    const r = await api('/api/users', { method: 'POST', body: { name: v.name, id: v.id.toLowerCase(), data } });
    accts = (accts || []).concat(r.user); lsSet('badtore.accts', accts);
    lsSet(cacheKey(r.user.id), data);
    await pickAccount(r.user.id);
  } catch (e) { toast(e.message); }
}
async function renameAccount(id) {
  const u = (accts || []).find(x => x.id === id);
  if (!u) return;
  const v = await formDialog('名前を変更', [{ key: 'name', label: '名前', value: u.name }]);
  if (!v || !v.name || v.name === u.name) return;
  try {
    await api(userUrl(id), { method: 'PUT', body: { name: v.name } });
    u.name = v.name; lsSet('badtore.accts', accts);
    if (session && session.id === id) { session.name = v.name; setSession(session); }
    render(); toast('名前を変更しました');
  } catch (e) { toast(e.message); }
}
async function deleteAccount(id) {
  const u = (accts || []).find(x => x.id === id);
  if (!u) return;
  if (!(await confirmDlg('アカウントを削除', `「${u.name}」を削除しますか？\nメニューとトレーニング記録もすべて消え、元に戻せません。`, '削除する', true))) return;
  try {
    await api(userUrl(id), { method: 'DELETE' });
    accts = accts.filter(x => x.id !== id); lsSet('badtore.accts', accts);
    lsSet(cacheKey(id), null); lsSet(dirtyKey(id), null);
    if (session && session.id === id) setSession(null);
    if (!accts.length) acctManage = false;
    render(); toast('削除しました');
  } catch (e) { toast(e.message); }
}
// iPhone のホーム画面ウィジェット：無料アプリ Scriptable に貼る短いスクリプト。
// 本体（/widget.js）は毎回サーバーから読むので、見た目を直しても貼り直し不要
function widgetScript() {
  return `// KOSO REN TRAINING ウィジェット（@${session.id}）
const ID = ${JSON.stringify(session.id)};
const BASE = ${JSON.stringify(location.origin)};
const fm = FileManager.local(), f = fm.joinPath(fm.cacheDirectory(), 'kosoren-widget.js');
let code;
try { code = await new Request(BASE + '/widget.js?t=' + Date.now()).loadString(); fm.writeString(f, code); }
catch (e) { code = fm.fileExists(f) ? fm.readString(f) : ''; }
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
await new AsyncFunction('ID', 'BASE', code)(ID, BASE);
Script.complete();
`;
}
// Androidアプリ（Trusted Web Activity）の中で開いているか
const isAndroidApp = () => { try { if (document.referrer.startsWith('android-app://com.kosoren.training')) sessionStorage.setItem('twa', '1'); return sessionStorage.getItem('twa') === '1'; } catch (e) { return false; } };
async function copyText(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) { return false; } }
async function showWidgetHelp() {
  const os = await dialog({ title: '📱 ホーム画面ウィジェット', msg: 'お使いのスマホは？', buttons: [
    { label: '🍎 iPhone（Scriptable）', value: 'ios' }, { label: '🤖 Android（KWGT）', value: 'android', style: 'blue' }, { label: '閉じる', value: null, style: 'ghost' } ] });
  if (os === 'ios') return showIosWidgetHelp();
  if (os === 'android') {
    if (isAndroidApp()) return dialog({ title: '🤖 ウィジェットを置く', msg: '1. ホーム画面の空いているところを長押し\n2. 「ウィジェット」→「コソ練」を選んで置く\n3. 表示するアカウントを選ぶ\n4. 大きさは自由に変えられます（大きくすると「すぐはじめる」「みんな」も出ます）\n\nメニューを押すとすぐ開始、「👉 つつく」でみんなをつつけます。', buttons: [{ label: 'OK', value: null }] });
    const how = await dialog({ title: '🤖 Android ウィジェット', msg: 'Androidアプリを入れると、メニューを押してすぐ開始・つつくもウィジェットからできます', buttons: [
      { label: '📲 Androidアプリを入れる（おすすめ）', value: 'app', style: 'blue' }, { label: 'KWGTで置く（画像だけ）', value: 'kwgt' }, { label: '閉じる', value: null, style: 'ghost' }] });
    if (how === 'kwgt') return showAndroidWidgetHelp();
    if (how !== 'app') return;
    view = 'android'; render();
    return;
  }
}
/* ---------------- Androidアプリの入れ方（手順を1つずつ） ---------------- */
const isAndroid = /Android/i.test(navigator.userAgent);
const AND_STEP_KEY = 'badtore.androidStep';
function andStep() { return isAndroidApp() ? Math.max(3, Number(lsGet(AND_STEP_KEY)) || 3) : Number(lsGet(AND_STEP_KEY)) || 0; }
function setAndStep(n) { try { localStorage.setItem(AND_STEP_KEY, String(n)); } catch (e) {} render(); }
function renderAndroidGuide() {
  const cur = andStep(), inApp = isAndroidApp();
  const appUrl = `intent://${location.host}/?as=${encodeURIComponent(session.id)}&android=1#Intent;scheme=https;package=com.kosoren.training;end`;
  const steps = [
    { t: 'アプリをダウンロード', d: 'ボタンを押すと koso-ren.apk のダウンロードが始まります。「ダウンロードしますか？」と出たら「ダウンロード」。',
      b: `<a class="btn blue" href="/android" data-act="and-next" data-n="1">⬇ ダウンロード</a>` },
    { t: 'インストール', d: '画面の上から通知を引き下げて「koso-ren.apk」をタップ →「インストール」。<br>「この提供元のアプリは許可されていません」と出たら「設定」→「この提供元のアプリを許可」をオン → 戻って「インストール」。<br>「Playプロテクト」の確認が出たら「インストール」を選んでください。',
      b: `<button class="btn blue" data-act="and-next" data-n="2">インストールできた</button>` },
    { t: 'アプリで開く', d: '下のボタンでアプリ「コソ練」が開きます。いまのアカウントのまま続きの手順が出ます。<br><small>開かないときは、ホーム画面の「コソ練」アイコンから開いてください。</small>',
      b: `<a class="btn blue" href="${appUrl}">📲 アプリで開く</a>` },
    { t: '通知をオンにする', d: 'つつかれたとき・毎日のリマインドが届くようにします。「通知を許可しますか？」と出たら「許可」。',
      b: inApp ? `<button class="btn blue" data-act="and-push">🔔 通知をオンにする</button> <button class="btn white small" data-act="and-next" data-n="4">あとで</button>` : '<div class="muted">アプリの中で行います</div>' },
    { t: 'ウィジェットを置く', d: '① ホーム画面の何もないところを長押し<br>② 「ウィジェット」→ 一覧から「コソ練」を探して長押し → ホーム画面に置く<br>③ 「どのアカウントを表示しますか？」で自分を選ぶ<br>④ ウィジェットを長押しすると大きさを変えられます（大きくすると「すぐはじめる」「みんな」も出ます）',
      b: inApp ? `<button class="btn blue" data-act="and-next" data-n="5">置けた！</button>` : '<div class="muted">アプリを入れたあとで行います</div>' },
  ];
  const list = steps.map((x, i) => {
    const st = i < cur ? 'done' : i === cur ? 'now' : 'todo';
    return `<div class="card and-step ${st}"><div class="and-num">${i < cur ? '✓' : i + 1}</div><div style="flex:1">
      <b>${x.t}</b>${st === 'now' ? `<div class="and-desc">${x.d}</div><div class="and-btns">${x.b}</div>` : ''}</div></div>`;
  }).join('');
  const notAndroid = !isAndroid ? `<div class="card" style="background:#fff7e6"><b>この手順は Android のスマホで開いてください</b>
    <div class="muted" style="margin-top:6px">Androidの人に、このアプリのURLを送って「記録」→「📱 ホーム画面ウィジェット」→「Android」から進めてもらってください。</div>
    <div style="margin-top:10px"><button class="btn white small" data-act="and-share">URLを送る</button></div></div>` : '';
  const finished = cur >= steps.length ? `<div class="card" style="text-align:center"><div style="font-size:40px">🎉</div><b>準備完了！</b><div class="muted">ウィジェットのメニューを押すとすぐ始まります</div></div>` : '';
  app.innerHTML = `<div class="top"><button class="tab" data-act="go-history">‹ 戻る</button><h1 style="font-size:20px">📲 Androidアプリを入れる</h1></div>
    <div class="wrap">${notAndroid}${finished}${list}
      <div style="text-align:center;margin-top:8px"><button class="btn white small" data-act="and-reset">最初からやり直す</button></div>
    </div>`;
}

async function showIosWidgetHelp() {
  const code = widgetScript();
  const copied = await copyText(code);
  await dialog({ title: '📱 iPhone ウィジェット',
    msg: `${copied ? '✓ スクリプトをコピーしました\n\n' : ''}1. App Store で無料アプリ「Scriptable」を入れる\n2. Scriptable を開いて右上の＋ → コピーしたスクリプトを貼り付け（名前は「KOSO REN」など）\n3. ホーム画面を長押し → 左上の＋ → Scriptable の小か中か大を追加\n4. 置いたウィジェットを長押し → ウィジェットを編集 → Script で 2 のスクリプトを選ぶ\n\nタップするとこのアプリが開きます。更新は15分おきくらい（iPhone任せ）です。`,
    buttons: [{ label: copied ? 'OK' : 'コピーする', value: 'copy' }, { label: '閉じる', value: null, style: 'ghost' }] })
    .then(v => { if (v === 'copy' && !copied) copyText(code).then(ok => toast(ok ? 'コピーしました' : 'コピーできませんでした')); });
}
// KWGT の画像に貼る式（1時間ごとにURLが変わるので、そのたびに最新の画像を取り直す）
const kwgtImage = size => `$"${location.origin}/api/widget/${encodeURIComponent(session.id)}.png?size=${size}&t=" + df(yyMMddHH)$`;
const kwgtLink = () => `${location.origin}/?as=${encodeURIComponent(session.id)}&pick=1`;   // タップで「すぐはじめる」を選べる
async function showAndroidWidgetHelp() {
  const size = await dialog({ title: '🤖 Android ウィジェット', msg: 'ウィジェットの大きさは？', buttons: [
    { label: '小（2×2）', value: 'small' }, { label: '中（4×2）', value: 'medium', style: 'blue' }, { label: '大（4×4）', value: 'large' }, { label: '閉じる', value: null, style: 'ghost' } ] });
  if (!size) return;
  const cells = size === 'small' ? '2×2' : size === 'large' ? '4×4' : '4×2';
  let note = '';
  for (;;) {   // コピーしてKWGTに貼りに行き、戻ってきたら次をコピーできるよう、閉じるまで出しておく
    const v = await dialog({ title: '🤖 Android ウィジェット',
      msg: `${note}1. Google Play で無料アプリ「KWGT Kustom Widget Maker」を入れる\n2. ホーム画面を長押し → ウィジェット → KWGT の ${cells} を置く\n3. 置いたウィジェットをタップ → 編集画面で右上の＋ → 「Image（画像）」\n4. 下の①をコピー → Image の「Bitmap」の横の計算機マークを押して貼り付け → ✓\n5. 同じ Image で「Width（幅）」を大きくしてウィジェットいっぱいに\n6. 下の②をコピー →「Touch（タッチ）」タブ → ＋ → Action を「Open Link」にして貼り付け\n7. 右上の保存マーク\n\n1時間ごとに新しい画像に変わります。`,
      buttons: [{ label: '① 画像の式をコピー', value: 'img', style: 'blue' }, { label: '② タップのリンクをコピー', value: 'link' }, { label: '閉じる', value: null, style: 'ghost' }] });
    if (!v) return;
    const ok = await copyText(v === 'img' ? kwgtImage(size) : kwgtLink());
    note = ok ? `✓ ${v === 'img' ? '① 画像の式' : '② タップのリンク'}をコピーしました\n\n` : '⚠ コピーできませんでした\n\n';
  }
}
function accountCard() {
  if (online()) {
    return `<div class="card acct">
      ${avatar(session)}
      <div style="flex:1;min-width:0"><b>${esc(session.name)}</b><div class="muted">@${esc(session.id)}</div></div>
    </div>
    <div class="acct-btns">
      <button class="btn blue" data-act="switch-acct">アカウントを切り替え・管理</button>
      <button class="btn white" data-act="rename-acct" data-id="${esc(session.id)}">名前を変更</button>
      <button class="btn white" data-act="widget">📱 ホーム画面ウィジェット</button>
    </div>`;
  }
  return `<div class="card acct"><div style="flex:1"><b>この端末だけで使っています</b>
      <div class="muted">アカウントを選ぶと、みんなの記録を見たりメニューをもらえます。今の記録はアカウント追加のときに引き継げます。</div></div></div>
    <div class="acct-btns"><button class="btn blue" data-act="switch-acct">アカウントを選ぶ</button></div>`;
}

/* ---------------- members ---------------- */
let members = null, membersErr = '', memberQuery = '', member = null, memberOpen = {};
const ago = t => {
  if (!t) return 'まだ記録なし';
  const d = Math.floor((Date.now() - t) / 86400000);
  return d <= 0 ? '今日' : d === 1 ? '昨日' : `${d}日前`;
};
const avatar = (u, big, mini) => `<div class="avatar ${big ? 'big' : ''} ${mini ? 'mini' : ''}" style="background:hsl(${[...u.id].reduce((a, c) => a + c.charCodeAt(0), 0) * 37 % 360} 70% 55%)">${esc((u.name || u.id).slice(0, 1))}</div>`;

async function loadMembers() {
  membersErr = '';
  try { members = (await api('/api/users')).users; }
  catch (e) { membersErr = e.message; }
  if (view === 'members') renderMemberList();
}
function renderMembers() {
  if (!online()) {
    app.innerHTML = `<div class="top"><h1>👥 みんな</h1></div>
      <div class="wrap"><div class="card empty">アカウントを選ぶと、ほかの人のメニューや記録を見られます。
        <div style="margin-top:16px"><button class="btn blue" data-act="switch-acct">アカウントを選ぶ</button></div></div></div>${nav('members')}`;
    return;
  }
  app.innerHTML = `
    <div class="top"><h1>👥 みんな</h1><button class="tab" data-act="reload-members">更新</button></div>
    <div class="wrap">
      ${animSrc(['cheer']) ? `<div class="m-cheer"><img src="${animSrc(['cheer'], String(Math.floor(Date.now() / 60000)))}" alt=""><div>みんなでコソ練！<br><small>まだの人は 👉 でつついて、できた人には ❤️ を送ろう</small></div></div>` : ''}
      <input id="m-q" class="input" placeholder="IDか名前で探す" value="${esc(memberQuery)}" autocapitalize="off">
      <div id="m-list"></div>
    </div>${nav('members')}`;
  const qi = app.querySelector('#m-q');
  qi.addEventListener('input', () => { memberQuery = qi.value; renderMemberList(); });
  renderMemberList();
}
function renderMemberList() {
  const box = document.getElementById('m-list');
  if (!box) return;
  const qq = memberQuery.trim().toLowerCase();
  const list = (members || []).filter(u => !qq || u.id.includes(qq) || (u.name || '').toLowerCase().includes(qq));
  const rows = list.map(u => {
    const st = streak(memberDays(u));
    return `<div class="card member" data-act="open-member" data-id="${esc(u.id)}">
      ${avatar(u)}
      <div class="prog-body"><div class="prog-name">${esc(u.name)} ${u.id === session.id ? '<span class="badge mix">あなた</span>' : ''}</div>
        <div class="prog-meta">@${esc(u.id)}・合計${u.summary.total}回・最終 ${ago(u.summary.lastAt)}</div></div>
      ${nudgeBtn(u)}
      <div class="m-streak ${st ? '' : 'off'}">${flameImg(new Set(u.summary.days).has(dayKey()) ? ((u.summary.kinds || {})[dayKey()] || 'o') : 'o', 'fl', Lion.flameScale(new Set(u.summary.days).has(dayKey()), new Date().getHours()))}${st}</div>
    </div>`;
  }).join('');
  box.innerHTML = `
      <div class="sec-title">メンバー${members ? `（${list.length}人）` : ''}</div>
      ${membersErr ? `<div class="err">${esc(membersErr)}</div>` : ''}
      ${members ? (rows || '<div class="empty">見つかりませんでした</div>') : (membersErr ? '' : '<div class="empty">読み込み中…</div>')}`;
}
async function openMember(id) {
  member = { id, loading: true }; memberOpen = {};
  view = 'member'; render();
  try { member = await api('/api/users/' + encodeURIComponent(id)); }
  catch (e) { member = { id, error: e.message }; }
  if (view === 'member') renderMember();
}
function renderMember() {
  const back = `<div class="top"><button class="x" data-act="go-members" aria-label="戻る">‹</button><h1>メンバー</h1><div style="width:40px"></div></div>`;
  if (!member || member.loading || member.error) {
    app.innerHTML = back + `<div class="wrap"><div class="${member && member.error ? 'err' : 'empty'}">${esc(member && member.error ? member.error : '読み込み中…')}</div></div>${nav('members')}`;
    return;
  }
  const u = member.user, days = memberDays(u), real = new Set(u.summary.days), me = u.id === session.id, mk = u.summary.kinds || {};
  const W = '日月火水木金土', today = practiceNow();
  let week = '';
  for (let i = 6; i >= 0; i--) {
    const d = addDays(today, -i), on = real.has(dayKey(d)), fl = !on && days.has(dayKey(d));
    week += `<div class="day">${W[d.getDay()]}<div class="dot ${on ? `on k-${mk[dayKey(d)] || 'o'}` : fl ? 'fill' : ''} ${i === 0 ? 'today' : ''}">${on ? '✓' : fl ? '↺' : ''}</div></div>`;
  }
  const progs = member.programs.map(p => {
    const c = progCat(p), open = memberOpen[p.id];
    return `<div class="card mprog">
      <div class="mprog-head" data-act="toggle-mprog" data-id="${esc(p.id)}">
        <div class="prog-ic ${c}">${CAT[c].emoji}</div>
        <div class="prog-body"><div class="prog-name">${esc(p.name)}</div>
          <div class="prog-meta"><span class="badge ${c}">${CAT[c].label}</span>　${p.items.length}種目・約${fmt(totalSec(p))}</div></div>
        <div class="chev">${open ? '▲' : '▼'}</div>
      </div>
      ${open ? `<ol class="mitems">${p.items.map(i => `<li><span class="badge ${i.category}">${CAT[i.category].label}</span> ${esc(i.name)} <b>${isR6(i) ? `🎯 ${r6Sub(i)}` : `${i.sec}秒`}</b>${i.interval ? `<span class="muted">（休${i.interval}秒）</span>` : ''}</li>`).join('')}</ol>` : ''}
      ${me ? '' : `<button class="btn blue small" data-act="copy-prog" data-id="${esc(p.id)}">＋ 自分のメニューに追加</button>`}
    </div>`;
  }).join('') || '<div class="empty">メニューはありません</div>';
  const logs = member.history.slice().reverse().slice(0, 30).map(h => {
    const dt = new Date(h.at);
    return `<div class="card log"><div><b>${esc(h.name)}</b><div class="muted">${dt.getMonth() + 1}/${dt.getDate()} ${pad(dt.getHours())}:${pad(dt.getMinutes())}${h.items ? `・${h.items}種目` : ''}${h.video ? '・📺動画' : ''}${h.signals ? `・🎯合図${h.signals}回` : ''}</div></div>
      <div class="muted">${fmt(h.sec || 0)}</div></div>`;
  }).join('') || '<div class="empty">まだ記録がありません</div>';
  app.innerHTML = back + `
    <div class="wrap">
      <div class="card profile">${avatar(u, true)}<div style="flex:1;min-width:0"><div class="p-name">${esc(u.name)} ${me ? '<span class="badge mix">あなた</span>' : ''}</div><div class="muted">@${esc(u.id)}</div></div>${nudgeBtn({ ...u, pushOn: (members || []).some(x => x.id === u.id && x.pushOn) })}</div>
      <div class="tiles" style="margin-top:12px">
        <div class="card tile"><div class="v" style="color:var(--orange)">${flameImg((u.summary.kinds || {})[dayKey()], 'fl', Lion.flameScale(real.has(dayKey()), new Date().getHours()))} ${streak(days)}</div><div class="k">現在の連続日数</div></div>
        <div class="card tile"><div class="v">🏆 ${bestStreak(days)}</div><div class="k">最高連続日数</div></div>
        <div class="card tile"><div class="v">${u.summary.total}</div><div class="k">合計トレーニング回数</div></div>
        <div class="card tile"><div class="v">${Math.round(u.summary.totalSec / 60)}<small style="font-size:14px">分</small></div><div class="k">合計時間</div></div>
      </div>
      <div class="card week" style="margin:12px 0 0">${week}</div>
      <div class="sec-title">メニュー（${member.programs.length}）</div>
      ${progs}
      <div class="sec-title">最近の記録</div>
      ${logs}
    </div>${nav('members')}`;
}
async function copyProgram(pid) {
  const p = member.programs.find(x => x.id === pid);
  if (!p) return;
  if (!(await confirmDlg('自分のメニューに追加', `${member.user.name}さんの「${p.name}」（${p.items.length ? `${p.items.length}種目` : '動画'}）を自分のメニューに追加しますか？`, '追加する'))) return;
  db.programs.unshift({ id: uid(), name: p.name, items: p.items.map(i => ({ ...i, id: uid() })), ...(p.video ? { video: p.video } : {}), ...(p.cat ? { cat: p.cat } : {}), from: { id: member.user.id, name: member.user.name } });
  save(); toast(`「${p.name}」を追加しました`);
}

/* ---------------- 通知（つつく・毎日のリマインド） ---------------- */
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
const isStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
let pushState = null;   // { devices, reminder, thisDevice } / { error }
async function sha256hex(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
function b64ToUint8(b64) {
  const s = atob((b64 + '='.repeat((4 - b64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, c => c.charCodeAt(0));
}
async function currentSub() {
  if (!pushSupported()) return null;
  try { const reg = await navigator.serviceWorker.getRegistration(); return reg ? await reg.pushManager.getSubscription() : null; }
  catch (e) { return null; }
}
async function loadPushState() {
  if (!online()) return;
  const id = session.id;
  try {
    const s = await currentSub();
    const app = window.KosoAndroid ? (() => { try { return KosoAndroid.deviceId(); } catch (e) { return ''; } })() : '';
    const r = await api(userUrl(id) + '/push?ep=' + (s ? await sha256hex(s.endpoint) : '') + (app ? '&app=' + encodeURIComponent(app) : ''));
    if (online() && session.id === id) pushState = r;
  } catch (e) { pushState = { error: e.message }; }
  if (view === 'history') render();
}
async function registerThisDevice(id) {
  const reg = await navigator.serviceWorker.register('sw.js');
  await navigator.serviceWorker.ready;
  const { publicKey } = await api('/api/push/key');
  let s = await reg.pushManager.getSubscription();
  if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToUint8(publicKey) });
  await api(userUrl(id) + '/push', { method: 'PUT', body: { subscription: s.toJSON() } });
  lsSet('badtore.pushFor', id);
}
async function enablePush() {
  if (window.KosoAndroid) {   // Androidアプリ：アプリの通知を許可して、この人の通知先に登録する
    try { KosoAndroid.enableNotifications(session.id); } catch (e) {}
    setTimeout(() => { pushState = null; render(); }, 2500);
    toast('アプリの通知をオンにしました');
    return;
  }
  if (!pushSupported()) {
    toast(isIOS && !isStandalone() ? 'iPhoneは「ホーム画面に追加」したアプリから設定してください' : 'この端末・ブラウザは通知に対応していません');
    return;
  }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') { toast('通知が許可されませんでした。端末の設定でこのアプリの通知を許可してください'); return; }
  try { await registerThisDevice(session.id); toast('通知をオンにしました'); }
  catch (e) { toast('通知をオンにできませんでした：' + e.message); }
  loadPushState();
}
async function disablePush() {
  const s = await currentSub();
  if (s) {
    try { await api(userUrl(session.id) + '/push', { method: 'DELETE', body: { endpoint: s.endpoint } }); } catch (e) {}
    try { await s.unsubscribe(); } catch (e) {}
  }
  lsSet('badtore.pushFor', null);
  toast('この端末の通知をオフにしました');
  loadPushState();
}
async function testPush() {
  try { await api(userUrl(session.id) + '/push/test', { method: 'POST' }); toast('テスト通知を送りました'); }
  catch (e) { toast(e.message); }
}
async function setReminder(enabled, hour) {
  try {
    const r = await api(userUrl(session.id) + '/reminder', { method: 'PUT', body: { enabled, hour } });
    pushState = { ...(pushState || {}), reminder: r.reminder };
    render(); toast(enabled ? `今日まだのときは、毎日${hour}時にお知らせします` : '毎日のリマインドをオフにしました');
  } catch (e) { toast(e.message); }
}
// アカウントを切り替えたら、この端末の通知の届け先も切り替える
async function followPushToAccount(oldId, newId) {
  const was = lsGet('badtore.pushFor');
  if (!was || was === newId || !pushSupported() || Notification.permission !== 'granted') return;
  const s = await currentSub();
  if (!s) return;
  try { await api(userUrl(was) + '/push', { method: 'DELETE', body: { endpoint: s.endpoint } }); } catch (e) {}
  try { await registerThisDevice(newId); } catch (e) {}
}
function notifCard() {
  if (!online()) return `<div class="card acct"><div class="muted">アカウントを選ぶと、通知（つつく・毎日のリマインド）を使えます。</div></div>`;
  if (!pushState) { loadPushState(); return `<div class="card acct"><div class="muted">読み込み中…</div></div>`; }
  const r = pushState.reminder || { enabled: true, hour: 22 };
  const hours = [17, 18, 19, 20, 21, 22];
  let dev;
  if (pushState.thisDevice) {
    dev = `<div class="card acct"><div style="flex:1"><b>✅ この端末に通知が届きます</b>${window.KosoAndroid ? '<div class="muted">Androidアプリは15分ごとに確認するので、少し遅れて届くことがあります</div>' : ''}
      <div class="muted">友だちからの「つつく」と、毎日のリマインドが届きます</div></div></div>
      <div class="legacy-btns" style="margin-top:10px"><button class="btn white small" data-act="push-test">テスト通知</button>
      <button class="btn red small" data-act="push-off">オフにする</button></div>`;
  } else if (isIOS && !isStandalone()) {
    dev = `<div class="card acct"><div style="flex:1"><b>🔔 iPhoneで通知を受け取るには</b>
      <div class="muted" style="line-height:1.7">① Safariの共有ボタン（□↑）→「ホーム画面に追加」<br>② ホーム画面の KOSO REN アイコンから開く<br>③ この画面で「通知をオンにする」</div></div></div>`;
  } else {
    dev = `<div class="card acct"><div style="flex:1"><b>🔔 通知はオフです</b>
      <div class="muted">オンにすると、友だちからの「つつく」と毎日のリマインドが届きます</div></div></div>
      <div class="acct-btns"><button class="btn blue" data-act="push-on">通知をオンにする</button></div>`;
  }
  const rem = pushState.devices > 0 ? `<div class="card switch" style="margin-top:12px"><div><b>毎日のリマインド</b><div class="muted">その日まだトレーニングしていないときだけ届きます</div></div>
      <select class="input sel" data-act="reminder-hour" aria-label="毎日のリマインドの時刻">
        <option value="off" ${!r.enabled ? 'selected' : ''}>なし</option>
        ${hours.map(h => `<option value="${h}" ${r.enabled && r.hour === h ? 'selected' : ''}>${h}:00</option>`).join('')}
      </select></div>` : '';
  return dev + rem;
}
async function nudge(id) {
  const u = (members || []).find(x => x.id === id) || (member && member.user && member.user.id === id ? member.user : null);
  const name = u ? u.name : id;
  try {
    await api(userUrl(id) + '/nudge', { method: 'POST', body: { from: session.id } });
    toast(`👉 ${name}さんをつつきました`);
  } catch (e) {
    toast(e.message);
  }
  if (view === 'members') renderMemberList(); else if (view === 'member') renderMember();
}
async function praise(id) {
  const u = (members || []).find(x => x.id === id) || (member && member.user && member.user.id === id ? member.user : null);
  const name = u ? u.name : id;
  try {
    await api(userUrl(id) + '/praise', { method: 'POST', body: { from: session.id } });
    toast(`❤️ ${name}さんをほめました`);
  } catch (e) {
    toast(e.message);
  }
}
function nudgeBtn(u) {
  if (!online() || u.id === session.id) return '';
  if ((u.summary.days || []).includes(dayKey())) return `<button class="nudge heart ${u.pushOn ? '' : 'off'}" data-act="praise" data-id="${esc(u.id)}" aria-label="${esc(u.name)}さんに❤️を送る">❤️</button>`;
  return `<button class="nudge ${u.pushOn ? '' : 'off'}" data-act="nudge" data-id="${esc(u.id)}" aria-label="${esc(u.name)}さんをつつく">👉 つつく</button>`;
}

/* ---------------- events ---------------- */
app.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  e.stopPropagation();
  const act = t.dataset.act, id = t.dataset.id;
  switch (act) {
    case 'go-home': view = 'home'; render(); break;
    case 'go-history': view = 'history'; render(); break;
    case 'go-poses': view = 'poses'; Pose.open(); break;
    case 'go-members': view = 'members'; render(); if (online()) loadMembers(); break;
    case 'reload-members': members = null; renderMemberList(); loadMembers(); break;
    case 'open-member': openMember(id); break;
    case 'toggle-mprog': memberOpen[id] = !memberOpen[id]; { const y = window.scrollY; renderMember(); window.scrollTo(0, y); } break;
    case 'copy-prog': copyProgram(id); break;
    case 'switch-acct': openAccounts(); break;
    case 'pick-acct': pickAccount(id); break;
    case 'add-acct': addAccount(); break;
    case 'rename-acct': renameAccount(id); break;
    case 'del-acct': deleteAccount(id); break;
    case 'manage-acct': acctManage = !acctManage; renderAccounts(); break;
    case 'use-local':
      (online() ? syncNow() : Promise.resolve()).then(() => { setSession({ local: true }); db = load(); view = 'home'; render(); });
      break;
    case 'filter': homeFilter = id; render(); break;
    case 'fav': { const p = db.programs.find(x => x.id === id); if (p) { p.fav = !p.fav; save(); keepScroll(render); toast(p.fav ? '⭐ お気に入りに入れました' : 'お気に入りから外しました'); } break; }
    case 'oga-open': ogaOpen.has(id) ? ogaOpen.delete(id) : ogaOpen.add(id); keepScroll(render); break;
    case 'oga-series': ogaSeries = id; keepScroll(render); break;
    case 'add-sample': { const sp = samples()[+id]; if (sp) { db.programs.push(sp); save(); render(); toast(`「${sp.name}」を追加しました`); } break; }
    case 'start': startOrChoose(id); break;
    case 'video-done': finishVideo(); break;
    case 'video-quit': quitVideo(); break;
    case 'edit': openEditor(id); break;
    case 'more': programMenu(id); break;
    case 'new': openEditor(null); break;
    // editor
    case 'cat': readForm(); if (id === 'stretch' && E.form.category !== 'stretch' && E.form.intSec === 15) E.form.intSec = 5; E.form.category = id; if (id !== 'foot') E.form.kind = 'normal'; keepScroll(renderEditor); break;
    case 'kind': readForm(); E.form.kind = id; keepScroll(renderEditor); break;
    case 'sets': { const el = app.querySelector('#f-sets'); el.value = Math.min(10, Math.max(1, (parseInt(el.value, 10) || 1) + +id)); break; }
    case 'tempo': { const el = app.querySelector('#f-tempo'); el.value = (Math.round(Math.min(5, Math.max(0.8, (parseFloat(el.value) || 2) + +id)) * 10) / 10).toFixed(1); break; }
    case 'tempo-set': app.querySelector('#f-tempo').value = Number(id).toFixed(1); break;
    case 'srest': { const el = app.querySelector('#f-srest'); el.value = Math.max(0, (parseInt(el.value, 10) || 0) + +id); break; }
    case 'srest-set': app.querySelector('#f-srest').value = id; break;
    case 'pt-toggle': { readForm(); const n = +id, pts = E.form.points; E.form.points = pts.includes(n) ? pts.filter(x => x !== n) : pts.concat(n).sort(); if (E.form.points.length < 2) toast('2つ以上選んでください'); keepScroll(renderEditor); break; }
    case 'pt-preset': { readForm(); const pr = R6_PRESETS.find(x => x[0] === id); if (pr) E.form.points = pr[2].slice(); keepScroll(renderEditor); break; }
    case 'preset': app.querySelector('#f-name').value = id; break;
    case 'sec': { const el = app.querySelector('#f-sec'); el.value = Math.max(5, (parseInt(el.value, 10) || 0) + +id); break; }
    case 'sec-set': app.querySelector('#f-sec').value = id; break;
    case 'isec': { const el = app.querySelector('#f-int'); el.value = Math.max(5, (parseInt(el.value, 10) || 0) + +id); break; }
    case 'isec-set': app.querySelector('#f-int').value = id; break;
    case 'int': readForm(); E.form.useInt = id === '1'; keepScroll(renderEditor); break;
    case 'add-next': addNext(); break;
    case 'finish-edit': finishEdit(); break;
    case 'edit-item': startEditItem(+id); break;
    case 'update-item': if (updateItem()) { render(); toast('更新しました'); } break;
    case 'cancel-item': cancelItem(); break;
    case 'up': moveItem(+id, -1); break;
    case 'down': moveItem(+id, 1); break;
    case 'del-item': deleteItem(+id); break;
    case 'cancel-edit':
      confirmDlg('編集をやめる', '保存せずにホームに戻りますか？', '戻る').then(ok => { if (ok) { E = null; view = 'home'; render(); } });
      break;
    case 'del-prog':
      deleteProgram(E.id).then(ok => { if (ok) { E = null; view = 'home'; render(); } });
      break;
    // player
    case 'pause': togglePause(); break;
    case 'widget': showWidgetHelp(); break;
    case 'clip-adj': adjustClip(Number(t.dataset.d)); break;
    case 'clip-ok': {
      dialog({ title: 'タイミングを確定', msg: 'このメニューの動画タイミングを確定して、調整ボタンを消しますか？（メニューの編集画面から調整し直せます）', buttons: [{ label: '確定する', value: true }, { label: 'まだ調整する', value: null, style: 'ghost' }] })
        .then(ok => { if (!ok || !P) return; P.p.synced = true; save(); document.querySelector('#pl-fig .clip-adj')?.remove(); });
      break;
    }
    case 'fig-mode': {
      db.settings.fig = t.dataset.mode; save();
      const ph = P && P.phases[P.i];
      if (ph) { const nw = P.p.items[ph.type === 'work' || ph.setRest ? ph.idx + 1 : ph.idx]; renderPlFig(ph.type === 'work' || ph.type === 'prep' ? ph.item : nw); }
      break;
    }
    case 'pip': Pip.open(); break;
    case 'skip': if (P) { if (P.paused) togglePause(); nextPhase(); } break;
    case 'quit':
      if (P && !P.paused) togglePause();
      confirmDlg('トレーニングを中止', '中止しますか？（記録は残りません）', '中止する', true)
        .then(ok => { if (ok) { stopPlayer(); view = 'home'; render(); } else if (P && P.paused) togglePause(); });
      break;
    case 'voice':
      db.settings.voice = !db.settings.voice; save();
      if (!db.settings.voice) try { speechSynthesis.cancel(); } catch (er) {}
      t.textContent = db.settings.voice ? '🔊' : '🔇'; break;
    case 'voice-set': db.settings.voice = !db.settings.voice; save(); render(); break;
    case 'del-log': {
      const h = db.history.find(x => x.id === id);
      if (!h) break;
      const dt = new Date(h.at);
      confirmDlg('記録を削除', `${dt.getMonth() + 1}/${dt.getDate()}「${h.name}」の記録を削除しますか？\n連続日数にも反映されます。`, '削除する', true)
        .then(ok => { if (ok) { db.history = db.history.filter(x => x.id !== id); db.delLog = [...(db.delLog || []), id].slice(-3000); save(); render(); toast('記録を削除しました'); } });
      break;
    }
    case 'nudge': nudge(id); break;
    case 'praise': praise(id); break;
    case 'push-on': enablePush(); break;
    case 'and-next': setTimeout(() => setAndStep(Number(t.dataset.n)), t.tagName === 'A' ? 600 : 0); break;
    case 'and-reset': setAndStep(0); break;
    case 'and-push': enablePush().then(() => setAndStep(4)); break;
    case 'and-share': { const u = location.origin + '/'; if (navigator.share) navigator.share({ title: 'KOSO REN TRAINING', text: 'Androidアプリとウィジェットの入れ方：アプリを開いて「記録」→「📱 ホーム画面ウィジェット」→「Android」', url: u }).catch(() => {}); else copyText(u).then(ok => toast(ok ? 'URLをコピーしました' : 'コピーできませんでした')); break; }
    case 'push-off': if (window.KosoAndroid) { try { KosoAndroid.disableNotifications(session.id); } catch (e) {} setTimeout(() => { pushState = null; render(); }, 2000); toast('通知をオフにしました'); } else disablePush(); break;
    case 'push-test': testPush(); break;
    case 'cal': calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + +id, 1); render(); break;
  }
});

app.addEventListener('change', e => {
  const t = e.target.closest('[data-act="reminder-hour"]');
  if (t) setReminder(t.value !== 'off', t.value === 'off' ? ((pushState && pushState.reminder && pushState.reminder.hour) || 22) : Number(t.value));
});

// ウィジェットから開いたとき（?as=ID）は、そのアカウントで開く。?start=メニューID ならそのメニューを始める
const startFromWidget = new URLSearchParams(location.search).get('start');
const nudgeFromWidget = new URLSearchParams(location.search).get('nudge');
const praiseFromWidget = new URLSearchParams(location.search).get('praise');
const pickFromWidget = new URLSearchParams(location.search).get('pick');
if (new URLSearchParams(location.search).get('android') && session) { try { if (Number(localStorage.getItem('badtore.androidStep') || 0) < 3) localStorage.setItem('badtore.androidStep', '3'); } catch (e) {} view = 'android'; history.replaceState(null, '', location.pathname); }
(() => {
  const asId = new URLSearchParams(location.search).get('as');
  if (!asId) return;
  history.replaceState(null, '', location.pathname);
  if (session && session.id === asId) return;
  setSession({ id: asId, name: ((lsGet('badtore.accts') || []).find(a => a.id === asId) || {}).name || asId });
  db = load(); view = 'home';
  api(`/api/users/${encodeURIComponent(asId)}`).then(r => { if (r && r.user && session && session.id === asId) { setSession({ id: asId, name: r.user.name }); render(); } }).catch(() => {});
})();
if (!session) view = 'accounts';
render();
if (!session) loadAccounts();
const pulled = pullFromServer();
// ウィジェットの「👉」から開いたとき（?nudge=相手ID）は、そのままつついて結果を出す
// ウィジェットからの「すぐはじめる」「つつく」「選ぶ」をする（URLで来たときも、ホーム画面のアプリへの引き継ぎでも）
async function widgetAction(a) {
  if (a.nudge) {
    if (!members) await loadMembers();
    view = 'members'; render();
    return nudge(a.nudge);
  }
  if (a.praise) {   // ウィジェットの「❤️」から
    if (!members) await loadMembers();
    view = 'members'; render();
    return praise(a.praise);
  }
  if (a.start) {
    const find = () => db.programs.find(x => x.id === a.start);
    if (!find()) await pulled;
    if (!find()) return;
    startOrChoose(a.start);
    // 音声・画面の点灯はタップがないと有効にならないので、最初に画面に触れたときに有効にする
    document.addEventListener('pointerdown', () => { unlockAudio(); requestWake(); }, { once: true, capture: true });
    return;
  }
  if (a.pick) {
    if (!frequentMenus().length) await pulled;
    const list = frequentMenus();
    if (!list.length) return;
    const id = await dialog({ title: '▶ すぐはじめる', msg: 'よく使うメニュー', buttons: [
      ...list.map((p, i) => ({ label: `${p.video ? '📺 ' : ''}${p.name}`, value: p.id, style: i ? '' : 'blue' })),
      { label: 'アプリを開く', value: null, style: 'ghost' }] });
    if (!id) return;
    unlockAudio(); requestWake();
    startOrChoose(id);
  }
}
// よく使うメニュー（Androidの「選ぶ」画面用）
function frequentMenus(n = 3) {
  const score = new Map();
  db.history.slice(-40).reverse().forEach((h, i) => {
    if (db.programs.some(p => p.id === h.programId)) score.set(h.programId, (score.get(h.programId) || 0) + 1 / (1 + i * 0.15));
  });
  return [...score].sort((a, b) => b[1] - a[1]).slice(0, n).map(([id]) => db.programs.find(p => p.id === id));
}
// iPhoneのウィジェットは /go を経由してホーム画面のアプリを開く。アプリ側はサーバーに預けた操作を受け取って続ける
let handoffBusy = false;
async function takeHandoff() {
  if (handoffBusy || !session || !online()) return;
  handoffBusy = true;
  try {
    const r = await api(userUrl(session.id) + '/handoff');
    if (r && r.action) await widgetAction(r.action);
  } catch (e) {} finally { handoffBusy = false; }
}
if (session && (nudgeFromWidget || praiseFromWidget || startFromWidget || pickFromWidget)) {
  history.replaceState(null, '', location.pathname);
  if (online()) api(userUrl(session.id) + '/handoff').catch(() => {});   // URLで来たので、預けた分は捨てる
  widgetAction({ nudge: nudgeFromWidget, praise: praiseFromWidget, start: startFromWidget, pick: !startFromWidget && pickFromWidget });
} else if (session && isStandalone()) {
  takeHandoff();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && isStandalone()) takeHandoff(); });
// 通知を許可済みの端末は、起動のたびに届け先を最新にしておく
if (online() && lsGet('badtore.pushFor') === session.id && pushSupported() && Notification.permission === 'granted') {
  registerThisDevice(session.id).catch(() => {});
}

/* ---------------- PWA ---------------- */
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.__NO_SW__) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

/* ---------------- 骨格の登録（pose.js） ---------------- */
window.KosoBeep = (f, d) => { unlockAudio(); beep(f, d); };
if (window.Pose) Pose.init({
  api, esc, toast,
  who: () => session,
  back: () => { view = 'home'; render(); },
  // 今あるメニューの種目（自分のメニュー＋おすすめ）。同じ名前は1つにまとめる
  menus: () => {
    const seen = new Set(), out = [];
    [...db.programs, ...samples()].forEach(p => (p.items || []).forEach(i => {
      if (isR6(i) || !i.name || seen.has(i.name)) return;
      seen.add(i.name); out.push({ name: i.name, category: i.category || 'stretch', prog: p.name || '' });
    }));
    return out;
  },
});
