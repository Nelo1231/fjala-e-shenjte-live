# -*- coding: utf-8 -*-
r"""Playlistat publike të YouTube të Radio Ngjallja dhe të Shkollës së Muzikës Bizantine (+ data/shkolla_video.json: gjithë videot e dy kanaleve të Shkollës), me videot e tyre.

Lexon me yt_dlp (flat, pa çelës). Titujt mbahen ashtu siç janë në YouTube; renditja e playlistave dhe e videove ruhet.
Dalja: data/playlistat.json (+ .js). Rifreskohet një herë në ditë; `--force` e anashkalon kontrollin."""
import datetime, json, os, sys, time
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "playlistat.json")
OUT_JS = os.path.join(ROOT, "data", "playlistat.js")
SV = os.path.join(ROOT, "data", "shkolla_video.json")      # faqja #/shkolla: gjithë videot e kanaleve të Shkollës, sipas playlistave të YouTube
SV_JS = os.path.join(ROOT, "data", "shkolla_video.js")
SCHOOL = [("muzika", "Shkolla e Muzikës Bizantine", "UCEVPn4AZKMLP4jzSNBB5VAA"),
          ("kori", "Kori bizantin «Shën Joan Kukuzeli»", "UC57U8o2eBLgiDdWq40vKcsQ")]
CHANNELS = [("radio", "Radio Ngjallja", "UC-n9jGnbmgnKNGBUsjo_LGA"),
            ("shkolla", "Shkolla e Muzikës Bizantine", "UC57U8o2eBLgiDdWq40vKcsQ")]
HIDDEN = ("[Private video]", "[Deleted video]")
MAX_AGE = 20 * 3600
OPTS = {"extract_flat": True, "quiet": True, "no_warnings": True, "skip_download": True}


def extract(url):
    import yt_dlp
    for _ in range(3):                           # provo sërish nëse rrjeti luhatet
        try:
            with yt_dlp.YoutubeDL(OPTS) as ydl:
                return ydl.extract_info(url, download=False)
        except Exception:
            time.sleep(2)
    return None


def playlist(pid):
    info = extract("https://www.youtube.com/playlist?list=" + pid)
    if not info:
        return None
    vids = []
    for e in info.get("entries") or []:
        if not e or not e.get("id"):
            continue
        t = (e.get("title") or "").strip()
        if not t or t in HIDDEN:
            continue
        d = e.get("duration")
        vids.append({"id": e["id"], "title": t, "dur": int(d) if d else 0})
    return vids


def channel(cid):
    info = extract(f"https://www.youtube.com/channel/{cid}/playlists")
    heads = []
    for e in (info or {}).get("entries") or []:
        if e and e.get("id") and e.get("title"):
            heads.append((e["id"], e["title"]))
    with ThreadPoolExecutor(6) as ex:
        res = list(ex.map(lambda h: playlist(h[0]), heads))
    out = []
    for (pid, title), vids in zip(heads, res):
        if vids:
            out.append({"id": pid, "title": title, "count": len(vids), "videos": vids})
    return out


def uploads(cid):
    """Gjithë videot e kanalit (videot, shorts, live të përfunduara), të rejat së pari; None kur nuk u lexua"""
    out, seen, ok = [], set(), False
    for tab in ("videos", "shorts", "streams"):
        info = extract(f"https://www.youtube.com/channel/{cid}/{tab}")
        if not info:
            if tab == "videos":
                return None
            continue
        ok = True
        for e in info.get("entries") or []:
            t = ((e or {}).get("title") or "").strip()
            if not e or not e.get("id") or e["id"] in seen or not t or t in HIDDEN:
                continue
            seen.add(e["id"])
            d = e.get("duration")
            out.append({"id": e["id"], "title": t, "dur": int(d) if d else 0})
    return out if ok else None


def school_rss(doc):
    """Pa yt_dlp (GitHub Actions): arkivi mbetet, të rejat e RSS-së së kanalit që s'janë në asnjë playlistë futen te «Pa playlistë»;
    të rejat e RSS-së së një playliste futen në fund të saj (radha e saktë vjen kur yt_dlp lexon sërish)."""
    import urllib.request, xml.etree.ElementTree as ET
    ns = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}

    def feed(q):
        try:
            req = urllib.request.Request("https://www.youtube.com/feeds/videos.xml?" + q, headers={"User-Agent": "Mozilla/5.0"})
            root = ET.fromstring(urllib.request.urlopen(req, timeout=30).read())
            return [{"id": e.findtext("yt:videoId", "", ns), "title": (e.findtext("a:title", "", ns) or "").strip(), "dur": 0} for e in root.findall("a:entry", ns)]
        except Exception:
            return []
    n = 0
    for c in doc.get("channels", []):
        have = {v["id"] for p in c["playlists"] for v in p["videos"]} | {v["id"] for v in c["rest"]}
        for p in c["playlists"]:
            for v in feed("playlist_id=" + p["id"]):
                if v["id"] and v["title"] and v["id"] not in have:
                    p["videos"].append(v); have.add(v["id"]); p["count"] = len(p["videos"]); n += 1
        fresh = [v for v in feed("channel_id=" + c["channel"]) if v["id"] and v["title"] and v["id"] not in have]
        c["rest"] = fresh + c["rest"]; n += len(fresh)
    return n


def school(force=False):
    """data/shkolla_video.json: për çdo kanal të Shkollës (Shkolla e Muzikës Bizantine, Kori bizantin) playlistat e YouTube me radhën e tyre
    dhe «rest» = videot e kanalit që s'janë në asnjë playlistë. Nuk zëvendëson arkivin me më pak se 85% të tij."""
    old = {}
    if os.path.exists(SV):
        try:
            old = json.load(open(SV, encoding="utf-8"))
        except Exception:
            old = {}
    try:
        import yt_dlp  # noqa: F401
        have_dlp = True
    except ImportError:
        have_dlp = False
    stamp = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")
    if not have_dlp:
        if not old.get("channels"):
            return "Shkolla · video: pa yt_dlp dhe pa arkiv"
        n = school_rss(old)
        old["updated"] = stamp
        doc = old
        msg = f"Shkolla · video: pa yt_dlp; {n} të reja nga RSS"
    else:
        if not force and old.get("deep") and time.time() - os.path.getmtime(SV) < MAX_AGE:
            return "Shkolla · video: të freskëta; u anashkalua"
        chans = []
        for cid_, name, uc in SCHOOL:
            pls = channel(uc)
            up = uploads(uc)
            if up is None:
                return f"Shkolla · video: kanali {cid_} nuk u lexua; u ruajt arkivi"
            inpl = {v["id"] for p in pls for v in p["videos"]}
            chans.append({"id": cid_, "name": name, "channel": uc, "playlists": pls, "rest": [v for v in up if v["id"] not in inpl]})
        doc = {"updated": stamp, "deep": stamp, "channels": chans}
        msg = "Shkolla · video"
        oc = {c["id"]: c for c in old.get("channels", [])}
        for c in chans:
            o = oc.get(c["id"])
            if o and sum(p["count"] for p in c["playlists"]) + len(c["rest"]) < 0.85 * (sum(p["count"] for p in o["playlists"]) + len(o["rest"])):
                return f"Shkolla · video: {c['id']} u pakësua shumë; u ruajt arkivi"
    body = json.dumps(doc, ensure_ascii=False, separators=(",", ":"))
    for path, text in ((SV, body), (SV_JS, "window.FS_DATA=window.FS_DATA||{};window.FS_DATA.shkolla_video=" + body + ";\n")):
        tmp = path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            f.write(text)
        os.replace(tmp, path)
    return msg + " · " + " · ".join(f"{c['id']} {len(c['playlists'])} playlista, {sum(p['count'] for p in c['playlists'])} video, {len(c['rest'])} pa playlistë" for c in doc["channels"])


def main(force=False):
    force = force or "--force" in sys.argv
    sv = ""
    try:
        sv = school(force) + " | "
    except Exception as exc:
        sv = f"Shkolla · video: GABIM ({exc.__class__.__name__}) | "
    if not force and os.path.exists(OUT) and time.time() - os.path.getmtime(OUT) < MAX_AGE:
        return sv + "Playlistat: të freskëta (më pak se 20 orë); u anashkalua"
    try:
        import yt_dlp  # noqa: F401
    except ImportError:
        return sv + "Playlistat: yt_dlp mungon; u ruajt arkivi"
    chans = []
    for cid_, name, uc in CHANNELS:
        pls = channel(uc)
        chans.append({"id": cid_, "name": name, "channel": uc, "playlists": pls})
    if not any(c["playlists"] for c in chans):
        return sv + "Playlistat: asgjë nuk u lexua; u ruajt arkivi"
    doc = {"updated": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"), "channels": chans}
    body = json.dumps(doc, ensure_ascii=False, separators=(",", ":"))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    for path, text in ((OUT, body), (OUT_JS, "window.FS_DATA=window.FS_DATA||{};window.FS_DATA.playlistat=" + body + ";\n")):
        tmp = path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            f.write(text)
        os.replace(tmp, path)
    nv = sum(p["count"] for c in chans for p in c["playlists"])
    return sv + "Playlistat: " + " · ".join(f"{c['id']} {len(c['playlists'])}" for c in chans) + f" · {nv} video"


if __name__ == "__main__":
    print(main())
