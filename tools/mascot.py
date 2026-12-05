# コソ練キャラ（LION BADMINTON CLUB のライオン）のポーズ違いを SVG で描く
import math, random
G, GD, INK, PINK, Y = '#2f9e44', '#1e6b2c', '#1e5a28', '#f4a3a8', '#f5c400'
def mane(cx, cy, seed=3):
    random.seed(seed); pts=[]; n=18
    for i in range(n*2):
        a = -math.pi/2 + i*math.pi/n
        r = (64 if i%2==0 else 50) + random.uniform(-4,4)
        pts.append((cx+r*math.cos(a)*1.05, cy+r*math.sin(a)))
    d = 'M' + ' Q'.join(f'{pts[i][0]:.1f} {pts[i][1]:.1f} {(pts[i][0]+pts[(i+1)%len(pts)][0])/2:.1f} {(pts[i][1]+pts[(i+1)%len(pts)][1])/2:.1f}' for i in range(len(pts))) + 'Z'
    return f'<path d="{d}" fill="{G}" stroke="{GD}" stroke-width="3" stroke-linejoin="round"/>'
def eye(x, y, kind, side):
    if kind=='open': return f'<ellipse cx="{x}" cy="{y}" rx="5" ry="7" fill="{INK}"/><circle cx="{x+1.5}" cy="{y-2.5}" r="1.8" fill="#fff"/>'
    if kind=='wink': return f'<path d="M{x-7} {y+2} q7 -9 14 0" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>'
    if kind=='happy': return f'<path d="M{x-7} {y+3} q7 -10 14 0" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>'
    if kind=='closed': return f'<path d="M{x-7} {y} q7 7 14 0" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>'
    if kind=='teary': return f'<ellipse cx="{x}" cy="{y}" rx="7" ry="9" fill="{INK}"/><circle cx="{x+2}" cy="{y-3}" r="3" fill="#fff"/><circle cx="{x-2.5}" cy="{y+3}" r="1.5" fill="#fff"/><path d="M{x-6} {y+10} q-2 8 2 10" fill="#8fd3ff" stroke="#5bb8f0" stroke-width="1.5"/>' if side=='L' else f'<ellipse cx="{x}" cy="{y}" rx="7" ry="9" fill="{INK}"/><circle cx="{x+2}" cy="{y-3}" r="3" fill="#fff"/><circle cx="{x-2.5}" cy="{y+3}" r="1.5" fill="#fff"/>'
    if kind=='fierce': return f'<ellipse cx="{x}" cy="{y+1}" rx="5" ry="6" fill="{INK}"/><path d="M{x-8} {y-9} l16 {5 if side=="L" else -5}" stroke="{INK}" stroke-width="3.5" stroke-linecap="round" transform="scale(1)"/>'
def mouth(kind, cy):
    w = f'<path d="M92 {cy} q8 7 8 -1 q0 8 8 1" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'
    if kind=='tongue': return w + f'<path d="M96 {cy+3} q4 12 8 0 z" fill="{PINK}" stroke="{INK}" stroke-width="2"/>'
    if kind=='open': return f'<path d="M90 {cy-1} q10 16 20 0 z" fill="#b8323b" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/><path d="M95 {cy+6} q5 4 10 0" fill="{PINK}"/>'
    if kind=='frown': return f'<path d="M93 {cy+5} q7 -6 14 0" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'
    if kind=='sleep': return f'<ellipse cx="100" cy="{cy+3}" rx="4" ry="3" fill="{INK}"/>'
    return w
def head(cx=100, cy=78, eyes=('open','wink'), m='tongue', tilt=0, cheeks=True, sc=0.82):
    s = f'<g transform="rotate({tilt} {cx} {cy}) translate({cx} {cy}) scale({sc}) translate({-cx} {-cy})">' + mane(cx, cy)
    s += f'<circle cx="{cx-34}" cy="{cy-30}" r="11" fill="#fff" stroke="{GD}" stroke-width="3"/><circle cx="{cx+34}" cy="{cy-30}" r="11" fill="#fff" stroke="{GD}" stroke-width="3"/>'
    s += f'<ellipse cx="{cx}" cy="{cy+4}" rx="45" ry="40" fill="#fff" stroke="{GD}" stroke-width="3.5"/>'
    s += eye(cx-17, cy-2, eyes[0], 'L') + eye(cx+17, cy-2, eyes[1], 'R')
    if cheeks: s += f'<ellipse cx="{cx-30}" cy="{cy+14}" rx="6" ry="3.5" fill="{PINK}" opacity=".7"/><ellipse cx="{cx+30}" cy="{cy+14}" rx="6" ry="3.5" fill="{PINK}" opacity=".7"/>'
    s += f'<path d="M{cx-6} {cy+9} h12 q0 6 -6 8 q-6 -2 -6 -8z" fill="{INK}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>'
    s += f'<g transform="translate({cx-100} {cy-78})">{mouth(m, cy+20 - (cy-78))}</g>'
    for dx in (-1,1):
        s += f'<path d="M{cx+dx*22} {cy+15} l{dx*16} -3 M{cx+dx*22} {cy+20} l{dx*16} 1" stroke="{GD}" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>'
    return s + '</g>'
def body(cx=100, cy=152):
    return (f'<path d="M{cx+30} {cy+18} q28 4 26 -18 q-1 -8 -8 -6" fill="none" stroke="{GD}" stroke-width="4" stroke-linecap="round"/><circle cx="{cx+49}" cy="{cy-7}" r="6" fill="{G}" stroke="{GD}" stroke-width="2"/>'
            f'<ellipse cx="{cx}" cy="{cy}" rx="36" ry="32" fill="#fff" stroke="{GD}" stroke-width="3.5"/><ellipse cx="{cx}" cy="{cy+6}" rx="20" ry="17" fill="#f3f7f1"/>'
            f'<ellipse cx="{cx-18}" cy="{cy+30}" rx="13" ry="8" fill="#fff" stroke="{GD}" stroke-width="3"/><ellipse cx="{cx+18}" cy="{cy+30}" rx="13" ry="8" fill="#fff" stroke="{GD}" stroke-width="3"/>')
def arm(x1, y1, x2, y2):
    return f'<path d="M{x1} {y1} L{x2} {y2}" stroke="{GD}" stroke-width="20" stroke-linecap="round"/><path d="M{x1} {y1} L{x2} {y2}" stroke="#fff" stroke-width="13" stroke-linecap="round"/><circle cx="{x2}" cy="{y2}" r="9" fill="#fff" stroke="{GD}" stroke-width="3"/>'
def racket(x, y, ang):
    return (f'<g transform="translate({x} {y}) rotate({ang})"><rect x="-3" y="-4" width="6" height="34" rx="3" fill="{GD}"/>'
            f'<ellipse cx="0" cy="-30" rx="17" ry="22" fill="#fff" stroke="{GD}" stroke-width="4"/>'
            + ''.join(f'<path d="M{-15+i*6} -46 v32" stroke="{G}" stroke-width="1.3"/>' for i in range(6))
            + ''.join(f'<path d="M-16 {-44+i*6} h32" stroke="{G}" stroke-width="1.3"/>' for i in range(6)) + '</g>')
def shuttle(x, y, ang):
    return f'<g transform="translate({x} {y}) rotate({ang})"><path d="M-9 -14 L9 -14 L5 4 L-5 4 Z" fill="#fff" stroke="{GD}" stroke-width="2.5" stroke-linejoin="round"/><path d="M-3 -14 l-1 18 M3 -14 l1 18" stroke="{GD}" stroke-width="1.4"/><circle cx="0" cy="8" r="6" fill="{G}" stroke="{GD}" stroke-width="2"/></g>'
def spark(x, y, s=1):
    return f'<g transform="translate({x} {y}) scale({s})" stroke="{Y}" stroke-width="5" stroke-linecap="round"><path d="M0 0 l-10 -8"/><path d="M4 10 l-14 2"/><path d="M8 -6 l-4 -12"/></g>'
POSES = {
  # 今日やった：両手バンザイ＋ラケット
  'cheer': lambda: spark(26, 52) + body() + racket(160, 90, 20) + head(cy=84, eyes=('open','wink'), m='tongue') + arm(72, 138, 36, 96) + arm(128, 138, 164, 96),
  # スマッシュ（気合い）
  'smash': lambda: body() + arm(72, 140, 56, 166) + racket(160, 72, 35) + head(cy=84, eyes=('fierce','fierce'), m='open') + arm(128, 134, 158, 86) + shuttle(26, 30, -40) + f'<path d="M38 46 l14 10 M30 56 l16 6" stroke="{Y}" stroke-width="4" stroke-linecap="round"/>',
  # ストレッチ（伸び）
  'stretch': lambda: body() + arm(80, 134, 42, 28) + arm(120, 134, 158, 28) + head(cy=92, eyes=('happy','happy'), m='w') + f'<path d="M30 80 q-8 10 0 20 M170 80 q8 10 0 20" fill="none" stroke="{Y}" stroke-width="4" stroke-linecap="round"/>',
  # まだやってない：おねだり
  'worried': lambda: body() + head(cy=82, eyes=('teary','teary'), m='frown', tilt=-6) + arm(72, 142, 92, 128) + arm(128, 142, 108, 128) + f'<path d="M150 40 q6 10 0 14 q-6 -4 0 -14z" fill="#8fd3ff" stroke="#5bb8f0" stroke-width="2"/>',
  # 連続が途切れた：おやすみ（ロゴのように枠からのぞく）
  'sleep': lambda: f'<rect x="20" y="132" width="160" height="14" rx="7" fill="{G}" stroke="{GD}" stroke-width="3"/>' + head(cy=92, eyes=('closed','closed'), m='sleep', tilt=8) + f'<circle cx="70" cy="136" r="11" fill="#fff" stroke="{GD}" stroke-width="3"/><circle cx="130" cy="136" r="11" fill="#fff" stroke="{GD}" stroke-width="3"/>' + f'<g fill="{GD}" font-family="Arial Rounded MT Bold,Arial,sans-serif" font-weight="900"><text x="150" y="44" font-size="20">Z</text><text x="166" y="28" font-size="14">z</text><text x="176" y="16" font-size="10">z</text></g>',
}
for k, f in POSES.items():
    open(f'public/mascot/{k}.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">{f()}</svg>')
print('ok', list(POSES))
