#!/usr/bin/env python3
"""Rendi i fillimit të shërbesave (autori, 22.12.2026), kudo njësoj:
  - bekimi i priftit → «Amin.» e thotë Psalti; «Lavdi më Ty», «O Mbret qiellor» prifti; Trishenjtin lexuesi, nën titullin «Trishenjti»;
  - «Ejani t’i falemi…» gjithmonë në tre rreshta, me të njëjtat fjalë.
Greqishtja e çiftuar kalon te teksti i ri. Rihapet sa herë shtohen shërbesa (herën e dytë s'ndryshon gjë).
Përdorimi: py -3 tools/rendi_sherbesave.py"""
import glob, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from psalmet_sherbesave import ROOT, bodies, key

EJ = "Ejani t’i falemi e t’i biem ndër këmbë "
TRE = [EJ + "Perëndisë dhe Mbretit tonë.", EJ + "Krishtit, Perëndisë dhe Mbretit tonë.", EJ + "vetë Krishtit, Perëndisë dhe Mbretit tonë."]
TITULL = "Trishenjti"
RX = re.compile(r"jani,? t[’'] ?i falemi e t[’'] ?i biem ndër këmbë (?P<v>vetë )?(?P<k>Krishtit)?[, ]*(?P<t>(?:Perëndisë|Perëndi|Mbretit|tonë|sonë|dhe|e|,| )+)(?=[.;(<\"\\]|$)")
TRI = re.compile(r"\W*Shenjt Perëndi, Shenjt i [fF]uqishëm")
BEK = re.compile(r"[EI] bekuar është (Perëndia ynë|[Mm]bretëria)")
AMIN = re.compile(r"Amin\.?$")
swap = {}


def ejani(s):
    def f(m):
        if "Mbretit" not in m["t"]:
            return m[0]
        n = TRE[2 if m["v"] else 1 if m["k"] else 0][1:-1]
        if n != m[0]:
            swap["E" + m[0] + "."] = "E" + n + "."
        return n
    return RX.sub(f, s)


def is_set(txts):   # Trishenjti i lexuesit (Lavdi… Trini…), jo himni që psalet te Liturgjia dhe te Dhoksologjia
    return len(txts) > 2 and TRI.match(txts[0]) and txts[1].startswith("Lavdi Atit") and any(t.startswith("Trini e Tërëshenjtë") for t in txts[1:4])


def dated(B, oret):
    i = 0
    while i < len(B):
        b = B[i]
        t = b["text"].strip()
        if i and b.get("role") == "Lexuesi" and AMIN.match(t) and B[i - 1].get("role") == "Prifti" and BEK.search(B[i - 1]["text"]):
            b["role"] = "Psalti"
            n = B[i + 1] if i + 1 < len(B) else None
            if n and not n.get("role") and n["kind"] in ("plain", "hymn"):
                n["role"] = "Prifti" if n["text"].startswith("Lavdi më") else "Lexuesi"
        if is_set([x["text"].strip() for x in B[i:i + 4]]) and B[i - 1]["kind"] not in ("heading", "sub"):
            if not b.get("role"):
                B[i] = {"kind": b["kind"], "role": "Lexuesi", **{k: v for k, v in b.items() if k not in ("kind", "role")}}
            B.insert(i, {"kind": "sub" if oret else "heading", "text": TITULL})
            i += 1
        i += 1


def libri(B):   # data/sherbesa.json
    i = 0
    while i < len(B):
        b = B[i]
        x = b["x"].strip()
        if i and b.get("who") == "Kori" and AMIN.match(x) and B[i - 1].get("who") == "Prifti" and BEK.search(B[i - 1]["x"]) and i < 5:
            b["who"] = "Psalti"
        if x.startswith(EJ) and x.count(EJ) == 3:
            assert x == " ".join(TRE), x
            B[i:i + 1] = [{**b, "x": t} for t in TRE]
            i += 3
            continue
        if is_set([y["x"].strip() for y in B[i:i + 4]]) and B[i - 1]["t"] != "h":
            B.insert(i, {"t": "h", "x": TITULL})
            i += 1
        i += 1


def plain(h):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", h)).strip()


def html(h):   # data/kendi_lutjes.json
    P = re.split(r"(<(?:p|h[1-6])\b[^>]*>.*?</(?:p|h[1-6])>)", h, flags=re.S)
    ix = [i for i in range(1, len(P), 2)]
    lab = "Psaltët:" if ">Psaltët:<" in h else "Psalti:"
    head = "h2" if "<h2" in h else "h3"
    SP = re.compile(r'<span class="spk">([^<]*)</span>\s*')
    last = ""
    out_ids = 0
    for n, i in enumerate(ix):
        p, m = P[i], SP.search(P[i])
        was = last
        if m:
            last = m[1].strip()
        if p.startswith("<h") or 'class="rub"' in p:
            continue
        body = plain(SP.sub("", p))
        prev = plain(P[ix[n - 1]]) if n else ""
        nxt = P[ix[n + 1]] if n + 1 < len(ix) else ""
        if m and last == "Lexuesi:" and AMIN.match(body) and BEK.search(prev) and re.search(r"jetëve\.?$", prev):
            P[i] = p.replace(m[0], m[0].replace("Lexuesi:", lab), 1)
            if nxt.startswith("<p") and 'class="rub"' not in nxt and not SP.search(nxt):
                P[ix[n + 1]] = re.sub(r"^(<p\b[^>]*>)", r'\1<span class="spk">Lexuesi:</span> ', nxt)
            last = lab
            continue
        seq = [plain(SP.sub("", P[j])) for j in ix[n:n + 4]]
        if is_set(seq) and not (n and P[ix[n - 1]].startswith("<h")):
            if not m and was == "Lexuesi:":
                P[i] = re.sub(r"^(<p\b[^>]*>)", r'\1<span class="spk">Lexuesi:</span> ', P[i])
            P[i] = f"<h3>{TITULL}</h3>" + P[i]
            out_ids += 1
    return "".join(P)


def dump(path, name, doc, js_sep, json_kw):
    raw = open(path, encoding="utf-8", newline="").read()
    tail = raw[len(raw.rstrip()):]
    open(path, "w", encoding="utf-8", newline="").write(json.dumps(doc, ensure_ascii=False, **json_kw) + tail)
    j = path[:-5] + ".js"
    raw = open(j, encoding="utf-8", newline="").read()
    open(j, "w", encoding="utf-8", newline="").write('window.FS_DATA=window.FS_DATA||{};FS_DATA["%s"]=' % name + json.dumps(doc, ensure_ascii=False, separators=js_sep) + ";" + raw[len(raw.rstrip()):])


def deep(o):
    if isinstance(o, str):
        return ejani(o)
    if isinstance(o, list):
        return [deep(x) for x in o]
    if isinstance(o, dict):
        return {k: deep(v) for k, v in o.items()}
    return o


def main():
    C = (",", ":")
    names = [os.path.basename(f)[:-5] for f in sorted(glob.glob(os.path.join(ROOT, "sherbesa-ditore-20*.json")))]
    for name in names + ["sherbesa", "kendi_lutjes", "pasdarka", "akathisti"]:
        path = os.path.join(ROOT, name + ".json")
        raw = open(path, encoding="utf-8").read()
        doc = json.loads(raw)
        before = json.dumps(doc, ensure_ascii=False)
        doc = deep(doc)
        if name.startswith("sherbesa-ditore"):
            for k, v in doc.items():
                for B in bodies(v):
                    dated(B, k == "oret")
        elif name == "sherbesa":
            for B in bodies(doc):
                libri(B)
        elif name == "kendi_lutjes":
            for it in doc["items"]:
                if it.get("html"):
                    it["html"] = html(it["html"])
        if json.dumps(doc, ensure_ascii=False) == before:
            continue
        kw = next((k for k in ({"separators": C}, {}, {"indent": 1}, {"indent": 2}) if json.dumps(json.loads(raw), ensure_ascii=False, **k) == raw.strip()), None)
        assert kw is not None, name
        dump(path, name, doc, C, kw)
        print("ndryshoi", name)
    # greqishtja: çelësi i ri merr të njëjtin tekst; tre rreshtat që ishin në një paragraf e marrin nga shërbesat e tjera
    files = sorted(glob.glob(os.path.join(ROOT, "sherbesa_el", "*.json")))
    M = {f: json.load(open(f, encoding="utf-8")) for f in files}
    el = {}
    for m in M.values():
        for t in TRE:
            if key(t) in m:
                el.setdefault(t, m[key(t)])
    for old, new in swap.items():
        for m in M.values():
            if key(old) in m:
                el.setdefault(new, m[key(old)])
    old3 = key(" ".join([EJ + "Perëndisë, Mbretit tonë."] + TRE[1:]))
    for f, m in M.items():
        add = {key(new): m[key(old)] for old, new in swap.items() if key(old) in m and key(new) not in m}
        if old3 in m or os.path.basename(f) == "fixed.json":
            for t in TRE:
                if key(t) not in m and t in el:
                    add[key(t)] = el[t]
        add = {k: ({a: b for a, b in v.items() if a != "r"} if isinstance(v, dict) else v) for k, v in add.items()}
        if not add:
            continue
        extra = "," + json.dumps(add, ensure_ascii=False, separators=C)[1:]
        for g in (f, f[:-5] + ".js"):
            s = open(g, encoding="utf-8", newline="").read()
            k = s.rindex("}")
            open(g, "w", encoding="utf-8", newline="").write(s[:k] + extra + s[k + 1:])
        json.load(open(f, encoding="utf-8"))
        print("greqisht", os.path.basename(f)[:-5], "+%d" % len(add))
    print("tre rreshtat greqisht:", len(el))


if __name__ == "__main__":
    main()
