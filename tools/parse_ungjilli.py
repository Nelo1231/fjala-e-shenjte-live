"""Hapi 2: nga JSON-et e OCR-së → data/ungjilli.json (leximet e Ungjillit sipas ditëve).

Përdorimi:  py -I tools/parse_ungjilli.py <dosja_ocr> data/ungjilli.json [dropcaps.json]
"""
import glob
import json
import os
import re
import statistics
import sys
import unicodedata

GOSPELS = {"Joanit": "Joanit", "Mattheut": "Mattheut", "Mateut": "Mattheut", "Llukait": "Llukait", "Markut": "Markut"}
SIPAS = re.compile(r"^Sipas\s+(Joanit|Mattheut|Mateut|Llukait|Markut)\b\s*(\d+)?")

# Gërma e madhe e zbukuruar shpesh nuk lexohet nga OCR; e nxjerrim nga fillimi i tekstit.
CAP_RULES = [
    (r"^ë\s", "N"),             # Në atë kohë / Në ato ditë
    (r"^u tha\b", "J"),         # Ju tha? (kontrollohet më poshtë)
    (r"^tha\b", "U "),          # U tha Zoti
    (r"^ha\b", "T"),            # Tha Zoti
    (r"^snjë\b", "A"),          # Asnjë
    (r"^dhe\b", "E"),           # Edhe
    (r"^dërsa\b", "N"),         # Ndërsa
    (r"^illimi\b", "F"),        # Fillimi
    (r"^asi\b", "P"),           # Pasi
    (r"^itën\b", "D"),          # Ditën
]


MONTHS = {"Shtatorit": "shtator", "Tetorit": "tetor", "Nëntorit": "nëntor", "Dhjetorit": "dhjetor",
          "Janarit": "janar", "Shkurtit": "shkurt", "Marsit": "mars", "Prillit": "prill", "Majit": "maj",
          "Qershorit": "qershor", "Korrikut": "korrik", "Gushtit": "gusht"}


def month_of(section):
    for k, v in MONTHS.items():
        if section and k.lower() in section.lower():
            return v
    return None


# Korrigjime me dorë për fillimet që OCR-ja i prishi (gërma e zbukuruar + rreshtat pranë saj)
FIXES = [
    (r"^[-–\s]*e atë kohë", "Në atë kohë"),
    (r"^[ëe€]\s+atë kohë", "Në atë kohë"),
    (r"^[\"?]\. të k h.*?pranë", "Në atë kohë Jisui thirri pranë"),
    (r"^të e se se [\"?], Zoti këtë paravol+:", "Tha Zoti këtë paravoli:"),
    (r"që ki ishte një Ka kujdestar", "që kishte një kujdestar"),
    (r"^asht[eë] ditë", "Gjashtë ditë"),
    (r"^ur Jisui", "Kur Jisui"),
    (r"^iu ngjall", "Si u ngjall"),
    (r"^Diu ngjall", "Si u ngjall"),
    (r"^ibrii gjenealogjisë", "Libri i gjenealogjisë"),
]


JUNK = re.compile(r"(?<![\w])(?:INE|TT|NR|QEKË|MESHA|DT|SH|RR|AA RIT|AA|RIT|NE|IN)(?![\w])\.?\s*")


def fix_text(p):
    """OCR-ja e lexon "?" si thonjëz mbyllëse. Thonjëza pa hapje para saj → pikëpyetje."""
    p = JUNK.sub("", p)
    p = re.sub(r"(?<![\w])SI(?![\w])", "Si", p)
    p = re.sub(r"(?<![\w])TI(?![\w])", "Ti", p)
    out, open_q = [], False
    for i, ch in enumerate(p):
        if ch == '"':
            prev = p[i - 1] if i else " "
            nxt = p[i + 1] if i + 1 < len(p) else " "
            if (prev.isspace() or prev in ":(") and (nxt.isalpha() or nxt in "'"):
                open_q = True            # thonjëz hapëse
            elif open_q:
                open_q = False           # thonjëz mbyllëse
            else:
                ch = "?"
        out.append(ch)
    return re.sub(r"\s{2,}", " ", "".join(out)).strip()


SMALL = {"e", "së", "të", "i", "në", "dhe", "pas", "ose", "nga", "për", "mbi", "sipas", "deri", "me"}


def nice(t):
    """"TË DIELËN E JAVËS SË PARË" → "Të Dielën e Javës së Parë"."""
    words = t.lower().split()
    out = []
    for i, w in enumerate(words):
        out.append(w if (i and w in SMALL) else w[:1].upper() + w[1:])
    return " ".join(out)


def infer_cap(t):
    for pat, cap in CAP_RULES:
        if re.match(pat, t):
            return cap
    return None


def lines_from(words, tol):
    """Grupon fjalët në rreshta sipas lartësisë."""
    words = sorted(words, key=lambda w: (w["y"] + w["h"] / 2, w["x"]))
    lines = []
    for w in words:
        yc = w["y"] + w["h"] / 2
        if lines and abs(lines[-1]["yc"] - yc) < tol:
            lines[-1]["w"].append(w)
            ws = lines[-1]["w"]
            lines[-1]["yc"] = sum(v["y"] + v["h"] / 2 for v in ws) / len(ws)
        else:
            lines.append({"yc": yc, "w": [w]})
    for ln in lines:
        ln["w"].sort(key=lambda w: w["x"])
        ln["x0"] = ln["w"][0]["x"]
        ln["x1"] = max(w["x"] + w["w"] for w in ln["w"])
        ln["text"] = " ".join(w["t"] for w in ln["w"])
        tot = sum(w["w"] for w in ln["w"]) or 1
        ln["red"] = sum(w["red"] * w["w"] for w in ln["w"]) / tot
        ln["h"] = statistics.median(w["h"] for w in ln["w"])
    return lines


def clean(t):
    t = unicodedata.normalize("NFC", t)
    t = re.sub(r"\b1i\b", "i", t)                 # OCR: "1i" → "i"
    t = re.sub(r"(?<=[a-zë])7(?=[\s\"'”]|$)", "?", t)  # OCR: "tij7" → "tij?"
    t = re.sub(r"(?<=\w)1 (?=tij\b)", " i ", t)   # "emri1 tij" → "emri i tij"
    t = t.replace(",0o ", ", o ")
    t = t.replace("’", "'").replace("‘", "'").replace("“", "\"").replace("”", "\"")
    t = re.sub(r"\s+", " ", t).strip()
    return t


def join(a, b):
    if not a:
        return b
    if re.search(r"\w-$", a) and b[:1].islower():
        return a[:-1] + b
    return a + " " + b


def is_caps(t):
    letters = [c for c in t if c.isalpha()]
    return letters and sum(c.isupper() for c in letters) / len(letters) > 0.75


def main(src, dst, caps_file=None):
    caps = {}
    if caps_file and os.path.exists(caps_file):
        caps = json.load(open(caps_file, encoding="utf-8"))
    pages = [json.load(open(f, encoding="utf-8")) for f in sorted(glob.glob(os.path.join(src, "p*.json")))]
    readings = []
    title_lines, service = [], None
    title_fresh = False
    cur = None
    section = None
    pending_kreu = []      # (faqja, kolona, y, tekst)
    last_title = {}
    last_service = {}

    def finish_title():
        nonlocal title_fresh
        title_fresh = False

    for pg in pages:
        if pg["page"] < 13 or not pg["words"]:
            continue
        W, H = pg["W"], pg["H"]
        ws = pg["words"]
        # tabelat (gjetja e kapitujve, rregullatori i leximeve) nuk janë lexime
        body_ws = [w["t"] for w in ws if w["y"] > H * 0.085]
        digits = sum(1 for t in body_ws if re.search(r"\d", t)) / max(1, len(body_ws))
        if pg["page"] >= 343 or digits > 0.15 or " ".join(body_ws[:3]).startswith("GJETJA SIPAS"):
            cur = None
            continue
        body_h = statistics.median([w["h"] for w in ws if w["red"] < 0.3] or [44])
        top = H * 0.085
        head = [w for w in ws if w["y"] < top]
        htxt = " ".join(w["t"] for w in sorted(head, key=lambda w: w["x"]) if w["red"] > 0.5)
        if htxt.strip():
            section = nice(clean(htxt))
        rest = [w for w in ws if w["y"] >= top and w["y"] < H * 0.95]
        margin = [w for w in rest if w["red"] > 0.5 and w["h"] < body_h * 0.86]
        dropc = [w for w in rest if w["red"] > 0.5 and w["h"] > body_h * 1.6]
        main = [w for w in rest if w not in margin and w not in dropc]
        # shënimet në anë: "Kreu 20:19-25"
        mlines = lines_from(margin, 18)
        for i, ml in enumerate(mlines):
            if ml["text"].startswith("Kreu"):
                nxt = ml["text"][4:].strip()
                if not nxt and i + 1 < len(mlines):
                    nxt = mlines[i + 1]["text"]
                m = re.match(r"[\d:,\s\-–.]+", nxt.replace(";", ","))
                if m:
                    col = 0 if (ml["x0"] + ml["x1"]) / 2 < W / 2 else 1
                    pending_kreu.append((pg["page"], col, ml["yc"], m.group(0).strip(" ,.-")))
        for col in (0, 1):
            cw = [w for w in main if ((w["x"] + w["w"] / 2) < W / 2) == (col == 0)]
            # kufijtë e kolonës nga fjalët e zeza (shënimet e kuqe anash nuk llogariten)
            black = lines_from([w for w in cw if w["red"] < 0.3], body_h * 0.55)
            xs = sorted(round(ln["x0"] / 8) * 8 for ln in black if len(ln["text"]) > 25)
            left = statistics.mode(xs) if xs else (W * 0.16 if col == 0 else W * 0.55)
            left = min([x for x in xs if x >= left - 12] or [left])
            rights = sorted(ln["x1"] for ln in black if len(ln["text"]) > 25)
            right = rights[int(len(rights) * 0.9)] if rights else W
            cw = [w for w in cw if w["red"] < 0.5 or left - 20 <= w["x"] + w["w"] / 2 <= right + 20]
            lines = lines_from(cw, body_h * 0.55)
            cdrops = [w for w in dropc if ((w["x"] + w["w"] / 2) < W / 2) == (col == 0)]
            for ln in lines:
                t = clean(ln["text"])
                if not t:
                    continue
                if ln["red"] > 0.5:
                    if "~" in t or sum(c.isalpha() for c in t) < 3:
                        continue
                    t = re.sub(r"^[•·e\s]+(?=[A-ZËÇ])|(?<=[A-ZËÇ])[\s•·e]+$", "", t).strip()
                    if is_caps(t):
                        lt = last_title.get("pos")
                        if lt and (lt[0] != pg["page"] or lt[1] != col or ln["yc"] - lt[2] > body_h * 3.2):
                            title_fresh = False
                        last_title["pos"] = (pg["page"], col, ln["yc"])
                        if not title_fresh:
                            title_lines, service = [], None
                            title_fresh = True
                        title_lines.append(t)
                    else:
                        # rreshta të kuq të zakonshëm: "Në Liturgji", ose "6. I apostullit të shenjtë…"
                        ls = last_service.get("pos")
                        cont = ls and ls[0] == pg["page"] and ls[1] == col and ln["yc"] - ls[2] < body_h * 2.2 and service
                        last_service["pos"] = (pg["page"], col, ln["yc"])
                        title_fresh = False
                        if cont:
                            service = join(service, t)
                        else:
                            service = t
                        md = re.match(r"^(?:[†T+\W]\s*)?(\d{1,2})\s*\.\s*(.*)", service)
                        if md and month_of(section):
                            # dita e Minologjionit: titulli bëhet data
                            title_lines = [f"{md.group(1)} {month_of(section)}"]
                            service = md.group(2)
                            last_service["pos"] = (pg["page"], col, ln["yc"])
                    continue
                m = SIPAS.match(t)
                if m and ln["x0"] > left + 60:
                    title_fresh = False
                    cur = {"title": " ".join(title_lines), "service": service, "gospel": GOSPELS[m.group(1)],
                           "n": int(m.group(2)) if m.group(2) else None, "section": section,
                           "page": pg["page"], "col": col, "y": ln["yc"], "paras": [], "fresh": 0,
                           "cap": None}
                    # gërma e madhe e zbukuruar
                    near = [w for w in cdrops if 0 < w["y"] - ln["yc"] < body_h * 6]
                    if near:
                        d = max(near, key=lambda w: w["h"])
                        cur["cap_box"] = [pg["page"], d["x"], d["y"], d["w"], d["h"]]
                        if len(d["t"]) == 1 and d["t"].isupper() and d["conf"] > 60:
                            cur["cap"] = d["t"]
                        cur["cap_right"] = d["x"] + d["w"]
                    readings.append(cur)
                    continue
                if cur is None or ln["red"] > 0.3:
                    continue
                # trupi i tekstit
                words = ln["w"]
                if cur["fresh"] < 3 and cur.get("cap_right"):
                    words = [w for w in words if w["x"] > cur["cap_right"] - 5 or len(w["t"]) > 2]
                    t = clean(" ".join(w["t"] for w in words))
                    if not t:
                        continue
                    if cur["fresh"] == 0:
                        cur["paras"].append(t)
                    else:
                        cur["paras"][-1] = join(cur["paras"][-1], t)
                    cur["fresh"] += 1
                    continue
                if cur["fresh"] == 0:
                    cur["paras"].append(t)
                elif ln["x0"] > left + body_h * 0.9 and ln["x0"] < left + body_h * 3:
                    cur["paras"].append(t)
                else:
                    if cur["paras"]:
                        cur["paras"][-1] = join(cur["paras"][-1], t)
                    else:
                        cur["paras"].append(t)
                cur["fresh"] += 1

    # lidh "Kreu" me leximin më të afërt
    for (page, col, y, ref) in pending_kreu:
        best, bd = None, 1e9
        for r in readings:
            if r.get("page") == page and r.get("col") == col and "y" in r:
                dy = y - r["y"]
                if -150 < dy < 900 and abs(dy) < bd:
                    best, bd = r, abs(dy)
        if best is not None and not best.get("kreu"):
            best["kreu"] = ref

    # gërmat e mëdha të njohura me dorë
    for r in readings:
        if r.get("paras"):
            r["paras"] = [fix_text(p) for p in r["paras"] if not re.fullmatch(r"[\d\W]{1,6}", p)]
            r["paras"] = [p for p in r["paras"] if p]
            if r["paras"]:
                for pat, rep in FIXES:
                    r["paras"][0] = re.sub(pat, rep, r["paras"][0])
        if r.get("kreu") and not re.search(r"\d+:\s*\d", r["kreu"]):
            r.pop("kreu")
        key = str(r.get("cap_box", [""])[0]) + ":" + str(r.get("cap_box", ["", ""])[1]) if r.get("cap_box") else None
        if key and key in caps:
            r["cap"] = caps[key]
        if r.get("paras") and not r.get("cap") and r["paras"][0][:1].islower():
            r["cap"] = infer_cap(r["paras"][0])
        if r.get("paras") and r.get("cap") and r["paras"][0][:1].islower():
            r["paras"][0] = r["cap"] + r["paras"][0]

    # Leximet e shkurtuara ("Në atë ditë… (Shih faqe 250)") marrin tekstin e plotë nga i njëjti perikop
    full = {}
    for r in readings:
        if r.get("see") or not r.get("paras") or not r.get("n"):
            continue
        k = (r["gospel"], r["n"])
        if len(" ".join(r["paras"])) > len(" ".join(full.get(k, {}).get("paras", []))):
            full[k] = r
    for r in readings:
        if r.get("see") or not r.get("paras"):
            continue
        txt = " ".join(r["paras"])
        if len(txt) < 260 and re.search(r"(\.\.\.|…)\W*$", txt):
            k = (r["gospel"], r.get("n"))
            f = full.get(k)
            if f and f is not r and len(" ".join(f["paras"])) > len(txt) + 40:
                r["paras"] = list(f["paras"])
                r["kreu"] = r.get("kreu") or f.get("kreu")

    out_items = []
    for r in readings:
        if r.get("see"):
            continue
        if not r["paras"]:
            continue
        out_items.append(r)

    # seksionet sipas titullit të faqes
    sections = []
    for r in out_items:
        sec = r["section"] or "Ungjilli sipas Joanit"
        if not sections or sections[-1]["title"] != sec:
            sections.append({"title": sec, "items": []})
        title = nice(r["title"]) if r["title"] else f"Sipas {r['gospel']}"
        title = re.sub(r"^Mëngjesori\w*\s*(?:[Ii]\s+)?", "Ungjilli Mëngjesor i ", title)
        if r["service"]:
            svc = re.sub(r"^T\s+(?=[a-zë])", "I ", r["service"])
            title += " · " + svc
        ref = f"Sipas {r['gospel']}"
        if r.get("kreu"):
            ref += " " + r["kreu"]
        if r.get("n"):
            ref += f" (perikopi {r['n']})"
        sections[-1]["items"].append({"title": title, "ref": ref, "v": r["paras"], "plain": True,
                                      "page": r["page"], **({"nocap": True} if not r.get("cap") and r.get("cap_box") else {})})
    out = {
        "title": "Ungjilli",
        "source": "Hyjnor dhe i Shenjtë Ungjilli — Botim i Kishës Orthodhokse Autoqefale të Shqipërisë, Tiranë 2023",
        "sections": sections,
    }
    with open(dst, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    n = sum(len(s["items"]) for s in sections)
    nocap = [r for r in out_items if r.get("cap_box") and not r.get("cap")]
    print(f"{len(sections)} seksione, {n} lexime; pa gërmë fillestare: {len(nocap)}; me Kreu: {sum(1 for r in out_items if r.get('kreu'))}")
    with open(os.path.join(src, "_nocap.json"), "w", encoding="utf-8") as f:
        json.dump([r["cap_box"] for r in nocap], f)


if __name__ == "__main__":
    main(*sys.argv[1:])
