# -*- coding: utf-8 -*-
"""data/himnet_e_mia.txt (shkruhet me dorë në GitHub) → data/himnet_autori.json + .js, që i lexon js/music.js.
Rreshti: gjuha | lidhja e YouTube-it | titulli (opsional)     ·     hiq | lidhja
Titulli dhe kanali merren nga YouTube (oEmbed) kur mungojnë; rreshtat e gabuar anashkalohen dhe raportohen.
Përdorimi: python3 tools/himnet_e_mia.py [rrënja]"""
import json, os, re, sys, unicodedata, urllib.error, urllib.parse, urllib.request

ROOT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT = os.path.join(ROOT, "data", "himnet_e_mia.txt"), os.path.join(ROOT, "data", "himnet_autori.json")
LANG = {"shqip": "sq", "greqisht": "el", "athos": "athos", "arabisht": "ar", "gjeorgjisht": "ka", "rumanisht": "ro", "rusisht": "ru",
        "serbisht": "sr", "maqedonisht": "mk", "bullgarisht": "bg", "anglisht": "en"}
LANG.update({v: v for v in list(LANG.values())})
VID = re.compile(r"(?:youtu\.be/|[?&]v=|/embed/|/shorts/|/live/)([\w-]{11})(?![\w-])|^([\w-]{11})$")


def plain(t):
    return "".join(c for c in unicodedata.normalize("NFD", t.strip().lower()) if not unicodedata.combining(c))


def oembed(vid):
    """(gjendja, titulli, kanali): ok · jo (s'ekziston ose s'lejohet) · ? (YouTube s'u përgjigj)"""
    u = "https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote("https://www.youtube.com/watch?v=" + vid, safe="")
    try:
        with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=15) as r:
            j = json.load(r)
            return "ok", str(j.get("title", "")).strip(), str(j.get("author_name", "")).strip()
    except urllib.error.HTTPError as e:
        return ("jo" if e.code in (400, 401, 403, 404) else "?"), "", ""
    except Exception:
        return "?", "", ""


def main():
    old = {}
    try:
        old = {v["id"]: v for v in json.load(open(OUT, encoding="utf-8")).get("videos", [])}
    except Exception:
        pass
    videos, hiq, bad, seen = [], [], [], set()
    for n, line in enumerate(open(SRC, encoding="utf-8-sig"), 1):
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        parts = [p.strip() for p in line.split("|", 2)]
        m = VID.search(parts[1]) if len(parts) > 1 else None
        vid = (m.group(1) or m.group(2)) if m else ""
        key = plain(parts[0])
        if not vid or (key != "hiq" and key not in LANG):
            bad.append(f"Rreshti {n}: {'gjuha nuk njihet' if vid else 'lidhja nuk njihet'} · {line[:90]}")
            continue
        if key == "hiq":
            hiq.append(vid)
            continue
        if vid in seen:
            continue
        seen.add(vid)
        mine, o = (parts[2] if len(parts) > 2 else ""), old.get(vid)
        if o and (mine or o.get("t")):
            title, ch = mine or o["t"], o.get("c", "")
        else:
            st, title, ch = oembed(vid)
            if st == "jo" or not (mine or title):
                bad.append(f"Rreshti {n}: videoja nuk hapet ose nuk lejohet jashtë YouTube-it · {line[:90]}")
                continue
            title = mine or title
        videos.append({"id": vid, "t": title[:200], "l": LANG[key], "b": 1, **({"c": ch} if ch else {})})
    d = {"videos": videos, "hiq": sorted(set(hiq))}
    open(OUT, "w", encoding="utf-8", newline="\n").write(json.dumps(d, ensure_ascii=False, indent=1) + "\n")
    open(OUT[:-2], "w", encoding="utf-8", newline="\n").write('window.FS_DATA=window.FS_DATA||{};FS_DATA["himnet_autori"]=' + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + ";\n")
    msg = [f"Himnet e mia: {len(videos)} himne · {len(d['hiq'])} të hequra"] + bad
    print("\n".join(msg))
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write("\n\n".join(msg) + "\n")


if __name__ == "__main__":
    main()
