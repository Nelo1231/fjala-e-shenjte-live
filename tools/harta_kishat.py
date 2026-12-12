"""Kishat dhe manastiret orthodhokse të Shqipërisë për hartën 3D:  data/harta_kishat.json + .js

  py -I -X utf8 tools/harta_kishat.py [kishat_overpass.json qarqet_overpass.json]

Burimi: OpenStreetMap (© kontribuuesit e OpenStreetMap, ODbL 1.0), nëpërmjet Overpass API (falas, pa çelës).
Pa argumente, skripti bën vetë dy kërkesa të vetme në Overpass; me argumente përdor skedarët e ruajtur.
  - kishat:  amenity=place_of_worship + religion=christian + denomination~orthodox;
             amenity=monastery; building=church|chapel|cathedral|monastery me denomination~orthodox
  - qarqet:  kufijtë administrativë admin_level=6 (Qarku i …), për filtrin sipas qarkut dhe për të
             mbajtur vetëm ato brenda Shqipërisë.
Vendbanimi më i afërt vjen nga lista e GeoNames që ka tashmë harta (data/harta.json → al.towns).
Pozicioni: nyja OSM ose qendra e ndërtesës (out center). Asnjë tekst nuk shpiket: emri është ai i OSM
(name:sq, përndryshe name); kishat pa emër mbeten pa emër.
"""
import json, math, os, re, sys, unicodedata, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harta_vendet import CHURCHES, CATHEDRALS  # noqa: E402

OVERPASS = ["https://overpass-api.de/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"]
Q_CH = ('[out:json][timeout:120][bbox:39.55,19.1,42.7,21.1];('
        'nwr["amenity"="place_of_worship"]["religion"="christian"]["denomination"~"orthodox"];'
        'nwr["amenity"="monastery"]["religion"="christian"];'
        'nwr["building"~"^(church|chapel|cathedral|monastery)$"]["denomination"~"orthodox"];);out center tags;')
Q_QK = ('[out:json][timeout:170][bbox:39.55,19.1,42.7,21.1];'
        'rel["boundary"="administrative"]["admin_level"="6"]["name"~"Qark"];out geom;')
QARK = {"AL-01": "Berat", "AL-02": "Durrës", "AL-03": "Elbasan", "AL-04": "Fier", "AL-05": "Gjirokastër", "AL-06": "Korçë",
        "AL-07": "Kukës", "AL-08": "Lezhë", "AL-09": "Dibër", "AL-10": "Shkodër", "AL-11": "Tiranë", "AL-12": "Vlorë"}


def fetch(q):
    for u in OVERPASS:
        try:
            req = urllib.request.Request(u, data=urllib.parse.urlencode({"data": q}).encode(), headers={"User-Agent": "fjala-harta-build/1.0"})
            return json.loads(urllib.request.urlopen(req, timeout=200).read().decode("utf-8"))
        except Exception as e:  # noqa: BLE001
            print("Overpass:", u, e)
    sys.exit("Overpass nuk u përgjigj")


def nrm(s):
    s = unicodedata.normalize("NFD", (s or "").lower())
    return "".join(c for c in s if unicodedata.category(c) != "Mn")


def km(a, b, c, d):
    return math.hypot((a - c) * 111.2, (b - d) * 111.2 * math.cos(math.radians(a)))


def main():
    ch = json.load(open(sys.argv[1], encoding="utf-8")) if len(sys.argv) > 2 else fetch(Q_CH)
    qk = json.load(open(sys.argv[2], encoding="utf-8")) if len(sys.argv) > 2 else fetch(Q_QK)
    # qarqet: segmentet e të gjitha unazave (çift-tek: vrimat zgjidhen vetë)
    segs = {}
    for r in qk["elements"]:
        iso = r["tags"].get("ISO3166-2")
        if iso not in QARK:
            continue
        S = []
        for m in r.get("members", []):
            g = m.get("geometry") or []
            for i in range(len(g) - 1):
                S.append((g[i]["lon"], g[i]["lat"], g[i + 1]["lon"], g[i + 1]["lat"]))
        segs[QARK[iso]] = S
    assert len(segs) == 12, segs.keys()

    def qark_of(lat, lon):
        for name, S in segs.items():
            c = False
            for x1, y1, x2, y2 in S:
                if (y1 > lat) != (y2 > lat) and lon < (x2 - x1) * (lat - y1) / (y2 - y1) + x1:
                    c = not c
            if c:
                return name
        return None

    towns = [w for w in json.load(open(os.path.join(ROOT, "data", "harta.json"), encoding="utf-8"))["al"]["towns"]
             if not re.search(r"Diocese| of ", w[0])]
    cities = [w for w in towns if w[3] <= 2]
    old = [(c[1], c[2]) for c in CHURCHES] + [(c[1], c[2]) for c in CATHEDRALS]
    raw = []
    for e in ch["elements"]:
        t = e.get("tags", {})
        if "orthodox" not in (t.get("denomination") or ""):
            continue          # manastiret katolike (amenity=monastery) mbeten jashtë
        lat = e.get("lat") or (e.get("center") or {}).get("lat")
        lon = e.get("lon") or (e.get("center") or {}).get("lon")
        if lat is None:
            continue
        q = qark_of(lat, lon)
        if not q:
            continue          # jashtë Shqipërisë (Ohri, Prespa, Çamëria, Kosova…)
        n = (t.get("name:sq") or t.get("name") or "").strip()
        if n.isupper():
            n = n[:1] + n[1:].lower()
        if re.search(r"\bKjar", n):   # Klarisat e Shkodrës: katolike, e etiketuar gabim
            continue
        b, nn = t.get("building", ""), nrm(n)
        typ = ("m" if t.get("amenity") == "monastery" or b == "monastery" or "manastir" in nn
               else "c" if b == "cathedral" or "katedral" in nn
               else "p" if b == "chapel" or re.search(r"kapel|paraklis|chapel", nn)
               else "r" if b == "ruins" or t.get("ruins") or t.get("historic") == "ruins"
               else "k")
        o = {"n": n, "la": round(lat, 6), "lo": round(lon, 6), "t": typ, "q": q, "id": e["type"][0] + str(e["id"])}
        y = t.get("start_date") or t.get("building:year_built") or ""
        if re.fullmatch(r"\d{3,4}", y):
            o["y"] = y
        if t.get("heritage"):
            o["h"] = 1
        for k, s in (("opening_hours", "oh"), ("service_times", "st"), ("phone", "ph"), ("website", "w")):
            if t.get(k):
                o[s] = t[k].strip()
        if t.get("wikipedia"):
            o["wp"] = t["wikipedia"]
        if any(km(lat, lon, a, b2) < 0.04 for a, b2 in old):
            o["x"] = 1        # e njëjta me kishat/katedralet që harta i ka tashmë (maketa 3D)
        best = min(cities, key=lambda w: km(lat, lon, w[1], w[2]))   # brenda 3 km nga një qytet: qyteti
        if km(lat, lon, best[1], best[2]) > 3:
            best = min(towns, key=lambda w: km(lat, lon, w[1], w[2]))
        o["v"], o["vd"] = best[0], round(km(lat, lon, best[1], best[2]), 1)
        raw.append(o)
    # bashko: kisha brenda manastirit (≤ 80 m) → një pikë; dyfishet e së njëjtës kishë (≤ 20 m)
    raw.sort(key=lambda o: ({"m": 0, "c": 1}.get(o["t"], 2), not o["n"]))
    out = []
    for o in raw:
        same = lambda p: not o["n"] or not p["n"] or nrm(o["n"]) == nrm(p["n"])  # noqa: E731
        host = next((p for p in out if km(o["la"], o["lo"], p["la"], p["lo"]) < (0.08 if p["t"] == "m" else 0.02 if same(p) else 0)), None)
        if host is None:
            out.append(o)
            continue
        if o["n"] and o["n"] != host["n"] and nrm(o["n"]) not in nrm(host["n"]):
            if not host["n"]:
                host["n"] = o["n"]
            else:
                host.setdefault("in", o["n"])
        for k in ("y", "h", "oh", "st", "ph", "w", "wp", "x"):
            if k in o and k not in host:
                host[k] = o[k]
    out.sort(key=lambda o: (o["q"], o["v"], o["n"]))
    res = {"k": out, "credits": "© OpenStreetMap"}
    js = json.dumps(res, ensure_ascii=False, separators=(",", ":"))
    open(os.path.join(ROOT, "data", "harta_kishat.json"), "w", encoding="utf-8", newline="").write(js)
    open(os.path.join(ROOT, "data", "harta_kishat.js"), "w", encoding="utf-8", newline="").write(
        'window.FS_DATA=window.FS_DATA||{};FS_DATA["harta_kishat"]=' + js + ";\n")
    from collections import Counter
    print(len(out), "vende;", Counter(o["t"] for o in out), Counter(o["q"] for o in out), "me emër:", sum(1 for o in out if o["n"]))


if __name__ == "__main__":
    main()
