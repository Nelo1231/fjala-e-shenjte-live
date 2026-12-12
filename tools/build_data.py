"""Kthen data/*.json në data/*.js, që aplikacioni të hapet edhe pa server (klikim i dyfishtë mbi index.html).

Ikonat e ditës (me "date"/"sinaksari" ose img/apostujt/ig_*) NUK futen te imazhet.js: ndahen në 12 skedarë
mujorë data/imazhet_01.json … imazhet_12.json, që aplikacioni i lexon nga interneti vetëm për muajin që shikon
(kështu APK-ja mbetet e lehtë edhe me 10 000+ ikona)."""
import glob
import json
import os
import re

root = os.path.join(os.path.dirname(__file__), "..", "data")


def is_day(im):
    return bool(im.get("sinaksari") or im.get("date") or "img/apostujt/ig_" in (im.get("file") or ""))


def month_of(im):
    d = im.get("dita") or ""
    if re.match(r"\d{4}-\d\d-\d\d$", d):
        return int(d[5:7])
    m = re.search(r"(20\d\d)[-_.]?(\d\d)[-_.]?(\d\d)", im.get("file") or "")
    if m:
        return int(m.group(2))
    if re.match(r"\d\d-\d\d$", im.get("date") or ""):
        return int(im["date"][:2])
    return None


# 1) ikonat e ditës → 12 skedarë mujorë
im_path = os.path.join(root, "imazhet.json")
months = {m: [] for m in range(1, 13)}
if os.path.exists(im_path):
    for im in json.load(open(im_path, encoding="utf-8")).get("images", []):
        if is_day(im):
            m = month_of(im)
            if m:
                months[m].append(im)
for m, lst in months.items():
    lst.sort(key=lambda x: (x.get("dita") or "", x.get("file") or ""))
    json.dump({"month": m, "images": lst}, open(os.path.join(root, f"imazhet_{m:02d}.json"), "w", encoding="utf-8"),
              ensure_ascii=False, separators=(",", ":"))
print("ikonat e ditës:", sum(len(v) for v in months.values()), "në 12 muaj")

# 2) çdo JSON tjetër → .js (imazhet.js pa ikonat e ditës; skedarët mujorë mbeten vetëm .json)
for f in glob.glob(os.path.join(root, "*.json")):
    name = os.path.splitext(os.path.basename(f))[0]
    if re.match(r"imazhet_\d\d$", name):
        old = os.path.join(root, name + ".js")
        if os.path.exists(old):
            os.remove(old)
        continue
    data = json.load(open(f, encoding="utf-8"))
    if name == "imazhet":
        data = dict(data, images=[im for im in data.get("images", []) if not is_day(im)])
    js = "window.FS_DATA=window.FS_DATA||{};FS_DATA[" + json.dumps(name) + "]=" + \
         json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n"
    open(os.path.join(root, name + ".js"), "w", encoding="utf-8").write(js)
    print(name + ".js", len(js) // 1024, "KB")
