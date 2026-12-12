# -*- coding: utf-8 -*-
r"""Shton një pjesë të rishkruar të Nolit te data\noli_tekst.json (+ .js).

  py -X utf8 tools\noli_tekst_shto.py <libri/pjesa> <skedari.txt>

Skedari .txt ka një bllok në rresht, me shenjën e llojit para tij:
  s| Pjesa e shërbesës (p.sh. «PSALMI 104.»)      h| titull        r| rubrikë (e pjerrët)
  p| tekst                                        q| varg i veçuar  #| shënimi ynë (del në fund)
Rreshtat bosh dhe ata që nisin me «//» anashkalohen. «\n» brenda rreshtit = rresht i ri.

Rregulli i rishkrimit (krahasuar faqe për faqe me skanimin):
  · fjalët e Nolit mbeten siç janë, edhe theksat (á é í ó ú);
  · shkronja «ɛ» e shtypit të Nolit shkruhet «ë»;
  · tekstet e pjerrëta (rubrikat) mbeten siç janë shtypur: shtypi i kohës s'kishte «ë» të pjerrët;
  · fjalët e ndara në fund të rreshtit bashkohen; shkronjat e ndara (s h k r o n j a) bashkohen."""
import datetime
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "noli_tekst.json")


def main(key, path):
    blocks, notes = [], []
    for ln in open(path, encoding="utf-8").read().splitlines():
        ln = ln.strip()
        if not ln or ln.startswith("//"):
            continue
        k, _, x = ln.partition("|")
        x = x.strip().replace("\\n", "\n")
        if k == "#":
            notes.append(x)
        elif k in ("s", "h", "r", "p", "q", "g", "t"):
            blocks.append([k, x])
        else:
            raise SystemExit(f"Rresht pa lloj: {ln[:60]}")
    try:
        doc = json.load(open(OUT, encoding="utf-8"))
    except Exception:
        doc = {"parts": {}}
    doc.setdefault("parts", {})[key] = {"b": blocks, "note": " ".join(notes) or None,
                                       "at": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")}
    doc["updated"] = doc["parts"][key]["at"]
    json.dump(doc, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    with open(OUT[:-5] + ".js", "w", encoding="utf-8") as f:
        f.write('window.FS_DATA=window.FS_DATA||{};FS_DATA["noli_tekst"]=' + json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + ";")
    return f"{key}: {len(blocks)} blloqe · {len(doc['parts'])} pjesë të rishkruara gjithsej"


if __name__ == "__main__":
    print(main(sys.argv[1], sys.argv[2]))
