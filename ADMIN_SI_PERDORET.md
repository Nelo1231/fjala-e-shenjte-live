# Paneli i Adminit: si përdoret

Paneli hapet nga telefoni dhe nuk kërkon PC, cmd apo Claude.

## Hyrja
1. **Shpirti → Paneli i autorit** (me kodin e autorit) → **Paneli i Adminit**. Adresa e drejtpërdrejtë: `#/autori-admin`.
2. Herën e parë duhet çelësi i publikimit. Ky është i njëjti çelës që përdoret te **Ndrysho Programin**, me leje *Contents: Read and write* për depon `fjala-e-shenjte-live`. Çelësi ruhet vetëm në atë telefon.
3. Të tjerët nuk e shohin panelin. Nëse e hapin adresën, aplikacioni i kthen te Shpirti.

## Kartat e panelit
| Karta | Çfarë bën |
|---|---|
| **Lajme dhe artikuj** | Shkruan lajme me titull, datë, tekst, foto kryesore dhe galeri. Ka **programim**: zgjedh «Publikohet më» dhe lajmi del vetë në atë orë. Lajmet dalin te **Kisha**, mbi «Lajmet e fundit», dhe hapen në ekran të plotë (`#/lajmi/…`). |
| **Kinemaja** | Shton film ose seri nga lidhja e YouTube-it, me mundësi programimi. Ndryshon titullin, kategorinë, përshkrimin etj. dhe fsheh filmat. |
| **Gazetat** | Ndryshon ose fsheh artikujt e Gazetës së ditës dhe të Gazetës së Vatikanit: titullin, përmbledhjen, tekstin dhe foton. |
| **Postime dhe video** | Ndryshon ose fsheh postimet (shkolla.json) dhe titujt e transmetimeve. |
| **Kartat dhe titujt** | Ndryshon titullin, nëntitullin dhe ngjyrën e çdo karte, ose e fsheh kudo. Mund të **shtosh kartë të re** në një grup (p.sh. te Gazetat) që hap çdo faqe. |
| **Programi** | Hap redaktuesin ekzistues të Programit të Kishës. |
| **Të fshehurat** | Liston gjithçka të fshehur. Me «Shfaqe» kthehet me një prekje. |
| **Historiku** | Liston çdo publikim. «Rikthe» e bën sërish live një version të mëparshëm. |
| **Prek për ta redaktuar** | Ndez redaktimin me prekje kudo në aplikacion («Redakto kudo», ashtu si më parë). |

Në çdo listë mjafton të prekësh një element që të hapet redaktimi.

## Draft → Publiko
- Çdo «Ruaj në draft» ruhet **në telefon** dhe shihet menjëherë vetëm te ti, si parapamje. Shiriti poshtë tregon sa ndryshime ke në draft.
- **Publiko** i dërgon të gjitha njëherësh. Fotot ngjeshen në webp, deri në 1400 px, dhe ngarkohen te `img/admin/VVVV-MM/`. Pas rreth një minute ndryshimet shihen nga të gjithë.
- **Shiko** liston draftin. Mund të heqësh një ndryshim, ose të hedhësh gjithë draftin.
- **Pa rrjet:** drafti mbetet, edhe nëse e mbyll aplikacionin. Dërgohet vetë kur kthehet interneti, ose çdo 45 sekonda, deri në 8 herë.
- **Konflikt:** nëse skedari ndryshoi ndërkohë, p.sh. nga një telefon tjetër, paneli lexon versionin e ri, ri-zbaton ndryshimet e tua mbi të dhe provon sërish. Asgjë nuk humbet.

## Si funksionon (për autorin)
- Gjithçka ruhet te një skedar i vetëm: `data/admin/shtresa.json`, në depon live. Sinkronizimi orar nuk e prek kurrë, sepse `cloud/sinkronizo.py` shkruan skedarë të tjerë.
- Ky skedar mban vetëm **shtimet, ndryshimet dhe fshehjet**. Të dhënat burimore nuk preken, ndaj çdo fshehje kthehet.
- Aplikacioni e bashkon shtresën mbi të dhënat kur ngarkohen (`load()` dhe `liveJson()` te `js/app.js`). Shtresa merret pa cache kur ka rrjet dhe kopja e fundit ruhet për offline (`fsa.adm.pub`).
- Kodi është te `js/admin.js` dhe `css/admin.css`. Te `js/app.js` janë shtuar vetëm disa lidhje: `admLayer`, rruga `autori-admin`/`lajmi`, `FSAdmin.after()` pas çdo faqeje, ura `window.FSAdminHost` dhe butoni te Paneli i autorit. Te `index.html` dhe `sw.js` janë shtuar dy rreshta.

## Prova
Prova u bë me Playwright + Edge, në telefon 390×844, me GitHub API dhe GitHub Pages të simuluara, pa asnjë thirrje të vërtetë. Kaluan 28 kontrolle dhe konsola nuk pati asnjë gabim. U provuan:
- lajm me foto, lajm i programuar me galeri, film i ri, ndryshim, fshehje, kartë e ndryshuar, kartë e re;
- publikim me konflikt 409, publikim pa rrjet dhe rikthim i versionit;
- pamja e një përdoruesi tjetër.
