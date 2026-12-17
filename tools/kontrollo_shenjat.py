"""Krahason shenjat e content-version.json me skedarët data/<emri>.json (si telefoni).

Shenja: SHA-1 e skedarit me CRLF → LF, 12 shifrat e para (si tools/gen_versions.py dhe sha12 në app.js).
Del me kod 1 kur ndonjë tekst nuk përputhet ose mungon, që të përdoret edhe në workflow.

    py -X utf8 tools/kontrollo_shenjat.py [rrënja]
"""
import hashlib, json, os, sys

ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")


def h(path):
    b = open(path, "rb").read().replace(b"\r\n", b"\n")
    return hashlib.sha1(b).hexdigest()[:12]


cv = json.load(open(os.path.join(ROOT, "content-version.json"), encoding="utf-8"))
gabim = []
for name, m in sorted(cv.get("data", {}).items()):
    p = os.path.join(ROOT, "data", name + ".json")
    if not os.path.isfile(p):
        gabim.append(f"  mungon      {name}")
        continue
    hh = h(p)
    if hh != m.get("h"):
        gabim.append(f"  s'përputhet {name}: lista {m.get('h')} · skedari {hh}")
print(f"versioni {cv.get('version')} · {len(cv.get('data', {}))} tekste · {len(gabim)} pa përputhje")
print("\n".join(gabim) if gabim else "  të gjitha përputhen")
sys.exit(1 if gabim else 0)
