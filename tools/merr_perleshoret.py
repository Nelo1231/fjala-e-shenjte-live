# -*- coding: utf-8 -*-
r"""Përlëshoret dhe Shkurtoret e ditës → data\perleshoret.json (+ .js)

  py -X utf8 tools\merr_perleshoret.py

Burimi i vetëm i rregullit është Tipikoja e KOASh-it (data\tipikoja.json): çfarë psalet pas Hyrjes në Liturgji
(Përlëshoret dhe Shkurtorja), me fillimin e himnit siç e citon Tipikoja.
Teksti i plotë kërkohet vetëm në librat e Kishës që janë tashmë në aplikacion (Këndi i Lutjes, Shërbesat,
Tetëtingullshi, Akathisti, Apostulli …). Kur nuk gjendet, ruhet vetëm udhëzimi i Tipikosë — nuk shpikim tekste.
Regjistrimi (psal …) lidhet vetëm kur titulli i videos ka të njëjtin fillim himni."""
import datetime
import html as H
import json
import os
import re
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = lambda n: os.path.join(ROOT, "data", n)


def nrm(s):
    s = unicodedata.normalize("NFD", (s or "").lower().replace("’", "").replace("'", ""))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9 ]+", " ", s).split()


GREEK = re.compile(r"[Ͱ-Ͽ]")
TING = re.compile(r"^\s*(Ting(?:ulli|\.)\s*[^.:]{0,40})", re.I)
POOL = []  # {w: [fjalët], x: teksti, src, tone}


def add(x, src, tone=""):
    x = re.sub(r"\s+", " ", H.unescape(re.sub(r"<[^>]+>", " ", x or ""))).strip()
    if len(x) < 30 or GREEK.search(x):
        return
    w = nrm(x)
    if len(w) >= 6:
        POOL.append({"w": w, "x": x, "src": src, "tone": tone})


def blocks(bl, src):
    tone = ""; gap = 9
    for b in bl or []:
        if isinstance(b, (list, tuple)):
            t, x = (b + ["", ""])[:2]
        elif isinstance(b, dict):
            t, x = b.get("t", ""), b.get("x", "")
        else:
            continue
        if not isinstance(x, str):
            continue
        m = TING.match(x)
        if (m or t == "t") and len(x) < 60:
            tone, gap = (m.group(1) if m else x).strip(" ,"), 0
            continue
        gap += 1
        if t in ("p", "q", "v", "text", "verse", "role"):
            add(x, src, tone if gap <= 2 else "")


def load_pool():
    K = json.load(open(D("kendi_lutjes.json"), encoding="utf-8"))
    for it in K.get("items", []):
        src = "Këndi i Lutjes · " + it.get("t", "")
        tone, gap = "", 9
        for m in re.finditer(r"<(p|h\d)[^>]*>(.*?)</\1>", it.get("html", ""), re.S):
            tx = re.sub(r"\s+", " ", H.unescape(re.sub(r"<[^>]+>", " ", m.group(2)))).strip()
            t2 = TING.match(tx)
            if t2 and len(tx) < 60:
                tone, gap = t2.group(1).strip(" ,"), 0
                continue
            gap += 1
            if m.group(1) == "p":
                add(tx, src, tone if gap <= 2 else "")
    for name in ("sherbesa", "akathisti", "apostulli", "kungimi", "pasdarka", "profecite", "kanonet"):
        try:
            d = json.load(open(D(name + ".json"), encoding="utf-8"))
        except Exception:
            continue
        top = d.get("title", name)
        for sc in d.get("sections", []):
            for it in sc.get("items", []) or [sc]:
                blocks(it.get("blocks"), f"{top} · {it.get('title', sc.get('title', ''))}".strip(" ·"))
    try:  # Mujoret (shërbesat e Kishës së muajit)
        for it in json.load(open(D("mujoret.json"), encoding="utf-8")).get("items", []):
            blocks(it.get("b"), it.get("t", "Mujori"))
    except Exception:
        pass
    T = json.load(open(D("tetetingullshi.json"), encoding="utf-8"))
    for ti, tt in enumerate(T.get("tones", [])):
        for sc in tt.get("sections", []):
            for b in sc.get("blocks", []):
                if b.get("t") == "p":
                    add(b.get("x"), f"Tetëtingullshi · {sc.get('title', '')}", TONES[ti] if ti < 8 else "")


TONES = ["Ting. I", "Ting. II", "Ting. III", "Ting. IV", "Ting. Tërthor I", "Ting. Tërthor II", "Ting. i Rëndë", "Ting. Tërthor IV"]


def find(inc, lab=""):
    w = nrm(inc)
    okto = "ngjall" in (lab or "")
    if len(w) < (2 if okto else 3):
        return None
    k = w[:5]
    pool = [p for p in POOL if p["src"].startswith("Tetëtingullshi")] if okto else POOL
    hits = [p for p in pool if p["w"][:len(k)] == k]
    if not hits:
        return None
    hits.sort(key=lambda p: (not p["tone"], len(p["x"])))
    return hits[0]


VID = []


def video(inc, x):
    k = " ".join(nrm(inc)[:4])
    if len(k) < 10:
        return None
    for v in VID:
        n = " ".join(nrm(v["t"]))
        if k in n and re.search(r"përlëshor|shkurtor|tropar|psal", v["t"], re.I):
            return v["id"]
    return None


KW = re.compile(r"(PËRLËSHOR\w*|SHKURTOR\w*)", re.I)


def cut(b):
    """deri te pika që mbyll fjalinë, jashtë thonjëzave"""
    q = False
    for i, c in enumerate(b):
        if c == "“":
            q = True
        elif c == "”":
            q = False
        elif c == "." and not q and (i + 1 == len(b) or b[i + 1] == " ") and b[i - 1:i] not in (".", "…") \
                and not re.search(r"\b(?:dt|fq|Ting|Tërth|nr)$", b[:i]):
            return b[:i]
    return b


def parse(seg):
    """«PËRLËSHORET: ngjallësore: “Që lartazi...”, e së kremtes: “Sot është...” dhe e kishës. SHKURTORJA: “…”» → lista"""
    out = []
    for m in KW.finditer(seg):
        kind = "sh" if m.group(1).upper().startswith("SHKURTOR") else "pe"
        end = KW.search(seg, m.end())
        body = seg[m.end(): end.start() if end else len(seg)]
        body = re.split(r"\b(?:APOSTULLI|UNGJILLI|Pas “|NDENJËSOR|DËRGIM|SINAKSARI|KUNGATOR|PAMË|Në vend të)|“PAMË|“Pamë|~", body)[0]
        body = cut(body)
        pos, any_ = 0, False
        for q in re.finditer(r"“\s*([^”]+?)\s*”", body):
            lab = re.sub(r"^[\s,.:;]*(?:dhe\s+)?|[\s,.:;]*$", "", body[pos:q.start()])
            lab = re.sub(r"^(?:psalet|psalen)\s+|\s+dhe$", "", lab)
            out.append({"k": kind, "l": lab, "i": q.group(1).rstrip(" .…")})
            pos, any_ = q.end(), True
        rest = re.sub(r"^[\s,.:;]*(?:dhe\s+)?|[\s,.:;]*$", "", body[pos:])
        rest = re.sub(r"\s+dhe$", "", re.split(r"\.\s|\s\(", rest)[0])
        if rest and len(rest) < 60 and not re.search(r"herë|Liturgji|mbetur", rest):
            for part in re.split(r",\s*|\s+dhe\s+", rest):
                part = part.strip(" .")
                if part and part not in ("po ajo", "psalet", "psalen"):
                    out.append({"k": kind, "l": part, "i": ""})
        elif not any_ and not rest:
            out.append({"k": kind, "l": "", "i": ""})
    return out


LABEL = {
    "pe": "Përlëshorja", "sh": "Shkurtorja",
}


def main():
    load_pool()
    global VID
    try:
        VID = json.load(open(D("himnet.json"), encoding="utf-8")).get("videos", [])
    except Exception:
        VID = []
    tp = json.load(open(D("tipikoja.json"), encoding="utf-8"))
    year = int(re.search(r"\d{4}", tp.get("title", "2026")).group(0))
    days, nfull, nall = {}, 0, 0
    for mi, sc in enumerate(tp["sections"]):
        for it in sc["items"]:
            dd = int(re.match(r"\d+", it["title"]).group(0))
            part, lit = "", []
            saints = " ".join(b["x"] for b in it["blocks"] if b["t"] == "saints")
            for b in it["blocks"]:
                if b["t"] == "h":
                    part = "lit" if re.search(r"Liturgji", b["x"], re.I) else "x"
                elif b["t"] == "p" and part == "lit":
                    lit.append(b["x"])
            txt = re.sub(r"(\w)-\s+(\w)", r"\1\2", " ".join(lit))
            txt = re.sub(r"\s+", " ", txt).split("~")[0]  # shënimet pas «~ ~ * ~ ~» s'janë rregulli i ditës
            # vetëm fjalitë pas Hyrjes: «Pas HYRJES …», «PËRLËSHORJA …», «SHKURTORJA …»
            seg = " ".join(s for s in re.split(r"(?<=[.”])\s+(?=[A-ZËÇ“])", txt) if KW.search(s))
            if not seg:
                continue
            hy, seen = [], set()
            for h in parse(seg):
                key = (h["k"], " ".join(nrm(h["i"])[:3]) or h["l"])
                if key in seen:
                    continue
                seen.add(key)
                r = find(h["i"], h["k"] + " " + h["l"]) if h["i"] else None
                o = {"k": h["k"], "l": h["l"], "i": h["i"]}
                if r:
                    o.update({"x": r["x"], "src": r["src"]})
                    if r["tone"]:
                        o["tone"] = r["tone"]
                v = video(h["i"], r["x"] if r else "") if h["i"] else None
                if v:
                    o["v"] = v
                hy.append(o)
                nall += 1
                nfull += 1 if r else 0
            if hy:
                days[f"{mi + 1:02d}-{dd:02d}"] = {"s": saints, "tp": seg, "h": hy}
    doc = {"updated": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "year": year,
           "src": "Tipikoja e Kishës Orthodhokse Autoqefale të Shqipërisë", "days": days}
    json.dump(doc, open(D("perleshoret.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    with open(D("perleshoret.js"), "w", encoding="utf-8") as f:
        f.write('window.FS_DATA=window.FS_DATA||{};FS_DATA["perleshoret"]=' + json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + ";")
    print(f"{len(days)} ditë · {nall} himne · {nfull} me tekst të plotë · {sum(1 for d in days.values() for h in d['h'] if 'v' in h)} me regjistrim")


if __name__ == "__main__":
    main()
