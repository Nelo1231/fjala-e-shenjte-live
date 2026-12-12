r"""Përkthimi në shqip i videove të shkurtra (Reels/Shorts 9:16).

Hapat:
  1. merr videon: skedar .mp4 ose lidhje (YouTube etj.) me yt-dlp
  2. nxjerr audion (FFmpeg) dhe e transkripton anglisht me faster-whisper (kohë sipas fjalëve)
  3. e përkthen në shqip me Claude, me fjalorin orthodhoks të KOASh-it (pa shenja zhurmash/muzike)
  4. mbulon titrat origjinale anglisht me shirit të errët gjysmë-transparent (ose turbullim)
     dhe djeg sipër titrat shqip (FFmpeg + libass)
  5. ruan output_sq.mp4 (dhe .srt-në shqip pranë saj, për rishikim)

Përdorimi:
  py tools\perkthe_reels.py VIDEO_OSE_LIDHJA [--dalja output_sq.mp4]
  py tools\perkthe_reels.py VIDEO --vetem-srt          # ndalet pas përkthimit: rishiko/ndrysho .srt-në
  py tools\perkthe_reels.py VIDEO --srt output_sq.srt  # djeg .srt-në e rishikuar (pa transkriptim/përkthim)
  py tools\perkthe_reels.py VIDEO --zona 0.60 0.16     # ku janë titrat origjinale (fillimi, lartësia; pjesë e lartësisë)

Kërkon: FFmpeg (me libass) në PATH ose te FFMPEG më poshtë; `py -m pip install faster-whisper anthropic yt-dlp`.
Çelësi: ANTHROPIC_API_KEY (ose API_KEY më poshtë, ose profili i `ant auth login`).
"""
import argparse, json, os, re, shutil, subprocess, sys, tempfile

# ============================== PARAMETRAT ==============================
API_KEY = ""                          # bosh = ANTHROPIC_API_KEY nga mjedisi / profili `ant auth login`
MODEL_PERKTHIMI = "claude-opus-5-5"
WHISPER_MODEL = "small"               # tiny · base · small · medium · large-v3 (më i madh = më i saktë, më i ngadaltë)
WHISPER_GJUHA = "en"
WHISPER_PAJISJA = "cpu"             # "cpu" (mjafton për reels) ose "cuda" (kartë NVIDIA me CUDA 12 + cuBLAS të instaluara)

FFMPEG = ""                           # bosh = kërkohet në PATH; ose p.sh. r"C:\ffmpeg\bin\ffmpeg.exe"

# zona e titrave origjinale, si pjesë e lartësisë së videos (0 = lart, 1 = poshtë)
ZONA_Y = 0.62                         # ku nis shiriti
ZONA_H = 0.15                         # lartësia e shiritit
MBULIMI = "shirit"                    # "shirit" (i errët gjysmë-transparent) ose "blur" (turbullim + pak errësim)
SHIRITI_ERRESIRA = 0.85               # 0 = i tejdukshëm, 1 = i zi plotësisht
BLUR_FORCA = 22

FONTI = "Arial"                       # emri i fontit të sistemit (me ë, ç); ose vendos FONTI_SKEDAR
FONTI_SKEDAR = ""                     # p.sh. r"C:\Windows\Fonts\segoeuisb.ttf" (atëherë FONTI = emri i tij i brendshëm)
FONTI_MADHESIA = 0                    # piksel; 0 = automatik (3.4% e lartësisë: ~65 px në 1080×1920)
FONTI_TRASH = True
KONTURI = 3                           # trashësia e konturit të zi rreth shkronjave

TITRA_MAX_SHKRONJA = 44               # sa shkronja mban një titër (1–2 rreshta)
TITRA_MAX_SEKONDA = 3.2

# fjalori orthodhoks (anglisht → shqip, si në botimet e KOASh-it); shto/ndrysho sipas nevojës
FJALORI = {
    "Jesus Christ": "Jisu Krishti", "Jesus": "Jisui", "Christ": "Krishti", "God": "Perëndia", "the Lord": "Zoti",
    "Holy Spirit": "Shpirti i Shenjtë", "Holy Trinity": "Triniteti i Shenjtë", "Mother of God / Theotokos": "Hyjlindësja",
    "Virgin Mary": "Shën Mëria", "Saint": "Shën / shenjtor", "martyr": "dëshmor", "grace": "Hiri",
    "Orthodox Church": "Kisha Orthodhokse", "Church": "Kisha", "prayer": "lutja", "Divine Liturgy": "Liturgjia Hyjnore",
    "Holy Communion / Eucharist": "Kungimi i Shenjtë", "confession": "rrëfimi", "repentance": "pendimi", "sin": "mëkati",
    "salvation": "shpëtimi", "Resurrection": "Ngjallja", "Pascha / Easter": "Pashkët", "Great Lent": "Kreshma e Madhe",
    "fasting": "agjërimi", "Cross": "Kryqi", "icon": "ikona", "priest": "prifti", "Father (priest's title)": "At",
    "bishop": "episkopi", "Archbishop": "Kryepiskopi", "monk": "murgu", "monastery": "manastiri", "elder": "plaku (gjeronda)",
    "Gospel": "Ungjilli", "Scripture / Bible": "Shkrimi i Shenjtë / Bibla", "heaven": "qielli / parajsa", "hell": "ferri",
    "angel": "engjëlli", "the Apostles": "Apostujt", "baptism": "pagëzimi", "Kingdom of God": "Mbretëria e Perëndisë",
}
# =======================================================================

ZHURME = re.compile(r"[\[\(（♪♫][^\]\)）]*[\]\)）♪♫]|[♪♫]")   # [Music], (applause), ♪ …


def ffmpeg_bin():
    exe = FFMPEG or shutil.which("ffmpeg")
    if not exe and os.name == "nt":   # instaluar me winget, por PATH-i i kësaj dritareje s'është rifreskuar ende
        import glob
        pk = os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "WinGet", "Packages")
        exe = next(iter(sorted(glob.glob(os.path.join(pk, "Gyan.FFmpeg*", "*", "bin", "ffmpeg.exe")), reverse=True)), None)
    if not exe or not os.path.exists(exe):
        sys.exit("FFmpeg nuk u gjet. Instaloje (p.sh. `winget install Gyan.FFmpeg`) ose vendos FFMPEG në krye të skriptit.")
    probe = os.path.join(os.path.dirname(exe), "ffprobe" + (".exe" if exe.lower().endswith(".exe") else ""))
    return exe, (probe if os.path.exists(probe) else shutil.which("ffprobe"))


def run(cmd, cwd=None):
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode:
        sys.exit("Gabim nga " + os.path.basename(cmd[0]) + ":\n" + r.stderr[-2500:])
    return r.stdout


# 1 ── hyrja ───────────────────────────────────────────────────────────
def merr_videon(hyrja, tmp, ffmpeg):
    if os.path.exists(hyrja):
        return os.path.abspath(hyrja)
    if not re.match(r"https?://", hyrja):
        sys.exit("Hyrja nuk është as skedar, as lidhje: " + hyrja)
    import yt_dlp
    opts = {"outtmpl": os.path.join(tmp, "hyrja.%(ext)s"), "format": "bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/bv*+ba/b",
            "merge_output_format": "mp4", "ffmpeg_location": os.path.dirname(ffmpeg), "quiet": True, "no_warnings": True, "noplaylist": True}
    with yt_dlp.YoutubeDL(opts) as y:
        info = y.extract_info(hyrja, download=True)
        path = y.prepare_filename(info)
    path = os.path.splitext(path)[0] + ".mp4" if not os.path.exists(path) else path
    print("✓ Videoja u shkarkua:", info.get("title", ""))
    return path


def madhesia(probe, video):
    out = run([probe, "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", video])
    w, h = (int(x) for x in out.strip().split(",")[:2])
    return w, h


# 2 ── transkriptimi ───────────────────────────────────────────────────
def transkripto(video, tmp, ffmpeg):
    wav = os.path.join(tmp, "audio.wav")
    run([ffmpeg, "-y", "-i", video, "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", wav])
    import wave, numpy as np
    with wave.open(wav, "rb") as f:   # audio 16 kHz mono nga FFmpeg → whisper-i drejtpërdrejt (pa PyAV, që ndryshon shpesh)
        audio = np.frombuffer(f.readframes(f.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
    from faster_whisper import WhisperModel
    model = WhisperModel(WHISPER_MODEL, device=WHISPER_PAJISJA, compute_type="int8" if WHISPER_PAJISJA == "cpu" else "float16")
    segs, _ = model.transcribe(audio, language=WHISPER_GJUHA, word_timestamps=True, vad_filter=True, condition_on_previous_text=False)
    words = []
    for s in segs:
        for w in s.words or []:
            t = ZHURME.sub("", w.word).strip()
            if t:
                words.append({"t": t, "a": w.start, "b": w.end})
    return titrat(words)


def titrat(words):
    """Fjalët → titra të shkurtra (si në reels): ndahen te pikësimi, te pauzat, ose kur zgjaten shumë."""
    cues, cur = [], []
    def mbyll():
        if cur:
            cues.append({"id": len(cues) + 1, "a": cur[0]["a"], "b": cur[-1]["b"], "en": " ".join(w["t"] for w in cur)})
            cur.clear()
    for i, w in enumerate(words):
        if cur and (len(" ".join(x["t"] for x in cur + [w])) > TITRA_MAX_SHKRONJA or w["b"] - cur[0]["a"] > TITRA_MAX_SEKONDA or w["a"] - cur[-1]["b"] > 0.7):
            mbyll()
        cur.append(w)
        if re.search(r"[.!?…]$", w["t"]) or (re.search(r"[,;:]$", w["t"]) and len(" ".join(x["t"] for x in cur)) > TITRA_MAX_SHKRONJA * 0.55):
            mbyll()
    mbyll()
    for a, b in zip(cues, cues[1:]):          # pa boshllëqe të vogla që dridhin ekranin
        if 0 < b["a"] - a["b"] < 0.25:
            a["b"] = b["a"]
    return cues


# 3 ── përkthimi ───────────────────────────────────────────────────────
def perkthe(cues):
    import anthropic
    client = anthropic.Anthropic(api_key=API_KEY) if API_KEY else anthropic.Anthropic()
    fjalori = "\n".join(f"- {k} → {v}" for k, v in FJALORI.items())
    system = ("Je përkthyes i Kishës Orthodhokse Autoqefale të Shqipërisë. Përkthen titrat e videove të shkurtra nga anglishtja në shqip standarde, "
              "të qartë dhe natyrshme për t'u lexuar në ekran.\n"
              "Rregulla:\n"
              "1. Përkthe vetëm atë që thuhet. Mos shto, mos shpjego, mos komento, mos përmblidh.\n"
              "2. Mos shkruaj shenja zhurmash, muzike apo veprimesh ([Muzikë], ♪, (të qeshura)); nëse një titër ka vetëm të tilla, kthe tekst bosh.\n"
              "3. Përdor terminologjinë orthodhokse të KOASh-it sipas fjalorit më poshtë (me ë dhe ç të sakta).\n"
              "4. Titrat janë copa të njëpasnjëshme të së njëjtës fjalim: lexoji bashkë që përkthimi të dalë i rrjedhshëm, "
              "por kthe saktësisht një përkthim për çdo id, në të njëjtën radhë; mund të zhvendosësh një fjalë te titri fqinj kur shqipja e kërkon.\n"
              "5. Emrat e njerëzve dhe të vendeve në trajtën shqipe kishtare (p.sh. John → Joan, Paul → Pavli, Nicholas → Nikolla).\n\n"
              "Fjalori:\n" + fjalori)
    schema = {"type": "object", "additionalProperties": False, "required": ["titrat"],
              "properties": {"titrat": {"type": "array", "items": {"type": "object", "additionalProperties": False, "required": ["id", "sq"],
                                                                    "properties": {"id": {"type": "integer"}, "sq": {"type": "string"}}}}}}
    payload = json.dumps([{"id": c["id"], "en": c["en"]} for c in cues], ensure_ascii=False)
    try:
        r = client.beta.messages.create(
            model=MODEL_PERKTHIMI, max_tokens=16000,
            betas=["server-side-fallback-2026-07-01"], fallbacks="default",   # kur modeli refuzon, kërkesa vazhdon te modeli rezervë
            output_config={"effort": "medium", "format": {"type": "json_schema", "schema": schema}},
            system=system,
            messages=[{"role": "user", "content": "Përkthe këto titra (JSON):\n" + payload}],
        )
    except anthropic.AuthenticationError:
        sys.exit("Çelësi i API-t mungon ose është i pavlefshëm: vendos ANTHROPIC_API_KEY ose API_KEY në krye të skriptit.")
    except anthropic.APIConnectionError:
        sys.exit("S'ka lidhje me API-n e përkthimit.")
    if r.stop_reason == "refusal":
        sys.exit("Përkthimi u refuzua nga modeli.")
    if r.stop_reason == "max_tokens":
        sys.exit("Përkthimi u ndërpre (shumë tekst).")
    data = json.loads(next(b.text for b in r.content if b.type == "text"))
    sq = {int(x["id"]): ZHURME.sub("", x["sq"]).strip() for x in data["titrat"]}
    if set(sq) != {c["id"] for c in cues}:
        sys.exit("Përkthimi nuk ktheu të gjitha titrat; provo përsëri.")
    for c in cues:
        c["sq"] = sq[c["id"]]
    return [c for c in cues if c["sq"]]


# ── SRT (për rishikim) ───────────────────────────────────────────────
def koha_srt(t):
    ms = int(round(t * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"


def shkruaj_srt(cues, path):
    with open(path, "w", encoding="utf-8") as f:
        for i, c in enumerate(cues, 1):
            f.write(f"{i}\n{koha_srt(c['a'])} --> {koha_srt(c['b'])}\n{c['sq']}\n\n")


def lexo_srt(path):
    txt = open(path, encoding="utf-8-sig").read().replace("\r", "")
    sek = lambda s: (lambda h, m, r: int(h) * 3600 + int(m) * 60 + float(r.replace(",", ".")))(*s.strip().split(":"))
    cues = []
    for blok in re.split(r"\n\s*\n", txt.strip()):
        rr = blok.split("\n")
        k = next((i for i, l in enumerate(rr) if "-->" in l), None)
        if k is None:
            continue
        a, b = rr[k].split("-->")
        t = " ".join(rr[k + 1:]).strip()
        if t:
            cues.append({"a": sek(a), "b": sek(b), "sq": t})
    return cues


# 4 ── djegia ──────────────────────────────────────────────────────────
def koha_ass(t):
    cs = int(round(t * 100)); h, cs = divmod(cs, 360000); m, cs = divmod(cs, 6000); s, cs = divmod(cs, 100)
    return f"{h}:{m:02}:{s:02}.{cs:02}"


def rreshta(text, n):
    """Ndan tekstin në rreshta të barabartë (shiriti mban 1–2 rreshta)."""
    fj = text.split()
    if len(text) <= n:
        return [text]
    best = None
    for k in range(1, len(fj)):
        a, b = " ".join(fj[:k]), " ".join(fj[k:])
        d = max(len(a), len(b))
        if best is None or d < best[0]:
            best = (d, [a, b])
    return best[1]


def shkruaj_ass(cues, w, h, path):
    fs = FONTI_MADHESIA or round(h * 0.034)
    y0, bh = round(h * ZONA_Y), round(h * ZONA_H)
    n = max(14, int(w * 0.9 / (fs * 0.53)))      # shkronja për rresht që zënë ~90% të gjerësisë
    esc = lambda s: s.replace("\\", "\\\\").replace("{", "(").replace("}", ")")
    out = ["[Script Info]", "ScriptType: v4.00+", f"PlayResX: {w}", f"PlayResY: {h}", "WrapStyle: 2", "ScaledBorderAndShadow: yes", "",
           "[V4+ Styles]",
           "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, "
           "ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
           f"Style: SQ,{FONTI},{fs},&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,{-1 if FONTI_TRASH else 0},0,0,0,100,100,0,0,1,{KONTURI},0,5,"
           f"{round(w * .05)},{round(w * .05)},0,1", "",
           "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
    for c in cues:
        ls = rreshta(c["sq"], n)
        size = "" if len(ls) <= 2 and len(max(ls, key=len)) <= n else f"\\fs{round(fs * 0.82)}"   # titër i gjatë: pak më i vogël, që të mbetet brenda shiritit
        text = "\\N".join(esc(l) for l in ls)
        out.append(f"Dialogue: 0,{koha_ass(c['a'])},{koha_ass(c['b'])},SQ,,0,0,0,,{{\\an5\\pos({w // 2},{y0 + bh // 2}){size}}}{text}")
    with open(path, "w", encoding="utf-8") as f:
        f.write("\n".join(out) + "\n")


def djeg(video, ass_dir, w, h, dalja, ffmpeg):
    y0, bh = round(h * ZONA_Y), round(h * ZONA_H)
    fonts = ""
    if FONTI_SKEDAR:
        shutil.copy(FONTI_SKEDAR, os.path.join(ass_dir, os.path.basename(FONTI_SKEDAR)))
        fonts = ":fontsdir=."
    if MBULIMI == "blur":
        vf = (f"[0:v]split[v][k];[k]crop=iw:{bh}:0:{y0},boxblur={BLUR_FORCA}:2[b];[v][b]overlay=0:{y0},"
              f"drawbox=x=0:y={y0}:w=iw:h={bh}:color=black@{SHIRITI_ERRESIRA * 0.45:.2f}:t=fill,ass=sq.ass{fonts}[o]")
    else:
        vf = f"[0:v]drawbox=x=0:y={y0}:w=iw:h={bh}:color=black@{SHIRITI_ERRESIRA:.2f}:t=fill,ass=sq.ass{fonts}[o]"
    run([ffmpeg, "-y", "-i", os.path.abspath(video), "-filter_complex", vf, "-map", "[o]", "-map", "0:a?",
         "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart",
         os.path.abspath(dalja)], cwd=ass_dir)   # cwd = dosja e .ass-it: shmang shtigjet e Windows-it brenda filtrit


def main():
    global ZONA_Y, ZONA_H, MBULIMI
    ap = argparse.ArgumentParser(description="Përkthen në shqip titrat e një reel-i dhe i djeg mbi video.")
    ap.add_argument("hyrja", help="skedar .mp4 ose lidhje (YouTube…)")
    ap.add_argument("--dalja", default="output_sq.mp4")
    ap.add_argument("--vetem-srt", action="store_true", help="ndalet pas përkthimit (për rishikim)")
    ap.add_argument("--srt", help="djeg këtë .srt (të rishikuar), pa transkriptim dhe përkthim")
    ap.add_argument("--zona", nargs=2, type=float, metavar=("Y", "H"), help="fillimi dhe lartësia e shiritit (0–1)")
    ap.add_argument("--blur", action="store_true", help="turbullim në vend të shiritit të errët")
    a = ap.parse_args()
    if a.zona:
        ZONA_Y, ZONA_H = a.zona
    if a.blur:
        MBULIMI = "blur"
    ffmpeg, probe = ffmpeg_bin()
    with tempfile.TemporaryDirectory(prefix="reel_sq_") as tmp:
        video = merr_videon(a.hyrja, tmp, ffmpeg)
        w, h = madhesia(probe, video)
        srt = os.path.splitext(a.dalja)[0] + ".srt"
        if a.srt:
            cues = lexo_srt(a.srt)
        else:
            cues = transkripto(video, tmp, ffmpeg)
            if not cues:
                sys.exit("Në video nuk u dëgjua fjalë anglisht.")
            print(f"✓ Transkriptimi: {len(cues)} titra")
            cues = perkthe(cues)
            shkruaj_srt(cues, srt)
            print("✓ Përkthimi:", srt)
            if a.vetem_srt:
                print(f"Rishiko/ndrysho {srt}, pastaj: py {os.path.basename(__file__)} \"{a.hyrja}\" --srt \"{srt}\" --dalja \"{a.dalja}\"")
                return
        shkruaj_ass(cues, w, h, os.path.join(tmp, "sq.ass"))
        djeg(video, tmp, w, h, a.dalja, ffmpeg)
    print("✓ U ruajt:", os.path.abspath(a.dalja))


if __name__ == "__main__":
    main()
