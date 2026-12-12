"""Merr Jerontikonin (thëniet e Etërve të Shkretëtirës) nga faqja e Kishës → data/jerontikoni.json
dhe shton thëniet e shkurtra te data/eterit.json (për reels).

Përdorimi: py -I tools/extract_gerontikon.py
"""
import html
import json
import os
import re
import urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
URL = "https://orthodoxalbania.org/2026/gerontiko/"
UA = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36"


def text(h):
    t = html.unescape(re.sub(r"<[^>]+>", "", h))
    return re.sub(r"\s+", " ", t).strip()


PERSON = re.compile(r"^(ava|abba|shën|shenjti|Ava|Shën|[A-ZËÇ][a-zëç]+(?:\s+(?:i|e)\s+[A-ZËÇ][a-zëç]+|\s+[A-ZËÇ][a-zëç]+)+|[A-ZËÇ][a-zëç]{3,})")
NOT_PERSON = {"Perëndia", "Perëndisë", "Krishti", "Zoti", "Dashuria", "Lutja", "Kisha", "Fryma e Perëndisë", "Shpirti i Shenjtë"}
IN_TEXT = re.compile(r"(ava|abba|oshënar|shën)\s+([A-ZËÇ][a-zëç]+(?:\s+(?:i|e)\s+[A-ZËÇ][a-zëç]+)?)")


def author_of(tags):
    best = ""
    for t in tags:
        t = t.strip()
        if PERSON.match(t) and t not in NOT_PERSON and not t.islower():
            best = t
    if best.lower().startswith("ava "):
        best = "Ava " + best[4:]
    return best[:1].upper() + best[1:] if best else "Etërit e Shkretëtirës"


def main():
    raw = urllib.request.urlopen(urllib.request.Request(URL, headers={"User-Agent": UA}), timeout=60).read().decode("utf-8", "replace")
    raw = re.sub(r"<script.*?</script>|<style.*?</style>", "", raw, flags=re.S)
    sections, cur_sec, cur_item = [], None, None
    sayings = []
    for m in re.finditer(r'<div class="kap-band">(.*?)</div>|<h2>(.*?)</h2>|<article class="anek[^"]*"[^>]*>(.*?)</article>', raw, re.S):
        if m.group(1):
            title = text(m.group(1))
            title = re.sub(r"^Kapitulli\s+[IVXLC]+\s*[—-]\s*", "", title)
            cur_sec = {"title": title, "items": []}
            sections.append(cur_sec)
            cur_item = None
        elif m.group(2) and cur_sec is not None:
            cur_item = {"title": text(m.group(2)), "blocks": []}
            cur_sec["items"].append(cur_item)
        elif m.group(3) and cur_item is not None:
            body = m.group(3)
            paras = [text(p) for p in re.findall(r"<p>(.*?)</p>", body, re.S)]
            paras = [p for p in paras if p]
            tags_m = re.search(r'<div class="akw">(.*?)</div>', body, re.S)
            tags = [t.strip() for t in text(tags_m.group(1)).split("·")] if tags_m else []
            who = author_of(tags)
            if who == "Etërit e Shkretëtirës":
                mt = IN_TEXT.search(" ".join(paras))
                if mt:
                    who = ("Ava " if mt.group(1) in ("ava", "abba", "oshënar") else "Shën ") + mt.group(2)
            for p in paras:
                cur_item["blocks"].append({"t": "p", "x": p})
            cur_item["blocks"].append({"t": "saints", "x": who})
            full = " ".join(paras)
            if 40 <= len(full) <= 260 and len(paras) <= 4:
                sayings.append({"a": who, "t": full})
    # temat pa asnjë tekst janë butona të faqes (p.sh. «Settings», «Gjuha», «Menu»), jo pjesë e librit
    for sec in sections:
        sec["items"] = [i for i in sec["items"] if i["blocks"]]
    sections = [s for s in sections if s["items"]]
    data = {"title": "Jerondikon", "sections": sections}
    with open(os.path.join(ROOT, "data", "jerontikoni.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    # thëniet e shkurtra bashkë me ato që ishin
    ep = os.path.join(ROOT, "data", "eterit.json")
    et = json.load(open(ep, encoding="utf-8"))
    base = [q for q in et["quotes"] if not q.get("g")]
    have = {q["t"] for q in base}
    for s in sayings:
        if s["t"] not in have:
            base.append({"a": s["a"], "t": s["t"], "g": 1})
    et["quotes"] = base
    with open(ep, "w", encoding="utf-8") as f:
        json.dump(et, f, ensure_ascii=False, separators=(",", ":"))
    n = sum(len(i["blocks"]) for s in sections for i in s["items"])
    print(f"Jerontikoni: {len(sections)} kapituj, {sum(len(s['items']) for s in sections)} tema, {n} blloqe; thënie të shkurtra: {len(sayings)}; gjithsej te Etërit: {len(base)}")


if __name__ == "__main__":
    main()
