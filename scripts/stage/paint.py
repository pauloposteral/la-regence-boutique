"""The painted sheets of the 3D packs, beans and grounds (src/lib/stage), from the pictures repainted at Higgsfield.
usage: python3 scripts/stage/paint.py <folder with what was sent> <folder with the paintings> <public/images/palco>
The painting never decides where anything is: each one is laid over the picture that was sent (which came from the real photos,
see packs.py), so the logo and the lettering stay where they are on the real pack.
The backs are plain foil: nobody photographed them, and nothing is invented on them.
"""
import json
import sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

SENT, PAINTED, OUT = map(Path, sys.argv[1:4])
OUT.mkdir(parents=True, exist_ok=True)


def read(path):
    return cv2.cvtColor(np.asarray(Image.open(path).convert("RGB")), cv2.COLOR_RGB2BGR)


def save(image, name, quality):
    path = OUT / f"{name}.webp"
    Image.fromarray(cv2.cvtColor(image, cv2.COLOR_BGR2RGB)).save(path, quality=quality, method=6)
    print(name, image.shape[1], "x", image.shape[0], path.stat().st_size // 1024, "KB")


def lay_over(sent, painted, scale):
    """The painting, moved until every printed element is where it is on the picture that was sent. Comes back `scale` times larger."""
    height, width = sent.shape[:2]
    small = cv2.resize(painted, (width, height), interpolation=cv2.INTER_AREA)
    gray = [cv2.createCLAHE(3, (8, 8)).apply(cv2.cvtColor(i, cv2.COLOR_BGR2GRAY)) for i in (sent, small)]
    finder = cv2.SIFT_create(6000)
    (ka, da), (kb, db) = (finder.detectAndCompute(g, None) for g in gray)
    pairs = [m for m, n in cv2.BFMatcher().knnMatch(da, db, k=2) if m.distance < 0.78 * n.distance]
    a = np.float32([ka[m.queryIdx].pt for m in pairs])
    b = np.float32([kb[m.trainIdx].pt for m in pairs])
    move, used = cv2.findHomography(a, b, cv2.RANSAC, 3)
    print("  points in agreement:", int(used.sum()), "of", len(pairs))
    first = cv2.warpPerspective(gray[1], move, (width, height), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM).calc(gray[0], first, None)
    # Only what a whole neighborhood agrees on: the foil has no detail to follow, and a letter must not bend.
    flow = np.dstack([cv2.GaussianBlur(cv2.medianBlur(np.clip(flow[..., k], -8, 8).astype(np.float32), 5), (0, 0), 45) for k in (0, 1)])
    print("  largest correction:", round(float(np.abs(flow).max()), 1), "px")
    big = (width * scale, height * scale)
    x, y = np.meshgrid(np.arange(big[0], dtype=np.float32) / scale, np.arange(big[1], dtype=np.float32) / scale)
    flow = cv2.resize(flow, big, interpolation=cv2.INTER_LINEAR)
    x, y = x + flow[..., 0], y + flow[..., 1]
    down = move[2, 0] * x + move[2, 1] * y + move[2, 2]
    toward = painted.shape[1] / width, painted.shape[0] / height
    at = ((move[0, 0] * x + move[0, 1] * y + move[0, 2]) / down * toward[0]).astype(np.float32), ((move[1, 0] * x + move[1, 1] * y + move[1, 2]) / down * toward[1]).astype(np.float32)
    return cv2.remap(painted, *at, cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)


def is_dark(lab):
    """Dark foil without print: neither the gold of the lines nor the green of the leaves."""
    return (lab[..., 0] < 105) & (np.abs(lab[..., 2] - 128) < 14)


def even(image, share):
    """Takes out part of the light that the painting brought to the dark foil: the 3D stage has its own, and two lights fight when the pack turns."""
    lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB).astype(np.float32)
    light, foil = np.log(lab[..., 0] + 12), is_dark(lab)
    here = foil.astype(np.float32)
    small = tuple(max(8, side // 8) for side in image.shape[1::-1])
    part, whole = (cv2.GaussianBlur(cv2.resize(i, small, interpolation=cv2.INTER_AREA), (0, 0), small[0] / 14) for i in ((light - np.median(light[foil])) * here, here))
    extra = cv2.resize(part / (whole + 0.02), image.shape[1::-1], interpolation=cv2.INTER_CUBIC) * cv2.GaussianBlur(np.clip((125 - lab[..., 0]) / 25, 0, 1), (0, 0), 2)
    lab[..., 0] = np.clip(np.exp(light - share * extra) - 12, 0, 255)
    return cv2.cvtColor(lab.astype(np.uint8), cv2.COLOR_LAB2BGR)


def same_foil(image, sent):
    """The dark foil gets back the color of the real one: the painting is allowed to change its texture, not its color."""
    a, b = (cv2.cvtColor(i, cv2.COLOR_BGR2LAB).astype(np.float32) for i in (image, sent))
    for k in (1, 2):
        shift = float(np.median(b[..., k][is_dark(b)]) - np.median(a[..., k][is_dark(a)]))
        a[..., k] += shift * np.clip((130 - a[..., 0]) / 40, 0, 1) * np.clip((22 - np.abs(a[..., 2] - 128)) / 8, 0, 1)
        print("  color", "ab"[k - 1], round(shift, 1))
    return cv2.cvtColor(np.clip(a, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)


def along(points, count):
    """The points of a line drawn by hand over the painting, evenly spread from top to bottom."""
    points = np.array(points, np.float32)
    y = np.linspace(points[0, 1], points[-1, 1], count)
    x = np.interp(y, points[:, 1], points[:, 0])
    x = cv2.GaussianBlur(np.pad(x, 60, mode="edge").reshape(-1, 1).astype(np.float32), (0, 0), 14).ravel()[60:-60]
    return np.stack([x, y], 1).astype(np.float32)


def flatten(image, left, right, width, height):
    """A face between two lines becomes a rectangle."""
    a, b = along(left, height), along(right, height)
    t = np.linspace(0, 1, width, dtype=np.float32)[None, :, None]
    where = a[:, None, :] * (1 - t) + b[:, None, :] * t
    return cv2.remap(image, where[..., 0], where[..., 1], cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)


# LR Mel. The painting widened the front to the outside of its two seams, so it is cut along them and not along the picture that was sent.
HEIGHT, FRONT, SIDE, BACK = 2048, 720, 360, 480
FRONT_LEFT = [(323, 86), (316, 300), (312, 560), (308, 900), (307, 1270), (309, 1500), (310, 1900), (310, 2150), (318, 2300), (326, 2350), (312, 2420), (300, 2482)]
FRONT_RIGHT = [(1141, 86), (1143, 300), (1156, 560), (1159, 760), (1154, 1000), (1158, 1270), (1153, 1600), (1148, 1900), (1149, 2150), (1149, 2300), (1155, 2420), (1160, 2482)]


def real_label(image, sent):
    """The painting put three loose beans on the label, and the real one does not have them: that piece comes from the photo."""
    down = image.shape[0] / 2560
    region = [int(v * down) for v in (440, 2160, 760, 2460)]
    gray = [cv2.cvtColor(i, cv2.COLOR_BGR2GRAY) for i in (image, sent)]
    finder = cv2.SIFT_create(8000)
    (ka, da), (kb, db) = (finder.detectAndCompute(g, None) for g in gray)
    pairs = [m for m, n in cv2.BFMatcher().knnMatch(da, db, k=2) if m.distance < 0.75 * n.distance and 1650 * down < ka[m.queryIdx].pt[1]]
    move, used = cv2.findHomography(np.float32([ka[m.queryIdx].pt for m in pairs]), np.float32([kb[m.trainIdx].pt for m in pairs]), cv2.RANSAC, 4)
    print("  label, points in agreement:", int(used.sum()), "of", len(pairs))
    photo = cv2.warpPerspective(sent, move, image.shape[1::-1], flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)
    hole = np.zeros(image.shape[:2], np.uint8)
    for x, y, wide, tall in ((560, 2268, 74, 72), (656, 2312, 78, 80), (546, 2362, 78, 64)):
        cv2.ellipse(hole, (int(x * down), int(y * down)), (int(wide * down), int(tall * down)), 0, 0, 360, 255, -1)
    soft = cv2.GaussianBlur(hole.astype(np.float32) / 255, (0, 0), 9)[..., None]
    ring = (cv2.dilate(hole, np.ones((41, 41), np.uint8)) > 0) & (hole == 0)
    # The light of the label around the hole, on both, says how to bring the photo to the painting.
    toward = np.array([image[..., k][ring].mean() / max(1, photo[..., k][ring].mean()) for k in range(3)])
    return (image * (1 - soft) + np.clip(photo * toward, 0, 255) * soft).astype(np.uint8)


def registered(image, pouch):
    """The small mark beside the name came out as a scribble. The one of the other pack is right, and it is the same mark."""
    a, b = image.shape[0] / 2560, pouch.shape[0] / 2250
    x, y, size = int(901 * a), int(948 * a), int(28 * a)
    good = cv2.resize(pouch[int(798 * b):int(827 * b), int(982 * b):int(1011 * b)], (size, size), interpolation=cv2.INTER_AREA)
    ink = cv2.cvtColor(good, cv2.COLOR_BGR2GRAY).astype(np.float32)
    ink = np.clip((np.percentile(ink, 45) - ink) / (np.percentile(ink, 45) - ink.min()), 0, 1)[..., None]
    out = image.copy()
    hole = np.zeros(image.shape[:2], np.uint8)
    hole[y - 1:y + size + 1, x - 1:x + size + 1] = 255
    out = cv2.inpaint(out, hole, 5, cv2.INPAINT_TELEA)
    spot = out[y:y + size, x:x + size].astype(np.float32)
    out[y:y + size, x:x + size] = (spot * (1 - ink) + np.array([24, 28, 40], np.float32) * ink).astype(np.uint8)
    return out


def without_background(image, outline, inset=7):
    """Past the edge of the pack its own color goes on, so no line of the background shows around it."""
    height, width = image.shape[:2]
    pack = np.zeros((height, width), np.uint8)
    cv2.fillPoly(pack, [(outline * [width, height]).astype(np.int32)], 255)
    pack = cv2.erode(cv2.copyMakeBorder(pack, 1, 1, 1, 1, cv2.BORDER_CONSTANT), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * inset + 1, 2 * inset + 1)))[1:-1, 1:-1]
    _, nearest = cv2.distanceTransformWithLabels(255 - pack, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    colors = np.zeros((nearest.max() + 1, 3), np.uint8)
    colors[nearest[pack > 0]] = image[pack > 0]
    return np.where(pack[..., None] > 0, image, cv2.GaussianBlur(colors[nearest], (0, 0), 1.5))


# One painting with three panels of 2200 pixels: the gold side of the bag, its black back, and the foil of the back of the pouch.
SIDE_PANEL, BACK_PANEL, POUCH_PANEL = (66, 748), (868, 1500), (1552, 2199)


def printed(panel):
    """The print of a gold panel apart from its foil: how much ink there is at each point, and the foil that was under it."""
    lab = cv2.cvtColor(panel, cv2.COLOR_BGR2LAB).astype(np.float32)
    around = cv2.morphologyEx(cv2.resize(lab[..., 0], None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
    around = cv2.resize(around, panel.shape[1::-1], interpolation=cv2.INTER_LINEAR)
    mask = ((lab[..., 0] < around * 0.8) | (lab[..., 1] > 146)).astype(np.uint8) * 255
    cv2.ellipse(mask, (423, 612), (118, 118), 0, 0, 360, 255, -1)  # the disc behind the cup is as light as the foil
    foil = cv2.inpaint(panel, cv2.dilate(mask, np.ones((9, 9), np.uint8)), 7, cv2.INPAINT_TELEA)
    far = np.linalg.norm(lab - cv2.cvtColor(foil, cv2.COLOR_BGR2LAB).astype(np.float32), axis=2)
    ink = np.clip((far - 14) / 30, 0, 1) * (cv2.dilate(mask, np.ones((7, 7), np.uint8)) > 0)
    return ink, foil


def gold_side(sheet):
    """The side of LR Mel, as in the photos: the crest near the top, and below it the handwritten lines with a bean between them."""
    panel = sheet[:, :814]
    ink, foil = printed(panel)
    a, b = SIDE_PANEL
    out = cv2.resize(foil[100:1915, a:b], (SIDE, HEIGHT), interpolation=cv2.INTER_CUBIC).astype(np.float32)
    # At the top the side is folded inside the seal, which is black all around.
    out[:62] = cv2.resize(sheet[6:93, BACK_PANEL[0] + 8:BACK_PANEL[0] + 260], (SIDE, 62), interpolation=cv2.INTER_AREA)

    def stamp(rows, columns, at, scale):
        size = round((columns[1] - columns[0]) * scale), round((rows[1] - rows[0]) * scale)
        cut = slice(*rows), slice(*columns)
        alpha = cv2.resize(ink[cut], size, interpolation=cv2.INTER_AREA)[..., None]
        art = cv2.resize(panel[cut], size, interpolation=cv2.INTER_AREA)
        x = (SIDE - size[0]) // 2
        here = out[at:at + size[1], x:x + size[0]]
        here[:] = here * (1 - alpha) + art * alpha
        return at + size[1]

    stamp((466, 868), (178, 662), 450, 0.6)
    middle, wide = 420, 256
    line = (middle - wide, middle + wide)
    at = 705
    for rows in ((895, 1500), (1500, 1852), (1108, 1500), (1580, 1668)):
        at = stamp(rows, line, at, 0.7)
    return out.astype(np.uint8)


def pouch_back(sheet, front):
    """The back of LR Caramelo: the folds of the painted foil with the two colors of the front, and nothing printed on it."""
    height, width = front.shape[:2]
    a, b = POUCH_PANEL
    folds = cv2.resize(cv2.cvtColor(sheet[640:2100, a + 6:b - 6], cv2.COLOR_BGR2LAB)[..., 0], (width, height), interpolation=cv2.INTER_CUBIC).astype(np.float32)
    folds = folds / cv2.GaussianBlur(folds, (0, 0), width / 5)
    lab = cv2.cvtColor(front, cv2.COLOR_BGR2LAB).astype(np.float32)
    orange = (lab[..., 2] > 175) & (lab[..., 0] > 120) & (lab[..., 0] < 190)
    orange[:int(height * 0.72)] = False
    line = height * 0.679 + 5 * np.sin(np.linspace(0, np.pi, width))[None, :]
    rows = np.arange(height, dtype=np.float32)[:, None]
    lower = np.clip(rows - line, 0, 1)[..., None]
    base = np.median(lab[is_dark(lab)], axis=0) * (1 - lower) + np.median(lab[orange], axis=0) * lower
    base = np.repeat(base[None], height, 0) if base.ndim == 1 else base
    base[..., 0] *= folds ** np.where(lower[..., 0] > 0, 1.0, 1.7)
    back = cv2.cvtColor(np.clip(base, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR).astype(np.float32)
    # The gold line over the orange, and the zip, come from the front: they go around the pack.
    gold = np.clip(1.6 - np.abs(rows - line + 9 * height / 1561) / 1.6, 0, 1)[..., None]
    back = back * (1 - gold) + np.array([52, 150, 232], np.float32) * gold
    y0, y1 = int(height * 0.075), int(height * 0.165)
    zipped = cv2.resize(front[y0:y1, int(width * 0.3):int(width * 0.7)], (width, y1 - y0), interpolation=cv2.INTER_CUBIC)
    fade = np.clip(np.minimum(np.arange(y1 - y0), np.arange(y1 - y0)[::-1]) / 24, 0, 1)[:, None, None]
    back[y0:y1] = back[y0:y1] * (1 - fade) + zipped * fade
    return back.astype(np.uint8)


def gold_of(image, reference):
    """The same gold on the side and on the label of the front."""
    a, b = (cv2.cvtColor(i, cv2.COLOR_BGR2LAB).astype(np.float32) for i in (image, reference))
    def gold(lab): return (lab[..., 2] > 160) & (lab[..., 0] > 130)
    shift = np.median(b[gold(b)], axis=0) - np.median(a[gold(a)], axis=0)
    print("  gold", shift.round(1))
    a += np.clip((a[..., 2:] - 140) / 20, 0, 1) * shift
    a *= np.array([0.93, 1, 1.035], np.float32)  # its folds came out paler than the real gold
    return cv2.cvtColor(np.clip(a, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)


def bean_sides(picture, size=256):
    """The two sides of a bean next to each other, each one filling its disc, with its long side along the width."""
    sides = []
    for x0, y0, x1, y1 in ((80, 48, 590, 708), (718, 62, 1238, 702)):
        cut = picture[y0:y1, x0:x1]
        shape = np.linspace(-1, 1, size)
        x, y = np.meshgrid(shape, shape)
        bean = cv2.resize(cut, (size, size), interpolation=cv2.INTER_AREA)
        white = cv2.cvtColor(bean, cv2.COLOR_BGR2HSV)
        inside = ((white[..., 1] > 90) | (white[..., 2] < 90)).astype(np.uint8)
        inside = cv2.morphologyEx(inside, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8)) & ((np.hypot(x, y) < 0.98) & (cv2.blur(white, (5, 5))[..., 1] > 60)).astype(np.uint8)
        inside = cv2.erode(inside, np.ones((7, 7), np.uint8))
        _, nearest = cv2.distanceTransformWithLabels(1 - inside, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
        colors = np.zeros((nearest.max() + 1, 3), np.uint8)
        colors[nearest[inside > 0]] = bean[inside > 0]
        sides.append(np.where(inside[..., None] > 0, bean, colors[nearest]).transpose(1, 0, 2))
    return np.concatenate(sides, 1)


def powder(picture, part):
    """A square piece of the layer of coffee, with the same light all over it."""
    side = min(picture.shape[:2])
    cut = int(side * part)
    piece = cv2.resize(picture[(side - cut) // 2:(side + cut) // 2, (side - cut) // 2:(side + cut) // 2], (512, 512), interpolation=cv2.INTER_AREA).astype(np.float32)
    # The pale skins would repeat all over the heap: they go out.
    pale = cv2.cvtColor(piece.astype(np.uint8), cv2.COLOR_BGR2LAB)[..., 0] > 118
    piece = cv2.inpaint(piece.astype(np.uint8), cv2.dilate(pale.astype(np.uint8), np.ones((5, 5), np.uint8)), 4, cv2.INPAINT_TELEA).astype(np.float32)
    piece *= piece.mean((0, 1), keepdims=True) / cv2.GaussianBlur(piece, (0, 0), 90)
    return np.clip(piece, 0, 255).astype(np.uint8)


def without_weight(front):
    """The front of LR Mel with the gold where its weight is written: the club sends another size in the same bag."""
    top, bottom, left, right = 1664, 1784, 236, 424
    part = front[top:bottom, left:right]
    light = cv2.cvtColor(part, cv2.COLOR_BGR2LAB)[..., 0]
    letters = cv2.dilate((light < 92).astype(np.uint8), np.ones((9, 9), np.uint8))
    result = front.copy()
    result[top:bottom, left:right] = cv2.inpaint(part, letters, 7, cv2.INPAINT_TELEA)
    return result


def surface(picture, side, folds, strong=1.0):
    """
    A sheet of cardboard or paper with the same light all over it. `folds`: how wide, in parts of the sheet, are the ones that stay painted.
    `strong`: how much of its lines stays; the photos of the store show a smoother board than the painting.
    """
    edge = min(picture.shape[:2])
    piece = cv2.resize(picture[:edge, :edge], (side, side), interpolation=cv2.INTER_AREA).astype(np.float32)
    mean = piece.mean((0, 1), keepdims=True)
    piece *= mean / cv2.GaussianBlur(piece, (0, 0), side * folds)
    return np.clip(mean + (piece - mean) * strong, 0, 255).astype(np.uint8)


if __name__ == "__main__":
    sheet = read(PAINTED / "costas.png")

    sent = read(SENT / "caramelo.png")
    pouch = without_background(even(same_foil(lay_over(sent, read(PAINTED / "caramelo.png"), 1), sent), 0.45)[64:64 + 1672, 51:51 + 1097], np.concatenate([
        np.array(line)[:: 1 if side in ("top", "right") else -1] for side, line in ((s, json.loads(Path("src/lib/stage/pouch.json").read_text())[s]) for s in ("top", "right", "bottom", "left"))]))
    pouch = cv2.resize(pouch, (1024, round(1024 * 1672 / 1097)), interpolation=cv2.INTER_AREA)
    save(np.concatenate([pouch, pouch_back(sheet, pouch)], 1), "caramelo-v2", 84)

    bag = registered(real_label(read(PAINTED / "mel.png"), read(SENT / "mel.png")), read(PAINTED / "caramelo.png"))
    front = even(flatten(bag, FRONT_LEFT, FRONT_RIGHT, FRONT, HEIGHT), 0.45)
    back = cv2.resize(sheet[4:2196, BACK_PANEL[0] + 3:BACK_PANEL[1] - 3], (BACK, HEIGHT), interpolation=cv2.INTER_AREA)
    save(np.concatenate([gold_of(gold_side(sheet), front), front, back], 1), "mel-v2", 84)
    save(np.concatenate([gold_of(gold_side(sheet), front), without_weight(front), back], 1), "mel-clube", 80)

    save(surface(read(PAINTED / "papelao.png"), 1024, 0.05, 0.6), "papelao", 66)
    save(surface(read(PAINTED / "seda.png"), 768, 0.3), "papel-de-seda", 74)

    save(bean_sides(read(PAINTED / "grao.png")), "grao", 88)
    # The same layer of coffee, from close and from far: a finer grind is this picture made smaller on the heap (weave, in layout.ts).
    save(powder(read(PAINTED / "po-perto.png"), 1), "po-perto", 76)
    save(powder(read(PAINTED / "po.png"), 0.8), "po", 76)
