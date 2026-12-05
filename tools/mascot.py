# コソ練ライオン（LION BADMINTON CLUB）のポーズ・表情バリエーションを SVG で描く。
# 体は「緑のふち取りレイヤー → 白の塗りレイヤー」の2回描きで、腕・胴・足をひと続きのシルエットにしている
import math, random, json
G, GD, INK, PINK, Y, CREAM = '#2f9e44', '#1e6b2c', '#1e5a28', '#f4a3a8', '#f5c400', '#f3f8f0'
OUT = 4.2   # ふち取りの太さ

def mane(cx, cy, seed=3, spiky=1.0):
    random.seed(seed); pts = []; n = 18
    for i in range(n * 2):
        a = -math.pi / 2 + i * math.pi / n
        r = ((64 + 6 * spiky) if i % 2 == 0 else 50) + random.uniform(-4, 4)
        if i % 2 == 0 and abs(math.sin(a) + 1) < .6: r += 6 * spiky        # 頭のてっぺんは毛先を長く
        pts.append((cx + r * math.cos(a) * 1.05, cy + r * math.sin(a)))
    d = 'M' + ' Q'.join(f'{pts[i][0]:.1f} {pts[i][1]:.1f} {(pts[i][0]+pts[(i+1)%len(pts)][0])/2:.1f} {(pts[i][1]+pts[(i+1)%len(pts)][1])/2:.1f}' for i in range(len(pts))) + 'Z'
    return f'<path d="{d}" fill="{G}" stroke="{GD}" stroke-width="3" stroke-linejoin="round"/>'

# ---- 目 ----
def eye(x, y, kind, side):
    L = side == 'L'
    s = lambda d, w=4: f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
    if kind == 'open': return f'<ellipse cx="{x}" cy="{y}" rx="5.5" ry="7.5" fill="{INK}"/><circle cx="{x+1.8}" cy="{y-2.8}" r="2" fill="#fff"/>'
    if kind == 'big': return f'<ellipse cx="{x}" cy="{y}" rx="7.5" ry="9.5" fill="{INK}"/><circle cx="{x+2.5}" cy="{y-3.5}" r="3.2" fill="#fff"/><circle cx="{x-2.5}" cy="{y+3.5}" r="1.4" fill="#fff"/>'
    if kind == 'wink': return s(f'M{x-7} {y+2} q7 -9 14 0')
    if kind == 'happy': return s(f'M{x-7} {y+3} q7 -11 14 0')
    if kind == 'closed': return s(f'M{x-7} {y} q7 7 14 0')
    if kind == 'sleepy': return s(f'M{x-7} {y} h14', 3.5) + f'<path d="M{x-6} {y} q6 6 12 0z" fill="{INK}"/>'
    if kind == 'teary': return eye(x, y, 'big', side) + (f'<path d="M{x-5} {y+9} q-4 9 1 12 q5 -3 -1 -12z" fill="#8fd3ff" stroke="#4aa8e8" stroke-width="1.5"/>' if L else '')
    if kind == 'cry': return s(f'M{x-7} {y+3} q7 -8 14 0') + f'<path d="M{x-3} {y+5} q-3 16 -1 26" fill="none" stroke="#6cc4ff" stroke-width="5" stroke-linecap="round" opacity=".9"/>'
    if kind == 'fierce': return f'<ellipse cx="{x}" cy="{y+2}" rx="5" ry="6" fill="{INK}"/>' + s(f'M{x-8} {y-8} L{x+8} {y-4}' if L else f'M{x-8} {y-4} L{x+8} {y-8}', 3.5)
    if kind == 'star': return f'<path d="M{x} {y-9} L{x+2.6} {y-2.6} L{x+9} {y-2.3} L{x+4} {y+2} L{x+5.6} {y+8.5} L{x} {y+4.6} L{x-5.6} {y+8.5} L{x-4} {y+2} L{x-9} {y-2.3} L{x-2.6} {y-2.6}Z" fill="{Y}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>'
    if kind == 'heart': return f'<path d="M{x} {y+7} C{x-12} {y-1} {x-7} {y-11} {x} {y-4} C{x+7} {y-11} {x+12} {y-1} {x} {y+7}Z" fill="#e8364a" stroke="{INK}" stroke-width="1.8"/>'
    if kind == 'dizzy': return s(f'M{x} {y} m-1 0 a2 2 0 1 1 3 1 a4 4 0 1 1 -6 -3 a6 6 0 1 1 9 5', 2.6)
    if kind == 'surprise': return f'<circle cx="{x}" cy="{y}" r="8" fill="#fff" stroke="{INK}" stroke-width="3"/><circle cx="{x}" cy="{y}" r="3" fill="{INK}"/>'
    if kind == 'look': return f'<ellipse cx="{x+3}" cy="{y-2}" rx="5" ry="7" fill="{INK}"/><circle cx="{x+4.5}" cy="{y-4.5}" r="1.8" fill="#fff"/>'
    if kind == 'angry': return f'<ellipse cx="{x}" cy="{y+2}" rx="5" ry="5" fill="{INK}"/>' + s(f'M{x-9} {y-9} L{x+7} {y-3}' if L else f'M{x-7} {y-3} L{x+9} {y-9}', 4)
    if kind == 'determined': return f'<ellipse cx="{x}" cy="{y+1}" rx="5" ry="6.5" fill="{INK}"/><circle cx="{x+1.5}" cy="{y-2}" r="1.8" fill="#fff"/>' + s(f'M{x-8} {y-10} q8 -3 15 1' if L else f'M{x-7} {y-9} q7 -4 15 -1', 3.2)

# ---- 口 ----
def mouth(kind, cy):
    w = f'<path d="M91 {cy} q9 8 9 -1 q0 9 9 1" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'
    if kind == 'w': return w
    if kind == 'tongue': return w + f'<path d="M95.5 {cy+3} q4.5 13 9 0 z" fill="{PINK}" stroke="{INK}" stroke-width="2"/>'
    if kind == 'open': return f'<path d="M89 {cy-1} q11 18 22 0 z" fill="#b8323b" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/><path d="M94 {cy+7} q6 5 12 0" fill="{PINK}"/>'
    if kind == 'grin': return f'<path d="M88 {cy-1} q12 16 24 0 z" fill="#fff" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/><path d="M90 {cy+2} h20" stroke="{INK}" stroke-width="1.5"/>'
    if kind == 'frown': return f'<path d="M93 {cy+6} q7 -7 14 0" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'
    if kind == 'wavy': return f'<path d="M90 {cy+3} q3 -4 6 0 t6 0 t6 0 t6 0" fill="none" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>'
    if kind == 'o': return f'<ellipse cx="100" cy="{cy+4}" rx="5" ry="6.5" fill="#b8323b" stroke="{INK}" stroke-width="2.6"/>'
    if kind == 'sleep': return f'<ellipse cx="100" cy="{cy+3}" rx="4" ry="3" fill="{INK}"/>'
    if kind == 'pout': return f'<path d="M95 {cy+4} q5 -5 10 0" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'
    if kind == 'puff': return f'<path d="M96 {cy+3} h8" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'
    if kind == 'smile': return f'<path d="M91 {cy+1} q9 9 18 0" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/>'
    if kind == 'huff': return f'<path d="M92 {cy+1} q8 10 16 0 z" fill="#b8323b" stroke="{INK}" stroke-width="2.6" stroke-linejoin="round"/>'
    return w

def head(cx=100, cy=80, eyes=('open', 'open'), m='w', tilt=0, sc=0.76, blush=.7, puff=False, brow=None):
    s = f'<g transform="rotate({tilt} {cx} {cy}) translate({cx} {cy}) scale({sc}) translate({-cx} {-cy})">' + mane(cx, cy)
    for dx in (-34, 34):
        s += f'<circle cx="{cx+dx}" cy="{cy-30}" r="11" fill="#fff" stroke="{GD}" stroke-width="3"/><circle cx="{cx+dx}" cy="{cy-30}" r="5" fill="{PINK}" opacity=".55"/>'
    rx = 49 if puff else 45
    s += f'<ellipse cx="{cx}" cy="{cy+4}" rx="{rx}" ry="40" fill="#fff" stroke="{GD}" stroke-width="3.5"/>'
    s += f'<ellipse cx="{cx}" cy="{cy+20}" rx="22" ry="13" fill="{CREAM}"/>'      # 口まわりのふくらみ
    s += eye(cx-17, cy-2, eyes[0], 'L') + eye(cx+17, cy-2, eyes[1], 'R')
    if blush: s += f'<ellipse cx="{cx-31}" cy="{cy+14}" rx="7" ry="4" fill="{PINK}" opacity="{blush}"/><ellipse cx="{cx+31}" cy="{cy+14}" rx="7" ry="4" fill="{PINK}" opacity="{blush}"/>'
    s += f'<path d="M{cx-7} {cy+9} q7 -3 14 0 q-1 6 -7 9 q-6 -3 -7 -9z" fill="{INK}"/><ellipse cx="{cx-2}" cy="{cy+11}" rx="2.5" ry="1.4" fill="#fff" opacity=".5"/>'
    s += f'<g transform="translate({cx-100} 0)">{mouth(m, cy+19)}</g>'
    for dx in (-1, 1):
        s += f'<path d="M{cx+dx*24} {cy+15} q{dx*8} -3 {dx*16} -4 M{cx+dx*24} {cy+20} q{dx*8} 0 {dx*16} 2" fill="none" stroke="{GD}" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>'
    if brow: s += brow
    return s + '</g>'

# ---- 体（ふち→塗り の2回描き）----
class Body:
    def __init__(s): s.parts = []         # (kind, args)
    def torso(s, cx=100, cy=150, w=34, h=30, lean=0):
        d = (f'M{cx-w} {cy+h*.35} C{cx-w-2} {cy-h*.6} {cx-w*.55+lean} {cy-h} {cx+lean} {cy-h} '
             f'C{cx+w*.55+lean} {cy-h} {cx+w+2} {cy-h*.6} {cx+w} {cy+h*.35} C{cx+w*.8} {cy+h*1.05} {cx-w*.8} {cy+h*1.05} {cx-w} {cy+h*.35}Z')
        s.parts.append(('path', d)); s.belly = (cx + lean * .3, cy + 6, w * .55, h * .55); return s
    def limb(s, x1, y1, cx, cy, x2, y2, w=14, paw=9.5):
        s.parts.append(('limb', (f'M{x1} {y1} Q{cx} {cy} {x2} {y2}', w))); s.parts.append(('circle', (x2, y2, paw))); return s
    def foot(s, x, y, rx=13, ry=8, rot=0):
        s.parts.append(('ellipse', (x, y, rx, ry, rot))); return s
    def tail(s, x1, y1, cx, cy, x2, y2):
        s.tailp = (f'M{x1} {y1} Q{cx} {cy} {x2} {y2}', x2, y2); return s
    def svg(s):
        out = ''
        if getattr(s, 'tailp', None):
            d, x, y = s.tailp
            out += f'<path d="{d}" fill="none" stroke="{GD}" stroke-width="5" stroke-linecap="round"/><path d="M{x} {y} m-7 -2 q4 -10 10 -6 q8 2 4 10 q-6 6 -14 -4z" fill="{G}" stroke="{GD}" stroke-width="2.2"/>'
        def layer(stroke):
            o = ''
            for k, a in s.parts:
                if k == 'path': o += f'<path d="{a}" fill="#fff" stroke="{GD if stroke else "#fff"}" stroke-width="{OUT*2 if stroke else 0}" stroke-linejoin="round"/>'
                if k == 'limb': o += f'<path d="{a[0]}" fill="none" stroke="{GD if stroke else "#fff"}" stroke-width="{a[1] + (OUT*2 if stroke else 0)}" stroke-linecap="round"/>'
                if k == 'circle': o += f'<circle cx="{a[0]}" cy="{a[1]}" r="{a[2] + (OUT if stroke else 0)}" fill="{GD if stroke else "#fff"}"/>'
                if k == 'ellipse': o += f'<ellipse cx="{a[0]}" cy="{a[1]}" rx="{a[2] + (OUT if stroke else 0)}" ry="{a[3] + (OUT if stroke else 0)}" transform="rotate({a[4]} {a[0]} {a[1]})" fill="{GD if stroke else "#fff"}"/>'
            return o
        out += layer(True) + layer(False)
        if getattr(s, 'belly', None):
            x, y, rx, ry = s.belly; out += f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{CREAM}"/>'
        for k, a in s.parts:       # 肉球の指線
            if k == 'circle': out += f'<path d="M{a[0]-3} {a[1]-1} v3 M{a[0]+3} {a[1]-1} v3" stroke="{GD}" stroke-width="1.4" stroke-linecap="round" opacity=".55"/>'
        return out

def std(lean=0, tail=True, feet=True):
    b = Body().torso(lean=lean)
    if feet: b.foot(82, 180).foot(118, 180)
    if tail: b.tail(130, 168, 162, 172, 158, 142)
    return b

# ---- 小物 ----
def racket(x, y, ang, sc=1):
    return (f'<g transform="translate({x} {y}) rotate({ang}) scale({sc})"><rect x="-3.5" y="-6" width="7" height="34" rx="3.5" fill="{GD}"/><rect x="-4.5" y="14" width="9" height="16" rx="3" fill="{G}"/>'
            f'<ellipse cx="0" cy="-30" rx="17" ry="22" fill="#fff" stroke="{GD}" stroke-width="4"/>'
            + ''.join(f'<path d="M{-15+i*6} -47 v34" stroke="{G}" stroke-width="1.3"/>' for i in range(6))
            + ''.join(f'<path d="M-16 {-45+i*6} h32" stroke="{G}" stroke-width="1.3"/>' for i in range(6)) + '</g>')
def shuttle(x, y, ang, sc=1):
    return f'<g transform="translate({x} {y}) rotate({ang}) scale({sc})"><path d="M-10 -15 L10 -15 L5 4 L-5 4 Z" fill="#fff" stroke="{GD}" stroke-width="2.5" stroke-linejoin="round"/><path d="M-3.5 -15 l-1 19 M3.5 -15 l1 19" stroke="{GD}" stroke-width="1.4"/><path d="M-6 -15 h12" stroke="{G}" stroke-width="3"/><circle cx="0" cy="8" r="6" fill="{G}" stroke="{GD}" stroke-width="2"/></g>'
def spark(x, y, s=1, c=Y):
    return f'<g transform="translate({x} {y}) scale({s})" stroke="{c}" stroke-width="5" stroke-linecap="round"><path d="M0 0 l-10 -8"/><path d="M4 10 l-14 2"/><path d="M8 -6 l-4 -12"/></g>'
def star(x, y, r=7, c=Y):
    return f'<path d="M{x} {y-r} Q{x+1.5} {y-1.5} {x+r} {y} Q{x+1.5} {y+1.5} {x} {y+r} Q{x-1.5} {y+1.5} {x-r} {y} Q{x-1.5} {y-1.5} {x} {y-r}Z" fill="{c}"/>'
def heart(x, y, s=1, c='#ff5c7a'):
    return f'<path transform="translate({x} {y}) scale({s})" d="M0 8 C-12 0 -8 -10 0 -4 C8 -10 12 0 0 8Z" fill="{c}" stroke="#c9304d" stroke-width="1.5"/>'
def drop(x, y, s=1):
    return f'<path transform="translate({x} {y}) scale({s})" d="M0 -8 q7 9 0 13 q-7 -4 0 -13z" fill="#8fd3ff" stroke="#4aa8e8" stroke-width="1.6"/>'
def flame(x, y, s=1):
    return (f'<g transform="translate({x} {y}) scale({s})"><path d="M0 -60 C20 -36 34 -26 30 -2 C28 18 12 28 0 28 C-12 28 -30 18 -30 -2 C-30 -18 -18 -24 -14 -40 C-6 -30 -4 -24 -2 -20 C4 -30 4 -44 0 -60Z" fill="#ff7a1a"/>'
            f'<path d="M0 -26 C12 -12 18 -4 16 8 C14 18 6 22 0 22 C-8 22 -16 16 -16 6 C-16 -4 -8 -8 -6 -18 C-2 -12 0 -8 0 -4 C4 -10 4 -18 0 -26Z" fill="#ffd43b"/></g>')
def zzz(x, y):
    return f'<g fill="{GD}" font-family="Arial Rounded MT Bold,Arial,sans-serif" font-weight="900"><text x="{x}" y="{y}" font-size="20">Z</text><text x="{x+16}" y="{y-16}" font-size="14">z</text><text x="{x+26}" y="{y-28}" font-size="10">z</text></g>'
def trophy(x, y, s=1):
    return (f'<g transform="translate({x} {y}) scale({s})"><path d="M-16 -20 h32 v8 q0 22 -16 26 q-16 -4 -16 -26z" fill="{Y}" stroke="#b8860b" stroke-width="2.5"/>'
            f'<path d="M-16 -14 q-12 0 -10 10 q2 8 12 8 M16 -14 q12 0 10 10 q-2 8 -12 8" fill="none" stroke="#b8860b" stroke-width="3"/>'
            f'<rect x="-4" y="14" width="8" height="8" fill="#b8860b"/><rect x="-12" y="22" width="24" height="7" rx="2" fill="#b8860b"/>' + star(0, -6, 6, '#fff') + '</g>')
def bottle(x, y, ang):
    return f'<g transform="translate({x} {y}) rotate({ang})"><rect x="-8" y="-18" width="16" height="34" rx="6" fill="#74c0fc" stroke="#1971c2" stroke-width="2.5"/><rect x="-5" y="-25" width="10" height="8" rx="2" fill="#1971c2"/><path d="M-8 -2 h16" stroke="#fff" stroke-width="3" opacity=".7"/></g>'
def dumbbell(x, y, ang=0):
    return f'<g transform="translate({x} {y}) rotate({ang})"><rect x="-26" y="-3" width="52" height="6" rx="3" fill="#495057"/><rect x="-34" y="-12" width="10" height="24" rx="3" fill="#343a40"/><rect x="24" y="-12" width="10" height="24" rx="3" fill="#343a40"/></g>'
def towel(x, y):
    return f'<path d="M{x-30} {y} q30 14 60 0 l-4 22 q-26 10 -52 0z" fill="#ffa8a8" stroke="#e03131" stroke-width="2.4" stroke-linejoin="round"/><path d="M{x-24} {y+8} q24 10 48 0" stroke="#fff" stroke-width="2" fill="none"/>'
def note(x, y):
    return f'<g fill="{GD}"><ellipse cx="{x}" cy="{y}" rx="6" ry="4.5" transform="rotate(-20 {x} {y})"/><rect x="{x+4}" y="{y-20}" width="2.6" height="20"/><path d="M{x+6.6} {y-20} q8 3 8 10 q-3 -5 -8 -5z"/></g>'
def qmark(x, y):
    return f'<text x="{x}" y="{y}" font-size="30" font-weight="900" fill="{G}" font-family="Arial Rounded MT Bold,Arial,sans-serif">?</text>'
def exmark(x, y):
    return f'<text x="{x}" y="{y}" font-size="30" font-weight="900" fill="#e03131" font-family="Arial Rounded MT Bold,Arial,sans-serif">!</text>'
def anger(x, y):
    return f'<g transform="translate({x} {y})" stroke="#e03131" stroke-width="3.5" stroke-linecap="round" fill="none"><path d="M-8 -3 q5 0 5 -5 M8 -3 q-5 0 -5 -5 M-8 3 q5 0 5 5 M8 3 q-5 0 -5 5"/></g>'
def speedlines(x, y, flip=1):
    return f'<g stroke="{G}" stroke-width="4" stroke-linecap="round" opacity=".7"><path d="M{x} {y} h{-26*flip}"/><path d="M{x+6*flip} {y+14} h{-34*flip}"/><path d="M{x} {y+28} h{-22*flip}"/></g>'

# ---- ポーズ ----
P = {}
def pose(name, label, group):
    def deco(f): P[name] = (label, group, f); return f
    return deco

@pose('cheer', 'やった！', 'done')
def _(): return spark(24, 58) + racket(170, 76, 22) + std().limb(78, 138, 58, 124, 44, 96).limb(122, 138, 144, 124, 160, 98).svg() + head(eyes=('open', 'wink'), m='tongue')
@pose('clap', 'パチパチ', 'done')
def _(): return star(38, 52) + star(162, 44, 6) + star(30, 100, 5) + std().svg() + head(eyes=('happy', 'happy'), m='open') + Body().limb(74, 140, 70, 118, 92, 118).limb(126, 140, 130, 118, 108, 118).svg() + f'<path d="M100 108 l-6 -8 M108 106 l2 -10 M92 112 l-10 -4" stroke="{Y}" stroke-width="3" stroke-linecap="round"/>'
@pose('thumbsup', 'グッド！', 'done')
def _(): return std().limb(78, 140, 70, 160, 66, 166).limb(122, 136, 146, 132, 152, 112).svg() + f'<path d="M150 104 q-2 -12 4 -14 q4 0 3 10" fill="#fff" stroke="{GD}" stroke-width="3" stroke-linecap="round"/>' + head(eyes=('wink', 'open'), m='smile') + spark(176, 70, .7)
@pose('trophy', 'チャンピオン', 'done')
def _(): return star(44, 30) + star(158, 34, 6) + std().limb(78, 138, 46, 90, 82, 34).limb(122, 138, 154, 90, 118, 34).svg() + trophy(100, 24, 1.05) + head(cy=94, eyes=('star', 'star'), m='open')
@pose('love', 'だいすき', 'done')
def _(): return heart(36, 46, 1.2) + heart(166, 40) + heart(160, 110, .8) + std().limb(78, 140, 64, 120, 70, 102).limb(122, 140, 136, 120, 130, 102).svg() + head(eyes=('heart', 'heart'), m='tongue', blush=1)
@pose('smash', 'スマッシュ', 'done')
def _(): return shuttle(28, 34, -40) + f'<path d="M40 48 l14 10 M30 58 l16 6" stroke="{Y}" stroke-width="4" stroke-linecap="round"/>' + racket(158, 70, 36) + std(lean=4).limb(76, 142, 60, 158, 52, 168).limb(124, 134, 150, 120, 156, 86).svg() + head(eyes=('fierce', 'fierce'), m='open', tilt=-4)
@pose('fire', 'もえてる', 'done')
def _(): return flame(100, 118, 1.5) + std().limb(78, 140, 58, 140, 52, 122).limb(122, 140, 142, 140, 148, 122).svg() + head(eyes=('determined', 'determined'), m='grin')
@pose('dance', 'ノリノリ', 'done')
def _(): return note(34, 60) + note(166, 44) + std(lean=-6).limb(78, 138, 54, 130, 40, 108).limb(122, 140, 140, 156, 150, 164).foot(80, 180, 13, 8, -15).svg() + head(eyes=('happy', 'wink'), m='tongue', tilt=-10)
@pose('wave', 'やあ！', 'hello')
def _(): return std().limb(78, 140, 70, 158, 70, 166).limb(122, 138, 150, 124, 156, 88).svg() + f'<path d="M168 80 q6 6 4 14 M174 72 q10 10 6 22" fill="none" stroke="{Y}" stroke-width="3" stroke-linecap="round"/>' + head(eyes=('open', 'open'), m='smile')
@pose('run', 'ダッシュ', 'hello')
def _(): return speedlines(36, 120) + Body().torso(lean=8).limb(86, 168, 70, 178, 58, 172, 15, 0).limb(114, 168, 124, 186, 138, 188, 15, 0).foot(54, 170, 12, 8, -30).foot(142, 188, 12, 8, 10).limb(80, 138, 64, 150, 58, 132).limb(122, 136, 140, 146, 150, 160).tail(128, 166, 150, 160, 152, 140).svg() + head(eyes=('determined', 'determined'), m='open', tilt=8)
@pose('stretch', 'のび〜', 'hello')
def _(): return f'<path d="M30 80 q-8 10 0 20 M170 80 q8 10 0 20" fill="none" stroke="{Y}" stroke-width="4" stroke-linecap="round"/>' + std().limb(80, 134, 54, 88, 44, 28).limb(120, 134, 146, 88, 156, 28).svg() + head(cy=90, eyes=('closed', 'closed'), m='o')
@pose('sidestretch', 'わき腹のび', 'hello')
def _(): return std(lean=-10).limb(80, 140, 68, 156, 70, 166).limb(120, 132, 140, 70, 82, 30).svg() + head(cx=92, eyes=('happy', 'closed'), m='w', tilt=-16)
@pose('meditate', 'しずかに', 'hello')
def _(): return Body().torso(cy=150, w=38).foot(72, 176, 20, 8, 8).foot(128, 176, 20, 8, -8).limb(76, 140, 62, 164, 74, 170).limb(124, 140, 138, 164, 126, 170).svg() + head(eyes=('closed', 'closed'), m='smile', blush=.5) + f'<ellipse cx="100" cy="190" rx="62" ry="6" fill="{G}" opacity=".18"/>' + star(40, 60, 4, G) + star(160, 66, 4, G)
@pose('lift', 'きんトレ', 'hello')
def _(): return std().limb(78, 138, 40, 96, 58, 22).limb(122, 138, 160, 96, 142, 22).svg() + dumbbell(100, 22) + head(cy=92, eyes=('determined', 'determined'), m='grin') + drop(152, 70) + drop(46, 76, .8)
@pose('drink', 'ごくごく', 'hello')
def _(): return std().limb(78, 140, 70, 158, 70, 166).svg() + head(eyes=('closed', 'closed'), m='o', tilt=-8) + bottle(122, 98, -50) + Body().limb(124, 142, 146, 128, 134, 110).svg() + drop(56, 66, .8)
@pose('serve', 'サーブ', 'hello')
def _(): return shuttle(64, 118, 0, .9) + racket(160, 112, 50) + std().limb(78, 140, 64, 126, 64, 106).limb(122, 140, 144, 150, 150, 132).svg() + head(eyes=('look', 'look'), m='w')
@pose('worried', 'おねがい…', 'pending')
def _(): return drop(150, 42, 1.2) + std().svg() + head(eyes=('teary', 'teary'), m='frown', tilt=-6) + Body().limb(74, 144, 78, 130, 93, 128).limb(126, 144, 122, 130, 107, 128).svg()
@pose('think', 'うーん', 'pending')
def _(): return qmark(150, 56) + std().limb(78, 140, 70, 158, 70, 166).svg() + head(eyes=('look', 'look'), m='pout', tilt=6) + Body().limb(124, 142, 146, 130, 120, 116).svg()
@pose('remind', 'わすれてない？', 'pending')
def _(): return exmark(156, 48) + racket(48, 118, -20) + std().limb(78, 140, 62, 146, 50, 132).limb(122, 138, 146, 126, 158, 104).svg() + head(eyes=('surprise', 'surprise'), m='o', tilt=4)
@pose('pout', 'ぷんぷん', 'pending')
def _(): return anger(150, 46) + std().svg() + head(eyes=('angry', 'angry'), m='puff', puff=True, blush=1) + Body().limb(74, 142, 94, 158, 110, 150).limb(126, 142, 106, 158, 90, 150).svg()
@pose('tired', 'へとへと', 'rest')
def _(): return drop(48, 70) + drop(156, 64, 1.1) + Body().torso(cy=156, w=38, h=28).foot(76, 182, 15, 8, 10).foot(124, 182, 15, 8, -10).limb(76, 146, 60, 166, 56, 178).limb(124, 146, 140, 166, 144, 178).svg() + head(cy=88, eyes=('dizzy', 'dizzy'), m='huff', tilt=6) + towel(100, 124)
@pose('sad', 'しょんぼり', 'rest')
def _(): return std(tail=False).tail(130, 168, 150, 186, 166, 186).limb(78, 142, 76, 160, 80, 170).limb(122, 142, 124, 160, 120, 170).svg() + head(cy=88, eyes=('cry', 'cry'), m='frown', tilt=-4, blush=.3) + f'<path d="M40 36 q20 -14 40 0 q10 -10 22 0" fill="none" stroke="#adb5bd" stroke-width="4" stroke-linecap="round"/>'
@pose('sleep', 'おやすみ', 'rest')
def _(): return f'<rect x="20" y="134" width="160" height="14" rx="7" fill="{G}" stroke="{GD}" stroke-width="3"/>' + head(cy=94, eyes=('closed', 'closed'), m='sleep', tilt=8) + f'<circle cx="70" cy="138" r="11" fill="#fff" stroke="{GD}" stroke-width="3"/><circle cx="130" cy="138" r="11" fill="#fff" stroke="{GD}" stroke-width="3"/>' + zzz(146, 52)
@pose('surprise', 'びっくり', 'pending')
def _(): return exmark(36, 52) + exmark(156, 44) + std().limb(78, 140, 52, 132, 38, 116).limb(122, 140, 148, 132, 162, 116).svg() + head(eyes=('surprise', 'surprise'), m='o')

if __name__ == '__main__':
    meta = {}
    for k, (label, group, f) in P.items():
        open(f'public/mascot/{k}.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">{f()}</svg>')
        meta[k] = {'label': label, 'group': group}
    json.dump(meta, open('public/mascot/poses.json', 'w'), ensure_ascii=False, indent=0)
    print(len(P), 'poses')
