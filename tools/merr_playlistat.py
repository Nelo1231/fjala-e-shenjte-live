# -*- coding: utf-8 -*-
r"""Playlistat publike të YouTube të Radio Ngjallja dhe të Shkollës së Muzikës Bizantine, me videot e tyre.

Lexon me yt_dlp (flat, pa çelës). Titujt mbahen ashtu siç janë në YouTube; renditja e playlistave dhe e videove ruhet.
Dalja: data/playlistat.json (+ .js). Rifreskohet një herë në ditë; `--force` e anashkalon kontrollin."""
import datetime, json, os, sys, time
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "playlistat.json")
OUT_JS = os.path.join(ROOT, "data", "playlistat.js")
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


def main(force=False):
    force = force or "--force" in sys.argv
    if not force and os.path.exists(OUT) and time.time() - os.path.getmtime(OUT) < MAX_AGE:
        return "Playlistat: të freskëta (më pak se 20 orë); u anashkalua"
    try:
        import yt_dlp  # noqa: F401
    except ImportError:
        return "Playlistat: yt_dlp mungon; u ruajt arkivi"
    chans = []
    for cid_, name, uc in CHANNELS:
        pls = channel(uc)
        chans.append({"id": cid_, "name": name, "channel": uc, "playlists": pls})
    if not any(c["playlists"] for c in chans):
        return "Playlistat: asgjë nuk u lexua; u ruajt arkivi"
    doc = {"updated": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"), "channels": chans}
    body = json.dumps(doc, ensure_ascii=False, separators=(",", ":"))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    for path, text in ((OUT, body), (OUT_JS, "window.FS_DATA=window.FS_DATA||{};window.FS_DATA.playlistat=" + body + ";\n")):
        tmp = path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            f.write(text)
        os.replace(tmp, path)
    nv = sum(p["count"] for c in chans for p in c["playlists"])
    return "Playlistat: " + " · ".join(f"{c['id']} {len(c['playlists'])}" for c in chans) + f" · {nv} video"


if __name__ == "__main__":
    print(main())
