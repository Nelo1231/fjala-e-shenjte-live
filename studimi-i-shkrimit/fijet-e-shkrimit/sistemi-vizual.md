# Sistemi vizual i përbashkët: «Fijet e drites»
Për pemën «Nga Adami te Krishti» dhe hartën «Fijet e Shkrimit». Të dyja ndjekin të njëjtën logjikë. Burimi i vërtetë: kjo skedë (e mban sesioni i pemës). Kodi i pemës: `fjala-e-shenjte/pema/index.src.html`.

## Ideja
Shkrimi si fije drite mbi një natë të ngrohtë. Fija kryesore (linja e Krishtit / lidhja kryesore) është ar i shndritshëm në qendër; fijet e tjera dalin anash, të holla, dhe "marrin jetë": ndizen gradualisht, drita rrjedh përgjatë tyre, shkëlqimi merr frymë butë. Frymëzim ndjesie: fije që thurin një pemë drite. Pa asnjë element, formë apo emër nga filma a seriale.

## Ngjyrat (një paletë e vetme, e errët, në të dy temat)
- Sfondi: `#120a10` (natë porfiri). Paneli: `#24161f` → `#1a1016`.
- Teksti: `#f4ead7`; i dytë: `#b9aa9b`.
- Ar: `--gold #f0cd72`, ar i errët `--gold2 #c2923a`, gradient i fijes `#fff0bf → #f0cd72 → #d6a447`.
- Thekse të holla brenda arit (jo fije të tëra me ngjyrë):
  - Mattheu / rruga e parë: `--mt #ff8a68` (cinabër)
  - Llukai / rruga e dytë: `--lk #86c9ff` (lapis i çelët)
- Burim tjetër / e kapërcyer (p.sh. 1 Kronikave): krem `--sb #d8c8a8`, vijë me pika `1.5 6`.
- Gratë / nënat: trëndafil `--rose #f2a8c2`.
- Degët anësore: lidhës `#d9bd84` me tejdukshmëri 0.55.
- Epokat (sfond i shkallëzuar vertikal, tone të thella): Eden `#173325`, Pas përmbytjes `#10303a`, Patriarkët `#34230d`, Mbretëria `#3a1123`, Shpërngulja → Krishti `#1d1946`, mbarimi i ngrohtë `#40291a`. Pika e epokës (për harta të vogla e etiketa): `#86d0a2 #72d3da #e7b75c #ff98a6 #bcaaff`.
- Për hartën: secili grup librash merr një nga tonet e epokave si sfond/pikë; ari mbetet vetëm për lidhjet kryesore.

## Tipografia
- Emrat dhe titujt: **Cormorant Garamond** 600/700 (italic 600 për shënime në vend). Tituj 28–46px, line-height 1.02–1.05.
- UI dhe tekst: **Manrope** 400–700, 16px trupi, kurrë nën 13px.
- Shkronjat shqipe ë, ç të sakta (të dyja fontet i kanë).
- Titulli kryesor: fjala e fundit në italic me shkëlqim ari që lëviz ngadalë (`sheen` 7s).

## Fijet (SVG, `vector-effect: non-scaling-stroke`)
Fija kryesore përbëhet nga 3 shtresa me të njëjtin `d`:
1. glow i gjerë: 22px, ar, opacity 0.07
2. glow i ngushtë: 10px, ar i çelët, opacity 0.16
3. fija: 4.6px gradient ari (dy rrugë paralele: 3.4px secila, me theks 1.2px me ngjyrën e rrugës)
- Fije dytësore: 1.2–1.4px.
- Kurrë `filter` (blur) mbi elemente që lëvizin: ngrijnë telefonat. Glow-i bëhet vetëm me shtresa strokes.
- Lakore: kubike vertikale, `C x1 y1+m, x2 y2-m, x2 y2` me `m = min(0.75·rresht, gjysma e distancës)`; horizontale kur ndryshimi vertikal < 0.6 rresht.

## Lëvizja (vetëm opacity, transform dhe stroke-dashoffset)
- Rritja hyrëse: maskë që zbret 4.6s (ease-out 2.2) me një dritë të gjerë (elipsë me gradient) që e ndjek; nyjet dhe panelet ndizen kur dritarja i kalon (opacity 0.8s).
- Drita që rrjedh: dash `46 1400`, 9s linear pafund, dy fije me vonesë −4.5s.
- Rruga e zgjedhur: dash `3 15`, 1.1s, drejt fundit (Krishtit / objektivit).
- Frymëmarrje e halos: scale 1→1.08, 6s ease-in-out.
- Unaza e përzgjedhjes: puls 1.8s ease-out.
- Fluturim i kamerës: easeInOutCubic 850–1200ms, me një zmadhim pak jashtë në mes të udhëtimeve të gjata.
- Fleta poshtë: 600ms `cubic-bezier(.2,.9,.2,1)`; përmbajtja ngrihet 10px në 500ms.
- `prefers-reduced-motion`: pa rrjedhje, pa puls, pa hyrje; gjithçka shfaqet menjëherë.

## Ndërveprimi (i njëjtë në të dyja)
- Kanavacë pa fund: tërhiq me një gisht (me inerci), zmadho me dy gishta / rrotën; prek dy herë = zmadho ×2.
- Pamje e largët (shkallë < 0.5): fshihen etiketat e vogla, mbeten vetëm emrat kyç me madhësi konstante në ekran (~15px).
- Prek një emër → ndizet rruga e tij dhe hapet fleta poshtë: emri, çipe (numra/brezi), përshkrimi, vargu nga teksti i Fjalës me emrin të theksuar, "Si shkruhet gjetiu", butonat "Lexo vargjet" (lidhje AL1 bible.com/292), butonat ↑ ↓ → për lëvizje.
- Kreu: titulli + 3 butona rrethorë 44px (kërko, shpjegim, gjithë pamja); poshtë segmenti i filtrit (p.sh. Të dyja / Mattheu / Llukai); pika e epokës aktuale.
- Shiriti i djathtë: hartë e vogël e epokave, me dritaren e pamjes; prek/tërhiq për të kaluar.
- Kërkimi: plotësisht në ekran, injoron shenjat (ë=e, ç=c), gjen edhe emrat brenda degëve.

## Madhësitë
- Funksionon nga 360px (telefon) deri te kompjuteri; e gjithë faqja është një ekran (`html,body{height:100%}`), pa rrëshqitje anash.
- Objektivat e prekjes ≥ 44px; fusha 16px.
- Fleta poshtë: deri në 64% të lartësisë; kamera e vendos emrin e zgjedhur në pjesën e sipërme të lirë.

## Burimet e tekstit
- Teksti i Fjalës ka përparësi (Ungjilli, Apostulli). Ku mungon: Bibla «Së bashku» 2020 me DK, dhe shënohet në fletë.

## Shtesa 30 dhjetor, 08:47 (pas vërejtjeve të Minuelit)
- **Pa kuti.** Çdo person/element është nyje më vete me fijen e vet te prindi. Nuk përdoren karta me lista apo shenja «+N» në kanavacë. Nyje anësore: pikë 4–5.5px me unazë ari të zbehtë, emri 16–18px Manrope; gratë me trëndafil e italic; popujt me pikë me vija dhe italic gri.
- **Fije anësore:** brenda një dege, elbow i butë (vertikal poshtë, kthesë 12px, horizontal). Nga fija kryesore te dega: lakore S horizontale 1.5px `#ecd28f` me dritë që rrjedh (`dash 16 700`, 7s).
- **Paketimi:** blloqet vendosen pranë rreshtit të prindit dhe zhvendosen anash derisa të mos prekin asnjë tjetër (diferencë ≥18px); asnjë emër s'mbivendoset.
- **Koka** është e plotë (sfond i ngurtë, me zbehje vetëm 20px në fund): asgjë nuk duket përmes saj.
- **Lëvizja:** vizatimi bëhet një herë për kornizë (requestAnimationFrame); gjatë lëvizjes ndalen dritat që rrjedhin (`.mv`), që të mos ketë ngecje; madhësitë e kokës dhe shiritit lexohen vetëm kur ndryshon ekrani.
- **Ngjarjet e mëdha:** yll i vogël 4-cepësh mbi fijen, me rreth ari, dhe emri në italic Cormorant 21px në të majtë. Prekja hap fletën me përshkrim, vargje nga Fjala (ku ka) dhe butonin «Shiko përsëri». Çdo ngjarje ka skenën e vet që luhet një herë kur del në ekran dhe sërish kur preket. Vetëm opacity/transform/stroke-dashoffset, pa filtra, 3.5–7.5s. Shembuj: përmbytja (shi, ujë që ngrihet dhe tërhiqet, ylber), deti që ndahet, muret që bien, ylli që zbret.

## Shtesa 30 dhjetor, 09:08: qetësia
- Kur nuk prek asgjë, pema nuk ndryshon fare. Asnjë animacion i pafund te nyjet, te fijet anësore, te halo apo te titulli.
- E vetmja dritë që lëviz pa u prekur: dy shkëndija të ngadalta mbi fijen e arit, në një SVG të veçantë (`#fx`) mbi pemën, me të njëjtën kamera. Atje janë edhe rruga e zgjedhur dhe skenat e ngjarjeve, që të mos rivizatohet pema.
- Ngjarjet luhen vetëm kur preken, jo vetvetiu gjatë lëvizjes.
- Hyrja: pret fontet (deri 2.5s), pastaj një zbehje e vetme 1s e gjithë kanavacës.
- Gjatë gjestit nuk ndryshohen klasa apo stile te pema; lëviz vetëm shtresa (`translate3d + scale`), rivizatimi bëhet kur gishti ndalon 160ms.
- Ndryshimi i lartësisë nga shiriti i adresës nuk e lëviz pamjen.

## Shtesë 09:21 — mos e fik skenën pa dashje
- Klasa që shfaq skenën (#stage) duhet të jetë e veçantë (p.sh. "vis") dhe kurrë "on": funksionet që ndezin/fikin fijet (pastrimi i ".on") nuk duhet ta prekin. Kjo shkaktoi ekranin e zi pas hapjes së një personi.
- Shtresat e dritës (#fx) dhe skena: overflow hidden + contain strict, që shfletuesi të mos krijojë shtresa grafike të mëdha.
- Butoni mbrapa i telefonit mbyll kartën e hapur (hash), jo faqen.
- Kamera kontrollohet për vlera të pavlefshme para çdo vizatimi.
