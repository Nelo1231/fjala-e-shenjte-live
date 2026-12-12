"""Katalogu i himneve (vetëm himne, pa biseda) nga listat publike të kanaleve të muzikës bizantine → data/himnet.json

Kanali shqip i ka himnet të ndara në lista: Krishtlindja, Triodi, Java e Madhe, Pashka, Tetëtingullshi (sipas tingujve)…
Për çdo video ruhen: id, titulli, gjuha, periudha liturgjike dhe tingulli (1–8).
Përdoren vetëm faqe publike (faqja e listave të kanalit, faqja e çdo liste, RSS zyrtare).
Përdorimi: py -I tools/fetch_hymns.py
"""
import json
import os
import re
import time
import urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36"
CHANNELS = {"sq": "UC57U8o2eBLgiDdWq40vKcsQ", "el": "UCfx05UlsQinI-5ht45eaCZQ", "en": "UCpm-QdjTFA455sPHHIwEidg"}


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "en"})
    return urllib.request.urlopen(req, timeout=60).read().decode("utf-8", "replace")


def initial_data(html):
    i = html.find("ytInitialData")
    if i < 0:
        return {}
    j = html.find("{", i)
    depth, k, ins, esc = 0, j, False, False
    while k < len(html):
        c = html[k]
        if ins:
            if esc: esc = False
            elif c == "\\": esc = True
            elif c == '"': ins = False
        else:
            if c == '"': ins = True
            elif c == "{": depth += 1
            elif c == "}":
                depth -= 1
                if depth == 0:
                    return json.loads(html[j:k + 1])
        k += 1
    return {}


def walk(o, key):
    if isinstance(o, dict):
        for k, v in o.items():
            if k == key:
                yield v
            yield from walk(v, key)
    elif isinstance(o, list):
        for v in o:
            yield from walk(v, key)


def runs(x):
    if not isinstance(x, dict):
        return ""
    return x.get("simpleText") or x.get("content") or "".join(r.get("text", "") for r in x.get("runs", []))


def playlists_of(channel):
    d = initial_data(get(f"https://www.youtube.com/channel/{channel}/playlists"))
    out = {}
    for vm in walk(d, "lockupViewModel"):
        pid = vm.get("contentId", "")
        t = runs(((vm.get("metadata") or {}).get("lockupMetadataViewModel") or {}).get("title"))
        if pid.startswith("PL") and t:
            out[pid] = t
    for r in walk(d, "gridPlaylistRenderer"):
        out[r["playlistId"]] = runs(r.get("title"))
    return out


def videos_in(pid):
    d = initial_data(get(f"https://www.youtube.com/playlist?list={pid}"))
    out = []
    for r in walk(d, "playlistVideoRenderer"):
        out.append((r["videoId"], runs(r.get("title"))))
    for vm in walk(d, "lockupViewModel"):
        vid = vm.get("contentId", "")
        t = runs(((vm.get("metadata") or {}).get("lockupMetadataViewModel") or {}).get("title"))
        if len(vid) == 11 and t:
            out.append((vid, t))
    return out


NOT_HYMN = re.compile(r"intervist|bised|predikim|fjalim|mesazh|dokumentar|konferenc|kumtes|lajm|reportazh|podcast|talk|interview|lecture|homily|sermon|"
                      r"συνέντευξη|ομιλία|κήρυγμα|ντοκιμαντέρ|trailer|teaser|promo|live stream|ζωντανή ροή|εκπομπή|ενημέρωση|επιστημονικ|ομιλίες|μαθήματα|έρευνα|ο ερευνητής|ο δάσκαλος", re.I)
PERIODS = [
    ("krishtlindje", r"krishtlind|lindja e krisht|christmas|nativity|χριστούγ|γέννησ|κάλαντ|ქრისტეშობ|საშობაო|შობის|შობამან|ალილო|ميلاد"),
    ("theofania", r"theofan|pagëzim|theophany|epiphany|θεοφάν|φώτων|ნათლისღებ|იორდანეს|الظهور الإلهي|الغطاس"),
    ("javaemadhe", r"java e madhe|javës së madhe|epitaf|holy week|μεγάλη εβδομάδα|μεγάλης εβδομάδας|επιτάφ|εγκώμια|νυμφίος|ვნების კვირ|დიდი პარასკევ|ხორცითა მიიძინე|შვენიერმან იოსებ|الجمعة العظيمة|الأسبوع العظيم|الآلام"),
    ("pashka", r"pashk|pesëdhjetor|krishti u ngjall|pascha|easter|christ is risen|πάσχα|χριστός ανέστη|πεντηκοσταρ|აღდგომ|ქრისტე აღს?დგა|المسيح قام|القيامة"),
    ("triodi", r"triod|kreshm|parashenjtëruar|τριώδ|σαρακοστ|προηγιασμέν|great lent|დიდმარხვ|მონანიების|penitential|الصوم الكبير"),
]
TONES = [
    (5, r"tërthor\w*\.?\s*(i\s*)?(1|i)\b|tërth\.?\s*(i|1)\b|plagal (of the )?(1|first)|πλ\.?\s*(του\s*)?α|πλάγιος (του )?α"),
    (6, r"tërthor\w*\.?\s*(i\s*)?(2|ii)\b|tërth\.?\s*(ii|2)\b|plagal (of the )?(2|second)|πλ\.?\s*(του\s*)?β|πλάγιος (του )?β"),
    (8, r"tërthor\w*\.?\s*(i\s*)?(4|iv)\b|tërth\.?\s*(iv|4)\b|plagal (of the )?(4|fourth)|πλ\.?\s*(του\s*)?δ|πλάγιος (του )?δ"),
    (7, r"\bi rëndë|ting\.?\s*r\b|\brëndë\b|grave|βαρύς|βαρέως"),
    (1, r"ting\w*\.?\s*(i|1)\b|tingulli i parë|tone (1|one|i)\b|first tone|ήχος α|ήχου α"),
    (2, r"ting\w*\.?\s*(ii|2)\b|tingulli i dytë|tone (2|two|ii)\b|second tone|ήχος β|ήχου β"),
    (3, r"ting\w*\.?\s*(iii|3)\b|tingulli i tretë|tone (3|three|iii)\b|third tone|ήχος γ|ήχου γ"),
    (4, r"ting\w*\.?\s*(iv|4)\b|tingulli i katërt|tone (4|four|iv)\b|fourth tone|ήχος δ|ήχου δ"),
]


KA_TONE = {"ა": 1, "ბ": 2, "გ": 3, "დ": 4, "ე": 5, "ვ": 6, "ზ": 7, "თ": 8, "i": 1, "ii": 2, "iii": 3, "iv": 4, "v": 5, "vi": 6, "vii": 7, "viii": 8}


def classify(text):
    low = text.lower()
    period = next((p for p, rx in PERIODS if re.search(rx, low)), None)
    if period == "krishtlindje" and re.search(r"θεοτόκ|theotokos|hyjlind|virgin mary|γενέσιον", low):
        period = None   # Lindja e Hyjlindëses (8 shtator), jo Krishtlindja
    tone = next((n for n, rx in TONES if re.search(rx, low)), None)
    m = re.search(r"ხმა\s*(viii|vii|vi|iv|v|iii|ii|i|[1-8]|[ა-ჰ])(?![\w])", low)   # gjeorgjisht: «ხმა ა» / «ხმა VIII»
    if m:
        tone = int(m.group(1)) if m.group(1).isdigit() else KA_TONE.get(m.group(1), tone)
    return period, tone


def main():
    videos = {}
    for lang, ch in CHANNELS.items():
        pls = playlists_of(ch)
        print(f"{lang}: {len(pls)} lista")
        for pid, ptitle in pls.items():
            if NOT_HYMN.search(ptitle):
                continue
            pperiod, _ = classify(ptitle)
            try:
                vids = videos_in(pid)
            except Exception as e:
                print("  gabim", ptitle, e); continue
            time.sleep(0.5)
            n = 0
            for vid, t in vids:
                if not t or NOT_HYMN.search(t) or t in ("[Private video]", "[Deleted video]"):
                    continue
                period, tone = classify(t)
                v = videos.setdefault(vid, {"id": vid, "t": t, "l": lang})
                if period or pperiod: v["p"] = period or pperiod
                if tone: v["tone"] = tone
                n += 1
            print(f"   {ptitle[:60]}: {n}")
        # videot e fundit (RSS zyrtare)
        try:
            rss = get(f"https://www.youtube.com/feeds/videos.xml?channel_id={ch}")
            for vid, t in re.findall(r"<yt:videoId>([^<]+)</yt:videoId>.*?<title>([^<]+)</title>", rss, re.S):
                if vid not in videos and not NOT_HYMN.search(t):
                    period, tone = classify(t)
                    videos[vid] = {"id": vid, "t": t, "l": lang, **({"p": period} if period else {}), **({"tone": tone} if tone else {})}
        except Exception:
            pass
    out = list(videos.values())
    with open(os.path.join(ROOT, "data", "himnet.json"), "w", encoding="utf-8") as f:
        json.dump({"videos": out}, f, ensure_ascii=False, separators=(",", ":"))
    from collections import Counter
    print("gjithsej:", len(out), Counter(v["l"] for v in out))
    print("periudhat:", Counter(v.get("p") for v in out))
    print("tingujt:", Counter(v.get("tone") for v in out))


if __name__ == "__main__":
    main()
