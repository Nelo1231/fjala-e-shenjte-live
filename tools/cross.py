"""Kryqi me tri gjethe (si në foton e dërguar): kontur i trashë, kryqi ortodoks i brendshëm dhe IC XC.

Krijon:
  img/kryqi.svg            — kryqi (konturi), ngjyra me currentColor
  js/cross.js              — funksion JS që jep SVG-në në çdo ngjyrë (për canvas)
  icons/*.png              — ikonat e aplikacionit (kryqi i artë mbi purpur)
"""
import os
import sys

import pymupdf

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
VB = "-14 -14 348 448"

# Forma e jashtme: trarët + tri rrathë në çdo skaj (si gjethe tërfili)
OUTER = """
<rect x="138" y="40" width="44" height="340"/>
<rect x="40" y="118" width="240" height="44"/>
<circle cx="160" cy="38" r="30"/><circle cx="131" cy="66" r="24"/><circle cx="189" cy="66" r="24"/>
<circle cx="160" cy="382" r="30"/><circle cx="131" cy="354" r="24"/><circle cx="189" cy="354" r="24"/>
<circle cx="32" cy="140" r="30"/><circle cx="60" cy="111" r="24"/><circle cx="60" cy="169" r="24"/>
<circle cx="288" cy="140" r="30"/><circle cx="260" cy="111" r="24"/><circle cx="260" cy="169" r="24"/>
"""
# Kryqi ortodoks i brendshëm (tri trarë, i poshtmi i pjerrët)
INNER = """
<rect x="154" y="74" width="12" height="304"/>
<rect x="140" y="100" width="40" height="11"/>
<rect x="100" y="134" width="120" height="12"/>
<rect x="134" y="300" width="52" height="11" transform="rotate(35 160 305.5)"/>
"""
TEXT = """
<text x="64" y="152" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="31" text-anchor="middle">IC</text>
<text x="256" y="152" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="31" text-anchor="middle">XC</text>
"""


def outline_svg(color="currentColor", uid="k"):
    """Konturi (pa mbushje) — mask: forma e zgjeruar minus forma."""
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="{VB}">
<defs>
 <mask id="{uid}o" maskUnits="userSpaceOnUse" x="-20" y="-20" width="360" height="460">
  <g fill="#fff" stroke="#fff" stroke-width="22" stroke-linejoin="round">{OUTER}</g>
  <g fill="#000">{OUTER}</g>
 </mask>
 <mask id="{uid}i" maskUnits="userSpaceOnUse" x="-20" y="-20" width="360" height="460">
  <g fill="#fff" stroke="#fff" stroke-width="7" stroke-linejoin="round">{INNER}</g>
  <g fill="#000">{INNER}</g>
 </mask>
</defs>
<rect x="-20" y="-20" width="360" height="460" fill="{color}" mask="url(#{uid}o)"/>
<rect x="-20" y="-20" width="360" height="460" fill="{color}" mask="url(#{uid}i)"/>
<g fill="{color}">{TEXT}</g>
</svg>"""


def filled_svg(size, bg="#7a1616", gold="#e2bd62", rounded=True, pad=0.17):
    """Ikona premium: kryq i artë (gradient) mbi oxblood→e zezë, unaza e hollë e artë, shkëlqim i brendshëm."""
    s = size
    inner = s * (1 - 2 * pad)
    sc = inner / 420
    tx = (s - 320 * sc) / 2
    ty = (s - 420 * sc) / 2
    r = s * 0.22 if rounded else 0
    c = s / 2
    R1 = inner / 2 + s * 0.075   # unaza e jashtme
    R2 = R1 - s * 0.026
    w1 = max(1.0, s * 0.011)
    w2 = max(0.6, s * 0.004)
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{s}" height="{s}" viewBox="0 0 {s} {s}">
<defs>
<radialGradient id="bg" cx="50%" cy="42%" r="78%"><stop offset="0" stop-color="#8c1a1c"/><stop offset=".45" stop-color="#4a0d0f"/><stop offset="1" stop-color="#0d0304"/></radialGradient>
<radialGradient id="gl" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffc864" stop-opacity=".55"/><stop offset=".55" stop-color="#e2893a" stop-opacity=".16"/><stop offset="1" stop-color="#e2893a" stop-opacity="0"/></radialGradient>
<linearGradient id="au" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="320" y2="420"><stop offset="0" stop-color="#fff0b8"/><stop offset=".3" stop-color="#e9c26a"/><stop offset=".55" stop-color="#b98a35"/><stop offset=".8" stop-color="#e6bf68"/><stop offset="1" stop-color="#fbe3a0"/></linearGradient>
<linearGradient id="ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe3a0"/><stop offset=".5" stop-color="#a97a2c"/><stop offset="1" stop-color="#f1d083"/></linearGradient>
<radialGradient id="vg" cx="50%" cy="50%" r="72%"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
</defs>
<rect width="{s}" height="{s}" rx="{r}" fill="url(#bg)"/>
<rect width="{s}" height="{s}" rx="{r}" fill="url(#vg)"/>
<circle cx="{c}" cy="{c}" r="{R1}" fill="url(#gl)"/>
<circle cx="{c}" cy="{c}" r="{R1}" fill="none" stroke="url(#ring)" stroke-width="{w1}"/>
<circle cx="{c}" cy="{c}" r="{R2}" fill="none" stroke="#e2bd62" stroke-opacity=".55" stroke-width="{w2}"/>
<g transform="translate({tx} {ty}) scale({sc})">
 <g fill="url(#au)" stroke="url(#au)" stroke-width="6" stroke-linejoin="round">{OUTER}</g>
 <g fill="#5a0e10">{INNER}</g>
 <g fill="#5a0e10">{TEXT}</g>
</g></svg>"""


EDGE = [p for p in (r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                    r"C:\Program Files\Google\Chrome\Application\chrome.exe") if os.path.exists(p)]


def png(svg, path):
    """Gradientët i vizaton shfletuesi (Edge/Chrome headless, sfond transparent); pymupdf vetëm si rezervë."""
    import re
    import subprocess
    import tempfile
    if EDGE:
        from PIL import Image
        m = re.search(r'width="(\d+)"', svg)
        size = int(m.group(1))
        big = 1024
        svg_big = re.sub(r'width="\d+" height="\d+"', f'width="{big}" height="{big}"', svg, 1)
        html = '<html><body style="margin:0;background:transparent">' + svg_big + "</body></html>"
        with tempfile.TemporaryDirectory() as td:
            hp, op = os.path.join(td, "i.html"), os.path.join(td, "o.png")
            open(hp, "w", encoding="utf-8").write(html)
            subprocess.run([EDGE[0], "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                            "--default-background-color=00000000", f"--window-size={big},{big + 200}",
                            f"--screenshot={op}", "file:///" + hp.replace("\\", "/")],
                           check=True, capture_output=True, timeout=60)
            im = Image.open(op).convert("RGBA").crop((0, 0, big, big)).resize((size, size), Image.LANCZOS)
            im.save(path)
        return
    doc = pymupdf.open(stream=svg.encode("utf-8"), filetype="svg")
    pix = doc[0].get_pixmap(alpha=True)
    pix.save(path)


def main(icons_only=False):
    if icons_only:
        return icons()
    os.makedirs(os.path.join(ROOT, "img"), exist_ok=True)
    open(os.path.join(ROOT, "img", "kryqi.svg"), "w", encoding="utf-8").write(outline_svg("#000"))
    tpl = outline_svg("__C__", "__U__").replace("`", "")
    js = ("/* Kryqi me IC XC — gjeneruar nga tools/cross.py */\n"
          "window.crossSVG = function (color, uid) {\n"
          "  return " + repr(tpl).replace("\\n", "") + ".split('__C__').join(color).split('__U__').join(uid || 'k' + Math.random().toString(36).slice(2, 7));\n"
          "};\n")
    open(os.path.join(ROOT, "js", "cross.js"), "w", encoding="utf-8").write(js)
    icons()


def icons():
    ic = os.path.join(ROOT, "icons")
    png(filled_svg(192), os.path.join(ic, "icon-192.png"))
    png(filled_svg(512), os.path.join(ic, "icon-512.png"))
    png(filled_svg(512, rounded=False, pad=0.24), os.path.join(ic, "icon-maskable-512.png"))
    png(filled_svg(180, rounded=False), os.path.join(ic, "apple-touch-icon.png"))
    # Android: ikona launcher-i
    for d, px in (("mipmap-mdpi", 48), ("mipmap-hdpi", 72), ("mipmap-xhdpi", 96), ("mipmap-xxhdpi", 144), ("mipmap-xxxhdpi", 192)):
        out = os.path.join(ROOT, "android", "res", d)
        os.makedirs(out, exist_ok=True)
        png(filled_svg(px), os.path.join(out, "ic_launcher.png"))
    print("ok")


if __name__ == "__main__":
    main(icons_only="--icons" in sys.argv)
