# -*- coding: utf-8 -*-
r"""Biblioteka e Imzot Fan S. Nolit: botimet liturgjike të Kishës Orthodhokse Shqiptare në Amerikë (1908–1959)
→ data\noli.json (+ .js): librat, kapitujt dhe skedarët PDF (skanimet e librave origjinalë).

  py -X utf8 tools\merr_noli.py               katalogu (titujt dhe kapitujt nga faqet e librave)
  py -X utf8 tools\merr_noli.py --shkarko     edhe PDF-të → burimet_liturgjike\noli\ (për OCR) dhe pdf\noli\ (kopja për web)

Në aplikacion nuk shfaqet asnjë emër, logo apo lidhje e faqes ku ruhen skanimet: vetëm libri, viti dhe botuesi
(siç shkruhet në faqen e titullit të librit). Versionet e rishkruara nga të tjerë («tek») nuk merren: vetëm skanimet."""
import html
import json
import os
import re
import shutil
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "noli.json")
SRC = os.path.join(ROOT, "burimet_liturgjike", "noli")
WEB = os.path.join(ROOT, "pdf", "noli")
BASE = "https://albanianorthodox.com/"
UPL = BASE + "wp-content/uploads/"
UA = {"User-Agent": "Mozilla/5.0"}

# id, faqja, titulli (si në faqen e titullit), viti, grupi, gjuha, nëntitulli (faqja e titullit)
BOOKS = [
    ("jm1908", "sherbes-e-javes-se-madhe-boston-1908", "Shërbes' e Javës së Madhe", 1908, "para", "sq", "Këthyer nga Grecishtja prej Priftit Orthodox Fan S. Noli · Boston, Mass., 1908"),
    ("sh1909", "libre-e-sherbesave-te-shenta-te-kishes-orthodoxe-boston-1909", "Librë e Shërbesave të Shënta të Kishës Orthodoxe", 1909, "para", "sq", "Këthyer nga Gërqishtia prej Priftit Orthodox Fan S. Noli · Boston, Mass., 1909"),
    ("kr1911", "libre-e-te-kremteve-te-medha-te-kishes-orthodoxe-boston-1911", "Librë e të Kremteve të Mëdha të Kishës Orthodoxe", 1911, "para", "sq", "Kthyer nga Greqishtia prej Priftit Orthodox Fan S. Noli · Boston, Mass., 1911"),
    ("tv1913", "triodi-i-vogel-1913", "Triodi i Vogël", 1913, "para", "sq", "Kthyer nga Gerqishtja prej Atë Fan Nolit · Boston, Mass., 1913"),
    ("lu1914", "lutjesorja-1914-2", "Lutjesorja", 1914, "para", "sq", "Kthyer nga Gerqishtja prej Priftit Orthodox F. S. Noli · Boston, Mass., 1914"),
    ("pv1914", "pesedhjetore-e-vogel-1914", "Pesëdhjetore e Vogël", 1914, "para", "sq", "Kthyer nga Gërqishtja prej Priftit Orthodox F. S. Noli · Boston, Mass., 1914"),
    ("ur1941", "uratore-e-kishes-orthodokse-1941", "Uratore e Kishës Orthodokse", 1941, "dyta", "sq", "E përktheu Imzot Fan S. Noli · E botoj Peshkopata e Amerikës · Boston, Mass., 1941"),
    ("kr1947", "kremtore-e-kishes-orthodokse-1947", "Kremtore e Kishës Orthodokse", 1947, "dyta", "sq", "E përktheu Imzot Fan S. Noli · E botoj Peshkopata e Amerikës · Boston, Mass., 1947"),
    ("tp1952", "triodi-dhe-pesedhjetorja-1952", "Triodi dhe Pesëdhjetorja", 1952, "dyta", "sq", "E përktheu Imzot Fan Stylian Noli · E botoj Peshkopata e Amerikës · Boston, Mass., 1952"),
    ("lk1955", "liturgy-and-catechism-of-the-eastern-orthodox-church-meshe-dhe-katekizem-shqip-e-anglisht-1955-2", "Liturgy and Catechism of the Eastern Orthodox Church", 1955, "dyta", "sq-en", "Mesha dhe Katekizmi · shqip dhe anglisht · 1955"),
    ("pb1949", "orthodox-prayer-book-libri-i-sherbesave-dhe-pjese-nga-ungjijte-e-apostujt-1949", "Orthodox Prayer Book", 1949, "anglisht", "en", "Bishop Fan Stylian Noli · The Albanian Orthodox Church in America · Boston, 1949"),
    ("tl1955", "three-liturgies-of-the-eastern-orthodox-church-tri-meshet-e-kishes-ortodokse-lindore-1955", "Three Liturgies of the Eastern Orthodox Church", 1955, "anglisht", "en", "Tri Meshët e Kishës Orthodhokse · anglisht · 1955"),
    ("hk1936", "hymnore-per-kor-te-perzier-e-editoj-imzot-fan-s-noli-liber-muzikor-ne-shqipe-1936", "Hymnore për Kor të Përzier", 1936, "muzike", "sq", "E editoj Imzot Fan S. Noli · libër muzikor në shqip · 1936"),
    ("eh1951", "eastern-orthodox-hymnal-hymnore-lindore-ortodokse-liber-muzikor-ne-anglishte-1951", "Eastern Orthodox Hymnal", 1951, "muzike", "en", "Compiled by Bishop Fan Stylian Noli · libër muzikor në anglisht · 1951"),
    ("bh1959", "byzantine-hymnal-hymnore-bizantine-liber-muzikor-ne-anglishte-1959", "Byzantine Hymnal", 1959, "muzike", "en", "Fan Stylian Noli · libër muzikor në anglisht · 1959"),
]
# pjesët që i kemi tashmë te Shërbesat (librat e Kishës): nuk dyfishohen, hapet libri ynë
# (libri, titulli i pjesës këtu) → "seksioni|titulli te Shërbesat" (seksioni bosh = çdo seksion)
KOASH = {
    "lu1914": [(r"^Tingell I$", "Nolit|Tingulli 1"), (r"^Tingell II$", "Nolit|Tingulli 2"), (r"^Tingell III$", "Nolit|Tingulli 3"),
               (r"^Tingell IV$", "Nolit|Tingulli 4"), (r"^Tingell Terthor I$", "Nolit|Tingulli Tërthor 1"), (r"^Tingell Terthor II$", "Nolit|Tingulli Tërthor 2"),
               (r"^Tingell i R", "Nolit|Tingulli i Rëndë"), (r"^Tingell Terthor IV$", "Nolit|Tingulli Tërthor 4"),
               (r"^Dergimesor", "Nolit|Dërgimësoret dhe Lavditë Mëngjesore")],
    "pv1914": [(r"Ulokut", "|E Diela III pas Pashkës (E të Paralizuarit)"), (r"Samaritan", "|E Diela IV pas Pashkës (E Samaritanes)")],
}
GROUPS = [
    ("para", "Përkthimet e para", "Boston, 1908–1914 · drejtshkrimi i kohës"),
    ("dyta", "Librat e Peshkopatës së Amerikës", "Boston, 1941–1955 · përkthimet e plota"),
    ("anglisht", "Në anglisht", "Për besimtarët në Amerikë · 1949–1955"),
    ("muzike", "Librat muzikorë", "Hymnoret për kor · 1936–1959"),
]


def get(url, timeout=60):
    for n in range(3):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout).read()
        except Exception:
            if n == 2:
                raise
            time.sleep(2 + 3 * n)


def clean(t):
    t = html.unescape(re.sub(r"<[^>]+>", "", t))
    t = re.sub(r"\(\s*[\d.,]+\s*[MK]B\s*\)", "", t)
    return re.sub(r"\s+", " ", t).replace("’", "'").strip(" ·-")


def parts_of(slug):
    s = get(BASE + slug + "/").decode("utf-8", "replace")
    body = s[s.find("<h1"):]
    full, parts = None, []
    for href, txt in re.findall(r'href="(https?://[^"]+?\.pdf)"[^>]*>(.*?)</a>', body, re.S):
        f = urllib.parse.unquote(href.split("/wp-content/uploads/")[-1])
        t = clean(txt)
        if re.search(r"(_|-)tek\.pdf$", f, re.I) or "[tek]" in t:
            continue          # rishkrim i bërë nga të tjerë: nuk merret
        if re.search(r"(libri|liber) .*(pdf|plot)|në pdf|ne pdf|^libri në pdf", t, re.I) or re.search(r"(_|-)gra\.pdf$", f, re.I):
            full = full or f
            continue
        if any(p["f"] == f for p in parts):
            continue
        parts.append({"t": t[:1].upper() + t[1:], "f": f})
    return full, parts


# librat që kanë vulën e faqes pritëse në çdo faqe: nuk merren fare (kërkesë e autorit, 30.11.2026)
HIQ = {"tv1913", "lk1955", "pb1949", "tl1955", "hk1936", "eh1951", "bh1959"}


def main(download=False):
    try:
        prev = json.load(open(OUT, encoding="utf-8"))
    except Exception:
        prev = {"books": []}
    old = {b["id"]: b for b in prev.get("books", [])}
    books = []
    for bid, slug, t, y, g, lang, sub in BOOKS:
        if bid in HIQ:
            continue
        try:
            full, parts = parts_of(slug)
        except Exception:
            if bid in old:
                books.append(old[bid])
            continue
        if not full and len(parts) == 1:
            full, parts = parts[0]["f"], []
        for p in parts:
            for rx, k in KOASH.get(bid, []):
                if re.search(rx, p["t"]):
                    p["k"] = k
        books.append({"id": bid, "t": t, "y": y, "g": g, "lang": lang, "sub": sub, "full": full, "parts": parts})
        time.sleep(0.4)
    doc = {"updated": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "groups": [{"id": a, "t": b, "s": c} for a, b, c in GROUPS],
           "books": books, "cite": "Botimet e Imzot Fan S. Nolit · Kisha Orthodhokse Shqiptare në Amerikë"}
    json.dump(doc, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    with open(OUT[:-5] + ".js", "w", encoding="utf-8") as f:
        f.write('window.FS_DATA=window.FS_DATA||{};FS_DATA["noli"]=' + json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + ";")
    msg = f"Noli: {len(books)} libra · {sum(len(b['parts']) for b in books)} kapituj"
    if download:
        os.makedirs(SRC, exist_ok=True)
        os.makedirs(WEB, exist_ok=True)
        got = 0
        for b in books:
            for p in b["parts"]:          # të dyfishtat me Shërbesat: as për web, as për OCR
                if p.get("k"):
                    for d in (SRC, WEB):
                        if os.path.exists(os.path.join(d, p["f"])):
                            os.remove(os.path.join(d, p["f"]))
            files = [p["f"] for p in b["parts"] if not p.get("k")] or ([b["full"]] if b["full"] and not b["parts"] else [])
            if b["full"] and b["parts"]:
                files.append(b["full"])          # libri i plotë vetëm për OCR, jo për web
            for f in files:
                dst = os.path.join(SRC, f)
                if not os.path.exists(dst) or os.path.getsize(dst) == 0:
                    try:
                        data = get(UPL + urllib.parse.quote(f), 180)
                    except Exception:
                        continue
                    if not data.startswith(b"%PDF"):
                        continue
                    open(dst, "wb").write(data)
                    got += 1
                    time.sleep(0.3)
                web = os.path.join(WEB, f)
                if f != b["full"] or not b["parts"]:
                    if not os.path.exists(web):
                        shutil.copy2(dst, web)
        msg += f" · {got} PDF të shkarkuara"
    return msg


if __name__ == "__main__":
    print(main("--shkarko" in sys.argv))
