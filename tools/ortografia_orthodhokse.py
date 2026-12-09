# -*- coding: utf-8 -*-
r"""Filtri ortografik orthodhoks i Kinemasë: titujt, përshkrimet, titujt e episodeve dhe çdo rresht titrash shqip.

Të njëjtat rregulla si ORTHO në js/app.js (që zbatohet kudo në aplikacion), plus termat kishtarë:
  · Gjon / Gjoni / Gjonit / Gjonin            → Joan / Joani / Joanit / Joanin
  · Pal / Pali / Palit / Palin                → Pavël / Pavli / Pavlit / Pavlin
  · Jezus / Jezusi / Jezusit / Jezusin, Jesu  → Jisu / Jisui / Jisuit / Jisuin
  · Nëna e Zotit / Nënës së Zotit, Theotokos  → Hyjlindësja / Hyjlindëses
  · Mesha Hyjnore, Liturgjia e Shenjtë         → Liturgjia Hyjnore
  · peshkop / ipeshkv, kryepiskop             → episkop, kryepeshkop
  · metropolit                                 → mitropolit
  · jeront                                     → jerond
Përdorimi:
  py -X utf8 tools\ortografia_orthodhokse.py "tekst"           (provë)
  py -X utf8 tools\ortografia_orthodhokse.py --skedar titrat.vtt (filtron një skedar .vtt/.srt/.json në vend)"""
import json, os, re, sys

L = r"[^\W\d_]"           # një shkronjë (çdo alfabet)
NB = rf"(?<!{L})"         # pa shkronjë para
NA = rf"(?!{L})"          # pa shkronjë pas


def _keep_case(word, repl):
    """Ruaj madhësinë e shkronjave: GJONI → JOANI, gjon → joan, Gjon → Joan."""
    if word.isupper() and len(word) > 1:
        return repl.upper()
    if word[:1].islower():
        return repl[:1].lower() + repl[1:]
    return repl[:1].upper() + repl[1:]


def _title(word, repl):
    """Titujt e nderit (Hyjlindësja, Liturgjia Hyjnore) shkruhen gjithmonë me shkronjë të madhe."""
    return repl.upper() if word.isupper() and len(word) > 1 else repl


def _rx(pat, flags=0):
    return re.compile(pat, flags)


# (rregulli, zëvendësimi) · zëvendësimi mund të jetë funksion
FORMS = {'jezu': 'Jisu', 'jezus': 'Jisu', 'jesu': 'Jisu', 'jesus': 'Jisu', 'jisus': 'Jisu', 'jezui': 'Jisui', 'jezusi': 'Jisui', 'jesui': 'Jisui', 'jesusi': 'Jisui', 'jisusi': 'Jisui', 'jesuj': 'Jisui', 'jezuit': 'Jisuit', 'jezusit': 'Jisuit', 'jesuit': 'Jisuit', 'jesusit': 'Jisuit', 'jisusit': 'Jisuit', 'jesujt': 'Jisuit', 'jezuin': 'Jisuin', 'jezusin': 'Jisuin', 'jesuin': 'Jisuin', 'jesusin': 'Jisuin', 'jisusin': 'Jisuin', 'jesune': 'Jisuin', 'jesunë': 'Jisuin', 'jesun': 'Jisuin', 'pal': 'Pavël', 'pali': 'Pavli', 'palit': 'Pavlit', 'palin': 'Pavlin', 'gjon': 'Joan', 'gjoni': 'Joani', 'gjonit': 'Joanit', 'gjonin': 'Joanin', 'gjona': 'Joana', 'famulli': 'enori', 'famullia': 'enoria', 'famullisë': 'enorisë', 'famullinë': 'enorinë', 'famullie': 'enorie', 'famullitë': 'enoritë', 'famullit': 'enorit', 'famullive': 'enorive'}

PROTECTED = re.compile(
    r"((?:(?:https?|ftp|file|content|blob)://|mailto:|www\.|#/)[^\s<>\"“”«»]+"
    r"|[\w.+%-]+@[\w.-]+\.[^\W\d_]{2,}"
    r"|(?:(?<!\w)/|(?:\.?\.?/)?(?:data|img|images|assets|pdf|js|subtitles)/)[\w.%/-]+"
    r"|\b[\w.%-]+\.(?:json|vtt|txt|pdf|jpe?g|webp|png|mp[34]|html)\b"
    r"|\bGjon(?:i|it|in)?[ \t]+(?:Buzuk\w*|Kastriot\w*|Berish\w*|Karm\w*|Gazull\w*|Bakërxhi\w*)\b"
    r"|\bPal(?:i|it|in)?[ \t]+(?:Engjëll\w*|Dukagjin\w*|Emil\w*|Qose\w*)\b"
    r"|\bSpiro[ \t]+Gjoni\b"
    r"|\b(?:Papa\w*[ \t]+Pal(?:i|it|in)?[ \t]+[IVX]+|Gjon(?:i|it|in)?[ \t]+Pal(?:i|it|in)?[ \t]+[IVX]+)\b)", re.I)
NAMES = [
    (_rx(r"\b(shën[ \t]+)(kliment(?:i|it|in)?)(?!\w)", re.I),
     lambda m: m.group(1) + _keep_case(m.group(2), "klement" + m.group(2)[7:].lower())),
    (_rx(r"\b(?:vartholome|bartolome)(ut|un|u)?(?!\w)", re.I),
     lambda m: _keep_case(m.group(0), "bartholome" + (m.group(1).lower() if m.group(1) and m.group(1).lower() != "u" else ""))),
    (_rx(r"(?<!\w)(?:" + "|".join(sorted(FORMS, key=len, reverse=True)) + r")(?!\w)", re.I),
     lambda m: _keep_case(m.group(0), FORMS[m.group(0).lower()])),
    (_rx(r"\bkryepiskop(?=(?:i|it|in|ë|ët|ëve|atë|ate|ata|atën|atës|al|ale)?(?!\w))", re.I),
     lambda m: _keep_case(m.group(0), "kryepeshkop")),
    (_rx(r"\bmetropolit(?:an)?(?=(?:i|it|in|ë|ët|ëve)?(?!\w))", re.I),
     lambda m: _keep_case(m.group(0), "mitropolit")),
    (_rx(r"\bpsalmodi(?=(?:a|së|në|e|të|ve)?(?!\w))", re.I), lambda m: _keep_case(m.group(0), "psalmodhi")),
    (_rx(r"\bDioqeza e Korçës\b", re.I), lambda m: _keep_case(m.group(0), "Mitropolia e Korçës")),
]

TERMS = [
    # Hyjlindësja
    (_rx(rf"{NB}Nëna e (?:Zotit|Perëndisë){NA}", re.I), lambda m: _title(m.group(0), "Hyjlindësja")),
    (_rx(rf"{NB}Nënën e (?:Zotit|Perëndisë){NA}", re.I), lambda m: _title(m.group(0), "Hyjlindësen")),
    (_rx(rf"{NB}Nënës së (?:Zotit|Perëndisë){NA}", re.I), lambda m: _title(m.group(0), "Hyjlindëses")),
    (_rx(rf"{NB}Th?eotoko(?:s|u|n){NA}", re.I), lambda m: _title(m.group(0), "Hyjlindësja")),
    # Liturgjia Hyjnore
    (_rx(rf"{NB}Mesha (?:Hyjnore|e Shenjtë){NA}", re.I), lambda m: _title(m.group(0), "Liturgjia Hyjnore")),
    (_rx(rf"{NB}Meshën (?:Hyjnore|e Shenjtë){NA}", re.I), lambda m: _title(m.group(0), "Liturgjinë Hyjnore")),
    (_rx(rf"{NB}Meshës (?:Hyjnore|së Shenjtë){NA}", re.I), lambda m: _title(m.group(0), "Liturgjisë Hyjnore")),
    (_rx(rf"{NB}Liturgjia e Shenjtë{NA}"), "Liturgjia Hyjnore"),
    (_rx(rf"{NB}Liturgjinë e Shenjtë{NA}"), "Liturgjinë Hyjnore"),
    (_rx(rf"{NB}Liturgjisë së Shenjtë{NA}"), "Liturgjisë Hyjnore"),
    # Episkop (përfshi trajtat geg «ipeshkv»)
    (_rx(rf"{NB}(peshkop|ipeshkv)", re.I), lambda m: _keep_case(m.group(0), "episkop")),
    # Thesalonikasve (letrat e Pavlit), jo «Selanikasve»
    (_rx(rf"{NB}selanikasve{NA}", re.I), lambda m: _keep_case(m.group(0), "thesalonikasve")),
    # Pohues, jo «konfesor» (Shën Maksimi Pohuesi): konfesor/i/it/in/ë/ët/ëve → pohues/i/it/in/–/it/ve
    (_rx(rf"{NB}(konfesor)(ëve|eve|ët|et|ja|es|en|it|in|ë|i|e)?{NA}", re.I),
     lambda m: _keep_case(m.group(1), "pohues") + {"": "", "i": "i", "it": "it", "in": "in", "ë": "", "ët": "it", "et": "it", "ëve": "ve", "eve": "ve", "e": "e", "ja": "ja", "es": "es", "en": "en"}[(m.group(2) or "").lower()]),
    # Jerondi
    (_rx(rf"{NB}jeront", re.I), lambda m: _keep_case(m.group(0), "jerond")),
    # Perëndia (përkthyesit automatikë japin «All-llahu» nga korpuset islame)
    (_rx(rf"{NB}All?-?l?l?ah(u|ut|un|)?{NA}"), lambda m: "Perëndi" + {"u": "a", "ut": "së", "un": "në", "": ""}[m.group(1) or ""]),
    (_rx(rf"{NB}ALL?-?L?L?AH(U|UT|UN|)?{NA}"), lambda m: "PERËNDI" + {"U": "A", "UT": "SË", "UN": "NË", "": ""}[m.group(1) or ""]),
    # shenjat muzikore të titrave
    (_rx(r"♫"), "–"), (_rx(r"♪"), ""),
    # Shndërrimi
    (_rx(r"shpërfytyr"), "shndërr"), (_rx(r"Shpërfytyr"), "Shndërr"), (_rx(r"SHPËRFYTYR"), "SHNDËRR"),
]


def orthodox(text, terms=True):
    """Kthen tekstin me ortografinë orthodhokse. E sigurt për t'u zbatuar disa herë (idempotente)."""
    if not text or not isinstance(text, str):
        return text
    parts = PROTECTED.split(text)
    for i in range(0, len(parts), 2):
        for rx, to in NAMES + (TERMS if terms else []):
            parts[i] = rx.sub(to, parts[i])
    t = "".join(parts)
    return re.sub(r"[ \t]{2,}", " ", t) if "♪" in text else t


TIME_LINE = re.compile(r"^\s*\d{1,2}:\d\d(?::\d\d)?[.,]\d{3}\s*-->")


def orthodox_subs(vtt):
    """Zbaton filtrin vetëm te rreshtat e tekstit të titrave (jo te kohët, numrat, WEBVTT)."""
    out = []
    for line in vtt.split("\n"):
        s = line.strip()
        if not s or TIME_LINE.match(s) or s.isdigit() or s.startswith(("WEBVTT", "NOTE", "Kind:", "Language:", "STYLE")):
            out.append(line)
        else:
            out.append(orthodox(line))
    return "\n".join(out)


def orthodox_item(x):
    """Filtron një titull të Kinemasë (film ose serial) dhe episodet e tij, në vend."""
    for k in ("titulli", "pershkrimi"):
        if isinstance(x.get(k), str):
            x[k] = orthodox(x[k])
    for e in x.get("episodet") or []:
        for k in ("titulli", "pershkrimi"):
            if isinstance(e.get(k), str):
                e[k] = orthodox(e[k])
    return x


def _selftest():
    cases = {
        "Ungjilli sipas Gjonit": "Ungjilli sipas Joanit",
        "Shën Gjon Gojarti dhe GJONI": "Shën Joan Gojarti dhe JOANI",
        "Pjetri dhe Pali; letra e Palit": "Pjetri dhe Pavli; letra e Pavlit",
        "Apostulli Pal": "Apostulli Pavël",
        "Zoti Jezus Krisht, Jezusi i Nazaretit, Nëna e Jezusit": "Zoti Jisu Krisht, Jisui i Nazaretit, Hyjlindësja e Jisuit".replace("Hyjlindësja e Jisuit", "Nëna e Jisuit"),
        "Jezu Krishti": "Jisu Krishti",
        "Jezui shkoi me Jezuin": "Jisui shkoi me Jisuin",
        "me Pavlin dhe nënën e Zotit": "me Pavlin dhe Hyjlindësen",
        "Nëna e Zotit dhe ikona e Nënës së Zotit": "Hyjlindësja dhe ikona e Hyjlindëses",
        "Mesha Hyjnore u kremtua nga Kryepeshkopi dhe peshkopët": "Liturgjia Hyjnore u kremtua nga Kryepeshkopi dhe episkopët",
        "Metropoliti dhe jeronti": "Mitropoliti dhe jerondi",
        "Gjon Buzuku dhe Pal Engjëlli": "Gjon Buzuku dhe Pal Engjëlli",
        "Kryepiskopi, Metropolitani dhe famullia": "Kryepeshkopi, Mitropoliti dhe enoria",
        "https://example.org/Gjon/Pal": "https://example.org/Gjon/Pal",
        "Shën Klimenti; i Shën Klimentit; Episkopi Kliment": "Shën Klementi; i Shën Klementit; Episkopi Kliment",
        "Patriarku Bartolomeu; fjalimi i Bartolomeut": "Patriarku Bartholome; fjalimi i Bartholomeut",
        "Patriarku Vartholomeu; njoftimi i Vartholomeut": "Patriarku Bartholome; njoftimi i Bartholomeut",
        "Psalmodia dhe psalmodisë": "Psalmodhia dhe psalmodhisë",
        "Palma, Gjonaj, Jezusalem": "Palma, Gjonaj, Jezusalem",
        "♪ Lavdi ♪": " Lavdi ",
    }
    bad = 0
    for a, b in cases.items():
        r = orthodox(a)
        if r != b:
            bad += 1
            print("✗", a, "→", r, "(pritej:", b + ")")
        if orthodox(r) != r:
            bad += 1
            print("✗ jo idempotent:", r)
    print("Prova:", len(cases) - bad, "/", len(cases), "në rregull")
    return bad == 0


def main(argv):
    if not argv or argv[0] == "--prove":
        return 0 if _selftest() else 1
    if argv[0] == "--skedar":
        for p in argv[1:]:
            t = open(p, encoding="utf-8-sig").read()
            if p.lower().endswith(".json"):
                d = json.loads(t)
                for x in d.get("items", []) if isinstance(d, dict) else d:
                    orthodox_item(x)
                new = json.dumps(d, ensure_ascii=False, indent=1)
            else:
                new = orthodox_subs(t)
            if new != t:
                open(p, "w", encoding="utf-8").write(new)
                print("u filtrua:", p)
        return 0
    print(orthodox(" ".join(argv)))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
