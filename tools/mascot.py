# コソ練ライオン（LION BADMINTON CLUB）のポーズ・表情バリエーションを SVG で描く。
# 体は「緑のふち取りレイヤー → 白の塗りレイヤー」の2回描きで、腕・胴・足をひと続きのシルエットにしている
import math, random, json
G, GD, INK, PINK, Y, CREAM = '#2f9e44', '#1e6b2c', '#1e5a28', '#f4a3a8', '#f5c400', '#f3f8f0'
OUT = 2.8   # ふち取りの太さ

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
_CLIP = [0]
def _qsub(p0, p1, p2, t0, t1):
    # 2次ベジェの t0〜t1 部分を取り出す
    def at(t): return tuple((1-t)**2*p0[i] + 2*(1-t)*t*p1[i] + t*t*p2[i] for i in (0, 1))
    def ctrl(ta, tb):   # 区間の制御点
        return tuple((1-ta)*(1-tb)*p0[i] + ((1-ta)*tb + ta*(1-tb))*p1[i] + ta*tb*p2[i] for i in (0, 1))
    a, c, e = at(t0), ctrl(t0, t1), at(t1)
    return f'M{a[0]:.1f} {a[1]:.1f} Q{c[0]:.1f} {c[1]:.1f} {e[0]:.1f} {e[1]:.1f}'

# ---- 体（線画風：洋梨型の胴、ぷっくりした腕、細めの線。ふち→塗り の2回描きで1つのシルエットに）----
class Body:
    def __init__(s): s.parts = []; s.tor = None
    def torso(s, cx=100, cy=150, w=34, h=30, lean=0):
        t, l = cy - h * 1.2, lean          # 首は細く、おしりは丸く大きく
        d = (f'M{cx-w*.38+l} {t} C{cx-w*.55+l*.8} {cy-h*.5} {cx-w*1.08} {cy} {cx-w*1.04} {cy+h*.6} '
             f'C{cx-w} {cy+h*1.12} {cx-w*.5} {cy+h*1.2} {cx} {cy+h*1.2} C{cx+w*.5} {cy+h*1.2} {cx+w} {cy+h*1.12} {cx+w*1.04} {cy+h*.6} '
             f'C{cx+w*1.08} {cy} {cx+w*.55+l*.8} {cy-h*.5} {cx+w*.38+l} {t}Z')
        s.parts.append(('path', d)); s.tor = d; return s
    def limb(s, x1, y1, cx, cy, x2, y2, w=14, paw=9.5):
        p0, p1, p2 = (x1, y1), (cx, cy), (x2, y2)
        s.parts.append(('limb', (f'M{x1} {y1} Q{cx} {cy} {x2} {y2}', w, p0, p1, p2, paw)))
        if paw: s.parts.append(('circle', (x2, y2, paw)))
        return s
    def foot(s, x, y, rx=13, ry=8, rot=0):
        s.parts.append(('ellipse', (x, y, rx + 3, ry - 1, rot))); return s
    def tail(s, x1, y1, cx, cy, x2, y2):
        s.tailp = (f'M{x1} {y1} Q{cx} {cy} {x2} {y2}', x2, y2); return s
    def svg(s):
        out = ''
        if getattr(s, 'tailp', None):
            d, x, y = s.tailp
            out += f'<path d="{d}" fill="none" stroke="{GD}" stroke-width="3.2" stroke-linecap="round"/><path d="M{x} {y} m-7 -2 q4 -10 10 -6 q8 2 4 10 q-6 6 -14 -4z" fill="{G}" stroke="{GD}" stroke-width="2.2"/>'
        def layer(stroke):
            o = ''; c = GD if stroke else '#fff'; e = OUT * 2 if stroke else 0
            for k, a in s.parts:
                if k == 'path': o += f'<path d="{a}" fill="{c}" stroke="{c}" stroke-width="{e}" stroke-linejoin="round"/>'
                if k == 'limb':
                    o += f'<path d="{a[0]}" fill="none" stroke="{c}" stroke-width="{a[1] + e}" stroke-linecap="round"/>'
                    o += f'<path d="{_qsub(a[2], a[3], a[4], 0, .5)}" fill="none" stroke="{c}" stroke-width="{a[1] + 4 + e}" stroke-linecap="round"/>'   # 付け根をぷっくり
                if k == 'circle': o += f'<circle cx="{a[0]}" cy="{a[1]}" r="{a[2] + (OUT if stroke else 0)}" fill="{c}"/>'
                if k == 'ellipse': o += f'<ellipse cx="{a[0]}" cy="{a[1]}" rx="{a[2] + (OUT if stroke else 0)}" ry="{a[3] + (OUT if stroke else 0)}" transform="rotate({a[4]} {a[0]} {a[1]})" fill="{c}"/>'
            return o
        out += layer(True) + layer(False)
        # 胴に重なる腕・手は、胴の中だけ輪郭を描く（肩の付け根は線を出さない）
        if s.tor:
            _CLIP[0] += 1; cid = f'tc{_CLIP[0]}'
            inner = ''
            for k, a in s.parts:
                if k == 'limb':
                    sub = _qsub(a[2], a[3], a[4], .42, 1)
                    inner += f'<path d="{sub}" fill="none" stroke="{GD}" stroke-width="{a[1] + OUT*1.6}" stroke-linecap="butt"/><path d="{sub}" fill="none" stroke="#fff" stroke-width="{a[1]}" stroke-linecap="round"/>'
                    if a[5]: inner += f'<circle cx="{a[4][0]}" cy="{a[4][1]}" r="{a[5] + OUT*.8}" fill="{GD}"/><circle cx="{a[4][0]}" cy="{a[4][1]}" r="{a[5]}" fill="#fff"/>'
            if inner: out += f'<clipPath id="{cid}"><path d="{s.tor}"/></clipPath><g clip-path="url(#{cid})">{inner}</g>'
        for k, a in s.parts:       # 肉球・足の指線
            if k == 'circle': out += f'<path d="M{a[0]-3} {a[1]-1} v3 M{a[0]+3} {a[1]-1} v3" stroke="{GD}" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>'
            if k == 'ellipse': out += f'<path d="M{a[0]-5} {a[1]-3} v5 M{a[0]+5} {a[1]-3} v5" stroke="{GD}" stroke-width="1.6" stroke-linecap="round" transform="rotate({a[4]} {a[0]} {a[1]})"/>'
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

# ===== ここから組み合わせで増やすパーツ =====
def headband(cy=80, c='#e03131'):
    return f'<path d="M58 {cy-18} q42 -16 84 0" fill="none" stroke="{c}" stroke-width="9" stroke-linecap="round"/><circle cx="100" cy="{cy-25}" r="5" fill="#fff" stroke="{c}" stroke-width="2.5"/><path d="M142 {cy-18} l16 6 l-4 8 M142 {cy-18} l18 -2 l0 9" fill="none" stroke="{c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
def cap(cy=80, c='#1971c2'):
    return f'<path d="M64 {cy-24} q36 -40 72 0 z" fill="{c}" stroke="#0b4f8a" stroke-width="3" stroke-linejoin="round"/><path d="M128 {cy-24} q22 -2 30 6 q-14 4 -30 2z" fill="{c}" stroke="#0b4f8a" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="{cy-44}" r="4" fill="#0b4f8a"/>'
def medal(cx=100, cy=126):
    return f'<path d="M{cx-12} {cy-26} l12 22 l12 -22" fill="none" stroke="#e03131" stroke-width="6"/><circle cx="{cx}" cy="{cy}" r="10" fill="{Y}" stroke="#b8860b" stroke-width="2.5"/>' + star(cx, cy, 5, '#fff')
def scarf(cy=118):
    return f'<path d="M72 {cy} q28 12 56 0 l2 10 q-30 12 -60 0z" fill="#e03131" stroke="#a61e1e" stroke-width="2.5" stroke-linejoin="round"/><path d="M118 {cy+10} l4 24 l12 -4 l-6 -22z" fill="#e03131" stroke="#a61e1e" stroke-width="2.5" stroke-linejoin="round"/>'
def sun(x, y): return f'<g transform="translate({x} {y})"><circle r="11" fill="#ffd43b" stroke="#f08c00" stroke-width="2.5"/>' + ''.join(f'<path d="M0 -16 v-6" stroke="#f08c00" stroke-width="3" stroke-linecap="round" transform="rotate({a})"/>' for a in range(0, 360, 45)) + '</g>'
def moon(x, y): return f'<path transform="translate({x} {y})" d="M6 -14 a14 14 0 1 0 8 22 a11 11 0 1 1 -8 -22z" fill="#ffd43b" stroke="#f08c00" stroke-width="2"/>'
def snow(x, y, s=1): return f'<g transform="translate({x} {y}) scale({s})" stroke="#74c0fc" stroke-width="3" stroke-linecap="round">' + ''.join(f'<path d="M0 -10 v20" transform="rotate({a})"/>' for a in (0, 60, 120)) + '</g>'
def onigiri(x, y): return f'<g transform="translate({x} {y})"><path d="M0 -14 q14 12 14 22 q0 6 -14 6 q-14 0 -14 -6 q0 -10 14 -22z" fill="#fff" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/><rect x="-8" y="4" width="16" height="10" rx="2" fill="#2b2b2b"/></g>'
def clock(x, y): return f'<g transform="translate({x} {y})"><circle r="13" fill="#fff" stroke="{GD}" stroke-width="3"/><path d="M0 -8 v8 l6 4" fill="none" stroke="{INK}" stroke-width="2.5" stroke-linecap="round"/><path d="M-9 -15 l-4 -4 M9 -15 l4 -4" stroke="{GD}" stroke-width="3" stroke-linecap="round"/></g>'
def flag(x, y, c='#e03131'): return f'<g transform="translate({x} {y})"><rect x="-1.5" y="-30" width="3" height="40" fill="{INK}"/><path d="M1.5 -30 q12 4 24 0 v16 q-12 4 -24 0z" fill="{c}" stroke="{INK}" stroke-width="1.5"/></g>'
def bubble(x, y, t, c=GD):
    w = max(44, 12 * len(t) + 14)
    return f'<g transform="translate({x} {y})"><rect x="{-w/2}" y="-14" width="{w}" height="24" rx="12" fill="#fff" stroke="{c}" stroke-width="2.5"/><path d="M-6 10 l-6 8 l12 -8" fill="#fff" stroke="{c}" stroke-width="2.5" stroke-linejoin="round"/><text x="0" y="3" text-anchor="middle" font-size="12" font-weight="900" fill="{c}" font-family="Hiragino Maru Gothic ProN,Arial Rounded MT Bold,sans-serif">{t}</text></g>'
def cloud(x, y): return f'<path transform="translate({x} {y})" d="M-16 6 q-8 0 -8 -8 q0 -8 9 -8 q2 -10 13 -9 q9 1 10 9 q9 0 9 8 q0 8 -9 8z" fill="#fff" stroke="#adb5bd" stroke-width="2.5"/>'
def rain(x, y): return cloud(x, y) + ''.join(f'<path d="M{x+dx} {y+12} l-3 8" stroke="#4dabf7" stroke-width="2.5" stroke-linecap="round"/>' for dx in (-10, 0, 10))
def leaf(x, y, c='#f76707'): return f'<path transform="translate({x} {y}) rotate(30)" d="M0 -10 q10 10 0 20 q-10 -10 0 -20z M0 -10 v22" fill="{c}" stroke="#c2410c" stroke-width="1.5"/>'
def cake(x, y): return f'<g transform="translate({x} {y})"><rect x="-16" y="-6" width="32" height="18" rx="3" fill="#ffe3e3" stroke="#e64980" stroke-width="2.5"/><path d="M-16 0 q8 6 16 0 q8 6 16 0" fill="none" stroke="#e64980" stroke-width="2"/><rect x="-1.5" y="-16" width="3" height="10" fill="#4dabf7"/><path d="M0 -22 q3 3 0 6 q-3 -3 0 -6z" fill="#ff922b"/></g>'
def jumprope(): return f'<path d="M48 120 Q100 210 152 120" fill="none" stroke="#e64980" stroke-width="3"/>'
def megaphone(x, y, ang=0): return f'<g transform="translate({x} {y}) rotate({ang})"><path d="M0 -6 l22 -12 v36 l-22 -12z" fill="#ff922b" stroke="#c2410c" stroke-width="2.5" stroke-linejoin="round"/><rect x="-8" y="-6" width="10" height="12" rx="2" fill="#c2410c"/></g>'
def lightbulb(x, y): return f'<g transform="translate({x} {y})"><path d="M0 -14 a10 10 0 0 1 6 18 v4 h-12 v-4 a10 10 0 0 1 6 -18z" fill="#ffe066" stroke="#f08c00" stroke-width="2.5"/><path d="M-5 10 h10" stroke="#868e96" stroke-width="3"/></g>' + f'<path d="M{x-18} {y-14} l-6 -4 M{x+18} {y-14} l6 -4 M{x} {y-30} v-6" stroke="{Y}" stroke-width="3" stroke-linecap="round"/>'
def sweat(x, y): return drop(x, y)

# 腕の型（左右の肩から）
ARMS = {
  'up':     lambda b: b.limb(78, 138, 58, 124, 44, 96).limb(122, 138, 144, 124, 156, 96),
  'high':   lambda b: b.limb(80, 134, 54, 88, 44, 28).limb(120, 134, 146, 88, 156, 28),
  'down':   lambda b: b.limb(78, 140, 70, 158, 70, 166).limb(122, 140, 130, 158, 130, 166),
  'hips':   lambda b: b.limb(78, 138, 50, 140, 70, 160).limb(122, 138, 150, 140, 130, 160),
  'wave':   lambda b: b.limb(78, 140, 70, 158, 70, 166).limb(122, 138, 150, 124, 156, 88),
  'waveL':  lambda b: b.limb(78, 138, 50, 124, 44, 88).limb(122, 140, 130, 158, 130, 166),
  'flex':   lambda b: b.limb(78, 138, 40, 140, 52, 104).limb(122, 138, 160, 140, 148, 104),
  'point':  lambda b: b.limb(78, 140, 70, 158, 70, 166).limb(122, 140, 150, 136, 172, 128),
  'open':   lambda b: b.limb(78, 140, 52, 132, 38, 116).limb(122, 140, 148, 132, 162, 116),
  'side':   lambda b: b.limb(78, 140, 52, 146, 36, 140).limb(122, 140, 148, 146, 164, 140),
}
FRONT = {   # 顔の前に来る手（頭のあとに描く）
  'chest':  lambda: Body().limb(74, 144, 78, 130, 93, 128).limb(126, 144, 122, 130, 107, 128),
  'clap':   lambda: Body().limb(74, 140, 70, 118, 92, 118).limb(126, 140, 130, 118, 108, 118),
  'cheeks': lambda: Body().limb(74, 142, 58, 120, 70, 100).limb(126, 142, 142, 120, 130, 100),
  'mouth':  lambda: Body().limb(74, 142, 84, 130, 92, 112).limb(126, 142, 116, 130, 108, 112),
  'chin':   lambda: Body().limb(124, 142, 146, 130, 120, 116),
  'eyes':   lambda: Body().limb(74, 142, 60, 110, 82, 80).limb(126, 142, 140, 110, 118, 80),
  'arms':   lambda: Body().limb(74, 142, 94, 158, 110, 150).limb(126, 142, 106, 158, 90, 150),
  'salute': lambda: Body().limb(124, 140, 150, 112, 128, 66),
  'peace':  lambda: Body().limb(124, 140, 152, 122, 150, 96),
}
FACE = {   # (目, 口, おまけ)
  'smile': (('open', 'open'), 'smile', {}), 'wink': (('open', 'wink'), 'tongue', {}), 'joy': (('happy', 'happy'), 'open', {}),
  'grin': (('determined', 'determined'), 'grin', {}), 'fierce': (('fierce', 'fierce'), 'open', {}), 'calm': (('closed', 'closed'), 'smile', {'blush': .5}),
  'teary': (('teary', 'teary'), 'frown', {}), 'cry': (('cry', 'cry'), 'frown', {'blush': .3}), 'wow': (('surprise', 'surprise'), 'o', {}),
  'angry': (('angry', 'angry'), 'puff', {'puff': True, 'blush': 1}), 'sleepy': (('sleepy', 'sleepy'), 'wavy', {}), 'star': (('star', 'star'), 'open', {}),
  'love': (('heart', 'heart'), 'tongue', {'blush': 1}), 'dizzy': (('dizzy', 'dizzy'), 'huff', {}), 'hmm': (('look', 'look'), 'pout', {}),
  'shy': (('closed', 'closed'), 'wavy', {'blush': 1}), 'big': (('big', 'big'), 'smile', {}), 'snooze': (('closed', 'closed'), 'sleep', {}),
}
def combo(arms=None, front=None, face='smile', back='', fore='', acc='', tilt=0, cy=80, lean=0, tail=True):
    e, m, kw = FACE[face]
    b = std(lean=lean, tail=tail)
    if arms: ARMS[arms](b)
    out = back + b.svg() + head(cy=cy, eyes=e, m=m, tilt=tilt, **kw) + acc
    if front: out += FRONT[front]().svg()
    if front == 'peace': out += f'<path d="M146 92 l-6 -16 M152 92 l4 -16" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M146 92 l-6 -16 M152 92 l4 -16" fill="none" stroke="{GD}" stroke-width="2" stroke-linecap="round" opacity=".0"/><path d="M140 76 a3.5 3.5 0 1 0 0.1 0 M156 76 a3.5 3.5 0 1 0 0.1 0" fill="#fff" stroke="{GD}" stroke-width="2.5"/>'
    return out + fore

COMBOS = [
  # name, label, group, kwargs
  ('peace', 'ピース', 'done', dict(arms='down', front='peace', face='wink', back=spark(40, 60))),
  ('flex', 'ムキッ', 'done', dict(arms='flex', face='grin', back=star(30, 70, 6) + star(170, 70, 6))),
  ('hips', 'えっへん', 'done', dict(arms='hips', face='joy', back=spark(170, 60, .8))),
  ('medal', 'メダル', 'done', dict(arms='hips', face='star', acc=medal())),
  ('banzai', 'ばんざい', 'done', dict(arms='high', face='joy', cy=92, back=star(40, 40) + star(160, 40))),
  ('hachimaki', 'ねじりはちまき', 'done', dict(arms='flex', face='fierce', acc=headband())),
  ('cap', 'キャップ', 'done', dict(arms='wave', face='smile', acc=cap())),
  ('cake', 'おいわい', 'done', dict(arms='open', face='joy', fore=cake(100, 188), back=star(36, 50) + heart(164, 48))),
  ('shy', 'てれてれ', 'done', dict(arms='down', front='cheeks', face='shy', back=heart(160, 46, .8))),
  ('flagwin', 'ゴール！', 'done', dict(arms='waveL', face='joy', back=flag(164, 70, '#2f9e44'))),
  ('sparkle', 'キラキラ', 'done', dict(arms='open', face='star', back=star(30, 40) + star(170, 50, 8) + star(40, 110, 5) + star(164, 120, 5))),
  ('loveheart', 'ハート', 'done', dict(arms='down', front='clap', face='love', back=heart(100, 26, 1.6))),
  ('trophyhug', 'ゆうしょう', 'done', dict(arms='down', front='chest', face='joy', fore=trophy(100, 132, .8), back=star(40, 40) + star(160, 44))),
  ('raceflag', 'ガッツ', 'done', dict(arms='flex', face='grin', acc=headband(c='#1971c2'))),
  ('nicewink', 'ナイス', 'done', dict(arms='point', face='wink', fore=bubble(156, 56, 'ナイス'))),
  ('best', 'さいこう', 'done', dict(arms='up', face='star', fore=bubble(156, 40, '最高！'))),
  ('kiss', 'チュッ', 'done', dict(arms='down', front='mouth', face='shy', back=heart(156, 70, .9) + heart(170, 50, .6))),
  ('genki', 'げんき100%', 'done', dict(arms='up', face='joy', back=sun(100, 22))),
  ('crown', 'おうさま', 'done', dict(arms='hips', face='smile', acc=f'<path d="M74 34 l10 18 l16 -16 l16 16 l10 -18 l-6 30 h-40z" fill="{Y}" stroke="#b8860b" stroke-width="2.5" stroke-linejoin="round"/>')),
  ('gutspose', 'よっしゃ', 'done', dict(arms='flex', face='joy', back=speedlines(40, 80) + speedlines(160, 80, -1))),
  ('hello2', 'おはよう', 'hello', dict(arms='wave', face='smile', back=sun(36, 40))),
  ('night', 'こんばんは', 'hello', dict(arms='wave', face='calm', back=moon(36, 40) + star(160, 30, 5) + star(170, 60, 4))),
  ('salute', 'りょうかい', 'hello', dict(arms='down', front='salute', face='grin')),
  ('point', 'いくぞ', 'hello', dict(arms='point', face='fierce', back=speedlines(176, 110, -1))),
  ('ready', 'じゅんび', 'hello', dict(arms='side', face='grin', fore=racket(176, 156, 70))),
  ('shuttlehold', 'シャトル', 'hello', dict(arms='down', front='chest', face='big', fore=shuttle(100, 120, 0, .9))),
  ('racketback', 'かまえ', 'hello', dict(arms='open', face='fierce', back=racket(40, 110, -60))),
  ('jumprope', 'なわとび', 'hello', dict(arms='side', face='joy', back=jumprope())),
  ('onigiri', 'もぐもぐ', 'hello', dict(arms='down', front='mouth', face='calm', fore=onigiri(100, 118))),
  ('megaphone', 'おうえん', 'hello', dict(arms='down', front='mouth', face='joy', fore=megaphone(116, 110, -20) + f'<path d="M146 90 l10 -6 M148 102 l12 0 M146 114 l10 6" stroke="{Y}" stroke-width="3" stroke-linecap="round"/>')),
  ('idea', 'ひらめいた', 'hello', dict(arms='waveL', face='big', back=lightbulb(150, 40))),
  ('read', 'けんきゅう', 'hello', dict(arms='down', front='chest', face='hmm', fore=f'<path d="M78 112 q22 -8 22 2 q0 -10 22 -2 v26 q-22 -8 -22 2 q0 -10 -22 -2z" fill="#fff" stroke="{GD}" stroke-width="2.5" stroke-linejoin="round"/><path d="M100 114 v26" stroke="{GD}" stroke-width="2"/>')),
  ('clockcheck', 'じかんだよ', 'hello', dict(arms='point', face='big', back=clock(164, 56))),
  ('warmup', 'ウォームアップ', 'hello', dict(arms='side', face='smile', back=f'<path d="M26 120 q-6 -10 2 -16 M174 120 q6 -10 -2 -16" fill="none" stroke="{Y}" stroke-width="3" stroke-linecap="round"/>')),
  ('cool', 'クールダウン', 'hello', dict(arms='down', face='calm', acc=scarf(), back=snow(36, 50) + snow(166, 40, .8))),
  ('sunny', 'いいてんき', 'hello', dict(arms='open', face='joy', back=sun(160, 36))),
  ('rainy', 'あめのひ', 'hello', dict(arms='down', front='chest', face='hmm', back=rain(150, 36))),
  ('autumn', 'あき', 'hello', dict(arms='open', face='smile', back=leaf(36, 50) + leaf(160, 40, '#fab005') + leaf(170, 110))),
  ('winter', 'さむい', 'hello', dict(arms='down', front='arms', face='shy', acc=scarf(), back=snow(40, 40) + snow(160, 36) + snow(170, 100, .7))),
  ('spring', 'はる', 'hello', dict(arms='wave', face='joy', back=''.join(f'<g transform="translate({x} {y})">' + ''.join(f'<ellipse cx="0" cy="-5" rx="3.5" ry="5" fill="#ffc9de" transform="rotate({a})"/>' for a in range(0, 360, 72)) + '<circle r="2.5" fill="#f783ac"/></g>' for x, y in ((36, 46), (160, 30), (170, 96))))),
  ('summer', 'なつ', 'hello', dict(arms='hips', face='grin', acc=cap(c='#f76707'), back=sun(36, 36))),
  ('bow', 'おねがいします', 'hello', dict(arms='down', face='calm', tilt=0, cy=90, fore=bubble(156, 44, 'よろしく'))),
  ('thanks', 'ありがとう', 'hello', dict(arms='down', front='chest', face='calm', back=heart(160, 50) + heart(40, 60, .7))),
  ('sorry', 'ごめんね', 'pending', dict(arms='down', front='chest', face='teary', tilt=-8, back=drop(150, 44))),
  ('cmon', 'いっしょにやろ', 'pending', dict(arms='point', face='big', fore=bubble(52, 44, 'やろ？'))),
  ('waiting', 'まってるよ', 'pending', dict(arms='down', front='chest', face='big', back=clock(160, 46))),
  ('peek', 'じーっ', 'pending', dict(arms='down', front='eyes', face='big')),
  ('lonely', 'さみしい', 'pending', dict(arms='down', front='arms', face='teary', back=rain(150, 34))),
  ('angrypoint', 'こらっ', 'pending', dict(arms='point', face='angry', back=anger(46, 44))),
  ('tap', 'トントン', 'pending', dict(arms='hips', face='hmm', back=f'<path d="M150 186 l8 -4 M156 192 l10 0" stroke="{GD}" stroke-width="3" stroke-linecap="round"/>' + clock(40, 46))),
  ('nervous', 'ドキドキ', 'pending', dict(arms='down', front='chest', face='wow', back=heart(156, 54, .8) + drop(46, 56))),
  ('shock', 'ガーン', 'pending', dict(arms='open', face='wow', back=f'<path d="M58 22 v26 M76 16 v30 M94 12 v32 M112 14 v30 M130 20 v26" stroke="#5c7cfa" stroke-width="4" stroke-linecap="round" opacity=".7"/>')),
  ('please', 'たのむ〜', 'pending', dict(arms='down', front='clap', face='teary')),
  ('alarm', 'おしらせ', 'pending', dict(arms='down', front='mouth', face='big', fore=megaphone(116, 110, -20), back=exmark(160, 50))),
  ('doubt', 'あれ？', 'pending', dict(arms='down', front='chin', face='hmm', tilt=10, back=qmark(44, 56) + qmark(150, 40))),
  ('sweaty', 'あせあせ', 'pending', dict(arms='open', face='wow', back=drop(40, 60) + drop(160, 56) + drop(150, 100, .8))),
  ('remindclock', 'もうすぐ1時', 'pending', dict(arms='point', face='wow', back=clock(40, 46), fore=bubble(156, 44, 'いそいで'))),
  ('pleading', 'うるうる', 'pending', dict(arms='down', front='cheeks', face='teary')),
  ('stomp', 'じたばた', 'pending', dict(arms='up', face='angry', back=anger(160, 40) + f'<path d="M58 192 l-8 4 M142 192 l8 4" stroke="{GD}" stroke-width="3" stroke-linecap="round"/>')),
  ('yawn', 'ふあ〜', 'rest', dict(arms='high', face='sleepy', cy=92)),
  ('nap', 'うとうと', 'rest', dict(arms='down', front='arms', face='snooze', tilt=14, back=zzz(146, 52))),
  ('bath', 'おふろ', 'rest', dict(arms='down', face='calm', fore=f'<path d="M34 150 h132 v18 q0 20 -20 20 h-92 q-20 0 -20 -20z" fill="#d0ebff" stroke="#1971c2" stroke-width="3"/>' + ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" stroke="#74c0fc" stroke-width="2"/>' for x, y, r in ((50, 146, 7), (66, 140, 5), (140, 144, 8), (156, 138, 5))))),
  ('stargaze', 'ほしぞら', 'rest', dict(arms='down', front='chest', face='big', back=moon(160, 34) + star(40, 30, 6) + star(66, 50, 4) + star(130, 26, 4))),
  ('rainyday', 'おやすみの日', 'rest', dict(arms='down', front='arms', face='calm', back=rain(46, 36) + rain(150, 40))),
  ('exhausted', 'ばたんきゅー', 'rest', dict(arms='side', face='dizzy', tilt=20, back=star(60, 40, 5) + star(140, 36, 5) + star(100, 26, 5))),
  ('cryrain', 'ぐすん', 'rest', dict(arms='down', front='eyes', face='cry', back=rain(150, 34))),
  ('blanket', 'ぬくぬく', 'rest', dict(arms='down', face='snooze', fore=f'<path d="M40 140 q60 -20 120 0 v46 q-60 14 -120 0z" fill="#ffd8a8" stroke="#e8590c" stroke-width="3"/><path d="M40 158 q60 -16 120 0 M40 174 q60 -14 120 0" stroke="#fff" stroke-width="3" fill="none"/>', back=zzz(150, 50))),
  ('restday', 'きゅうけい', 'rest', dict(arms='down', front='mouth', face='calm', fore=bottle(110, 116, -30))),
  ('dream', 'ゆめのなか', 'rest', dict(arms='down', front='arms', face='snooze', back=f'<circle cx="150" cy="50" r="22" fill="#fff" stroke="#adb5bd" stroke-width="2.5"/><circle cx="128" cy="78" r="5" fill="#fff" stroke="#adb5bd" stroke-width="2"/>' + trophy(150, 52, .55))),
  ('melt', 'とろ〜ん', 'rest', dict(arms='side', face='sleepy', tilt=-14, cy=86)),
  ('ache', 'きんにくつう', 'rest', dict(arms='hips', face='teary', back=anger(152, 140) + drop(50, 50))),
  ('coldrest', 'かぜぎみ', 'rest', dict(arms='down', front='arms', face='sleepy', acc=scarf(), back=f'<path d="M150 56 h14 v-14 h10 v14 h14 v10 h-14 v14 h-10 v-14 h-14z" fill="#ff6b6b" transform="scale(.7) translate(70 0)"/>')),
  ('thinkrest', 'あしたこそ', 'rest', dict(arms='down', front='chin', face='hmm', fore=bubble(52, 44, 'あした！'))),
  ('stretchlazy', 'ごろーん', 'rest', dict(arms='high', face='calm', cy=92, tilt=-10)),
  ('teabreak', 'ひとやすみ', 'rest', dict(arms='down', front='chest', face='calm', fore=f'<g transform="translate(100 124)"><path d="M-12 -8 h24 v14 q0 10 -12 10 q-12 0 -12 -10z" fill="#fff" stroke="{GD}" stroke-width="2.5"/><path d="M12 -2 q8 0 6 8 q-2 4 -6 2" fill="none" stroke="{GD}" stroke-width="2.5"/><path d="M-4 -14 q-3 -5 0 -10 M4 -14 q-3 -5 0 -10" fill="none" stroke="#adb5bd" stroke-width="2" stroke-linecap="round"/></g>')),
  ('hellowave', 'やっほー', 'hello', dict(arms='waveL', face='wink', back=heart(160, 50, .8))),
]
for _n, _l, _g, _kw in COMBOS:
    P[_n] = (_l, _g, (lambda kw: (lambda: combo(**kw)))(_kw))

# ===== 自動組み合わせで1000種類まで増やす =====
ARM_JA = {'up': 'ガッツ', 'high': 'ばんざい', 'down': 'きをつけ', 'hips': 'こしに手', 'wave': 'ばいばい', 'waveL': 'はーい', 'flex': 'ちからこぶ',
          'point': 'ゆびさし', 'open': 'りょうて', 'side': 'ひろげて'}
FRONT_JA = {'chest': 'むねに手', 'clap': 'てをあわせ', 'cheeks': 'ほっぺ', 'mouth': 'くちもと', 'chin': 'かんがえ', 'eyes': 'かおかくし',
            'arms': 'うでぐみ', 'salute': 'けいれい', 'peace': 'ピース'}
FACE_JA = {'smile': 'にこにこ', 'wink': 'ウインク', 'joy': 'わーい', 'grin': 'ニッ', 'fierce': 'きりっ', 'calm': 'ほっこり', 'teary': 'うるうる',
           'cry': 'えーん', 'wow': 'びっくり', 'angry': 'ぷんぷん', 'sleepy': 'ねむねむ', 'star': 'キラキラ', 'love': 'ラブ', 'dizzy': 'ふらふら',
           'hmm': 'むむっ', 'shy': 'てれ', 'big': 'じーっ', 'snooze': 'すやすや'}
GFACE = {'done': ['smile', 'wink', 'joy', 'grin', 'star', 'love', 'shy', 'fierce'],
         'hello': ['smile', 'wink', 'joy', 'grin', 'fierce', 'big', 'calm'],
         'pending': ['teary', 'wow', 'angry', 'hmm', 'big', 'cry', 'shy'],
         'rest': ['sleepy', 'snooze', 'calm', 'dizzy', 'cry', 'teary']}
GARMS = {'done': ['up', 'high', 'hips', 'flex', 'open', 'wave', 'waveL', 'point', ('down', 'peace'), ('down', 'clap'), ('down', 'chest'), ('down', 'cheeks')],
         'hello': ['wave', 'waveL', 'point', 'side', 'open', 'hips', 'up', ('down', 'salute'), ('down', 'chest'), ('down', 'peace'), ('down', 'clap')],
         'pending': ['point', 'hips', 'open', 'up', 'down', ('down', 'chest'), ('down', 'chin'), ('down', 'eyes'), ('down', 'clap'), ('down', 'cheeks'), ('down', 'arms')],
         'rest': ['down', 'side', 'high', ('down', 'arms'), ('down', 'chest'), ('down', 'mouth'), ('down', 'eyes'), ('down', 'chin')]}
def _flower(x, y, c='#ffc9de', m='#f783ac'):
    return f'<g transform="translate({x} {y})">' + ''.join(f'<ellipse cx="0" cy="-5" rx="3.5" ry="5" fill="{c}" transform="rotate({a})"/>' for a in range(0, 360, 72)) + f'<circle r="2.5" fill="{m}"/></g>'
L_, R_ = (38, 46), (162, 46)
DECO = {   # 名前: (背景に描く関数(左右の位置), 記号)
  'star': (lambda x, y: star(x, y) + star(x + 10, y + 26, 4), '☆'), 'heart': (lambda x, y: heart(x, y) + heart(x + 8, y + 24, .6), '♡'),
  'note': (lambda x, y: note(x, y), '♪'), 'spark': (lambda x, y: spark(x, y), '✦'), 'sun': (lambda x, y: sun(x, y), '☀'),
  'moon': (lambda x, y: moon(x, y) + star(x + 14, y + 22, 4), '☾'), 'snow': (lambda x, y: snow(x, y) + snow(x + 8, y + 30, .7), '❄'),
  'rain': (lambda x, y: rain(x, y), '☂'), 'leaf': (lambda x, y: leaf(x, y) + leaf(x + 10, y + 28, '#fab005'), '🍁'),
  'flower': (lambda x, y: _flower(x, y) + _flower(x + 8, y + 28, '#fff3bf', '#fab005'), '✿'), 'cloud': (lambda x, y: cloud(x, y), '☁'),
  'clock': (lambda x, y: clock(x, y), '⏰'), 'bulb': (lambda x, y: lightbulb(x, y + 6), '💡'), 'q': (lambda x, y: qmark(x, y), '？'),
  'ex': (lambda x, y: exmark(x, y), '！'), 'drop': (lambda x, y: drop(x, y) + drop(x + 8, y + 24, .7), '💧'), 'anger': (lambda x, y: anger(x, y), '💢'),
  'zzz': (lambda x, y: zzz(x - 10, y + 6), 'Z'), 'flag': (lambda x, y: flag(x - 6, y + 24, '#2f9e44'), '⚑'),
  'shuttle': (lambda x, y: shuttle(x, y, 30, .8), '🏸'), 'speed': (lambda x, y: speedlines(x, y + 40, 1 if x < 100 else -1), '≡'),
  'trophy': (lambda x, y: trophy(x, y + 6, .55), '🏆'), 'onigiri': (lambda x, y: onigiri(x, y), '🍙'), 'cake': (lambda x, y: cake(x, y), '🎂'),
}
GDECO = {'done': ['star', 'heart', 'note', 'spark', 'sun', 'flower', 'flag', 'shuttle', 'trophy', 'cake', 'speed', 'leaf', 'snow'],
         'hello': ['sun', 'moon', 'flower', 'leaf', 'snow', 'rain', 'cloud', 'note', 'shuttle', 'bulb', 'clock', 'onigiri', 'spark', 'speed'],
         'pending': ['q', 'ex', 'drop', 'anger', 'clock', 'rain', 'cloud', 'heart', 'moon', 'shuttle'],
         'rest': ['zzz', 'moon', 'rain', 'cloud', 'snow', 'drop', 'star', 'onigiri', 'leaf']}
ACC = {'': '', 'headband': 'はちまき', 'cap': 'キャップ', 'scarf': 'マフラー', 'medal': 'メダル', 'crown': 'おうかん', 'capO': 'ぼうし'}
GACC = {'done': ['', '', '', 'headband', 'cap', 'medal', 'crown'], 'hello': ['', '', '', 'headband', 'cap', 'capO', 'scarf'],
        'pending': ['', '', '', '', 'cap', 'scarf'], 'rest': ['', '', '', 'scarf', 'scarf']}
SAY = {'done': ['ナイス', 'できた！', 'やったね', 'えらい！', '余裕！', 'GOOD', '100点', '最高！', 'つよい'],
       'hello': ['おはよう', 'がんばろ', 'いくぞ', 'ファイト', 'よろしく', 'やるぞ', 'GO!'],
       'pending': ['まだ？', 'やろう', 'いそいで', '待ってる', '今日は？', '5分だけ', 'ねぇねぇ'],
       'rest': ['おやすみ', 'また明日', 'ゆっくり', '休憩中', 'ふぅ']}
def _acc(a):
    if a == 'headband': return headband(c=random.choice(['#e03131', '#1971c2', '#f08c00']))
    if a == 'cap': return cap(c=random.choice(['#1971c2', '#e03131', '#7048e8']))
    if a == 'capO': return cap(c='#f76707')
    if a == 'scarf': return scarf()
    if a == 'medal': return medal()
    if a == 'crown': return f'<path d="M74 34 l10 18 l16 -16 l16 16 l10 -18 l-6 30 h-40z" fill="{Y}" stroke="#b8860b" stroke-width="2.5" stroke-linejoin="round"/>'
    return ''
QUOTA = {'done': 300, 'hello': 250, 'pending': 250, 'rest': 200}
def generate():
    have = {g: sum(1 for v in P.values() if v[1] == g) for g in QUOTA}
    rnd = random.Random(2026); seen = set(); n = 0
    for g, total in QUOTA.items():
        need = total - have[g]
        cand = []
        for a in GARMS[g]:
            for f in GFACE[g]:
                for d in GDECO[g]:
                    cand.append((a, f, d))
        rnd.shuffle(cand)
        # 体×顔の組み合わせがなるべく重ならないよう、先に体×顔ごとに1つずつ取る
        cand.sort(key=lambda c: sum(1 for s_ in seen if s_[:2] == (str(c[0]), c[1])) if False else 0)
        used = {}; picks = []
        for c in cand:
            k = (str(c[0]), c[1])
            if used.get(k, 0) == 0: picks.append(c); used[k] = 1
        rest = [c for c in cand if c not in picks]
        picks = (picks + rest)[:need]
        for a, f, d in picks:
            n += 1; name = f'x{n:04d}'
            arms, front = (a if isinstance(a, tuple) else (a, None))
            acc = rnd.choice(GACC[g]); side = rnd.choice([L_, R_])
            say = rnd.random() < .22
            tilt = rnd.choice([0, 0, 0, -8, 8, -12, 12]) if front not in ('eyes', 'salute', 'peace') else 0
            cy = 92 if arms == 'high' else 80
            seed = rnd.random()
            def mk(arms=arms, front=front, f=f, d=d, acc=acc, side=side, say=say, tilt=tilt, cy=cy, seed=seed, g=g):
                random.seed(seed)
                deco = DECO[d][0](*side)
                if not say and random.random() < .5: deco += DECO[d][0](200 - side[0] - 10, side[1] + 8)
                fore = bubble(200 - side[0] - 4, 40, random.choice(SAY[g])) if say else ''
                return combo(arms=arms, front=front, face=f, back=deco, acc=_acc(acc) if cy == 80 else '', fore=fore, tilt=tilt, cy=cy)
            lab = f'{FACE_JA[f]}{FRONT_JA[front] if front else ARM_JA[arms]}{DECO[d][1]}' + (f'・{ACC[acc]}' if acc and cy == 80 else '')
            P[name] = (lab, g, mk)
generate()

if __name__ == '__main__':
    meta = {}
    for k, (label, group, f) in P.items():
        open(f'public/mascot/{k}.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">{f()}</svg>')
        meta[k] = {'label': label, 'group': group}
    json.dump(meta, open('public/mascot/poses.json', 'w'), ensure_ascii=False, indent=0)
    print(len(P), 'poses')
