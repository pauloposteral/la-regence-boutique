"""The pictures that WhatsApp, Google and the social networks show for each page, in the letter and colors of the store.

Usage: python3 scripts/share/cards.py [name ...]   (needs playwright with chromium)
Packs always stand whole. Coffees and club also get a square, for the thumbnail that Google shows beside a result.
"""
import functools
import http.server
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

PUBLIC = Path(__file__).resolve().parents[2] / "public"
# A picture that changed needs a new number: WhatsApp and Google keep the old one by its address.
VERSION = "v2"
NEWER = {"inicio": "v3", "lr-mel-500g": "v3"}
TONES = {
    "leaf": ("hsl(163.6 44.9% 19.2%)", "#fff", "#ef9d12", "#ead299"),
    "marigold": ("hsl(37.7 87.3% 50.4%)", "#312038", "#921c24", "#312038"),
    "cherry": ("hsl(356 68% 34%)", "#fff", "#ef9d12", "#f7ecd3"),
    "plum": ("hsl(282.5 27.3% 17.3%)", "#fff", "#ef9d12", "#ead299"),
}
L = "/images/loja/"


def pack(name, height, right, bottom=36):
    return f'<img class="pack" src="{L}{name}" style="height:{height}px;right:{right}px;bottom:{bottom}px">'


def photo(name, position="50% 50%", width=504):
    return f'<img class="photo" src="{L}{name}" style="width:{width}px;object-position:{position}">'


# name: (tone, first line, second line in the accent, sentence, art)
CARDS = {
    "inicio": ("plum", "Café especial", "de Andradina", "Em grãos, moído ou todo mês em casa",
               pack("caramelo-pacote-800.webp", 520, 212, 44) + pack("mel-pacote-v2-480.webp", 560, 32, 36)),
    "lr-caramelo-250g": ("leaf", "LR", "Caramelo", "250 g, microlote 100% arábica", pack("caramelo-composto-800.webp", 560, 110, 30)),
    "lr-mel-500g": ("marigold", "LR", "Mel", "500 g, notas de mel e baunilha", pack("mel-composto-v2-800.webp", 580, 150, 26)),
    "clube": ("cherry", "Café bom", "todo mês", "Moído do seu jeito, com frete incluído", pack("clube-caixa-800.webp", 510, 20, 50)),
    "casa": ("plum", "Quem torra", "é quem serve", "Cafeteria e torrefação em Andradina, SP", photo("torrefacao-1200.webp", "60% 30%", 640)),
    "guia-gourmet": ("marigold", "Gourmet", "ou especial?", "Quem dá a nota de cada café", photo("xicara-1200.webp")),
    "guia-italiana": ("marigold", "Cafeteira", "italiana", "Como usar sem amargar", photo("cafeteira-italiana-1200.webp")),
    "guia-prensa": ("leaf", "Prensa", "francesa", "Quatro minutos e a proporção certa", photo("prensa-francesa-1200.webp")),
    "guia-cold-brew": ("plum", "Cold brew", "em casa", "Mistura à noite, pronto de manhã", photo("cold-brew-1200.webp")),
    "guia-arabica": ("marigold", "Arábica", "ou robusta?", "O que muda na xícara", photo("ramo-de-cafe-1200.webp")),
    "guia-torra": ("cherry", "Do verde", "ao torrado", "Torra clara, média ou escura", photo("verde-e-torrado-1200.webp")),
}

PAGE = """<!doctype html><meta charset="utf-8"><style>
@font-face{{font-family:Cartaz;src:url(/fonts/la-regence-cartaz.woff2)}}
@font-face{{font-family:Outfit;font-weight:100 900;src:url(/fonts/outfit-latin-wght-normal.woff2)}}
*{{box-sizing:border-box;margin:0}}
body{{width:1200px;height:630px;overflow:hidden;position:relative;background:{ground};color:{text}}}
.glow{{position:absolute;right:-60px;top:-80px;width:820px;height:820px;background:radial-gradient(circle,rgba(255,255,255,.13),rgba(255,255,255,0) 62%)}}
.photo{{position:absolute;right:0;top:0;height:630px;object-fit:cover;-webkit-mask-image:linear-gradient(to right,transparent,#000 34%)}}
.pack{{position:absolute;filter:drop-shadow(0 18px 22px rgba(20,8,20,.32))}}
.words{{position:absolute;left:64px;top:0;height:630px;display:flex;flex-direction:column;justify-content:center;max-width:660px}}
.crest{{height:132px;width:auto;align-self:flex-start;margin:0 0 26px -10px;filter:drop-shadow(0 2px 7px rgba(20,8,20,{shade}))}}
h1{{font:400 {size}px/1.13 Cartaz;text-transform:uppercase;white-space:nowrap}}
h1 em{{font-style:normal;display:block;color:{accent}}}
p{{font:500 30px/1.3 Outfit;margin-top:22px;color:{soft}}}
</style><div class="glow"></div>{art}<div class="words"><img class="crest" src="/images/logo-laregence.png"><h1>{first}<em>{second}</em></h1><p>{line}</p></div>"""


# name: (tone, art, height)
SQUARES = {
    "lr-caramelo-250g": ("leaf", "caramelo-composto-800.webp", 900),
    "lr-mel-500g": ("marigold", "mel-composto-v2-800.webp", 960),
    "clube": ("cherry", "clube-caixa-800.webp", 800),
}

SQUARE = """<!doctype html><meta charset="utf-8"><style>
*{{margin:0}}body{{width:1200px;height:1200px;display:grid;place-items:center;overflow:hidden;background:radial-gradient(circle at 50% 42%,rgba(255,255,255,.14),rgba(255,255,255,0) 60%),{ground}}}
img{{height:{height}px;max-width:1080px;object-fit:contain;filter:drop-shadow(0 26px 30px rgba(20,8,20,.34))}}
</style><img src="/images/loja/{art}">"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main(names):
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(PUBLIC)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}"
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1200, "height": 630})
        page.goto(f"{base}/robots.txt")
        for name in names:
            tone, first, second, line, art = CARDS[name]
            ground, text, accent, soft = TONES[tone]
            longest = max(len(first), len(second))
            size = 158 if longest <= 4 else 132 if longest <= 9 else 112 if longest <= 11 else 104
            page.set_content(PAGE.format(ground=ground, text=text, accent=accent, soft=soft, art=art, first=first, second=second, line=line, size=size, shade=".6" if tone == "marigold" else ".28"), wait_until="networkidle")
            page.evaluate("document.fonts.ready")
            page.screenshot(path=str(PUBLIC / "og" / f"{name}-{NEWER.get(name, VERSION)}.jpg"), type="jpeg", quality=88)
        page.set_viewport_size({"width": 1200, "height": 1200})
        for name in [name for name in names if name in SQUARES]:
            tone, art, height = SQUARES[name]
            page.set_content(SQUARE.format(ground=TONES[tone][0], art=art, height=height), wait_until="networkidle")
            page.screenshot(path=str(PUBLIC / "og" / f"{name}-quadrado-{NEWER.get(name, VERSION)}.jpg"), type="jpeg", quality=86)
        browser.close()
    server.shutdown()


if __name__ == "__main__":
    main(sys.argv[1:] or list(CARDS))
