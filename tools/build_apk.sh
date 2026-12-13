#!/usr/bin/env bash
# Ndërton APK-në e Android-it "Fjala e Shenjtë" pa Gradle: aapt2 + javac + d8 + zipalign + apksigner.
# Përdorimi:  bash tools/build_apk.sh
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
export JAVA_HOME="${JAVA_HOME:-/c/Program Files/Microsoft/jdk-17.0.21.21-hotspot}"
export PATH="$JAVA_HOME/bin:$PATH"
SDK="${ANDROID_HOME:-$LOCALAPPDATA/Android/Sdk}"
BT="$SDK/build-tools/34.0.0"
JAR="$SDK/platforms/android-34/android.jar"
B="$LOCALAPPDATA/FjalaEShenjteBuild"   # pa "ë": aapt2 nuk i lexon shtigjet me shkronja jo-ASCII

rm -rf "$B" && mkdir -p "$B/assets/www" "$B/classes" "$B/dex"

echo "1/6 Skedarët e aplikacionit"
py -I tools/build_data.py > /dev/null
cp index.html manifest.webmanifest update-url.txt "$B/assets/www/"
cp -r css js icons img "$B/assets/www/"
# Ikonat e ditës (img/apostujt/ig_*) NUK paketohen: app i lexon nga interneti vetëm kur i shikon (APK mbetet e lehtë)
rm -f "$B/assets/www/img/apostujt/ig_"* 2>/dev/null || true
# Mediat «online» (MEDIA_ONLINE te js/app.js): dosjet e mëdha nuk futen në APK. MainActivity i merr nga faqja live
# kur hapen për herë të parë dhe i ruan në telefon. Mbeten vetëm skedarët «keep» (për përdorim pa internet).
py -I -X utf8 - "$B/assets/www" <<'EOF'
import json, os, re, sys
www = sys.argv[1]
src = open(os.path.join(www, "js", "app.js"), encoding="utf-8").read()
cfg = json.loads(re.search(r"const MEDIA_ONLINE = (\{.*?\});\n", src).group(1))
keep = set(cfg["keep"]); n = b = 0
for d in cfg["dirs"]:
    root = os.path.join(www, "img", d)
    for dp, _, fs in os.walk(root):
        for f in fs:
            p = os.path.join(dp, f); rel = os.path.relpath(p, www).replace(os.sep, "/")
            if rel not in keep: b += os.path.getsize(p); os.remove(p); n += 1
print(f"   online (jashtë APK-së): {n} skedarë, {b/1e6:.1f} MB")
EOF
mkdir -p "$B/assets/www/data" && cp data/*.js "$B/assets/www/data/"
# content-version.json: shenjat e teksteve që ka kjo APK; OTD i krahason me GitHub-in (pa të s'merret asnjë përditësim)
py -I -X utf8 tools/gen_versions.py . --out="$B/assets/www/content-version.json" > /dev/null
[ -d subtitles ] && cp -r subtitles "$B/assets/www/" || true

echo "2/6 Burimet (ikonat)"
cp -r android/res android/AndroidManifest.xml "$B/"
"$BT/aapt2.exe" compile --dir "$B/res" -o "$B/res.zip"

echo "3/6 Lidhja e manifestit"
"$BT/aapt2.exe" link -o "$B/base.apk" -I "$JAR" --manifest "$B/AndroidManifest.xml" \
  -A "$B/assets" "$B/res.zip" --min-sdk-version 24 --target-sdk-version 34 --auto-add-overlay -0 jpg -0 png

echo "4/6 Kompilimi i Java-s"
javac -encoding UTF-8 -source 11 -target 11 -nowarn -Xlint:-options -cp "$JAR" -d "$B/classes" $(find android/src -name '*.java')
"$BT/d8.bat" --release --lib "$JAR" --min-api 24 --output "$B/dex" $(find "$B/classes" -name '*.class')

echo "5/6 Paketimi"
py -I - "$B/base.apk" "$B/dex/classes.dex" "$B/full.apk" <<'EOF'
import sys, zipfile
# zip i ri e i pastër: resources.arsc dhe imazhet mbeten të pakompresuara (kërkesë e Android 11+)
with zipfile.ZipFile(sys.argv[1]) as src, zipfile.ZipFile(sys.argv[3], "w") as dst:
    for info in src.infolist():
        ni = zipfile.ZipInfo(info.filename, date_time=(2024, 1, 1, 0, 0, 0))
        ni.compress_type = info.compress_type
        ni.external_attr = info.external_attr
        dst.writestr(ni, src.read(info.filename))
    dst.write(sys.argv[2], "classes.dex", compress_type=zipfile.ZIP_DEFLATED)
EOF
"$BT/zipalign.exe" -f -p 4 "$B/full.apk" "$B/aligned.apk"

echo "6/6 Nënshkrimi"
KS="$ROOT/android/fjala-e-shenjte.keystore"
PROPS="$ROOT/android/keystore.properties"
if [ ! -f "$KS" ]; then
  PASS="$(py -c 'import secrets; print(secrets.token_urlsafe(18))')"
  printf 'storePassword=%s\nkeyAlias=fjala\n' "$PASS" > "$PROPS"
  keytool -genkeypair -keystore "$KS" -alias fjala -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$PASS" -keypass "$PASS" -dname "CN=Fjala e Shenjte, O=Fjala e Shenjte, C=AL" > /dev/null 2>&1
fi
PASS="$(grep storePassword "$PROPS" | cut -d= -f2-)"
mkdir -p dist
"$BT/apksigner.bat" sign --ks "$KS" --ks-key-alias fjala --ks-pass "pass:$PASS" --key-pass "pass:$PASS" \
  --out "dist/FjalaEShenjte.apk" "$B/aligned.apk"
"$BT/apksigner.bat" verify "dist/FjalaEShenjte.apk" && echo "APK: dist/FjalaEShenjte.apk ($(du -h dist/FjalaEShenjte.apk | cut -f1))"
