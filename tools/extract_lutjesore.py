"""Shërbesa e Kungimit (para dhe pas) dhe Himni Akathist nga PDF → data/kungimi.json, data/akathisti.json
Teksti mbetet fjalë për fjalë; hiqen vetëm kokat e faqeve, numrat e faqeve dhe ndarjet me vizë në fund të rreshtit.
Përdorimi: py -I -X utf8 tools/extract_lutjesore.py "<Shërbesa e kungimit.pdf>" "<himni akathist.pdf>" """
import json, os, re, sys
import pymupdf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RUNNING = re.compile(r"^(OROLOGJIO I MADH|PËRGATITJA PËR KUNGIMIN HYJNORE?|URATA PAS KUNGATËS SË SHENJTË|~+|\d{1,3})$")
HEAD = re.compile(r"^(KANONI|PSALMI \d+|Psalmi \d+|Ode [IVX]+.*|Urata [IVX]+.*|URATA E FALËNDERIMIT|PAS KUNGATËS SË SHENJTË|Ndenjësore.*|Kondaku.*|Troparet|STANCA .*|Tingull.*|HIMNI AKATHIST|Lutje .*|Lutja .*|Dhoksologjia.*|Kanoni.*)$")
ROLE = re.compile(r"^(Prifti|Lexuesi|Kori|Dhjaku)\s*:\s*(.*)$", re.S)


REFRAIN = re.compile(r"^(Lavdi më Ty, o Perëndia ynë, lavdi më Ty\.|E Përmbishenjtë Hyjlindëse, shpëtona\.|Lavdi Atit e Birit edhe Shpirtit të Shenjtë\.|Tani e përherë e në jetë të jetëve\. Amin\.)$")
LINE_HEAD = re.compile(r"^(KANONI|PSALMI \d+|Psalmi \d+|Ode [IVX]+\.?.*|Urata [IVX]+.*|URATA E FALËNDERIMIT|PAS KUNGATËS SË SHENJTË|Ndenjësore\..*|Shkurtore .*|Troparet|STANCA .*|Tingull(i)? T?\.? ?[IV].*|HIMNI AKATHIST)$")


def blocks_of(pdf, first_title=None):
    """Rresht për rresht: titujt, refrenet, udhëzimet (italik) dhe paragrafët (dhëmbëzim / rresht i shkurtër)."""
    doc = pymupdf.open(pdf)
    out, buf, kind = [], [], None
    prev_x0, prev_x1, prev_t = None, None, ""

    def flush():
        nonlocal buf, kind
        if buf:
            txt = ""
            for ln in buf:
                if txt.endswith("\u00ad") or (txt.endswith("-") and ln[:1].islower()):
                    txt = txt.rstrip("\u00ad-") + ln
                else:
                    txt = (txt + " " + ln) if txt else ln
            out.append((re.sub(r"\s+", " ", txt.replace("\u00ad", "")).strip(), kind == "i"))
        buf, kind = [], None

    for pi in range(doc.page_count):
        page_lines = []
        for b in doc[pi].get_text("dict")["blocks"]:
            for l in b.get("lines", []):
                t = "".join(sp["text"] for sp in l["spans"]).strip()
                if not t:
                    continue
                n = sum(len(sp["text"].strip()) for sp in l["spans"]) or 1
                it = sum(len(sp["text"].strip()) for sp in l["spans"] if "Italic" in sp["font"] or "Oblique" in sp["font"]) / n > 0.6
                page_lines.append((l["bbox"][1], l["bbox"][0], l["bbox"][2], t, it))
        page_lines.sort(key=lambda x: (round(x[0]), x[1]))
        xs = sorted(x[1] for x in page_lines if len(x[3]) > 30)
        left = xs[len(xs) // 5] if xs else 0
        for y, x0, x1, t, it in page_lines:
            if RUNNING.match(t) or re.fullmatch(r"~+", t):
                continue
            t2 = t.replace("\u00ad", "")
            if LINE_HEAD.match(t2) or REFRAIN.match(t2) or re.match(r"^(Sipas( irmosit)?:)", t2) or ROLE.match(t2):
                flush()
                if ROLE.match(t2) or re.match(r"^(Sipas( irmosit)?:)", t2):
                    buf, kind = [t], ("i" if re.match(r"^Sipas", t2) else None)
                    if re.match(r"^Sipas", t2):
                        flush()
                else:
                    out.append((t2, False))
                prev_x0, prev_x1, prev_t = x0, x1, t
                continue
            indent = x0 > left + 8
            short_end = prev_t and re.search(r"[.!?»”:]\s*$", prev_t) and prev_x1 is not None and prev_x1 < (max(x[2] for x in page_lines) - 40)
            if buf and (indent or short_end or (it and kind != "i") or (not it and kind == "i")):
                flush()
            if not buf:
                kind = "i" if it else None
            buf.append(t)
            prev_x0, prev_x1, prev_t = x0, x1, t
    flush()
    return out


def to_blocks(raw):
    res = []
    for txt, ital in raw:
        m = ROLE.match(txt)
        if m:
            res.append({"t": "role", "who": m.group(1), "x": m.group(2).strip()}); continue
        if (HEAD.match(txt) or LINE_HEAD.match(txt)) and len(txt) < 80 and not REFRAIN.match(txt):
            res.append({"t": "h", "x": txt}); continue
        if ital:
            res.append({"t": "rubric", "x": txt}); continue
        res.append({"t": "p", "x": txt})
    # bashko vazhdimet që nisin me shkronjë të vogël (bllok i ndarë nga faqja)
    out = []
    for b in res:
        if out and b["t"] in ("p", "rubric") and b["x"][:1].islower() and out[-1]["t"] in ("p", "role"):
            out[-1]["x"] += " " + b["x"]
        else:
            out.append(b)
    return out


def main(kung_pdf, akat_pdf):
    kb = to_blocks(blocks_of(kung_pdf))
    i = next(k for k, b in enumerate(kb) if b["t"] == "h" and b["x"].startswith("URATA E FALËNDERIMIT"))
    before = [b for b in kb[:i] if not (b["t"] == "h" and b["x"].startswith("PËRGATITJA"))]
    after = kb[i:]
    title_b = next((b for b in before if b["t"] == "p" and "PËRGATITJA" in b["x"]), None)
    kung = {"title": "Kungimi Hyjnor", "sections": [
        {"title": "Para Kungimit", "items": [{"title": "Përgatitja për Kungimin Hyjnor", "ref": "Kanoni, Psalmet dhe Uratat e Kungimit", "blocks": before}]},
        {"title": "Pas Kungimit", "items": [{"title": "Urata e falënderimit pas Kungatës së Shenjtë", "ref": "Uratat I–V dhe “Tani përlëshoje…”", "blocks": after}]},
    ]}
    json.dump(kung, open(os.path.join(ROOT, "data", "kungimi.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    ab = to_blocks(blocks_of(akat_pdf))
    # hiq faqen e titullit (botimi) — teksti nis me “Prifti: I bekuar…”
    s = next(k for k, b in enumerate(ab) if b["t"] == "role")
    akat = {"title": "Himni Akathist", "sections": [{"title": "Himni Akathist", "items": [
        {"title": "Himni Akathist", "ref": "“Përshëndetjet” drejtuar Hyjlindëses së Përmbikulluar · me Pasdarkën e Vogël", "blocks": ab[s:]}]}]}
    json.dump(akat, open(os.path.join(ROOT, "data", "akathisti.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    for name, d in (("kungimi", kung), ("akathisti", akat)):
        for sec in d["sections"]:
            for it in sec["items"]:
                c = {}
                for b in it["blocks"]: c[b["t"]] = c.get(b["t"], 0) + 1
                print(name, "|", it["title"], c)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
