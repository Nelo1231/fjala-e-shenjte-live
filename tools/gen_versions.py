"""Gjeneron content-version.json (rrënja e depos): versioni i përmbajtjes dhe shenjat (hash) e çdo skedari që aplikacioni
mund ta marrë nga GitHub pa APK të re.

  data      : data/<emri>.json  → {"h": shenja, "n": madhësia}   (tekstet: Psaltiri, Ungjilli, lajme, artikuj…)
  version   : id e përmbajtjes, ndryshon vetëm kur ndryshon "data" (VVVVMMDD-OOMM-<6 shifra>, UTC)
  prev      : versioni i mëparshëm;  prevData: shenjat e tij (për "rollback")
  rollback  : (opsionale, e shton autori me dorë) "<version>" → telefonat kthejnë kopjen e atij versioni dhe nuk marrin
              asgjë të re; hiqet vetë sapo ndryshon përmbajtja (version i ri)
  code      : kanali i kodit (js/css/html): true = telefonat (APK 4.1.2 e lart) marrin edhe dizajnin/kodin vetë.
              NDEZUR me kërkesën e autorit më 14.12.2026; fiket me --code=off (telefonat kthehen te kodi i APK-së)
  codeFiles : shenjat e index.html, sw.js, js/*.js, css/*.css, img/<rrënja>  (përdoren vetëm kur code = true)
  app       : një shenjë e vetme për të gjithë kodin;  minApk: versionCode më i ulët që e pranon këtë kod

Për një version shkruhet edhe data/versions.json (forma e vjetër v1, PA kod) që lexohet si rezervë.
Rindërton gjithashtu data/<emri>.js nga data/<emri>.json (aplikacioni ngarkon .js).

Përdorimi (nga rrënja e depos):
    py -X utf8 tools/gen_versions.py [rrënja] [--no-js] [--min-apk=107] [--code=on|off] [--freeze-code] [--out=SHTEG]
--freeze-code: mban shenjat e fundit të kodit (kodi i ri ka gabim: telefonat nuk e marrin, tekstet po).
--out=SHTEG: shkruan vetëm atje (p.sh. te APK-ja gjatë ndërtimit), pa prekur depon.
Hash-et llogariten pa dallimin CRLF/LF, që Windows dhe GitHub Actions të japin të njëjtën shenjë."""
import datetime, glob, hashlib, json, os, re, sys

args = [a for a in sys.argv[1:] if not a.startswith("--")]
opt = {a[2:].split("=", 1)[0]: (a.split("=", 1)[1] if "=" in a else "1") for a in sys.argv[1:] if a.startswith("--")}
ROOT = os.path.abspath(args[0]) if args else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.abspath(opt["out"]) if opt.get("out") else None
JS_OLD = "js-old" in opt and OUT is None   # --js-old: vetëm .js-të që ekzistojnë dhe kanë mbetur pas .json-it (versioni web i lexon ato)
MAKE_JS = ("no-js" not in opt or JS_OLD) and OUT is None
TEXT = (".html", ".js", ".css", ".json", ".svg", ".webmanifest")
# këto kanë mënyrën e tyre të sinkronizimit ose nuk janë tekste të aplikacionit
DATA_SKIP = re.compile(r"^(versions|content-version|imazhet.*|shenjtoret_dites|vcs_.*)$")
JS_SKIP = re.compile(r"^(imazhet.*|shenjtoret_dites|vcs_.*)$")   # imazhet.js ka filtër të veçantë (tools/build_data.py)
DST = os.path.join(ROOT, "content-version.json")


def h(path):
    b = open(path, "rb").read()
    if path.lower().endswith(TEXT):
        b = b.replace(b"\r\n", b"\n")
    return hashlib.sha1(b).hexdigest()[:12]


def rel(p):
    return os.path.relpath(p, ROOT).replace("\\", "/")


def write(path, txt, label):
    if os.path.isfile(path) and open(path, encoding="utf-8").read() == txt:
        print(label, "pa ndryshim")
        return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "w", encoding="utf-8", newline="\n").write(txt)
    print(label, "u shkrua")


code = {}
for p in ["index.html", "sw.js", "manifest.webmanifest"]:
    if os.path.isfile(os.path.join(ROOT, p)):
        code[p] = h(os.path.join(ROOT, p))
for pat in ["js/*.js", "css/*.css", "img/*.svg", "img/*.png", "img/*.webp", "img/*.jpg"]:
    for f in sorted(glob.glob(os.path.join(ROOT, pat))):
        code[rel(f)] = h(f)

data = {}
# data/sherbesa_el/*.json: tekstet greke të shërbesave (emri "sherbesa_el/<data>", ngarkohen me load())
for f in sorted(glob.glob(os.path.join(ROOT, "data", "*.json"))) + sorted(glob.glob(os.path.join(ROOT, "data", "sherbesa_el", "*.json"))):
    name = os.path.splitext(os.path.relpath(f, os.path.join(ROOT, "data")).replace("\\", "/"))[0]
    if DATA_SKIP.match(name):
        continue
    d = json.load(open(f, encoding="utf-8"))          # JSON i prishur ndalon këtu, jo te përdoruesit
    data[name] = {"h": h(f), "n": os.path.getsize(f)}
    if MAKE_JS and not JS_SKIP.match(name):
        js = "window.FS_DATA=window.FS_DATA||{};FS_DATA[" + json.dumps(name) + "]=" + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + ";\n"
        jp = os.path.join(ROOT, "data", name + ".js")
        old = open(jp, encoding="utf-8").read() if os.path.isfile(jp) else None
        m = old is not None and re.match(r"window\.FS_DATA=window\.FS_DATA\|\|\{\};(?:window\.)?FS_DATA(?:\[\"" + re.escape(name) + r"\"\]|\." + re.escape(name) + r")=", old)
        if old is not None and not m:
            continue                                   # .js me formë tjetër (p.sh. window.CHURCH_OFFICIALS): nuk preket
        try:
            same = old is not None and json.loads(old[m.end():].rstrip().rstrip(";")) == d
        except ValueError:
            same = JS_OLD                                  # .js me shtojcë të vetën (p.sh. lajme_bota.js): nuk preket
        if JS_OLD and old is None:
            continue
        if not same:
            open(jp, "w", encoding="utf-8", newline="\n").write(js)
            print("rindërtuar", name + ".js")

app = hashlib.sha1("\n".join(f"{k}:{code[k]}" for k in sorted(code)).encode()).hexdigest()[:12]
dh = hashlib.sha1("\n".join(f"{k}:{data[k]['h']}" for k in sorted(data)).encode()).hexdigest()[:6]

old = {}
try:
    old = json.load(open(DST, encoding="utf-8"))
    if not isinstance(old, dict) or old.get("v") != 2:
        old = {}
except (OSError, ValueError):
    old = {}

if "freeze-code" in opt and old.get("codeFiles") and old.get("app"):
    code, app = old["codeFiles"], old["app"]
out = {"v": 2, "app": app, "codeFiles": code, "data": data}
out["minApk"] = int(opt["min-apk"]) if opt.get("min-apk") else int(old.get("minApk", 0) or 0)
out["code"] = (opt["code"] == "on") if "code" in opt else (old.get("code") is True)
if old.get("data") == data and old.get("version"):
    # përmbajtja e njëjtë: mbetet versioni (dhe rollback-u i vendosur nga autori)
    for k in ("version", "prev", "prevData", "rollback"):
        if k in old:
            out[k] = old[k]
else:
    out["version"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d-%H%M") + "-" + dh
    if old.get("version") and old.get("data"):
        out["prev"], out["prevData"] = old["version"], old["data"]
txt = json.dumps(out, ensure_ascii=False, separators=(",", ":"), sort_keys=True) + "\n"

if OUT:
    write(OUT, txt, OUT)
    sys.exit(0)
write(DST, txt, "content-version.json")
# rezerva v1 për një version: vetëm tekstet, asnjë kod (APK-të e vjetra nuk marrin kod prej saj)
legacy = {"v": 1, "app": app, "minApk": out["minApk"], "code": {}, "data": data}
write(os.path.join(ROOT, "data", "versions.json"), json.dumps(legacy, ensure_ascii=False, separators=(",", ":"), sort_keys=True) + "\n", "data/versions.json")
print(f"versioni {out['version']} · {len(data)} tekste · kodi {'NDEZUR' if out['code'] else 'i fikur'} (app {app})")
