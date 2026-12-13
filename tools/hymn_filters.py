# -*- coding: utf-8 -*-
"""Filtra të përbashkëta për zgjerimin e katalogut të himneve: kanale kanonike ortodokse, tituj liturgjikë, verifikim oEmbed."""
import json, re, urllib.request, urllib.error, urllib.parse
from concurrent.futures import ThreadPoolExecutor

# jo muzikë liturgjike: biseda, mësime, instrumentale, «relaxing», popullore, montazhe, filma, koleksione shumëorëshe
BAD_TITLE = re.compile(
    r"talk|lecture|interview|documentary|homily|sermon|podcast|vlog|reaction|tutorial|lesson|how to|explained|news\b|live\s*stream|trailer|teaser|"
    r"ντοκιμαντ|συνέντευξ|ομιλί|κήρυγμ|κηρύγμ|μάθημα|μαθήματα|διδασκαλ|σεμινάρ|ειδήσεις|ταινία|εκπομπ|"
    r"интервью|проповед|беседа|лекци|фильм|документал|"
    r"predic|interviu|lecți|conferin|emisiune|film\b|"
    r"intervju|predavanje|propovijed|besjeda|"
    r"\bfull\b.*\b(liturgy|service|vespers|matins)|\b\d+\s*(hours?|hrs?|ώρες|час)|\b(10|12|24)\s*h\b|compilation|playlist|"
    r"relax|sleep|study|meditat|ambient|lo-?fi|\b8d\b|slowed|reverb|nightcore|remix|\bmix\b(?!.*chant)|beat\b|karaoke|instrumental|piano|organ solo|violin|guitar|flute|orchestra|symphon|"
    r"\brock\b|\bmetal\b|\bpop\b|\brap\b|\bdj\b|\btango\b|folk|ხალხური|народн|λαϊκ|ρεμπέτ|rembetik|χορευτ|dance|wedding|γάμος|"
    r"catholic|katolik|καθολικ|vatican|papa\b|pope|rosary|taiz[eé]|gregorian|gregorian|latin\b|ave maria|requiem|mass in|gospel|worship|praise|hillsong|baptist|pentecost|adventist|evangel|"
    r"protestant|lutheran|uniate|greek.catholic|melkite|maronit|ملكي|ماروني|كاثوليك|syro|coptic|κοπτ|قبطي|armenian|ethiopian|"
    r"esphigmen|εσφιγμέν|γνήσι|true orthodox|παλαιοημερολογ|old.?calend|старообряд|"
    r"putin|military|cossack|казач|ost\b|soundtrack|theme\b|intro\b|movie|"
    r"quran|koran|азан|qawwali|sufi|kirtan|buddh|hindu|yoga|reiki|"
    r"short\b|#|reels|tiktok|status|whatsapp|ringtone|"
    r"analys|what is|why do|why we|landscape|enchanting|ethereal|mystic|hauntingly|terrifying|battle|war chant|epic\b|cinematic|powerful|travel|visit|tour\b|journey|guide|history of|τι είναι|γιατί|παρουσίαση|οδοιπορικ|ταξίδ|πανήγυρη|πανηγύρ|ιστορία|μοναστήρι\b|gruzia|"
    r"rëndësia|bisedë|ligjëratë|mesazh|nga hapja|inaugur|hapet|fëmijë|children|kids|parallag|"
    r"bluegrass|americana|imperial|lux aeterna|will touch|touch your|zvuci|simonida|leads\b|meets\b|speech|address\b|statement|appeal|urgent|call for peace|gaza|israel|"
    r"syriac|aramaic|سرياني|تاوضروس|ابؤرو|البابا|паломн|экскурс|путешеств|colind|călugărie|calugarie|cum începe|chilie|pelerin|"
    r"associated press|procession|παρέλαση|πομπή|concert part|\bpart \d+\b.*(concert|koncert)|lyrics?\b.*(spanish|english)|"
    r"[\u0400-\u04ff]*(интервью|новости|репортаж)|\bnews\b", re.I)

# kanalet që s'janë kanonike / s'janë ortodokse (emri i autorit nga oEmbed)
BAD_CHANNEL = re.compile(
    r"catholic|katolik|vatican|dominican|benedict|franciscan|monks of|abbey|abbaye|taiz|gregorian|schola|capella gregor|latin|rosary|ave maria|gospel|worship|praise|hillsong|church of jesus|latter|"
    r"holy transfiguration monastery|εσφιγμέν|esfigmen|esphigmen|γνήσι|true orthodox|old.?believ|старообряд|coptic|κοπτ|قبطي|armenian|ethiopian|"
    r"meditat|relax|sleep|ambient|lofi|lo-fi|music for|vinyl|βινύλ|kalan müzik|tv\b.*(imedi|sitel|kanal|5)|mtv|noursat|broadcast|телевиз|τηλεόραση|\btv\b|news|ειδήσεις|travel|tours|voyage|discover|drone|"
    r"meme|cinematic|nun with a violin|ribale|wehb|fairou|فيروز|melkite|syriac|associated press|houseof|gruzia|beth roars|private guide|klan|top channel|news|rtsh|\bap\b|anchoring the light|flamma|my christian playlist|teslatoday|holy mount athos (voice|chant)|mt athos travel|travel|stranger|vlog", re.I)


def oembed(vid, tries=2):
    """None = nu ka / nuk lejon përshtatjen (oEmbed 401/403/404); {"a": autori, "t": titulli} = ekziston dhe përshtatet"""
    url = "https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote("https://www.youtube.com/watch?v=" + vid, safe="")
    for k in range(tries):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=20)
            d = json.loads(r.read().decode("utf-8", "replace"))
            return {"a": d.get("author_name", ""), "t": d.get("title", "")}
        except urllib.error.HTTPError as e:
            if e.code in (401, 403, 404):
                return None
        except Exception:
            pass
    return "err"


def verify_many(ids, cache, workers=24):
    todo = [i for i in ids if i not in cache or cache[i] == "err"]
    with ThreadPoolExecutor(workers) as ex:
        for i, r in zip(todo, ex.map(oembed, todo)):
            cache[i] = r
    return cache
