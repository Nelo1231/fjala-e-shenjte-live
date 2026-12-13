"""Shton në data/himnet.json kore të reja (vetëm himne, pa biseda), nga faqet publike të kërkimit në YouTube:
   athos — Simonopetra, Vatopedi dhe etër të Malit Athos
   ro    — kore bizantine rumune
   ru    — kore ortodokse ruse
   gr    — këngë gregoriane (latine)
   ka    — këngë ortodokse gjeorgjiane (vetëm liturgjike, pa këngë popullore)
   Listat e kuruara për çdo gjuhë (ka, el, athos, ro, ru, en, sq, ar) janë te tools/himnet_seed.json dhe bashkohen gjithmonë.
Përdorimi:  py -I tools/fetch_hymns_more.py
"""
import json, os, re, sys, time, urllib.parse, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fetch_hymns import get, initial_data, classify   # noqa: E402

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
GROUPS = {
    "athos": ["Simonopetra monastery byzantine chant", "Vatopedi monastery fathers chant", "Mount Athos byzantine chant monks", "Simonopetra Cherubic hymn", "Vatopaidi chant Akathist",
              "Βατοπαιδινοί πατέρες Χριστούγεννα καταβασίες", "Σιμωνόπετρα Χριστούγεννα ύμνοι", "Βατοπαίδι Η Παρθένος σήμερον", "Αγιορείτικοι ύμνοι Χριστουγέννων"],
    "ro": ["Tronos grup psaltic cantari bizantine", "Psalmii byzantine chant romanian choir", "cantari bizantine manastirea", "Grupul Psaltic Tronos Heruvic"],
    "ru": ["Valaam monastery choir chant", "Sretensky monastery choir hymn", "Russian orthodox choir Cherubic hymn", "Trinity Lavra choir chant"],
    "ka": ["Georgian Orthodox chant", "Georgian Orthodox liturgy chant choir", "ქრისტე აღდგა საგალობელი", "შენ ხარ ვენახი საგალობელი", "ღირს არს საგალობელი",
           "წმიდაო ღმერთო საგალობელი", "ქერუბიმთა საგალობელი", "ქრისტეშობა საგალობელი", "ნათლისღება საგალობელი", "სვეტიცხოვლის გუნდი საგალობელი",
           "Georgian Orthodox Easter chant Christ is risen", "Georgian Orthodox Cherubic hymn", "Georgian Patriarchate choir chant"],
    "gr": ["Gregorian chant monks Benedictine", "Gregorian chant Salve Regina monks", "Gregorian chant Kyrie"],
    # Cappella Romana (greqisht) dhe himnet e të kremteve të mëdha → në stacionin grek
    "el": ["Cappella Romana Byzantine chant", "Cappella Romana Cherubic Hymn", "Cappella Romana Greek Orthodox",
           "Υπαπαντή απολυτίκιο βυζαντινή μουσική", "Ευαγγελισμός της Θεοτόκου απολυτίκιο", "Κυριακή των Βαΐων απολυτίκιο",
           "Ανάληψη απολυτίκιο βυζαντινή", "Πεντηκοστή απολυτίκιο Ευλογητός ει", "Μεταμόρφωση του Σωτήρος απολυτίκιο",
           "Κοίμηση της Θεοτόκου απολυτίκιο", "Γενέσιον της Θεοτόκου απολυτίκιο", "Ύψωση του Τιμίου Σταυρού απολυτίκιο Σώσον Κύριε",
           "Εισόδια της Θεοτόκου απολυτίκιο Σήμερον του ευδοκίας",
           # Krishtlindja: zbritësoret «Χριστός γεννάται», kondaku, përlindoret — kore greke
           "Χριστός γεννάται δοξάσατε καταβασίες", "Καταβασίες Χριστουγέννων βυζαντινή μουσική", "Η Παρθένος σήμερον κοντάκιο Χριστουγέννων",
           "Η Γέννησίς σου Χριστέ ο Θεός ημών απολυτίκιο", "Προεόρτια Χριστουγέννων Ετοιμάζου Βηθλεέμ", "Ελληνική Βυζαντινή Χορωδία Λυκούργος Αγγελόπουλος Χριστούγεννα",
           "Χορός Ψαλτών Χριστούγεννα βυζαντινοί ύμνοι",
           # Kreshma e Fjetjes (1–14 gusht): Paraklisi i Hyjlindëses
           "Μικρός Παρακλητικός Κανών Θεοτόκου", "Μεγάλη Παράκληση Θεοτόκου βυζαντινή", "Πολλοίς συνεχόμενος πειρασμοίς"],
}
BAD = re.compile(r"(talk|lecture|interview|documentary|homily|sermon|podcast|vlog|reaction|tutorial|lesson|how to|explained|news|live\s*stream|ντοκιμαντ|συνέντευξ|ομιλία|interviu|predic|lecți|проповед|интервью|фильм|beat|remix|lofi|lo-fi|ambient|meditation music|sleep|study|8d|slowed)", re.I)


KA_OK = re.compile(r"[\u10a0-\u10ff]|georgian", re.I)
KA_NOT = re.compile(r"ჩაკრულო|chakrulo|trio mandili|ხალხური|folk|ანსამბლი\s*['\"„]?რუსთავი|rustavi|ave maria|arabic|aramaic|არამეულ|ლექსი|freestyle|სიმღერა", re.I)


def secs(t):
    p = [int(x) for x in t.split(":")]
    return sum(v * 60 ** i for i, v in enumerate(reversed(p)))


def walk(o):
    if isinstance(o, dict):
        if "videoRenderer" in o:
            yield o["videoRenderer"]
        for v in o.values():
            yield from walk(v)
    elif isinstance(o, list):
        for v in o:
            yield from walk(v)


def search(q):
    html = get("https://www.youtube.com/results?search_query=" + urllib.parse.quote(q) + "&sp=EgIQAQ%253D%253D")
    out = []
    for r in walk(initial_data(html)):
        vid = r.get("videoId")
        title = "".join(x.get("text", "") for x in r.get("title", {}).get("runs", []))
        ln = r.get("lengthText", {}).get("simpleText", "")
        if not vid or not ln or BAD.search(title):
            continue
        s = secs(ln)
        if 90 <= s <= 25 * 60:
            out.append({"id": vid, "t": title.strip(), "s": s})
    return out


def main():
    p = os.path.join(ROOT, "data", "himnet.json")
    d = json.load(open(p, encoding="utf-8"))
    have = {v["id"] for v in d["videos"]}
    d["videos"] = [v for v in d["videos"] if v.get("l") not in GROUPS or (v.get("l") == "el" and not v.get("x"))]   # rifresko grupet e reja (jo himnet e vjetra greke)
    have = {v["id"] for v in d["videos"]}
    seed = os.path.join(os.path.dirname(os.path.abspath(__file__)), "himnet_seed.json")   # listat e kuruara {gjuha: [{id, t}]} (ka, el, athos, ro, ru, en, sq, ar): s'humbasin kurrë në rifreskim
    for sl, items in (json.load(open(seed, encoding="utf-8")) if os.path.exists(seed) else {}).items():
        for s in items:
            if s["id"] not in have:
                have.add(s["id"])
                per, tone = classify(s["t"])
                d["videos"].append({"id": s["id"], "t": s["t"], "l": sl, "x": 1, **({"p": per} if per else {}), **({"tone": tone} if tone else {}), **({"c": s["c"]} if s.get("c") else {}), **({"b": 1} if s.get("b") else {})})
    for l, qs in GROUPS.items():
        got = 0
        for q in qs:
            try:
                for v in search(q):
                    if v["id"] in have or (l == "ka" and (not KA_OK.search(v["t"]) or KA_NOT.search(v["t"]))):
                        continue
                    have.add(v["id"])
                    per, tone = classify(v["t"])
                    d["videos"].append({"id": v["id"], "t": v["t"], "l": l, "x": 1, **({"p": per} if per else {}), **({"tone": tone} if tone else {})})
                    got += 1
            except Exception as e:
                print("gabim", q, e)
            time.sleep(1.2)
        print(l, got)
    json.dump(d, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    js = json.dumps(d, ensure_ascii=False, separators=(",", ":"))
    open(os.path.join(ROOT, "data", "himnet.js"), "w", encoding="utf-8").write('window.FS_DATA=window.FS_DATA||{};FS_DATA["himnet"]=' + js + ";")
    print("gjithsej", len(d["videos"]))


if __name__ == "__main__":
    main()
