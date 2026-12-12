"""Versioni web (PWA) për iPhone dhe çdo shfletues → dist/web/ dhe dist/FjalaEShenjte-web.zip
Versioni web: mund ta publikosh edhe te GitHub Pages (repo publike) ose te Cloudflare Pages.
Përdorimi: py -I -X utf8 tools/build_web.py"""
import os, shutil, subprocess, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "dist", "web")
subprocess.run([sys.executable, "-I", os.path.join(ROOT, "tools", "build_data.py")], check=True, stdout=subprocess.DEVNULL)
if os.path.isdir(OUT):
    shutil.rmtree(OUT)
os.makedirs(os.path.join(OUT, "data"))
for f in ("index.html", "manifest.webmanifest", "sw.js"):
    shutil.copy2(os.path.join(ROOT, f), OUT)
for d in ("css", "js", "icons", "img"):
    shutil.copytree(os.path.join(ROOT, d), os.path.join(OUT, d))
for f in os.listdir(os.path.join(ROOT, "data")):
    if f.endswith(".js") or f == "imazhet.json":
        shutil.copy2(os.path.join(ROOT, "data", f), os.path.join(OUT, "data", f))
# Netlify: faqet hapen pa cache të vjetër, skedarët e tjerë ruhen gjatë
open(os.path.join(OUT, "_headers"), "w", encoding="utf-8").write(
    "/index.html\n  Cache-Control: no-cache\n/sw.js\n  Cache-Control: no-cache\n/data/imazhet.json\n  Cache-Control: no-cache\n  Access-Control-Allow-Origin: *\n/data/imazhet.js\n  Cache-Control: no-cache\n  Access-Control-Allow-Origin: *\n/img/*\n  Access-Control-Allow-Origin: *\n/*.webmanifest\n  Content-Type: application/manifest+json\n")
z = os.path.join(ROOT, "dist", "FjalaEShenjte-web.zip")
with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as zf:
    for base, _, files in os.walk(OUT):
        for f in files:
            p = os.path.join(base, f)
            zf.write(p, os.path.relpath(p, OUT))
size = sum(os.path.getsize(os.path.join(b, f)) for b, _, fs in os.walk(OUT) for f in fs)
print(f"dist/web gati ({size / 1e6:.1f} MB) · {os.path.relpath(z, ROOT)} ({os.path.getsize(z) / 1e6:.1f} MB)")
