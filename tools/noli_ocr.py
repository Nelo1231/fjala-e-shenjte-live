# -*- coding: utf-8 -*-
r"""Drafti OCR i librave shqip të Nolit → burimet_liturgjike\noli_ocr\<skedari>.json (faqe pas faqeje).

Ky është vetëm drafti i makinës (Tesseract, shqip): humbet theksat dhe shkronjën «ɛ» të Nolit, ndaj NUK shfaqet
në aplikacion. Shërben si bazë për rishkrimin e saktë faqe për faqe, të krahasuar me skanimin.
Vazhdon aty ku mbeti (skedarët e bërë anashkalohen).

  py -X utf8 tools\noli_ocr.py"""
import json
import os
import subprocess
import sys
import tempfile

import pymupdf as fitz

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "burimet_liturgjike", "noli")
OUT = os.path.join(ROOT, "burimet_liturgjike", "noli_ocr")
TESS = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
TDATA = os.path.join(ROOT, "burimet_liturgjike", "tessdata")


def ocr(png):
    r = subprocess.run([TESS, png, "-", "--tessdata-dir", TDATA, "-l", "sqi", "--psm", "4"], capture_output=True)
    return r.stdout.decode("utf-8", "replace").strip()


def main():
    cat = json.load(open(os.path.join(ROOT, "data", "noli.json"), encoding="utf-8"))
    files = []
    for b in cat["books"]:
        if b["lang"] == "en" or b["g"] == "muzike":
            continue
        files += [p["f"] for p in b["parts"] if not p.get("k")] or ([b["full"]] if b["full"] else [])
    os.makedirs(OUT, exist_ok=True)
    done = 0
    for f in files:
        src, dst = os.path.join(SRC, f), os.path.join(OUT, f[:-4] + ".json")
        if not os.path.exists(src) or os.path.exists(dst):
            continue
        doc, pages = fitz.open(src), []
        with tempfile.TemporaryDirectory() as tmp:
            for n, pg in enumerate(doc):
                pix = pg.get_pixmap(dpi=300, colorspace=fitz.csGRAY)
                halves = [None]
                if pix.width > pix.height * 1.15:          # dy faqe të skanuara bashkë
                    w = pg.rect.width / 2
                    halves = [fitz.Rect(0, 0, w, pg.rect.height), fitz.Rect(w, 0, pg.rect.width, pg.rect.height)]
                for k, clip in enumerate(halves):
                    png = os.path.join(tmp, f"p{n}_{k}.png")
                    (pg.get_pixmap(dpi=300, colorspace=fitz.csGRAY, clip=clip) if clip else pix).save(png)
                    pages.append({"pdf": n + 1, "ana": k if clip else None, "t": ocr(png)})
        json.dump({"file": f, "pages": pages}, open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        done += 1
        print(f"{f}: {len(pages)} faqe", flush=True)
    return f"Noli OCR: {done} skedarë të rinj · {len(os.listdir(OUT))} gjithsej"


if __name__ == "__main__":
    print(main())
