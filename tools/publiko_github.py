"""Publikimi falas në GitHub (pa Netlify):
   • GitHub Pages  → vetëm update.json  (https://nelo1231.github.io/fjala-e-shenjte-live)
   • GitHub Releases → APK-ja (deri në 2 GB për skedar)

Përdorimi (pasi ke ndërtuar APK-në me tools/build_apk.sh):
    py -X utf8 tools/publiko_github.py
Skripti përgatit dosjen dist/github_live, të tregon si ta ngarkosh APK-në te Releases
dhe, kur shtyp Enter, bën push në GitHub (të kërkon të hysh në llogari herën e parë)."""
import json, os, re, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = "Nelo1231/fjala-e-shenjte-live"
LIVE = os.path.join(ROOT, "dist", "github_live")
IMG = os.path.join(ROOT, "img")
IMAZHET = os.path.join(ROOT, "data", "imazhet.json")


def sync_images():
    """data/imazhet.json = saktësisht fotot që janë në img/<kategoria>/ (shton të rejat, heq të fshirat)."""
    d = json.load(open(IMAZHET, encoding="utf-8"))
    imgs = d.setdefault("images", [])
    have = {i.get("file") for i in imgs}
    n0 = len(imgs)
    imgs[:] = [i for i in imgs if not i.get("file", "").startswith("img/") or os.path.exists(os.path.join(ROOT, i["file"]))]
    removed, added = n0 - len(imgs), 0
    for cat in sorted(os.listdir(IMG)):
        cd = os.path.join(IMG, cat)
        if not os.path.isdir(cd) or cat == "nota":
            continue
        for f in sorted(os.listdir(cd)):
            rel = f"img/{cat}/{f}"
            if f.lower().endswith((".jpg", ".jpeg", ".png", ".webp")) and rel not in have:
                imgs.append({"file": rel, "cat": cat, "title": f"Ikonë / imazh ({cat})", "author": "Fjala e Shenjtë", "license": "Koleksion", "source": ""})
                added += 1
    json.dump(d, open(IMAZHET, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    subprocess.run([sys.executable, "-I", os.path.join(ROOT, "tools", "build_data.py")], check=True, stdout=subprocess.DEVNULL)
    print(f"Fotot: +{added} të reja, -{removed} të hequra, gjithsej {len(imgs)}")


def version():
    m = open(os.path.join(ROOT, "android", "AndroidManifest.xml"), encoding="utf-8").read()
    return re.search(r'versionName="([^"]+)"', m).group(1)


def prepare(ver):
    """update.json te perditesime-app + versioni i plotë web te dist/github_live (si sinkronizimi automatik)."""
    apk_name = f"FjalaEShenjte-v{ver}.apk"
    upd = {"version": ver, "apk": f"https://github.com/{REPO}/releases/download/v{ver}/{apk_name}"}
    json.dump(upd, open(r"C:\Desktop\Fjala e shenjtë\_materiale\perditesime-app\update.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    sys.path.insert(0, os.path.join(ROOT, "tools"))
    import auto_sinkronizo
    auto_sinkronizo.sync_live()          # index.html, css, js, data, img, sw.js, update.json, .nojekyll (pa .apk/.zip)
    # kopja e APK-së me emrin që pret update.json (për ta ngarkuar te Releases)
    src = os.path.join(ROOT, "dist", "FjalaEShenjte.apk")
    dst = os.path.join(ROOT, "dist", apk_name)
    if os.path.exists(src):
        shutil.copy2(src, dst)
    return apk_name, dst


def git(*a, check=True):
    return subprocess.run(["git", *a], cwd=LIVE, check=check)


def main():
    sync_images()
    ver = version()
    apk_name, apk_path = prepare(ver)
    if not os.path.isdir(os.path.join(LIVE, ".git")):
        git("init", "-q", "-b", "main")
        git("remote", "add", "origin", f"https://github.com/{REPO}.git")
    git("config", "core.autocrlf", "false")
    if subprocess.run(["git", "config", "user.email"], cwd=LIVE, capture_output=True).returncode:
        git("config", "user.name", "Minuel")
        git("config", "user.email", "minuelkaso@gmail.com")
    git("add", "-A")
    if subprocess.run(["git", "diff", "--cached", "--quiet"], cwd=LIVE).returncode:
        git("commit", "-q", "-m", f"Versioni {ver}")
    print(f"""
=== Versioni {ver} gati ===
1) Hap: https://github.com/{REPO}/releases/new
   • Tag: v{ver}   • Titulli: Fjala e Shenjtë {ver}
   • Tërhiq aty skedarin: {apk_path}
   • Shtyp "Publish release" dhe prit të mbarojë ngarkimi.
2) Pastaj kthehu këtu dhe shtyp Enter: bëhet push i update.json.
   (Përditësimi u del përdoruesve vetëm pas push-it, kur APK-ja është tashmë te Releases.)""")
    try:
        input("\nEnter për push (Ctrl+C për ta lënë për më vonë)… ")
    except (KeyboardInterrupt, EOFError):
        print("\nU la pa push. Më vonë: cd dist/github_live && git push -u origin main")
        return
    git("push", "-u", "origin", "main")
    print(f"✓ U publikua. Kontrollo: https://nelo1231.github.io/fjala-e-shenjte-live/update.json")


if __name__ == "__main__":
    main()
