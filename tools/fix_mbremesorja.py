"""Mbrëmësoret: pas “I bekuar është Perëndia ynë…” dhe “Amin.” vazhdohet direkt me Psalmin nistor
(hiqen Lavdi më Ty, O Mbret qiellor, Trishenjti, Ati ynë…). Thirret nga extract_books.py dhe vetë."""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def fix(d):
    n = 0
    for sec in d["sections"]:
        for it in sec["items"]:
            if not it["title"].startswith("Mbrëmësorja"):
                continue
            B = it["blocks"]
            i = next((k for k, b in enumerate(B) if b["x"].startswith("I bekuar është Perëndia ynë")), None)
            if i is None or i + 1 >= len(B) or not B[i + 1]["x"].startswith("Amin"):
                continue
            j = next((k for k in range(i + 2, min(len(B), i + 40)) if "Psalmin Nistor" in B[k]["x"] or B[k]["x"].startswith("Ejani t’i falemi")), None)
            if j and j > i + 2:
                del B[i + 2:j]
                n += 1
    return n


if __name__ == "__main__":
    p = os.path.join(ROOT, "data", "sherbesa.json")
    d = json.load(open(p, encoding="utf-8"))
    print("u rregulluan", fix(d), "Mbrëmësore")
    json.dump(d, open(p, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
