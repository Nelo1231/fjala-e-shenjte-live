"""Kompreson të gjitha fotot e aplikacionit nga ORIGJINALET (jo nga kopjet e kompresuara), që app të jetë e lehtë:
   ana e shkurtër deri 900px (e gjata deri 1600px), WebP cilësi 66 + mprehje e lehtë. Partiturat (img/nota) dhe qiriri nuk preken.
   Origjinalet:  C:\\Desktop\\ikonat_shqiptare_origjinale  ·  C:\\Desktop\\img_origjinale\\<kategoria>
                 ikonat_e_reja\\_perpunuar  (për img/apostujt/ig_*)
Përdorimi:  py -X utf8 tools\\kompreso_fotot.py"""
import os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "img")
SHORT, LONG, Q, LIMIT = 900, 1600, 66, 230 * 1024   # ana e shkurtër 900px: e mprehtë edhe në ekran të plotë
SKIP = {"nota"}
EXTS = (".jpg", ".jpeg", ".png", ".webp")


def encode(src, dst):
    from PIL import Image, ImageOps
    im = ImageOps.exif_transpose(Image.open(src))
    alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
    im = im.convert("RGBA" if alpha else "RGB")
    from PIL import ImageFilter
    w, h = im.size
    k = min(1, SHORT / min(w, h), LONG / max(w, h))
    if k < 1:
        im = im.resize((round(w * k), round(h * k)), Image.LANCZOS)
        im = im.filter(ImageFilter.UnsharpMask(radius=0.8, percent=55, threshold=2))   # pa turbullirë pas zvogëlimit
    tmp = dst + ".tmp"
    for q in (Q, 62, 58, 54):
        im.save(tmp, "WEBP", quality=q, method=6)
        if os.path.getsize(tmp) <= LIMIT:
            break
    os.replace(tmp, dst)


def originals(cat):
    """emri (pa prapashtesë) → shtegu i origjinalit"""
    dirs = []
    if cat == "ikonat_shqiptare":
        dirs.append(r"C:\Desktop\Fjala e shenjtë\_materiale\ikonat_shqiptare_origjinale")
    dirs.append(os.path.join(r"C:\Desktop\Fjala e shenjtë\_materiale\img_origjinale", cat))
    if cat == "apostujt":
        dirs.append(os.path.join(ROOT, "ikonat_e_reja", "_perpunuar"))
    out = {}
    for d in dirs:
        if os.path.isdir(d):
            for f in os.listdir(d):
                if f.lower().endswith(EXTS):
                    out.setdefault(os.path.splitext(f)[0], os.path.join(d, f))
    return out


def main():
    before = after = n = 0
    for cat in sorted(os.listdir(IMG)):
        cd = os.path.join(IMG, cat)
        if not os.path.isdir(cd) or cat in SKIP:
            continue
        orig = originals(cat)
        for f in sorted(os.listdir(cd)):
            if not f.lower().endswith(".webp"):
                continue
            p = os.path.join(cd, f)
            stem = os.path.splitext(f)[0]
            src = orig.get(stem) or orig.get(stem[3:] if stem.startswith("ig_") else stem) or p
            b = os.path.getsize(p)
            try:
                encode(src, p)
            except Exception as e:
                print("gabim", p, e)
                continue
            before += b
            after += os.path.getsize(p)
            n += 1
    print(f"{n} foto: {before / 1e6:.1f} MB → {after / 1e6:.1f} MB")


if __name__ == "__main__":
    sys.exit(main())
