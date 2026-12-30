# Statistikat anonime (hapje, jo persona)
Matja përfshin dhjetë kategori publike. Ndërrimi i kapitullit brenda të njëjtit seksion nuk është hapje e re. Radioja mat nisjen e suksesshme të transmetimit (jo çdo rilidhje); muzika hapjen e panelit ose faqes së himneve. Nuk maten rrëfimi, lutjet personale, kërkimet, profili, shënimet, albumi personal apo redaktimi. Statistikat nuk japin vizitorë unikë, kohë qëndrimi apo historik personash. Vizitorët mund ta çaktivizojnë matjen te Cilësimet > Privatësia; DNT/GPC respektohen.
 
## Para botimit
1. Në llogarinë Cloudflare të projektit fjala.pages.dev kontrollo planin dhe krijo D1 të veçantë me emër `fjala-statistikat`, vetëm nëse është pa kosto shtesë. Mos përdor hapësirën PROFILET. Ekzekuto `tools/statistikat.sql` një herë. 
2. Te projekti Pages fjala, shto lidhjen D1 `STATISTIKAT` (Production). Mos ndrysho lidhjet e tjera. Çaktivizo logimin e kërkesave të kësaj rruge në rast se është aktiv; aplikacioni nuk logon IP, user-agent, trupin apo referuesin.
3. Provo preview/test me D1 të veçantë (ose përdor unit-test); mos numëro testet në prodhim. Kontrollo versionin aktual të kodit dhe apliko ndryshimet pa prekur përmbajtjen. 
4. Pas miratimit/testimit, publiko ndryshimet e kodit dhe verifiko që endpoint-i përgjigjet 204 me kategorinë e lejuar dhe që rreshti ditor numërohet. Mos përdor teste me të dhëna reale. Për test të vetëm kontrollo numrin para/pas dhe shëno atë hapje si test në raport; nëse s'ka mënyrë për ta izoluar, mos e konsidero trafik real.
5. GitHub Pages dhe APK i përditësuar përdorin të njëjtin shërbim HTTPS; versioni fizik i APK kërkon kontroll të veçantë. Asnjë GET publik i statistikave.

## Raporti privat (D1 Console, pronari)
```sql
SELECT kategoria, SUM(hapje) AS hapje
FROM hapjet
WHERE dita >= date('now','-6 days')
GROUP BY kategoria ORDER BY hapje DESC;
```
Raporto gjithashtu kategoritë pa rreshta si zero (vetëm për ditët kur mbledhja ishte aktive). Për krahasime përdor një interval të plotë 7-ditor dhe shëno që vizitorët me mbrojtje të privatësisë ose pa internet mungojnë. Faqet mund të hapen disa herë; nuk pretendojmë përdorues unikë. 
