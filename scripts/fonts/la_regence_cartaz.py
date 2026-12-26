"""La Regence Cartaz: Anton (OFL) with the corners filled by ink, as letters printed by silk screen on a sack.

Usage: python3 carimbo.py <anton.ttf|woff2> <out.woff2> [radius]
"""
import sys, math
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
src, out = sys.argv[1:3]; R = float(sys.argv[3]) if len(sys.argv) > 3 else 16
f = TTFont(src); gs = f.getGlyphSet(); glyf = f['glyf']; upm = f['head'].unitsPerEm; R = R * upm / 1000
def segs(contour):
    """Contours as closed lists of segments: ('l', a, b) or ('q', a, c, b)."""
    s = []; start = cur = None
    for op, pts in contour:
        if op == 'moveTo': start = cur = pts[0]
        elif op == 'lineTo':
            if pts[0] != cur: s.append(('l', cur, pts[0]))
            cur = pts[0]
        elif op == 'qCurveTo':
            pts = list(pts)
            if pts[-1] is None: # closed curve with no on-curve point
                offs = pts[:-1]; mids = [((offs[i][0]+offs[(i+1)%len(offs)][0])/2, (offs[i][1]+offs[(i+1)%len(offs)][1])/2) for i in range(len(offs))]
                cur = mids[-1]; start = cur
                for o, m in zip(offs, mids): s.append(('q', cur, o, m)); cur = m
                continue
            offs, end = pts[:-1], pts[-1]
            for i, o in enumerate(offs):
                e = end if i == len(offs)-1 else ((o[0]+offs[i+1][0])/2, (o[1]+offs[i+1][1])/2)
                s.append(('q', cur, o, e)); cur = e
        elif op in ('closePath', 'endPath'):
            if cur != start: s.append(('l', cur, start))
    return s
lerp = lambda a, b, t: (a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t)
def length(s):
    if s[0] == 'l': return math.dist(s[1], s[2])
    p = [lerp(lerp(s[1], s[2], t/8), lerp(s[2], s[3], t/8), t/8) for t in range(9)]; return sum(math.dist(p[i], p[i+1]) for i in range(8))
def direction(s, end):
    a, b = (s[-2], s[-1]) if end else (s[1], s[2])
    if a == b: a, b = s[1], s[-1]
    return math.atan2(b[1]-a[1], b[0]-a[0])
def cut(s, t0, t1):
    if s[0] == 'l': return ('l', lerp(s[1], s[2], t0), lerp(s[1], s[2], t1))
    a, c, b = s[1:]; pt = lambda t: lerp(lerp(a, c, t), lerp(c, b, t), t)
    return ('q', pt(t0), lerp(lerp(a, c, t0), lerp(c, b, t0), t1), pt(t1))
def soften(s):
    n = len(s); L = [length(x) for x in s]; r = [0]*n  # r[i]: corner between s[i-1] and s[i]
    for i in range(n):
        turn = abs((direction(s[i], False) - direction(s[i-1], True) + math.pi) % (2*math.pi) - math.pi)
        if turn > math.radians(28): r[i] = min(R, L[i]*.42, L[i-1]*.42)
    o = []
    for i in range(n):
        a, b = r[i], r[(i+1) % n]; o.append((cut(s[i], a/L[i] if L[i] else 0, 1 - (b/L[i] if L[i] else 0)), s[i][-1], b > 0))
    return o
for name in f.getGlyphOrder():
    if glyf[name].numberOfContours <= 0: continue
    rec = DecomposingRecordingPen(gs); gs[name].draw(rec); cs, c = [], []
    for v in rec.value:
        c.append(v)
        if v[0] in ('closePath', 'endPath'): cs.append(c); c = []
    pen = TTGlyphPen(None); q = lambda p: (round(p[0]), round(p[1]))
    for c in cs:
        s = segs(c)
        if len(s) < 2: continue
        o = soften(s); pen.moveTo(q(o[0][0][1]))
        for i, (g, corner, rounded) in enumerate(o):
            pen.lineTo(q(g[2])) if g[0] == 'l' else pen.qCurveTo(q(g[2]), q(g[3]))
            if rounded: pen.qCurveTo(q(corner), q(o[(i+1) % len(o)][0][1]))
        pen.closePath()
    adv = f['hmtx'][name][0]; glyf[name] = pen.glyph(); glyf[name].recalcBounds(glyf); f['hmtx'][name] = (adv, glyf[name].xMin)
# Capitals wear a lower, flatter accent, so two lines of a title can stay close. In Portuguese almost every title has one.
import unicodedata
cmap = f.getBestCmap()
for code, name in cmap.items():
    parts = unicodedata.normalize('NFD', chr(code))
    if len(parts) != 2 or not parts[0].isupper() or parts[1] == '\u0327' or not glyf[name].isComposite(): continue
    base, *marks = glyf[name].components
    top = glyf[base.glyphName].yMax
    for m in marks:
        g = glyf[m.glyphName]; low, high = g.yMin + m.y, g.yMax + m.y
        flat = .78; m.transform = [[1, 0], [0, flat]]
        m.y = round(top + .035 * upm - g.yMin * flat); m.flags &= ~0x0200  # its own metrics stay with the base
    glyf[name].recalcBounds(glyf)
for t in ('fpgm', 'prep', 'cvt ', 'gasp', 'hdmx', 'VDMX', 'LTSH'):
    if t in f: del f[t]
for r in f['name'].names:
    if r.nameID in (1, 3, 4, 6, 16): r.string = {1: 'La Regence Cartaz', 3: 'LaRegenceCartaz-1', 4: 'La Regence Cartaz', 6: 'LaRegenceCartaz-Regular', 16: 'La Regence Cartaz'}[r.nameID]
f.flavor = 'woff2'; f.save(out); import os; print(out, os.path.getsize(out))
