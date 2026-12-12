"""Ndërton data/kuizi.json për Kuizin e Shkrimit të Shenjtë.

Merr VETËM fjali të plota, fjalë për fjalë, nga tekstet e aplikacionit:
ungjilli.json, apostulli.json, profecite.json, psaltiri.json. Asgjë nuk shkruhet me dorë.
Çdo fjali mban librin nga vjen dhe referencën e leximit.
Përdorimi: py -I -X utf8 tools/build_kuizi.py
"""
import json
import os
import random
import re

root = os.path.join(os.path.dirname(__file__), "..", "data")
J = lambda n: json.load(open(os.path.join(root, n + ".json"), encoding="utf-8"))

CATS = ["Ungjijtë", "Veprat dhe Letrat", "Psalmet", "Dhiata e Vjetër"]
books = []          # [emri i plotë, emri i shkurtër, kategoria]
bidx = {}


def book(full, short, cat):
    if full not in bidx:
        bidx[full] = len(books)
        books.append([full, short, cat])
    return bidx[full]


SPLIT = re.compile(r"(?<=[.!?;])\s+(?=[A-ZÇË“«\"'])")
out, seen = [], set()


def add(text, b, ref, lo=45, hi=210):
    for s in SPLIT.split(re.sub(r"\s+", " ", text).strip()):
        s = s.strip()
        if not (lo <= len(s) <= hi):
            continue
        if s.count("“") != s.count("”") or s.count("«") != s.count("»") or s.count("(") != s.count(")"):
            continue
        if re.search(r"\d|Paravarg|Varg:|Tingulli", s):
            continue
        k = s.lower()
        if k in seen:
            continue
        seen.add(k)
        out.append([s, b, ref])


# 1) Ungjijtë
GOS = {"Joanit": "Joani", "Mattheut": "Mattheu", "Llukait": "Llukai", "Markut": "Marku"}
for sec in J("ungjilli")["sections"]:
    for it in sec["items"]:
        m = re.match(r"Sipas (\w+)\s*(.*)", it.get("ref", ""))
        if not m or m.group(1) not in GOS:
            continue
        b = book("Ungjilli sipas " + m.group(1), "Ungjilli i " + GOS[m.group(1)] + "t" if False else GOS[m.group(1)], 0)
        ref = ("Ungjilli sipas " + m.group(1) + " " + m.group(2)).strip()
        for v in it.get("v", []):
            add(v, b, ref)

# 2) Veprat dhe Letrat
SHORT = [
    (r"Veprat e Apostujve", "Veprat e Apostujve"),
    (r"(?i)Letra e Pavlit për Romakët", "Romakëve"),
    (r"(?i)Letra e Pavlit për Hebrenjtë", "Hebrenjve"),
    (r"(?i)Letra e parë e Pavlit për Korinthianët", "1 Korinthianëve"),
    (r"(?i)Letra e dytë e Pavlit për Korinthianët", "2 Korinthianëve"),
    (r"(?i)Letra e Pavlit për Efesianët", "Efesianëve"),
    (r"(?i)Letra e Pavlit për Galatianët", "Galatianëve"),
    (r"(?i)Letra e parë e Pavlit për Timotheun", "1 Timotheut"),
    (r"(?i)Letra e dytë e Pavlit për Timotheun", "2 Timotheut"),
    (r"(?i)Letra e Pavlit për Filipianët", "Filipianëve"),
    (r"(?i)Letra e Pavlit për Kolosian", "Kolosianëve"),
    (r"(?i)Letra e parë e Pavlit për Thesalonikasit", "1 Thesalonikasve"),
    (r"(?i)Letra e dytë e Pavlit për Thesalonikasit", "2 Thesalonikasve"),
    (r"(?i)Letra e Pavlit për Titin", "Titit"),
    (r"(?i)Letra Katholike e Jakovit", "Jakovi"),
    (r"(?i)Letra e parë Katholike e Petros", "1 Petro"),
    (r"(?i)Letra e dytë Katholike e Petros", "2 Petro"),
    (r"(?i)Letra e parë Katholike e Joanit", "1 Joani"),
    (r"(?i)Letra Katholike e Judhës", "Judha"),
]
FULL = {
    "Veprat e Apostujve": "Veprat e Apostujve", "Romakëve": "Letra e Pavlit për Romakët", "Hebrenjve": "Letra e Pavlit për Hebrenjtë",
    "1 Korinthianëve": "Letra e Parë e Pavlit për Korinthianët", "2 Korinthianëve": "Letra e Dytë e Pavlit për Korinthianët",
    "Efesianëve": "Letra e Pavlit për Efesianët", "Galatianëve": "Letra e Pavlit për Galatianët",
    "1 Timotheut": "Letra e Parë e Pavlit për Timotheun", "2 Timotheut": "Letra e Dytë e Pavlit për Timotheun",
    "Filipianëve": "Letra e Pavlit për Filipianët", "Kolosianëve": "Letra e Pavlit për Kolosianët",
    "1 Thesalonikasve": "Letra e Parë e Pavlit për Thesalonikasit", "2 Thesalonikasve": "Letra e Dytë e Pavlit për Thesalonikasit",
    "Titit": "Letra e Pavlit për Titin", "Jakovi": "Letra Katholike e Jakovit", "1 Petro": "Letra e Parë Katholike e Petros",
    "2 Petro": "Letra e Dytë Katholike e Petros", "1 Joani": "Letra e Parë Katholike e Joanit", "Judha": "Letra Katholike e Judhës",
}
for sec in J("apostulli")["sections"]:
    for it in sec["items"]:
        r = it.get("ref", "")
        if not r.startswith("Nga "):
            continue
        sh = next((s for p, s in SHORT if re.search(p, r)), None)
        if not sh:
            continue
        b = book(FULL[sh], sh, 1)
        ref = FULL[sh] + " " + re.sub(r"^\D*", "", r)
        for v in it.get("v", []):
            add(v, b, ref.strip())

# 3) Psalmet
ps = J("psaltiri")
bP = book("Psalmet", "Psalmet", 2)
for p in ps["psalms"]:
    for i, v in enumerate(p["v"]):
        add(v, bP, "Psalmi %s:%d" % (p["n"], i + 1), 40, 200)

# 4) Dhiata e Vjetër (Profecitë e mbrëmësores)
OT = {"Zanafilla": "Zanafilla", "Gjeneza": "Zanafilla", "Urtësia e Solomonit": "Urtësia e Solomonit", "Fjalët e Urta": "Fjalët e Urta",
      "Isaia": "Isaia", "Ligji i Përtërirë": "Ligji i Përtërirë", "Eksodi": "Eksodi", "Jezekieli": "Jezekieli"}
for sec in J("profecite")["sections"]:
    for it in sec["items"]:
        cur = None
        for bl in it["blocks"]:
            if bl["t"] == "ref":
                m = re.match(r"(.*?)\s*\(?\d", bl["x"])
                nm = m.group(1).strip() if m else ""
                cur = (OT[nm], bl["x"].replace(nm, OT[nm], 1)) if nm in OT else None
            elif bl["t"] == "h":
                cur = cur if cur else None
            elif bl["t"] == "verse" and cur:
                add(bl["x"].replace("\n", " "), book(cur[0], cur[0], 3), cur[1])

# kufizo madhësinë: deri në 520 fjali për libër (Psalmet 900), që skedari të mbetet i lehtë
random.seed(7)
by = {}
for row in out:
    by.setdefault(row[1], []).append(row)
final = []
for b, rows in by.items():
    cap = 700 if b == bP else (380 if books[b][2] == 0 else 400)
    if len(rows) > cap:
        rows = random.sample(rows, cap)
    final += rows
final.sort(key=lambda r: (r[1], r[2]))
# referencat ruhen një herë
refs, ridx = [], {}
V = []
for s, b, r in final:
    if r not in ridx:
        ridx[r] = len(refs)
        refs.append(r)
    V.append([s, b, ridx[r]])
data = {"cats": CATS, "books": books, "refs": refs, "v": V}
json.dump(data, open(os.path.join(root, "kuizi.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
cnt = {}
for s, b, r in V:
    cnt[books[b][1]] = cnt.get(books[b][1], 0) + 1
print(len(V), "fjali;", cnt)
