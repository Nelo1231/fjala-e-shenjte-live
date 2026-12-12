"""Nxjerr tekstin e kanoneve (pa komentet) nga "The Seven Ecumenical Councils" (Schaff, NPNF II/14, domen publik),
skedari tekst i CCEL: https://www.ccel.org/ccel/s/schaff/npnf214/cache/npnf214.txt
Përdorimi:  py -I -X utf8 tools/extract_kanonet.py <npnf214.txt> <rreshti_i_titullit> <emri> > dalja.json"""
import json, re, sys

ROMAN = re.compile(r"^\s{3}Canon ([IVXLC]+)\.\s*$")


def extract(lines, start, stop_markers=("The Canons of", "Canons of the One Hundred")):
    out, cur, buf = [], None, []
    i = start + 1
    while i < len(lines):
        ln = lines[i]
        if i > start + 3 and any(ln.strip().startswith(m) for m in stop_markers) and not ROMAN.match(ln):
            break
        m = ROMAN.match(ln)
        if m:
            if cur and buf:
                out.append({"n": cur, "en": " ".join(" ".join(buf).split())})
            cur, buf = m.group(1), []
        elif cur is not None:
            s = ln.strip()
            if s in ("Notes.",) or s.startswith("Ancient Epitome") or s.startswith("Excursus") or s.startswith("Balsamon") or s.startswith("Zonaras"):
                if buf:
                    out.append({"n": cur, "en": " ".join(" ".join(buf).split())})
                cur, buf = None, []
            elif s and not s.startswith("___"):
                buf.append(re.sub(r"\[\d+\]", "", s))
            elif not s and buf and buf[-1] != "":
                buf.append("")
        i += 1
    if cur and buf:
        out.append({"n": cur, "en": " ".join(" ".join(buf).split())})
    # vetëm herën e parë që del çdo kanon (komentet përsërisin numrat)
    seen, res = set(), []
    for c in out:
        if c["n"] not in seen:
            seen.add(c["n"])
            res.append(c)
    return res


if __name__ == "__main__":
    lines = open(sys.argv[1], encoding="utf-8", errors="replace").read().splitlines()
    res = extract(lines, int(sys.argv[2]) - 1)
    json.dump({"emri": sys.argv[3], "kanonet": res}, sys.stdout, ensure_ascii=False, indent=1)
