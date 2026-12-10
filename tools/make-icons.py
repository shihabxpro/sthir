#!/usr/bin/env python3
"""Generate the স্থির app icons (PNG) from one vector-ish drawing.

Usage: python3 tools/make-icons.py
Writes into icons/: icon-192.png, icon-512.png, icon-maskable-512.png,
apple-touch-icon.png. Requires Pillow.
"""

import os
from PIL import Image, ImageDraw

BG = (47, 111, 98)      # #2f6f62
FG = (243, 240, 232)    # #f3f0e8
SS = 4                  # supersampling factor
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "icons")


def draw(size, ring_scale=1.0):
    """Cream ring + dot on the accent square, drawn 4x then downsampled."""
    big = size * SS
    img = Image.new("RGB", (big, big), BG)
    d = ImageDraw.Draw(img)

    c = big / 2
    ring_r = big * 0.30 * ring_scale
    ring_w = big * 0.062 * ring_scale
    dot_r = big * 0.076 * ring_scale

    # Ring: draw a filled cream circle, then punch the middle back to green.
    d.ellipse(
        [c - ring_r, c - ring_r, c + ring_r, c + ring_r],
        fill=FG,
    )
    d.ellipse(
        [c - ring_r + ring_w, c - ring_r + ring_w, c + ring_r - ring_w, c + ring_r - ring_w],
        fill=BG,
    )
    # Centre dot.
    d.ellipse([c - dot_r, c - dot_r, c + dot_r, c + dot_r], fill=FG)

    return img.resize((size, size), Image.LANCZOS)


def main():
    os.makedirs(OUT, exist_ok=True)
    jobs = [
        ("icon-192.png", 192, 1.0),
        ("icon-512.png", 512, 1.0),
        ("icon-maskable-512.png", 512, 0.78),  # keep artwork inside the safe zone
        ("apple-touch-icon.png", 180, 1.0),
    ]
    for name, size, scale in jobs:
        draw(size, scale).save(os.path.join(OUT, name), optimize=True)
        print("wrote", os.path.join(OUT, name))


if __name__ == "__main__":
    main()
