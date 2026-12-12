# -*- coding: utf-8 -*-
r"""Kontrolli i rreptë i Shërbesave të ditës (Mbrëmësorja, Mëngjesorja, Liturgjia) → dist\kontrolli_sherbesave.json

Kontrollon të dhënat nga të cilat formohen shërbesat (pa shfletues):
  · Mujoret (data/mujoret.json + data/mujoret_autori.json, ai i autorit ka gjithmonë përparësi):
      shërbesa të dyfishta për të njëjtën datë, blloqe identike radhazi, «Lavdi»/«Tani» të dyfishta,
      «Lavdi»/«Tani» pa himn pas, blloqe bosh, drejtshkrimi, greqisht, «Tërt.» në vend të «Tërth.»;
  · Libri i shërbesave (data/sherbesa.json), Ungjilli (fragmente OCR) dhe Tipikoja (data/tipikoja.json): drejtshkrimi;
  · Tipikoja e ditëve në periudhë: «Lavdi…» dy herë pa «Tani…» ndërmjet, numri i vargëzimeve që s'lexohet
    («që bëhen / të cilat bëhen»), ditë pa Mujore kur Tipikoja kërkon himnet e shenjtorit (vende bosh në shërbesë).
Me --dump DOSJE kontrollon edhe shërbesat e shfaqura (JSON nga tools/kontrollo_sherbesat_harvest.js):
  rreshta identikë radhazi, «Lavdi Atit…»/«Tani e përherë…» dy herë radhazi, vende bosh «Nga Mujori» kur Mujori e ka datën,
  kuti pa tekst, tituj brenda himneve, numri i vargëzimeve te «O Zot thirra» sipas Tipikosë, drejtshkrimi, greqisht/anglisht,
  përmbledhja e librit me përlëshoret e të gjitha kategorive.

Përdorimi:
  py -X utf8 tools\kontrollo_sherbesat.py                       (muaji i tanishëm, si Tipikoja e tanishme)
  py -X utf8 tools\kontrollo_sherbesat.py --nga 2026-12-01 --deri 2026-12-31 [--dump DOSJE]
E nis auto_sinkronizo.py pas Mujoreve; nuk e ndalon kurrë publikimin (gabimet vetëm shënohen)."""
import collections, datetime, glob, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "dist", "kontrolli_sherbesave.json")
sys.path.insert(0, os.path.join(ROOT, "tools"))
try:
    from ortografia_orthodhokse import orthodox
except Exception:   # pa filtrin: vetëm rregullat e mëposhtme
    def orthodox(t, terms=True):
        return t

# trajta të gabuara që s'i kap ortografia_orthodhokse (të njëjtat i ndreq svcFix në js/app.js)
SPELL = [
    (re.compile(r"(?<!\w)Ndjenjësor"), "Ndenjësor"),
    (re.compile(r"(?<!\w)Psalnim(?!\w)"), "Psalmin"),
    (re.compile(r"(?<!\w)Tërt\.(?!h)"), "Tërth."),
    (re.compile(r"(?<!\w)Ting\.\s+R(?!\w)"), "Ting. i Rëndë"),
    (re.compile(r"(?<!\w)(?:Theotokos|Theotokion|Teotok\w*)"), "Hyjlindëse"),
    (re.compile(r"(?<!\w)(?:Jezus\w*|Jesus)"), "Jisu"),
    (re.compile(r"[  ]{2,}"), "hapësirë e dyfishtë"),
]
GREEK = re.compile(r"[Ͱ-Ͽἀ-῿]")
ENG = re.compile(r"\b(?:the|and|of|with|which|Glory|Both now|Kontakion|Troparion|Apolytikion|Stichera|Theotokion|Exapostilarion|Doxastikon)\b")


def jload(name):
    try:
        return json.load(open(os.path.join(ROOT, "data", name), encoding="utf-8"))
    except Exception:
        return None


def spell(t):
    """[(arsyeja, fragmenti)] për një tekst"""
    out = []
    if not isinstance(t, str) or not t:
        return out
    o = orthodox(t)
    if o != t:
        pair = next(((a, b) for a, b in zip(t.split(), o.split()) if a != b), ("", ""))
        out.append(("ortografia orthodhokse", f"{pair[0]} → {pair[1]}"))
    for rx, why in SPELL:
        m = rx.search(t)
        if m:
            out.append((why, m.group(0)))
    g = GREEK.search(t)
    if g:
        out.append(("greqisht", g.group(0)))
    return out


class Rep:
    def __init__(self):
        self.cls = collections.defaultdict(list)

    def add(self, cls, where, msg, ex=""):
        self.cls[cls].append({"ku": where, "msg": msg, "ex": str(ex)[:160]})

    def doc(self):
        return {k: {"numri": len(v), "shembuj": v[:12]} for k, v in sorted(self.cls.items(), key=lambda kv: -len(kv[1]))}


# ---------------- Mujoret ----------------
def check_mujoret(R):
    mj = (jload("mujoret.json") or {}).get("items", [])
    au = (jload("mujoret_autori.json") or {}).get("items", [])
    hiq = {"11-09-sherbesa-e-shen-nektarit"}
    bydate = collections.defaultdict(list)
    have = set()
    for src, items in (("mujoret", mj), ("autori", au)):
        for it in items:
            if it.get("id") in hiq:
                continue
            where = f"{src}:{it.get('id')}"
            try:
                md = (int(it["m"]), int(it["d"]))
            except Exception:
                R.add("mj_data", where, "pa muaj/ditë të vlefshme")
                continue
            have.add(md)
            if src == "mujoret":
                bydate[md].append(it.get("id"))
            if not isinstance(it.get("m"), int) or not isinstance(it.get("d"), int):
                R.add("mj_type", where, "m/d si tekst: app.js i krahason me ===", f"{it.get('m')!r}/{it.get('d')!r}")
            B = it.get("b") or []
            if not B:
                R.add("mj_empty", where, "shërbesë pa blloqe")
            prev = None
            for i, b in enumerate(B):
                if not isinstance(b, (list, tuple)) or len(b) < 2:
                    R.add("mj_empty", where, f"bllok i pavlefshëm #{i}", b)
                    continue
                k, x = b[0], str(b[1] or "")
                if not x.strip():
                    R.add("mj_empty", where, f"bllok bosh #{i} ({k})")
                if prev and prev[0] == k and prev[1] == x and k in "pqg":
                    R.add("mj_dup", where, f"bllok identik radhazi #{i} ({k})", x)
                if k == "g":
                    if prev and prev[0] == "g" and x.split()[:1] == str(prev[1]).split()[:1]:
                        R.add("mj_dox", where, f"«{x}» dy herë radhazi #{i}", x)
                    nxt = next((y for y in B[i + 1:] if y and y[0] in "pghs"), None)
                    if (nxt is None or nxt[0] in "hs") and not re.search(r"psal|përsëri", x, re.I):
                        R.add("mj_dox_empty", where, f"«{x}» pa himn pas #{i}", x)
                    if nxt and nxt[0] == "p" and re.match(r"^(Lavdi Atit|Tani e përherë)", str(nxt[1])):
                        R.add("mj_dox", where, f"«{x}» + teksti i dhoksologjisë (dyfishim) #{i}", nxt[1])
                for why, ex in spell(x):
                    R.add("spelling", where, why, ex)
                prev = b
            for why, ex in spell(it.get("t", "")) + spell(it.get("s", "")):
                R.add("spelling", where + ":titulli", why, ex)
    for md, ids in bydate.items():
        if len(ids) > 1:
            R.add("mj_duplicate_date", f"{md[0]:02d}-{md[1]:02d}", "disa shërbesa për të njëjtën datë (përdoret vetëm njëra)", ", ".join(ids))
    return have


# ---------------- Tipikoja ----------------
def tip_days():
    T = jload("tipikoja.json") or {}
    out = {}
    for mi, sc in enumerate(T.get("sections", [])):
        for it in sc.get("items", []):
            m = re.match(r"^(\d+)\s", it.get("title", ""))
            if not m:
                continue
            o = {"mbr": "", "men": "", "lit": "", "pre": "", "saints": ""}
            part = ""
            for b in it.get("blocks", []):
                if b.get("t") == "saints":
                    o["saints"] = b.get("x", "")
                elif b.get("t") == "h":
                    x = b.get("x", "")
                    part = "men" if re.search("Mëngjesore", x, re.I) else "lit" if re.search("Liturgji", x, re.I) else "mbr" if re.search("Mbrëmësore", x, re.I) else part
                elif b.get("t") == "p":
                    o[part or "pre"] += " " + b.get("x", "")
            for k in o:
                o[k] = re.sub(r"\s+", " ", re.sub(r"(\w)-\s+(\w)", r"\1\2", o[k])).strip()
            out[(2026, mi + 1, int(m.group(1)))] = o   # Tipikoja e aplikacionit: viti 2026 (si tipDay në app.js)
    return out


def check_tipikoni(R, d0, d1, mjdays):
    TD = tip_days()
    n = 0
    d = d0
    while d <= d1:
        t = TD.get((d.year, d.month, d.day))
        key = d.isoformat()
        if not t:
            R.add("tip_missing", key, "Tipikoja s'e ka këtë ditë (shërbesa formohet sipas librit)")
        else:
            n += 1
            for part in ("mbr", "men", "lit"):
                s = t[part]
                for why, ex in spell(s):
                    R.add("spelling", f"{key}:tipikoja:{part}", why, ex)
                seq = re.findall(r"“\s*(Lavdi|Tani)[^”]*”", s)
                if any(a == b == "Lavdi" for a, b in zip(seq, seq[1:])):
                    R.add("tip_dox", f"{key}:{part}", "«Lavdi…» dy herë radhazi (i dyti duhet «Tani…»; app.js e trajton si «Tani…»)", s[:140])
                for cl in re.findall(r"\d+\s+Vargëzim[^.]*?bëhen\s+\d+", s):
                    if not re.search(r"(?:që|të cilat|të cilët)\s+bëhen\s+\d+", cl):
                        R.add("tip_count", f"{key}:{part}", "numri «bëhen N» me formë që app.js s'e lexon", cl)
            if re.search(r"e shenjt|e shën|e së kremtes|të shenjt", t["mbr"] + t["men"]) and (d.month, d.day) not in mjdays:
                R.add("mj_missing", key, "Tipikoja kërkon himnet e shenjtorit/kremtes, Mujoret s'i kanë (mbeten vende «Nga Mujori»)", t["saints"][:100])
        d += datetime.timedelta(days=1)
    return n


def check_books(R):
    S = jload("sherbesa.json") or {}
    for sc in S.get("sections", []):
        for it in sc.get("items", []):
            prev = None
            for i, b in enumerate(it.get("blocks", [])):
                x = b.get("x", "")
                for why, ex in spell(x):
                    R.add("spelling", f"sherbesa:{it.get('title')}#{i}", why, ex)
                if prev and b.get("t") == "p" and prev.get("t") == "p" and x and x == prev.get("x"):
                    R.add("book_dup", f"sherbesa:{it.get('title')}#{i}", "paragraf identik radhazi", x)
                prev = b
    U = jload("ungjilli.json") or {}
    for sc in U.get("sections", []):
        for it in sc.get("items", []):
            for v in it.get("v", []) or []:
                if isinstance(v, str) and len(v) < 20 and re.search(r"\b\w{1,3} \w{1,4} \w{1,2}$", v) and not re.search(r"[.!?;:»”]$", v):
                    R.add("ocr", f"ungjilli:{it.get('title')}", "fragment i dëmtuar (OCR)", v)


# ---------------- shërbesat e shfaqura (opsionale) ----------------
def dox_kind(t):
    s = re.sub(r"[^\w]+", "", (t or "").lower())
    return "L" if s.startswith("lavdiatit") else "T" if s.startswith("taniepërherë") else ""


def check_dump(R, folder, mjdays, d0, d1):
    TD = tip_days()
    n = 0
    for f in sorted(glob.glob(os.path.join(folder, "*.json"))):
        try:
            data = json.load(open(f, encoding="utf-8"))
        except Exception:
            continue
        if not isinstance(data, list):
            continue
        for svc in data:
            if not isinstance(svc, dict) or "lines" not in svc:
                continue
            day = datetime.date.fromisoformat(svc["date"])
            if not (d0 <= day <= d1) or (svc["kind"] == "lit" and svc.get("tab") != "lit"):
                continue
            n += 1
            key = f"{svc['date']}:{svc['kind']}"
            sd = day + datetime.timedelta(days=1 if svc["kind"] == "mbr" else 0)
            L = svc["lines"]
            txt = [l for l in L if l[0] != "span.okto-src"]
            prev, last = None, ""
            for l in txt:
                if prev and l[1] and l[1] == prev[1] and len(l[1]) > 3 and not l[0].startswith("summary"):
                    R.add("dup_line", key, "rresht i përsëritur radhazi", l[1])
                k = dox_kind(l[1]) if len(l[1]) < 140 else ""
                if k and k == last:
                    R.add("dox_double", key, "dhoksologjia dy herë radhazi", l[1])
                last = k if k else ("" if l[1] else last)
                prev = l
            for l in L:
                if l[3].startswith("div.tip-men") and l[0].startswith("p"):
                    R.add("placeholder_mj" if (sd.month, sd.day) in mjdays else "placeholder", key, "vend bosh", l[1])
            boxes = collections.defaultdict(list)
            for l in L:
                if l[2] >= 0 and not l[3].startswith("section."):
                    boxes[l[2]].append(l)
            for ls in boxes.values():
                body = [x for x in ls if x[0] != "span.okto-src"]
                if not any(x[1] and not x[0].startswith(("p.okto-sub", "summary", "h4")) for x in body):
                    R.add("empty_box", key, "kuti pa tekst", " / ".join(x[1] for x in ls))
                for x in body:
                    if x[0].startswith("p.okto-p") and len(x[1]) < 45 and not re.search(r"[.!?;:»”…)]$", x[1]) and not re.match(r"^\d", x[1]):
                        R.add("stray_heading", key, "rresht si titull brenda himnit", x[1])
            seen = set()
            for l in L:
                if l[1] in seen:
                    continue
                seen.add(l[1])
                for why, ex in spell(l[1]):
                    if why != "hapësirë e dyfishtë":
                        R.add("spelling", key, why, ex)
                if ENG.search(l[1]) and not re.search(r"[ëç]", l[1]):
                    R.add("english", key, "fjalë angleze", l[1])
            if svc["kind"] == "mbr":
                i0 = next((i for i, l in enumerate(txt) if re.match(r"^Varg \d+:", l[1])), -1)
                i1 = next((i for i, l in enumerate(txt) if i > i0 >= 0 and dox_kind(l[1]) == "L"), -1)
                if i0 >= 0 and i1 > i0:
                    units, cur = 0, False
                    for l in txt[i0:i1]:
                        if re.match(r"^Varg \d+:", l[1]):
                            units += 1 if cur else 0
                            cur = False
                        elif l[2] >= 0:
                            cur = True
                    units += 1 if cur else 0
                    t = TD.get((sd.year, sd.month, sd.day))
                    th = re.search(r"THIRRA.*?(?=“\s*Lavdi|$)", t["mbr"]) if t else None
                    exp = 10 if sd.weekday() == 6 else 6
                    if th and sd.weekday() != 6 and "Vargëzim" in th.group(0):
                        exp = 0
                        for part in re.split(r"\s+dhe\s+(?=(?:\.\.\.”\s*)?\d)", re.sub(r"^[^”]*”\s*", "", th.group(0))):
                            m = re.search(r"(\d+)\s+Vargëzim", part)
                            if m:
                                b = re.search(r"bëhen\s+(\d+)", part)
                                exp += max(int(m.group(1)), int(b.group(1)) if b else 0)
                    if units != exp:
                        R.add("stichera_count", key, f"«O Zot thirra»: {units} vargëzime, Tipikoja do {exp}")
            full = " ".join(l[1] for l in L)
            if svc["kind"] in ("men", "mbr") and re.search(r"Për Profetët.*Për Apostujt.*Për Dëshmor", full):
                R.add("catalogue", key, "përlëshoret e të gjitha kategorive në vend të asaj të ditës")
    return n


def month_end(d):
    return (d.replace(day=28) + datetime.timedelta(days=4)).replace(day=1) - datetime.timedelta(days=1)


def main(argv):
    today = datetime.date.today()
    a = dict(zip(argv[::2], argv[1::2]))
    try:
        d0 = datetime.date.fromisoformat(a["--nga"]) if "--nga" in a else today.replace(day=1)
        d1 = datetime.date.fromisoformat(a["--deri"]) if "--deri" in a else month_end(d0)
    except ValueError:
        d0 = today.replace(day=1)
        d1 = month_end(d0)
    R = Rep()
    mjdays = check_mujoret(R)
    ntip = check_tipikoni(R, d0, d1, mjdays)
    check_books(R)
    nsvc = check_dump(R, a["--dump"], mjdays, d0, d1) if a.get("--dump") else 0
    doc = {"koha": datetime.datetime.now().isoformat(timespec="seconds"), "nga": d0.isoformat(), "deri": d1.isoformat(),
           "dite_me_tipikon": ntip, "sherbesa_te_shfaqura": nsvc, "klasat": R.doc()}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(doc, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    tot = sum(len(v) for v in R.cls.values())
    top = ", ".join(f"{k} {len(v)}" for k, v in sorted(R.cls.items(), key=lambda kv: -len(kv[1]))[:6])
    return f"Kontrolli i shërbesave {d0:%d.%m}–{d1:%d.%m.%Y}: {tot} shënime" + (f" ({top})" if top else "") + " → dist/kontrolli_sherbesave.json"


def run(argv=()):
    """Për auto_sinkronizo: kthen një rresht përmbledhjeje, kurrë s'ngre gabim."""
    try:
        return main(list(argv))
    except Exception as e:
        return f"Kontrolli i shërbesave: s'u krye ({e.__class__.__name__}: {e})"


if __name__ == "__main__":
    print(run(sys.argv[1:]))
    sys.exit(0)
