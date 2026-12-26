"""Packs cut from their photos, whole and with a soft shadow, to stand on the colors of the store.
usage: python3 scripts/cutouts.py <folder with the cut PNGs> <public/images/loja>   (cut with rembg, model isnet-general-use)
"""
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops

SRC, OUT = sys.argv[1:3]
WIDTHS = (240, 480, 800)
# name: (file, outline that leaves the neighbours out or None)
CUTS = {
    "caramelo-pacote": ("caramelo-250g-espresso-1120", [(225, 200), (870, 200), (872, 420), (840, 700), (819, 880), (817, 1137), (700, 1190), (500, 1200), (290, 1172), (280, 1140), (200, 500)]),
    "mel-pacote": ("mel-500g-mesa-1600", [(700, 480), (1160, 480), (1160, 1960), (730, 1960), (722, 1915), (655, 1886), (655, 1500), (640, 1100)]),
    "caramelo-composto": ("caramelo-250g-mesa-1600", None),
    "mel-composto": ("mel-500g-mesa-1600", None),
    "clube-caixa": ("clube-mesa-1200", None),
}

for name, (source, outline) in CUTS.items():
    photo = Image.open(f"{SRC}/{source}.png").convert("RGBA")
    alpha = photo.getchannel("A").point(lambda v: 0 if v < 60 else v)
    if outline:
        keep = Image.new("L", photo.size, 0); ImageDraw.Draw(keep).polygon(outline, fill=255)
        alpha = ImageChops.multiply(alpha, keep.filter(ImageFilter.GaussianBlur(0.8)))
    photo.putalpha(alpha)
    piece = photo.crop(alpha.point(lambda v: 255 if v > 130 else 0).getbbox())
    w, h = piece.size; side, foot = round(w * 0.05), round(h * 0.055)
    canvas = Image.new("RGBA", (w + 2 * side, h + foot), (0, 0, 0, 0))
    shade = Image.new("L", canvas.size, 0)
    ImageDraw.Draw(shade).ellipse((side + w * 0.02, h - h * 0.075, side + w * 0.98, h + foot * 0.3), fill=135)
    shade = shade.filter(ImageFilter.GaussianBlur(h * 0.016))
    canvas.paste(Image.new("RGBA", canvas.size, (24, 14, 28, 255)), (0, 0), shade)
    canvas.alpha_composite(piece, (side, 0))
    for width in WIDTHS:
        if width > canvas.width * 1.15: continue
        small = canvas.resize((width, round(canvas.height * width / canvas.width)), Image.LANCZOS)
        small.save(f"{OUT}/{name}-{width}.webp", quality=88, method=6, alpha_quality=92)
    print(name, canvas.size)
