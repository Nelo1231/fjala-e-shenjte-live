# -*- coding: utf-8 -*-
r"""Transmetimet live të shërbesave nga kanali publik YouTube i Radio Ngjallja (@radiongjallja).

Lexon RSS-në zyrtare publike të kanalit (pa API, pa çelës) dhe ruan videot me titullin dhe datën ASHTU SIÇ JANË.
Shërbesat (Mbrëmësorja, Mëngjesorja, Liturgjia, Paraklisi, Vigjilja…) shënohen veçmas, që aplikacioni t'i tregojë
te «Shërbesat live». Dalja: data/transmetimet.json (+ .js). Aplikacioni i luan brenda vetes me lojtësin zyrtar të YouTube."""
import datetime, json, os, re, urllib.request
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "transmetimet.json")
OUT_JS = os.path.join(ROOT, "data", "transmetimet.js")
CHANNEL = "UC-n9jGnbmgnKNGBUsjo_LGA"          # Radio Ngjallja · youtube.com/@radiongjallja
RSS = "https://www.youtube.com/feeds/videos.xml?channel_id=" + CHANNEL
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015", "media": "http://search.yahoo.com/mrss/"}
SERVICE = re.compile(r"shërbes|liturgji|mbrëmësor|mëngjesor|paraklis|vigjil|agripni|akathist|pasdark|drejtpërdrejt|live\b|varrim|përshpirtj|ajazm|shugurim", re.I)
KEEP = 2500                                     # (si më parë: asgjë s'hiqet) sa video mbahen në arkiv (të rejat + të mëparshmet)

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36"
DATE_RX = re.compile(r'"(?:uploadDate|publishDate)":"([^"]+)"|itemprop="uploadDate" content="([^"]+)"')


def watch_date(vid):
    """data e publikimit nga faqja publike e videos (pa API); UTC ISO ose bosh"""
    req = urllib.request.Request("https://www.youtube.com/watch?v=" + vid, headers={"User-Agent": UA, "Accept-Language": "sq,en;q=0.8", "Cookie": "CONSENT=YES+1; SOCS=CAI"})
    try:
        buf = b""
        with urllib.request.urlopen(req, timeout=30) as r:
            while len(buf) < 3000000:
                ch = r.read(65536)
                if not ch:
                    break
                buf += ch
                m = DATE_RX.search(buf.decode("utf-8", "ignore"))
                if m:
                    d = datetime.datetime.fromisoformat(m.group(1) or m.group(2))
                    if d.tzinfo is None:
                        d = d.replace(tzinfo=datetime.timezone.utc)
                    return d.astimezone(datetime.timezone.utc).isoformat(timespec="seconds")
    except Exception:
        pass
    return ""


def live_status(vid):
    """gjendja e transmetimit nga faqja publike e videos: {"live": bool, "start": ISO, "end": ISO} ose None (s'u lexua).
    liveBroadcastDetails: isLiveNow, startTimestamp, endTimestamp (vetëm kur është/ka qenë transmetim live)."""
    req = urllib.request.Request("https://www.youtube.com/watch?v=" + vid, headers={"User-Agent": UA, "Accept-Language": "sq,en;q=0.8", "Cookie": "CONSENT=YES+1; SOCS=CAI"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            h = r.read(3000000).decode("utf-8", "ignore")
    except Exception:
        return None
    i = h.find('"liveBroadcastDetails"')
    if i < 0:
        return {"live": False}
    seg = h[i:i + 600]
    def ts(k):
        m = re.search(r'"' + k + r'":"([^"]+)"', seg)
        if not m:
            return ""
        try:
            d = datetime.datetime.fromisoformat(m.group(1))
            if d.tzinfo is None:
                d = d.replace(tzinfo=datetime.timezone.utc)
            return d.astimezone(datetime.timezone.utc).isoformat(timespec="seconds")
        except ValueError:
            return ""
    out = {"live": bool(re.search(r'"isLiveNow":\s*true', seg)), "start": ts("startTimestamp"), "end": ts("endTimestamp")}
    return out


def refresh_live(videos, hours=12):
    """shërbesat e fundit (ose të caktuara): shkruhet live/start/end/chk që aplikacioni të mos e shfaqë «LIVE» një transmetim të mbaruar.
    Pa gjendje të fresket (s'u lexua) flamuri live NUK ruhet (aplikacioni nxjerr gjendjen nga koha)."""
    now = datetime.datetime.now(datetime.timezone.utc)
    stamp = now.isoformat(timespec="seconds")
    n = 0
    for v in videos:
        for k in ("live", "start", "end", "chk"):
            v.pop(k, None)                       # asnjë flamur i vjetëruar nuk kalon nga një ekzekutim te tjetri
    for v in videos:
        if not v.get("svc") or not v.get("date"):
            continue
        try:
            age = (now - datetime.datetime.fromisoformat(v["date"])).total_seconds() / 3600
        except ValueError:
            continue
        if age > hours:                          # më e vjetër se 12 orë: s'është live
            continue
        st = live_status(v["id"])
        if st is None:
            continue
        v["live"] = bool(st["live"])
        v["chk"] = stamp
        if st.get("start"):
            v["start"] = st["start"]
        if st.get("end"):
            v["end"] = st["end"]
            v["live"] = False
        n += 1
    return n


def fill_dates(videos, limit):
    """vetëm ato pa datë; shërbesat së pari; limit për ekzekutim që të mos ngarkohet YouTube-i"""
    import time
    todo = [v for v in videos if not v.get("date")]
    todo.sort(key=lambda v: not v.get("svc"))
    from concurrent.futures import ThreadPoolExecutor
    def one(v):
        d = watch_date(v["id"])
        time.sleep(0.4)
        return v, d
    n = 0
    with ThreadPoolExecutor(4) as ex:
        for v, d in ex.map(one, todo[:limit]):
            if d:
                v["date"] = d
                n += 1
    return n


def fetch():
    req = urllib.request.Request(RSS, headers={"User-Agent": "FjalaEShenjte-RSS/1.0"})
    root = ET.fromstring(urllib.request.urlopen(req, timeout=30).read())
    out = []
    for e in root.findall("a:entry", NS):
        vid = (e.findtext("yt:videoId", "", NS) or "").strip()
        title = (e.findtext("a:title", "", NS) or "").strip()
        if not vid or not title:
            continue
        out.append({"id": vid, "title": title, "date": (e.findtext("a:published", "", NS) or "").strip(),
                    "svc": bool(SERVICE.search(title))})
    return out


def main(force=False, limit=60):
    try:
        with open(OUT, encoding="utf-8") as f:
            old = json.load(f).get("videos", [])
    except (OSError, ValueError, AttributeError):
        old = []
    try:
        new = fetch()
    except Exception as exc:
        return f"Transmetimet: RSS nuk u lexua ({exc.__class__.__name__}); u ruajt arkivi"
    # gjithë kanali (videot + transmetimet live), një herë në ditë: RSS-ja jep vetëm 15 të fundit
    import yt_kanali
    stamp = os.path.join(ROOT, "data", ".radio_kanali")
    if force or yt_kanali.due(stamp):
        full = yt_kanali.flat(CHANNEL)
        if full:
            yt_kanali.touch(stamp)
            known = {v["id"] for v in new + old}
            old = old + [{"id": x["id"], "title": x["title"], "date": "", "svc": bool(SERVICE.search(x["title"]))}
                         for x in full if x["id"] not in known]
    seen, videos = set(), []
    for v in new + old:                          # të rejat së pari; arkivi i mban edhe ato që dalin nga RSS-ja
        if v.get("id") and v["id"] not in seen:
            seen.add(v["id"])
            videos.append(v)
    for v in videos:
        v["svc"] = bool(SERVICE.search(v.get("title", "")))
    cache_p = os.path.join(ROOT, "data", ".transmetimet_datat.json")      # datat e gjetura ruhen veçmas: rifreskimet e tjera s'i humbasin
    try:
        with open(cache_p, encoding="utf-8") as f:
            cache = json.load(f)
    except (OSError, ValueError):
        cache = {}
    for v in videos:
        if not v.get("date") and cache.get(v["id"]):
            v["date"] = cache[v["id"]]
    fill_dates(videos, limit)
    refresh_live(videos)
    cache.update({v["id"]: v["date"] for v in videos if v.get("date")})
    with open(cache_p, "w", encoding="utf-8") as f:
        json.dump(cache, f, separators=(",", ":"))
    videos.sort(key=lambda v: v.get("date") or "", reverse=True)
    keep = [v for v in videos if v["svc"]] + [v for v in videos if not v["svc"]][:KEEP]   # të gjitha shërbesat + të tjerat e fundit
    keep.sort(key=lambda v: v.get("date") or "", reverse=True)
    doc = {"updated": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
           "channel": CHANNEL, "videos": keep}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    tmp = OUT + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, OUT)
    with open(OUT_JS, "w", encoding="utf-8") as f:
        f.write("window.FS_DATA=window.FS_DATA||{};window.FS_DATA.transmetimet=" + json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + ";\n")
    return f"Transmetimet: {sum(1 for v in keep if v['svc'])} shërbesa · {len(keep)} video"


if __name__ == "__main__":
    import sys
    print(main(force="--force" in sys.argv, limit=int(next((a.split("=")[1] for a in sys.argv if a.startswith("--limit=")), 60))))
