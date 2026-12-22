# -*- coding: utf-8 -*-
"""Arkiva e lajmeve: çdo lajm që ka kaluar nga sinkronizimi ruhet përgjithmonë sipas muajit.

data/lajmet_arkiv/index.json      {updated, months: [{m, n}]}
data/lajmet_arkiv/2026-12.json    listë e lehtë për kërkim: titulli, përmbledhja, data, burimi, lidhja, fotoja
data/lajmet_arkiv/2026-12-t.json  tekstet dhe fotot e plota {id: {...}} (lexohen vetëm kur hapet lajmi)

Asgjë nuk fshihet: lajmi që del nga data/lajme_bota.json mbetet këtu. Nis vetë te cloud/sinkronizo.py.
"""
import datetime, glob, hashlib, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
OUT = os.path.join(DATA, "lajmet_arkiv")
LIGHT = ("title", "ex", "date", "link", "img", "src", "src_id", "grp", "g", "lang", "cat")
FULL = ("text", "sum", "summary", "imgs", "video", "cap", "title_orig", "tr", "source")


def read(path, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


def key(link):
    u = re.sub(r"^https?://(www\.)?", "", link.strip()).rstrip("/")
    u = u if "facebook.com" in u else re.sub(r"[?#].*$", "", u)
    return hashlib.sha1(u.lower().encode("utf-8")).hexdigest()[:12]


def sources(DATA=DATA):
    """Çdo lajm që ka aplikacioni tani, me burimin e vet."""
    bota = read(os.path.join(DATA, "lajme_bota.json"), {})
    for n in bota.get("items", []) if isinstance(bota, dict) else bota:
        yield n, {}
    mitro = read(os.path.join(DATA, "mitropolite.json"), {})
    for n in mitro.get("koash", []):
        yield n, {}
    for g in mitro.get("groups", []):
        for n in g.get("items", []):
            yield n, {"g": g.get("id", ""), "grp": n.get("grp") or "mitro"}
    for n in read(os.path.join(DATA, "vatikan.json"), {}).get("items", []):
        yield n, {}
    for n in read(os.path.join(DATA, "shkolla.json"), {}).get("posts", []):
        yield n, {"g": "shkolla", "grp": "shkolla", "src": "shkolla"}
    for f in sorted(glob.glob(os.path.join(DATA, "gazeta", "20*.json"))):
        for n in read(f, {}).get("items", []):
            yield n, {}


def write(path, obj):
    text = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    old = open(path, encoding="utf-8").read() if os.path.exists(path) else None
    if old == text:
        return False
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)
    os.replace(tmp, path)
    return True


def main(folders=()):
    os.makedirs(OUT, exist_ok=True)
    months, where = {}, {}
    for f in glob.glob(os.path.join(OUT, "20??-??.json")):
        m = os.path.basename(f)[:7]
        with open(f, encoding="utf-8") as h:          # muaji i palexueshëm ndal punën: arkiva nuk mbishkruhet kurrë bosh
            light = json.load(h)["items"]
        with open(os.path.join(OUT, m + "-t.json"), encoding="utf-8") as h:
            full = json.load(h)
        months[m] = ({n["id"]: n for n in light}, full)
        for n in light:
            where[n["id"]] = m
    before = len(where)
    seen = set()
    for n, extra in (x for d in (DATA, *folders) for x in sources(d)):
        link, date, title = str(n.get("link") or ""), str(n.get("date") or ""), str(n.get("title") or "").strip()
        if not title or not link.startswith("http") or not re.match(r"20\d\d-\d\d-\d\d", date):
            continue
        k = key(link)
        if k in seen:                                  # i njëjti lajm në dy lista: mbetet burimi i parë, mitropolia shtohet
            if extra.get("g") and not months[where[k]][0][k].get("g"):
                months[where[k]][0][k]["g"] = extra["g"]
            continue
        seen.add(k)
        m = where.get(k) or date[:7]
        where[k] = m
        light, full = months.setdefault(m, ({}, {}))
        row = {**n, **{a: b for a, b in extra.items() if b}}
        row["ex"] = str(n.get("ex") or n.get("summary") or n.get("text") or "")[:280]
        light[k] = {**light.get(k, {}), "id": k, **{a: row[a] for a in LIGHT if row.get(a)}}
        body = {a: n[a] for a in FULL if n.get(a) and not (a == "imgs" and len(n[a]) < 2)}
        if body:
            full[k] = {**full.get(k, {}), **body}
    if len(where) < before:
        raise RuntimeError("Arkiva nuk mund të pakësohet")
    changed = 0
    for m, (light, full) in months.items():
        items = sorted(light.values(), key=lambda x: (x["date"], x["id"]), reverse=True)
        changed += write(os.path.join(OUT, m + ".json"), {"m": m, "items": items})
        changed += write(os.path.join(OUT, m + "-t.json"), {k: full[k] for k in sorted(full)})
    if changed or not os.path.exists(os.path.join(OUT, "index.json")):
        write(os.path.join(OUT, "index.json"), {
            "updated": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
            "months": [{"m": m, "n": len(months[m][0])} for m in sorted(months, reverse=True)]})
    print(f"Arkiva e lajmeve: {len(where)} lajme, {len(months)} muaj, {len(where) - before} të reja")


if __name__ == "__main__":
    main()
