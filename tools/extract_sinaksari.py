"""Sinaksari i plotë nga PDF-ja → data/sinaksari_01.json … sinaksari_12.json (një skedar për muaj).
Përdorimi:  py -I -X utf8 tools/extract_sinaksari.py "Sinaksari i plote..pdf"
Çdo ditë: {d, m, title, blocks:[{t:"intro"|"li"|"h"|"p"|"end", x}]}"""
import json, os, re, sys
import pymupdf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MUAJT = ["janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor"]
DAY_RE = re.compile(r"^(\d{1,2})\s+(" + "|".join(MUAJT) + r")\s*$", re.I)
MONTH_RE = re.compile(r"^(" + "|".join(m.upper() for m in MUAJT) + r")\s*$")


def fix(t):
    # në PDF disa “ë” janë koduar si “w”; shqipja nuk e ka shkronjën w
    t = t.replace("w", "ë").replace("W", "Ë")
    t = t.replace("­", "").replace(" ", " ")
    return re.sub(r"[ \t]+", " ", t).strip()


def lines_of(doc):
    """(teksti, x0, i trashë, i pjerrët) për çdo rresht, pa kokën dhe numrin e faqes."""
    for pi in range(doc.page_count):
        for b in doc[pi].get_text("dict")["blocks"]:
            for l in b.get("lines", []):
                y = l["bbox"][1]
                if y < 64 or y > 800:
                    continue
                sp = l["spans"]
                t = "".join(x["text"] for x in sp)
                f = next((x for x in sp if x["text"].strip()), sp[0])
                yield t, l["bbox"][0], "Bold" in f["font"], "Italic" in f["font"], l["bbox"][2], (pi, round(y))


END_P = re.compile(r"[.!?»”:;)\]]\s*$")


def main(pdf):
    doc = pymupdf.open(pdf)
    days, cur, buf, kind = [], None, [], None
    prev_x0, prev_x1, prev_txt = 88, 520, ""

    def flush():
        nonlocal buf, kind
        if cur is not None and buf:
            txt = fix(" ".join(buf))
            txt = re.sub(r"(\w)- (\w)", lambda m: m.group(1) + m.group(2) if m.group(2).islower() else m.group(0), txt)
            if txt:
                cur["blocks"].append({"t": kind or "p", "x": txt})
        buf, kind = [], None

    last_row = None
    for raw, x0, bold, ital, x1, row in lines_of(doc):
        s = raw.strip()
        same_row = last_row is not None and row[0] == last_row[0] and abs(row[1] - last_row[1]) <= 3
        if s:
            last_row = row
        if same_row and buf and s:                  # fjalë e të njëjtit rresht (tekst i justifikuar)
            buf[-1] = buf[-1] + " " + s
            prev_x1 = x1
            continue
        short_end = bool(prev_txt and END_P.search(prev_txt) and prev_x1 < 455)
        indent = x0 > prev_x0 + 9
        if s:
            prev_x0, prev_x1, prev_txt = x0, x1, s
        fs = fix(s)
        if MONTH_RE.match(fs):
            flush(); continue
        m = DAY_RE.match(fs)
        if m:
            flush()
            cur = {"d": int(m.group(1)), "m": MUAJT.index(m.group(2).lower()) + 1, "blocks": []}
            days.append(cur)
            continue
        if cur is None:
            continue
        if not s:                                   # rresht bosh: paragraf i ri vetëm kur fjalia ka mbaruar
            if buf and END_P.search(" ".join(buf)):
                flush()
            continue
        if bold and x0 > 130 and len(s) < 120:      # titulli i jetës (i qendërzuar, i trashë)
            flush()
            cur["blocks"].append({"t": "h", "x": re.sub(r"\s+[BJ*]\s*$", "", fs)})
            continue
        if s.startswith("- ") or s.startswith("– "):
            flush(); kind = "li"; buf.append(s[2:]); continue
        if ital and fix(s).startswith("Me ndërmjetimet"):
            flush(); kind = "end"; buf.append(s); continue
        if re.match(r"^Më \d{1,2} të këtij muaji", fs):
            flush(); kind = "intro"; buf.append(s); continue
        if buf and kind in ("p", None) and (indent or short_end):   # dhëmbëzim ose rresht i shkurtër që mbaron fjalinë
            flush()
        elif buf and kind in ("li", "end", "intro") and short_end:  # radhët e listës kanë dhëmbëzim të varur
            flush()
        if s.startswith("Muaji ") and not cur["blocks"] and not buf:
            kind = "intro"
        if kind is None:
            kind = "p"
        buf.append(s)
    flush()

    # pastrimi: copat që nisin me shkronjë të vogël i përkasin bllokut të mëparshëm
    for d in days:
        out = []
        for b in d["blocks"]:
            if out and b["t"] in ("p", "li") and (b["x"][:1].islower() or b["x"] in ("Amin.",)) and out[-1]["t"] in ("p", "li", "end", "intro"):
                out[-1]["x"] += " " + b["x"]
            else:
                out.append(b)
        d["blocks"] = out

    # bashko “li”-të që vazhdojnë në rreshtin tjetër pa vizë (kind mbetet li deri në rresht bosh)
    by_month = {i: [] for i in range(1, 13)}
    seen = set()
    for d in days:
        key = (d["m"], d["d"])
        if key in seen:     # e njëjta ditë e përsëritur (p.sh. titull në krye të faqes): bashkoji
            prev = next(x for x in by_month[d["m"]] if x["d"] == d["d"])
            prev["blocks"].extend(d["blocks"]); continue
        seen.add(key)
        by_month[d["m"]].append(d)
    total = 0
    for mi, lst in by_month.items():
        lst.sort(key=lambda x: x["d"])
        out = {"month": mi, "name": MUAJT[mi - 1].capitalize(), "days": lst}
        json.dump(out, open(os.path.join(ROOT, "data", f"sinaksari_{mi:02d}.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
        total += len(lst)
        print(MUAJT[mi - 1], len(lst), "ditë", sum(len(x["blocks"]) for x in lst), "blloqe")
    print("gjithsej", total, "ditë")


if __name__ == "__main__":
    main(sys.argv[1])
