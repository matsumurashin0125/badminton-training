/* ストレッチのピクトグラム（棒人間）と、意識する筋肉の図解
 * figFor(name) で種目名からポーズを決め、figHtml(name) で SVG を返す。
 * 座標は viewBox 0 0 120 100、地面は y=94。
 */
(function () {
  const RED = '#ff4b4b';
  // ---- ポーズ（各手足は [始点, 関節, 先端]。back:true は奥側でうすく描く） ----
  // A=手前側（伸ばす側）、B=奥側。hl に入れた部位を赤くする（'A1'=Aの1本目の線＝太もも/上腕、'A2'=すね/前腕）
  const P = {
    quad: { view: 'side', head: [58, 13], torso: [[58, 23], [58, 54]],
      legs: [{ p: [[58, 54], [63, 74], [63, 94]], back: true }, { p: [[58, 54], [52, 75], [38, 62]], k: 'A' }],
      arms: [{ p: [[58, 27], [46, 44], [38, 60]] }, { p: [[58, 27], [70, 34], [80, 30]], back: true }], hl: ['A1'] },
    hamOne: { view: 'side', head: [76, 60], torso: [[38, 88], [68, 66]],
      legs: [{ p: [[38, 88], [54, 78], [46, 91]], back: true }, { p: [[38, 88], [65, 89], [92, 89], [94, 81]], k: 'A' }],
      arms: [{ p: [[66, 67], [78, 75], [90, 82]] }, { p: [[66, 67], [77, 77], [88, 85]], back: true }], hl: ['A1'] },
    hamBoth: { view: 'side', head: [76, 60], torso: [[38, 88], [68, 66]],
      legs: [{ p: [[38, 88], [65, 90], [92, 90], [94, 82]], back: true, k: 'B' }, { p: [[38, 88], [65, 89], [92, 89], [94, 81]], k: 'A' }],
      arms: [{ p: [[66, 67], [78, 75], [90, 82]] }, { p: [[66, 67], [77, 77], [88, 85]], back: true }], hl: ['A1', 'B1'] },
    calf: { view: 'side', head: [86, 28], torso: [[58, 60], [80, 35]], wall: 102,
      legs: [{ p: [[58, 60], [76, 72], [78, 94]], back: true }, { p: [[58, 60], [44, 77], [28, 94], [21, 94]], k: 'A' }],
      arms: [{ p: [[79, 37], [91, 37], [101, 34]] }, { p: [[79, 37], [90, 41], [101, 40]], back: true }], hl: ['A2'] },
    achilles: { view: 'side', head: [84, 30], torso: [[56, 64], [78, 38]], wall: 102,
      legs: [{ p: [[56, 64], [74, 74], [76, 94]], back: true }, { p: [[56, 64], [46, 80], [34, 94], [27, 94]], k: 'A' }],
      arms: [{ p: [[77, 40], [89, 39], [101, 36]] }, { p: [[77, 40], [88, 43], [101, 42]], back: true }], hl: ['A2'] },
    glute: { view: 'side', head: [56, 44], torso: [[46, 88], [54, 56]],
      legs: [{ p: [[46, 88], [72, 70], [76, 93]], back: true }, { p: [[46, 88], [62, 76], [76, 68]], k: 'A' }],
      arms: [{ p: [[54, 60], [64, 68], [72, 71]] }, { p: [[54, 60], [62, 72], [72, 74]], back: true }], spots: [[44, 84, 9, 7]] },
    butterfly: { view: 'front', head: [60, 40], torso: [[60, 86], [60, 50]],
      legs: [{ p: [[55, 88], [30, 80], [55, 92]], k: 'B' }, { p: [[65, 88], [90, 80], [65, 92]], k: 'A' }],
      arms: [{ p: [[53, 54], [47, 72], [55, 89]] }, { p: [[67, 54], [73, 72], [65, 89]] }], hl: ['A1', 'B1'] },
    shiko: { view: 'front', head: [60, 24], torso: [[60, 64], [60, 34]],
      legs: [{ p: [[54, 66], [30, 72], [26, 94]], k: 'B' }, { p: [[66, 66], [90, 72], [94, 94]], k: 'A' }],
      arms: [{ p: [[53, 38], [40, 52], [32, 70]] }, { p: [[67, 38], [80, 52], [88, 70]] }], hl: ['A1', 'B1'] },
    sideLunge: { view: 'front', head: [76, 32], torso: [[72, 70], [76, 42]],
      legs: [{ p: [[67, 72], [38, 84], [10, 93]], k: 'B' }, { p: [[77, 72], [92, 78], [92, 94]] }],
      arms: [{ p: [[70, 46], [74, 60], [86, 74]] }, { p: [[82, 46], [92, 58], [92, 74]] }], hl: ['B1'] },
    hipCircle: { view: 'front', head: [56, 13], torso: [[56, 54], [56, 23]],
      legs: [{ p: [[52, 56], [51, 75], [50, 94]] }, { p: [[60, 56], [82, 50], [78, 72]], k: 'A' }],
      arms: [{ p: [[50, 27], [41, 40], [49, 52]] }, { p: [[62, 27], [71, 40], [63, 52]] }],
      arc: [82, 50, 13], spots: [[61, 57, 7, 6]] },
    straddle: { view: 'front', head: [60, 44], torso: [[60, 88], [60, 54]],
      legs: [{ p: [[55, 90], [32, 91], [8, 91]], k: 'B' }, { p: [[65, 90], [88, 91], [112, 91]], k: 'A' }],
      arms: [{ p: [[53, 58], [46, 72], [40, 86]] }, { p: [[67, 58], [74, 72], [80, 86]] }], hl: ['A1', 'B1'] },
    straddleFold: { view: 'front', head: [60, 66], torso: [[60, 88], [60, 74]],
      legs: [{ p: [[55, 90], [32, 91], [8, 91]], k: 'B' }, { p: [[65, 90], [88, 91], [112, 91]], k: 'A' }],
      arms: [{ p: [[54, 76], [36, 84], [18, 89]] }, { p: [[66, 76], [84, 84], [102, 89]] }], hl: ['A1', 'B1'] },
    straddleSide: { view: 'front', head: [86, 58], torso: [[60, 88], [78, 64]],
      legs: [{ p: [[55, 90], [32, 91], [8, 91]], k: 'B' }, { p: [[65, 90], [88, 91], [112, 91]], k: 'A' }],
      arms: [{ p: [[74, 66], [64, 50], [86, 42]] }, { p: [[80, 68], [94, 80], [104, 89]] }], hl: ['A1', 'B1'], spots: [[64, 74, 5, 9]] },
    sideBend: { view: 'front', head: [72, 17], torso: [[60, 54], [68, 26]],
      legs: [{ p: [[56, 56], [54, 75], [52, 94]] }, { p: [[64, 56], [66, 75], [68, 94]] }],
      arms: [{ p: [[62, 29], [58, 12], [76, 4]] }, { p: [[74, 31], [78, 44], [72, 54]] }], spots: [[58, 42, 5, 12]] },
    shoulder: { view: 'front', head: [60, 13], torso: [[60, 54], [60, 23]],
      legs: [{ p: [[56, 56], [55, 75], [54, 94]] }, { p: [[64, 56], [65, 75], [66, 94]] }],
      arms: [{ p: [[67, 27], [52, 33], [36, 31]], k: 'A' }, { p: [[53, 27], [46, 40], [52, 33]] }], hl: ['A1'], spots: [[68, 27, 6, 5]] },
    triceps: { view: 'front', head: [60, 13], torso: [[60, 54], [60, 23]],
      legs: [{ p: [[56, 56], [55, 75], [54, 94]] }, { p: [[64, 56], [65, 75], [66, 94]] }],
      arms: [{ p: [[67, 27], [66, 4], [58, 18]], k: 'A' }, { p: [[53, 27], [48, 12], [64, 5]] }], hl: ['A1'] },
    wrist: { view: 'side', head: [52, 13], torso: [[52, 54], [52, 23]],
      legs: [{ p: [[52, 54], [52, 74], [52, 94]] }, { p: [[52, 54], [53, 74], [54, 94]], back: true }],
      arms: [{ p: [[52, 27], [70, 28], [88, 28]], k: 'A' }, { p: [[52, 27], [64, 40], [88, 22]], back: true }], hl: ['A2'] },
    childPose: { view: 'side', head: [82, 86], torso: [[44, 78], [74, 84]],
      legs: [{ p: [[44, 78], [58, 92], [34, 93]] }],
      arms: [{ p: [[72, 84], [90, 90], [108, 91]] }, { p: [[72, 84], [89, 91], [106, 92]], back: true }], spots: [[56, 78, 10, 5]] },
    neck: { view: 'front', head: [67, 14], torso: [[60, 56], [60, 25]],
      legs: [{ p: [[56, 58], [55, 76], [54, 94]] }, { p: [[64, 58], [65, 76], [66, 94]] }],
      arms: [{ p: [[67, 29], [80, 17], [70, 7]] }, { p: [[53, 29], [50, 44], [50, 56]] }], spots: [[56, 22, 4, 6]] },
    // ---- オガトレ「開脚できるようになるストレッチ」のポーズ ----
    hugKnee: { view: 'side', head: [57, 47], torso: [[50, 89], [55, 57]],
      legs: [{ p: [[50, 89], [74, 91], [98, 91]], back: true }, { p: [[50, 89], [68, 64], [80, 84]], k: 'A' }],
      arms: [{ p: [[55, 61], [70, 70], [78, 66]] }, { p: [[55, 61], [66, 75], [76, 72]], back: true }], spots: [[47, 85, 9, 6]] },
    pigeon: { view: 'side', head: [88, 82], torso: [[52, 82], [79, 80]],
      legs: [{ p: [[52, 82], [30, 90], [8, 92]], back: true }, { p: [[52, 82], [72, 90], [57, 92]], k: 'A' }],
      arms: [{ p: [[76, 80], [86, 92], [102, 92]] }, { p: [[76, 80], [84, 91], [98, 91]], back: true }], spots: [[52, 79, 9, 6]] },
    straddleReach: { view: 'front', head: [92, 72], torso: [[60, 88], [84, 76]],
      legs: [{ p: [[55, 90], [32, 91], [8, 91]], k: 'B' }, { p: [[65, 90], [88, 91], [112, 91]], k: 'A' }],
      arms: [{ p: [[82, 76], [96, 82], [110, 87]] }, { p: [[84, 79], [98, 86], [108, 89]] }], hl: ['A1'] },
    sideBendSeated: { view: 'front', head: [82, 54], torso: [[60, 88], [76, 64]],
      legs: [{ p: [[55, 90], [34, 84], [56, 92]] }, { p: [[65, 90], [88, 91], [112, 91]], k: 'A' }],
      arms: [{ p: [[72, 64], [72, 44], [94, 40]] }, { p: [[78, 68], [92, 80], [102, 89]] }], hl: ['A1'], spots: [[63, 74, 4, 9]] },
    foldSideLeg: { view: 'front', head: [96, 76], torso: [[60, 88], [86, 80]],
      legs: [{ p: [[55, 90], [34, 84], [56, 92]] }, { p: [[65, 90], [88, 91], [112, 91]], k: 'A' }],
      arms: [{ p: [[84, 79], [98, 84], [111, 87]] }, { p: [[86, 82], [100, 87], [110, 89]] }], hl: ['A1'] },
    hipTwist: { view: 'front', head: [60, 40], torso: [[60, 86], [60, 50]],
      legs: [{ p: [[55, 88], [36, 70], [24, 92]], k: 'B' }, { p: [[65, 88], [84, 70], [96, 92]], k: 'A' }],
      arms: [{ p: [[53, 54], [42, 70], [38, 88]] }, { p: [[67, 54], [78, 70], [82, 88]] }],
      arc: [84, 70, 10], spots: [[55, 86, 6, 5], [65, 86, 6, 5]] },
    straddleLean: { view: 'front', head: [60, 54], torso: [[60, 88], [60, 63]],
      legs: [{ p: [[55, 90], [32, 91], [8, 91]], k: 'B' }, { p: [[65, 90], [88, 91], [112, 91]], k: 'A' }],
      arms: [{ p: [[53, 66], [44, 78], [40, 90]] }, { p: [[67, 66], [76, 78], [80, 90]] }], hl: ['A1', 'B1'] },
    // ---- オガトレ「肩甲骨が『超』硬い人向け（基本版12分）」 ----
    trapUpper: { view: 'front', head: [71, 17], torso: [[60, 54], [60, 23]], legs: [{ p: [[56, 56], [55, 75], [54, 94]] }, { p: [[64, 56], [65, 75], [66, 94]] }],
      arms: [{ p: [[53, 27], [55, 42], [63, 50]], back: true }, { p: [[67, 27], [80, 18], [73, 9]] }], spots: [[52, 22, 5, 4]] },
    levator: { view: 'front', head: [68, 22], torso: [[60, 54], [60, 25]], legs: [{ p: [[56, 56], [55, 75], [54, 94]] }, { p: [[64, 56], [65, 75], [66, 94]] }],
      arms: [{ p: [[53, 28], [55, 43], [63, 50]], back: true }, { p: [[67, 28], [80, 22], [72, 14]] }], spots: [[54, 22, 4, 5]] },
    neckFold: { view: 'side', head: [66, 20], torso: [[56, 56], [57, 25]],
      legs: [{ p: [[56, 56], [57, 75], [58, 94]] }, { p: [[56, 56], [55, 75], [54, 94]], back: true }],
      arms: [{ p: [[57, 28], [74, 22], [70, 13]] }, { p: [[57, 28], [72, 24], [68, 15]], back: true }], spots: [[60, 20, 3, 5]] },
    lookUp: { view: 'side', head: [53, 13], torso: [[58, 56], [57, 25]],
      legs: [{ p: [[58, 56], [58, 75], [58, 94]] }, { p: [[58, 56], [57, 75], [56, 94]], back: true }],
      arms: [{ p: [[57, 28], [70, 40], [64, 27]] }, { p: [[57, 28], [68, 41], [62, 28]], back: true }], spots: [[58, 20, 3, 4]] },
    scm: { view: 'front', head: [52, 14], torso: [[60, 54], [60, 24]], legs: [{ p: [[56, 56], [55, 75], [54, 94]] }, { p: [[64, 56], [65, 75], [66, 94]] }],
      arms: [{ p: [[53, 28], [55, 44], [61, 51]], back: true }, { p: [[67, 28], [65, 44], [59, 51]], back: true }], spots: [[64, 20, 2.5, 5]] },
    wRaise: { view: 'front', head: [60, 13], torso: [[60, 54], [60, 23]], legs: [{ p: [[56, 56], [55, 75], [54, 94]] }, { p: [[64, 56], [65, 75], [66, 94]] }],
      arms: [{ p: [[53, 27], [38, 32], [36, 12]] }, { p: [[67, 27], [82, 32], [84, 12]] }], spots: [[54, 32, 3, 7], [66, 32, 3, 7]] },
    tRaise: { view: 'front', head: [60, 13], torso: [[60, 54], [60, 23]], legs: [{ p: [[56, 56], [55, 75], [54, 94]] }, { p: [[64, 56], [65, 75], [66, 94]] }],
      arms: [{ p: [[53, 27], [36, 27], [17, 26]] }, { p: [[67, 27], [84, 27], [103, 26]] }], spots: [[54, 32, 3, 7], [66, 32, 3, 7]] },
    reachUp: { view: 'front', head: [60, 17], torso: [[60, 56], [60, 27]], legs: [{ p: [[56, 56], [55, 75], [54, 94]] }, { p: [[64, 56], [65, 75], [66, 94]] }],
      arms: [{ p: [[54, 30], [52, 14], [57, 3]] }, { p: [[66, 30], [68, 14], [63, 3]] }], spots: [[51, 38, 3, 8], [69, 38, 3, 8]] },
    // ---- オガトレ「朝専用 疲れないカラダを作る10分ストレッチ」 ----
    kneeDropOne: { view: 'side', head: [12, 85], torso: [[20, 87], [52, 87]],
      legs: [{ p: [[52, 87], [70, 66], [86, 93]], back: true }, { p: [[52, 87], [74, 78], [88, 93]], k: 'A' }], arms: [{ p: [[24, 87], [36, 92], [48, 93]] }],
      arc: [74, 74, 9], spots: [[50, 85, 7, 5]] },
    kneeDropBoth: { view: 'side', head: [12, 85], torso: [[20, 87], [52, 87]],
      legs: [{ p: [[52, 87], [72, 76], [88, 93]], back: true }, { p: [[52, 87], [74, 80], [90, 93]], k: 'A' }], arms: [{ p: [[24, 87], [36, 92], [48, 93]] }],
      arc: [72, 72, 10], spots: [[50, 85, 7, 5]] },
    pelvicTilt: { view: 'side', head: [12, 85], torso: [[20, 87], [52, 87]],
      legs: [{ p: [[52, 86], [70, 66], [86, 93]], back: true }, { p: [[52, 86], [69, 67], [84, 93]] }],
      arms: [{ p: [[26, 86], [38, 84], [48, 84]] }], arc: [50, 82, 7], spots: [[48, 85, 8, 5]] },
    sideTwist: { view: 'side', head: [14, 80], torso: [[22, 82], [52, 87]],
      legs: [{ p: [[52, 87], [70, 76], [88, 90]], back: true }, { p: [[52, 87], [70, 74], [87, 88]] }],
      arms: [{ p: [[26, 83], [38, 90], [50, 92]], back: true }, { p: [[26, 83], [22, 68], [12, 60]] }], arc: [22, 66, 10], spots: [[36, 84, 9, 4]] },
    sideShoulder: { view: 'side', head: [14, 80], torso: [[22, 82], [52, 87]],
      legs: [{ p: [[52, 87], [70, 76], [88, 90]], back: true }, { p: [[52, 87], [70, 74], [87, 88]] }],
      arms: [{ p: [[26, 83], [38, 90], [50, 92]], back: true }, { p: [[26, 82], [32, 70], [30, 64]] }], arc: [28, 70, 10], spots: [[28, 80, 5, 4]] },
    proneSwing: { view: 'side', head: [12, 85], torso: [[19, 89], [52, 89]],
      legs: [{ p: [[52, 89], [78, 91], [104, 92]], back: true }, { p: [[52, 89], [76, 90], [78, 66]], k: 'A' }], arms: [{ p: [[22, 88], [14, 92], [6, 92]] }],
      arc: [78, 66, 9], spots: [[50, 86, 7, 4]] },
    proneFrog: { view: 'side', head: [12, 85], torso: [[19, 89], [52, 89]],
      legs: [{ p: [[52, 89], [78, 91], [104, 92]], back: true }, { p: [[52, 89], [46, 78], [70, 80]], k: 'A' }], arms: [{ p: [[22, 88], [14, 92], [6, 92]] }],
      hl: ['A1'], spots: [[52, 86, 6, 4]] },
    catCow: { view: 'side', head: [92, 66], torso: [[48, 64], [80, 62]], legs: [{ p: [[48, 64], [46, 94], [24, 94]] }, { p: [[48, 64], [44, 94], [22, 94]], back: true }], arms: [{ p: [[80, 62], [83, 78], [86, 94]] }, { p: [[80, 62], [82, 78], [84, 94]], back: true }],
      arc: [64, 56, 9], spots: [[64, 61, 14, 3]] },
    catSide: { view: 'side', head: [88, 70], torso: [[48, 64], [80, 63]], legs: [{ p: [[48, 64], [46, 94], [24, 94]] }, { p: [[48, 64], [44, 94], [22, 94]], back: true }], arms: [{ p: [[80, 62], [83, 78], [86, 94]] }, { p: [[80, 62], [82, 78], [84, 94]], back: true }],
      spots: [[62, 66, 10, 4]] },
    latStretch: { view: 'side', head: [82, 87], torso: [[44, 68], [74, 84]],
      legs: [{ p: [[44, 68], [42, 94], [20, 94]] }],
      arms: [{ p: [[72, 83], [91, 90], [110, 91]] }, { p: [[72, 83], [90, 91], [108, 92]], back: true }], spots: [[58, 74, 10, 4]] },
    neckSeated: { view: 'front', head: [57, 40], torso: [[60, 86], [60, 50]],
      legs: [{ p: [[55, 88], [30, 80], [55, 92]], k: 'B' }, { p: [[65, 88], [90, 80], [65, 92]], k: 'A' }],
      arms: [{ p: [[53, 54], [40, 70], [34, 80]] }, { p: [[67, 54], [80, 70], [86, 80]] }], arc: [57, 40, 11], spots: [[60, 47, 3, 3]] },
    seatedW: { view: 'front', head: [60, 38], torso: [[60, 86], [60, 48]],
      legs: [{ p: [[55, 88], [30, 80], [55, 92]], k: 'B' }, { p: [[65, 88], [90, 80], [65, 92]], k: 'A' }],
      arms: [{ p: [[53, 52], [38, 56], [36, 38]] }, { p: [[67, 52], [82, 56], [84, 38]] }], spots: [[54, 58, 3, 6], [66, 58, 3, 6]] },
  };
  // ---- 種目名 → ポーズ・筋肉・コツ ----
  const RULES = [
    // オガトレ「肩甲骨が『超』硬い人向け（基本版12分）」
    [/僧帽筋上部/, 'trapUpper', ['trapUpper'], '片手を背中に回し、頭を真横に倒す。反対の手で頭を軽く引く'],
    [/肩甲挙筋/, 'levator', ['levator'], '片手を背中に回し、斜め前（脇の下をのぞく方向）へ頭を倒す'],
    [/僧帽筋中部/, 'shoulder', ['rhomboid', 'shoulders'], '肘を持って腕を体に引き寄せ、背中を丸めて肩甲骨を開く'],
    [/頭板状筋/, 'neckFold', ['neck'], '頭の後ろで手を組み、あごを引いて頭を前に倒す'],
    [/広頸筋/, 'lookUp', ['neckFront'], '鎖骨を両手で押さえ、口を閉じたまま上を向く'],
    [/胸鎖乳突筋/, 'scm', ['scm'], '手を背中で組み、顔を横に向けてから斜め上を見る'],
    [/Wエクササイズ|深呼吸/, null, ['rhomboid'], '腕をWの形にして、肩甲骨を寄せながら下げる'],
    [/Tエクササイズ/, 'tRaise', ['rhomboid'], '腕を真横に開き、肩甲骨を寄せる'],
    [/仕上げ/, 'reachUp', ['lats', 'shoulders'], '腕を上に伸ばし、体の横を気持ちよく伸ばす'],
    // オガトレ「朝専用 疲れないカラダを作る10分ストレッチ」
    [/骨盤調整（片側）|骨盤調整\(片側\)/, 'kneeDropOne', ['hipflexors', 'glutes'], '仰向けで膝を立て、片膝を内側へ倒す'],
    [/骨盤調整（両側）|骨盤調整\(両側\)/, 'kneeDropBoth', ['obliques', 'lowback'], '両膝をそろえて左右にゆっくり倒す'],
    [/骨盤調整（縦/, 'pelvicTilt', ['lowback'], '仰向けで膝を立て、骨盤を前後にゆらす'],
    [/背骨ひねり/, 'sideTwist', ['obliques', 'lowback'], '横向きで膝を固定し、上半身をしっかりひねる'],
    [/肩甲骨ほぐし/, 'sideShoulder', ['rhomboid', 'shoulders'], '横向きのまま、上の肩を大きく回す'],
    [/仙骨調整/, 'proneSwing', ['glutes', 'lowback'], 'うつ伏せで膝を曲げ、すねを左右にゆらす'],
    [/股関節の調整/, 'proneFrog', ['adductors', 'hipflexors'], 'うつ伏せのまま、膝を横から前へ引き寄せる'],
    [/前後屈/, 'catCow', ['spine'], '四つ這いで背中を丸める・反らすをくり返す'],
    [/側屈/, 'catSide', ['obliques', 'spine'], '四つ這いで背骨を横に曲げ、お尻をのぞく'],
    [/広背筋/, 'latStretch', ['lats'], '正座から手を前に伸ばし、胸を床に近づける'],
    [/首まわり/, 'neckSeated', ['neck', 'scm'], 'あぐらで、首をゆっくり左右・上下に動かす'],
    // オガトレ「開脚できるようになるストレッチ」（動画と同じ順番・ポーズ）
    [/お尻①/, 'hugKnee', ['glutes'], 'すねを胸に抱き寄せ、背すじを伸ばす'],
    [/お尻②/, 'pigeon', ['glutes'], '前脚のすねを横に置き、上体を前に倒す。足の位置で伸び具合を調整'],
    [/もも裏①/, 'hamOne', ['hamstrings'], '片脚を伸ばし、背すじを伸ばしたままつま先へ倒す'],
    [/もも裏②/, 'straddleReach', ['hamstrings', 'adductors'], '脚を開き、片脚のつま先の方へ上体を倒す'],
    [/もも裏③/, 'hamBoth', ['hamstrings'], '両脚をそろえて伸ばし、骨盤から前に倒す'],
    [/内もも①/, 'sideBendSeated', ['adductors', 'obliques'], '片脚を横に伸ばし、腕を頭の上から遠くへ伸ばして体を横に倒す'],
    [/内もも②/, 'foldSideLeg', ['adductors', 'hamstrings'], '横に伸ばした脚の方を向き、足先をつかんで前へ。キツい時は膝を曲げてOK'],
    [/内もも③|合せき/, 'butterfly', ['adductors'], '足裏を合わせ、膝を床の方へ押し下げる'],
    [/股関節ひねり/, 'hipTwist', ['hipflexors', 'glutes'], '膝を立てて座り、膝を内側・外側へ交互に倒す'],
    [/開脚①/, 'straddle', ['adductors', 'hamstrings'], '脚を開いて前に手をつき、骨盤を立てる'],
    [/開脚②/, 'straddleLean', ['adductors', 'hamstrings'], '骨盤を立てたまま、おへそから前へ倒す'],
    [/開脚③/, 'straddleFold', ['adductors', 'hamstrings'], 'さらに深く前へ。お尻がつまる感じがしたら少し戻る'],
    [/太もも前|大腿四頭/, 'quad', ['quads'], 'かかとをお尻へ。膝は真下に向け、腰を反らさない'],
    [/アキレス/, 'achilles', ['calves'], '後ろ足の膝を軽く曲げ、かかとは床につけたまま'],
    [/ふくらはぎ/, 'calf', ['calves'], '後ろ足のかかとを床につけ、膝をまっすぐ伸ばす'],
    [/お尻|大臀/, 'glute', ['glutes'], '足首を反対の膝にのせ、胸をすねに近づける'],
    [/内もも|内転筋|あぐら|合せき/, 'butterfly', ['adductors'], '足裏を合わせて膝を床へ。背すじは伸ばしたまま'],
    [/股関節まわし|股関節回し/, 'hipCircle', ['hipflexors', 'glutes'], '膝で大きな円をかく。股関節から動かす'],
    [/開脚/, 'straddle', ['adductors', 'hamstrings'], '脚を開いて骨盤を立てる。膝のお皿は上向き'],
    [/もも裏|ハム/, null, ['hamstrings'], '背すじを伸ばしたまま、おへそを太ももに近づける'],
    [/体側/, 'sideBend', ['obliques'], '腕を上げて真横に倒す。体が前に倒れないように'],
    [/二の腕|上腕三頭|肩甲骨/, 'triceps', ['triceps'], '肘を頭の後ろへ。反対の手で肘を引く'],
    [/肩/, 'shoulder', ['shoulders'], '腕を胸の前に引き寄せ、肩はすくめない'],
    [/手首|前腕/, 'wrist', ['forearms'], '腕を前に伸ばし、指先を手前に引く'],
    [/背中|腰/, 'childPose', ['lowback'], 'お尻をかかとへ、手は遠くへ伸ばす'],
    [/首/, 'neck', ['neck'], '頭を横に倒し、反対の肩を下げる'],
  ];
  function figFor(name) {
    name = String(name || '');
    for (let [re, pose, muscles, tip] of RULES) {
      if (!re.test(name)) continue;
      if (pose === null && /W|深呼吸/.test(name)) pose = /深呼吸/.test(name) ? 'seatedW' : 'wRaise';
      const side = /[（(]右[)）]/.test(name) ? 'R' : /[（(]左[)）]/.test(name) ? 'L' : null;
      const p = pose || (side ? 'hamOne' : 'hamBoth');
      return { pose: p, muscles, tip, side };
    }
    return null;
  }

  // ---- 棒人間 ----
  const pts = a => a.map(p => p.join(',')).join(' ');
  function pictogram(poseKey, side) {
    const p = P[poseKey];
    if (!p) return '';
    const hl = new Set(p.hl || []);
    let s = '';
    if (p.wall) s += `<line x1="${p.wall}" y1="10" x2="${p.wall}" y2="94" stroke="#cfcfcf" stroke-width="3"/>`;
    s += `<line x1="4" y1="95.5" x2="116" y2="95.5" stroke="#d9d9d9" stroke-width="3" stroke-linecap="round"/>`;
    (p.spots || []).forEach(([x, y, rx, ry]) => { s += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${RED}" opacity=".35"/>`; });
    const limb = (l, isBack) => {
      const c = isBack ? '#b9b9b9' : '#3c3c3c';
      let out = `<polyline points="${pts(l.p)}" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
      if (l.k) l.p.slice(0, 3).forEach((q, i) => {
        if (i < 2 && hl.has(l.k + (i + 1))) out += `<line x1="${q[0]}" y1="${q[1]}" x2="${l.p[i + 1][0]}" y2="${l.p[i + 1][1]}" stroke="${RED}" stroke-width="7" stroke-linecap="round" opacity="${isBack ? .6 : 1}"/>`;
      });
      return out;
    };
    const all = [...p.legs.map(l => ({ l, back: !!l.back })), ...p.arms.map(l => ({ l, back: !!l.back }))];
    all.filter(x => x.back).forEach(x => { s += limb(x.l, true); });
    s += `<line x1="${p.torso[0][0]}" y1="${p.torso[0][1]}" x2="${p.torso[1][0]}" y2="${p.torso[1][1]}" stroke="#3c3c3c" stroke-width="9" stroke-linecap="round"/>`;
    s += `<circle cx="${p.head[0]}" cy="${p.head[1]}" r="7.5" fill="#3c3c3c"/>`;
    all.filter(x => !x.back).forEach(x => { s += limb(x.l, false); });
    if (p.arc) { const [x, y, r] = p.arc; s += `<path d="M${x - r} ${y} A${r} ${r} 0 1 1 ${x} ${y + r}" fill="none" stroke="${RED}" stroke-width="2.5" stroke-dasharray="4 3"/><path d="M${x - 4} ${y + r - 4} L${x} ${y + r} L${x - 4} ${y + r + 4}" fill="none" stroke="${RED}" stroke-width="2.5"/>`; }
    // 図は体の左側を伸ばす向きで描いてあるので、右側の種目は左右反転
    const flip = side === 'R';
    return `<svg class="fig-pict" viewBox="0 0 120 100" aria-hidden="true">${flip ? `<g transform="translate(120 0) scale(-1 1)">${s}</g>` : s}</svg>`;
  }

  // ---- 筋肉マップ（前・後ろ） ----
  // 位置は 40x92 の人型に対して。前面図は向かって左が体の右側、背面図は向かって左が体の左側
  const M = {
    quads:      { face: 'f', r: [[14, 58, 4.2, 11]] },
    adductors:  { face: 'f', r: [[18.2, 57, 2.4, 9]] },
    hipflexors: { face: 'f', r: [[16, 45, 3.2, 3.5]] },
    obliques:   { face: 'f', r: [[13.5, 33, 2.6, 6]] },
    shoulders:  { face: 'f', r: [[9.5, 18.5, 3.4, 3.2]] },
    forearms:   { face: 'f', r: [[5.5, 37, 2.2, 6]] },
    neck:       { face: 'b', r: [[17, 12.5, 2.6, 3]] },
    triceps:    { face: 'b', r: [[7.3, 26, 2.4, 6]] },
    lowback:    { face: 'b', r: [[17.5, 34, 2.6, 5]] },
    glutes:     { face: 'b', r: [[16, 45.5, 4.2, 4.6]] },
    hamstrings: { face: 'b', r: [[15, 59, 3.8, 9.5]] },
    calves:     { face: 'b', r: [[15, 76, 3.2, 7]] },
    trapUpper:  { face: 'b', r: [[14, 16, 3.4, 2.4]] },
    levator:    { face: 'b', r: [[16.5, 14, 1.8, 3.2]] },
    rhomboid:   { face: 'b', r: [[16.5, 24, 2.4, 4.5]] },
    lats:       { face: 'b', r: [[13, 31, 2.6, 6.5]] },
    spine:      { face: 'b', r: [[20, 30, 1.6, 13]] },
    neckFront:  { face: 'f', r: [[20, 13, 3, 2.2]] },
    scm:        { face: 'f', r: [[18, 12.5, 1.4, 3.2]] },
  };
  function body(x0, label) {
    const g = '#e6e6e6';
    return `<g transform="translate(${x0} 0)">
      <circle cx="20" cy="7" r="5.5" fill="${g}"/>
      <rect x="11" y="14" width="18" height="34" rx="6" fill="${g}"/>
      <rect x="4.5" y="15" width="6" height="30" rx="3" fill="${g}"/><rect x="29.5" y="15" width="6" height="30" rx="3" fill="${g}"/>
      <rect x="11" y="44" width="8.4" height="44" rx="4" fill="${g}"/><rect x="20.6" y="44" width="8.4" height="44" rx="4" fill="${g}"/>
      <text x="20" y="100" text-anchor="middle" font-size="8" font-weight="800" fill="#999">${label}</text></g>`;
  }
  function muscleMap(muscles, side) {
    let s = body(0, '前') + body(46, '後ろ');
    muscles.forEach(k => {
      const m = M[k];
      if (!m) return;
      // 体の右＝前面図では向かって左、背面図では向かって右
      const bodyRight = { f: 'left', b: 'right' }[m.face];
      const which = side === 'R' ? [bodyRight] : side === 'L' ? [bodyRight === 'left' ? 'right' : 'left'] : ['left', 'right'];
      const x0 = m.face === 'f' ? 0 : 46;
      m.r.forEach(([x, y, rx, ry]) => which.forEach(w => {
        const cx = w === 'left' ? x : 40 - x;
        s += `<ellipse cx="${x0 + cx}" cy="${y}" rx="${rx}" ry="${ry}" fill="${RED}"/>`;
      }));
    });
    return `<svg class="fig-map" viewBox="0 0 86 104" aria-hidden="true">${s}</svg>`;
  }
  const NAMES = { quads: '太もも前', adductors: '内もも', hipflexors: '股関節の前', obliques: 'わき腹', shoulders: '肩', forearms: '前腕', neck: '首', triceps: '二の腕', lowback: '腰', glutes: 'お尻', hamstrings: 'もも裏', calves: 'ふくらはぎ', trapUpper: '首〜肩の上（僧帽筋上部）', levator: '首の後ろ斜め（肩甲挙筋）', rhomboid: '肩甲骨の間', lats: '背中の横（広背筋）', spine: '背骨まわり', neckFront: '首の前（広頸筋）', scm: '首の横（胸鎖乳突筋）' };

  // 大きい図（再生画面）／小さい図（リストのサムネイル）
  window.figHtml = (name, small) => {
    const f = figFor(name);
    if (!f) return '';
    if (small) return `<span class="fig-thumb">${pictogram(f.pose, f.side)}</span>`;
    const sideTxt = f.side === 'R' ? '（右）' : f.side === 'L' ? '（左）' : '';
    return `<div class="fig">
      <div class="fig-row">${pictogram(f.pose, f.side)}${muscleMap(f.muscles, f.side)}</div>
      <div class="fig-cap"><b>意識する筋肉：${f.muscles.map(k => NAMES[k]).join('・')}${sideTxt}</b><span>${f.tip}</span></div></div>`;
  };
  window.figFor = figFor;
})();
