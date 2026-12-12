"""Riparon fjalët e Tipikojës ku PDF-ja ka humbur 2 shkronja (ligatura -> \x01\x02).
Gjen fjalën e plotë nga fjalori i të gjithë teksteve të aplikacionit."""
import json, os, re, collections, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BAD = re.compile(r"(\w*)[\x00-\x08\x0b-\x1f]+(\w*)")


def walk(o):
    if isinstance(o, str): yield o
    elif isinstance(o, dict):
        for v in o.values(): yield from walk(v)
    elif isinstance(o, list):
        for v in o: yield from walk(v)


def vocab():
    c = collections.Counter()
    for f in os.listdir(os.path.join(ROOT, "data")):
        if f.endswith(".json"):
            for s in walk(json.load(open(os.path.join(ROOT, "data", f), encoding="utf-8"))):
                if not BAD.search(s): c.update(re.findall(r"\w+", s))
    return c


MANUAL = {"Per|rini": "Peregrini", "K|ovjarku": "Kinovjarku", "Krist|huli": "Kristodhuli", "hyjkuror|uar": "hyjkurorëzuar",
          "S|adës": "Sinadës", "Kleon|a": "Kleonika", "Kreshmu|i": "Kreshmuesi", "Omol|jetët": "Omologjetët",
          "Seb|tiana": "Sebastiana", "U|ani": "Urbani", "Te|ovës": "Ternovës", "Di|jeni": "Diogjeni"}


def fix(data, voc):
    miss = collections.Counter()
    def one(m):
        a, b = m.group(1), m.group(2)
        if a + "|" + b in MANUAL: return MANUAL[a + "|" + b]
        cands = [(n, w) for w, n in voc.items() if len(w) == len(a) + len(b) + 2 and w.startswith(a) and w.endswith(b)]
        if not cands:   # provo pa ndjeshmëri për shkronjat e mëdha
            cands = [(n, w) for w, n in voc.items() if len(w) == len(a) + len(b) + 2 and w.lower().startswith(a.lower()) and w.lower().endswith(b.lower())]
            cands = [(n, a + w[len(a):len(w) - len(b)] + b) for n, w in cands]
        if not cands:
            miss[m.group(0)] += 1
            return a + b
        return max(cands)[1]
    def rec(o):
        if isinstance(o, str): return BAD.sub(one, o)
        if isinstance(o, dict): return {k: rec(v) for k, v in o.items()}
        if isinstance(o, list): return [rec(v) for v in o]
        return o
    return rec(data), miss


if __name__ == "__main__":
    p = os.path.join(ROOT, "data", "tipikoja.json")
    d, miss = fix(json.load(open(p, encoding="utf-8")), vocab())
    json.dump(d, open(p, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("pa zgjidhje:", miss.most_common())
