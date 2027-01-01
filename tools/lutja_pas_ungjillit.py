#!/usr/bin/env python3
"""Lutja statike e Mëngjesores: tekst i miratuar vendor, jo ripërkthim."""
import re

LUTJA = "O Perëndi, shpëtoje popullin tënd dhe bekoje trashëgimin tënd. Vështroje botën tënde me mëshirë e dhembshuri. Lartësoje fuqinë e të krishterëve orthodhoksë dhe dërgo mbi ne mëshirat e tua të pasura, me ndërmjetimet e Zonjës sonë të pacenuar Hyjlindëses dhe gjithmonë Virgjërës Mari, me fuqinë e Kryqit të çmuar dhe jetëbërës, me mbrojtjet e Fuqive qiellore të çmuara dhe të patrup, me lutjet e të nderuarit, të lavdëruarit profetit, pararendësit dhe pagëzorit Joan; të Apostujve të shenjtë të lavdëruar dhe të dëgjuar; të etërve tanë të shenjtë, mësuesve të mëdhenj ekumenikë dhe hierarkëve, Vasilit të Madh, Grigor Teologut dhe Joan Gojartit; patriarkëve të Aleksandrisë, Athanasit, Kirillit dhe Joan Përdëllimtarit; të çudibërësve, shën Nikollës Kryepeshkopit të Mirës së Likisë dhe shën Spiridhonit peshkopit të Trimithundës; të martirëve të shenjtë, të lavdëruar dhe mundës të shkëlqyer; të etërve tanë oshënarë dhe hyjprurës, të martirëve të shenjtë, të lavdëruar e të mëdhenj Gjergj Tropeprurësit, Dhimitër Mirovlitit, Theodhor Tironit dhe Theodhor Stratillatit; të Hyjprindërve të shenjtë e të drejtë Joakim dhe Anës; dhe të gjithë shenjtorëve të tu. Ty të lutemi, o i vetëm i shumë mëshirshëm Zot, dëgjona ne mëkatarët që po të lutemi dhe mëshirona."
THIRRJA = "Me mëshirën dhe dhembshuritë dhe njeridashjen e Birit tënd të vetëmlindur, me të Cilin je i bekuar, bashkë me Shpirtin tënd të Tërëshenjtë, të mirë dhe jetëbërës, tani e përherë e në jetë të jetëve."
PERGJIGJJA = "Mëshiro, o Zot. (12 herë)"
AMIN = "Amin."
FUNDI = "; dhe të gjithë shenjtorëve të tu."
CLERGY = {"Prifti", "Dhjaku"}
SINGERS = {"Psalti", "Lexuesi", "Kori", "Psaltët"}

def lines(cfg=None):
    """Use only at the rubric-confirmed place. Optional commemoration is exact supplied text."""
    cfg = cfg or {}
    role = cfg.get("role", "Prifti")
    amin = cfg.get("amin", "Psalti")
    saints = cfg.get("shenjtoret", "").strip().rstrip(";")
    if role not in CLERGY or amin not in SINGERS or "\n" in saints or "|" in saints:
        raise ValueError("Konfigurim i pasaktë për lutjen statike.")
    text = LUTJA.replace(FUNDI, "; " + saints + FUNDI, 1) if saints else LUTJA
    return [role + "!|" + text, "Psalti!|" + PERGJIGJJA, "Prifti!|" + THIRRJA, amin + "!|" + AMIN]

def validate_matins(blocks, name="Mëngjesorja"):
    """Reject omissions, repetitions or incorrect order in dated Matins source; never inject blindly."""
    def txt(b):
        return str(b.get("text", "")).strip()
    def norm(s):
        return " ".join(s.casefold().replace(",", " ").replace(".", " ").split())
    starts = [i for i,b in enumerate(blocks) if
              re.match(r"^(O Perëndi,? shpëtoje? popullin tënd|Shpëto,? o Perëndi,? popullin tënd)", txt(b), re.I)
              and "vështroje botën" in txt(b).casefold()]
    gospels = [i for i,b in enumerate(blocks) if b.get("kind") in {"heading","sub"} and "ungjill" in txt(b).casefold()]
    if gospels and not starts:
        raise ValueError(f"{name}: mungon lutja «O Perëndi, shpëtoje popullin tënd» pas Ungjillit.")
    if len(starts) > 1:
        raise ValueError(f"{name}: lutja statike është përsëritur.")
    if not starts:
        return False
    i = starts[0]
    if gospels and i <= gospels[-1]:
        raise ValueError(f"{name}: lutja statike duhet pas Ungjillit mëngjesor.")
    # Text may be divided into multiple source paragraphs. Find its concluding petition.
    end = next((n for n in range(i,min(i+5,len(blocks))) if
                "mëshirona" in txt(blocks[n]).casefold() and "mëkatar" in txt(blocks[n]).casefold()), None)
    if end is None or end+3 >= len(blocks):
        raise ValueError(f"{name}: lutja ose përgjigjet pas saj janë të paplota.")
    response, call, amin = blocks[end+1:end+4]
    rep = txt(response) + " " + " ".join(str(x) for x in response.get("refs", []))
    if not (norm(txt(response)).startswith("mëshiro o zot") and re.search(r"\b12\s*herë\b",rep,re.I)):
        raise ValueError(f"{name}: pas lutjes duhen 12 «Mëshiro, o Zot».")
    if not norm(txt(call)).startswith(norm("Me mëshirën dhe dhembshuritë dhe njeridashjen e Birit tënd të vetëmlindur")) or not norm(txt(call)).endswith("në jetë të jetëve"):
        raise ValueError(f"{name}: mungon thirrja e plotë e priftit.")
    if norm(txt(amin)) != "amin":
        raise ValueError(f"{name}: mungon «Amin» pas thirrjes.")
    return True

if __name__ == "__main__":
    import argparse, json
    from pathlib import Path
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, default=Path(__file__).resolve().parent.parent / "data")
    args = parser.parse_args()
    total = present = 0
    for file in sorted(args.data.glob("sherbesa-ditore-20*.json")):
        root = json.loads(file.read_text(encoding="utf-8"))
        matins = root.get("men")
        if not matins:
            continue
        for variant, svc in [("normal", matins), *matins.get("alternates", {}).items()]:
            total += 1
            present += validate_matins(svc["blocks"], file.name + " / " + variant)
    print(f"Mëngjesore të kontrolluara: {total}; me lutjen statike: {present}.")
