# Raporti i zbatimit — Fjala e Shenjtë

Data: 21 nëntor 2026 · Projekti: PWA në JavaScript (pa React/TypeScript) + Android pa Gradle + skripte Python.
Puna u bë mbi kodin ekzistues, pa hequr funksione.

## Sinkronizimi në GitHub, pa PC (22 nëntor 2026)
- **Workflow i ri** `.github/workflows/sinkronizimi.yml` + `cloud/sinkronizo.py`, çdo orë në minutën 35:
  - lajmet dhe gazetat, mitropolitë, Shkolla, transmetimet;
  - Kinemaja dhe titrat shqip;
  - Kërkim, tekstet liturgjike, Këndi i Lutjes, librat e Kishës (PDF), faqet e reja të Kishës.
- **Si punon**:
  - vetë-riparimi është i njëjtë me atë të PC-së;
  - përkthimi offline bëhet me Argos në GitHub;
  - Apify përdoret vetëm 4 herë në ditë, me sekretin `APIFY_TOKEN`; çelësi nuk kopjohet kurrë në repo (`copy_cloud_tools` e heq dhe e kontrollon).
- **PC-ja**: kur reja ka sinkronizuar në 3 orët e fundit, i merr të dhënat nga GitHub dhe nuk i rimerr vetë; publikon vetëm kodin e aplikacionit.
- Ikonat e ditës mbeten te `ikonat.yml`.

## Përditësimi 3.2.19 (22 nëntor 2026)
- **Postimet në Facebook të Radio Ngjallja dhe të mitropolive**, me tekstin e plotë dhe fotot e shërbesave (deri në 10 për postim, WebP te `img/mitropolite/`):
  - faqet, të verifikuara me Apify: Korçë (`profile.php?id=100067613483874`), Gjirokastër (`profile.php?id=61586890914979`), Fier (`MitropoliaFier`), Elbasan (`mitropolia.elbasan`), KOASh/Tiranë (`koash1991`), Radio Ngjallja (`RadioNgjallja`);
  - Berati nuk ka ende faqe të verifikuar;
  - secili postim shkon te gazeta javore e mitropolisë së vet; ato të Radio Ngjallja dalin edhe te «Kisha › Radio Ngjallja», bashkë me shkrimet e media.ngjallja.org;
  - postimi hapet brenda aplikacionit (`#/postim/<mitropolia>/<id>`): emri, data, kuverta e fotove, teksti dhe lidhja e postimit origjinal.
- **Kursimi i krediteve Apify** (plani 5 $/muaj): merren vetëm postimet pas të fundit që kemi (`onlyPostsNewerThan`), edhe për Facebook-un e Shkollës; Facebook-u merret në GitHub në orët e Apify-t (4, 10, 16, 22 UTC).
- U rregulluan Vatican News dhe Orthodox Times (Fanari), që nuk merreshin më për shkak të një fushe që mungonte (`id`/`name`).

## Përditësimi 3.2.18 (22 nëntor 2026)
- **Zëri i Apostullit dhe i Ungjillit përputhet me tekstin:**
  - zëri ndjek referencën e Tipikosë (më parë ndiqte referencën e Ungjillorit, që ndonjëherë ishte tjetër perikopë);
  - teksti i shfaqur krahasohet me vargjet zyrtare të KOASh (`orthodoxalbania.org` · `calendar-scripture`);
  - kur nuk përputhet (p.sh. 19 dhe 26 dhjetor) ose mungon (25 dhjetor), vendoset teksti i KOASh varg pas vargu dhe zëri ndriçon vargun që lexohet;
  - referencat me dy libra («Llk. 14:16-24, Mt. 22:14») dhe gabimet e shkrimit («Heb. 11:910») lexohen saktë;
  - vargjet ruhen në pajisje pasi shkarkohen një herë.
- **Kambanorja u hoq** (kodi, stilet dhe README); lidhja e vjetër të çon te Shpirti.
- **Lëvizja e unifikuar:** një sustë fizike e vetme (kurba `linear()` e llogaritur nga sustë e amortizuar) për hyrjen e faqeve, fletët, pllakat, butonat dhe navigimin; shtypja tkurret shpejt dhe kthehet me sustë; respektohet «lëvizje e pakësuar».
- **Kartat e harmonizuara:** rreze 22 px për kartat, 18 px për pllakat, 14 px brenda; hije të përbashkëta (edhe në temën e errët).
- Kontrolli i ~66 faqeve: asnjë gabim në konsolë.
- Sinkronizimi në GitHub nis edhe kur ndryshon vetë workflow-i (GitHub e vonon orarin e ri).

## Përditësimi 3.2.17 (22 nëntor 2026)
- **Shërbesat e ditës**:
  - renditja është Mëngjesorja, Liturgjia (kur e cakton Tipikoja), Mbrëmësorja, Tipikoja;
  - Mbrëmësorja e faqes së sotme është ajo që psalet sonte, pra e datës së nesërme (e shtuna jep Mbrëmësoren e Madhe të së dielës).
- **Pa dublikime**:
  - «Shërbesa e së Dielës» u bashkua me «Shërbesat e ditës»; lidhjet e vjetra `#/edjela` çojnë aty;
  - «Tekste liturgjike» është tani vetëm Biblioteka;
  - «Këndi i Lutjes» u hoq nga Libraria (mbetet te Shërbesat dhe te Kisha);
  - Këndi i Lutjes nuk përsërit shërbesat që kanë faqen e vet (Mbrëmësorja/Mëngjesorja, Pasdarka, Akathisti, Kungimi);
  - Biblioteka e shfaq çdo PDF vetëm një herë.

## Përditësimi 3.2.16 (22 nëntor 2026)
- **Librat e Kishës hapen kudo në lexuesin tonë**, kurrë si faqja e Kishës:
  - 135 PDF-të (159 MB) ruhen te `pdf/` me lejen e Kishës dhe publikohen me faqen në GitHub;
  - web-i dhe iPhone i lexojnë nga kopja jonë, Android-i nga ndërmjetësi vendas `/oa-pdf/`;
  - kur s'hapet, del «Provo sërish», jo faqja e tyre;
  - edhe «Tekste liturgjike» te Kisha hapen në lexuesin tonë kur PDF-ja është te librat;
  - sinkronizimi javor («Librat e Kishës») shkarkon librat e rinj.

## Përditësimi 3.2.15 (22 nëntor 2026)
- **Shërbesat e ditës** (`#/sherbesa-dites/<data>/<mbr|men|lit|tip>`): Mbrëmësorja, Mëngjesorja dhe Liturgjia për çdo ditë, sipas Tipikosë.
  - Pjesët e Mineut shfaqen me fjalët e Tipikosë.
  - Leximet profetike merren nga libri ynë.
  - Karta e ditës ka një buton të vogël «Shërbesat e ditës».
- **Gazetat**:
  - numrat javorë dalin të dielën në 20:00, edhe në web, service worker dhe Android;
  - lajmet në anglisht nuk dalin më si shqip;
  - margjinat e faqes janë 60px në të katër anët;
  - balanca e lajmeve: Kisha e Shqipërisë, pastaj Fanari dhe kishat greke, pak lajme sllave/ruse; burimet alternohen.
- **Biblioteka**:
  - 137 librat e shërbesave të KOASh (`tools/merr_flipbooks.py` → `data/flipbooks.json`);
  - lexues flipbook i yni (pdf.js);
  - në Android PDF-të merren me ndërmjetësin vendas `/oa-pdf/`;
  - në fund ka vetëm një rresht burimi.
- **Këndi i Lutjes te Kisha** (`#/kisha-lutjet`):
  - kartë në krye të seksionit Kisha;
  - shërbesat e reja që shton Kisha shënohen «E re»;
  - filtri ORTHO zbatohet si kudo.
- **Muzika sipas kalendarit**:
  - himnet e Krishtlindjes (zbritësoret «Ja Krishti lind»): 10% nga 21 nëntori ora 17:00, 50% nga 26 nëntori, periudhë e plotë nga 20 dhjetori;
  - pas-kremtet e të kremteve të mëdha: 50% himne të së kremtes;
  - Paraklisi në Kreshmën e Fjetjes (1–13 gusht);
  - kore të reja greke dhe athonite nga kërkimi publik i YouTube.
- **Kinemaja**:
  - titra shqip (WEBVTT) për «Urdhërimi i Madh» 1939, «Lindja e Krishtit» 1952 dhe «Gjaku i Jisuit» 1941;
  - hapi «Titrat shqip» është në sinkronizim dhe në APK.
- **Pamja**:
  - titujt e pllakave «Lutja» nuk ndahen në mes të fjalës;
  - temat e ngjyrave ndryshojnë edhe kartën e ditës, kartën e Shpirtit, radion, Këndin e Lutjes dhe fletën e kalendarit.
- **Nuk u bë, me qëllim**: filmat nga faqe pirate (donkey.to, dorawatch.org). Kinemaja përdor vetëm burime të ligjshme.

## Çfarë u bë

### 1. Leximet e Liturgjisë sipas Tipikosë
- Skedar i ri `js/lexime.js` (`window.Lexime`): lexon rreshtat «APOSTULLI …» dhe «UNGJILLI …» te «Në Liturgji» i Tipikosë së ditës dhe i lidh me tekstet e plota të KOASh në `data/apostulli.json` dhe `data/ungjilli.json`.
- Si gjendet teksti:
  1. libri + kapitulli:vargu i fillimit;
  2. leximi i së kremtes së datës (p.sh. «8 Nëntor · Në Liturgji»), vetëm kur kapitulli përputhet;
  3. dita e javës + numri i javës (Letrat, Llukai, Mattheu, Joani…). Për të dielat, numri nxirret nga referenca, sepse Tipikoja mund ta zhvendosë ciklin (p.sh. 8 nëntor: Llk. 8:41-56).
- Paravargu:
  - merret nga leximi i së kremtes kur ka;
  - përndryshe nga «Paravargjet e Apostullit» sipas ditës;
  - të dielën, sipas tingullit që shënon Tipikoja.
- U ndreqën dy gabime shkrimi në Paravargun e Kryeengjëjve (e hëna, Ps. 103):
  - «Ai që bën ëngjëjt e tij frymë, dhe shërbëtorët e vet flakë zjarri.»
  - «Beko Zotin, o shpirti im.»
- Faqja «Apostulli / Ungjilli i ditës»:
  - shfaq përshkrimin e Tipikosë, referencën, Paravargun e plotë dhe tekstin e plotë;
  - kur ka disa lexime (e kremtja + dita), shfaqen të gjitha.
- Karta «Sot në Kishë» tregon referencat e Tipikosë.
- Rezerva: kur Tipikoja nuk ka lexim për ditën ose për vitin, përdoret si më parë API e orthodoxalbania.org. Asnjë lexim nuk shpiket: kur teksti nuk gjendet, shfaqet vetëm referenca.
- Mbulimi për 2026 (test me Node mbi çdo ditë):
  - Apostulli: 315 nga 321 lexime;
  - Ungjilli: 299 nga 324;
  - ditët e kreshmës pa Liturgji nuk kanë lexime.

### 2. Profecitë (Leximet biblike të Mbrëmësores)
- Vargjet e Profecive shfaqen vetëm ditët kur Tipikoja cakton «LEXIMET biblike» në Mbrëmësore. Për 2026 janë 50 ditë të kremte.
- Shfaqen vetëm leximet e asaj së kremteje. Pas orës 14 shfaqen edhe ato të së kremtes së nesërme, sepse Mbrëmësorja i paraprin festës.
- Ditët e tjera nuk shfaqen më.

### 3. Gazeta
- Kur numri i ri është ende bosh (burimet nuk janë përditësuar), nuk shfaqet më faqe bosh. Mbahet numri i fundit i plotë, me shënimin «Numri i sotëm po përgatitet — po shfaqet numri i fundit i plotë.»

### 4. Ndërfaqja
- Karta e datës: dita/muaji nuk dalin më jashtë kartës. Gjerësia përshtatet; u testua në 375 px.
- «Ruaj»: përmasat e fotos (1:1 … 19:9) shfaqen vetëm pasi shtypet «Ruaj» dhe fshihen sa herë hapet fleta.
- Titulli «Fjala e Shenjtë» në krye të gazetës u mat dhe është i qendërzuar.

### 5. Gazeta — shkrimet e plota (hapi 2)
- **Lexuesi i shkrimeve** (prekja e një shkrimi te gazeta ose te gazetat e Mitropolive): për shkrimet e orthodoxalbania.org merr live gjithë shkrimin dhe të gjitha fotot e tij.
  - Teksti merret si paragrafë të thjeshtë, pa HTML të huaj, kështu që nuk ka rrezik XSS.
  - Shkrimi ruhet në telefon dhe hapet më pas edhe pa internet.
  - Albumi me të gjitha fotot hapet në madhësi të plotë.
  - Burimi, data dhe lidhja mbeten në fund.
- **Fotot pa prerje**: te gazeta dhe te lexuesi fotot shfaqen të plota.
- **Renditja**:
  - Gazeta e ditës: KOASH → Patriarkana Ekumenike dhe Patriarkanat → Bota orthodhokse → Kishat e botës.
  - Gazetat e javës: Mitropolitë → Radio Ngjallja → Patriarkana Ekumenike (Fanari) → Kishat → Vatikani.
- **`tools/merr_mitropolite.py`**: ruan edhe tekstin e plotë (`text`) të çdo shkrimi të KOASH për gazetat e Mitropolive, si për predikimet.
  - Funksioni `paras_of` u testua.
  - Të dhënat e reja dalin në sinkronizimin e ardhshëm.

### 6. Hequr / zhvendosur me kërkesë
- Hiqen «Temjanica dhe Kacia»: faqja tani është vetëm «Qiriri».
- Hiqen «Kandili i shtëpisë» dhe «Lavdi për të gjitha». Lidhjet e vjetra kthejnë te Shpirti.
- «Udhëtimi në Shkrim» kalon brenda «Loja e Psaltirit», me titullin «Rruga e Fjalës».

### 7. Gazeta — faqja e parë plot, përmbledhje 1/3
- Faqja e parë mbushet deri poshtë, pa kolona bosh, pa shënime dhe pa «…».
  - Seksioni i vetëm zë gjithë gjerësinë; numri i kolonave përshtatet me gjerësinë (deri në 5).
  - Shkrimet shkurtohen me përmbledhje nxjerrëse (fjalitë kryesore, sipas renditjes origjinale) aq sa duhet që të mbushet faqja.
- Faqja e fundit mbushet me fjalë të Etërve: sipas temës së ditës së pari, pastaj «Etërit flasin».
- Lajmet kanë fushën `sum`: përmbledhje me 1/3 e tekstit, që e bën skripti.

### 8. Lajmet nga të gjitha Kishat, në shqip
- `tools/merr_lajmet.py` i përkthen lajmet në anglisht me **Argos Translate**, offline, pa çelës dhe pa shërbim të jashtëm.
  - Përkthehen titulli, hyrja dhe përmbledhja; origjinali ruhet te `title_orig` / `text_orig`.
  - Te burimi shfaqet «përkthim automatik».
  - Përkthimet ruhen në `tools/_perkthime.json`, që të mos përkthehen dy herë.
  - Çdo sinkronizim ka buxhet 480 s (`FS_TR_SEK`) dhe merr lajmet e 21 ditëve të fundit (`FS_TR_DITE`).
- Gjendja aktuale: 466 lajme, nga të cilat 244 të përkthyera. 34 të tjera përkthehen në sinkronizimet e ardhshme.
- Burime të reja te aplikacioni: Orthodoxia.info, Ancient Faith, PEM, OAJ.
- Përkthimi bëhet vetëm në sinkronizimin e PC-së (`auto_sinkronizo`). GitHub Actions nuk e ka Argos.

### 9. Tipikoja — Mbrëmësorja e sontme te dita e sotme
- Mbrëmësorja që Tipikoja e shënon te dita e nesërme («Në Mbrëmësore…») shfaqet te dita e sotme, si «Në Mbrëmësore · sonte, për …», sepse bëhet sonte.
  - E njëjta logjikë vlen te Kalendari, Tipikoja dhe lista e shërbesave.
  - Mbrëmësorja e mbrëmjes së kaluar nuk përsëritet.
- U ndreqën 8 shprehje të rregullta që kishin karakterin «backspace» në vend të `\b` (p.sh. Uratat, «Prelati ose Lexuesi»).

### 10. Cilësimet (`#/cilesimet`, butoni ⚙ te Lexo dhe Shpirti)
- **Ngjyrat**: Pergamenë, Kafe, Blu bizantine, Sipas telefonit.
- **Të dhënat e mia**: emri, emri i pagëzimit, «Nuk jam pagëzuar ende».
  - Përditëson ditën e emrit dhe njoftimet.
  - Ruan datat e zgjedhura kur emri i pagëzimit nuk ndryshon.
- **Njoftimet**: secili lloj ndizet ose fiket veçmas, me «Të gjitha / Asnjë»:
  - vargu i ditës, Liturgjia, ditët e emrit, qirinjtë, Kungimi;
  - shërbesat live, Kinemaja;
  - gazeta e ditës, gazetat e javës, lajmet.
  - Android: kujtesat planifikohen vetëm për llojet e ndezura.
  - Web: zgjedhjet i dërgohen service worker-it.

### 11. Shërbesat live (`#/transmetime`, te Kisha dhe te Shërbesat)
- `tools/merr_transmetimet.py` lexon RSS-në publike të kanalit YouTube të Radio Ngjallja, pa API dhe pa çelës.
  - Shkruan `data/transmetimet.json`: shërbesat shënohen veçmas dhe ruhen deri në 120 video.
- Faqja:
  - butoni kryesor hap transmetimin live kur po bëhet një shërbesë, përndryshe shërbesën e fundit;
  - «Transmetimi live» provon gjithmonë kanalin live;
  - lista «Shërbesat e fundit» dhe «Të tjera nga Radio Ngjallja»;
  - shenjat LIVE / SË SHPEJTI.
- Gjithçka luhet brenda aplikacionit: në web me lojtësin zyrtar të YouTube, në Android me lojtësin e aplikacionit. Ruhet edhe ku mbete.
- Njoftimet:
  - Android: kujtesë kur nis një shërbesë e caktuar;
  - Web: njoftim kur del një shërbesë e re (service worker).

### 12. Kinemaja (`#/kinema`, te Lexo)
- `tools/merr_kinema.py` krijon `data/kinema.json` nga dy burime, pa shpikur asgjë:
  1. `data/kinema_autori.json` — filmat e autorit (nga paneli i Kinemasë: «Eksporto katalogun»);
  2. listat publike të Radio Ngjallja që janë dokumentarë, histori ose jetë shenjtorësh. Sot janë 6 seri dhe 74 episode, me titujt dhe kohëzgjatjet ashtu siç janë.
- Faqja:
  - **Kreu**: titulli kryesor, «Vazhdo shikimin», «Të rejat», premierat dhe radhët sipas 8 kategorive;
  - **Kërkimi dhe filtri**: kërkim në tituj e episode, filtër sipas kategorisë;
  - **Shenjat** (14 ditë): I RI, SERI E RE, EPISOD I RI, SË SHPEJTI;
  - **Qendra e njoftimeve** 🔔: pika e kuqe për të rejat; çelësi i njoftimeve të Kinemasë;
  - **Premierat**: «Më kujto» (kujtesë në 9:00 të ditës) dhe «Në kalendar» (skedar `.ics`).
- **Faqja e titullit**: posteri, përshkrimi, sezonet, episodet me progresin, «Vazhdo · ep. N (koha)» dhe «Nga fillimi».
- **Lojtësi**:
  - YouTube në web: lojtësi zyrtar (youtube-nocookie). Ruhet ku mbete, vazhdon nga aty, kalon vetë te episodi tjetër dhe titrat parapëlqehen në shqip.
  - YouTube në Android: lojtësi i aplikacionit, nga sekonda ku mbete.
  - Video e drejtpërdrejtë (mp4): kontrolle të plota (±10 s, shpejtësia, zëri, ekran i plotë, dritare e vogël). Titrat shqip SRT/VTT kanë madhësi dhe sfond që zgjidhen.
- **Paneli i autorit** (vetëm në modalitetin e autorit): shto, ndrysho ose fshi filma dhe seri. «Eksporto katalogun» → `kinema_autori.json`, që sinkronizimi e publikon.

### 13. Sinkronizimi
- `tools/auto_sinkronizo.py` ka dy hapa të rinj: «Transmetimet» dhe «Kinemaja». Të dy i publikon te depoja live.
- Depoja live nuk ka ende `transmetimet.json` / `kinema.json`, prandaj tani jep 404 dhe aplikacioni përdor kopjen lokale. Kjo ndreqet në sinkronizimin e ardhshëm.
- Lajmet e kategorive të UGO.al japin 404 (faqja i ka ndryshuar adresat); lajmet kryesore të UGO.al merren normalisht.
- **Çdo orë**: detyra e Windows-it `FjalaEShenjte_AutoSync` tani nis çdo orë (në :00) dhe në hyrje (`tools/regjistro_detyren.py`).
  - Hapat me Apify (Instagram i ikonave, Facebook-u i Shkollës) bëhen vetëm çdo 6 orë (`FS_APIFY_ORE`), që kreditet të mos shumëfishohen. Me `--apify` detyrohen.
  - Koha maksimale e një xhirimi: 50 minuta. Xhirimet nuk mbivendosen.
  - Sinkronizimi i 20:00 publikoi `transmetimet.json` dhe `kinema.json` te depoja live.

### 14. Jerondikon
- Libri quhet tani «Jerondikon» në aplikacion: pllaka te Lexo, titulli i librit, Historia e ditës dhe skripti që e krijon.
- Te Shtojca u hoqën «Settings», «Gjuha» dhe «Menu»: ishin butona të faqes së Kishës, të kapur pa tekst. Skripti tani i hedh temat pa tekst.
- Rrugët (`#/jerontikoni`) dhe emrat e skedarëve mbeten si ishin. Tekstet e burimeve (Sinaksari, lajmet) nuk ndryshohen.

### Skedarë të ndryshuar
- `js/lexime.js` (i ri)
- `js/app.js` (`APP_VERSION` 3.1.6)
- `index.html` (`?v=3.1.6`, ikonat `i-gear` dhe `i-film`)
- `sw.js` (`fs-v116`, njoftimet sipas zgjedhjes, Live, Kinemaja)
- `css/app.css`, `css/glass.css`
- `data/apostulli.json` / `.js`, `data/lajme_bota.json` / `.js`
- `data/transmetimet.json` / `.js` (i ri), `data/kinema.json` / `.js` (i ri)
- `tools/merr_lajmet.py`, `tools/auto_sinkronizo.py`, `tools/merr_shkollen.py`, `tools/regjistro_detyren.py`, `tools/extract_gerontikon.py`
- `data/jerontikoni.json` / `.js` (titulli)
- `tools/merr_transmetimet.py` (i ri), `tools/merr_kinema.py` (i ri), `tools/_perkthime.json` (i ri)

## Çfarë u testua
- `node --check` për `js/app.js` dhe `js/lexime.js`: pa gabime sintakse.
- Përputhja e leximeve për çdo ditë të 2026 (skript Node).
- Në shfletues, në 375 px:
  - Apostulli dhe Ungjilli i 21 nëntorit (Heb. 9:1-7 me Paravargun; Llk. 10:38-42, 11:27-28);
  - karta «Sot në Kishë»;
  - gazeta me numrin e fundit të plotë;
  - fleta «Ndaj» me «Ruaj».
- Në shfletues (3.1.5):
  - Cilësimet: njoftimet ruhen dhe arrijnë te service worker-i;
  - Shërbesat live: lista, luajtja e shërbesës së fundit;
  - Kinemaja: kreu, kërkimi, faqja e serisë, luajtja e episodit, ruajtja e pozicionit («Vazhdo · ep. 2 (0:14)»), qendra e njoftimeve;
  - në 375 px dhe në temën e errët, pa rrëshqitje anësore.
- Gazeta e 20 nëntorit: faqja e parë plot (8 shkrime në 5 kolona), faqja e fundit 100%.
- Konsola: pa gabime JavaScript. Gabimet CORS të media.ngjallja.org në shfletues janë të vjetra: në Android ato i merr ura vendase.
- `npx tsc --noEmit` dhe `npm run build` nuk aplikohen: projekti nuk ka `package.json` ose TypeScript.

## Çfarë mbetet (nuk është bërë në këtë hap)
- **Alliluia**: të dhënat e KOASh nuk e përmbajnë. Duhet burimi para se të shfaqet.
- **Leximet pa tekst**: 6 Apostuj dhe 25 Ungjij mbeten me referencë dhe API rezervë, p.sh. Theofania, Ndritshmja, disa të kremte.
- **Ngarkimi i Tipikosë (PDF/DOCX, 2027)**: kontrolli para aktivizimit dhe historiku i versioneve nuk janë bërë. Motori i ri pret `tipikoja.json` me fushën `year`.
- **Gazeta**:
  - teksti i plotë i shkrimeve të UGO.al: duhet shtuar ugo.al te lejet e `fetchText` në Android ose te skripti;
  - leximi me zë;
  - PDF i plotë me shkrimet e gjata.
- **Përkthimi**: bëhet offline me Argos, vetëm në PC. GitHub Actions nuk përkthen.
- **Shkolla e Muzikës / Stories, Radio Ngjallja (YouTube)**: vetëm me rrugë të autorizuara (API zyrtare me çelës në GitHub Secrets).
- **Editori i faqes, OLED, navigimi me 5 seksione**: pa ndryshime.
- **Filmat e Kinemasë (105 tituj)**: kërkon dokumentin origjinal me titujt dhe lidhjet e autorizuara. Shtohen nga paneli i autorit; nuk u shpikën tituj, lidhje ose disponueshmëri.
- **Njoftimet e Android-it për Live/Kinema të reja**: Android tani ka kujtesat e planifikuara (premierat, shërbesat e caktuara). Njoftimi «u shtua diçka e re» kur aplikacioni është mbyllur kërkon një kontroll vendas në Java dhe APK të re.
- **20 veçoritë, «rrjeti» i moduleve, IndexedDB/migrimet, testet Python**: nuk janë nisur.
- Qiriri nga «Qiriri model.png» dhe ndërtimi i APK 1.8 mbeten nga hapat e mëparshëm.
- Ndryshimet nuk janë bërë commit.

## 3.2.20 (22 nëntor 2026)
- **Kisha › Mitropolitë**: postimet e Facebook-ut të ndara sipas mitropolisë (Tirana gjithmonë e para), në stilin tonë; hapen te #/postim, videot (edhe live të Radio Ngjallja) luhen brenda faqes, asnjë lidhje drejt faqeve të tyre. Radio Ngjallja mbetet te skeda e vet.
- **Pa dublime**: i njëjti postim në dy faqe (titulli + dita) del një herë, më i ploti; videoja e tjetrit bashkohet te ky. Të hequrat ruhen te `fb_seen` që të mos paguhen sërish.
- **Tekste të plota**: shkronjat «zbukuruese» të Facebook-ut kthehen në të zakonshme (NFKC); gazeta e ditës ka seksionin «Mitropolitë dhe Radio Ngjallja» me tekstin e plotë dhe burimin pa lidhje.
- **Sa më shpejt**: Facebook-u kontrollohet çdo orë (05–23 ora e Shqipërisë) në GitHub, vetëm postimet pas kontrollit të fundit (filtri me orë UTC), me kufirin automatik të buxhetit të Apify (4.6 $/muaj).
- **Biblioteka e Kishës**: Libraria e Kishës u shkri me Bibliotekën (leximi + librat e shërbesave, një kërkim i vetëm); #/libraria hap Bibliotekën.
- **Ungjilli i së Dielës**: te #/dita/ungjilli del së pari Ungjilli i Mëngjesores (ngjallësor I–XI, numri nga Kalendari zyrtar), pastaj ai i Liturgjisë; zëri i lexon të dy. I dhe II merren nga teksti i KOASh.

## 3.2.21 – 3.2.22 (22 nëntor 2026)
- **Shkolla**: postimet nuk përsëriten më (njihen sipas id-së, jo sipas lidhjes «pfbid» që Facebook-u e ndryshon; Facebook ↔ Instagram i njëjti postim del një herë); Apify merr vetëm postimet pas të fundit, deri në orë. Dedupe edhe në aplikacion (mzDedupe).
- **Android**: aplikacioni nuk mbyllet më nga gjendja e madhe e WebView-it (ruhet vetëm adresa); WebView-i i mbyllur nga sistemi rindërtohet në vend (onRenderProcessGone); roja e nisjes rinis vetëm pas 25 s dhe kur faqja shihet.
- **Ngecja e prekjeve**: hiqen 24 turbullimet (backdrop-filter) e butonave të reel-it dhe «filter» në shtypje; faqet hyjnë më shpejt (.36 s); telefonat me pak kujtesë kalojnë vetë në «eco».
- **Kreu**: hija mbulon gjithë imazhin (pa rrip poshtë), faqja nuk zgjatet më; Ken Burns i gjallë me tri drejtime.
- **Kisha**: Mitropolitë në një kategori me buton; postimet dalin kur hapet.
- **Shërbesat**: pa shënime (rubrika), vargjet e psalmeve një nga një, «O Zot thirra» nis te vargu që thotë Tipikoja pa «Kur ka dhjetë/tetë…»; Gjashtëpsalmi dhe Psalmi nistor të palosur me «Shfaq».
- **Gazetat**: u hoq gazeta e Radio Ngjallja.

## 3.2.23 (22 nëntor 2026)
- **Burimi**: një rresht i vetëm, shumë i vogël, në fund të shkrimit. Rreshti «Burimi: Romfea.gr — data» brenda tekstit hiqet dhe emri i burimit origjinal bashkohet me rreshtin e fundit (p.sh. «Burimi: Romfea.gr · KOASh · orthodoxalbania.org»). Edhe te gazeta burimi është 10.5 px.
- **Kisha pa përsëritje**: lajmet, postimet e mitropolive dhe skeda «Lajme Orthodhokse» u hoqën nga Kisha; jetojnë vetëm te Lexo › Gazetat. U hoq edhe rifreskimi/njoftimi i lajmeve çdo 5 minuta. Kisha mban radion, shërbesat live, Shkollën, Këndin e Lutjes dhe rubrikat. #/lajme hap Gazetat.
- **Superlibri**: hiqet nga «Ushqim për shpirtin»; është seri te Kinemaja (#/superlibri hap #/kinema/t/superlibri).
- **Predikimet**: sinkronizimi merr nga media.ngjallja.org predikimet e Kryepiskopit Joan dhe të mitropolitëve (tekst i plotë, pa nënshkrimin e redaksisë), secili te mitropolia e vet; i njëjti predikim te KOASh dhe Radio Ngjallja del një herë. Gazeta e ditës i boton të plota në faqet e veta (Kryepiskopi i pari, deri në 4), edhe postimet e gjata «Predikim…» në Facebook.
- **Albumet e plota**: postimi i Facebook-ut (Apify jep vetëm disa foto) merr gjithë fotot e shkrimit të njëjtë te KOASh ose Radio Ngjallja (e njëjta ditë, i njëjti titull). Pa shpenzim shtesë në Apify.

## 3.2.24 (22 nëntor 2026)
- **Kisha**: u hoq karta «Këndi i Lutjes»; mbetet te Lexo › Biblioteka (#/kendi-lutjes).

## 3.2.25 (22 nëntor 2026)
- **Kisha**: u rikthyen lajmet (KOASh, Radio Ngjallja, Lajme Orthodhokse), butoni Mitropolitë dhe rifreskimi i lajmeve; Këndi i Lutjes mbetet jashtë Kishës (te Lexo › Biblioteka).
- **Mitropolitë te Kisha**: përveç postimeve të Facebook-ut, edhe predikimet e plota të Kryepiskopit dhe të mitropolitëve (KOASh, Radio Ngjallja); kopja e predikimit në Facebook bashkohet, videoja mbetet.

## 3.2.26 (22 nëntor 2026)
- **Fotot si ikonat, kudo**: çdo foto e prekur (shkrime, lajme, postime të mitropolive dhe të Shkollës, predikime) hapet në ekran të plotë si Ikona e ditës, me gjithë fotot e atij shkrimi (prek → tjetra, rrëshqit poshtë → mbyll) dhe burimin poshtë. Te postimet, rrëshqitja anash kalon te fotoja tjetër.

## 3.2.27 (22 nëntor 2026)
- **E njëjta foto vetëm një herë**: fotoja kryesore sipër shkrimit nuk përsëritet më si foto e parë brenda tekstit (krahasohet skedari pa madhësinë); edhe fotoja kryesore hapet në ekran të plotë si ikona.

## 3.2.28 (22 nëntor 2026)
- **Shërbesat · Lavdi / Tani**: shënjat «Lavdi…» dhe «Tani…» para himneve u bënë dhoksologji e plotë, në qendër («Lavdi Atit e Birit edhe Shpirtit të Shenjtë.» · «Tani e përherë e në jetë të jetëve. Amin.»), aty ku i vendos Tipikoja. Mbetjet «“Lavdi...” dhe “Tani...”.» nga shënimet e prera hiqen kudo (ishin përsëritje). Edhe rreshtat «Lavdi Atit…» / «Tani e përherë…» të librit dalin në qendër.

## 3.2.29 (22 nëntor 2026)
- **Lavdi dhe Tani kudo të plota**: çdo «Lavdi…», «Tani…», «Lavdi… Tani…» (edhe «Lavdi», «Lavdi dhe Tani» para himneve, brenda udhëzimeve, te Këndi i Lutjes dhe Tipikoja) shkruhet në formën e plotë; para himneve në qendër.
- **Ndenjësoret**: një grup i vetëm me titullin «Ndenjësoret» (burimi një herë); «Pas Stihologjisë së parë / së dytë» nëntituj të vegjël.
- **Tituj**: «Përlëshorja e Ngjalljes» (njëjës), «Ting. Tërth.» (jo «Tërt.»), «Bekimtoret Ngjallësore» si titull si të tjerët.

## 3.2.30 (22 nëntor 2026)
- **Këndi i Lutjes · inicialet**: paragrafët me inicial të KOASh (p.dc, 303 vende) nuk dalin më të gjithë me shkronja gjigante; vetëm shkronja e parë është e madhe. Inicialet pas rolit («Dhjaku: Beko…», 153 vende) mbeten brenda fjalës, pa u ndarë në fillim të rreshtit.

## 3.2.31 (versionCode 60)
- Këndi i Lutjes: shërbesat e reja shqip nga KOASh (Mesnata, Mesnata e së Shtunës, Mesnata e së Dielës, Tipika, Tryeza, Darka) — lexohen nga lista `SQ` e faqes; Orët mbeten "së shpejti" derisa t'i publikojë KOASh.
- Drejtshkrim kudo: «Perëndia është Zoti» (jo «Perëndi është Zoti»); «Orthodhoks/e» në vend të «ortodoks/e».
- Kanonet: të 105 kanonet (85 Apostolikë + 20 të Nikesë) janë në shqip; interpretimet e Pidalionit ekzistojnë vetëm për Apostujt (85/85), për Nikenë 0/20.

## 3.2.32 (versionCode 61)
- Kanonet e Kishës › Sinodi i Parë Ekumenik (Nikea): u shtuan interpretimet e Shën Nikodimit nga Pidalioni (Athinë 1886, domen publik) për të 20 kanonet (20/20), me "Përputhjen me kanonet e tjera" aty ku e ka Pidalioni. Përkthim jo zyrtar; shënimet e gjata në fund të faqes janë lënë jashtë.
- Shënimi i burimit të Pidalionit shfaqet një herë (jo i përsëritur për çdo seksion).

## 3.2.33 (versionCode 62)
- Nisja: aplikacioni nuk mbyllet e rihapet më vetë pas 25 sekondash (roja e nisjes nuk e njihte faqen kryesore `#feed` si të mbushur).
- Butoni «Back»: shkon gjithmonë një hap mbrapa, deri te Kreu; butonat «Kthehu» dhe shiriti i poshtëm nuk shtojnë më hapa në histori.
- Njoftimet: faqe e re `#/njoftimet` (nga Cilësimet), me të gjitha llojet e njoftimeve të grupuara (Lutja · Kisha dhe Liturgjia · Ikonat, lajmet dhe gazetat · Muzika bizantine dhe Kinemaja); secili mund të fiket ose ndizet. U shtuan: Kanuni i lutjes, Ikona e ditës, Kori bizantin, Shkolla e Muzikës, Gazeta e Shkollës, Mbarimi i kanonit.
- Android: kontrolli në sfond (ikonat, Kori, Shkolla, gazetat) me JobScheduler çdo 30 min kur ka internet (më parë njoftimet vinin shpesh vetëm kur hapej aplikacioni); alarm rezervë çdo 3 orë; rinis pas rindezjes/përditësimit.
- Kujtesat planifikohen 30 ditë përpara (jo 14/15). Kanale të veçanta: Ikona e ditës, Kori dhe Shkolla e Muzikës Bizantine, Gazetat. Ikona e njoftimit vetëm nga dita e sotme.
- Faqja Njoftimet tregon lejet që mungojnë (njoftimet, kursimi i baterisë, alarmet e sakta) me buton «Rregulloje», dhe «Provo një njoftim» (vjen pas 5 sekondash, edhe me aplikacionin të mbyllur).
- Ngjyrat: çdo temë ka ngjyrën e vet «nënshkrim» në butona, karta, pllaka, titujt, çelësat, shiritin e poshtëm, sfondin dhe kartën «Sot në Kishë» (Blu, Mali i Shenjtë, Kreshma, Bordo, Grafit, OLED, Fildish, Qiell, Ulliri, Trëndafil), dhe rrumbullakim pak ndryshe.
- Estetikë: titujt e faqeve dhe të seksioneve në qendër, me vija të arta nga të dy anët; paravargu dhe burimi i leximit në qendër.
- Apostulli: «Tingulli T.IV» → «Ting. Tërth. IV» (edhe T.I/T.II dhe «Tingulli Tërthor i të Parit/Dytit/Katërtit»), edhe te Akathisti dhe Liturgjikë.

## 3.5.0 (versionCode 63)
- **Gazetat si libër**: çdo gazetë (e ditës, Mitropolitë, Fanari, Vatikani, Shkolla) faqoset në fletë A2 horizontale = dy faqe A3 krah për krah, me radhë (1|2, 3|4…), me shpinë në mes. Shfletimi me animacion 3D të kthimit të faqes (shigjetat, rrëshqitja, tastiera) ose «Të gjitha fletët» njëra pas tjetrës; zmadhimi ⤢. Numri i faqeve bëhet çift me psalmet.
- Gazeta e pandjeshme ndaj klikimeve (pa lidhje, pa zmadhim fotosh, pa përzgjedhje). Titujt në qendër, të gjithë me të njëjtën përmasë; teksti justify me kryeradhë; burimi shumë i vogël, vetëm «Burimi: X». Rregullim: rreshti i burimit nuk zëvendëson më paragrafin e fundit të shkrimit.
- **Faqja 1**: lajmi kryesor (titull i madh, foto, hyrje e shkurtër «→ faqe N»), pastaj nënlajmet e rëndësishme nga çdo seksion me faqen ku vijojnë, deri sa faqja mbushet; poshtë «Në këtë numër».
- Gazeta e ditës: lajmet e 24 orëve (kushti i parë), KOASH gjithmonë para UGO.al, tekstet e plota, deri në 30 foto për shkrim pa u prerë; seksion i ri «Nga Vatikani» (Vatican News në shqip). Zbukurime: kënde me lule në kornizë, ndarës me kryq, ornamente te kokat e seksioneve, korniza të arta fotosh.
- PDF: një skedar i bashkuar me radhën e gazetës, fletë A2 horizontale (Android `savePdfA2L`).
- Gazeta e Shkollës: tekstet e plota me paragrafët e tyre dhe të gjitha fotot, si gazetat e tjera.
- **Ngjyrat**: zgjedhja në grupe (Sipas telefonit · Të çelëta · Të errëta), çdo pllakë është një ekran i vogël 3D i atij kombinimi. Kombinime të reja: Mermer, Agimi, Perla (të çelëta), Nata e Pashkës, Ari bizantin (të errëta), me tekst kryesor me kontrast të lartë.
- **Harmoni**: të gjitha kartat e errëta (Shpirti, «Natë e bekuar» me vargun dhe ditët rresht, pllakat e Shpirtit, Loja e Psaltirit, Kalendari, Gazetat, Ikona e ditës, kuizi, kanonet…) janë i njëjti xham i errët me dritat e temës së zgjedhur.
- **Butona 3D**: çdo buton del nga ekrani (buzë poshtë, dritë sipër, hije e thellë), ngrihet kur kalon miu, shtypet si buton i vërtetë; shkëlqim që kalon mbi butonin kryesor. Animacione: kartat dhe pllakat hyjnë një nga një, dritat e kartave lëvizin, medaljonet marrin frymë (fiken me «zvogëlo lëvizjet»).
- **Ushqimet e kreshmës si mozaik paleokristian**: pllaka me tesera ari si mozaikët e Shën Sofisë, në kornizë guri: vaji një pikë, vera në potir, peshku ikthis, prosfora me vulë kryqi, gjethe hardhie, shegë, guaskë, bishtajë, enë qumështi, vezë; mbishkrime të gdhendura me ar.
- **Tipikoja**: butoni «Tipikoja» poshtë «Shërbesat e ditës» (në qendër, të shkurtër); faqja e ditëve nga sot deri më 31 dhjetor si në libër, pa shënimin sipër. Emri kudo «Tipikoja».
- Emri «Amfiloku i Ikonisë» (jo «Amfi loku»).
- Shiriti i navigimit: hiqet vija e dritës e shkëputur nën butonin aktiv; efekti i prekjes nuk mbetet më i ngecur te butoni i mëparshëm në telefon.
- Shkolla: postimet që janë vjersha/citate nuk priten më në mes (titull = autori, p.sh. «Panajot Krisafi (1671)»; vjersha e plotë në vargje); rregulla e njëjtë te skriptet që marrin postimet.
- Thëniet e Etërve: 12 thënie për psalmodinë dhe këngën e Kishës (Shën Vasili, Gojarti, Athanasi, Nili), të ndërthurura rreth 1 në 4, me fotot e Shkollës së Muzikës Bizantine.
- Njoftim i ri «Përditësim i ri» kur del një version i ri (Android, kanali «Përditësimet»).
- Faqja «Nuk u hap» për shenjtorët: «Lexo te Sinaksari» dhe «Hap në faqe» me lidhjen e saktë.

## 3.5.1 (versionCode 64)
- **Në kohë reale**:
  - karta e transmetimit të Radio Ngjallja në krye të Lajmeve kontrollohet çdo 90 sekonda kur faqja shihet dhe sa herë rikthehesh. Tregon «Drejtpërdrejt» ose «Transmetimi i fundit», me emrin e shërbesës, vendin dhe datën të nxjerra nga titulli;
  - në Android, faqja publike /live e kanalit konfirmon nëse po transmetohet. Ky kontroll bëhet rrallë, që të mos harxhohen të dhënat;
  - kur nis një transmetim del njoftim brenda aplikacionit dhe pikë te «Kisha»;
  - një video e publikuar më vonë, me datë të kaluar në titull, nuk shënohet më «LIVE»;
  - faqja «Shërbesat live» rifreskohet vetë çdo 90 sekonda.
- **Rifreskimi**:
  - kur kthehesh pas më shumë se 20 minutash ose kur ndërron dita (edhe në mesnatë me aplikacionin hapur), Kreu, Lexo, Kisha, Lajmet, Shkolla dhe Live rindërtohen me të dhënat e reja;
  - «tërhiq poshtë» në krye të çdo faqeje rifreskon.
- **Videot brenda aplikacionit**:
  - YouTube (live-i i Radio Ngjallja, kori, Shkolla, Kinemaja, lidhjet YouTube te lajmet) luhet te lojtësi ynë, edhe në Android, me ekran të plotë. Faqja e YouTube hapet vetëm si rezervë kur lojtësi nuk ngarkohet;
  - postimet video të Shkollës nga Instagram/Facebook luhen brenda postimit me lojtësin zyrtar të ngulitjes, dhe marrin ▶ në listë.
- **Pas Yllit** (`#/ylli`), gjatë Kreshmës së Krishtlindjes: një qiell nate me udhën e 40 yjeve deri te shpella e Betlehemit. Çdo ditë (15 nëntor – 24 dhjetor) ndizet një yll dhe ylli i Magëve ecën një hap; gjurma e dritës tregon udhën e bërë. Ylli i fundit, mbi shpellë, ndizet më 25 dhjetor.
  - Prek një yll të ndezur: leximi i asaj dite hapet si rotull pergamene. Përmbajtja: profecitë e Mbrëmësores së Krishtlindjes (Libri i Profecive), Ungjilli dhe Apostulli i Lindjes (teksti i KOASh), Përlëshorja e Krishtlindjes (Këndi i Lutjes).
  - Unazë drite me ditët e mbetura dhe orë e gjallë (orë, minuta, sekonda).
  - Shiriti te Lexo: një rrip qielli me udhën e yjeve dhe yllin te dita e sotme.
- **Lajmet**:
  - «Njoftimet e shërbesave» (NJOFTIM / programe nga KOASh dhe Mitropolitë): të ardhshmet me datën, vendin dhe «pas N ditësh», pastaj të fundit;
  - numri i fotove mbi foton e lajmit.
- **Lista e emrave pa kufi**:
  - personat e ditës së emrit, edhe me të njëjtin emër disa herë (p.sh. dy Maria);
  - datat e emrit;
  - Diptikët;
  - emrat te kandili;
  - gjatësia e emrave dhe e profileve;
  - njoftimet kanë hapësirë të veçantë për çdo person.
- Lexo: «Shërbesat e ditës» dhe «Tipikoja» krah për krah, sa gjithë rreshti, pa hapësira bosh.

## 3.5.2 (versionCode 65)
- **Udhëtimet e festave** (`#/udhet`). Çdo e kremte ka udhën e vet të përgatitjes, me simbol, ngjyrë dhe emblemë të veçantë:
  - Krishtlindja: «Pas Yllit» (yjet drejt shpellës, si më parë);
  - Rrethprerja: «Dita e tetë», 8 llamba rreth vulës IC XC NIKA;
  - Theofania: «Drejt Jordanit», pika uji përgjatë lumit drejt pëllumbit mbi ujëra;
  - Ipapandia: «Drita e Simeonit», qirinj që ngjiten shkallëve drejt dyerve të Tempullit;
  - Triodi: «Shkalla e Triodit», 70 shkallë drejt Pashkës, me emrat e të Dielave;
  - Pashka: «Drita e Ngjalljes», 40 flakë drejt resë së Ngjitjes;
  - Rrëshajët: «Gjuhët e zjarrit», 10 flakë rreth zjarrit;
  - Apostujt: «Rrjeta e Apostujve», peshq mbi det drejt varkës;
  - Fjetja: «Zambakët e Fjetjes», 15 zambakë;
  - Lindja e Hyjlindëses: «Trëndafili i Jeseut», 8 trëndafila;
  - Lartësimi i Kryqit: «Borziloku i Kryqit», 6 gjethe rreth Kryqit.
- **Çdo ditë e udhëtimit**:
  - ndizet në datën e vet;
  - hap leximet sipas Tipikosë me tekstin e KOASh (kur janë në të dhënat) dhe kujtimet e Sinaksarit, me lidhje te Sinaksari i ditës;
  - datat e lëvizshme llogariten nga Pashka e çdo viti.
- **Shiriti te Lexo** tregon udhëtimin që po bëhet, ose të radhësin, me simbolin e vet.
- **Lexo, nën Kalendarin**: «Deri në festë», «Dita e emrit» dhe «Udhëtimet». Dy të parat u hoqën nga Shpirti.

## 3.5.3 (versionCode 66)
- **Udhëtimet e Hyjlindëses**:
  - «Kandilët e virgjëreshave» (14–21 nëntor), drejt Hyrjes në Tempull: kandila balte, emblema është kandili i katakombeve me ☧;
  - «Gëzohu, o Nuse» (1–25 mars), drejt Ungjillëzimit: çdo ditë një nga 24 stancat e Himnit Akathist. Më 25 mars del Kondaku «Përlufteshës gjenerale» dhe leximet e festës. Emblema është Orantja, figura e lutjes nga katakombet.
- **Simbolet paleokristiane** (shenjat e të krishterëve në katakombe gjatë përndjekjeve):
  - simbolet: ΙΧΘΥΣ, Kristogrami ☧, spiranca, pëllumbi me ullirin, Α–Ω, Staurogrami, hardhia, bukët me peshqit, Qengji, anija, palma, kandili, Orantja;
  - ku dalin: para çdo titulli seksioni, sipas temës; në frizën e katakombeve në fund të faqeve kryesore; në hyrjen e aplikacionit; te «tërhiq poshtë»;
  - udhëtimet: Pashka ka Kristogramin në kurorë dafinash, Triodi spirancën me peshqit, Kryqi Α dhe Ω.
- **Ushqimet e ditës**: simbolet në qendër. Klikimi mbi to nuk bën më asgjë; më parë hapeshin si foto.
- **Pergamena e udhëtimeve**: butonat (Akathisti, Sinaksari) lexohen në çdo temë.
- **Emrat e udhëtimeve sipas termave të Kishës** (Tipikoja e KOASh dhe teksti biblik i KOASh):
  - Kreshma e Krishtlindjes, Rrethprerja e Zotit, Theofania, Ipapandia, Himni Akathist, Triodi, Pashka, Pendikostia, Kreshma e Apostujve, Kreshma e Fjetjes së Hyjlindëses, Lindja e Hyjlindëses, Lartësimi i Kryqit të Nderuar dhe Hyrja e Hyjlindëses në Tempull;
  - «Rrëshajët» tani quhen «Pendikostia»;
  - udhëtimet që s'kanë nisur renditen sipas datës kur nisin.
- **Shërbesat**: të gjithë librat e shërbesave të KOASh (135 libra: Shërbesa kryesore, Trebniku, Kremtorja mujore, Tingujt, përkthimet e Nolit, Triodi) kaluan nga Biblioteka te Shërbesat, me kërkim. Lidhjet e vjetra hapen te Shërbesat. Biblioteka mban Leximin dhe një lidhje për te Shërbesat.
- **Friza e katakombeve**: kur e prek, shfaq kuptimin e çdo simboli.


## 3.5.4 (versionCode 67)
- **Udhëtimet e festave, veçori të reja** (për të 13 udhëtimet, edhe për Kreshmën e Krishtlindjes):
  - **Ikona e festës**: në ditën e fundit hapet ikona e festës nga ikonat e asaj date (Krishti dhe festa të parat). Ikona hapet e madhe kur e prek, me lidhje për ikonat e tjera të ditës;
  - **Dëgjo leximin**: Apostulli dhe Ungjilli i ditës me zërin e KOASh, varg pas vargu;
  - **Agjërimi i ditës**: rregulli i Kishës për atë datë dhe ushqimet që lejohen dhe nuk lejohen;
  - **Ditët e udhëtimit**: lista e të gjitha ditëve me datën, kujtimin e Sinaksarit ose festën dhe agjërimin; një prekje hap ditën;
  - **Shto në kalendar**: skedar .ics me udhëtimin dhe ditën e festës (kujtesë një ditë më parë) për kalendarin e telefonit;
  - **Ditari im**: një shënim personal për çdo ditë, i ruajtur vetëm në pajisje;
  - **Ndaj ditën**: kartë 1080×1350 me emblemën e udhëtimit, ditën dhe leximin;
  - **‹ Dita › mes ditëve**: kalim te dita e kaluar ose e radhës brenda pergamenës;
  - **Kujtesa e përditshme** (Android): njoftim në orën që zgjedh, për çdo udhëtim;
  - **Ora e gjallë** deri te festa, dhe **qielli i gjallë** (yje që bien, lëvizje sipas telefonit).
- **Muzika ndalet te çdo video**: lojtësi ynë dhe videot nga YouTube, Facebook, Instagram e Vimeo te lajmet, Shkolla dhe arkivi. Muzika rikthehet kur mbyllen të gjitha videot.
- **Ekrani i hyrjes**: vetëm simbolet (☧, peshku, spiranca, pëllumbi), pa shkrimin ΙΧΘΥΣ.


## 3.5.5 (versionCode 68)
- **Pesë veçori të reja te Shpirti › «Viti kishtar»**:
  - **Rrota e Vitit**: viti kishtar (1 shtator – 31 gusht) në një rreth. Kreshmët kanë ngjyrë sipas llojit, të kremtet e mëdha shënohen me pika dhe një gjilpërë tregon ditën e sotme. Prek një ditë për të parë kreshmën, të kremten dhe Sinaksarin. Mund të shohësh çdo vit;
  - **Pashkalia**: Pashka dhe datat që lëvizin me të (Triodi, e Shtuna e Shpirtrave, Kreshma e Madhe, Ngjitja, Pendikostia, Kreshma e Apostujve me sa ditë zgjat) për çdo vit nga 1901 deri më 2099. Shfaqet edhe Pashka e Kishës Katolike dhe tabela e Pashkës për 12 vitet që vijnë;
  - **Ditët e përkujtimit** (te Diptikët): për çdo të fjetur, data e fjetjes jep ditën e 3-të, të 9-të, të 40-të, 6 muajt dhe çdo vjetor. Faqja tregon edhe të Shtunat e Shpirtrave, me lidhje për «E shtuna e Shpirtërave» dhe «Shërbesa e Përshpirtjes». Njoftimi vjen mbrëmjen para, në 19:00, si lloj i ri te Njoftimet;
  - **Shenjtori im**: dita e emrit të pagëzimit, me numërimin e ditëve, tekstet e Sinaksarit për shenjtorin, ikonën kur ka, Mujoren dhe ditët e tjera me të njëjtin emër;
  - **Kartat e urimit**: kartë 1080×1350 me përshëndetjet e Kishës (Krishti u ngjall! · Krishti lindi! · Për shumë vjet! · Galatasve 3:27 për Pagëzimin) ose me urimin tënd. Mund të shtosh emrin e atij që urohet, fjalët e tua dhe emrin tënd. Njerëzit e tu që festojnë së shpejti dalin për t'u zgjedhur me një prekje.
- **Biblioteka e Imzot Fan S. Nolit** (Lexo › Shërbesat): 15 botimet liturgjike nga Bostoni, 1908–1959, të ndara në katër grupe: përkthimet e para, librat e Peshkopatës së Amerikës, librat në anglisht dhe librat muzikorë.
  - Çdo libër hapet pjesë pas pjese në lexuesin tonë, pa logo apo emër faqeje tjetër; shënohet vetëm botuesi, siç shkruhet në faqen e titullit;
  - pjesët që i kemi tashmë te Shërbesat (Tingujt dhe Dërgimësoret e Nolit; të Dielat e Paralizuarit dhe të Samaritanes) hapin librat tanë;
  - në Android telefoni e merr vetë skedarin dhe e ruan.
- **Mujoret**: arkivi i shërbesave të shenjtorëve dhe të festave, me «Lavdi…» dhe «Tani…» të plota. Hapen edhe te Tipikoja e ditës dhe kanë njoftim mbrëmjen para.
- **Lajmet e Kishës në kohë reale** te Lajmet dhe Mitropolitë, pa dyfishime.
- **Përditësimet e ikonave dhe të postimeve** u ndreqën.
- **Pamja te Cilësimet**: ngjyrat dhe «Mënyra e lehtë» (automatike / gjithmonë / kurrë) janë në një grup. Lëvizjet ndalen kur aplikacioni nuk shihet.
- **Njoftimet**: çdo lloj njoftimi mund të fiket më vete (Mujoret, Udhëtimet e festave, Ditët e përkujtimit).
- **Simbolet**: friza ka 14 simbole pa shkrim; shtohen pallua, feniksi, Bariu i Mirë, kalliri, kurora, dega e ullirit, monogrami ΙΧ dhe arka.
- **Kreshma, jo «agjërimi»**: te faqet shkruhet «Kreshma e ditës», «ditë kreshme», «java pa kreshmë».

## 3.5.6 (versionCode 69)

- **Përlëshoret e ditës** (`#/perleshoret/<data>`, pllakë te Lexo › Shërbesat, kartë te «Sot»)
  - Rregulli vjen nga Tipikoja e KOASh-it: çfarë psalet pas Hyrjes në Liturgji (Përlëshoret dhe Shkurtorja).
  - Teksti i plotë merret vetëm nga librat e Kishës në aplikacion: Këndi i Lutjes (Shtojca: Përlëshimet), Tetëtingullshi, Shërbesat, Akathisti, Mujoret. Kur himni nuk gjendet, shfaqet fillimi siç e citon Tipikoja.
  - Ka tingullin, burimin, regjistrimin «Dëgjoje» (kur titulli i videos ka të njëjtin fillim), «Ndaje» (karta) dhe «Kopjo».
  - Ka edhe udhëzimin e Tipikosë dhe ditët e ardhshme me përlëshore të veçanta.
  - `tools/merr_perleshoret.py` krijon `data/perleshoret.json/.js`: 98 ditë, 357 himne, 101 me tekst të plotë, 33 me regjistrim.
- **Programi i Kishës** (`#/programi`, te Kisha)
  - Merr ngjarjet e ardhshme nga njoftimet zyrtare të KOASh-it dhe të Mitropolive: datën, orën, vendin dhe kush shërben.
  - «Në kalendar» shkarkon një skedar .ics me alarm 2 orë para.
  - «Më kujto» (në Android) njofton mbrëmjen para në 19:00 dhe 2 orë para. Ky lloj njoftimi shtohet te Cilësimet.
- **Krishtlindja**: faqja e udhëtimit drejt Betlehemit ka tani qendrën e festës:
  - himnet e Krishtlindjes (46), që luhen njëri pas tjetrit ose sipas zgjedhjes;
  - përlëshorja dhe shkurtorja;
  - Liturgjia dhe Tipikoja e 25 dhjetorit;
  - Programi i Kishës dhe kartat e urimit.

## 3.5.7 (versionCode 70)

- **Programi i Kishës · Shërbesat e çdo dite (Tiranë):** zgjedhje për 7 ditë, me dy kishat.
  - **Katedralja «Ngjallja e Krishtit»:**
    - Mëngjesore çdo ditë, përveç të shtunës.
    - Liturgji çdo të diel; të shtunën vetëm kur e njofton Kisha.
    - Mbrëmësore çdo mbrëmje. Të premten, kur Tipikoja jep Mbrëmësoren e përditshme, bëhet Paraklisi i Vogël i Hyjlindëses; përndryshe Mbrëmësorja e Madhe.
  - **Kisha «Ungjillëzimi i Hyjlindëses»:**
    - Mëngjesore dhe Mbrëmësore çdo ditë.
    - Liturgji çdo të shtunë e të diel, në ditët me kryq (†) në Kalendarin e Kishës dhe në çdo ditë të Sarandarit të Krishtlindjes (15 nëntor – 24 dhjetor).
  - Çdo mbrëmje shënohet «e Madhe» ose «e përditshme», sipas Tipikosë së ditës që vjen. Çdo shërbesë hap tekstin e saj.
  - Njoftimet e veçanta për Tiranën shtohen te dita dhe kisha përkatëse.
- **Njoftimet e Mitropolive:** tani njihen edhe «Ditën e nesërme…» dhe ditët e javës pa datë («të dielën…»).
  - Raportimet («sipas njoftimit të Mitropolisë…») nuk dalin më si ngjarje.
  - Ka butona sipas Mitropolisë: Tiranë · Korçë · Gjirokastër · Fier · Berat · Elbasan.
- **Sinkronizimi në GitHub (pa laptop):**
  - ka 4 mundësi nisjeje në orë dhe ikonat kontrollohen çdo 30 minuta;
  - Apify-ja niset sipas kohës nga hera e fundit;
  - sekreti APIFY_TOKEN është shtuar dhe gjendja e GitHub-it nuk fshihet më nga laptopi.

## 3.5.8 (versionCode 71)
- **Ndrysho Programin nga telefoni** (`#/autori-programi`, vetëm te Paneli i autorit pas kodit):
  - autori shton, ndryshon ose anulon («Nuk bëhet») një shërbesë për Katedralen, Ungjillëzimin ose një kishë tjetër (ditë, orë, shënim);
  - publikimi shkon te `data/programi_autori.json` në depon live përmes GitHub Contents API, me një çelës *fine-grained* (vetëm `Contents: Read and write` te `fjala-e-shenjte-live`) që ruhet vetëm në telefonin e autorit (`localStorage fsa.ghtoken`, jashtë kopjes rezervë);
  - të gjithë e lexojnë live nga GitHub Pages (`pgaLoad`), pa përditësim aplikacioni; pa rrjet përdoret kopja e fundit.
- Programi i Kishës: ndryshimet zbatohen mbi shërbesat e rregullta (`pgaApply`), me shenjën «Njoftim» / «Nuk bëhet», pikë te dita që ka ndryshime; Liturgjitë dhe shërbesat e veçanta dalin edhe te «Ngjarjet e njoftuara» (me «Në kalendar» dhe «Më kujto»).
- `tools/auto_sinkronizo.py`: laptopi nuk e prek kurrë `data/programi_autori.json` (e ruan nga live dhe e heq nga commit-et e veta).

## 3.5.9 (versionCode 72)
- **Hyrja e autorit nga çdo telefon:** 5 prekje te versioni në fund të Cilësimeve hapin formën «Hyrja e autorit» (emri, emri i pagëzimit, kodi). Profili i telefonit nuk preket; telefoni mbahet mend (`fs.author.dev`), por kodi kërkohet në çdo hapje të Panelit.
- Pas 5 provash të gabuara hyrja bllokohet 10 minuta.
- Paneli i autorit: «Dil nga ky telefon» heq mënyrën e autorit dhe çelësin e publikimit të Programit.

## 3.5.10 (versionCode 73)
- Apostulli dhe Ungjilli i ditës: u hoq butoni i leximit me zë («Dëgjo apostullin/ungjillin»).
- **Paravargjet e Apostullit çdo ditë** (`js/lexime.js`), vetëm nga libri i Apostullit:
  - njihen shkurtimet «Ting. Tërth. I/II/IV», kështu që paravargu i së dielës del në të tetë tingujt;
  - e shtuna e zakonshme merr paravargun e së shtunës (Psalmi 31); e shtuna e Shpirtrave merr «Shpirtrat e tyre…»; të shtunat para/pas Lartësimit, Lindjes dhe Theofanisë dhe e shtuna e Ndritshme marrin paravargun e tyre;
  - shenjtorët dhe të kremtet marrin paravargun e tyre nga muaji, edhe kur leximi është «Shih leximin e…»; leximi i një dite tjetër të javës nuk e sjell më paravargun e asaj dite;
  - pastrim: pa tituj me shkronja të mëdha dhe pa udhëzime («Në data e këtij muaji…»).
  - `data/apostulli.json`: 56 tituj ditësh të Pentikostarit që ishin futur gabim te paravargu u kthyen në titull.
  - Rezultati: 321/321 ditë me Apostull në 2026 kanë paravarg.
- **Ikona e ditës:** vetëm ikonat, pa tekstet e postimeve (historitë në anglisht). Tekstet u hoqën nga të dhënat (59) dhe nuk merren më, as në GitHub (`cloud/ikonat.py`), as në laptop.
- **Roja** (`.github/workflows/roja.yml`): GitHub-i i nis oraret vetëm 2–3 herë në ditë. Roja nis Sinkronizimin dhe Ikonat çdo 30 minuta dhe në fund nis veten. Apify-ja mbetet një herë në 5 orë (ikonat) dhe një herë në 5,5 orë (sinkronizimi).
- Rregullim: `/^Urata\b/` te Tipikoja e ditëve (një karakter i gabuar e prishte filtrin).

## 3.5.11 (versionCode 74)
Rafinim vizual, vetëm CSS: asnjë funksion, tekst, e dhënë apo preferencë nuk u prek.
- **Konsolidimi i CSS-it** (`css/app.css`, `css/glass.css`):
  - u hoqën 4 rregulla krejt të dyfishta dhe 307 deklarata që mbishkruheshin gjithsesi më poshtë nga i njëjti selektor (50 rregulla mbetën bosh dhe u hoqën);
  - rreth 12 KB më pak, 6 271 → 6 186 rreshta;
  - u verifikua me krahasim A/B në të njëjtin DOM (stilet e llogaritura të çdo elementi, me CSS-in e vjetër dhe të ri): 0 ndryshime në 9 faqe, temë e çelët/errët, paletat oled, agimi, bordo, blu, në 390 px dhe 1180 px.
- Token i ri `--font-ui`: të 49 etiketat e vogla me shkronja sistemi e përdorin atë (4 rregulla e kërkonin, por nuk ishte përcaktuar).
- `:focus-visible` nuk ua ndryshon më formën e qosheve kartave kur fokusohen me tastierë.
- **`css/rafinim.css`**, shtresa e fundit e lehtë (në `index.html` dhe në `sw.js`):
  - tipografi: kerning, ligatura, tituj të ekuilibruar, paragrafë pa fjalë të vetme në fund;
  - përzgjedhja e tekstit në ar të butë; shirita lëvizjeje të hollë vetëm me maus;
  - Ikona e ditës: tufa e ikonave nuk e mbulon më titullin «Ikona e ditës»;
  - Kalendari/Gazetat: titulli hyn i plotë në telefonat e ngushtë (më parë «KALENDARI» pritej);
  - vula «E re» qëndron mbi gazetë, jo mbi titullin «Gazetat»;
  - Shpirti në telefon: pllaka e fundit tek në një grup zë gjithë rreshtin (simetri);
  - ekrane të gjera (≥ 900 px): lista në qendër me gjerësi leximi (880 px), jo e shtrirë në gjithë ekranin.

## 3.5.12 (versionCode 75)
- **Mbrëmësorja:** paravargu del pa emrin e ditës dhe përsëritet pas çdo vargu; hiqen «Urtësi, le të vëmë re». E diela: vargëzimet e Thirrtoreve nisin nga «Nxirr shpirtin tim», ndërsa Lavdërimet e Mëngjesores nisin nga «… gjithë oshënarët e tij».
- **Veprat e Etërve** (`#/veprat`): te «Lexo» zë vendin e pllakës Jerondikon dhe mban katër veprat e Shën Maksim Pohuesit (librat e tij kthehen këtu). Është edhe fushë ku autori publikon libra nga paneli.
- Librat e Shën Maksimit: u hoq seksioni i fundit «Burimi i botimit» (`data/maksim-*`, edhe te kopja live).

### Paneli i autorit në çdo fushë
- **Libra dhe materiale nga Word** (`#/autori-permbajtja`, butoni «Shto libra dhe materiale» te Paneli i autorit):
  - lexuesi `js/word.js`, pa varësi:
    - `.docx`: titujt (Titulli 1/2/3, Heading, nivelet e skicës) bëhen pjesë dhe kapituj; ruhen paragrafët, theksimet (b/i/u), qendra/djathtas, citimet dhe listat (edhe listat nga stili «List Bullet»);
    - `.txt`/teksti i ngjitur: «# kapitull», «## nëntitull», «- pikë», «> citim»;
    - `.doc` i vjetër kërkon «Ruaj si .docx».
  - Zgjidhet ku del (Biblioteka, Lexo, Shërbesat, Këndi i Lutjes, Kisha, Shpirti) dhe lloji (Libër, Material, Njoftim).
  - «Shiko si del» hap pamjen paraprake; «Publiko» shkruan `data/autori/<id>.json` dhe `data/autori/index.json` te depoja live me të njëjtin çelës si Programi.
  - Del te të gjithë pas ~1 minute, te seksionet «Libra / Materiale / Njoftime» të faqes së zgjedhur. Libri lexohet si librat e tjerë dhe ruhet për lexim pa internet.
  - Fshirja bëhet nga lista «Të publikuarat».
- **Redakto kudo**:
  - Ndizet nga paneli; një shirit poshtë tregon që është ndezur.
  - Mbajtja e gishtit (0,55 s) ose klik i djathtë mbi një tekst, foto, ikonë ose artikull hap: «Fshihe këtu», «Fshihe kudo», «Fshihe gjithë artikullin», «Ndrysho tekstin», «Shto tekst pas këtij» dhe «Rikthe origjinalin».
  - Ndryshimet ruhen te `data/autori/ndryshime.json` dhe zbatohen për të gjithë: në faqen e hapur dhe në çdo gjë që ngarkohet më pas.
  - Ndryshimi i një faqeje vlen vetëm për atë vend, edhe kur i njëjti tekst («Amin.») përsëritet.
  - Etiketat «Prifti/Kori» mbeten kur ndryshohet teksti. Ikonat e fshehura hiqen edhe nga Ikona e ditës.
- Rregullim: kur dilje nga paneli, ruteri mbyllte mënyrën e autorit edhe për `#/autori-programi`, prandaj «Ndrysho Programin» kthente prapa. Tani faqet e autorit mbeten të hapura.
- Sinkronizimi i laptopit (`tools/auto_sinkronizo.py`, të dy kopjet) ruan `data/autori/` të depos live dhe nuk e mbishkruan.
- `sw.js`: `js/word.js` në listën për përdorim pa internet.

## 3.5.13 (versionCode 76)
- **Zbritësoret e vitit** (`#/zbritesoret`, pllaka te Shërbesat): libër i ri nga «Zbritësoret e Vitit» (Kremtorja), me tekstin fjalë për fjalë: Pasqyra e periudhave; Kryqi; «Ja gojën e çel tani» I, II, III; Krishtlindja (A, A+B, B); Theofania (A+B, B); Ipapandia; Shpërfytyrimi; Fjetja (`data/zbritesoret.js`).
- **Te Shërbesat e ditës (Mëngjesorja):** këngët I–VIII dalin te «Në vazhdim psalen zbritësoret…», kurse Kënga IX pas rubrikës së saj. Grupi zgjidhet sipas Tipikosë së ditës (citimi te ZBRITËSORET dhe shënimet «vetëm Zbritësoret e para», «e dyta», «dyshe», «Nga dt. … deri në dt. …»). Kur Tipikoja nuk thotë gjë, zgjidhet sipas pasqyrës së librit. Gjatë Triodit dhe Pentikostarit nuk shtohet asgjë, sepse ata kanë zbritësoret e tyre. Kur Tipikoja emërton «Zbritësorja IX: “…”», del vetëm ajo pjesë (A ose B).
- **Rafinimi estetik, kalimi i dytë (vetëm CSS):**
  - `css/app.css`: u përcaktuan `--font-read`, `--font-body` dhe `--font-title`, që s'binin më te Georgia.
  - `css/rafinim.css`, seksionet 7–14:
    - titulli «Mitropolitë»;
    - prokimeni i Mbrëmësores pa boshllëqe;
    - fleta e kalendarit dhe «E RE» në paletat e errëta;
    - gjendjet e shtypjes te `#/veprat`;
    - paneli i autorit;
    - kontrasti i «Sot në Kishë» (rreth 4.2–6 në 8 paleta).
- `sw.js`: `data/zbritesoret.js`, `js/word.js` dhe `css/rafinim.css` në listën për përdorim pa internet.
