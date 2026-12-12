"""Pasdarka e Vogël dhe Pasdarka e Madhe → data/pasdarka.json, me opsionin "Me prift / Pa prift".

Blloqet: h (titull), rubric (udhëzim), role (Prifti/Lexuesi/Kori), p (tekst), chant (himn që psalet, me tingull),
flamuj: pr = vetëm kur ka prift, np = vetëm kur nuk ka prift, score = partitura (faqet e PDF-së me nota).
Përdorimi: py -I tools/extract_pasdarka.py
"""
import json
import os
import re
import unicodedata

import pymupdf
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
PV = r"D:\i vjetri\1-Kodiku i manastirit te Shen Pjetrit, Vithkuq\UltData for Android\2025-10-29 23-45-08\Device Data\Documents\Pasdarka-e-Vogel.pdf"
PM = r"D:\i vjetri\New folder (2)\Pasdarka e Madhe tekst.pdf"
PMN = r"D:\i vjetri\New folder (2)\Pasdarka e Madhe + Nota.pdf"

OPEN_PRIEST = "I bekuar është Perëndia ynë, gjithnjë, tani e përherë e në jetë të jetëve."
OPEN_READER = "Në emër të Atit e të Birit dhe të Shpirtit të Shenjtë. Amin."
CLOSE_READER = "Me uratat e Etërve tanë të shenjtë, o Zot Jisu Krisht, Perëndia ynë, mëshirona dhe shpëtona. Amin."
O_BUKURI = ("O bukuri me nam,* o virgjëri pa cen,* o drit’ e diellit,* o hën’ e qiellit,* shën Gabrieli kur të pa,* "
            "çuditej dhe të thërriste:* Si të të lavdëroj,* o Mari, o Hyjlindëse?* Ç’ këngë të këndoj për ty?* "
            "Nuk e di dhe kërkoj më kot.* Pra, them sikundër jam porositur:* Gëzohu, Virgjëreshë hirplote.*")

# partiturat te "Pasdarka e Madhe + Nota.pdf" (faqet 23–36)
SCORES = {
    "zoti": ("Zoti është bashkë me ne", [23, 24, 25, 26, 27]),
    "kerubim": ("Me trumbeta kipre çdo Kerubim", [27, 28, 29]),
    "zonje": ("Zonjë Hyjlindëse e Tërëshenjtë, ndërmjeto", [29, 30]),
    "fuqi": ("Zot i Madh i fuqive", [31, 32, 33, 34]),
    "braktis": ("Hyjlindëse, mos më braktis · Gjithë shpresën", [35, 36]),
}


def nfc(t):
    return re.sub(r"\s+", " ", unicodedata.normalize("NFC", t).replace("Κ", "K")).strip()


def paragraphs(path, skip_first=0):
    doc = pymupdf.open(path)
    out = []
    for pno in range(doc.page_count):
        for b in doc[pno].get_text("blocks"):
            t = nfc(b[4])
            if not t or re.fullmatch(r"\d{1,3}", t):
                continue
            out.append(t)
    return out[skip_first:]


ROLE = re.compile(r"^(Prifti|Lexuesi|Kori|Dhjakoni)\s*:\s*(.*)$")
HEAD = re.compile(r"^(PSALMI\s*\d+|Psalmi\s*\d+|TRISHENJTI|URAT[ËE].*|Lutje .*|[A-ZËÇ ]{6,}(?:\s+T\.?\s*T?\.?\s*[IV]+)?)$")


def classify(t):
    m = ROLE.match(t)
    if m:
        return {"t": "role", "who": m.group(1), "x": m.group(2).strip()}
    if HEAD.match(t) and len(t) < 70:
        return {"t": "h", "x": t.title() if t.isupper() else t}
    if re.match(r"^(Pastaj|Dhe pastaj|Kur bie|Të Hënën|Të Martën|Dhe menjëherë|Thuhet|Por nëse|kur ka ai|\(Nga|Prej |\(Nëse)", t):
        return {"t": "rubric", "x": t}
    return {"t": "p", "x": t}


SPLIT = re.compile(r"\s(?=(?:Prifti|Lexuesi|Kori)\s*:)|(?<=[.!)])\s+(?=(?:Por nëse nuk ka prift|kur ka ai vazhdon|Pastaj |Beko, o Atë|Mëshiro, o Zot \(\d+\s*herë\)))")
HEAD_IN = re.compile(r"^(Psalmi\s+\d+|Dhoksologjia|Simboli i Besimit|Lutje [A-ZËÇa-zëç ]+?(?=\s*\()|Lutje Engjëllit ruajtës)\s+(.*)$")


def para_lines(path):
    """Paragrafët sipas rreshtave bosh (si në librin e shtypur)."""
    doc = pymupdf.open(path)
    out = []
    for p in doc:
        cur = []
        for line in p.get_text().split("\n"):
            s = line.strip()
            if not s:
                if cur: out.append(nfc(" ".join(cur))); cur = []
                continue
            if re.fullmatch(r"\d{1,3}", s):
                continue
            cur.append(s)
        if cur: out.append(nfc(" ".join(cur)))
    pieces = []
    for t in out:
        for part in SPLIT.split(t):
            part = part.strip()
            if not part:
                continue
            m = HEAD_IN.match(part)
            if m:
                pieces.append(m.group(1)); pieces.append(m.group(2))
            else:
                pieces.append(part)
    return pieces


def small(paras):
    blocks = []
    i = 0
    while i < len(paras):
        t = paras[i]
        # titulli dhe botimi në krye
        if t.startswith("PASDARKA E VOGËL") or t.startswith("Botim") or t.startswith("Tiranë"):
            i += 1; continue
        b = classify(t)
        if re.match(r"^(Psalmi\s+\d+|Dhoksologjia|Simboli i Besimit|Lutje )", t) and len(t) < 70:
            b = {"t": "h", "x": t}
        blocks.append(b); i += 1
    # bashko paragrafët e copëtuar (rresht që nuk mbaron me pikë dhe vazhdon me shkronjë të vogël)
    merged = []
    for b in blocks:
        if merged and b["t"] == "p" and merged[-1]["t"] in ("p", "role") and b["x"][:1].islower():
            merged[-1]["x"] += " " + b["x"]
        else:
            merged.append(b)
    out = []
    nopriest_next = False
    priest_tail = False
    for k, b in enumerate(merged):
        x = b["x"]
        if b["t"] == "rubric" and x.startswith("Por nëse nuk ka prift"):
            nopriest_next = True; continue
        if b["t"] == "rubric" and x.startswith("kur ka ai vazhdon"):
            priest_tail = True; continue
        if x.startswith("Pastaj prifti thotë këto urata"):
            out.append({"t": "rubric", "x": x, "pr": 1}); continue
        if nopriest_next:
            nopriest_next = False
            if b["t"] == "role":
                b = {"t": "p", "x": b["x"]}
            b["np"] = 1; b["who"] = "Lexuesi"; b["t"] = "role"
            out.append(b); continue
        if b["t"] == "role" and b["who"] == "Prifti":
            if x.startswith("(ose Lexuesi)"):
                b["x"] = x.replace("(ose Lexuesi)", "").strip(); b["who"] = "Prifti / Lexuesi"
            else:
                b["x"] = x.replace("(Nëse nuk ka prift nuk thuhet)", "").strip()
                b["pr"] = 1
            if not b["x"] and k + 1 < len(merged):
                continue
            out.append(b); continue
        if b["t"] == "role" and b["who"] == "Lexuesi" and out and out[-1].get("pr") and len(x) < 12:
            b["pr"] = 1                                   # "Amin" pas priftit
        if b["t"] == "p" and x.startswith("Beko, o Atë"):
            b["pr"] = 1
        # në fund: "Me bukurinë e virgjërisë…" → "O bukuri me nam" (Ndenjësoret e Ting. III)
        if b["t"] == "role" and x.startswith("Me bukurinë e virgjërisë"):
            out.append({"t": "h", "x": "O bukuri me nam · Ting. III"})
            out.append({"t": "chant", "x": O_BUKURI, "tone": "Ting. III – Tin oreotita"})
            continue
        if priest_tail and not (b["t"] == "role" and x.startswith("Me bukurinë")):
            b["pr"] = 1
        out.append(b)
        if b["t"] == "role" and b.get("pr") and "Le të lutemi për paqen e botës" in x:
            priest_tail = True
    # hapja dhe mbyllja pa prift
    for b in out:
        if b["t"] == "role" and b["who"] == "Prifti" and b["x"].startswith("I bekuar"):
            b["pr"] = 1
            break
    # "Me uratat…" pas "Gëzohu, o hirplotë" (pa prift) zëvendësohet nga mbyllja në fund, pas "O bukuri me nam"
    last_np = max((k for k, b in enumerate(out) if b.get("np") and b["x"].startswith("Me uratat")), default=None)
    first_np = min((k for k, b in enumerate(out) if b.get("np") and b["x"].startswith("Me uratat")), default=None)
    if last_np is not None and last_np != first_np:
        out.pop(last_np)
    out.append({"t": "role", "who": "Lexuesi", "x": CLOSE_READER, "np": 1})
    return out


def great(paras):
    out = []
    for t in paras:
        if t.startswith("PASDARKA E MADHE"):
            continue
        b = classify(t)
        if out and b["t"] == "p" and out[-1]["t"] in ("p",) and b["x"][:1].islower():
            out[-1]["x"] += " " + b["x"]; continue
        if b["t"] == "p" and b["x"].startswith("Në emër të Atit"):
            out.append({"t": "role", "who": "Prifti", "x": OPEN_PRIEST, "pr": 1})
            out.append({"t": "role", "who": "Lexuesi", "x": "Amin.", "pr": 1})
            out.append({"t": "role", "who": "Lexuesi", "x": OPEN_READER, "np": 1})
            continue
        if b["t"] == "p" and b["x"].startswith("Me uratat e Etërve") and len(b["x"]) < 140:
            out.append({"t": "role", "who": "Prifti", "x": b["x"], "pr": 1})
            out.append({"t": "role", "who": "Lexuesi", "x": "Amin.", "pr": 1})
            out.append({"t": "role", "who": "Lexuesi", "x": CLOSE_READER, "np": 1})
            continue
        # himnet që psalen → me partiturë
        low = b["x"].lower()
        if b["t"] in ("p", "h"):
            if low.startswith("zoti është bashkë me ne"): b["score"] = "zoti"
            elif "me trumbeta kipre" in low: b["score"] = "kerubim"
            elif low.startswith("zonjë hyjlindëse e tërëshenjtë"): b["score"] = "zonje"
            elif low.startswith("kirie ton dhinameon") or low.startswith("zot i fuqive") or low.startswith("o zot i fuqive"): b["score"] = "fuqi"
            elif low.startswith("hyjlindëse e tërëshenjtë, mos më braktis"): b["score"] = "braktis"
        out.append(b)
    return out


def render_scores():
    doc = pymupdf.open(PMN)
    os.makedirs(os.path.join(ROOT, "img", "nota"), exist_ok=True)
    files = {}
    for pn in range(22, doc.page_count):
        pix = doc[pn].get_pixmap(dpi=150)
        im = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
        name = f"img/nota/pm{pn + 1}.webp"
        im.save(os.path.join(ROOT, name), "WEBP", quality=72)
        files[pn + 1] = name
    return {k: {"title": t, "pages": [files[p] for p in pages if p in files]} for k, (t, pages) in SCORES.items()}


def main():
    pv = small(para_lines(PV))
    pm = great(paragraphs(PM))
    scores = render_scores()
    data = {
        "title": "Pasdarka",
        "scores": scores,
        "sections": [{"title": "Shërbesat e Pasdarkës", "items": [
            {"title": "Pasdarka e Vogël", "ref": "Thuhet çdo mbrëmje pas darkës", "priest": True, "blocks": pv},
            {"title": "Pasdarka e Madhe", "ref": "Thuhet gjatë Kreshmëve të Mëdha", "priest": True, "blocks": pm},
        ]}],
    }
    with open(os.path.join(ROOT, "data", "pasdarka.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    for name, bl in (("Pasdarka e Vogël", pv), ("Pasdarka e Madhe", pm)):
        print(name, len(bl), "blloqe;", sum(1 for b in bl if b.get("pr")), "vetëm me prift;", sum(1 for b in bl if b.get("np")), "vetëm pa prift;",
              sum(1 for b in bl if b.get("score")), "me partiturë")


if __name__ == "__main__":
    main()
