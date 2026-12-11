#!/usr/bin/env python3
"""Generate the সবর app icons (PNG) from the Arabic monogram ص.

Usage: python3 tools/make-icons.py
Writes into icons/: icon-192.png, icon-512.png, icon-maskable-512.png,
apple-touch-icon.png. Requires Pillow and Noto Naskh Arabic Bold.
"""

import os
from PIL import Image, ImageDraw, ImageFont

BG = (47, 111, 98)      # #2f6f62
FG = (243, 240, 232)    # #f3f0e8
FONT = "/system/fonts/NotoNaskhArabic-Bold.ttf"
SS = 4                  # supersampling factor
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "icons")


def glyph_layer(size, width_ratio):
    """Cream ص, cropped to its ink box and scaled to width_ratio of size."""
    big = size * SS
    font = ImageFont.truetype(FONT, big)
    probe = Image.new("L", (1, 1))
    box = ImageDraw.Draw(probe).textbbox((0, 0), "ص", font=font)
    w, h = box[2] - box[0], box[3] - box[1]

    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(layer).text((-box[0], -box[1]), "ص", font=font, fill=FG + (255,))

    target = int(big * width_ratio)
    return layer.resize((target, round(h * target / w)), Image.LANCZOS)


def draw(size, width_ratio):
    big = size * SS
    img = Image.new("RGB", (big, big), BG)
    art = glyph_layer(size, width_ratio)
    x = (big - art.width) // 2
    y = (big - art.height) // 2
    img.paste(art, (x, y), art)
    return img.resize((size, size), Image.LANCZOS)


def main():
    os.makedirs(OUT, exist_ok=True)
    jobs = [
        ("icon-192.png", 192, 0.62),
        ("icon-512.png", 512, 0.62),
        ("icon-maskable-512.png", 512, 0.46),  # keep artwork inside the safe zone
        ("apple-touch-icon.png", 180, 0.60),
    ]
    for name, size, ratio in jobs:
        draw(size, ratio).save(os.path.join(OUT, name), optimize=True)
        print("wrote", os.path.join(OUT, name))


if __name__ == "__main__":
    main()
