"""The art of each pack, flattened from its photos, for the 3D pack (src/lib/stage/packGeometry.ts).
usage: python3 scripts/stage/packs.py <folder with the cut PNGs> <public/images/loja> <public/images/palco>
Only what the photos show is used. The back of the pack was never photographed, so the 3D pack does not turn far enough to show it.
"""
import json
import sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

CUTS, PHOTOS, OUT = map(Path, sys.argv[1:4])
OUT.mkdir(parents=True, exist_ok=True)


def photo(name):
    return cv2.cvtColor(np.asarray(Image.open(PHOTOS / f"{name}.webp").convert("RGB")), cv2.COLOR_RGB2BGR)


def along(points, count):
    """The points of a line drawn by hand, evenly spread from top to bottom."""
    points = np.array(points, np.float32)
    y = np.linspace(points[0, 1], points[-1, 1], count)
    # Smooth, or each hand-picked point would leave a crease in the art.
    x = np.interp(y, points[:, 1], points[:, 0])
    x = cv2.GaussianBlur(np.pad(x, 60, mode="edge").reshape(-1, 1).astype(np.float32), (0, 0), 14).ravel()[60:-60]
    return np.stack([x, y], 1).astype(np.float32)


def flatten(image, left, right, width, height):
    """A face between two lines becomes a rectangle."""
    a, b = along(left, height), along(right, height)
    t = np.linspace(0, 1, width, dtype=np.float32)[None, :, None]
    where = a[:, None, :] * (1 - t) + b[:, None, :] * t
    return cv2.remap(image, where[..., 0], where[..., 1], cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)


PLAIN = 24  # pixels of plain foil at the right of the art, for the back and the base


def with_plain(image, columns):
    """The color of the foil at each height, without the art: the median of columns where there is only foil."""
    plain = np.median(np.concatenate([image[:, a:b] for a, b in columns], 1), axis=1).astype(np.float32)
    plain = cv2.GaussianBlur(plain[:, None], (0, 0), 1, sigmaY=14)
    return np.concatenate([image, np.repeat(plain, PLAIN, 1).clip(0, 255).astype(np.uint8)], 1)


def save(image, name, quality=88):
    Image.fromarray(cv2.cvtColor(image, cv2.COLOR_BGR2RGB)).save(OUT / f"{name}.webp", quality=quality, method=6)
    print(name, image.shape[1], "x", image.shape[0], (OUT / f"{name}.webp").stat().st_size // 1024, "KB")


# LR Mel: a bag with four seams. The front and the right side come from one photo, the left side from the other.
H, FRONT, SIDE = 1600, 512, 144
table, bar = photo("mel-500g-mesa-1600"), photo("mel-500g-coado-1120")
front_left = [(704, 531), (684, 610), (664, 720), (659, 900), (656, 1200), (655, 1500), (654, 1720), (650, 1790)]
front_right = [(1096, 533), (1090, 640), (1073, 760), (1059, 900), (1050, 1100), (1046, 1300), (1045, 1500), (1047, 1700), (1051, 1822)]
side_right = [(1112, 533), (1122, 640), (1128, 760), (1127, 900), (1123, 1200), (1119, 1500), (1117, 1700), (1121, 1806)]
side_left = [(258, 168), (247, 240), (241, 330), (243, 600), (247, 900), (243, 1100), (241, 1232)]
fold_left = [(263, 170), (281, 250), (295, 340), (302, 500), (305, 800), (305, 1100), (303, 1240)]
mel = np.zeros((H, SIDE + FRONT + SIDE, 3), np.uint8)
def moved(line, by): return [(x + by, y) for x, y in line]


# A few pixels inside each edge: the light of the table must not come with the pack.
left = flatten(bar, moved(side_left, 9), moved(fold_left, -1), SIDE, H)
front = flatten(table, moved(front_left, 6), moved(front_right, -1), FRONT, H)
right = flatten(table, moved(front_right, 1), moved(side_right, -6), SIDE, H)
mel[:, :SIDE], mel[:, SIDE:SIDE + FRONT], mel[:, SIDE + FRONT:] = left, front, right
save(with_plain(mel, [(SIDE + 40, SIDE + 90), (SIDE + FRONT - 130, SIDE + FRONT - 70)]), "mel")

# LR Caramelo: a pouch photographed from the front. Its outline is the shape of the mesh.
cut = Image.open(CUTS / "caramelo-250g-espresso-1120.png").convert("RGBA")
outline = np.array([(225, 200), (870, 200), (872, 420), (840, 700), (819, 880), (817, 1137), (700, 1190), (500, 1200), (290, 1172), (280, 1140), (200, 500)], np.int32)
keep = np.zeros((cut.height, cut.width), np.uint8)
cv2.fillPoly(keep, [outline], 255)
alpha = cv2.min(np.asarray(cut.getchannel("A")), keep)
solid = cv2.morphologyEx((alpha > 130).astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
contour = max(cv2.findContours(solid, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)[:, 0, :].astype(np.float32)
x0, y0 = contour.min(0)
x1, y1 = contour.max(0)
corner = [int(np.argmin(contour @ np.array(w, np.float32))) for w in ((1, 1), (-1, 1), (-1, -1), (1, -1))]  # top left, top right, bottom right, bottom left


def side(start, end, count):
    size = len(contour)
    forward = [(start + i) % size for i in range((end - start) % size + 1)]
    backward = [(start - i) % size for i in range((start - end) % size + 1)]
    points = contour[forward if len(forward) < len(backward) else backward]
    points = np.stack([cv2.GaussianBlur(np.pad(points[:, k], 40, mode="reflect", reflect_type="odd").reshape(-1, 1), (0, 0), 5).ravel()[40:-40] for k in (0, 1)], 1)
    distance = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))])
    at = np.linspace(0, distance[-1], count)
    return np.stack([np.interp(at, distance, points[:, k]) for k in (0, 1)], 1)


inside = 4.5  # pixels inside the edge, where the photo is already only pack
center = (contour.min(0) + contour.max(0)) / 2
shape = {}
for name, (start, end) in {"top": (0, 1), "right": (1, 2), "bottom": (3, 2), "left": (0, 3)}.items():
    points = side(corner[start], corner[end], 25)
    away = points - center
    points = points - away / np.linalg.norm(away, axis=1, keepdims=True) * inside
    shape[name] = [[round(float((x - x0) / (x1 - x0)), 4), round(float((y - y0) / (y1 - y0)), 4)] for x, y in points]
source = photo("caramelo-250g-espresso-1120")[int(y0):int(y1) + 1, int(x0):int(x1) + 1]
save(with_plain(source, [(60, 110), (source.shape[1] - 110, source.shape[1] - 60)]), "caramelo", 90)
Path("src/lib/stage/pouch.json").write_text(json.dumps({"aspect": round(float((x1 - x0) / (y1 - y0)), 4), **shape}) + "\n")
print("aspect", (x1 - x0) / (y1 - y0))
