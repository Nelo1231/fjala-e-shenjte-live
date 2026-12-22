#!/usr/bin/env python3
"""Psalmi nistor (103) dhe Gjashtë Psalmet te shërbesat e datës: teksti merret nga Libri i Shërbesave
(data/sherbesa.json), jo nga Psaltiri. Greqishtja e çiftuar kalon te teksti i ri, pa u ndryshuar.
Përdorimi: py -3 tools/psalmet_sherbesave.py   (mund të rihapet sa herë shtohen shërbesa të reja)"""
import glob, json, os, re, sys, unicodedata

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
sys.stdout.reconfigure(encoding="utf-8")


def key(s):   # si sdElKey te js/app.js
    n = unicodedata.normalize("NFC", s)
    num = {"dy": 2, "tri": 3, "tre": 3, "dyzet": 40}
    n = re.sub(r"\((dyzet|dy|tri|tre|\d+)\s*her[ëe]\s*\.?\s*\)", lambda m: "(%s herë)" % num.get(m[1].lower(), m[1]), n, flags=re.I)
    n = re.sub(r"[\W_]+", " ", n.lower()).strip()
    h = 0x811C9DC5
    for c in n:
        h = ((h ^ ord(c)) * 0x01000193) & 0xFFFFFFFF
    digits, out = "0123456789abcdefghijklmnopqrstuvwxyz", ""
    while h:
        h, r = divmod(h, 36)
        out = digits[r] + out
    return n[:32].strip() + "#" + (out or "0")


def libri():
    S = json.load(open(os.path.join(ROOT, "sherbesa.json"), encoding="utf-8"))["sections"]
    V, M = S[0]["items"][1]["blocks"], S[1]["items"][1]["blocks"]   # Mbrëmësorja Kremtuese, Mëngjesorja e të Kremteve
    i = next(k for k, b in enumerate(V) if b["x"].startswith("Psalmi Nistor"))
    rep = V[i + 4]["x"].split(" Lavdi Atit")[0]
    assert V[i + 3]["x"].startswith("Dhe përsëri") and rep.startswith("Dielli njeh")
    out = {"103": [" ".join([V[i + 1]["x"], V[i + 2]["x"], rep])]}
    cur, again = None, False
    for b in M:
        m = re.match(r"Psalmi (3|37|62|87|102|142)$", b["x"])
        if m:
            cur, again = m[1], False
            out[cur] = ["", ""]
        elif cur and b["t"] == "rubric":
            if not b["x"].startswith("Dhe përsëri"):
                break
            again = True
        elif cur and b["t"] == "p":
            out[cur][again] = (out[cur][again] + " " + b["x"]).strip()
    a, b = out["102"][0].split(" Dhe përsëri: ")
    out["102"] = [a, b]
    x = out["62"][1].split(" Lavdi Atit")[0]
    k = x.index(" Shpirti im u ngjit")
    out["62"] = [out["62"][0], x[:k], x[k + 1:]]
    x = out["142"][1].split(" Lavdi Atit")[0]
    k = x.index(" Fryma jote")
    half = x[:k][: len(x[:k]) // 2].strip()
    assert x[:k] == half + " " + half
    out["142"] = [out["142"][0], half + " (2 herë)", x[k + 1:]]
    return out


def bodies(o):   # shërbesa, variantet dhe rendi kryepriftëror
    if isinstance(o, dict):
        if isinstance(o.get("blocks"), list):
            yield o["blocks"]
        for v in o.values():
            yield from bodies(v)
    elif isinstance(o, list):
        for v in o:
            yield from bodies(v)


def main():
    L, swap = libri(), {}
    for f in sorted(glob.glob(os.path.join(ROOT, "sherbesa-ditore-20*.json"))):
        doc = json.load(open(f, encoding="utf-8"))
        pairs = {}
        for B in bodies(doc):
            six = False
            for i, b in enumerate(B):
                if b["kind"] not in ("heading", "sub"):
                    continue
                t = b["text"].strip()
                if b["kind"] == "heading":
                    six = bool(re.match(r"(?i)gjashtë ?psalmet$", t))
                m = re.match(r"Psalmi (3|37|62|87|102|142)$", t) if six else None
                n = "103" if re.match(r"(?i)psalmi nistor$", t) else m and m[1]
                if not n:
                    continue
                P = []
                for x in B[i + 1:]:
                    if x["kind"] != "hymn":
                        break
                    P.append(x["text"])
                if len(P) != len(L[n]):
                    print("  !!", os.path.basename(f), t, "ka", len(P), "paragrafë, libri", len(L[n]), "- u la siç është")
                    continue
                for old, new in zip(P, L[n]):
                    if old != new:
                        pairs[old] = new
        if pairs:
            for g in (f, f[:-2]):
                g = f if g == f else f[:-5] + ".js"
                s = open(g, encoding="utf-8", newline="").read()
                for old, new in pairs.items():
                    a, z = json.dumps(old, ensure_ascii=False), json.dumps(new, ensure_ascii=False)
                    assert a in s, (g, old[:40])
                    s = s.replace('"text":' + a, '"text":' + z).replace('"text": ' + a, '"text": ' + z)
                    assert '"text":' + a not in s and '"text": ' + a not in s
                open(g, "w", encoding="utf-8", newline="").write(s)
        swap.update(pairs)
        print(os.path.basename(f), len(pairs))
    # greqishtja: i njëjti tekst grek te çelësi i ri
    for f in sorted(glob.glob(os.path.join(ROOT, "sherbesa_el", "*.json"))):
        name = os.path.basename(f)[:-5]
        if not re.match(r"fixed$|20\d\d-", name):
            continue
        raw = open(f, encoding="utf-8", newline="").read()
        M = json.loads(raw)
        add = {}
        for old, new in swap.items():
            v = M.get(key(old))
            if v and key(new) not in M:
                add[key(new)] = {k: x for k, x in v.items() if k != "r"} if isinstance(v, dict) else v
        if not add:
            continue
        extra = "," + json.dumps(add, ensure_ascii=False, separators=(",", ":"))[1:]
        for g in (f, f[:-5] + ".js"):
            s = open(g, encoding="utf-8", newline="").read()
            k = s.rindex("}")
            open(g, "w", encoding="utf-8", newline="").write(s[:k] + extra + s[k + 1:])
        json.load(open(f, encoding="utf-8"))
        print("greqisht", name, "+%d" % len(add))
    have = {}
    for f in glob.glob(os.path.join(ROOT, "sherbesa_el", "*.json")):
        have.update(dict.fromkeys(json.load(open(f, encoding="utf-8"))))
    for old, new in swap.items():
        if key(new) not in have:
            print("  pa greqisht:", new[:50], "| i vjetri", "kishte" if key(old) in have else "s'kishte")


if __name__ == "__main__":
    main()
