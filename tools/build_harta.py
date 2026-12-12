"""Ndërton "Gjeografinë e Shenjtë":  data/harta.json  +  img/harta/*.jpg|png

  py -I -X utf8 tools/build_harta.py <dosja_me_burimet>

Burimet (falas, të hapura) në <dosja_me_burimet>:
  countries10.geojson  Natural Earth 1:10m (domen publik)       — kufiri i Shqipërisë, kufijtë rajonalë
  al/AL.txt            GeoNames Shqipëria (CC-BY 4.0)            — qytetet dhe fshatrat
  dem/t_X_Y.png        AWS Terrain Tiles (terrarium, z9)          — relievi
  gibs/                NASA Blue Marble nga GIBS (domen publik)   — globi (shkarkohet vetë)
  s2/10_Y_X.jpg        EOX Sentinel-2 cloudless 2016 (CC-BY 4.0)  — Shqipëria nga sateliti (shkarkohet vetë)
"""
import json, math, os, re, sys, unicodedata, urllib.request

from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harta_vendet import PLACES, SAINTS, FATHERS, ALB, ALB_SHORT, CHURCHES, CATHEDRALS  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1]
OUT_IMG = os.path.join(ROOT, "img", "harta")
os.makedirs(OUT_IMG, exist_ok=True)
Image.MAX_IMAGE_PIXELS = None

# Shqipëria: kutia (gjatësi, gjerësi)
LON0, LON1, LAT0, LAT1 = 19.05, 21.25, 39.55, 42.75


def mx(lon, z):
    return (lon + 180.0) / 360.0 * 256 * 2 ** z


def my(lat, z):
    s = math.sin(math.radians(lat))
    return (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * 256 * 2 ** z


def nrm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return "".join(c for c in s if unicodedata.category(c) != "Mn").replace("ë", "e")


# ---------------- Shqipëria: kufiri ----------------
def albania_polys():
    d = json.load(open(os.path.join(SRC, "countries10.geojson"), encoding="utf-8"))
    f = next(f for f in d["features"] if f["properties"]["ADMIN"] == "Albania")
    g = f["geometry"]
    polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    return [p[0] for p in polys]


def simplify(pts, tol):
    if len(pts) < 3:
        return pts
    def rdp(a, b):
        (x1, y1), (x2, y2) = pts[a], pts[b]
        dx, dy = x2 - x1, y2 - y1
        L = math.hypot(dx, dy) or 1e-12
        best, idx = -1, -1
        for i in range(a + 1, b):
            x, y = pts[i]
            dd = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / L
            if dd > best:
                best, idx = dd, i
        if best > tol:
            return rdp(a, idx)[:-1] + rdp(idx, b)
        return [pts[a], pts[b]]
    sys.setrecursionlimit(100000)
    return rdp(0, len(pts) - 1)


# ---------------- Relievi (z9) ----------------
def build_relief(polys):
    z = 9
    x0, x1, y0, y1 = mx(LON0, z), mx(LON1, z), my(LAT1, z), my(LAT0, z)
    tx0, tx1, ty0, ty1 = int(x0 // 256), int(x1 // 256), int(y0 // 256), int(y1 // 256)
    W, H = (tx1 - tx0 + 1) * 256, (ty1 - ty0 + 1) * 256
    mos = Image.new("RGB", (W, H))
    for tx in range(tx0, tx1 + 1):
        for ty in range(ty0, ty1 + 1):
            mos.paste(Image.open(os.path.join(SRC, "dem", f"t_{tx}_{ty}.png")).convert("RGB"), ((tx - tx0) * 256, (ty - ty0) * 256))
    box = (round(x0 - tx0 * 256), round(y0 - ty0 * 256), round(x1 - tx0 * 256), round(y1 - ty0 * 256))
    crop = mos.crop(box)
    w = 360
    h = round(crop.height * w / crop.width)
    px = crop.load()
    # dekodimi i lartësisë në rezolucionin e plotë, pastaj mesatarja në rrjetën e vogël
    import array
    full = array.array("f", [0.0]) * (crop.width * crop.height)
    for yy in range(crop.height):
        for xx in range(crop.width):
            r, g, b = px[xx, yy]
            full[yy * crop.width + xx] = max(0.0, r * 256 + g + b / 256 - 32768)
    hm = Image.new("F", crop.size)
    hm.putdata(full)
    hm = hm.resize((w, h), Image.BOX)
    # maska e Shqipërisë (e zbutur, për kufirin e artë në shader)
    mask = Image.new("L", (w * 4, h * 4), 0)
    dr = ImageDraw.Draw(mask)
    for p in polys:
        dr.polygon([((mx(lo, z) - x0) / (x1 - x0) * w * 4, (my(la, z) - y0) / (y1 - y0) * h * 4) for lo, la in p], fill=255)
    mask = mask.resize((w, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.8))
    out = Image.new("RGB", (w, h))
    hv, mv = hm.load(), mask.load()
    op = out.load()
    mx_h = 0
    for yy in range(h):
        for xx in range(w):
            v = int(round(min(65535, hv[xx, yy])))
            mx_h = max(mx_h, v)
            op[xx, yy] = (v >> 8, v & 255, mv[xx, yy])
    out.save(os.path.join(OUT_IMG, "relievi.png"), optimize=True)
    print("relievi:", w, "x", h, "max", mx_h, "m")
    return {"w": w, "h": h, "lon0": LON0, "lon1": LON1, "lat0": LAT0, "lat1": LAT1, "hmax": mx_h,
            "mpp": (LON1 - LON0) / w * 111320 * math.cos(math.radians(41.1))}


# ---------------- Sentinel-2 (z10) ----------------
S2_URL = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg"


def build_s2():
    z = 10
    x0, x1, y0, y1 = mx(LON0, z), mx(LON1, z), my(LAT1, z), my(LAT0, z)
    tx0, tx1, ty0, ty1 = int(x0 // 256), int(x1 // 256), int(y0 // 256), int(y1 // 256)
    d = os.path.join(SRC, "s2")
    os.makedirs(d, exist_ok=True)
    mos = Image.new("RGB", ((tx1 - tx0 + 1) * 256, (ty1 - ty0 + 1) * 256))
    for tx in range(tx0, tx1 + 1):
        for ty in range(ty0, ty1 + 1):
            f = os.path.join(d, f"{z}_{ty}_{tx}.jpg")
            if not os.path.exists(f):
                req = urllib.request.Request(S2_URL.format(z=z, y=ty, x=tx), headers={"User-Agent": "FjalaEShenjte-build/1.0"})
                open(f, "wb").write(urllib.request.urlopen(req, timeout=60).read())
            mos.paste(Image.open(f).convert("RGB"), ((tx - tx0) * 256, (ty - ty0) * 256))
    crop = mos.crop((round(x0 - tx0 * 256), round(y0 - ty0 * 256), round(x1 - tx0 * 256), round(y1 - ty0 * 256)))
    if crop.height > 4096:
        crop = crop.resize((round(crop.width * 4096 / crop.height), 4096), Image.LANCZOS)
    crop.save(os.path.join(OUT_IMG, "shqiperia.jpg"), quality=84, optimize=True, progressive=True)
    print("sateliti:", crop.size)


# ---------------- Globi ----------------
REG = (2.0, 48.0, 22.0, 60.0)   # rajoni me rezolucion më të lartë: lon0, lon1, lat0, lat1


GIBS = "https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/BlueMarble_ShadedRelief_Bathymetry/default/2004-08-01/500m/{z}/{r}/{c}.jpeg"


def gibs_mosaic(z, c0, c1, r0, r1):
    """NASA GIBS, EPSG:4326: pllaka 512 px; në nivelin z çdo pllakë mbulon 288/2^z gradë."""
    d = os.path.join(SRC, "gibs")
    os.makedirs(d, exist_ok=True)
    mos = Image.new("RGB", ((c1 - c0 + 1) * 512, (r1 - r0 + 1) * 512))
    for c in range(c0, c1 + 1):
        for r in range(r0, r1 + 1):
            f = os.path.join(d, f"{z}_{r}_{c}.jpg")
            if not os.path.exists(f):
                req = urllib.request.Request(GIBS.format(z=z, r=r, c=c), headers={"User-Agent": "FjalaEShenjte-build/1.0"})
                open(f, "wb").write(urllib.request.urlopen(req, timeout=60).read())
            mos.paste(Image.open(f).convert("RGB"), ((c - c0) * 512, (r - r0) * 512))
    return mos


def build_globe():
    # e gjithë Toka: niveli 3 (36°/pllakë) → 5120 × 2560, pastaj 4096 × 2048 (POT, me mipmaps)
    g = gibs_mosaic(3, 0, 9, 0, 4)
    g.resize((4096, 2048), Image.LANCZOS).save(os.path.join(OUT_IMG, "toka.jpg"), quality=84, optimize=True, progressive=True)
    # rajoni i shenjtorëve: niveli 6 (4.5°/pllakë, ~1 km/piksel)
    lo0, lo1, la0, la1 = REG
    t = 4.5
    c0, c1 = int((lo0 + 180) // t), int((lo1 + 180) // t)
    r0, r1 = int((90 - la1) // t), int((90 - la0) // t)
    mos = gibs_mosaic(6, c0, c1, r0, r1)
    ppd = 512 / t
    reg = mos.crop((round((lo0 + 180 - c0 * t) * ppd), round((90 - la1 - r0 * t) * ppd), round((lo1 + 180 - c0 * t) * ppd), round((90 - la0 - r0 * t) * ppd)))
    if max(reg.size) > 4096:
        k = 4096 / max(reg.size)
        reg = reg.resize((round(reg.width * k), round(reg.height * k)), Image.LANCZOS)
    reg.save(os.path.join(OUT_IMG, "toka_rajoni.jpg"), quality=84, optimize=True, progressive=True)
    print("globi: 4096x2048, rajoni:", reg.size)
    return {"lon0": lo0, "lon1": lo1, "lat0": la0, "lat1": la1}


def borders():
    """Kufijtë e shteteve në rajon (vija të holla mbi glob)."""
    d = json.load(open(os.path.join(SRC, "countries10.geojson"), encoding="utf-8"))
    out = []
    for f in d["features"]:
        g = f["geometry"]
        polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        for p in polys:
            ring = p[0]
            if not any(-12 < lo < 62 and 12 < la < 66 for lo, la in ring[::5]):
                continue
            s = simplify([(round(lo, 3), round(la, 3)) for lo, la in ring], 0.03)
            if len(s) >= 4:
                out.append([v for pt in s for v in (round(pt[0], 2), round(pt[1], 2))])
    return out


# ---------------- Qytetet e fshatrat ----------------
RANK = {"PPLC": 0, "PPLA": 1, "PPLA2": 2, "PPLA3": 3}


def settlements():
    rows = [l.rstrip("\n").split("\t") for l in open(os.path.join(SRC, "al", "AL.txt"), encoding="utf-8")]
    out, seen = [], set()
    for r in rows:
        if r[6] != "P" or r[7] in ("PPLQ", "PPLH", "PPLW", "PPLCH"):
            continue
        lat, lon = float(r[4]), float(r[5])
        if not (LAT0 < lat < LAT1 and LON0 < lon < LON1):
            continue
        pop = int(r[14] or 0)
        rk = RANK.get(r[7], 4 if pop > 0 else 5)
        key = (r[1], round(lat, 2), round(lon, 2))
        if key in seen:
            continue
        seen.add(key)
        out.append([r[1], round(lat, 4), round(lon, 4), rk, pop])
    out.sort(key=lambda x: (x[3], -x[4], x[0]))
    print("vendbanime:", len(out))
    return [x[:4] for x in out]


# ---------------- Sinaksari → vendet e çdo dite ----------------
ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"]
ORD = {"parë": 1, "dytë": 2, "tretë": 3, "katërt": 4, "pestë": 5, "gjashtë": 6, "shtatë": 7, "tetë": 8, "nëntë": 9, "dhjetë": 10}


def century(t):
    m = re.search(r"shek(?:ull(?:in|it|i)?)?\.?\s*(?:e\s*|të\s*)?([IVXL]{1,6})\b", t)
    if m and m.group(1) in ROMAN:
        return m.group(1)
    m = re.search(r"shekull(?:in|it)\s+e\s+(parë|dytë|tretë|katërt|pestë|gjashtë|shtatë|tetë|nëntë|dhjetë)", t)
    if m:
        return ROMAN[ORD[m.group(1)]]
    m = re.search(r"\((?:rreth\s+|v\.\s*)?(\d{3,4})(?:\s*[-–]\s*\d{2,4})?\)|\bm[eë]\s+(\d{3,4})\b|vitin\s+(\d{3,4})", t)
    if m:
        y = int(next(g for g in m.groups() if g))
        if 30 <= y <= 2030:
            return ROMAN[min(21, (y - 1) // 100 + 1)]
    return ""


def clean_name(x):
    x = re.sub(r"^(Më \d{1,2} të këtij muaji,?\s*(nderojmë|kujtojmë)?\s*)", "", x.strip())
    x = re.sub(r"^(Kujtimin e |Kujtojmë |kujtimin e )", "", x)
    x = x.rstrip(". ")
    return (x[0].upper() + x[1:]) if x else x


def build_days():
    regs = [(p[0], re.compile(p[7])) for p in PLACES]
    days, year = {}, {}
    for m in range(1, 13):
        f = os.path.join(ROOT, "data", f"sinaksari_{m:02d}.json")
        if not os.path.exists(f):
            continue
        for day in json.load(open(f, encoding="utf-8"))["days"]:
            key = f"{m:02d}-{day['d']:02d}"
            # seksionet "h" (jeta) me paragrafët e tyre
            lives, cur = [], None
            for b in day["blocks"]:
                if b["t"] == "h":
                    cur = [b["x"], ""]
                    lives.append(cur)
                elif b["t"] == "p" and cur:
                    cur[1] += " " + b["x"]
            res = []
            for b in day["blocks"]:
                if b["t"] not in ("li", "intro"):
                    continue
                name = clean_name(b["x"])
                t = b["x"].lower()
                life = ""
                words = [w for w in re.findall(r"\w{4,}", nrm(name)) if w not in ("kujtimin", "shenjt", "deshmor", "deshmoret", "oshenar", "apostull")]
                for h, body in lives:
                    if words and words[0] in nrm(h):
                        life = body.lower()
                        break
                # vendi i përmendur i PARI në tekst (p.sh. "u martirizua në Kostandinopojë")
                def first(txt):
                    hits = [(m.start(), pid) for pid, rg in regs for m in [rg.search(txt)] if m]
                    return [min(hits)[1]] if hits else []
                found = first(t) or first(life[:1500])
                if not found:
                    continue
                c = century(t) or century(life[:2500])
                for pid in found[:2]:
                    res.append([name[:110], pid, c])
                    year.setdefault(pid, []).append([key, name[:90], c])
            if res:
                days[key] = res
    hit = len(days)
    print("ditë me shenjtorë në hartë:", hit, "/ 366;", "lidhje:", sum(len(v) for v in days.values()))
    return days, year


def build_fathers():
    q = json.load(open(os.path.join(ROOT, "data", "eterit.json"), encoding="utf-8"))["quotes"]
    authors = sorted({x["a"] for x in q})
    out = {}
    for a in authors:
        low = a.lower()
        for rg, pids, c, verb in FATHERS:
            if re.search(rg, low):
                out[a] = {"p": pids, "c": c, "v": verb}
                break
    print("Etër me vend:", len(out), "/", len(authors))
    return out


def main():
    polys = albania_polys()
    relief = build_relief(polys)
    try:
        build_s2()
    except Exception as e:  # pa internet: harta 3D përdor ngjyrat e relievit
        print("Sentinel-2 dështoi:", e)
    reg = build_globe()
    days, year = build_days()
    data = {
        "places": [{"id": p[0], "n": p[1], "lat": p[2], "lon": p[3], "r": p[4], "c": p[5], "d": p[6],
                    "s": SAINTS.get(p[0], []), "y": year.get(p[0], [])[:40]} for p in PLACES],
        "fathers": build_fathers(),
        "alb": [list(x) + [ALB_SHORT[x[0]]] for x in ALB],
        "churches": [{"n": c[0], "lat": c[1], "lon": c[2], "v": c[3], "y": c[4], "m": c[5]} for c in CHURCHES],
        "cathedrals": [{"n": c[0], "lat": c[1], "lon": c[2], "v": c[3], "m": c[4]} for c in CATHEDRALS],
        "days": days,
        "globe": {"region": reg, "borders": borders()},
        "al": dict(relief, border=[[round(v, 4) for pt in simplify([(lo, la) for lo, la in p], 0.004) for v in pt] for p in polys if len(p) > 20],
                   towns=settlements()),
        "credits": "Imazhet: NASA Blue Marble (domen publik); Sentinel-2 cloudless 2016 nga EOX IT Services GmbH (përmban të dhëna Copernicus Sentinel 2016, CC-BY 4.0). Relievi: AWS Terrain Tiles (SRTM). Vendbanimet: GeoNames (CC-BY 4.0). Kishat: © OpenStreetMap (ODbL). Kufijtë: Natural Earth.",
    }
    p = os.path.join(ROOT, "data", "harta.json")
    json.dump(data, open(p, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("harta.json:", os.path.getsize(p) // 1024, "KB")


if __name__ == "__main__":
    main()
