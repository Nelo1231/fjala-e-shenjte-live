# -*- coding: utf-8 -*-
"""Hap 2: nga rezultatet e papërpunuara (fetch_hymns_wide.py) → himne të reja, të verifikuara (oEmbed), të filtruara (vetëm këngë liturgjike ortodokse),
me kufi për çdo interpretues, pa dyfishime; i shton te data/himnet.json, data/himnet.js dhe te tools/himnet_seed.json.
Përdorimi: py -I -X utf8 tools/merge_hymns_wide.py <raw.json> [<crawl.json> ...] --cache <oembed.json> [--dry]"""
import json, os, re, sys, collections

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hymn_filters import BAD_TITLE, BAD_CHANNEL, verify_many   # noqa: E402
from hymn_classify import classify, LIT, BYZ, GEO, GEO_FOLK, PERF_RX   # noqa: E402

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
CAP = {"default": 24, "Nikodimos Kabarnos": 160}   # kufi për interpretues; Kabarnos më i përfaqësuari
LANG_CAP = {"el": 420, "athos": 110, "ka": 190, "ro": 150, "ru": 120, "sr": 130, "mk": 80, "bg": 80, "ar": 100, "en": 70, "sq": 80}   # kufi për stacion (pa Kabarnos)
ORTH = re.compile(r"orthodox|ortodox|ορθόδοξ|ορθοδοξ|православ|pravoslav|ortodoks|ortodhoks|orthodhoks|أرثوذكس|ارثوذكس|მართლმადიდებ", re.I)
TRUST = re.compile(r"monaster|manastir|манастир|монастыр|μονή|μονης|choir|chorus|χορ(ός|ωδία)|\bkor\b|\bhor\b|хор|\bcor(ul)?\b|chor\b|church|ναός|parish|archdiocese|patriarch|seminary|eparhij|eparch|mitropol|μητροπολ|ψαλτ|psalt|byzantin|βυζαντιν|chant|τροπος|\btropos\b|ιερά|sisters|nuns|monks|athon|athos|schola|ensemble|gnos|ქართული გალობა|გალობ|საგალობ|ტაძრ|გუნდ|ترتيل|ترانيم|تراتيل|جوقة|أرثوذكس|ارثوذكس|bizant|pojan|појањ|пеење|църков|църковн|орган", re.I)
SACRED_KA = re.compile(r"ღმერთ|ღვთის|ქრისტ|უფალ|მამაო|წმიდა|ქერუბიმ|ღირს|ალილუია|ალელუია|საგალობ|გალობ|აღდგომ|შობ|ვნების|ხმა|hymn|chant|liturg|cherub|qerub|ghmerto|gmerto|ts.?mindao|qriste|alleluia|kyrie|theotokos|mother of god|our father|ghvtis|vineyard|venakhi|romelni|psalm|troparion|kontakion|sagaloblebi|sagalobeli", re.I)


SQ_OK = re.compile(r"himn|psal(?!m)|psalt|\bkori?\b|përlëshor|kungator|aliluia|lumurim|troparion|kontak|kanon|bizantin|lutje|madhëri|zbritës", re.I)


def norm(t):
    t = re.sub(r"\b(official|video|live|hd|hq|audio|lyrics|with lyrics|subtitles?|\d{4})\b", " ", t.lower())
    return re.sub(r"[^\w]+", "", t, flags=re.U)[:70]


def main():
    args = sys.argv[1:]
    dry = "--dry" in args
    cache_path = args[args.index("--cache") + 1]
    srcs = [a for a in args if a.endswith(".json") and a != cache_path]
    pool = {}
    for p in srcs:
        d = json.load(open(p, encoding="utf-8"))
        for r in (d["items"] if isinstance(d, dict) else d):
            pool.setdefault(r["id"], r)
    data_p = os.path.join(ROOT, "data", "himnet.json")
    D = json.load(open(data_p, encoding="utf-8"))
    have_ids = {v["id"] for v in D["videos"]}
    have_norm = {norm(v["t"]) for v in D["videos"]}
    cache = json.load(open(cache_path, encoding="utf-8")) if os.path.exists(cache_path) else {}
    stage = [r for r in pool.values() if r["id"] not in have_ids and 60 <= r["s"] <= 1500 and not BAD_TITLE.search(r["t"]) and LIT.search(r["t"] + " " + r.get("ch", ""))]
    print("pas filtrit të titullit:", len(stage), "nga", len(pool))
    verify_many([r["id"] for r in stage], cache)
    json.dump(cache, open(cache_path, "w", encoding="utf-8"), ensure_ascii=False)
    ok = rej_oe = rej_other = 0
    cand = []
    for r in stage:
        o = cache.get(r["id"])
        if not isinstance(o, dict):
            rej_oe += 1
            continue
        a = o.get("a", "")
        if BAD_CHANNEL.search(a) or BAD_CHANNEL.search(r.get("ch", "")):
            rej_other += 1
            continue
        lang, perf, byz = classify(r["t"], a, r["l"])
        txt = r["t"] + " " + a
        perf_hit = any(rx.search(txt) for rx, n, l, b in PERF_RX)
        if not (perf_hit or BYZ.search(txt) or ORTH.search(txt) or TRUST.search(a)):
            rej_other += 1
            continue
        if lang == "sq" and not (perf.startswith("Kori Bizantin") or SQ_OK.search(r["t"])):
            rej_other += 1
            continue
        if lang == "ka" and (GEO_FOLK.search(txt) or not SACRED_KA.search(txt)):
            rej_other += 1
            continue
        if len(r["t"]) > 130:
            rej_other += 1
            continue
        cand.append({"id": r["id"], "t": re.sub(r"\s+", " ", r["t"]).strip(), "l": lang, "c": perf, "b": byz, "v": r.get("v", 0), "a": a})
    # pa dyfishime sipas titullit të normuar + interpretuesit; kufi për interpretues; më të dëgjuarat së pari
    seen = set(have_norm)
    cand.sort(key=lambda x: -x["v"])
    byp = collections.defaultdict(list)   # (stacion, interpretues) → himnet, më të dëgjuarat së pari
    for v in cand:
        k = norm(v["t"])
        key = k + "|" + (v["c"] or "").lower()
        if key in seen or k in seen:
            continue
        seen.add(key); seen.add(k)
        byp[(v["l"], v["c"] or ("~" + v["a"]))].append(v)
    out = []
    langn = collections.Counter()
    for rnd in range(200):   # rreth e rrotull: një himn nga çdo interpretues, pastaj i dyti… që askush të mos mbizotërojë
        got = False
        for (l, pk), L in sorted(byp.items(), key=lambda x: x[0]):
            if rnd >= len(L) or rnd >= CAP.get(pk, CAP["default"]):
                continue
            if pk != "Nikodimos Kabarnos" and langn[l] >= LANG_CAP.get(l, 100):
                continue
            if pk != "Nikodimos Kabarnos": langn[l] += 1
            out.append(L[rnd]); got = True
        if not got:
            break
    print("verifikuar/ekziston:", len(stage) - rej_oe, " refuzuar (jo embed/s'ekziston):", rej_oe, " refuzuar (kanal/provë):", rej_other, " pas kufijve:", len(out))
    print(collections.Counter(v["l"] for v in out))
    print(collections.Counter(v["c"] for v in out).most_common(60))
    json.dump(out, open(os.path.join(os.path.dirname(cache_path), "new_items.json"), "w", encoding="utf-8"), ensure_ascii=False)
    if dry:
        return
    # të vjetrat: verifikim + interpretues (c) dhe shenja bizantine (b); ato që s'ekzistojnë / s'lejojnë përshtatjen hiqen
    old = [v for v in D["videos"] if "c" not in v]
    verify_many([v["id"] for v in old], cache)
    json.dump(cache, open(cache_path, "w", encoding="utf-8"), ensure_ascii=False)
    dead = {v["id"] for v in old if cache.get(v["id"]) is None}
    print("të vjetra të hequra (s'luhen):", len(dead))
    D["videos"] = [v for v in D["videos"] if v["id"] not in dead]
    for v in D["videos"]:
        o = cache.get(v["id"])
        if "c" not in v and isinstance(o, dict) and v["l"] != "gr":
            _, perf, byz = classify(v["t"], o.get("a", ""), v["l"])
            if perf: v["c"] = perf
            if byz and v["l"] in ("sq", "el", "athos", "ka", "ro", "ru", "ar", "en") and (v["l"] in ("sq", "el", "athos", "ka") or BYZ.search(v["t"] + " " + o.get("a", ""))): v["b"] = 1
    for v in out:
        D["videos"].append({"id": v["id"], "t": v["t"], "l": v["l"], "x": 1, **({"c": v["c"]} if v["c"] else {}), **({"b": 1} if v["b"] else {})})
    save(D)


def save(D):
    json.dump(D, open(os.path.join(ROOT, "data", "himnet.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    js = json.dumps(D, ensure_ascii=False, separators=(",", ":"))
    open(os.path.join(ROOT, "data", "himnet.js"), "w", encoding="utf-8").write('window.FS_DATA=window.FS_DATA||{};FS_DATA["himnet"]=' + js + ";")


if __name__ == "__main__":
    main()
