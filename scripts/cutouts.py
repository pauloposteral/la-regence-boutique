"""Packs cut from their photos, whole and with a soft shadow, to stand on the colors of the store.
usage: python3 scripts/cutouts.py <folder with the cut PNGs> <public/images/loja> [names]   (cut with rembg, model isnet-general-use)
"""
import sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

SRC, OUT = sys.argv[1:3]
ONLY = sys.argv[3:]
WIDTHS = (240, 480, 800)
# name: (file, outline that leaves the neighbours out or None)
CUTS = {
    "caramelo-pacote": ("caramelo-250g-espresso-1120", [(225, 200), (870, 200), (872, 420), (840, 700), (819, 880), (817, 1137), (700, 1190), (500, 1200), (290, 1172), (280, 1140), (200, 500)]),
    "mel-pacote-v2": ("mel-500g-mesa-1600", [(700, 480), (1160, 480), (1160, 1860), (980, 1850), (760, 1822), (636, 1812), (636, 1500), (620, 1100)]),
    "caramelo-composto": ("caramelo-250g-mesa-1600", None),
    "mel-composto-v2": ("mel-500g-mesa-1600", None),
    "clube-caixa": ("clube-mesa-1200", None),
}

# What the automatic cut leaves half transparent on the table of the LR Mel, drawn by hand over the photo, in its pixels.
# Beans: (center, half width and height, turn in degrees). They come back whole.
BEANS = {"mel-composto-v2": [
    ((248, 1864), (27, 16), -18), ((296, 1843), (27, 16), 3), ((343, 1876), (27, 16), 8), ((416, 1907), (28, 16), 7),
    ((604, 1837), (26, 14), 3), ((611, 1849), (20, 13), 0), ((596, 1868), (29, 14), -10), ((644, 1856), (27, 15), 25),
    ((664, 1843), (23, 15), 10), ((700, 1865), (27, 15), 3), ((653, 1881), (24, 20), 10), ((585, 1894), (29, 16), -5),
]}
# The table around the foot of the bowl and of the pack goes away: (box, outline of what stays inside it)
TABLE = {"mel-composto-v2": [
    ((280, 1742, 622, 1960), [(304, 1742), (319, 1784), (339, 1812), (372, 1839), (394, 1850), (422, 1856), (461, 1858), (505, 1853), (539, 1839), (558, 1827), (580, 1802), (600, 1773), (609, 1742)]),
    ((622, 1814, 762, 1960), []),
    ((180, 1800, 280, 1960), []),
]}
# Things at different distances: each one stands on its own shadow, or the one at the back seems to float.
OWN_SHADOW = {"mel-composto-v2", "mel-pacote-v2"}


def by_hand(name, photo, alpha):
    if name not in BEANS: return alpha
    light = np.asarray(photo.convert("RGB")).astype(np.float32) @ np.array([.299, .587, .114], np.float32)
    mask = np.asarray(alpha).copy()
    for (left, top, right, bottom), outline in TABLE[name]:
        stays = np.zeros_like(mask)
        if outline: cv2.fillPoly(stays, [np.array(outline)], 255, cv2.LINE_AA)
        mask[top:bottom, left:right] = np.minimum(np.maximum(mask, 235), stays)[top:bottom, left:right]
    for center, half, turn in BEANS[name]:
        near = np.zeros_like(mask)
        cv2.ellipse(near, center, (half[0] + 2, half[1] + 2), turn, 0, 360, 255, -1)
        core = np.zeros_like(mask)
        cv2.ellipse(core, center, (half[0] - 5, half[1] - 4), turn, 0, 360, 255, -1)
        bean = ((light < 112) & (near > 0) | (core > 0)).astype(np.uint8)
        bean = cv2.morphologyEx(bean, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) * 255
        mask = np.maximum(mask, cv2.GaussianBlur(bean, (0, 0), 0.9))
    return Image.fromarray(mask)


def shadow_under(piece, size, side, foot, own):
    w, h = piece.size
    shade = Image.new("L", size, 0)
    if not own:
        ImageDraw.Draw(shade).ellipse((side + w * 0.02, h - h * 0.075, side + w * 0.98, h + foot * 0.3), fill=135)
        return shade.filter(ImageFilter.GaussianBlur(h * 0.016))
    solid = (np.asarray(piece.getchannel("A")) > 130).astype(np.uint8)
    count, parts, boxes, _ = cv2.connectedComponentsWithStats(solid, connectivity=8)
    for part, (x, y, width, height, area) in enumerate(boxes[1:count].tolist(), 1):
        if area < 250: continue
        # Only what touches the table: the handle of the spoon hangs in the air.
        foot_of = np.flatnonzero((parts[y + height - max(4, height // 9):y + height] == part).any(axis=0))
        x, width = int(foot_of[0]), int(foot_of[-1] - foot_of[0])
        base, tall = side + x, max(8, min(width * 0.11, h * 0.05))
        layer = Image.new("L", size, 0)
        ImageDraw.Draw(layer).ellipse((base + width * 0.02, y + height - tall * 0.95, base + width * 0.98, y + height + tall * 0.35), fill=165)
        shade = ImageChops.lighter(shade, layer.filter(ImageFilter.GaussianBlur(tall * 0.22)))
    return shade


for name, (source, outline) in CUTS.items():
    if ONLY and name not in ONLY: continue
    photo = Image.open(f"{SRC}/{source}.png").convert("RGBA")
    alpha = photo.getchannel("A").point(lambda v: 0 if v < 60 else v)
    # WHY the color of the photo: the file of the cut is black where the cut took something out.
    photo = Image.open(f"{OUT}/{source}.webp").convert("RGBA").resize(photo.size)
    alpha = by_hand(name, photo, alpha)
    if outline:
        keep = Image.new("L", photo.size, 0); ImageDraw.Draw(keep).polygon(outline, fill=255)
        alpha = ImageChops.multiply(alpha, keep.filter(ImageFilter.GaussianBlur(0.8)))
    photo.putalpha(alpha)
    piece = photo.crop(alpha.point(lambda v: 255 if v > 130 else 0).getbbox())
    w, h = piece.size; side, foot = round(w * 0.05), round(h * 0.055)
    canvas = Image.new("RGBA", (w + 2 * side, h + foot), (0, 0, 0, 0))
    shade = shadow_under(piece, canvas.size, side, foot, name in OWN_SHADOW)
    canvas.paste(Image.new("RGBA", canvas.size, (24, 14, 28, 255)), (0, 0), shade)
    canvas.alpha_composite(piece, (side, 0))
    for width in WIDTHS:
        if width > canvas.width * 1.15: continue
        small = canvas.resize((width, round(canvas.height * width / canvas.width)), Image.LANCZOS)
        small.save(f"{OUT}/{name}-{width}.webp", quality=88, method=6, alpha_quality=92)
    print(name, canvas.size)
