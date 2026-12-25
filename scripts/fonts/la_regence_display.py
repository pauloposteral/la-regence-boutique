"""La Regence Display: Playfair Display Black (OFL) renamed, with coffee beans for the acute accents.

Usage: python3 scripts/fonts/la_regence_display.py <playfair-900.woff2> <out.woff2> <style> [--o]
"""
import sys, math
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.recordingPen import DecomposingRecordingPen

K = 0.5522847498
src, out, style = sys.argv[1:4]
font = TTFont(src); glyf = font['glyf']; gs = font.getGlyphSet(); cmap = font.getBestCmap()

def bean(pen, cx, cy, length, width, angle, slit, sway):
    """A bean seen from its flat side: an ellipse with the S-shaped crease cut out. `angle` in degrees, 90 is upright."""
    a = math.radians(angle); ca, sa = math.cos(a), math.sin(a)
    P = lambda u, v: (cx + u * ca - v * sa, cy + u * sa + v * ca)  # u along the bean, v across
    L, W = length / 2, width / 2
    pen.moveTo(P(L, 0))  # clockwise outline (TrueType fill)
    pen.curveTo(P(L, -K * W), P(K * L, -W), P(0, -W))
    pen.curveTo(P(-K * L, -W), P(-L, -K * W), P(-L, 0))
    pen.curveTo(P(-L, K * W), P(-K * L, W), P(0, W))
    pen.curveTo(P(K * L, W), P(L, K * W), P(L, 0))
    pen.closePath()
    e, t = L * 0.93, slit / 2  # the crease stops just inside the edge
    pen.moveTo(P(e, 0))
    pen.curveTo(P(e * .55, sway + t), P(e * .30, sway + t), P(0, t))
    pen.curveTo(P(-e * .30, -sway + t), P(-e * .55, -sway + t), P(-e, 0))
    pen.curveTo(P(-e * .55, -sway - t), P(-e * .30, -sway - t), P(0, -t))
    pen.curveTo(P(e * .30, sway - t), P(e * .55, sway - t), P(e, 0))
    pen.closePath()

def put(name, draw, width=None):
    adv, _ = font['hmtx'][name]
    tt = TTGlyphPen(None); draw(Cu2QuPen(tt, 0.8, reverse_direction=False)); g = tt.glyph(); glyf[name] = g
    g.recalcBounds(glyf); font['hmtx'][name] = (width if width is not None else adv, g.xMin)

for name in ('acutecomb', 'acute'):
    if name not in glyf.keys(): continue
    g = glyf[name]; x0, y0, x1, y1 = g.xMin, g.yMin, g.xMax, g.yMax
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2 + 6
    put(name, lambda pen: bean(pen, cx, cy, 236, 150, 52, 17, 26))
# Capitals carry their own, flatter accent.
capital = glyf[cmap[ord('É')]].components[1].glyphName
g = glyf[capital]; cx, cy = (g.xMin + g.xMax) / 2, (g.yMin + g.yMax) / 2
put(capital, lambda pen: bean(pen, cx, cy, 226, 140, 40, 16, 24))

# ss01: the "o" is a whole bean. Only for big titles, where the crease can be read.
swap = {}
for ch in 'oO':
    n = cmap[ord(ch)]; g = glyf[n]; w, h = g.xMax - g.xMin, g.yMax - g.yMin
    cx, cy = (g.xMin + g.xMax) / 2, (g.yMin + g.yMax) / 2; new = n + '.bean'
    font.setGlyphOrder(font.getGlyphOrder() + [new]) if new not in font.getGlyphOrder() else None
    font['hmtx'][new] = font['hmtx'][n]
    tt = TTGlyphPen(None); bean(Cu2QuPen(tt, 0.8, reverse_direction=False), cx, cy, h, w, 78, h * .075, w * .13)
    glyf.glyphs[new] = tt.glyph(); glyf.glyphs[new].recalcBounds(glyf); swap[n] = new
glyf.glyphOrder = font.getGlyphOrder(); font['maxp'].numGlyphs = len(font.getGlyphOrder())
from fontTools.otlLib.builder import buildLookup, buildSingleSubstSubtable
from fontTools.ttLib.tables import otTables as ot
gsub = font['GSUB'].table
gsub.LookupList.Lookup.append(buildLookup([buildSingleSubstSubtable(swap)])); gsub.LookupList.LookupCount = len(gsub.LookupList.Lookup)
rec = ot.FeatureRecord(); rec.FeatureTag = 'ss01'; rec.Feature = ot.Feature(); rec.Feature.FeatureParams = None
rec.Feature.LookupListIndex = [len(gsub.LookupList.Lookup) - 1]; rec.Feature.LookupCount = 1
gsub.FeatureList.FeatureRecord.append(rec); gsub.FeatureList.FeatureCount = len(gsub.FeatureList.FeatureRecord)
index = len(gsub.FeatureList.FeatureRecord) - 1
for script in gsub.ScriptList.ScriptRecord:
    for lang in [script.Script.DefaultLangSys] + [r.LangSys for r in script.Script.LangSysRecord]:
        if lang: lang.FeatureIndex.append(index); lang.FeatureCount = len(lang.FeatureIndex)
if 'GDEF' in font and font['GDEF'].table.GlyphClassDef:
    for new in swap.values(): font['GDEF'].table.GlyphClassDef.classDefs[new] = 1
for rec in list(font['name'].names):
    if rec.nameID in (1, 3, 4, 6, 16, 17, 18, 25): font['name'].removeNames(nameID=rec.nameID)
fam = 'La Regence Display'
for i, v in ((1, fam), (3, f'LaRegenceDisplay-{style};2026'), (4, f'{fam} {style}'), (6, f'LaRegenceDisplay-{style}')):
    font['name'].setName(v, i, 3, 1, 0x409)
font.flavor = 'woff2'; font.save(out)
