"""Krijon ikonat e aplikacionit (kryq ortodoks i artë mbi purpur)."""
import math
import os
import sys

from PIL import Image, ImageDraw, ImageFilter

OUT = sys.argv[1] if len(sys.argv) > 1 else "icons"
os.makedirs(OUT, exist_ok=True)


def icon(size, pad_ratio=0.0, rounded=True):
    S = 1024
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    bg = Image.new("RGBA", (S, S))
    px = bg.load()
    for y in range(S):
        for x in range(S):
            d = math.hypot(x - S / 2, y - S * 0.42) / (S * 0.75)
            t = min(1, d)
            r = int(150 * (1 - t) + 40 * t)
            g = int(32 * (1 - t) + 6 * t)
            b = int(32 * (1 - t) + 6 * t)
            px[x, y] = (r, g, b, 255)
    mask = Image.new("L", (S, S), 0)
    md = ImageDraw.Draw(mask)
    if rounded:
        md.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=255)
    else:
        md.rectangle([0, 0, S, S], fill=255)
    img.paste(bg, (0, 0), mask)

    d = ImageDraw.Draw(img)
    gold = (226, 189, 98, 255)
    inner = S * (1 - pad_ratio)
    off = (S - inner) / 2
    sc = inner / S
    # rrethi i dyfishtë
    m = off + 110 * sc
    d.ellipse([m, m, S - m, S - m], outline=gold, width=int(14 * sc))
    m2 = off + 150 * sc
    d.ellipse([m2, m2, S - m2, S - m2], outline=(226, 189, 98, 140), width=int(5 * sc))
    # kryqi me tetë cepa
    cx, cy, L = S / 2, S / 2, 520 * sc
    t = 56 * sc
    d.rectangle([cx - t / 2, cy - L / 2, cx + t / 2, cy + L / 2], fill=gold)
    d.rectangle([cx - 95 * sc, cy - L * 0.36 - t * 0.4, cx + 95 * sc, cy - L * 0.36 + t * 0.4], fill=gold)
    d.rectangle([cx - 170 * sc, cy - L * 0.16 - t / 2, cx + 170 * sc, cy - L * 0.16 + t / 2], fill=gold)
    # tra e pjerrët
    ang = math.radians(-18)
    hw, hh = 110 * sc, t * 0.45
    by = cy + L * 0.24
    pts = []
    for sx, sy in [(-hw, -hh), (hw, -hh), (hw, hh), (-hw, hh)]:
        pts.append((cx + sx * math.cos(ang) - sy * math.sin(ang), by + sx * math.sin(ang) + sy * math.cos(ang)))
    d.polygon(pts, fill=gold)
    glow = img.filter(ImageFilter.GaussianBlur(1.2))
    return glow.resize((size, size), Image.LANCZOS)


icon(192).save(f"{OUT}/icon-192.png")
icon(512).save(f"{OUT}/icon-512.png")
icon(512, pad_ratio=0.2, rounded=False).save(f"{OUT}/icon-maskable-512.png")
icon(180, rounded=False).convert("RGB").save(f"{OUT}/apple-touch-icon.png")
print("ikonat u krijuan në", OUT)
