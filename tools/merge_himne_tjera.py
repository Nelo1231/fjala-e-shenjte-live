# -*- coding: utf-8 -*-
"""Bashkon një listë të verifikuar [{id,t,l,p,b}] (p = interpretuesi) te data/himnet.json, himnet.js dhe tools/himnet_seed.json; pa dyfishime.
Përdorimi: py -I -X utf8 tools/merge_himne_tjera.py <himnet_tjera.json>"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from merge_hymns_wide import save, norm, ROOT   # noqa: E402

items = json.load(open(sys.argv[1], encoding="utf-8"))
D = json.load(open(os.path.join(ROOT, "data", "himnet.json"), encoding="utf-8"))
seed_p = os.path.join(ROOT, "tools", "himnet_seed.json")
seed = json.load(open(seed_p, encoding="utf-8"))
ids = {v["id"] for v in D["videos"]}
seen = {norm(v["t"]) + "|" + (v.get("c") or "").lower() for v in D["videos"]}
n = 0
for x in items:
    k = norm(x["t"]) + "|" + (x.get("p") or "").lower()
    if x["id"] in ids or k in seen or not x.get("l"):
        continue
    ids.add(x["id"]); seen.add(k)
    v = {"id": x["id"], "t": x["t"], "l": x["l"], "x": 1, **({"c": x["p"]} if x.get("p") else {}), **({"b": 1} if x.get("b") else {})}
    D["videos"].append(v)
    seed.setdefault(v["l"], []).append({k2: v[k2] for k2 in ("id", "t", "c", "b") if k2 in v})
    n += 1
save(D)
json.dump(seed, open(seed_p, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print("shtuar", n, "gjithsej", len(D["videos"]))
