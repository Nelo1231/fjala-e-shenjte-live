# -*- coding: utf-8 -*-
"""Leximet (Apostulli dhe Ungjilli): çdo lexim një pasazh i vetëm, pa numra vargjesh brenda, shqip dhe greqisht.
E përsëritshme: hera e dytë nuk ndryshon asgjë.  py -3 tools/bashko_leximet.py [--shiko]"""
import json, re, sys, unicodedata
from pathlib import Path
from psalmet_sherbesave import ROOT, key  # ROOT = data/

D = Path(ROOT)
BOOKS = {"apostulli", "ungjilli"}
NUM = re.compile(r"(?:(?<=[.,;:!?»”\")\-–…'’] )|(?<=[.,;:!?»”\")…])|^)\d{1,2}[.)]? ?(?=[A-Za-zËÇëç\"“«('‘])")
CODE = {"joanit": "jhn", "mattheut": "mat", "llukait": "luk", "markut": "mrk"}
# hyrjet e leximeve, si te librat grekë
INCIPIT = [(r"U tha Zoti nxënësve të tij", "Εἶπεν ὁ Κύριος τοῖς ἑαυτοῦ μαθηταῖς·"),
           (r"[UJ]u? tha Zoti judenjve që i kishin besuar atij", "Εἶπεν ὁ Κύριος πρὸς τοὺς πεπιστευκότας αὐτῷ Ἰουδαίους·"),
           (r"U tha Zoti judenjve që kishin ardhur tek ai", "Εἶπεν ὁ Κύριος πρὸς τοὺς ἐληλυθότας πρὸς αὐτὸν Ἰουδαίους·"),
           (r"Tha Zoti", "Εἶπεν ὁ Κύριος·"), (r"Në atë kohë", "Τῷ καιρῷ ἐκείνῳ,"), (r"Në ato ditë", "Ἐν ταῖς ἡμέραις ἐκείναις,"),
           (r"Vëllezër", "Ἀδελφοί,")]


def clean(v):
    """Numrat e vargjeve që mbetën brenda tekstit; «1» mes fjalëve është «i» i lexuar gabim nga skanimi."""
    v = v.replace("Jakovit'7 ", "Jakovit'? ").replace("\"?7", "\"?").replace(" tij, 12, që", " tij, që")
    v = re.sub(r"\b(ne|huajt)[56] (?=të cilët)", r"\1, ", v)
    v = NUM.sub("", v)
    v = re.sub(r"(?<=[\wëç,)] )1(?= [\wëç])", "i", v)
    return re.sub(r"  +", " ", v).strip()


def norm(s):
    return "".join(c for c in unicodedata.normalize("NFD", s).lower() if c.isalpha()).replace("ς", "σ")


_nt = {}
def nt(code):
    """Libri grek: teksti me radhë, shkronjat e normalizuara me vendin e tyre, dhe fillimi i çdo vargu."""
    if code not in _nt:
        o = json.loads((D / "sherbesa_el" / f"nt-{code}.json").read_text(encoding="utf-8"))
        txt, at = "", {}
        for k, r in o.items():
            at[k] = len(txt); txt += r["el"].strip() + " "
        n, pos = "", []
        for i, c in enumerate(txt):
            for x in norm(c):
                n += x; pos.append(i)
        _nt[code] = (txt, n, pos, at)
    return _nt[code]


def span(code, a, b):
    txt, _, _, at = nt(code)
    ks = list(at); i = ks.index(b)
    return at[a], at[ks[i + 1]] if i + 1 < len(ks) else len(txt)


def locate(code, el):
    """Vendi (fillimi, fundi) i një teksti grek në libër."""
    txt, n, pos, _ = nt(code)
    e = norm(el)
    for inc in sorted({norm(x[1]) for x in INCIPIT}, key=len, reverse=True):
        if e.startswith(inc): e = e[len(inc):]; break
    a = b = -1
    for cut in range(0, max(1, min(60, len(e) - 24)), 4):
        a = n.find(e[cut:cut + 36]);
        if a >= 0: a -= cut; break
    b = n.find(e[-36:], max(0, a)) if a >= 0 else -1
    if a < 0 or b < 0: return None
    z = b + len(e[-36:])
    return pos[max(0, a)], pos[z - 1] + 1


def rows(g, k):
    e = g[k]
    if "j" not in e: return e.get("r") or [[e["el"], 0]]
    return [x for q in e["j"] for x in ([["", q]] if isinstance(q, int) else rows(g, q) if q in g else [["", 0]])]


def el_of(g, k):
    if k not in g: return ""
    r = rows(g, k)
    return " ".join(x[0] for x in r if x[0]) if all(x[0] for x in r) else ""


def is_reading(it):
    return not it.get("see") and re.match(r"(Nga|Sipas)\b", it.get("ref") or "") and not it["v"][0].startswith("Kryqii")


# Pasazhet e plota (Ungjillori) ku disa copa nuk kishin greqisht: vendi i leximit → vargjet
FULL = {
 "0.3": "luk 24:12-35", "0.15": "mrk 15:43-47,16:1-8", "0.18": "jhn 6:40-44", "0.19": "jhn 6:48-54", "0.20": "jhn 15:17-16:2",
 "0.21": "jhn 5:1-15", "0.22": "jhn 6:56-69", "0.24": "jhn 7:14-30", "0.25": "jhn 8:12-20", "0.26": "jhn 8:21-30", "0.34": "jhn 10:27-38",
 "0.35": "jhn 9:1-38", "0.48": "jhn 21:14-25", "1.11": "mat 7:1-8", "1.14": "mat 10:9-15", "1.16": "mat 10:23-31", "1.25": "mat 8:14-23",
 "1.30": "mat 12:46-13:3", "1.33": "mat 8:28-9:1", "1.36": "mat 13:31-36", "1.38": "mat 13:44-54", "1.40": "mat 9:1-8", "1.43": "mat 14:35-15:11",
 "1.54": "mat 14:14-22", "1.57": "mat 20:1-16", "1.59": "mat 21:12-14,21:17-20", "1.60": "mat 15:32-39", "1.61": "mat 14:22-34",
 "1.91": "mrk 4:24-34", "1.100": "mrk 6:30-45", "1.108": "mrk 8:1-10", "2.4": "luk 5:1-11", "2.39": "luk 8:27-39", "2.43": "luk 11:47-12:1",
 "2.44": "luk 12:2-12", "2.49": "luk 12:48-59", "2.58": "luk 16:15-18,17:1-4", "2.61": "luk 17:26-37,18:8", "2.64": "luk 19:12-28",
 "2.68": "luk 19:45-48", "2.73": "luk 14:16-24 mat 22:14", "2.77": "luk 21:28-33", "2.83": "mrk 8:30-34", "2.88": "mrk 9:42-10:1",
 "2.92": "mrk 10:23-32", "2.119": "mrk 14:43-15:1", "2.121": "mrk 15:20,15:22,15:25,15:33-41", "2.123": "mat 25:31-46",
 "2.124": "luk 19:29-40,22:7-39", "2.125": "luk 22:39-42,22:45-23:1", "2.126": "luk 23:1-31,23:33~αὐτὸν,23:44-56", "5.1": "mat 22:15-23:39",
 "5.2": "mat 24:36-26:2", "5.3": "jhn 12:17-50", "5.4": "mat 26:6-16", "5.7": "jhn 13:12-17",
 "5.8": "mat 26:2-20 jhn 13:3-17 mat 26:21-39 luk 22:43-44 mat 26:40-27:2", "5.9": "jhn 13:31-18:1", "5.10": "jhn 18:1-28",
 "5.13": "mat 27:3-32", "5.15": "mat 27:33-54", "5.18": "mrk 15:43-47", "5.21": "mat 27:1-56", "5.22": "mrk 15:16-41",
 "5.25": "mat 27:1-38 luk 23:39-43 mat 27:39-54 jhn 19:31-37 mat 27:55-61", "5.27": "mat 28:1-20", "6.2": "luk 24:12-35", "7.1": "jhn 15:1-11",
 "7.9": "luk 10:38-42,11:27-28", "7.15": "mat 10:37-42,11:1", "7.18": "jhn 19:6-11,19:13-20,19:25-28,19:30-35", "7.19": "jhn 8:21-30",
 "7.27": "jhn 19:25-27,21:24-25", "7.28": "luk 6:17-19,9:1-2,10:16-21", "8.12": "jhn 15:17-16:2", "9.1": "luk 10:16-21",
 "10.31": "luk 2:20-21,2:40-52", "11.16": "jhn 10:39-42", "12.0": "luk 2:22-40", "12.7": "jhn 12:24-26,12:35-36", "14.0": "jhn 15:17-16:2",
 "16.1": "luk 1:24-25,1:57-68,1:76,1:80", "16.2": "luk 1:1-25,1:57-68,1:76,1:80", "16.8": "mat 9:36-10:8",
 # këtu greqishtja e mëparshme ishte e gabuar ose e zhvendosur
 "0.29": "jhn 8:42-51", "0.41": "jhn 14:10-21", "1.5": "mat 10:32-33,10:37-38,19:27-30", "1.17": "mat 10:32-36,11:1", "1.28": "mat 12:14-16,12:22-30",
 "1.48": "mat 16:1-6", "1.56": "mat 18:18-22,19:1-2,19:13-15", "1.58": "mat 20:17-28", "1.69": "mat 23:13-22", "1.70": "mat 23:23-28",
 "1.110": "mat 25:14-30 luk 8:8^ταῦτα λέγων", "2.47": "luk 12:13-15,12:22-31", "2.59": "luk 12:16-21,8:8^ταῦτα λέγων", "2.118": "mrk 14:10-42",
 "2.122": "luk 21:8-9,21:25-27,21:33-36", "2.129": "luk 21:8-36", "4.10": "mat 21:1-11,21:15-17", "4.12": "mat 21:18-43", "6.9": "luk 4:16-22",
 "10.12": "mat 1:1-25", "10.13": "mat 1:18-25", "10.18": "mat 1:18-25", "12.10": "mat 20:1-16", "13.0": "luk 1:24-38",
 "18.4": "luk 9:51-57,10:22-24,13:22", "18.9": "mrk 6:14-30"}
LETTERS = [(r"Veprat", "act"), (r"Romak", "rom"), (r"parë e Pavlit për Korint", "1co"), (r"dytë e Pavlit për Korint", "2co"), (r"gala[tn]", "gal"),
           (r"Efesian", "eph"), (r"Filipian", "php"), (r"Kolosian", "col"), (r"parë e Pavlit për Thes", "1th"), (r"dytë e Pavlit për Thes", "2th"),
           (r"parë e Pavlit për Tim", "1ti"), (r"dytë e Pavlit për Tim", "2ti"), (r"Titin", "tit"), (r"Filimon", "phm"), (r"Hebre", "heb"), (r"Jakovit", "jas"),
           (r"parë Kath\w+ e P", "1pe"), (r"dytë Kath\w+ e P", "2pe"), (r"parë Kath\w+ e J", "1jn"), (r"dytë Kath\w+ e J", "2jn"), (r"tretë Kath\w+ e J", "3jn"),
           (r"Judhës", "jud")]


def passage(spec):
    """«mat 26:2-20,27:1 luk 22:43-44» → teksti grek"""
    out, code = [], ""
    for w in spec.split():
        if not re.search(r"\d:", w): code = w; continue
        for p in w.split(","):
            p, _, frm = p.partition("^"); p, _, cut = p.partition("~")
            a, _, b = p.partition("-"); ch = a.split(":")[0]
            b = b or a
            if ":" not in b: b = f"{ch}:{b}"
            s, e = span(code, a, b)
            t = nt(code)[0][s:e].strip()
            if frm: t = t[norm_at(t, frm):]
            if cut: t = t[:t.index(cut) + len(cut)] + "."
            out.append(t)
    return " ".join(out)


def norm_at(t, frm):
    """Ku nis një frazë brenda vargut (pa dallim theksash)."""
    pos = [i for i, c in enumerate(t) for _ in norm(c)]
    return pos[norm(t).index(norm(frm))]


def ref_spec(ref):
    """Referenca e Apostullit → pasazhi; librat me një kapitull («1-15») marrin kapitullin 1."""
    code = next((c for r, c in LETTERS if re.search(r, ref, re.I)), None)
    m = re.search(r"\d[\d:;,\s–-]*$", ref)
    if not code or not m: return None
    ch, out = "", []
    for p in re.split(r"[;,]", re.sub(r"\s", "", m[0]).replace("–", "-")):
        if not p: continue
        if ":" in p.split("-")[0]: ch = p.split(":")[0]
        else: p = f"{ch or 1}:{p}"
        out.append(p)
    return code + " " + ",".join(out)


# gabime shtypi te referenca: teksti shqip është ky pasazh
AP_FIX = {"3.6": "1co 1:3-9", "8.15": "col 4:5-11,4:14-18"}


def incipit(sq):
    return next((g + " " for r, g in INCIPIT if re.match(r, sq)), "")


def unnote(t):
    """1 shtator: shënimi për kryqin e kuq në fund të faqes u fut nga skanimi mes leximit (Llk. 4:16-22)."""
    t = re.sub(r"Kryqii kuq t tregon.*?ai i së kremtes\. (?=është mbi mua)", "", t)
    t = re.sub(r"ditën e diel, nuk lexohen Ungjijtë.*?i së dielës,por (?=në veshët tuaj)", "", t)
    return t.replace("nga Zoti?.", "nga Zoti\".")


def undouble(t):
    """Leximi i shtypur dy herë radhazi (Hebr. 10:32-38): kopja e dytë, kur gjendet e gjitha te e para, hiqet (autori)."""
    for m in re.finditer(r"[.!?»\"”]\s+(?=[\"“«]?[A-ZÇË])", t):
        a, b = t[:m.end()].rstrip(), t[m.end():]
        if len(b) >= 200 and norm(b).rstrip(" .\"") in norm(a): return a
    return t


def split_glued(sections):
    """Dy lexime që skanimi i ngjiti pas leximit të mëparshëm dalin më vete, në fund të pjesës (renditja e të tjerëve nuk ndryshon)."""
    done = 0
    for si, ii, mark, title, ref in ((0, 15, r"\s*Sipas , Joanit i 13 ë atë kohë", "Të Hënën e Javës së Tretë", "Sipas Joanit 4:46-54"),
                                     (2, 58, r"\s*Sipas i Llukait 4 ë atë kohë", "Të Shtunën e Javës së Nëntë", "Sipas Llukait 9:57-62")):
        it = sections[si]["items"][ii]; t = " ".join(it["v"]); m = re.search(mark, t)
        if not m: continue
        new = {**it, "title": title, "ref": ref, "v": [("Në atë kohë" + t[m.end():]).strip()]}
        it["v"] = [t[:m.start()].strip()]; sections[si]["items"].append(new); done += 1
    return done


def main(write=True):
    total = 0
    for n in ("apostulli", "ungjilli"):
        fa, fg = D / f"{n}.json", D / "sherbesa_el" / f"kl-{n}.json"
        ra, rg = fa.read_text(encoding="utf-8"), fg.read_text(encoding="utf-8")
        A, g = json.loads(ra), json.loads(rg)
        S = A["sections"]
        full = {}
        if n == "ungjilli":
            for k, spec in FULL.items():
                si, ii = map(int, k.split("."))
                full[k] = spec
            split_glued(S)
        for si, s in enumerate(S):
            for ii, it in enumerate(s["items"]):
                if it.get("see") or (it.get("ref") or "").startswith("Paravarg"): continue
                old = it["v"]
                new = [clean(v) for v in old]
                if (si, ii) == (12, 9) and n == "ungjilli": new[-1] = re.sub(r"\s*- - mm\? £.*$", "", new[-1])
                for a, b in zip(old, new):
                    if a != b and key(a) in g and key(b) not in g: g[key(b)] = g[key(a)]
                if not is_reading(it): it["v"] = new; continue
                new = [v for v in new if v]
                if n == "ungjilli" and (si, ii) == (6, 9): new = [unnote(" ".join(new))]
                if len(" ".join(new)) < 120: it["v"] = new; continue   # vetëm shenjë («…»), jo lexim
                text = " ".join(new); k = key(text)
                one = undouble(text) if (n, si, ii) == ("apostulli", 6, 20) else text
                if one != text:
                    e = g.get(k)
                    if e and len(e.get("r") or []) == 1: g[key(one)] = {"r": [[e["r"][0][0], len(one.split())]]}
                    print("dyfish", n, f"{si}.{ii}", it["ref"], len(text), "→", len(one))
                    text, new, k = one, [one], key(one)
                els = [el_of(g, key(v)) for v in new]
                if (n == "ungjilli" and f"{si}.{ii}" in full) or k not in g or not el_of(g, k):
                    spec = full.get(f"{si}.{ii}") if n == "ungjilli" else (None if all(els) else AP_FIX.get(f"{si}.{ii}") or ref_spec(it["ref"]))
                    if n == "ungjilli" and not spec and not all(els):
                        if re.search(r"\d:\d", it["ref"]) and len(els) == 1 and "Joanit 4:46" in it["ref"] or "Llukait 9:57" in it["ref"]:
                            m = re.search(r"(\w+) (\d+:\d+-\d+)$", it["ref"]); spec = CODE[m[1].lower()] + " " + m[2]
                        else:   # i njëjti lexim në një ditë tjetër: pasazhi që i përmban të gjitha copat e gjetura
                            miss = {norm(v) for v, e in zip(new, els) if not e}
                            for q, sp in full.items():
                                a, b = map(int, q.split("."))
                                o = norm(" ".join(S[a]["items"][b]["v"]))
                                if all(x[:60] in o for x in miss) and fits(sp, els): spec = sp; break
                    if spec:
                        try: t = passage(spec)
                        except ValueError as e: print("REF?", n, f"{si}.{ii}", it["ref"], spec, e, text[:80]); it["v"] = [text]; continue
                        w = len(text.split()); r = len(t.split()) / w
                        bad = [e[:50] for e in els if e and not inside(e, t)]
                        if "--shiko" in sys.argv and (not .5 < r < 1.25 or bad): print("KUJDES", n, f"{si}.{ii}", it["ref"], spec, f"{r:.2f}", bad[:3])
                        g[k] = {"r": [[incipit(text) + t, w]]}
                    elif all(els) and len(new) > 1: g[k] = {"j": [key(v) for v in new]}
                    elif not all(els) and "--shiko" in sys.argv: print("PA GREQISHT", n, f"{si}.{ii}", it["title"][:30], "|", it["ref"][-30:], len(text))
                it["v"] = [text]
        ta = json.dumps(A, ensure_ascii=False, separators=(",", ":")) if '": ' not in ra[:400] else json.dumps(A, ensure_ascii=False)
        tg = json.dumps(g, ensure_ascii=False, separators=(",", ":")) if '": ' not in rg[:400] else json.dumps(g, ensure_ascii=False)
        for f, a, b in ((fa, ra, ta), (fg, rg, tg)):
            if a.strip() != b.strip():
                total += 1; print("ndryshon", f.name, len(a), "→", len(b))
                if write: f.write_text(b, encoding="utf-8", newline="\n")
    return total + dated(write)


def dated(write=True):
    """Shërbesat e datuara: numrat e vargjeve që mbetën brenda Apostullit/Ungjillit të ditës."""
    n = 0
    for f in sorted(D.glob("sherbesa-ditore-*.json")):
        raw = f.read_text(encoding="utf-8"); new = raw
        for part in json.loads(raw).values():
            for b in (part.get("blocks") or []) if isinstance(part, dict) else []:
                t = b.get("text") or ""
                if b.get("kind") != "plain" or len(t) < 250 or not re.search(r"\d", t): continue
                c = clean(t)
                if c != t: new = new.replace(json.dumps(t, ensure_ascii=False), json.dumps(c, ensure_ascii=False)); print("numra", f.stem[-10:], len(t) - len(c))
        if new != raw:
            json.loads(new); n += 1
            if write: f.write_text(new, encoding="utf-8", newline="\n")
    return n


def core(e):
    e = norm(e)
    for x in sorted({norm(x[1]) for x in INCIPIT}, key=len, reverse=True):
        if e.startswith(x): return e[len(x):]
    return e


def inside(e, t):
    e, t = core(e), norm(t)
    return e in t or (e[8:44] in t and e[-36:] in t)


def fits(spec, els):
    t = passage(spec)
    return all(inside(e, t) for e in els if e)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    print("skedarë të ndryshuar:", main("--shiko" not in sys.argv))
