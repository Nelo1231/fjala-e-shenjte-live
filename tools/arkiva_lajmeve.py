# -*- coding: utf-8 -*-
"""Arkiva e lajmeve: çdo lajm që ka kaluar nga sinkronizimi ruhet përgjithmonë sipas muajit.

data/lajmet_arkiv/index.json      {updated, months: [{m, n}]}
data/lajmet_arkiv/2026-12.json    listë e lehtë për kërkim: titulli, përmbledhja, data, burimi, lidhja, fotoja
data/lajmet_arkiv/2026-12-t.json  tekstet dhe fotot e plota {id: {...}} (lexohen vetëm kur hapet lajmi)

data/lajmet_tani.json (+ .js)     lajmet e 72 orëve të fundit me tekst, dhe videot e fundit të mitropolive: nga këtu i merr Kreu,
                                  që asnjë lajm i arkivës të mos mungojë atje (24 orë te Kreu, pastaj vetëm te arkiva)

Asgjë nuk fshihet: lajmi që del nga data/lajme_bota.json mbetet këtu. Nis vetë te cloud/sinkronizo.py.
"""
import datetime, glob, hashlib, json, os, re, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
OUT = os.path.join(DATA, "lajmet_arkiv")
LIGHT = ("title", "ex", "date", "link", "img", "src", "src_id", "grp", "g", "lang", "cat")
FULL = ("text", "sum", "summary", "imgs", "video", "cap", "title_orig", "tr", "source")


def read(path, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


def key(link):
    u = re.sub(r"^https?://(www\.)?", "", link.strip()).rstrip("/")
    u = u if "facebook.com" in u else re.sub(r"[?#].*$", "", u)
    return hashlib.sha1(u.lower().encode("utf-8")).hexdigest()[:12]


def sources(DATA=DATA):
    """Çdo lajm që ka aplikacioni tani, me burimin e vet."""
    bota = read(os.path.join(DATA, "lajme_bota.json"), {})
    for n in bota.get("items", []) if isinstance(bota, dict) else bota:
        yield n, {}
    mitro = read(os.path.join(DATA, "mitropolite.json"), {})
    for n in mitro.get("koash", []):
        yield n, {}
    for g in mitro.get("groups", []):
        for n in g.get("items", []):
            yield n, {"g": g.get("id", ""), "grp": n.get("grp") or "mitro"}
    for n in read(os.path.join(DATA, "vatikan.json"), {}).get("items", []):
        yield n, {}
    for n in read(os.path.join(DATA, "shkolla.json"), {}).get("posts", []):
        yield n, {"g": "shkolla", "grp": "shkolla", "src": "shkolla"}
    for f in sorted(glob.glob(os.path.join(DATA, "gazeta", "20*.json"))):
        for n in read(f, {}).get("items", []):
            yield n, {}


def write(path, obj):
    text = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    old = open(path, encoding="utf-8").read() if os.path.exists(path) else None
    if old == text:
        return False
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)
    os.replace(tmp, path)
    return True


def moment(s):
    """Koha e një date ISO; pa zonë = ora e Shqipërisë; vetëm data = fundi i asaj dite."""
    s = str(s)
    if len(s) == 10 or "T00:00:00" in s:
        s = s[:10] + "T23:59:00"
    d = datetime.datetime.fromisoformat(s.replace("Z", "+00:00"))
    if d.tzinfo is None:
        try:
            from zoneinfo import ZoneInfo
            d = d.replace(tzinfo=ZoneInfo("Europe/Tirane"))
        except Exception:
            d = d.replace(tzinfo=datetime.timezone(datetime.timedelta(hours=1)))
    return d


def is_video(n):
    return bool(n.get("video")) or bool(re.search(r"facebook\.com/.*(/videos/|/reel/|/watch/?\?v=)|facebook\.com/(reel|watch)/", n.get("link", "")))


def embeds(url):
    """Raporti gjerësi/lartësi (p.sh. 1.778) = Facebook e lejon videon brenda aplikacionit, 0 = jo, None = s'u mor vesh (provohet herën tjetër)."""
    req = urllib.request.Request("https://www.facebook.com/plugins/video.php?show_text=false&href=" + urllib.parse.quote(url, safe=""),
                                 headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140 Safari/537.36", "Accept-Language": "en"})
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            page = r.read().decode("utf-8", "replace")
    except OSError:
        return None
    if re.search(r"hd_src|sd_src|playable_url|\.mp4", page):
        m = re.search(r'aspect_ratio\\?"?:([\d.]+)', page)
        return round(float(m.group(1)), 3) if m and float(m.group(1)) > 0 else 1.778
    return 0 if "embedded" in page or "Unavailable" in page else None


def tani(months):
    """Lista e shkurtër për Kreun."""
    now = datetime.datetime.now(datetime.timezone.utc)
    since, items, videos = now - datetime.timedelta(hours=72), [], []
    for m in sorted(months, reverse=True)[:3]:
        light, full = months[m]
        for k, n in light.items():
            if n.get("lang", "sq") != "sq":
                continue
            row = {**n, **full.get(k, {})}
            try:
                fresh = max(moment(n["date"]), moment(n.get("a") or n["date"])) >= since
            except ValueError:
                continue
            if fresh:
                items.append(row)
            if "facebook.com" in n["link"] and is_video(row):
                videos.append({a: row[a] for a in ("id", "title", "ex", "date", "link", "img", "src", "g", "lang", "video") if row.get(a)})
    by = lambda x: (x["date"], x["id"])
    items.sort(key=by, reverse=True)
    videos.sort(key=by, reverse=True)
    path = os.path.join(DATA, "lajmet_tani.json")
    old, t0 = read(path, {}), time.time()
    known = {v["id"]: v["emb"] for v in old.get("videos", []) if "emb" in v and v["emb"] != 1}
    for v in videos[:80]:
        e = known.get(v["id"])
        if e is None and time.time() - t0 < 60:
            e = embeds(v["video"] if str(v.get("video", "")).startswith("http") else v["link"])
        if e is not None:
            v["emb"] = e
    if old.get("items") == items and old.get("videos") == videos[:80]:
        return 0
    doc = {"updated": now.isoformat(timespec="seconds"), "items": items, "videos": videos[:80]}
    write(path, doc)
    text = json.dumps(doc, ensure_ascii=False, separators=(",", ":"))
    with open(path[:-5] + ".js", "w", encoding="utf-8", newline="\n") as f:
        f.write('window.FS_DATA=window.FS_DATA||{};window.FS_DATA["lajmet_tani"]=' + text + ";")
    return len(items)


def main(folders=()):
    os.makedirs(OUT, exist_ok=True)
    months, where = {}, {}
    for f in glob.glob(os.path.join(OUT, "20??-??.json")):
        m = os.path.basename(f)[:7]
        with open(f, encoding="utf-8") as h:          # muaji i palexueshëm ndal punën: arkiva nuk mbishkruhet kurrë bosh
            light = json.load(h)["items"]
        with open(os.path.join(OUT, m + "-t.json"), encoding="utf-8") as h:
            full = json.load(h)
        months[m] = ({n["id"]: n for n in light}, full)
        for n in light:
            where[n["id"]] = m
    before, old_keys = len(where), set(where)
    now = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")
    seen = set()
    for n, extra in (x for d in (DATA, *folders) for x in sources(d)):
        link, date, title = str(n.get("link") or ""), str(n.get("date") or ""), str(n.get("title") or "").strip()
        if not title or not link.startswith("http") or not re.match(r"20\d\d-\d\d-\d\d", date):
            continue
        k = key(link)
        if k in seen:                                  # i njëjti lajm në dy lista: mbetet burimi i parë, mitropolia shtohet
            if extra.get("g") and not months[where[k]][0][k].get("g"):
                months[where[k]][0][k]["g"] = extra["g"]
            continue
        seen.add(k)
        m = where.get(k) or date[:7]
        where[k] = m
        light, full = months.setdefault(m, ({}, {}))
        row = {**n, **{a: b for a, b in extra.items() if b}}
        row["ex"] = str(n.get("ex") or n.get("summary") or n.get("text") or "")[:280]
        new = {} if k in old_keys or not before else {"a": now}   # a = kur e pa sinkronizimi për herë të parë
        light[k] = {**light.get(k, {}), **new, "id": k, **{a: row[a] for a in LIGHT if row.get(a)}}
        body = {a: n[a] for a in FULL if n.get(a) and not (a == "imgs" and len(n[a]) < 2)}
        if body:
            full[k] = {**full.get(k, {}), **body}
    if len(where) < before:
        raise RuntimeError("Arkiva nuk mund të pakësohet")
    changed = 0
    for m, (light, full) in months.items():
        items = sorted(light.values(), key=lambda x: (x["date"], x["id"]), reverse=True)
        changed += write(os.path.join(OUT, m + ".json"), {"m": m, "items": items})
        changed += write(os.path.join(OUT, m + "-t.json"), {k: full[k] for k in sorted(full)})
    if changed or not os.path.exists(os.path.join(OUT, "index.json")):
        write(os.path.join(OUT, "index.json"), {
            "updated": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
            "months": [{"m": m, "n": len(months[m][0])} for m in sorted(months, reverse=True)]})
    n_tani = tani(months)
    if n_tani:
        print(f"Kreu: {n_tani} lajme në 72 orët e fundit")
    print(f"Arkiva e lajmeve: {len(where)} lajme, {len(months)} muaj, {len(where) - before} të reja")


if __name__ == "__main__":
    main()
