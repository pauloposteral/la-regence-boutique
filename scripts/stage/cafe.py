"""The café around the 3D packs (src/lib/stage, StageSet), from the pictures painted at Higgsfield: the four beans, the heaps of each grind, the caramels and
the honey, the corners in the color of each pack, and how each foil answers to the light. `paint.py` comes first: the reliefs are read from its packs.
usage: python3 scripts/stage/cafe.py <folder with the paintings> <public/images/palco>
The shadow of the leaves (folhas-v3) and the café that shines on the foil (reflexo-v3) are the paintings, only made smaller.
After a change in the beans, draw them in the air again: scripts/stage/tumble.
"""

import sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

PAINTED, OUT = map(Path, sys.argv[1:3])
S = 192


def painting(name):
    image = cv2.imread(str(PAINTED / name))
    assert image is not None, name
    return image


def save(bgr, a, n, q=82):
    Image.fromarray(np.dstack([bgr[..., ::-1], a])).save(OUT / f"{n}.webp", quality=q, method=6, alpha_quality=88)
    print(n, bgr.shape)


def bleed(img, a):
    """past its edge the color of the thing goes on, or the white of the table would show around it"""
    solid = (cv2.erode(a, np.ones((5, 5), np.uint8)) > 235).astype(np.uint8)
    _, lab = cv2.distanceTransformWithLabels(1 - solid, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    col = np.zeros((lab.max() + 1, 3), np.uint8)
    col[lab[solid > 0]] = img[solid > 0]
    return np.where((solid > 0)[..., None], img, col[lab])


def trim(img, a, w, pad=6):
    ys, xs = np.where(a > 20)
    x0, x1, y0, y1 = max(0, xs.min() - pad), xs.max() + pad, max(0, ys.min() - pad), ys.max() + pad // 2
    i, m = img[y0:y1, x0:x1], a[y0:y1, x0:x1]
    h = round(i.shape[0] * w / i.shape[1])
    return cv2.resize(i, (w, h), interpolation=cv2.INTER_AREA), cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA)


def polar_bean(cell):
    hsv = cv2.cvtColor(cell, cv2.COLOR_BGR2HSV)
    lab = cv2.cvtColor(cell, cv2.COLOR_BGR2LAB)
    # brown: warm (b, a high) or really dark
    m = (((lab[..., 2] > 140) & (lab[..., 1] > 131)) | (hsv[..., 2] < 70)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    c = max(cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)
    hull = cv2.convexHull(c)
    solid = np.zeros(m.shape, np.uint8)
    cv2.fillPoly(solid, [hull], 255)
    M = cv2.moments(solid, True)
    cx, cy = M["m10"] / M["m00"], M["m01"] / M["m00"]
    p = hull[:, 0, :].astype(np.float32)
    # the edge at each angle
    dense = []
    for a, b in zip(p, np.roll(p, -1, 0)):
        n = max(2, int(np.hypot(*(b - a))))
        dense += [a + (b - a) * t for t in np.linspace(0, 1, n, endpoint=False)]
    d = np.array(dense) - [cx, cy]
    ang = np.arctan2(d[:, 1], d[:, 0])
    r = np.hypot(d[:, 0], d[:, 1])
    o = np.argsort(ang)
    g = np.linspace(-1, 1, S, dtype=np.float32)
    x, y = np.meshgrid(g, g)
    # in the sheet the long side is along the width: turned a quarter
    th = np.arctan2(-x, y)  # target (x,y) -> source direction (y, -x)
    rad = np.minimum(np.hypot(x, y) / 0.96, 1.0)
    R = np.interp(th, np.concatenate([ang[o] - 2 * np.pi, ang[o], ang[o] + 2 * np.pi]), np.tile(r[o], 3))
    sx = (cx + R * 0.955 * rad * np.cos(th)).astype(np.float32)
    sy = (cy + R * 0.955 * rad * np.sin(th)).astype(np.float32)
    k = max(1, int(max(cell.shape[:2]) / S / 1.2))
    soft = cv2.GaussianBlur(cell, (0, 0), k * 0.5)
    return cv2.remap(soft, sx, sy, cv2.INTER_LINEAR)


def matte(bean):
    """the light painted on it goes out, the pores stay"""
    lab = cv2.cvtColor(bean, cv2.COLOR_BGR2LAB).astype(np.float32)
    L = lab[..., 0] + 6
    blur = cv2.GaussianBlur(L, (0, 0), S * 0.11)
    lab[..., 0] = np.clip(L * (L.mean() / blur) ** 0.8 - 6, 0, 255)
    # where the lamp washed the color out, the brown of the bean comes back
    for k in (1, 2):
        far = cv2.GaussianBlur(lab[..., k], (0, 0), S * 0.09)
        lab[..., k] += (np.percentile(lab[..., k], 62) - far) * 0.7
    return cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)


def skin(bean):
    """the painter made the skin inside the cut of metal: it is a dark slit with a thread of pale straw"""
    lab = cv2.cvtColor(bean, cv2.COLOR_BGR2LAB).astype(np.float32)
    m = ((lab[..., 2] < 141) & (lab[..., 0] > 88)).astype(np.uint8)
    band = np.zeros_like(m)
    band[int(S * 0.27) : int(S * 0.73)] = 1
    m = cv2.morphologyEx(m * band, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, l, st, _ = cv2.connectedComponentsWithStats(m)
    i = 1 + int(np.argmax(st[1:, 2]))
    m = (l == i).astype(np.uint8)
    m = cv2.dilate(m, np.ones((5, 5), np.uint8))
    deep = cv2.distanceTransform(m, cv2.DIST_L2, 5)
    deep /= max(1, deep.max())
    g = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.3)[..., None]
    thread = np.clip((deep - 0.45) / 0.4, 0, 1) * (0.55 + 0.45 * np.clip((lab[..., 0] - 120) / 90, 0, 1))
    x = lab.copy()
    x[..., 0] = 22 + thread * 108
    x[..., 1] = 134 + thread * 2
    x[..., 2] = 138 + thread * 14
    return cv2.cvtColor(np.clip(lab * (1 - g) + x * g, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)


def heap(img):
    """dark coffee over white: how dark says how much of it there is"""
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32)
    L = lab[..., 0]
    warm = np.hypot(lab[..., 1] - 128, lab[..., 2] - 128)
    a = np.clip((128 - L) / 42, 0, 1)
    a = np.maximum(a, np.clip((warm - 18) / 10, 0, 1) * (L < 150))
    m = (a > 0.5).astype(np.uint8)
    n, l, st, _ = cv2.connectedComponentsWithStats(cv2.dilate(m, np.ones((9, 9), np.uint8)))
    k = 1 + np.argmax(st[1:, 4])
    near = cv2.dilate((l == k).astype(np.uint8), np.ones((61, 61), np.uint8))
    a *= near
    big = (l == k).astype(np.uint8) & m
    c = cv2.morphologyEx(big, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))
    a = np.maximum(a, cv2.erode(c, np.ones((9, 9), np.uint8))) * np.clip((150 - L) / 26, 0, 1)
    whole = cv2.morphologyEx(big, cv2.MORPH_CLOSE, np.ones((81, 81), np.uint8))
    a = np.maximum(a, cv2.erode(whole, np.ones((71, 71), np.uint8)))
    return (a * 255).astype(np.uint8)


def cell(img, W=384, H=240, tone=None):
    a = heap(img)
    im = bleed(img, a)
    ys, xs = np.where(cv2.morphologyEx((a > 128).astype(np.uint8), cv2.MORPH_OPEN, np.ones((21, 21), np.uint8)) > 0)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    body = x1 - x0
    s = (W / 1.42) / body
    cx = (x0 + x1) / 2
    M = np.float32([[s, 0, W / 2 - cx * s], [0, s, H - 6 - y1 * s]])
    im = cv2.GaussianBlur(im, (0, 0), 0.42 / s)
    a = cv2.GaussianBlur(a, (0, 0), 0.42 / s)
    c = cv2.warpAffine(im, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    m = cv2.warpAffine(a, M, (W, H), flags=cv2.INTER_LINEAR)
    if tone is not None:
        lab = cv2.cvtColor(c, cv2.COLOR_BGR2LAB).astype(np.float32)
        sel = m > 200
        now = lab[sel].mean(0)
        lab[..., 0] = lab[..., 0] * (tone[0] / now[0])
        lab[..., 1:] += np.array(tone[1:]) - now[1:]
        c = cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)
    return np.dstack([c, m]), (y1 - y0) / body


def caramel():
    im = cv2.resize(painting("caramelos.png"), (2304, 1728), interpolation=cv2.INTER_AREA)
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32)
    chroma = np.hypot(lab[..., 1] - 128, lab[..., 2] - 128)
    a = np.clip((chroma - 22) / 16, 0, 1)
    a[:, :950] = 0
    a[:480] = 0
    m = (a > 0.5).astype(np.uint8)
    n, l, st, _ = cv2.connectedComponentsWithStats(m)
    k = 1 + np.argmax(st[1:, 4])
    keep = cv2.dilate((l == k).astype(np.uint8), np.ones((9, 9), np.uint8))
    fill = np.zeros_like(m)
    cv2.drawContours(fill, cv2.findContours((l == k).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], -1, 1, -1)
    a = np.maximum(a * keep, cv2.erode(fill, np.ones((5, 5), np.uint8)))
    a = (cv2.GaussianBlur(a, (0, 0), 1) * 255).astype(np.uint8)
    i, m = trim(bleed(im, a), a, 420)
    save(i, m, "caramelos-v3")


def honey():
    im = cv2.resize(painting("mel.png"), (1600, 1200), interpolation=cv2.INTER_AREA)
    m = np.full(im.shape[:2], cv2.GC_BGD, np.uint8)
    # by hand: the bowl and the dipper, a little outside; and what is surely inside
    out = np.array(
        [
            (612, 690),
            (640, 620),
            (700, 585),
            (790, 568),
            (800, 540),
            (796, 480),
            (830, 410),
            (930, 390),
            (1080, 280),
            (1240, 190),
            (1310, 195),
            (1320, 245),
            (1180, 350),
            (1010, 480),
            (990, 540),
            (960, 575),
            (1060, 600),
            (1120, 670),
            (1125, 740),
            (1072, 850),
            (1010, 908),
            (950, 932),
            (872, 942),
            (790, 928),
            (712, 880),
            (640, 790),
        ],
        np.int32,
    )
    cv2.fillPoly(m, [out], cv2.GC_PR_FGD)
    sure = np.zeros(m.shape, np.uint8)
    cv2.ellipse(sure, (870, 712), (222, 112), 0, 0, 360, 255, -1)
    cv2.ellipse(sure, (870, 780), (175, 140), 0, 0, 180, 255, -1)
    cv2.line(sure, (950, 430), (1270, 225), 255, 14)
    cv2.ellipse(sure, (900, 485), (68, 68), 0, 0, 360, 255, -1)
    cv2.rectangle(sure, (866, 560), (888, 700), 255, -1)
    m[sure > 0] = cv2.GC_FGD
    b, f = np.zeros((1, 65)), np.zeros((1, 65))
    cv2.grabCut(im, m, None, b, f, 6, cv2.GC_INIT_WITH_MASK)
    g = np.isin(m, (1, 3)).astype(np.uint8)
    g = cv2.morphologyEx(g, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    g = cv2.morphologyEx(g, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, l, st, _ = cv2.connectedComponentsWithStats(g)
    g = (l == 1 + np.argmax(st[1:, 4])).astype(np.float32)
    a = (np.clip(cv2.GaussianBlur(g, (0, 0), 2.2) * 1.6 - 0.45, 0, 1) * 255).astype(np.uint8)
    i, m = trim(bleed(im, a), a, 460)
    save(i, m, "pote-de-mel-v3")


def rd(n):
    return cv2.cvtColor(np.asarray(Image.open(OUT / f"{n}.webp").convert("RGB")), cv2.COLOR_RGB2BGR)


def surface(art, label, blank=None, w=1024):
    im = cv2.resize(art, (w, round(art.shape[0] * w / art.shape[1])), interpolation=cv2.INTER_AREA)
    H, W = im.shape[:2]
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(int)
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32)
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    dark = (lab[..., 0] < 95) & (np.abs(lab[..., 2] - 128) < 16)
    gold = (h >= 16) & (h <= 32) & (s > 70) & (v > 105)
    orange = (h >= 6) & (h < 16) & (s > 120) & (v > 110)
    m = np.zeros((H, W), bool)
    for x0, y0, x1, y1 in label:
        m[int(y0 * H) : int(y1 * H), int(x0 * W) : int(x1 * W)] = True
    paper = m & gold
    ink = cv2.dilate((dark | (v < 95)).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    thin = cv2.morphologyEx(gold.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((13, 13), np.uint8)) > 0
    rough = np.full((H, W), 0.44, np.float32)
    metal = np.full((H, W), 0.3, np.float32)
    rough[orange] = 0.42
    metal[orange] = 0.3
    rough[gold] = 0.3
    metal[gold] = 0.88
    rough[thin & ~gold] = 0.75
    metal[thin & ~gold] = 0
    rough[gold & ink & thin] = 0.4
    metal[gold & ink & thin] = 0.55
    rough[paper] = 0.62
    metal[paper] = 0.05
    if blank is None:
        L = lab[..., 0]
        pr = cv2.dilate((~dark).astype(np.uint8), np.ones((5, 5), np.uint8))
        small = cv2.inpaint(np.clip(L, 0, 255).astype(np.uint8), pr, 5, cv2.INPAINT_TELEA).astype(np.float32)
    else:
        small = cv2.resize(cv2.cvtColor(blank, cv2.COLOR_BGR2GRAY), (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)
    hp = small - cv2.GaussianBlur(small, (0, 0), W * 0.03)
    hp = cv2.GaussianBlur(hp, (0, 0), 1.2)
    hp = np.clip(hp / (np.percentile(np.abs(hp), 98) + 1e-3), -1, 1) * 0.5 + 0.5
    return np.dstack([cv2.GaussianBlur(metal, (0, 0), 0.8), cv2.GaussianBlur(rough, (0, 0), 0.8), hp]) * 255


def blank_front(path, box, shape):
    """the bare foil of the same pack, laid over the printed one by its outline"""
    i = painting(path)
    H, W = i.shape[:2]
    x0, y0, x1, y1 = box
    return cv2.resize(i[int(y0 * H) : int(y1 * H), int(x0 * W) : int(x1 * W)], shape, interpolation=cv2.INTER_AREA)


def bumps(gray, sig, soft=1.0):
    g = gray.astype(np.float32)
    d = cv2.GaussianBlur(g, (0, 0), soft) - cv2.GaussianBlur(g, (0, 0), sig)
    return np.clip(d / (np.percentile(np.abs(d), 97) + 1e-3), -1, 1)


def mel():
    art = rd("mel-v2")
    r = surface(art, [])
    H, W = r.shape[:2]
    # only the folds of the foil, without the letters: they are ink and not relief
    im = cv2.resize(art, (W, H), interpolation=cv2.INTER_AREA)
    L = cv2.cvtColor(im, cv2.COLOR_BGR2LAB)[..., 0]
    y, x = np.mgrid[0:H, 0:W]
    front = (x > W * 360 / 1560) & (x < W * 1080 / 1560)
    side = x < W * 360 / 1560
    out = L.copy()
    for zone, bad in ((front, L > 70), (side, (L < 120))):
        z = cv2.dilate((zone & bad).astype(np.uint8), np.ones((9, 9), np.uint8))
        k = L.astype(np.float32) * (1 - z)
        a = cv2.GaussianBlur(k * zone, (0, 0), 9) / (cv2.GaussianBlur(((1 - z) * zone).astype(np.float32), (0, 0), 9) + 1e-3)
        out = np.where(zone & (z > 0), a, out)
    r[..., 2] = (bumps(out.astype(np.float32), W * 0.022, 1.4) * 0.45 + 0.5) * 255
    Image.fromarray(np.clip(r, 0, 255).astype(np.uint8)[..., ::-1]).save(OUT / "mel-relevo-v3.webp", quality=76, method=6)


def pouch():
    """the bare foil of the same pouch says where the folds are"""
    art = rd("caramelo-v2")
    r = surface(art, [(0.09, 0.58, 0.43, 0.80)])
    H, W = r.shape[:2]
    w = W // 2
    b = blank_front("car-liso.png", (0.049, 0.041, 0.945, 0.957), (w, H))
    g = cv2.cvtColor(b, cv2.COLOR_BGR2GRAY)
    r[:, :w, 2] = (bumps(g, w * 0.05, 1.3) * 0.5 + 0.5) * 255
    # the folds of the bare foil also light the print: without them the label looked like a sticker drawn on a flat wall
    full = rd("caramelo-v2")
    fh, fw = full.shape[:2]
    hw = fw // 2
    bb = cv2.resize(g, (hw, fh), interpolation=cv2.INTER_CUBIC)
    m = bumps(bb, hw * 0.06, 2.0)
    m = np.sign(m) * np.abs(m) ** 1.15
    f = full[:, :hw].astype(np.float32)
    up, down = np.clip(m, 0, 1)[..., None], np.clip(-m, 0, 1)[..., None]
    f = f * (1 - 0.38 * down)
    f = f + (255 - f) * up * np.array([0.17, 0.15, 0.16], np.float32) * (0.55 + 0.45 * (f.mean(2, keepdims=True) < 90))
    full[:, :hw] = np.clip(f, 0, 255).astype(np.uint8)
    Image.fromarray(full[..., ::-1]).save(OUT / "caramelo-v3.webp", quality=84, method=6)
    # the gold is printed over the foil: it stands a little above it
    gold = cv2.GaussianBlur((r[..., 0] > 150).astype(np.float32), (0, 0), 1.0)
    r[..., 2] = np.clip(r[..., 2] + gold * 16, 0, 255)
    Image.fromarray(np.clip(r, 0, 255).astype(np.uint8)[..., ::-1]).save(OUT / "caramelo-relevo-v3.webp", quality=78, method=6)


def beans():
    im = cv2.resize(painting("graos-a.png"), (2304, 1728), interpolation=cv2.INTER_AREA)
    rows = []
    for (a, b), (c, d) in (((30, 590), (50, 590)), ((600, 1160), (630, 1170)), ((1170, 1705), (1215, 1745)), ((1715, 2260), (1750, 2275))):
        rows.append(np.concatenate([matte(skin(polar_bean(im[0:655, a:b]))), matte(polar_bean(im[655:1295, c:d]))], 1))
    # One natural cut, from the other painting.
    other = cv2.resize(painting("graos-b.png"), (2400, 1800), interpolation=cv2.INTER_AREA)
    rows[3] = np.concatenate([matte(polar_bean(other[670:1440, 1805:2395])), rows[3][:, S:]], 1)
    Image.fromarray(np.concatenate(rows, 0)[..., ::-1]).save(OUT / "graos-v3.webp", quality=86, method=6)


def heaps():
    """in the order of HEAPS (layout.ts), all in the color of the same coffee"""
    cells = []
    for name, tone in (
        ("monte-grossa.png", (54, 136, 139)),
        ("monte-media.png", (46, 137, 139)),
        ("monte-fina.png", (47, 135, 139)),
        ("monte-extra.png", (53, 136, 141)),
    ):
        im = painting(name)
        scale = 2304 / im.shape[1]
        cells.append(cell(cv2.resize(im, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA) if scale < 1 else im, tone=tone)[0])
    sheet = np.concatenate(cells, 1)
    Image.fromarray(np.dstack([sheet[..., 2::-1], sheet[..., 3]])).save(OUT / "montes-v3.webp", quality=82, alpha_quality=90, method=6)


def corners():
    for name in ("verde", "amarelo", "cereja"):
        im = painting(f"canto-{name}.png")
        side = im.shape[0]
        for (x0, x1, y0, y1, w, h), tall, quality in (((0.11, 0.985, 0.36, 0.9, 1120, 691), "", 72), ((0.2, 0.70, 0.0, 0.9375, 768, 1440), "-alto", 70)):
            part = cv2.resize(im[int(y0 * side) : int(y1 * side), int(x0 * side) : int(x1 * side)], (w, h), interpolation=cv2.INTER_AREA)
            Image.fromarray(part[..., ::-1]).save(OUT / f"canto-{name}-v3{tall}.webp", quality=quality, method=6)


if __name__ == "__main__":
    for part in (beans, heaps, caramel, honey, corners, pouch, mel):
        part()
