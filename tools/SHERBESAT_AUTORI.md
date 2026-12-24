# Shërbesat e ditës nga autori — formati për agjentin

Aplikacioni i lexon këto skedarë nga depoja **live** (`Nelo1231/fjala-e-shenjte-live`, dega `main`), nëpërmjet GitHub Pages.
Asnjë ndryshim kodi nuk duhet: mjafton të shkruhen skedarët më poshtë. Shërbesat del te «Shërbesat e ditës»
(`#/sherbesa-dites/<data>/…`) si butona të vegjël («Hap PDF» / «Hap tekstin») poshtë butonave të ditës.
Shërbesa e Tipikosë mbetet si është.

## 1. Lista e ditëve — `data/sherbesat_autori/index.json`

E vogël: vetëm datat që kanë shërbesa dhe sa janë.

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
- `n`: numri i shërbesave të ditës. Data me `n: 0` (ose që mungon) nuk shfaqet.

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
| `pdf`  | jo* | shtegu i PDF-së: `sherbesat/<data>/<emri>.pdf` (data duhet të jetë e njëjta ditë) |
| `size` | jo  | madhësia e PDF-së në bajt (për përqindjen e shkarkimit) |
| `docx` | jo  | Word-i origjinal, vetëm për ruajtje: `sherbesat/<data>/<emri>.docx` |

\* Çdo shërbesë duhet të ketë të paktën `pdf`, `text` ose `html`.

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

- Me `pdf`: butoni «Hap PDF» e hap si libër me faqe që kthehen; lart është «Shkarko».
- Vetëm me `text` / `html`: butoni «Hap tekstin»; lart është «Shkarko PDF» (PDF A5 nga teksti).
- Me të dyja: lexuesi ka zgjedhjen PDF / Teksti.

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
E zeza dhe e bardha marrin ngjyrën e temës (e çelët / e errët); të kuqet dalin me ngjyrën e rubrikave. Njësoj edhe te «Shkarko PDF».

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
- `width`/`height` janë madhësia e shfaqjes; në ekran të ngushtë imazhi ngushtohet vetë. Imazhet ruhen në telefon për pa internet dhe dalin edhe te «Shkarko PDF».
- Kur shërbesa fshihet ose zëvendësohet nga aplikacioni, hiqen edhe imazhet e saj te `sherbesat/<data>/`.

## 3. Skedarët — `sherbesat/<VVVV-MM-DD>/<emri>.pdf` (ose `.docx`)

- Emri: `a-z 0-9 -`, p.sh. `sherbesat/2027-01-05/mbremesorja-theofania.pdf`.
- PDF-ja deri në **45 MB** (kufiri i GitHub-it për ngarkimin nga telefoni).
- Skedarët nuk futen në APK as në përditësimet: telefoni i merr vetëm kur hapen, pastaj i mban edhe pa internet.

## 4. Rendi i shkrimit

1. Ngarko PDF-në / Word-in (dhe imazhet e `html`-së) te `sherbesat/<data>/`.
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
