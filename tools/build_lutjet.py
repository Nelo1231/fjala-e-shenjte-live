"""Lutjet themelore për Bibliotekën, të marra fjalë për fjalë nga Pasdarka e Vogël (data/pasdarka.json)."""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
pd = json.load(open(os.path.join(ROOT, "data", "pasdarka.json"), encoding="utf-8"))
B = pd["sections"][0]["items"][0]["blocks"]
PICK = [
    ("Ati ynë", [11]), ("O Mbret qiellor", [4]), ("Shenjt Perëndi", [6, 7]), ("Trini e Tërëshenjtë", [8, 9, 10]),
    ("Simboli i Besimit", [31, 32]), ("Të meriton me të vërtetë", [33]), ("Më të nderuarën se Keruvimet", [53]),
    ("Gëzohu, o Hirplotë", [72]), ("Lutje Hyjlindëses së Tërëshenjtë", [61]), ("Lutje Zotit tonë Jisu Krisht", [64]),
    ("Lutje Engjëllit ruajtës", [70]), ("O At, shpresa ime", [66]), ("Gjithë shpresën time", [67]),
]
out = [{"t": t, "x": [B[i]["x"] for i in ix]} for t, ix in PICK]
out.insert(3, {"t": "Lutja e Jisuit", "x": ["Zot Jisu Krisht, Biri i Perëndisë, mëshiromë mua mëkatarin."]})
json.dump({"prayers": out}, open(os.path.join(ROOT, "data", "lutjet.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(out), "lutje")
