"""Nxjerr Psaltirin (botim i KOASh, 2018) nga PDF-ja në data/psaltiri.json.

Përdorimi:  py -I tools/extract_psaltiri.py "Psaltiri - draft.pdf" data/psaltiri.json
"""
import json
import re
import sys

import pymupdf

ORDINALS = ["PARË", "DYTË", "TRETË", "KATËRT", "PESTË", "GJASHTË", "SHTATË", "TETË",
            "NËNTË", "DHJETË", "NJËMBËDHJETË", "DYMBËDHJETË", "TRIMBËDHJETË",
            "KATËRMBËDHJETË", "PESËMBËDHJETË", "GJASHTËMBËDHJETË", "SHTATËMBËDHJETË",
            "TETËMBËDHJETË", "NËNTËMBËDHJETË", "NJËZETË"]


def lines_of(page):
    """Kthen rreshtat e faqes (y, x, [spans]) të renditur nga lart poshtë."""
    spans = []
    for b in page.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            for s in l["spans"]:
                if s["text"].strip():
                    spans.append(s)
    spans.sort(key=lambda s: (round(s["bbox"][1]), s["bbox"][0]))
    rows = []
    for s in spans:
        y = s["bbox"][1]
        # drop-cap (39.6pt) qëndron 4pt më lart se rreshti i parë
        if rows and abs(rows[-1][0] - y) <= 5.5:
            rows[-1][2].append(s)
        else:
            rows.append([y, s["bbox"][0], [s]])
    for r in rows:
        r[2].sort(key=lambda s: s["bbox"][0])
        r[1] = r[2][0]["bbox"][0]
    return rows


def norm(t):
    return re.sub(r"\s+", " ", t).strip()


def join(a, b):
    if not a:
        return b
    if a.endswith("-") and b[:1].islower():
        return a[:-1] + b
    return a + " " + b


def main(src, dst):
    doc = pymupdf.open(src)
    kathismata, psalms = [], []
    cur = None          # psalmi aktual
    verse = None        # vargu aktual (string)

    def flush():
        nonlocal verse
        if cur is not None and verse:
            cur["v"].append(norm(verse))
        verse = None

    in151 = False
    wrapnext = False
    for pno in range(10, doc.page_count):
        page = doc[pno]
        if "LEXOHEN ÇDO DITË" in page.get_text():
            break                               # fillon tipikoni i kathizmave
        rows = lines_of(page)
        body = [r for r in rows if any(abs(s["size"] - (12 if in151 else 13)) < .3 for s in r[2])]
        margin = min((r[1] for r in body), default=51)
        for y, x, spans in rows:
            sizes = [s["size"] for s in spans]
            text = "".join(s["text"] for s in spans)
            t = norm(text)
            big = max(sizes)
            if big <= 8.5:                     # titull i faqes
                continue
            if y > 525 and t.isdigit():        # numri i faqes
                continue
            if abs(big - 18) < .5 and t.startswith("KATHIZMA"):
                flush()
                continue
            num = [s for s in spans if s["text"].strip().isdigit() and 13.4 < s["size"] < 17.5]
            if num or (13.4 < big < 17.5 and t.startswith("PSALMI")):
                m = re.match(r"PSALMI\s*(\d+)$", t)
                n = int(num[0]["text"].strip()) if num else (int(m.group(1)) if m else None)
                if n:
                    flush()
                    cur = {"n": n, "title": "", "v": []}
                    psalms.append(cur)
                continue
            if t == "PSALM":                    # Psalmi 151, jashtë numërimit
                flush()
                in151 = True
                cur = {"n": 151, "title": "", "v": []}
                psalms.append(cur)
                continue
            if 13.4 < big < 17.5:              # p.sh. "QËNDRIMI I DYTË", "MESI"
                flush()
                if cur is not None:
                    cur.setdefault("marks", []).append({"at": len(cur["v"]), "t": t.title()})
                continue
            if cur is None:
                continue
            if all("Italic" in s["font"] for s in spans) and big < 14:
                cur["title"] = norm(cur["title"] + " " + text).replace(" .", ".")
                continue
            if big > 30:                        # drop-cap: fillon vargu i parë
                flush()
                cap = spans[0]["text"].strip()
                rest = "".join(s["text"] for s in spans[1:])
                verse = cap
                wrapnext = bool(rest.strip())
                if rest.strip():
                    verse = cap + (" " if rest[:1].isspace() else "") + rest.strip()
                continue
            if abs(big - 12) < .3 and not in151:   # Lavdi... (fundi i qëndrimit)
                flush()
                cur["doxa"] = True
                continue
            if abs(big - (12 if in151 else 13)) < .3:
                tt = text.strip()
                if verse is not None and len(verse) == 1:
                    verse = verse + (" " if text[:1].isspace() else "") + tt
                    wrapnext = True
                elif wrapnext and x > margin + 20:
                    # rreshti i dytë që mbështillet rreth gërmës së madhe
                    verse = join(verse or "", tt)
                    wrapnext = False
                elif x > margin + 8:
                    flush()
                    verse = tt
                else:
                    verse = join(verse or "", tt)
    flush()

    # një varg që nis me gërmë të vogël është vazhdim i vargut të mëparshëm
    for p in psalms:
        merged = []
        for v in p["v"]:
            if merged and v[:1].islower():
                merged[-1] = join(merged[-1], v)
            else:
                merged.append(v)
        p["v"] = merged

    seen = {}
    for p in psalms:
        if p["n"] in seen:
            raise SystemExit(f"Psalmi {p['n']} u gjet dy herë")
        seen[p["n"]] = p
    missing = [n for n in range(1, 151) if n not in seen]
    bounds = [1, 9, 17, 24, 32, 37, 46, 55, 64, 70, 77, 85, 91, 101, 105, 109, 118, 119, 134, 143, 152]
    kathismata = [{"n": i + 1, "title": "Kathizma e " + ORDINALS[i].lower(),
                   "psalms": list(range(bounds[i], bounds[i + 1]))} for i in range(20)]
    kof = {n: k["n"] for k in kathismata for n in k["psalms"]}
    for p in psalms:
        p["k"] = kof.get(p["n"], 20)
    out = {
        "source": "Psaltiri i Profetit dhe Mbretit David — Botim i Kishës Orthodhokse Autoqefale të Shqipërisë, Botimet \"Ngjallja\", Tiranë 2018",
        "kathismata": kathismata,
        "psalms": [{"n": p["n"], "title": p["title"], "k": p["k"], "v": p["v"],
                    **({"marks": p["marks"]} if p.get("marks") else {}),
                    **({"doxa": True} if p.get("doxa") else {})} for p in psalms],
    }
    with open(dst, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(psalms)} psalme, {len(kathismata)} kathizma, {sum(len(p['v']) for p in psalms)} vargje")
    print("mungojnë:", missing)
    for n in (1, 3, 22, 50, 118, 150):
        if n in seen:
            p = seen[n]
            print(n, len(p["v"]), "|", p["title"], "|", p["v"][0][:90], "...", p["v"][-1][-60:])


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
