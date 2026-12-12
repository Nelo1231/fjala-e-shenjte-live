"""Tetëtingullshi Ngjallësor (docx) → data/tetetingullshi.json, fjalë për fjalë.
Për çdo tingull: pjesët e Mbrëmësores së së Shtunës dhe të Mëngjesores së së Dielës.
Përdorimi: py -I -X utf8 tools/extract_tetetingullshi.py "Tetetingullshi - gati per  faqosje-3.docx" """
import json, os, re, sys
import docx

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TONES = ["TINGULLI I PARË", "TINGULLI I DYTË", "TINGULLI I TRETË", "TINGULLI I KATËRT",
         "TINGULLI TËRTHOR I TË PARIT", "TINGULLI TËRTHOR I TË DYTIT", "TINGULLI I RËNDË", "TINGULLI TËRTHOR I TË KATËRTIT"]
SECTIONS = [  # (çelësi, fillimi i titullit)
    ("thirrtoret", "Vargëzimet e Thirrtoreve"), ("dogmatiku", "Hyjlindësorja Dogmatike"), ("pasvargjet", "Pasvargjet"),
    ("perleshorja", "Përlëshorja Ngjallësore"), ("hyjlindesorja", "Hyjlindësorja Ngjallësore"),
    ("ndenjesoret1", "Pas Stihologjisë së parë"), ("ndenjesoret2", "Pas Stihologjisë së dytë"), ("ndenjesoret3", "Pas Stihologjisë së tretë"),
    ("degjimi", "Dëgjimi"), ("shkallesat", "Shkallesat"), ("paravargu", "Paravargu"), ("shkurtorja", "Shkurtorja"),
    ("shtepia", "Shtëpia"), ("lavderimet", "Vargëzimet e Lavdërimeve"), ("kanuni", "Kanuni"), ("dergimsorja", "Dërgimsorja"),
]
SUB = re.compile(r"^(Lavdi( dhe [Tt]ani)?|Tani|Hyjlindësorja|E njëjtë|Antifoni i (parë|dytë|tretë|katërt)|Vargu:.*|Lavdi\.\.\.|Tani\.\.\.)$")


def norm_tone(t):
    t = t.strip().upper().replace("  ", " ")
    for i, n in enumerate(TONES):
        if t == n:
            return i + 1
    return None


def main(path):
    d = docx.Document(path)
    tones, cur_t, cur_part, cur_sec = {}, None, None, None
    eo = {"dergimsore": {}, "lavdi": {}}
    mode, num, want_theo = None, None, False
    ROM = {"I": 1, "II": 2, "III": 3, "IV": 4, "V": 5, "VI": 6, "VII": 7, "VIII": 8, "IX": 9, "X": 10, "XI": 11}
    for p in d.paragraphs:
        t = p.text.strip()
        if not t:
            continue
        # fundi i librit: Dërgimësoret dhe Lavditë mëngjesore (sipas Ungjillit mëngjesor I–XI)
        if t.startswith("Dërgimësoret Ngjallësore"):
            mode = "derg"; cur_t = None; continue
        if t.startswith("Lavditë Mëngjesore"):
            mode = "lavdi"; continue
        if mode == "derg":
            if t in ROM: num = ROM[t]; want_theo = False; eo["dergimsore"][num] = {"x": "", "theo": ""}; continue
            if t.startswith("Hyjlindësorja"): want_theo = True; continue
            if num:
                if want_theo: eo["dergimsore"][num]["theo"] += (" " if eo["dergimsore"][num]["theo"] else "") + t
                else: eo["dergimsore"][num]["x"] += (" " if eo["dergimsore"][num]["x"] else "") + t
            else:
                eo.setdefault("dergimsore_mel", t)
            continue
        if mode == "lavdi":
            m = re.match(r"^([IVX]+)\s*-\s*(Ting\..*)$", t)
            if m: num = ROM[m.group(1)]; eo["lavdi"][num] = {"tone": m.group(2), "x": ""}; continue
            if num in eo["lavdi"]: eo["lavdi"][num]["x"] += (" " if eo["lavdi"][num]["x"] else "") + t
            continue
        tn = norm_tone(t)
        if tn:
            cur_t = tn; tones[cur_t] = {"n": TONES[tn - 1].title().replace(" I ", " i ").replace("Tingulli i Rëndë", "Tingulli i Rëndë"), "sections": []}
            cur_part = cur_sec = None; continue
        if cur_t is None:
            continue
        if t.upper().startswith("TË SHTUNËN NË MBRËMËSORE"):
            cur_part = "mbremesore"; cur_sec = None; continue
        if t.upper().startswith("TË DIELËN NË MËNGJESORE"):
            cur_part = "mengjesore"; cur_sec = None; continue
        key = next((k for k, h in SECTIONS if t.startswith(h)), None)
        if key and len(t) < 80:
            cur_sec = {"k": key, "part": cur_part, "title": t, "blocks": []}
            tones[cur_t]["sections"].append(cur_sec); continue
        if cur_sec is None:
            continue
        if SUB.match(t) or (len(t) < 40 and not t.endswith(".")):
            cur_sec["blocks"].append({"t": "sub", "x": t})
        else:
            cur_sec["blocks"].append({"t": "p", "x": t})
    out = {"title": "Tetëtingullshi Ngjallësor", "tones": [tones[i] for i in sorted(tones)],
           "eothina": {"mel": eo.get("dergimsore_mel", ""), "dergimsore": [eo["dergimsore"].get(i) for i in range(1, 12)], "lavdi": [eo["lavdi"].get(i) for i in range(1, 12)]}}
    json.dump(out, open(os.path.join(ROOT, "data", "tetetingullshi.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    for i in sorted(tones):
        print(i, tones[i]["n"], [s["k"] for s in tones[i]["sections"]])


if __name__ == "__main__":
    main(sys.argv[1])
