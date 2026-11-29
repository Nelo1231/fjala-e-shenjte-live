# -*- coding: utf-8 -*-
r"""Postimet e Facebook-ut të Shkollës së Artit Psaltik (shkollaeartitpsaltik.al), me Apify."""
import datetime, hashlib, io, json, os, time, urllib.parse, urllib.request

FB_URL = "https://www.facebook.com/shkollaeartitpsaltik.al"
APIFY_TOKEN = __import__("os").environ.get("APIFY_TOKEN", "")
SINCE = datetime.datetime(2026, 1, 1)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "img", "shkolla")
UA = "Mozilla/5.0 (FjalaEShenjte)"


def _webp(raw, dst):
    from PIL import Image, ImageOps
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
    im.thumbnail((1440, 1440))
    q = 82
    while True:
        im.save(dst, "WEBP", quality=q, method=6)
        if os.path.getsize(dst) < 380_000 or q <= 50:
            break
        q -= 8


def _save(url, rel):
    dst = os.path.join(ROOT, rel.replace("/", os.sep))
    if not os.path.exists(dst):
        raw = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=40).read()
        _webp(raw, dst)
        time.sleep(0.3)
    return rel


def _split(cap):
    import re
    lines = [l.strip() for l in (cap or "").splitlines() if l.strip()]
    if not lines:
        return "", ""
    first = lines[0]
    # citat ose vjershë: rreshti i parë hap thonjëza pa i mbyllur, ose rreshti tjetër vijon me shkronjë të vogël.
    # Atëherë teksti mbetet i plotë dhe titull bëhet autori i citatit (rreshti i fundit i shkurtër), kurrë një varg i prerë.
    opens = first[:1] in "\"“„«'" and not re.search(r"[\"”»]", first[1:])
    cont = len(lines) > 1 and lines[1][:1].islower()
    if cont and not opens:
        # fjalia e parë vazhdon në rreshtat pasues: titulli është e gjithë fjalia (deri te pika), jo gjysma e saj
        k, t = 0, first
        while k + 1 < len(lines) and not re.search(r"[.!?…]$", t) and len(t) + len(lines[k + 1]) < 120:
            k += 1; t += " " + lines[k]
        if re.search(r"[.!?…]$", t):
            return t, chr(10).join(lines[k + 1:])
    if opens or cont:
        body = list(lines)
        title = ""
        if len(body) > 2 and len(body[-1]) <= 60 and not re.search(r"[.,;:!?…\"”»]$", body[-1]):
            title = body.pop()
        txt = "\n".join(body)
        txt = re.sub(r"^[\"“„]", "«", txt)
        txt = re.sub(r"[\"”]$", "»", txt)
        return (title or re.sub(r"^[\"“„«]", "", first) + " …"), txt
    if len(first) > 110:                                    # rreshti i parë shumë i gjatë → titull deri te fjalia e parë
        m = re.match(r"(.{20,110}?[.!?»])\s", first)
        if m:
            return m.group(1), "\n".join([first[len(m.group(1)):].strip()] + lines[1:]).strip()
    return first, "\n".join(lines[1:])


def _parse_time(it):
    t = it.get("time")
    if isinstance(t, str) and t:
        try:
            return datetime.datetime.fromisoformat(t.replace("Z", "+00:00")).astimezone().replace(tzinfo=None)
        except Exception:
            pass
    ts = it.get("timestamp")
    if isinstance(ts, (int, float)) and ts > 0:
        return datetime.datetime.fromtimestamp(ts)
    return None


def _extract_imgs(it):
    urls = []
    for m in (it.get("media") or []):
        if not isinstance(m, dict):
            continue
        u = (
            (m.get("photo_image") or {}).get("uri")
            or (m.get("image") or {}).get("uri")
            or m.get("thumbnail")
        )
        if u and u not in urls:
            urls.append(u)
    return urls


YT_RX = __import__("re").compile(r"(?:youtube\.com/(?:watch\?(?:.*&)?v=|shorts/|live/|embed/)|youtu\.be/)([A-Za-z0-9_-]{11})")


def _yt_id(it):
    """Postimi që ndan një video YouTube: id-ja e videos (nga lidhja e ndarë, media ose teksti)."""
    bag = [it.get("link"), it.get("text"), json.dumps(it.get("media") or [], ensure_ascii=False)]
    for b in bag:
        m = YT_RX.search(urllib.parse.unquote(str(b or "")))
        if m:
            return m.group(1)
    return ""


def _shared_link(it):
    """Postim që është vetëm pamja e një lidhjeje (jo foto e vërtetë e shkollës)."""
    for m in (it.get("media") or []):
        if isinstance(m, dict) and not (m.get("photo_image") or "photo" in str(m.get("__typename", "")).lower()):
            return True
    return bool(it.get("link")) and not any(isinstance(m, dict) and m.get("photo_image") for m in (it.get("media") or []))


def fetch(known_links=(), oldest_known="", newest="", known_ids=()):
    os.makedirs(IMG, exist_ok=True)
    limit = 20 if not known_links else 8
    url = f"https://api.apify.com/v2/acts/apify~facebook-posts-scraper/run-sync-get-dataset-items?token={APIFY_TOKEN}"
    payload = json.dumps({
        "startUrls": [{"url": FB_URL}],
        "resultsLimit": limit,
        # Apify paguhet për postim: merren vetëm postimet pas të fundit që kemi
        # deri në orë (UTC; 2 orë mbrapa për ndryshimin e orës), jo gjithë ditën: postimet e njohura nuk paguhen sërish
        **({"onlyPostsNewerThan": (datetime.datetime.fromisoformat(newest[:19]) - datetime.timedelta(hours=2)).strftime("%Y-%m-%dT%H:%M:%S")} if newest else {}),
    }).encode("utf-8")

    req = urllib.request.Request(url, data=payload, headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=180) as resp:
        items = json.loads(resp.read().decode("utf-8"))

    known, ids, posts = set(known_links), set(known_ids), []
    for it in items:
        when = _parse_time(it)
        link = it.get("url") or it.get("topLevelUrl") or ""
        if not when or not link or when < SINCE or link in known:
            continue

        pid = str(it.get("postId") or hashlib.md5(link.encode("utf-8")).hexdigest()[:12])
        if "fb_" + pid in ids:
            continue
        ids.add("fb_" + pid)
        yt = _yt_id(it)
        if not yt and not (it.get("text") or "").strip() and _shared_link(it):
            continue                                          # vetëm pamja e një lidhjeje, pa tekst: s'është postim i vërtetë
        urls = [f"https://i.ytimg.com/vi/{yt}/maxresdefault.jpg", f"https://i.ytimg.com/vi/{yt}/mqdefault.jpg"] if yt else _extract_imgs(it)
        imgs = []
        for k, u in enumerate(urls[:20]):
            try:
                imgs.append(_save(u, f"img/shkolla/fb_{pid}_{k}.webp"))
                if yt:
                    break                                     # kopertina e videos (pa shirita të zinj)
            except Exception:
                pass

        t, body = _split(it.get("text") or "")
        is_video = bool(it.get("isVideo") or any(
            isinstance(m, dict) and "video" in str(m.get("__typename", "")).lower()
            for m in (it.get("media") or [])
        ))
        posts.append({
            "id": "fb_" + pid,
            "title": t,
            "text": body,
            "date": when.isoformat(timespec="seconds"),
            "link": link,
            "img": imgs[0] if imgs else "",
            "imgs": imgs,
            "video": is_video or bool(yt),
            **({"yt": yt} if yt else {}),
            "src": "Facebook · Shkolla"
        })

    return posts, None


if __name__ == "__main__":
    ps, sts = fetch()
    print(len(ps), "postime nga Facebook")
    for x in ps[:5]:
        print(" ", x["date"][:10], x["title"][:70], len(x["imgs"]), "foto")
