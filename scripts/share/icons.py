"""The icons of the store, cut from the official crest: the medallion with the cup, which still reads at 16 px.

Usage: python3 scripts/share/icons.py
"""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

PUBLIC = Path(__file__).resolve().parents[2] / "public"
CREST = Image.open(PUBLIC / "images/logo-laregence.png").convert("RGBA")
PLUM = (49, 32, 56, 255)
# Center and radii of the medallion in the 1920 x 1661 art: the outer edge of the gold ring and the dark line inside it.
CX, CY, OUTER, INNER = 955, 597, 482, 399


def disc(size: int, radius: float) -> Image.Image:
    mask = Image.new("L", (size * 2, size * 2), 0)
    ImageDraw.Draw(mask).ellipse([size - radius * 2, size - radius * 2, size + radius * 2, size + radius * 2], fill=255)
    return mask.resize((size, size), Image.LANCZOS)


def medallion() -> Image.Image:
    size = OUTER * 2 + 4
    half = size // 2
    art = CREST.crop((CX - half, CY - half, CX - half + size, CY - half + size))
    # The foot of the ring sits behind the name plate, so its lower half is the upper half mirrored.
    ring = ImageChops.subtract(disc(size, OUTER), disc(size, INNER))
    foot = Image.new("L", (size, size), 0)
    foot.paste(255, (0, half, size, size))
    art.paste(art.transpose(Image.FLIP_TOP_BOTTOM), (0, 0), ImageChops.multiply(ring, foot))
    clean = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    clean.paste(art, (0, 0), disc(size, OUTER))
    return clean


MEDALLION = medallion()


def icon(size: int, share: float, ground=None) -> Image.Image:
    """`share` is how much of the side the medallion takes."""
    canvas = Image.new("RGBA", (size, size), ground or (0, 0, 0, 0))
    side = round(size * share)
    piece = MEDALLION.resize((side, side), Image.LANCZOS)
    if side <= 48:
        piece = piece.filter(ImageFilter.UnsharpMask(radius=0.6, percent=90, threshold=0))
    canvas.alpha_composite(piece, ((size - side) // 2, (size - side) // 2))
    return canvas


def tiny(size: int) -> Image.Image:
    """For the tab of the browser: the orange disc alone, because the ring takes the room of the cup."""
    big = OUTER * 2 + 4
    keep = INNER + 26
    half = big // 2
    piece = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    piece.paste(MEDALLION, (0, 0), disc(big, keep))
    piece = piece.crop((half - keep, half - keep, half + keep, half + keep)).resize((size, size), Image.LANCZOS)
    return piece.filter(ImageFilter.UnsharpMask(radius=0.5, percent=110, threshold=0))


if __name__ == "__main__":
    sizes = [16, 32, 48]
    layers = [tiny(size) for size in sizes]
    layers[-1].save(PUBLIC / "favicon.ico", sizes=[(size, size) for size in sizes], append_images=layers[:-1])
    icon(48, 1).save(PUBLIC / "favicon-48.png", optimize=True)
    icon(96, 1).save(PUBLIC / "favicon-96.png", optimize=True)
    icon(192, 1).save(PUBLIC / "favicon.png", optimize=True)
    icon(180, 0.84, PLUM).convert("RGB").save(PUBLIC / "apple-touch-icon.png", optimize=True)
    icon(180, 0.84, PLUM).convert("RGB").save(PUBLIC / "icon-180.png", optimize=True)
    icon(192, 1).save(PUBLIC / "icon-192.png", optimize=True)
    icon(512, 1).save(PUBLIC / "icon-512.png", optimize=True)
    icon(512, 0.66, PLUM).convert("RGB").save(PUBLIC / "icon-maskable-512.png", optimize=True)
    icon(32, 1).save(PUBLIC / "icon-32.png", optimize=True)
    # Three times the size it has in the e-mail, so it stays sharp on every phone.
    email = CREST.resize((330, round(330 * CREST.height / CREST.width)), Image.LANCZOS)
    email.save(PUBLIC / "images/logo-laregence-email.png", optimize=True)
    print("medallion", MEDALLION.size, "email", email.size)
