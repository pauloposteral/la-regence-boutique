"""Writes the packs for the camera of the phone, from the same shapes and paintings of the stage of the page.

    python3 scripts/stage/ar/export.py public/images/palco/mesa

One .glb (Android) and one .usdz (iPhone) for each pack. Needs playwright and usd-core (only here, never in the store).
"""
import base64
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright
from pxr import Usd, UsdGeom, UsdUtils, UsdValidation

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(sys.argv[1]).resolve()
PORT = 5273


def smaller(data, path):
    """The text of the exporter in the binary form of USD, a third of the size, in a package that iOS accepts."""
    with tempfile.TemporaryDirectory() as folder:
        source = Path(folder) / "source.usdz"
        source.write_bytes(data)
        with zipfile.ZipFile(source) as archive:
            archive.extractall(folder)
        text = next(p for p in Path(folder).glob("*.usda"))
        stage = Usd.Stage.Open(str(text))
        binary = Path(folder) / f"{path.stem}.usdc"
        # The exporter writes each shape in its own file: here they become one.
        stage.Flatten().Export(str(binary))
        UsdUtils.CreateNewARKitUsdzPackage(str(binary), str(path))
    stage = Usd.Stage.Open(str(path))
    context = UsdValidation.ValidationContext(UsdValidation.ValidationRegistry().GetOrLoadAllValidators())
    problems = [str(error.GetMessage()) for error in context.Validate(stage)]
    if problems:
        raise SystemExit(f"{path.name}: {problems}")
    size = UsdGeom.BBoxCache(Usd.TimeCode.Default(), ["default"]).ComputeWorldBound(stage.GetPseudoRoot()).GetRange().GetSize()
    return [round(value * UsdGeom.GetStageMetersPerUnit(stage) * 100, 1) for value in size]


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    server = subprocess.Popen(["node", str(ROOT / "node_modules/.bin/vite"), "--config", str(ROOT / "scripts/stage/ar/vite.config.mjs"), "--port", str(PORT), "--strictPort", "--host", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL)
    try:
        with sync_playwright() as play:
            page = play.chromium.launch().new_page()
            page.on("pageerror", lambda error: print("erro:", error))
            for _ in range(20):
                try:
                    page.goto(f"http://127.0.0.1:{PORT}/")
                    break
                except Exception:
                    page.wait_for_timeout(500)
            page.wait_for_function("document.title === 'pronto'", timeout=120_000)
            made = page.evaluate("window.made")
    finally:
        server.terminate()
    for slug, model in made.items():
        (OUT / f"{slug}.glb").write_bytes(base64.b64decode(model["glb"]))
        cm = smaller(base64.b64decode(model["usdz"]), OUT / f"{slug}.usdz")
        print(slug, "cm", model["cm"], "no iPhone", cm, f"cabe {model['liters']:.2f} L", *(f"{kind} {(OUT / f'{slug}.{kind}').stat().st_size // 1024} KB" for kind in ("glb", "usdz")))
