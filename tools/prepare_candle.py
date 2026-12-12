"""Përgatit qirinë e Minuelit për aplikacionin: heq sfondin e bardhë, e pret dhe e ruan si img/qiri.webp.
Përdorimi:  py -I tools/prepare_candle.py "rruga/e/fotos.png" """
import os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
im = Image.open(sys.argv[1]).convert("RGBA")
px = im.load()
w, h = im.size
for y in range(h):
    for x in range(w):
        r, g, b, a = px[x, y]
        if r > 238 and g > 238 and b > 238:          # sfondi i bardhë → transparent
            px[x, y] = (r, g, b, 0)
        elif r > 225 and g > 225 and b > 215:        # buzët e buta
            px[x, y] = (r, g, b, int(a * 0.5))
im = im.crop(im.getbbox())
W = 160
im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
out = os.path.join(ROOT, "img", "qiri.webp")
im.save(out, "WEBP", quality=90)
print(out, im.size)
