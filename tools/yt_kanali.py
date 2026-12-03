# -*- coding: utf-8 -*-
"""Lista e plotë e videove të një kanali publik YouTube (pa API, pa çelës) me yt-dlp --flat-playlist.
Përdoret nga merr_transmetimet.py (Radio Ngjallja) dhe merr_shkollen.py (Shkolla e Muzikës Bizantine).
Kthen [{"id", "title", "views", "dur"}] sipas radhës së kanalit (të rejat së pari)."""
import datetime, json, os


def flat(channel_id, tabs=("videos", "streams")):
    try:
        import yt_dlp
    except ImportError:
        return []
    out, seen = [], set()
    opts = {"extract_flat": True, "quiet": True, "no_warnings": True, "skip_download": True}
    for tab in tabs:
        try:
            with yt_dlp.YoutubeDL(opts) as ydl:
                info = ydl.extract_info(f"https://www.youtube.com/channel/{channel_id}/{tab}", download=False) or {}
        except Exception:
            continue
        for e in info.get("entries") or []:
            vid, title = e.get("id"), (e.get("title") or "").strip()
            if not vid or not title or vid in seen or title in ("[Private video]", "[Deleted video]"):
                continue
            seen.add(vid)
            out.append({"id": vid, "title": title, "views": int(e.get("view_count") or 0), "dur": int(e.get("duration") or 0)})
    return out


def due(stamp_path, hours=20):
    """lista e plotë rifreskohet një herë në ditë (yt-dlp është i ngadaltë për mijëra video)"""
    try:
        age = datetime.datetime.now().timestamp() - os.path.getmtime(stamp_path)
        return age > hours * 3600
    except OSError:
        return True


def touch(stamp_path):
    with open(stamp_path, "w", encoding="utf-8") as f:
        f.write(datetime.datetime.now().isoformat())


def merge(recent, full, keep):
    """të rejat nga RSS (me datë) + gjithë kanali (pa datë, sipas radhës); pa dyfishime"""
    seen, out = set(), []
    for v in list(recent) + list(full):
        if v.get("id") and v["id"] not in seen:
            seen.add(v["id"])
            out.append(v)
    return out[:keep]


if __name__ == "__main__":
    import sys
    print(json.dumps(flat(sys.argv[1])[:5], ensure_ascii=False, indent=1))
