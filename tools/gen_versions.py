"""Gjeneron data/versions.json: shenjat (hash) e çdo skedari që aplikacioni mund ta marrë nga GitHub pa APK të re.

  code : index.html, sw.js, manifest.webmanifest, js/*.js, css/*.css, img/<skedarët e rrënjës>   (OTA e kodit)
  data : data/<emri>.json                                                                         (tekstet: Psaltiri, Ungjilli, lajme...)
  app  : një shenjë e vetme për të gjithë kodin

Gjithashtu rindërton data/<emri>.js nga data/<emri>.json (aplikacioni ngarkon .js; kështu një ndryshim vetëm te .json
në GitHub arrin edhe te versioni web). Përdorimi (nga rrënja e depos):   py -X utf8 tools/gen_versions.py [rrënja] [--no-js] [--min-apk=107]
Hash-et llogariten pa dallimin CRLF/LF, që Windows dhe GitHub Actions të japin të njëjtën shenjë."""
import glob, hashlib, json, os, re, sys

args = [a for a in sys.argv[1:] if not a.startswith("--")]
ROOT = os.path.abspath(args[0]) if args else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAKE_JS = "--no-js" not in sys.argv
TEXT = (".html", ".js", ".css", ".json", ".svg", ".webmanifest")
# këto kanë mënyrën e tyre të sinkronizimit ose nuk janë tekste të aplikacionit
DATA_SKIP = re.compile(r"^(versions|imazhet.*|shenjtoret_dites|vcs_.*)$")
JS_SKIP = re.compile(r"^(imazhet.*|shenjtoret_dites|vcs_.*)$")   # imazhet.js ka filtër të veçantë (tools/build_data.py)


def h(path):
    b = open(path, "rb").read()
    if path.lower().endswith(TEXT):
        b = b.replace(b"\r\n", b"\n")
    return hashlib.sha1(b).hexdigest()[:12]


def rel(p):
    return os.path.relpath(p, ROOT).replace("\\", "/")


code = {}
for p in ["index.html", "sw.js", "manifest.webmanifest"]:
    if os.path.isfile(os.path.join(ROOT, p)):
        code[p] = h(os.path.join(ROOT, p))
for pat in ["js/*.js", "css/*.css", "img/*.svg", "img/*.png", "img/*.webp", "img/*.jpg"]:
    for f in sorted(glob.glob(os.path.join(ROOT, pat))):
        code[rel(f)] = h(f)

data = {}
for f in sorted(glob.glob(os.path.join(ROOT, "data", "*.json"))):
    name = os.path.splitext(os.path.basename(f))[0]
    if DATA_SKIP.match(name):
        continue
    d = json.load(open(f, encoding="utf-8"))          # JSON i prishur ndalon këtu, jo te përdoruesit
    data[name] = {"h": h(f), "n": os.path.getsize(f)}
    if MAKE_JS and not JS_SKIP.match(name):
        js = "window.FS_DATA=window.FS_DATA||{};FS_DATA[" + json.dumps(name) + "]=" + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + ";\n"
        jp = os.path.join(ROOT, "data", name + ".js")
        old = open(jp, encoding="utf-8").read() if os.path.isfile(jp) else None
        if old is None or json.loads(old[old.index("]=") + 2:].rstrip().rstrip(";")) != d:
            open(jp, "w", encoding="utf-8", newline="\n").write(js)
            print("rindërtuar", name + ".js")

app = hashlib.sha1("\n".join(f"{k}:{code[k]}" for k in sorted(code)).encode()).hexdigest()[:12]
MINAPK = next((int(a.split("=")[1]) for a in sys.argv if a.startswith("--min-apk=")), 0)   # versionCode i APK-së më të vjetër që e pranon këtë kod
out = {"v": 1, "app": app, "minApk": MINAPK, "code": code, "data": data}
dst = os.path.join(ROOT, "data", "versions.json")
txt = json.dumps(out, ensure_ascii=False, separators=(",", ":"), sort_keys=True) + "\n"
if not os.path.isfile(dst) or open(dst, encoding="utf-8").read() != txt:
    open(dst, "w", encoding="utf-8", newline="\n").write(txt)
    print("data/versions.json u përditësua:", len(code), "skedarë kodi,", len(data), "të dhëna, app", app)
else:
    print("data/versions.json pa ndryshim")
