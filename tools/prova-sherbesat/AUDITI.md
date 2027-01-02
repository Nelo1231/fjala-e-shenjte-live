# Auditi i seksionit «Shërbesat» (2 janar 2027)

Dega: `preview/sherbesat-premium-refinement`. Krahasimi: main i 2 janarit 2027.
Gjendja: **N** = ndrequr dhe e provuar · **H** = e hapur, pret vendim ose pajisje.

## P0 · Teksti dhe leximi në adhurim

| Gjetja | Gjendja |
|---|---|
| 66 tituj odesh, vargje dhe fjalë që psalen fshiheshin pas «Shfaq shënimet», sepse libri i shënon si udhëzime | N: duken gjithmonë |
| Psalmi 50 greqisht dilte dy herë te 14 shërbesa, në «Ελληνικά» dhe në «Paralel» | N: një herë, i çiftuar varg me varg |
| Kur skedari i datës nuk ngarkohej, hapej në heshtje rendi i përgjithshëm | N: njoftim dhe «Provo përsëri» mbi të |

## P1 · Funksioni

| Gjetja | Gjendja |
|---|---|
| Psalmi 50 ishte një paragraf i vetëm në shumicën e shërbesave | N: varg për varg kudo, edhe në PDF |
| Nuk kishte përmbajtje dhe kërkim brenda shërbesës për të gjitha familjet | N |
| Vendi i leximit matej me piksel: humbiste kur ndryshonte madhësia e shkronjave ose gjuha | N: lidhet me tekstin |
| Libri që nuk ngarkohej thoshte «Së shpejti» dhe një fjali të brendshme; Këndi i Lutjes dilte bosh; Mujoret «po ngarkohen» pa fund | N |
| Në telefon të ngarkuar, ndërrimi i gjuhës mund ta zhvendoste vendin e leximit (gjetur nga prova me ruajtjen pa internet) | N |
| Mujoret e mbanin mend dështimin e rrjetit si listë bosh për 5 minuta | N |
| Greqishtja që nuk ngarkohej nuk njoftonte | N |
| Në hapjen e parë në greqisht, Psalmi 50 dukej për një çast si një bllok i vetëm | N |
| Hapja e shërbesës u bë pak më e ngadaltë nga zbukurimi i tekstit | H: shih «Shpejtësia» |

## P2 · Qasshmëria dhe pamja

| Gjetja | Gjendja |
|---|---|
| Kontrast i dobët te burimi, kryeradhët dhe rolet në disa tema | N: 161 kontrolle, 20 paleta |
| Dy roje të vjetra kontrasti ngjyrosnin gabim butonat «Shfaq» në temën e errët | N |
| Butona më të vegjël se 44 px | N |
| Dy familje faqesh me role, tituj dhe kryeradhë të ndryshme | N: një mekanizëm i vetëm |
| Emrat e skedave priteshin kur dita ka pesë shërbesa ose «Mbrëmësore + Liturgji» (1 janar, 24 dhjetor, 5 janar) | N: dy rreshta, 35 kontrolle |
| Fjalë e tituj të thyer në mes në kolonat paralele (54 nga 120 faqe të provuara) | N: 120 nga 120 |
| Zgjedhjet te «Pamja e leximit» nuk kishin rolin e saktë për lexuesit e ekranit | N |
| Shënime të brendshme te dy Mëngjesore («teksti nuk është ende në aplikacion») dhe «Burimi:» bosh | N: hequr |

## P3 · Hollësi

| Gjetja | Gjendja |
|---|---|
| Titujt e pjesëve kishin shumë hapësirë bosh | N |
| Titujt e faqes tjetër priteshin në 18 shkronja | N |
| Kontrolle të dyfishta të madhësisë së shkronjave te Mujoret | N: vetëm «Pamja e leximit» |
| Te Mbrëmësorja e Këndit të Lutjes, titulli «Të mërkurën në mbrëmje, Ting. Tërth. I» del herë me greqisht e herë pa, sipas shërbesës së hapur më parë | H: njësoj në main; greqishtja është e saktë kur del |
| Fjali të ndara në dy paragrafë në burim (25 vende) | H: [TEKSTE-PER-SHQYRTIM.md](TEKSTE-PER-SHQYRTIM.md) |

## Shpejtësia

Procesor i ngadalësuar 4 herë, matje e ndërthurur para/pas, mediana e 7–8 hapjeve të përsëritura (`shpejtesia.mjs`).

| Faqja | Para | Pas |
|---|---|---|
| Mëngjesorja e datës | 363 ms | 414 ms |
| Libri i Shërbesave | 389 ms | 445 ms |
| Mujori | 271 ms | 342 ms |
| Liturgjia | 983 ms | 1116 ms |

Ndryshimi është 51–133 ms në procesorin e ngadalësuar. Zhvendosja e faqes gjatë hapjes mbetet nën 0,01.

## Çfarë nuk është provuar

- Telefon i vërtetë Android (WebView) dhe iPhone i vërtetë: këtu ka vetëm imitim në Chrome.
- Lexues ekrani i vërtetë (TalkBack, VoiceOver): janë provuar vetëm emrat, rolet, gjuha dhe tastiera.
