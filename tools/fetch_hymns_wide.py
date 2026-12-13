# -*- coding: utf-8 -*-
"""Hap 1 i zgjerimit të katalogut të himneve: kërkon (yt-dlp, vetëm metadata publike, pa çelës e pa llogari) për çdo pyetje nga himnet_queries.py
dhe ruan rezultatet e papërpunuara. Filtrimi, verifikimi (oEmbed) dhe bashkimi bëhen te merge_hymns_wide.py.
Përdorimi:  py -I -X utf8 tools/fetch_hymns_wide.py <raw.json> [N=40]"""
import json, os, sys, time
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from himnet_queries import Q   # noqa: E402

OPTS = {"extract_flat": True, "quiet": True, "no_warnings": True, "skip_download": True}


def search(lang, q, n):
    import yt_dlp
    for _ in range(2):
        try:
            with yt_dlp.YoutubeDL(OPTS) as y:
                info = y.extract_info(f"ytsearch{n}:{q}", download=False) or {}
            return [{"id": e.get("id"), "t": (e.get("title") or "").strip(), "ch": e.get("channel") or e.get("uploader") or "", "cid": e.get("channel_id") or "",
                     "s": int(e.get("duration") or 0), "v": int(e.get("view_count") or 0), "l": lang, "q": q} for e in info.get("entries") or [] if e.get("id")]
        except Exception:
            time.sleep(2)
    return []


def crawl(handle_or_id, lang, limit=120):
    import yt_dlp
    url = handle_or_id if handle_or_id.startswith("http") else (f"https://www.youtube.com/{handle_or_id}/videos" if handle_or_id.startswith("@") else f"https://www.youtube.com/channel/{handle_or_id}/videos")
    o = dict(OPTS, playlistend=limit)
    try:
        with yt_dlp.YoutubeDL(o) as y:
            info = y.extract_info(url, download=False) or {}
    except Exception:
        return []
    ch, cid = info.get("channel") or info.get("uploader") or "", info.get("channel_id") or ""
    return [{"id": e.get("id"), "t": (e.get("title") or "").strip(), "ch": ch, "cid": cid, "s": int(e.get("duration") or 0), "v": int(e.get("view_count") or 0), "l": lang, "q": "@crawl"}
            for e in info.get("entries") or [] if e.get("id")]


if __name__ == "__main__":
    out = sys.argv[1]
    n = int(sys.argv[2]) if len(sys.argv) > 2 else 40
    raw = json.load(open(out, encoding="utf-8")) if os.path.exists(out) else {"done": [], "items": []}
    done = set(raw["done"])
    jobs = [(l, q) for l, qs in Q.items() for q in qs if f"{l}|{q}" not in done]
    print(len(jobs), "pyetje")
    with ThreadPoolExecutor(5) as ex:
        for (l, q), res in zip(jobs, ex.map(lambda a: search(a[0], a[1], n), jobs)):
            raw["items"] += res
            raw["done"].append(f"{l}|{q}")
            if len(raw["done"]) % 20 == 0:
                json.dump(raw, open(out, "w", encoding="utf-8"), ensure_ascii=False)
                print(len(raw["done"]), len(raw["items"]), flush=True)
    json.dump(raw, open(out, "w", encoding="utf-8"), ensure_ascii=False)
    print("fund", len(raw["items"]))
