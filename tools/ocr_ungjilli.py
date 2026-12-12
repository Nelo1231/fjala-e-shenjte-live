"""Hapi 1: OCR i Ungjillit (PDF pa shtresë teksti) → një JSON me fjalë, pozicione dhe ngjyrë për çdo faqe.

Përdorimi:
  py -I tools/ocr_ungjilli.py <pdf> <dosja_dalëse> <tessdata_dir> [faqja_nga] [faqja_deri]
"""
import json
import os
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
import pymupdf

TESS = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
DPI = 300


def ocr_page(args):
    pdf, out_dir, tessdata, pno = args
    dst = os.path.join(out_dir, f"p{pno + 1:03d}.json")
    if os.path.exists(dst):
        return pno, "skip"
    doc = pymupdf.open(pdf)
    pix = doc[pno].get_pixmap(dpi=DPI)
    png = pix.tobytes("png")
    arr = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, pix.n)[:, :, :3].astype(int)
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    ink = (r + g + b) < 600                              # çdo pikë boje
    red = ink & (r > 120) & (r - g > 60) & (r - b > 40)  # bojë e kuqe
    res = subprocess.run([TESS, "stdin", "stdout", "--tessdata-dir", tessdata, "-l", "sqi", "--psm", "3", "-c", "tessedit_create_tsv=1"],
                         input=png, capture_output=True, check=True)
    words = []
    for row in res.stdout.decode("utf-8", "replace").splitlines()[1:]:
        c = row.split("\t")
        if len(c) < 12 or c[0] != "5" or not c[11].strip():
            continue
        x, y, w, h = map(int, c[6:10])
        box_ink = ink[y:y + h, x:x + w].sum()
        box_red = red[y:y + h, x:x + w].sum()
        words.append({
            "t": c[11], "x": x, "y": y, "w": w, "h": h, "conf": float(c[10]),
            "b": int(c[2]), "p": int(c[3]), "l": int(c[4]),
            "red": round(box_red / box_ink, 2) if box_ink else 0,
        })
    with open(dst, "w", encoding="utf-8") as f:
        json.dump({"page": pno + 1, "W": pix.width, "H": pix.height, "words": words}, f, ensure_ascii=False)
    return pno, len(words)


def main():
    pdf, out_dir, tessdata = sys.argv[1:4]
    os.makedirs(out_dir, exist_ok=True)
    n = pymupdf.open(pdf).page_count
    a = int(sys.argv[4]) - 1 if len(sys.argv) > 4 else 0
    z = int(sys.argv[5]) if len(sys.argv) > 5 else n
    jobs = [(pdf, out_dir, tessdata, p) for p in range(a, z)]
    done = 0
    with ProcessPoolExecutor(max_workers=max(2, (os.cpu_count() or 4) - 2)) as ex:
        for pno, info in ex.map(ocr_page, jobs):
            done += 1
            if done % 20 == 0 or done == len(jobs):
                print(f"{done}/{len(jobs)} faqe", flush=True)


if __name__ == "__main__":
    main()
