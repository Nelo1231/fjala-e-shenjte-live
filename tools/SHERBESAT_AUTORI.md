# Shërbesat e ditës nga autori — formati për agjentin

Aplikacioni i lexon këto skedarë nga depoja **live** (`Nelo1231/fjala-e-shenjte-live`, dega `main`), nëpërmjet GitHub Pages.
Asnjë ndryshim kodi nuk duhet: mjafton të shkruhen skedarët më poshtë. Shërbesat dalin te «Shërbesat e ditës»
(`#/sherbesa-dites/<data>/…`) vetëm si butona «Hap tekstin» poshtë butonave të ditës. Leximi dhe shkarkimi i PDF-ve nuk ofrohet këtu.
Shërbesa e Tipikosë mbetet si është.

## 1. Lista e ditëve — `data/sherbesat_autori/index.json`

E vogël: vetëm datat me regjistrime të shërbesave dhe sa janë; regjistrimet e vjetra pa tekst mbeten të indeksuara për administrim.

```json
{
 "updated": "2026-12-23T20:15:00Z",
 "items": [
  { "date": "2026-12-24", "n": 2 },
  { "date": "2027-01-05", "n": 1 }
 ]
}
```

- `updated`: ora e ndryshimit (ISO, UTC). Duhet të rritet sa herë ndryshon skedari.
- `n`: numri i shërbesave të ditës. Data me `n: 0` (ose që mungon) nuk ngarkohet nga lista. Vetëm regjistrimet me tekst ose HTML të lexueshëm shfaqen për publikun.

## 2. Një skedar për çdo ditë — `data/sherbesat_autori/<VVVV-MM-DD>.json`

```json
{
 "date": "2026-12-24",
 "updated": "2026-12-23T20:15:00Z",
 "items": [
  {
   "id": "oret-mbreterore-krishtlindjet",
   "type": "oret-mbreterore",
   "title": "Orët Mbretërore të Krishtlindjes",
   "time": "08:00",
   "note": "Para Krishtlindjeve",
   "text": "# Orët Mbretërore\n\nShembull i formatit; para publikimit zëvendësohet me tekstin e plotë të verifikuar.",
   "pdf": "sherbesat/2026-12-24/oret-mbreterore-krishtlindjet.pdf",
   "size": 1834221
  },
  {
   "id": "mbremesorja-krishtlindjet",
   "type": "mbremesorja",
   "title": "Mbrëmësorja e Krishtlindjes",
   "time": "18:00",
   "text": "# Mbrëmësorja\n\n> Udhëzim (rubrikë) me të kuq.\n\nParagrafi i parë i tekstit.\nRreshti i dytë i të njëjtit paragraf.\n\nParagrafi i dytë.",
   "docx": "sherbesat/2026-12-24/mbremesorja-krishtlindjet.docx"
  }
 ]
}
```

Shembujt janë ilustrues për strukturën JSON, jo tekste liturgjike të gatshme për publikim.

Fushat e çdo shërbese:

| fusha  | e detyrueshme | përshkrimi |
|--------|---------------|------------|
| `id`   | po  | vetëm shkronja të vogla latine, shifra dhe vizë (`a-z 0-9 -`), e veçantë brenda ditës |
| `type` | po  | lloji (shih tabelën «Llojet») |
| `rite` | jo  | vetëm për `liturgjia`: `gojarti` ose `vasili` |
| `title`| po  | titulli që shfaqet |
| `time` | jo  | ora, `HH:MM` (p.sh. `18:00`) |
| `note` | jo  | shënim i shkurtër (p.sh. «Para Theofanisë») |
| `text` | jo* | teksti i plotë, i thjeshtë (shih më poshtë) |
| `html` | jo* | teksti me faqosjen (qendër, i trashë, i pjerrët, ngjyra…), vetëm etiketat e lejuara; kur ka `html`, shfaqet ai në vend të `text` |
| `parts`| jo  | pjesët e një shërbese të bashkuar, për kalim të shpejtë brenda tekstit: `[{"title": "…", "anchor": "…"}]` (vetëm për `text`/`html`; për PDF nuk përdoret) |
| `pdf`  | jo | shtegu i origjinalit për ruajtje: `sherbesat/<data>/<emri>.pdf` (data duhet të jetë e njëjta ditë); nuk shfaqet në lexues |
| `size` | jo  | madhësia e PDF-së në bajt |
| `docx` | jo  | Word-i origjinal, vetëm për ruajtje: `sherbesat/<data>/<emri>.docx` |

\* Çdo shërbesë e publikuar duhet të ketë të paktën `text` ose `html` me tekst të lexueshëm. Një PDF pa tekst nuk duhet publikuar. Regjistrimet e vjetra vetëm me PDF mbeten të ruajtura, shënohen në panel si pa tekst dhe nuk shfaqen për publikun.

### Llojet

| `type` | si shfaqet |
|--------|------------|
| `oret` | Orët |
| `oret-mbreterore` | Orët Mbretërore |
| `mengjesorja` | Mëngjesorja |
| `liturgjia` | Liturgjia Hyjnore (me `rite`: Liturgjia e Shën Gojartit / e Shën Vasilit) |
| `parashenjteruara` | Liturgjia e Dhuratave të Parashenjtëruara (Kreshma e Madhe; bashkë me Mbrëmësoren) |
| `mbremesorja` | Mbrëmësorja |
| `mbremesorja-vasili` | Mbrëmësorja me Liturgjinë e Shën Vasilit (p.sh. kremtorja e Krishtlindjes, e Theofanisë, E Enjtja dhe E Shtuna e Madhe) |
| `mbremesorja-gojarti` | Mbrëmësorja me Liturgjinë e Shën Gojartit (p.sh. Ungjillëzimi në ditë jave të Kreshmës) |
| `tjeter` | Shërbesë |

Shërbesa e bashkuar (Mbrëmësorja me Liturgjinë) është **një** shërbesë: një titull, një orë, një skedar, një buton.
Mos e ndani në dy shërbesa. Pjesët e saj mund të shënohen me `parts`.

Radha brenda ditës: sipas `time` (kur e kanë), përndryshe sipas radhës së tabelës.

Shembull i një shërbese të bashkuar:

```json
{
 "id": "mbremesorja-vasili-krishtlindjet",
 "type": "mbremesorja-vasili",
 "title": "Kremtorja e Krishtlindjes",
 "time": "09:00",
 "html": "<h3 id=\"mbremesorja\">Mbrëmësorja</h3><p>…</p><h3 id=\"liturgjia\">Liturgjia e Shën Vasilit</h3><p>…</p>",
 "parts": [ { "title": "Mbrëmësorja", "anchor": "mbremesorja" }, { "title": "Liturgjia e Shën Vasilit", "anchor": "liturgjia" } ]
}
```

Te `parts`, `anchor` është `id`-ja e titullit te `html` (`<h3 id="…">`), ose, te `text`, titulli `# …` i shkruar me shkronja të vogla latine dhe viza (p.sh. `# Liturgjia e Shën Vasilit` → `liturgjia-e-shen-vasilit`).

Butonat:

- Me `text` ose `html` të lexueshëm: «Hap tekstin».
- PDF-ja, edhe kur shoqëron tekstin, nuk ka buton leximi apo shkarkimi në Shërbesat e ditës.
- Forma e autorit nuk lejon publikim pa tekst; Word-i (.docx) konvertohet në tekst/HTML para publikimit. Mos ndrysho leximin e librave të tjerë.

### Teksti (`text`)

Tekst i thjeshtë, pa HTML:
- paragrafët ndahen me **një rresht bosh** (`\n\n`); një `\n` i vetëm = rresht i ri brenda paragrafit;
- paragrafi që nis me `# ` është titull (në qendër);
- paragrafi që nis me `> ` është udhëzim/rubrikë (me të kuq, i pjerrët).

Teksti shfaqet ashtu siç është: aplikacioni nuk shton e nuk heq asgjë.

### Teksti me faqosje (`html`)

Kur shërbesa ngarkohet nga Word-i, aplikacioni e ruan faqosjen këtu; edhe agjenti mund ta shkruajë vetë. Lejohen vetëm:
- etiketat `p`, `br`, `h1`–`h4`, `b`/`strong`, `i`/`em`, `u`, `span`, si dhe `img`, `figure class="pat-inline-art"`, `figcaption` (shih «Grafikat» më poshtë);
- `id` te `p` dhe `h1`–`h4` (`a-z 0-9 -`, për `parts`);
- `style` me vetëm `text-align` (`left`, `center`, `right`, `justify`), `color` (`#rrggbb` ose `rgb(…)`) dhe `font-size` në `em` (0.7–2).

Çdo gjë tjetër hiqet (teksti mbetet). Paragrafët pa drejtim dalin të drejtuar (justify, rreshti i fundit majtas); titujt dalin gjithmonë në qendër.
E zeza dhe e bardha marrin ngjyrën e temës (e çelët / e errët); të kuqet dalin me ngjyrën e rubrikave.

#### Grafikat (imazhet) brenda `html`

Kur Word-i ka imazhe (ikona, zbukurime, gravura), aplikacioni i ngarkon vetë te `sherbesat/<data>/<emri>-img-<n>.webp|png|jpg|gif`
(imazhet mbi 1600 px ose 400 KB zvogëlohen në WebP; EMF/WMF dhe SVG nuk pranohen) dhe i vendos në vendin e tyre.
Edhe agjenti mund të vendosë imazhe: ngarko skedarin te `sherbesat/<data>/` (si te pika 3) dhe shkruaje me `src` relative:

```html
<figure class="pat-inline-art"><img src="sherbesat/2026-12-24/mbremesorja-img-1.webp" alt="" width="400" height="300"><figcaption>Ikona e Lindjes</figcaption></figure>
<p>… teksti me një kryq të vogël <img src="sherbesat/2026-12-24/kryq.png" alt="" width="16" height="16"> brenda rreshtit …</p>
```

- `img` pranohet vetëm me `src` relative `sherbesat/…`, `libra/…` ose `img/…` që mbaron me `.webp`, `.png`, `.jpg`, `.jpeg`, `.gif` (pa `..`, pa `http`, pa `data:`); atributet e lejuara: `alt`, `width`, `height` (px, numër i plotë).
- `figure class="pat-inline-art"` (+ `figcaption`) = imazh në qendër, me pamjen e grafikave të librave; `img` brenda `<p style="text-align:…">` ndjek rreshtimin e paragrafit.
- `width`/`height` janë madhësia e shfaqjes; në ekran të ngushtë imazhi ngushtohet vetë. Imazhet ruhen në telefon për pa internet.
- Kur shërbesa fshihet ose zëvendësohet nga aplikacioni, hiqen edhe imazhet e saj te `sherbesat/<data>/`.

## 3. Skedarët — `sherbesat/<VVVV-MM-DD>/<emri>.pdf` (ose `.docx`)

- Emri: `a-z 0-9 -`, p.sh. `sherbesat/2027-01-05/mbremesorja-theofania.pdf`.
- PDF-ja deri në **45 MB** (kufiri i GitHub-it për ngarkimin nga telefoni).
- Origjinalet PDF/Word nuk futen në APK dhe nuk shfaqen për lexim ose shkarkim në Shërbesat e ditës. Ruajtja në depon live nuk është arkiv privat.

## 4. Rendi i shkrimit

1. Përgatit dhe verifiko tekstin e plotë `text` / `html`. Nëse ka origjinal PDF/Word ose imazhe për tekstin, ngarkoji sipas nevojës te `sherbesat/<data>/`. Mos ngarko vetëm PDF në vend të tekstit.
2. Shkruaj (ose përditëso) `data/sherbesat_autori/<data>.json`.
3. Përditëso `data/sherbesat_autori/index.json` (data + `n`, `updated` i ri).

Pas rreth një minute (GitHub Pages) shërbesat i shohin të gjithë.
Autori mund t'i shtojë, ndryshojë ose fshijë edhe nga aplikacioni («Shto shërbesë» te faqja e ditës);
aplikacioni shkruan po këta skedarë, në po këtë format.

## Litia dhe Bekimi i Pesë Bukëve (variant opsional)

Kur burimet liturgjike e parashikojnë Litinë dhe Bekimin e Pesë Bukëve, ruaj rendin normal të Mbrëmësores të paprekur dhe përgatit një variant të plotë opsional në `data/sherbesa-ditore-<data>.json` dhe pasqyrën `.js`. Vendos variantin te `mbr.alternates` (p.sh. çelësi `me-liti` ose `rendi-i-zgjeruar`). Ai duhet të ketë të dhënat e plota të shërbesës (`titulli`, `data`, `kremtja`, `blocks`) dhe brenda `blocks` titujt e saktë `Litia` dhe `Bekimi i pesë bukëve` në rendin e tyre, me `kind: "heading"`. Nga kjo tërësi aplikacioni shfaq automatikisht butonin «Me Liti dhe Bekimin e Pesë Bukëve» dhe lejon kthimin te «Rendi vendor»; nuk ka nevojë të shtohet datë në kod.

- Verifiko për çdo ditë Tipikonë/Mujoret dhe variantin përkatës grek; mos e shto variantin në ditët e papërshtatshme ose në shërbesat e bashkuara me Liturgjinë pa burim për këtë rend.
- Ruaj të gjitha himnet e ditës, litanitë, uratat e plota, kush i thotë (prift, dhjak, psalt, kryeprift), udhëzimet e temjanisjes e të bekimit, dhe përsëritjet; çiftëzo tekstet greqisht sipas burimit dhe mos përziej variantin vendor më të gjatë me variantin enorial grek. Përkthimet vendore në greqisht nuk duhen deklaruar si origjinal.
- Referencë e verifikuar e zbatimit: Mbrëmësorja e 31 dhjetorit 2026 për 1 janar 2027 (variant opsional, një prift dhe kryeprift). Para publikimit, krahaso rendin për datën e re, jo mekanikisht duke kopjuar himnet e 31 dhjetorit.

## Lutja statike «O Perëndi, shpëtoje popullin tënd»
Në Mëngjesoren ku Tipikoja e parashikon lutjen, përdor `@lutja_pas_ungjillit` në burimin e etiketuar të `tools/paketim-sherbesash.py`, pikërisht në vendin e saj liturgjik. Teksti vendor i miratuar është në `tools/lutja_pas_ungjillit.py`. Makroja jep lutjen, «Mëshiro, o Zot» (12 herë), thirrjen e plotë të priftit dhe «Amin». Opsionalisht konfigurimi JSON `lutja_pas_ungjillit` pranon `role` (Prifti/Dhjaku), `amin` (Psalti/Lexuesi), dhe `shenjtoret` (vetëm formulimi i dokumentuar që përmend shenjtorët e ditës). Mos ndërto emra dhe mos ndrysho rendin vendor apo rendin e zgjeruar. Pas përgjigjeve vazhdo sipas Tipikosë: në rendin normal të kremtes Shkurtorja e Shtëpia, në rendin e zgjeruar apo të dielave rendi i parashikuar. Kontrolli i paketimit ndalon Mëngjesoren me Ungjill të titulluar nëse lutja ose përgjigjet mungojnë; nuk ua shton lutjen shërbesave që nuk e kanë.

Kontrolli i të gjitha skedarëve me datë: `python tools/lutja_pas_ungjillit.py`.

## Pjesët statike dhe rendet e shërbesave
Asnjë tekst statik i miratuar shqip nuk ripërkthehet ose zëvendësohet nga GOARCH. Përdoren tekstet vendore; greqishtja merret nga origjinali i dëshmuar, jo përkthim mbrapsht. Te Perëndi është Zoti ruhen tri vargjet e Mëngjesores vendore; kontrolli i paketimit i verifikon. Rendi normal ndjek Tipikonë e Kishës Orthodhokse të Shqipërisë dhe Kremtoren; troparët shtesë të rendit grek mbeten vetëm te rendi i zgjeruar. Më 1 janar Tipikoja 2027 f. 6 përcakton 3 vargëzime të Lavdërimeve, të parin dy herë; i katërti i GOARCH-it vetëm te rendi i zgjeruar.
