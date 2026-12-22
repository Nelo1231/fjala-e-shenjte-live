"""Shërbesat e datuara ngarkojnë vetëm sherbesa_el/fixed + datën. Kur një rresht i tyre e ka greqishten në një libër tjetër
(kl-*, datë tjetër) me TË NJËJTAT fjalë shqipe (pa dallim theksash), çifti kopjohet te fixed.json. Asgjë nuk përkthehet e nuk hamendësohet.
Përsëritet pa ndryshuar gjë. Perdorimi: py -3 tools/greqisht_mungon.py [--shiko]"""
import collections, glob, json, os, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from psalmet_sherbesave import key
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
L = lambda p: json.load(open(p, encoding="utf-8"))
SKIP = ("heading", "sub", "tone", "title", "note", "icon", "image", "rubric", "pdf")
HERE = r"\s*\((?:\d+|dy|tri|tre) her[eë]\)\s*\.?\s*"


def fold(t):
    t = "".join(c for c in unicodedata.normalize("NFD", re.sub(HERE, " ", t).lower()) if not unicodedata.combining(c))
    return " ".join(re.sub(r"[^a-z0-9]+", " ", t).split())


def blocks(o):
    if isinstance(o, dict):
        if isinstance(o.get("text"), str) and o.get("kind"): yield o
        for v in o.values(): yield from blocks(v)
    elif isinstance(o, list):
        for v in o: yield from blocks(v)


def times(t):
    m = re.search(r"\((\d+|dy|tri|tre) her[eë]\)", t, re.I)
    return 1 if not m else {"dy": 2, "tri": 3, "tre": 3}.get(m[1].lower()) or int(m[1])


def main(write=True):
    fp = os.path.join(D, "sherbesa_el", "fixed.json"); raw = open(fp, encoding="utf-8").read(); fixed = json.loads(raw)
    G = {}
    for f in sorted(glob.glob(os.path.join(D, "sherbesa_el", "*.json"))):
        if os.path.basename(f).startswith("nt-"): continue
        for k, v in L(f).items():
            if isinstance(v, dict) and (v.get("el") or v.get("r")): G.setdefault(k, v)
    have = {}

    def walk(o):
        if isinstance(o, str):
            if 12 < len(o) < 8000:
                for t in (o, re.sub(HERE + "$", "", o)):
                    k = key(t.strip())
                    if k in G: have.setdefault(fold(t), (t.strip(), G[k]))
        elif isinstance(o, dict):
            for v in o.values(): walk(v)
        elif isinstance(o, list):
            for v in o: walk(v)
    for f in sorted(glob.glob(os.path.join(D, "*.json"))):
        if not re.match(r"lajm|reels|imazhet|kerkim|vatikan|versions|mitropol|shkolla|kinema", os.path.basename(f)): walk(L(f))
    n = 0; left = collections.Counter()
    for f in sorted(glob.glob(os.path.join(D, "sherbesa-ditore-*.json"))):
        d = re.search(r"\d{4}-\d\d-\d\d", f)[0]; p = os.path.join(D, "sherbesa_el", d + ".json")
        g = L(p) if os.path.exists(p) else {}
        for b in blocks(L(f)):
            t = b["text"].strip()
            if b["kind"] in SKIP or b.get("el") or not re.search("[a-zA-Z]", t): continue
            k = key(t); k0 = key(re.sub(HERE + "$", "", t))
            if k in g or k in fixed or k0 in g or k0 in fixed: continue
            h = have.get(fold(t))
            if not h: left[b["kind"]] += 1; continue
            src, e = h; e = {x: e[x] for x in ("el", "r") if x in e}
            if "r" in e:   # sa fjalë shqipe mban secila copë: vetëm kur numri është i njëjtë
                if len(e["r"]) == 1: e = {"r": [[e["r"][0][0], len(t.split())]]}
                elif sum(x[1] for x in e["r"]) != len(t.split()): left[b["kind"]] += 1; continue
            if times(t) != times(src) and "el" in e:
                e["el"] = re.sub(r"\s*\((?:γ΄|β΄|\d|δίς|τρίς|ἐκ [βγ]΄)\)\s*\.?$", "", e["el"]).strip() + ("" if times(t) == 1 else f" ({times(t)})")
            fixed[k] = e; n += 1
            if "--shiko" in sys.argv: print(d, b["kind"], "|", t[:70], "|", (e.get("el") or e["r"][0][0])[:80])
    if n and write:
        sep = (",", ":") if '": ' not in raw[:400] else (", ", ": ")
        open(fp, "w", encoding="utf-8", newline="\n").write(json.dumps(fixed, ensure_ascii=False, separators=sep))
    print("greqishtja u gjet për", n, "rreshta; pa greqisht mbeten", dict(left))
    return n


if __name__ == "__main__": main("--shiko" not in sys.argv)
