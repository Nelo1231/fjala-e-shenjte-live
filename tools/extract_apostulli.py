"""Nxjerr Apostullin (Veprat dhe Letrat e Apostujve që lexohen në Kishë) nga APOSTULLI.docx → data/apostulli.json.

Përdorimi:  py -I tools/extract_apostulli.py "APOSTULLI.docx" data/apostulli.json
"""
import json
import re
import sys

import docx

HEADER = re.compile(r"(?i)\bnga\s+(?:veprat|letra)\b.*$")
REF = re.compile(r"^[\d:,;.\s\-–]+$")
SMALL = {"e", "së", "të", "i", "në", "dhe", "pas", "ose", "nga", "për", "mbi", "deri", "me", "të"}


def nice(t):
    words = re.sub(r"\s+", " ", t).strip().lower().split()
    return " ".join(w if (i and w in SMALL) else w[:1].upper() + w[1:] for i, w in enumerate(words))


def is_caps(t):
    letters = [c for c in t if c.isalpha()]
    return len(letters) > 3 and sum(c.isupper() for c in letters) / len(letters) > 0.8


def clean(t):
    t = t.replace("\t", " ").replace("’", "'").replace("‘", "'")
    return re.sub(r"\s+", " ", t).strip()


def main(src, dst):
    doc = docx.Document(src)
    paras = [(p.style.name, p.alignment, clean(p.text)) for p in doc.paragraphs]
    sections, sec = [], None
    title, pre, cur = None, [], None

    def new_section(name):
        nonlocal sec
        sec = {"title": name, "items": []}
        sections.append(sec)

    def close():
        nonlocal cur
        if cur and cur["v"]:
            sec["items"].append(cur)
        cur = None

    def start_reading(header, ref):
        nonlocal cur, pre
        close()
        h = re.sub(r"(?i)\s*këndimi\s*", " ", header).strip(" .:")
        h = h[:1].upper() + h[1:].lower() if is_caps(h) else h
        h = re.sub(r"\b(pavlit|petros|joanit|jakovit|judhës|apostujve|apostull)\b", lambda m: m.group(0).capitalize(), h)
        h = re.sub(r"\b(romakët|korinthianët|hebrenjtë|hebrenjve|galatianët|efesianët|filipianët|kolosianëve|"
                   r"thesalonikasit|timotheun|titin|filimonin|veprat|letra|katholike)\b",
                   lambda m: m.group(0).capitalize(), h)
        h = re.sub(r"^Nga Veprat", "Nga Veprat", h)
        cur = {"title": title or (sec["title"] if sec else "Apostulli"), "ref": (h + " " + ref).strip(),
               "pre": list(pre), "v": [], "plain": True}
        pre = []

    new_section("Paravargjet e Apostullit")
    i = 0
    while i < len(paras):
        style, align, t = paras[i]
        i += 1
        if not t or i < 12:
            continue
        if style == "Heading 2" and t.lower().startswith("përmbajtja"):
            break
        if style in ("Heading 1", "Heading 2") or t == "VEPRAT E APOSTUJVE":
            close()
            if style == "Heading 1":
                continue
            new_section(nice(t))
            title, pre = None, []
            continue
        m = HEADER.search(t)
        if m and len(t) < 200:
            before = t[:m.start()].strip()
            if before:
                pre.append(before)
            header = m.group(0)
            mref = re.search(r"([\d][\d:,;.\s\-–]*)$", header)
            ref = ""
            if mref:
                ref = mref.group(1).strip(" .")
                header = header[:mref.start()]
            elif i < len(paras) and REF.match(paras[i][2] or "x"):
                ref = paras[i][2].strip(" .")
                i += 1
            start_reading(header, ref)
            continue
        if REF.match(t) and cur is not None and not cur["v"]:
            cur["ref"] = (cur["ref"] + " " + t).strip()
            continue
        long_text = align is not None and int(align) == 3 or len(t) > 160
        if cur is not None and long_text and not t.startswith(("Paravargu", "Tjetër")):
            prev = cur["v"][-1] if cur["v"] else ""
            if prev and (not re.search(r"[.!?»\"”:;)]$", prev) or t[:1].islower()):
                cur["v"][-1] = prev + " " + t
            else:
                cur["v"].append(t)
            continue
        # titull dite / kujtimi i shenjtorit
        if (style in ("Heading 3", "Heading 4") or is_caps(t)) and not t.startswith(("Paravargu", "Vargu", "Varg")) \
                and len(t) < 260:
            close()
            if pre and title:
                kind = "Paravargu" if any(p.startswith("Paravargu") for p in pre) else "Shënim"
                sec["items"].append({"title": title, "ref": kind, "v": list(pre), "plain": True, "pre": []})
            title = nice(t) if is_caps(t) else t
            pre = []
            continue
        # paravargu, vargu, shënime ("Të Dielën e Tridhjetë, fq. 188")
        if cur is not None and cur["v"]:
            close()
        see = re.match(r"^(.*?),?\s*fq\.?\s*\d+\.?$", t)
        if see and title:
            sec["items"].append({"title": title, "ref": "Shih leximin e: " + see.group(1).strip(" ,."),
                                 "pre": list(pre), "v": ["Lexohet Apostulli i: " + see.group(1).strip(" ,.") + "."],
                                 "plain": True, "see": True})
            pre = []
            continue
        pre.append(t)
    close()
    sections = [s for s in sections if s["items"]]
    out = {
        "title": "Apostulli",
        "source": "Apostulli — Veprat dhe Letrat e Apostujve të Shenjtë që lexohen gjatë gjithë vitit në Kishë",
        "sections": sections,
    }
    with open(dst, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    n = sum(len(s["items"]) for s in sections)
    print(f"{len(sections)} seksione, {n} lexime, {sum(1 for s in sections for it in s['items'] if it.get('see'))} referenca")
    for s in sections:
        print(" ", s["title"], len(s["items"]))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
