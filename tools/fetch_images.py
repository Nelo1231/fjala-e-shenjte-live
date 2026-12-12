"""Shkarkon imazhe të lira (domen publik / CC0 / CC BY / CC BY-SA) nga Wikimedia Commons për reels.

Ruhen te img/<kategoria>/NN.jpg (max 1080x1920) dhe kreditë te data/imazhet.json.
Përdorimi: py -I tools/fetch_images.py [sa_për_kategori]
"""
import io
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UA = "FjalaEShenjteImageFetcher/1.0 (offline religious reading app build)"
PER = int(sys.argv[1]) if len(sys.argv) > 1 else 4

# kategoria → kërkime në Commons
CATS = {
    # kozmosi dhe qielli
    "hapesira": ["Hubble nebula", "Carina Nebula Hubble", "Pillars of Creation Hubble", "spiral galaxy Hubble", "James Webb nebula", "Hubble Ultra Deep Field", "Andromeda galaxy"],
    "rruga_qumeshtit": ["Milky Way night sky", "Milky Way over mountains", "Milky Way over lake", "galactic center Milky Way", "Milky Way arch"],
    "yjet": ["starry sky night", "star trails night sky", "night sky stars desert", "aurora borealis", "stars over sea night"],
    "hena": ["full Moon NASA", "Earthrise Apollo 8", "crescent moon night sky", "Moon surface Apollo"],
    "toka": ["The Earth seen from Apollo 17", "Earth from space ISS", "Earth at night NASA", "Earth sunrise from orbit"],
    # natyra
    "agimi": ["sunrise over mountains", "sunrise over sea", "sun rays through clouds", "sunset golden clouds", "sunbeams forest"],
    "deti": ["sea waves rocks", "Ionian Sea coast", "Albanian Riviera", "ocean waves sunset", "calm sea horizon"],
    "malet": ["Albanian Alps Theth", "Valbona Valley", "Llogara Pass", "mountain landscape snow peaks", "Mount Tomorr"],
    "lumi": ["Vjosa river", "waterfall forest", "Jordan River", "mountain river stream"],
    "pyjet": ["forest sunlight trees", "beech forest", "autumn forest", "pine forest mist"],
    "bimet": ["old olive tree", "fig tree fruit", "cedar of Lebanon tree", "palm trees", "olive branch"],
    "lulet": ["lilies flowers field", "wildflowers meadow", "poppy field", "white lily flower", "almond blossom"],
    "gruri": ["wheat field golden", "wheat ears close up", "harvest wheat field"],
    "hardhia": ["grapes vineyard", "grape vine leaves grapes", "vineyard landscape"],
    "delet": ["sheep flock shepherd", "lamb in meadow", "sheep grazing mountains", "lamb close up"],
    "zogjte": ["white dove flying", "eagle flying", "swallow bird", "pelican bird", "birds flying sky"],
    "kafshet": ["deer in forest", "lion portrait", "doe and fawn", "fish school underwater", "honey bee flower", "wild horses"],
    "shkretetira": ["desert dunes Sinai", "Judean desert", "Sinai mountain", "Wadi Rum desert"],
    "shiu": ["rain clouds landscape", "rainbow over field", "dew drops on grass", "clouds sky dramatic"],
    # ikona
    "krishti": ["Christ Pantocrator Sinai icon", "Christ Pantocrator mosaic", "Deesis mosaic Hagia Sophia", "Christ Pantocrator Daphni", "Onufri icon Christ"],
    "hyjlindesja": ["Theotokos icon Hodegetria", "Vladimir Theotokos icon", "Onufri icon Theotokos", "Panagia icon Byzantine", "Theotokos mosaic"],
    "festat": ["Rublev Trinity icon", "Anastasis fresco Chora", "Transfiguration icon Theophanes", "Nativity of Christ icon", "Annunciation icon Ohrid", "Baptism of Christ icon", "Dormition icon"],
    "apostujt": ["Apostles Peter and Paul icon", "Saint Paul icon", "Pentecost icon Orthodox", "Saint John the Theologian icon", "Saint Andrew icon"],
    "eterit": ["John Chrysostom icon", "Basil the Great icon", "Gregory the Theologian icon", "Seraphim of Sarov icon", "Saint Nicholas icon", "Saint George icon"],
    "ikonat_shqiptare": ["Onufri icon", "Onufri Museum Berat", "David Selenica fresco", "Kostandin Shpataraku icon", "Voskopoja fresco", "Korçë icon museum"],
    # kisha
    "kishat_shqiperi": ["Church of Saint Nicholas Voskopoja", "Ardenica Monastery", "Holy Trinity Church Berat", "Resurrection Cathedral Tirana", "Mesopotam monastery", "Apollonia monastery", "Mborje church", "Saint Mary church Berat"],
    "kishat_bota": ["Hagia Sophia interior", "Meteora monastery", "Mount Athos monastery", "Saint Catherine's Monastery Sinai", "Rila Monastery", "Church of the Holy Sepulchre", "Kiev Pechersk Lavra"],
    "kishat": ["Berat Albania church", "Voskopoja church", "Orthodox church interior icons"],
}

OK_LIC = re.compile(r"^(public domain|pd|cc0|cc by(-sa)? ?[1-4]\.0|cc-by(-sa)?-[1-4]\.0|cc by 2\.5|cc by-sa 2\.5|cc by-sa 3\.0)", re.I)


def get(url, tries=6):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or k == tries - 1:
                raise
            time.sleep(10 * (k + 1))   # Commons kërkon ngadalësim


def strip(html):
    return re.sub(r"<[^>]+>", "", html or "").strip()


def search(q, n=12):
    params = {
        "action": "query", "format": "json", "generator": "search", "gsrnamespace": "6",
        "gsrsearch": q + " filetype:bitmap", "gsrlimit": str(n), "prop": "imageinfo",
        "iiprop": "url|size|mime|extmetadata", "iiurlwidth": "1080",
    }
    data = json.loads(get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)))
    pages = sorted((data.get("query") or {}).get("pages", {}).values(), key=lambda p: p.get("index", 0))
    out = []
    for p in pages:
        ii = (p.get("imageinfo") or [{}])[0]
        meta = ii.get("extmetadata", {})
        lic = strip(meta.get("LicenseShortName", {}).get("value", ""))
        if ii.get("mime") != "image/jpeg" or ii.get("width", 0) < 900 or not OK_LIC.match(lic):
            continue
        out.append({
            "title": p["title"].replace("File:", ""), "thumb": ii.get("thumburl") or ii["url"],
            "page": ii.get("descriptionurl"), "license": lic,
            "author": strip(meta.get("Artist", {}).get("value", ""))[:120],
            "w": ii["width"], "h": ii["height"],
        })
    return out


def main():
    cf = os.path.join(ROOT, "data", "imazhet.json")
    credits = json.load(open(cf, encoding="utf-8"))["images"] if os.path.exists(cf) else []
    credits = [c for c in credits if os.path.exists(os.path.join(ROOT, c["file"]))]
    seen = {c["title"] for c in credits}
    bp = os.path.join(ROOT, "data", "imazhet_hequr.json")
    blocked = set(json.load(open(bp, encoding="utf-8"))) if os.path.exists(bp) else set()
    seen |= {b for b in blocked if not b.startswith("~")}
    bad_words = [b[1:] for b in blocked if b.startswith("~")]
    for cat, queries in CATS.items():
        d = os.path.join(ROOT, "img", cat)
        os.makedirs(d, exist_ok=True)
        got = sum(1 for c in credits if c["cat"] == cat)
        if got >= PER:
            continue
        time.sleep(3)
        for q in queries:
            if got >= PER:
                break
            try:
                res = search(q)
            except Exception as e:
                print("  gabim kërkimi", q, e)
                continue
            for r in res[:3]:
                if got >= PER or r["title"] in seen or any(w in r["title"].lower() for w in bad_words):
                    continue
                try:
                    raw = get(r["thumb"])
                    im = Image.open(io.BytesIO(raw)).convert("RGB")
                    im.thumbnail((1080, 1920))
                    name = f"{got + 1:02d}.jpg"
                    while os.path.exists(os.path.join(d, name)) and any(c["file"] == f"img/{cat}/{name}" for c in credits):
                        got += 1
                        name = f"{got + 1:02d}.jpg"
                    im.save(os.path.join(d, name), "JPEG", quality=82, optimize=True, progressive=True)
                except Exception as e:
                    print("  gabim shkarkimi", r["title"], e)
                    continue
                seen.add(r["title"])
                got += 1
                credits.append({"file": f"img/{cat}/{name}", "cat": cat, "title": r["title"], "author": r["author"],
                                "license": r["license"], "source": r["page"]})
                time.sleep(1.5)
        print(f"{cat}: {got}")
    with open(os.path.join(ROOT, "data", "imazhet.json"), "w", encoding="utf-8") as f:
        json.dump({"images": credits}, f, ensure_ascii=False, indent=1)
    print("gjithsej", len(credits))


if __name__ == "__main__":
    main()
