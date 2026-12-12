"""Nxjerr Tipikonin 2026, Shërbesën e Mbrëmësores/Mëngjesores dhe Librin e Profecive → data/*.json.

Formati: {title, sections:[{title, items:[{title, ref?, blocks:[{t, x, who?}]}]}]}
  t: "h" titull i vogël · "rubric" udhëzim (i kuq/italic) · "role" (Prifti/Kori/Lexuesi) · "p" paragraf
     "verse" vargje poetike (me \n) · "ref" referenca e leximit · "fast" kreshma · "saints" kujtimet e ditës
Përdorimi: py -I tools/extract_books.py "<dosja me PDF-të>"
"""
import glob
import json
import os
import re
import sys
import unicodedata

import pymupdf

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")


def nfc(t):
    return unicodedata.normalize("NFC", t).replace("ﬂ ", "fl").replace("ﬂ", "fl").replace("ﬁ", "fi").replace("­", "")


def lines_of(page, top=0, bottom=10_000):
    spans = []
    for b in page.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            for s in l["spans"]:
                if s["text"].strip() and top <= s["bbox"][1] <= bottom:
                    spans.append(s)
    spans.sort(key=lambda s: (round(s["bbox"][1] + s["size"] * 0.8), s["bbox"][0]))
    rows = []
    for s in spans:
        base = s["bbox"][3]
        if rows and abs(rows[-1]["base"] - base) < 4.5:
            rows[-1]["s"].append(s)
        else:
            rows.append({"base": base, "s": [s]})
    out = []
    for r in rows:
        ss = sorted(r["s"], key=lambda s: s["bbox"][0])
        text = ""
        for i, s in enumerate(ss):
            t = s["text"]
            # gërma e madhe e parë (drop cap) + vazhdimi pa hapësirë
            if i and text and len(text.strip()) == 1 and text.strip().isupper() and ss[i - 1]["flags"] & 16 and not t.startswith(" "):
                text = text.strip() + t
            elif s["size"] < 9 and re.match(r"^[ab]$", t.strip()):
                text += t.strip()          # 40b-41a
            else:
                text += t
        body = [s for s in ss if len(s["text"].strip()) > 1] or ss
        n = sum(len(s["text"]) for s in body) or 1
        colored = sum(len(s["text"]) for s in body if s["color"] not in (0, 0x231F20, 0x000000)) / n
        out.append({
            "x0": ss[0]["bbox"][0], "x1": max(s["bbox"][2] for s in ss), "y": r["base"],
            "text": nfc(re.sub(r"\s+", " ", text).strip()),
            "size": max(s["size"] for s in body),
            "bold": all(s["flags"] & 16 for s in body),
            "italic": all(s["flags"] & 2 for s in body),
            "red": colored > 0.6,
            "spans": ss,
        })
    return out


def dehy(t):
    return re.sub(r"([a-zë])- ([a-zë])", r"", t)


def join(a, b):
    if not a:
        return b
    if re.search(r"[a-zë]-$", a) and b[:1].islower():
        return a[:-1] + b
    return a + " " + b


def sentence_case(t):
    t = t.strip().rstrip(".")
    if sum(c.isupper() for c in t) > 0.7 * max(1, sum(c.isalpha() for c in t)):
        t = t.lower()
        t = t[:1].upper() + t[1:]
        for w in ["zotit", "jisu", "krisht", "krishtit", "hyjlindëses", "perëndisë", "shën", "joan", "pagëzorit", "kryqit", "jisuit",
                  "shpirtit", "shenjtë", "mari", "nikolla", "gjergj", "dhimitër", "mihail", "gabriel", "pjetër", "pavël", "pashkës", "pentikostisë"]:
            t = re.sub(r"\b" + w + r"\b", w.capitalize(), t)
    return t


# ---------------------------------------------------------------- Tipikoja 2026
def tipikoja(path):
    doc = pymupdf.open(path)
    sections, item, para = [], None, None

    def flush():
        nonlocal para
        if item is not None and para and para["x"].strip():
            item["blocks"].append(para)
        para = None

    for pno in range(4, doc.page_count):
        page = doc[pno]
        for ln in lines_of(page, top=65, bottom=525):
            t = ln["text"]
            if not t or set(t) <= set("~ "):
                continue
            if ln["size"] >= 13.5 and t.startswith("MUAJI"):
                flush()
                sections.append({"title": sentence_case(t.replace("MUAJI ", "")), "items": []})
                item = None
                continue
            if not sections:
                continue
            sp0 = ln["spans"][0]
            is_red = lambda s: s["color"] not in (0, 0x231F20)
            head_txt = "".join(s["text"] for s in ln["spans"][:3])
            m = re.match(r"^\s*(\d{1,2})\.\s*†?\s*(E\s+(?:hënë|martë|mërkurë|enjte|premte|shtunë|diel))\.?", head_txt, re.I)
            if m and is_red(sp0) and sp0["flags"] & 16 and ln["x0"] < 65:
                flush()
                day = m.group(1)
                wd = m.group(2).lower()
                item = {"title": f"{day} {sections[-1]['title'].lower()}, {wd}", "feast": "", "saints": "", "blocks": [], "_head": True}
                sections[-1]["items"].append(item)
                # pjesa tjetër e rreshtit: e kuqe = kremtja, e zeza = shenjtorët e ditës
                rest = ln["spans"]
                consumed = 0
                for s in rest:
                    txt = nfc(s["text"])
                    if consumed < len(m.group(0)):
                        take = min(len(txt), len(m.group(0)) - consumed)
                        consumed += len(txt)
                        txt = txt[take:] if consumed > len(m.group(0)) else ""
                    if not txt.strip():
                        continue
                    if is_red(s): item["feast"] += txt
                    else: item["saints"] += txt
                continue
            if item is None:
                continue
            if item.get("_head"):
                fast = re.match(r"^(Hahen|Kreshm|Ditë Kreshme|Ngrënie|Lejohet|Shpërbërje|Nuk |Ha)", t)
                if ln["x0"] < 75 and not fast and not (ln["bold"] and not ln["red"]):
                    for s in ln["spans"]:
                        if is_red(s): item["feast"] += " " + nfc(s["text"])
                        else: item["saints"] += " " + nfc(s["text"])
                    continue
                item.pop("_head")
                if item["saints"].strip():
                    item["blocks"].append({"t": "saints", "x": dehy(re.sub(r"\s+", " ", item["saints"])).strip()})
            if ln["red"] and not ln["bold"]:
                flush()
                item["blocks"].append({"t": "fast", "x": t})
                continue
            if ln["bold"] and len(t) < 70 and (t.endswith(":") or not re.search(r"[.,;”]$", t)):
                flush()
                item["blocks"].append({"t": "h", "x": t.rstrip(":")})
                continue
            if ln["x0"] > 75 or para is None or para["t"] != "p":
                flush()
                para = {"t": "p", "x": t}
            else:
                para["x"] = join(para["x"], t)
        flush()
    for s in sections:
        for it in s["items"]:
            it.pop("_head", None)
            feast = dehy(re.sub(r"\s+", " ", it.pop("feast", ""))).strip(" .")
            saints = dehy(re.sub(r"\s+", " ", it.pop("saints", ""))).strip()
            if saints and not any(b["t"] == "saints" for b in it["blocks"]):
                it["blocks"].insert(0, {"t": "saints", "x": saints})
            it["ref"] = sentence_case(feast) if feast else ""
    return {"title": "Tipikoja 2026", "sections": sections}


# ---------------------------------------------------------------- Shërbesa
def sherbesa(path):
    doc = pymupdf.open(path)
    sections, item, para = [], None, None
    last_y = None

    def flush():
        nonlocal para
        if item is not None and para and para["x"].strip():
            item["blocks"].append(para)
        para = None

    for pno in range(1, doc.page_count):
        page = doc[pno]
        H = page.rect.height
        for ln in lines_of(page, top=30, bottom=H - 40):
            t = ln["text"]
            if not t or set(t) <= set("* "):
                flush(); continue
            if ln["size"] >= 21 and ln["bold"]:
                flush()
                if sections and sections[-1]["title"].endswith(("së", "e")) and not sections[-1]["items"]:
                    sections[-1]["title"] = join(sections[-1]["title"], t)
                else:
                    sections.append({"title": t, "items": []})
                item = None
                continue
            if ln["size"] >= 15.5 and ln["bold"]:
                flush()
                item = {"title": t, "blocks": []}
                sections[-1]["items"].append(item)
                continue
            if item is None:
                if sections:
                    item = {"title": sections[-1]["title"].replace("Shërbesa e ", ""), "blocks": []}
                    sections[-1]["items"].append(item)
                else:
                    continue
            if ln["size"] < 14.5 and not ln["bold"] and not ln["red"] and t.startswith("(") and t.endswith(")") and not item["blocks"]:
                item["ref"] = t.strip("() ")
                continue
            if ln["red"] and ln["italic"]:
                if para is None or para["t"] != "rubric":
                    flush(); para = {"t": "rubric", "x": ""}
                para["x"] = join(para["x"], t)
                continue
            if ln["red"]:
                flush()
                item["blocks"].append({"t": "h", "x": t})
                continue
            first = ln["spans"][0]
            label = first["text"].strip()
            if first["flags"] & 16 and label.endswith(":") and len(label) < 22:
                flush()
                para = {"t": "role", "who": label.rstrip(":"), "x": re.sub(r"^" + re.escape(label) + r"\s*", "", t)}
                last_y = ln["y"]
                continue
            gap = (ln["y"] - last_y) if last_y is not None else 0
            last_y = ln["y"]
            starts_cap = first["flags"] & 16 and len(first["text"].strip()) == 1
            new_para = gap > 24 or gap < 0 or starts_cap
            if para is None or para["t"] not in ("role", "p"):
                flush(); para = {"t": "p", "x": t}
            elif new_para:
                who = para.get("who")
                flush()
                para = {"t": "role", "who": who, "x": t, "cont": True} if who else {"t": "p", "x": t}
            else:
                para["x"] = join(para["x"], t)
        flush()
    # Mëngjesoret janë një bllok i vetëm në PDF: ndaji sipas titujve të librit
    # (e Përditshme, e të Kremteve, e së Dielës, e Përditshme gjatë Kreshmëve)
    for s in sections:
        new_items = []
        for it in s["items"]:
            cur = None
            for b in it["blocks"]:
                x = b["x"].strip()
                if re.match(r"^(Mëngjesorja|Mbrëmësorja)\b", x) and len(x) < 80:
                    cur = {"title": x, "blocks": []}
                    new_items.append(cur)
                    continue
                if cur is None:
                    cur = {"title": it["title"], "blocks": [], **({"ref": it["ref"]} if it.get("ref") else {})}
                    new_items.append(cur)
                cur["blocks"].append(b)
        s["items"] = [i for i in new_items if i["blocks"]]
    return {"title": "Shërbesa e Mbrëmësores dhe e Mëngjesores", "sections": [s for s in sections if s["items"]]}


# ---------------------------------------------------------------- Libri i Profecive
BOOKNAME = {
    "isaias": "Isaia", "jeremisë": "Jeremia", "ezekielit": "Ezekieli", "danielit": "Danieli", "joelit": "Joeli",
    "zaharisë": "Zaharia", "malakisë": "Malakia", "mikeas": "Mikea", "habakukut": "Habakuku", "sofonisë": "Sofonia",
    "barukut": "Baruku", "jonait": "Jona", "osesë": "Osea", "amosit": "Amosi", "agjeut": "Agjeu", "naumit": "Naumi",
}


def ot_ref(head):
    h = head.strip().rstrip(".")
    m = re.match(r"^Profecia e (\w+)\s*(.*)$", h)
    if m:
        g = m.group(1)
        name = BOOKNAME.get(g.lower()) or re.sub(r"së$", "a", re.sub(r"it$", "i", re.sub(r"ut$", "u", re.sub(r"as$", "a", g))))
        return (name + " " + m.group(2)).strip()
    m = re.match(r"^(\w+?)(it|ut)\s+(\d.*)$", h)          # "Jezekielit 43:27" → "Jezekieli 43:27"
    if m and m.group(1)[:1].isupper():
        return m.group(1) + m.group(2)[0] + " " + m.group(3)
    return h


def profecite(path):
    doc = pymupdf.open(path)
    sections, item, para = [], None, None
    pending_ref = None
    maxright = 0

    def flush():
        nonlocal para
        if item is not None and para and para["x"].strip():
            item["blocks"].append(para)
        para = None

    for pno in range(1, doc.page_count):
        page = doc[pno]
        H, Wd = page.rect.height, page.rect.width
        rows = lines_of(page, top=40, bottom=H - 45)
        maxright = max([maxright] + [r["x1"] for r in rows if not r["bold"]])
        prev = None
        for ln in rows:
            t = ln["text"]
            if not t:
                continue
            centered = abs((ln["x0"] + ln["x1"]) / 2 - Wd / 2) < 40 and ln["x0"] > 120
            if ln["size"] >= 17 and ln["bold"]:
                flush()
                sections.append({"title": t, "items": []})
                item = None; prev = None
                continue
            if not sections:
                continue
            if ln["bold"] and not centered and re.match(r"^\d{1,2}\.|^[A-ZË]", t) and not t.startswith("Leximi"):
                if item is not None and not item["blocks"] and (prev is None or prev.get("bold")):
                    item["title"] = join(item["title"], t)
                else:
                    flush()
                    m = re.match(r"^(\d{1,2})\.\s*(.*)$", t)
                    item = {"title": (f"{m.group(1)} {sections[-1]['title'].lower()} · {m.group(2)}" if m else t).rstrip(". "), "blocks": []}
                    sections[-1]["items"].append(item)
                prev = ln
                continue
            if item is None:
                continue
            if ln["bold"] and t.startswith("Leximi"):
                flush()
                item["blocks"].append({"t": "h", "x": t})
                pending_ref = ""
                prev = ln
                continue
            if pending_ref is not None and centered and not ln["bold"] and (ln["x1"] - ln["x0"]) < 330 and not re.search(r"\d+:\d", pending_ref):
                pending_ref = join(pending_ref, t)
                prev = ln
                continue
            if pending_ref is not None:
                item["blocks"].append({"t": "ref", "x": ot_ref(pending_ref)})
                pending_ref = None
            full_prev = prev is not None and not prev.get("bold") and prev["x1"] > Wd - 100
            if para is None:
                para = {"t": "p", "x": t}
            elif ln["x0"] > 85 and full_prev:
                flush(); para = {"t": "p", "x": t}            # paragraf i ri (prozë)
            elif full_prev:
                para["x"] = join(para["x"], t)                 # vazhdim i rreshtit të prozës
            else:
                para["t"] = "verse"; para["x"] += "\n" + t     # varg poetik
            prev = ln
        flush()
    return {"title": "Libri i Profecive", "sections": sections}


def main(folder):
    out = {
        "tipikoja": tipikoja(os.path.join(folder, "sherbesat", "TIPIKOJA 2026.pdf")),
        "sherbesa": sherbesa(glob.glob(os.path.join(folder, "1 - Sherbesa*"))[0]),
        "profecite": profecite(glob.glob(os.path.join(folder, "Libri-i-Profecive*"))[0]),
    }
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from fix_mbremesorja import fix as fix_mbr
    fix_mbr(out["sherbesa"])   # Mbrëmësoret: pas “Amin.” direkt Psalmi nistor
    for k, d in out.items():
        with open(os.path.join(ROOT, "data", k + ".json"), "w", encoding="utf-8") as f:
            json.dump(d, f, ensure_ascii=False, separators=(",", ":"))
        n = sum(len(s["items"]) for s in d["sections"])
        b = sum(len(i["blocks"]) for s in d["sections"] for i in s["items"])
        print(f"{k}: {len(d['sections'])} seksione, {n} njësi, {b} blloqe")


if __name__ == "__main__":
    main(sys.argv[1])
