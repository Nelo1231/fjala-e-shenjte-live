# Fjala e Shenjtë 4.0.0: plani i rindërtimit

Synimi është një version stabil, jo beta. Del vetëm pasi kalon të gjitha portat e cilësisë në fund. Nuk ka përditësime të ndërmjetme.

## Parimi
- Rindërtimi bëhet nga themelet, por faqe pas faqeje.
- Çdo faqe kalon te sistemi i ri vetëm kur e ka plotësisht të gjithë përmbajtjen e së vjetrës.
- Asgjë nuk hiqet dhe asnjë tekst nuk shpiket.
- Aplikacioni mbetet i përdorshëm gjatë gjithë punës.

## Faza 1: Themeli i ri vizual (Atlas X)
- Një sistem i vetëm komponentësh, i ndërtuar mbi 100 grafikat e zip-it. Ai zëvendëson tre shtresat e vjetra: app.css, glass.css dhe fluid.css.
- Komponentët janë:
  - kartat organike me simbolin;
  - shtresat (nënkategoritë);
  - faqja e leximit në ekran të plotë;
  - skedat;
  - shiriti;
  - butonat metal;
  - fushat atmosferike sipas modulit.
- Për logon dhe ikonat: logo e re, ikona e APK-së dhe ekrani i ngarkimit (kopertina nuk preket), si dhe një sistem ikonash i njëtrajtshëm.
- Lëvizja: vetëm transform dhe clip, 60 fps në telefon të dobët, pa zbehje dhe pa vija.

## Faza 2: Navigimi i ri kudo
- Titujt dhe listat hapen si shtresa njëra mbi tjetrën, me ngjyrat e kategorisë.
- Përmbajtja hapet në ekran të plotë.
- Kjo shtrihet në të gjitha seksionet: Lexo, Shpirti, Kisha, Biblioteka, Veprat e Etërve, Kinemaja, Lojërat, Sinaksari, Mitropolitë, Gazetat.

## Faza 3: Përmbajtja
- Leximet e ditës faqosen saktë. Paravargu, vargu, tingulli, Apostulli dhe Ungjilli ndahen qartë, me kontroll varg pas vargu kundrejt burimit.
- Burimet përditësohen: KOASh, Sinaksari, gazetat, mitropolitë dhe Programi. Kjo bëhet vetëm nga burimet zyrtare që përdorim tashmë.
- Seksionet harmonizohen: i njëjti emërtim, e njëjta strukturë dhe pa dyfishime.

## Faza 4: Qëndrueshmëria dhe vetëriparimi
- Çdo faqe ka mbrojtjen e vet: nëse diçka prishet, faqja shfaq versionin e fundit të mirë në vend të ekranit bosh.
- Çdo skedar të dhënash kontrollohet në hapje. Nëse është i dëmtuar, merret automatikisht kopja e fundit e shëndoshë.
- Funksionon offline në mënyrë të plotë. Mediat e mëdha merren kur hapen dhe ruhen.
- Sinkronizimet (GitHub Actions) provojnë sërish vetë, njoftojnë kur ngecin dhe nuk e prishin kurrë versionin që punon.
- Ka një faqe të brendshme shëndeti vetëm për autorin.

## Faza 5: Admini nga telefoni
- Mënyra e autorit zgjerohet në një panel të plotë. Prej tij mund të:
  - redaktosh çdo tekst ose kartë;
  - shtosh lajme dhe programin;
  - zgjedhësh ikonat;
  - shohësh sinkronizimet dhe gabimet;
  - publikosh.
- Gjithçka e mbrojtur, dhe kodet nuk ruhen kurrë në aplikacion.

## Faza 6: Urtësia si asistent
- Kërkon në gjithë aplikacionin dhe i përgjigjet pyetjeve lirshëm.
- Përdor vetëm Gemini falas. Arkivi KOASh pret lejen.

## Porta e daljes 4.0.0
1. Test automatik i çdo rruge: pa gabime konsole dhe pa faqe bosh.
2. Buxhet performance me CPU 4x më të ngadaltë: hapja nën 2 s dhe rrëshqitja pa ngecje.
3. Provë offline, provë me rrjet të dobët dhe provë me të dhëna të dëmtuara.
4. Tema e çelët dhe e errët, si dhe ekrani i palosshëm.
5. APK 4.0.0 e nënshkruar, provuar në telefon.
