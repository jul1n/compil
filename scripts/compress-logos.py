"""Convertit les logos JPG et PNG en WebP à la taille utile, sans marges vides, et allège les images incluses dans les SVG.

Usage : python scripts/compress-logos.py   (Pillow requis)
Les logos s'affichent dans un cadre de 110 x 66 px : 360 px suffisent, même sur un écran haute densité.
À relancer après un import de logos, puis `npm run build` et `npm test`.
"""
import base64
import io
import json
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageChops

DIST = Path(__file__).resolve().parent.parent / "dist"
LOGOS = DIST / "merchant-logos.js"
SIZE = 360


def trim(image: Image.Image) -> Image.Image:
    """Retire les marges blanches ou transparentes, qui rendent le logo minuscule ou décentré."""
    rgba = image.convert("RGBA")
    flat = Image.new("RGB", rgba.size, "white")
    flat.paste(rgba, mask=rgba.getchannel("A"))
    red, green, blue = flat.split()
    darkest = ImageChops.darker(ImageChops.darker(red, green), blue)
    box = darkest.point(lambda v: 255 if v < 244 else 0).getbbox()
    if not box:
        return image
    pad = max(1, round(max(box[2] - box[0], box[3] - box[1]) * 0.015))
    box = (max(0, box[0] - pad), max(0, box[1] - pad), min(image.width, box[2] + pad), min(image.height, box[3] + pad))
    return image.crop(box)


def webp(data: bytes, crop: bool = False) -> bytes:
    image = Image.open(io.BytesIO(data))
    image.load()
    alpha = image.mode in ("RGBA", "LA", "PA") or "transparency" in image.info
    image = image.convert("RGBA" if alpha else "RGB")
    if crop:
        image = trim(image)
    image.thumbnail((SIZE, SIZE), Image.LANCZOS)
    out = io.BytesIO()
    image.save(out, "WEBP", quality=84, method=5)
    return out.getvalue()


def lighten_svg(path: Path) -> None:
    text = path.read_text(encoding="utf-8")
    images = re.findall(r"<image\b[^>]*>", text)
    # Sans largeur ni hauteur explicites, réduire l'image changerait le dessin.
    if not images or not all(re.search(r"\swidth=", i) and re.search(r"\sheight=", i) for i in images):
        return

    def shrink(match):
        small = base64.b64encode(webp(base64.b64decode(match.group(2)))).decode()
        return "data:image/webp;base64," + small if len(small) < len(match.group(2)) else match.group(0)

    light = re.sub(r"data:image/(png|jpe?g);base64,([A-Za-z0-9+/=\s]+)", shrink, text)
    if len(light) < len(text):
        path.write_text(light, encoding="utf-8", newline="")


def convert(entry: dict) -> None:
    path = DIST / entry["path"]
    if path.suffix.lower() == ".svg":
        if path.stat().st_size > 40_000:
            lighten_svg(path)
        return
    if path.suffix.lower() == ".webp":
        return
    target = path.with_suffix(".webp")
    target.write_bytes(webp(path.read_bytes(), crop=True))
    entry["path"] = target.relative_to(DIST).as_posix()


if __name__ == "__main__":
    source = LOGOS.read_text(encoding="utf-8")
    start = source.index("{")
    logos, end = json.JSONDecoder().raw_decode(source[start:])
    old = {entry["path"] for entry in logos.values()}
    # Deux enseignes peuvent partager un fichier : chaque fichier n'est converti qu'une fois.
    unique = {entry["path"]: {"path": entry["path"]} for entry in logos.values()}
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(convert, unique.values()))
    for entry in logos.values():
        entry["path"] = unique[entry["path"]]["path"]
    LOGOS.write_text(source[:start] + json.dumps(logos, ensure_ascii=False, indent=2) + source[start + end:], encoding="utf-8", newline="")
    for path in old - {entry["path"] for entry in logos.values()}:
        (DIST / path).unlink()
    print(len(old), "logos,", sum(f.stat().st_size for f in (DIST / "assets/merchants").iterdir()) // 1000, "ko")
