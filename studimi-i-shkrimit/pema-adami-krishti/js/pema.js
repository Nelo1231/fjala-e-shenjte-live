/* Pema familjare: të dhënat e personave, vizatimi, lëvizja, kërkimi dhe kartat. */
{
const ROW=60, BX=52;
const $=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const BOOK={GEN:"Zanafilla",EXO:"Dalja",NUM:"Numrat",DEU:"Ligji i përtërirë",JOS:"Jozuehu",RUT:"Ruta","2SA":"2 Samuelit","1KI":"1 Mbretërve","2KI":"2 Mbretërve","1CH":"1 Kronikave","2CH":"2 Kronikave",EZR:"Ezra",ISA:"Isaia",JER:"Jeremia",HAG:"Hagai",MAT:"Mattheu",LUK:"Llukai",ROM:"Romakëve",HEB:"Hebrenjve",JUD:"Juda"};
const link=r=>{const m=r.match(/^(\w+) (\d+)(?::(\d+)(?:-(\d+))?)?$/);if(!m)return null;const[,b,c,v1,v2]=m;return{t:BOOK[b]+" "+c+(v1?":"+v1+(v2?"-"+v2:""):""),u:"https://www.bible.com/sq/bible/292/"+b+"."+c+(v1?"."+v1+(v2?"-"+v2:""):"")+".AL1"}};
const SB="Bibla «Së bashku»";

/* ================= the line of Christ ================= */
const P={};
const add=(id,n,k,r,x,o={})=>P[id]=Object.assign({id,n,k,r,x},o);
add("adami","Adami","t",0,0,{key:1,g:["GEN 5:1-5","1CH 1:1"],ag:[130,930,"Setin"],d:"I pari njeri, i krijuar nga Perëndia sipas shëmbëlltyrës së Tij. Llukai e mbyll gjenealogjinë me «i Adamit, i Perëndisë» (3:38): linja e Krishtit të çon te vetë Krijuesi."});
add("seti","Seti","t",1,0,{alt:[["Zanafilla 5:3","Set"]],g:["GEN 4:25","GEN 5:3-8","1CH 1:1"],ag:[105,912,"Enosin"],d:"Perëndia ia dha Adamit dhe Evës në vend të Abelit. Prej tij vjen linja që të çon te Noeja."});
add("enosi","Enosi","t",2,0,{alt:[["Zanafilla 5:6","Enoshi"]],g:["GEN 4:26","GEN 5:6-11","1CH 1:1"],ag:[90,905,"Kainanin"],d:"Në kohën e tij njerëzit filluan të thërrasin emrin e Zotit (Zanafilla 4:26)."});
add("kainani1","Kainani","t",3,0,{alt:[["Zanafilla 5:9","Kenani"]],g:["GEN 5:9-14","1CH 1:2"],ag:[70,910,"Maleleelin"],d:"Biri i Enosit, brezi i katërt nga Adami."});
add("maleleeli","Maleleeli","t",4,0,{alt:[["Zanafilla 5:12","Mahalaleli"]],g:["GEN 5:12-17","1CH 1:2"],ag:[65,895,"Jaredin"],d:"Biri i Kainanit, brezi i pestë nga Adami."});
add("jaredi","Jaredi","t",5,0,{g:["GEN 5:15-20","1CH 1:2"],ag:[162,962,"Enokun"],d:"Ati i Enokut. Jetoi 962 vjet, nga jetët më të gjata para përmbytjes."});
add("enohu","Enoku","t",6,0,{alt:[["Ungjilli i Fjalës, Llukai 3:37","Enohu"]],g:["GEN 5:18-24","1CH 1:3","HEB 11:5","JUD 1:14"],ag:[65,0,"Matusalën"],d:"Eci me Perëndinë dhe nuk u gjet më, sepse Perëndia e mori (Zanafilla 5:24). Apostulli Juda e quan «i shtati nga Adami», dhe Letra drejtuar Hebrenjve e përmend si shembull besimi."});
add("matusala","Matusala","t",7,0,{alt:[["Zanafilla 5:21","Metushelahu"]],g:["GEN 5:21-27","1CH 1:3"],ag:[187,969,"Lamehun"],d:"Njeriu me jetën më të gjatë në Shkrim: 969 vjet."});
add("lamehu","Lamehu","t",8,0,{alt:[["Zanafilla 5:25","Lameku"]],g:["GEN 5:25-31","1CH 1:3"],ag:[182,777,"Noenë"],d:"E quajti të birin Noe, me shpresë se ai do t'u sillte prehje nga mundi i tokës së mallkuar (Zanafilla 5:29)."});
add("noe","Noe","t",9,0,{key:1,g:["GEN 5:28-32","GEN 6:9","GEN 9:28-29","1CH 1:4"],ag:[500,950,""],d:"I drejtë në brezin e tij. Perëndia e shpëtoi me familjen në arkë nga përmbytja dhe bëri besëlidhje me të e me çdo qenie të gjallë."});
add("semi","Semi","t",10,0,{g:["GEN 5:32","GEN 11:10-11","1CH 1:4","1CH 1:17"],ag:[100,600,"Arfaksadin"],d:"Biri i Noesë, prej të cilit vjen linja e Abrahamit. Arfaksadi i lindi dy vjet pas përmbytjes."});
add("arfaksadi","Arfaksadi","t",11,0,{alt:[["Zanafilla 11:10","Arpahshadi"]],g:["GEN 11:10-13","1CH 1:18"],ag:[35,438,"Shelahun"],d:"Lindi dy vjet pas përmbytjes. Këtu Llukai shton një brez, Kainanin, që teksti hebraik i Zanafillës nuk e ka."});
add("kainani2","Kainani","l",12,118,{note:1,d:"Emri i dytë Kainan, midis Arfaksadit dhe Salait, gjendet vetëm te Llukai (3:36). Teksti hebraik i Zanafillës 11 nuk e ka; Septuaginta, Dhiata e Vjetër greke që përdor Kisha, e ka."});
add("salai","Salai","t",13,0,{alt:[["Zanafilla 11:12","Shelahu"]],g:["GEN 11:12-15","1CH 1:18"],ag:[30,433,"Heberin"],d:"Biri i Arfaksadit sipas Zanafillës, i Kainanit sipas Llukait."});
add("heberi","Heberi","t",14,0,{alt:[["Zanafilla 11:14","Eberi"]],g:["GEN 11:14-17","1CH 1:19"],ag:[34,464,"Falekun"],d:"Me emrin e tij shpesh lidhet emri i hebrenjve."});
add("faleku","Faleku","t",15,0,{alt:[["Zanafilla 11:16","Pelegu"]],g:["GEN 10:25","GEN 11:16-19","1CH 1:19"],ag:[30,239,"Ragavin"],d:"Në ditët e tij toka u nda (Zanafilla 10:25)."});
add("ragavi","Ragavi","t",16,0,{alt:[["Zanafilla 11:18","Reui"]],g:["GEN 11:18-21","1CH 1:25"],ag:[32,239,"Seruhun"],d:"Biri i Falekut."});
add("seruhu","Seruhu","t",17,0,{alt:[["Zanafilla 11:20","Serugu"]],g:["GEN 11:20-23","1CH 1:26"],ag:[30,230,"Nahorin"],d:"Biri i Ragavit."});
add("nahori","Nahori","t",18,0,{g:["GEN 11:22-25","1CH 1:26"],ag:[29,148,"Tharain"],d:"Gjyshi i Abrahamit."});
add("tharai","Tharai","t",19,0,{alt:[["Zanafilla 11:24","Terahu"]],g:["GEN 11:24-32","1CH 1:26"],ag:[70,205,"Abramin"],d:"Doli nga Uri i Kaldeasve me Abramin për në Kanaan, por u ndal dhe vdiq në Haran (Zanafilla 11:31-32)."});
add("abrahami","Abrahami","t",20,0,{key:1,alt:[["Zanafilla 11:26","Abrami"]],g:["GEN 11:26","GEN 12:1-3","GEN 17:5","1CH 1:27-28"],d:"Ati i besimtarëve. Perëndia e thirri nga Uri dhe i premtoi se në farën e tij do të bekohen të gjitha kombet. Fillimisht quhej Abram (Zanafilla 17:5). Mattheu e nis gjenealogjinë me të."});
add("isaaku","Isaaku","t",21,0,{alt:[[SB,"Isaku"]],g:["GEN 21:1-3","1CH 1:34"],d:"Biri i premtimit, i lindur nga Sara në pleqëri."});
add("jakovi","Jakovi","t",22,0,{alt:[[SB,"Jakobi"]],g:["GEN 25:26","GEN 32:28","1CH 2:1"],d:"Perëndia ia ndërroi emrin në Izrael. Dymbëdhjetë bijtë e tij u bënë fiset e Izraelit."});
add("juda","Juda","t",23,0,{g:["GEN 29:35","GEN 49:8-10","1CH 2:1-4","HEB 7:14"],d:"Jakovi e bekoi se skeptri nuk do të largohet prej tij (Zanafilla 49:10). Prej fisit të tij erdhën Davidi dhe mbretërit, dhe Letra drejtuar Hebrenjve thotë se edhe Zoti ynë doli nga Juda (7:14)."});
add("faresi","Faresi","t",24,0,{alt:[["Ruta 4:18","Pereci"]],g:["GEN 38:27-30","RUT 4:18","1CH 2:4-5"],d:"Biri i Judës dhe i Tamarës, binjak me Zarain."});
add("esromi","Esromi","t",25,0,{alt:[["Ruta 4:18","Hecroni"]],g:["GEN 46:12","RUT 4:18-19","1CH 2:5","1CH 2:9"],d:"Biri i Faresit; zbriti në Egjipt me familjen e Jakovit (Zanafilla 46:12). 1 Kronikave 2 jep tri degë prej tij: Jerahmeelin, Ramin (Aramin) dhe Kelubain."});
add("arami","Arami","t",26,0,{alt:[["Ruta 4:19","Rami"],["Luka 3:33, Së bashku","Admini dhe Arni"]],g:["RUT 4:19","1CH 2:9-10"],d:"Biri i Esromit. Bibla «Së bashku» ndjek dorëshkrimet që te Llukai 3:33 kanë dy emra në vend të tij, Adminin dhe Arnin; Ungjilli i Fjalës ka Aramin, si Mattheu."});
add("aminadabi","Aminadabi","t",27,0,{g:["RUT 4:19-20","EXO 6:23","1CH 2:10"],d:"Vjehrri i Aronit, kryepriftit të parë: e bija e tij u martua me Aronin (Dalja 6:23)."});
add("naasoni","Naasoni","t",28,0,{alt:[["Ruta 4:20","Nahshoni"]],g:["RUT 4:20","NUM 1:7","1CH 2:10-11"],d:"Prijësi i fisit të Judës në shkretëtirë (Numrat 1:7)."});
add("salmoni","Salmoni","t",29,0,{alt:[["1 Kronikave 2:11","Salmai"]],g:["RUT 4:20-21","1CH 2:11"],d:"Me Rahabën i lindi Boozi (Mattheu 1:5)."});
add("boozi","Boozi","t",30,0,{alt:[["Ruta 4:13","Boazi"]],g:["RUT 2:1","RUT 4:13","RUT 4:21","1CH 2:11-12"],d:"Pronari i Betlehemit që, si i afërm, shpengoi trashëgiminë e Naomit dhe u martua me Ruthin."});
add("ovidi","Ovidi","t",31,0,{alt:[["Ruta 4:21","Obedi"]],g:["RUT 4:17","RUT 4:21-22","1CH 2:12"],d:"Biri i Boozit dhe i Ruthit, ati i Jesseut, gjyshi i Davidit (Ruta 4:17)."});
add("jesseu","Jesseu","t",32,0,{alt:[["Ruta 4:22","Jeseu"]],g:["RUT 4:22","ISA 11:1","ROM 15:12","1CH 2:12-17"],d:"Ati i Davidit, nga Betlehemi. Isaia profetizoi se nga trungu i Jesseut do të dalë një degë (11:1), dhe Apostulli e përsërit: «Do të jetë rrënja e Jeseut» (Romakëve 15:12). Prej këtej vjen edhe pema e Jesseut në ikonat e vjetra."});
add("davidi","Davidi","t",33,0,{key:1,g:["RUT 4:22","2SA 7:12-16","1CH 2:15","1CH 3:1-9"],d:"Mbreti i Izraelit, të cilit Perëndia i premtoi një fron të përjetshëm (2 Samuelit 7:12-16). Këtu ndahen dy gjenealogjitë: Mattheu vazhdon me Solomonin, Llukai me Natanin."});
// mothers of the line
add("eva","Eva","w",0,-150,{app:"Apostulli",g:["GEN 3:20","GEN 4:1-2","GEN 4:25"],d:"Gruaja e Adamit. Adami e quajti Eva, sepse ajo do të bëhej nëna e të gjithë të gjallëve (Zanafilla 3:20). Pas vdekjes së Abelit lindi Setin."});
add("sara","Sara","w",20,-150,{app:"Apostulli",alt:[["Zanafilla 11:29","Sarajë"]],g:["GEN 11:29","GEN 17:15-19","GEN 21:1-3","HEB 11:11"],d:"Gruaja e Abrahamit. Perëndia ia ndërroi emrin nga Saraj në Sara dhe i dha djalë në pleqëri, Isaakun. Letra drejtuar Hebrenjve e lavdëron për besimin."});
add("rebeka","Rebeka","w",21,-150,{app:"Apostulli",g:["GEN 24:67","GEN 25:20-26","ROM 9:10"],d:"Gruaja e Isaakut, nëna e binjakëve Esau dhe Jakovi (Zanafilla 25:20-26). Ishte e bija e Betuelit, birit të Nahorit, vëllait të Abrahamit (Zanafilla 22:23)."});
add("lea","Lea","w",22,-150,{sb:1,g:["GEN 29:31-35","GEN 35:23"],d:"Gruaja e parë e Jakovit dhe nëna e Judës, nga i cili vjen linja e Krishtit (Zanafilla 29:35). Ishte e bija e Labanit, nipit të Nahorit (Zanafilla 29:16)."});
add("tamara","Tamara","w",23,-150,{g:["GEN 38:6-30","1CH 2:4"],d:"E para nga katër gratë që Mattheu i përmend para Marisë. Historia e saj me Judën është te Zanafilla 38."});
add("rahaba","Rahaba","w",29,-150,{g:["JOS 2:1-21","JOS 6:25","HEB 11:31"],d:"Gruaja e Jerikos që fshehu zbuluesit e Izraelit dhe u shpëtua me gjithë shtëpinë e saj. Letra drejtuar Hebrenjve e lavdëron për besimin."});
add("ruthi","Ruthi","w",30,-150,{alt:[["Ruta 4:13","Ruta"]],g:["RUT 1:16","RUT 4:13"],d:"Moabitja që i tha vjehrrës së saj, Naomit: populli yt do të jetë populli im dhe Perëndia yt Perëndia im (Ruta 1:16). Gjyshja e Jesseut."});
add("gruaja","gruaja e Uriut","w",33,-150,{alt:[["1 Kronikave 3:5, Së bashku","Batshua"]],g:["2SA 11:2-27","2SA 12:24","1CH 3:5"],d:"Mattheu nuk e përmend me emër (1:6). Te Bibla «Së bashku», 1 Kronikave 3:5, quhet Batshua dhe është nëna si e Solomonit ashtu edhe e Natanit: të dyja linjat kalojnë nëpër të."});

// Mattheu, David to the exile (18 slots, with the kings Mattheu passes over)
const MTK=[["solomoni","Solomoni",{key:1,g:["1CH 3:5","1CH 3:10","1KI 6:1"],d:"Biri i Davidit, mbreti i urtë që ndërtoi tempullin në Jerusalem. Linja e Mattheut, linja mbretërore, vazhdon nëpërmjet tij."}],
["roboami","Roboami",{alt:[["1 Kronikave 3:10","Rehoboami"]],g:["1CH 3:10","1KI 12:1-20"],d:"Në kohën e tij mbretëria u nda: dhjetë fise shkuan pas Jeroboamit (1 Mbretërve 12)."}],
["abiai","Abiai",{alt:[["1 Kronikave 3:10","Abijahu"]],g:["1CH 3:10"],d:"Biri i Roboamit, mbret i Judës."}],
["asai","Asai",{alt:[["1 Kronikave 3:10","Asa"]],g:["1CH 3:10","1KI 15:9-24"],d:"Mbret që e ktheu popullin te Zoti dhe hoqi idhujt nga vendi (1 Mbretërve 15)."}],
["josafati","Josafati",{alt:[["1 Kronikave 3:10","Joshafati"]],g:["1CH 3:10"],d:"Biri i Asait, mbret i Judës."}],
["jorami","Jorami",{g:["1CH 3:11"],d:"Mattheu kalon prej tij drejt e te Ozia; 1 Kronikave 3:11-12 ka tre mbretër ndërmjet."}],
["ahazjahu","Ahazjahu","g",{sb:1,g:["1CH 3:11"],d:"Mbret i Judës që e jep 1 Kronikave 3:11, por Mattheu nuk e përmend në renditjen e vet."}],
["joashi","Joashi","g",{sb:1,g:["1CH 3:11"],d:"Mbret i Judës që e jep 1 Kronikave 3:11, por Mattheu e kalon."}],
["amacjahu","Amacjahu","g",{sb:1,g:["1CH 3:12"],d:"Mbret i Judës që e jep 1 Kronikave 3:12, por Mattheu e kalon."}],
["ozia","Ozia",{alt:[["Isaia 6:1, Libri i Profecive","Uziah"],["1 Kronikave 3:12","Azarjahu"]],g:["1CH 3:12","ISA 6:1"],d:"Në vitin e vdekjes së tij Isaia pa Zotin të ulur mbi fron të lartë (Isaia 6:1)."}],
["joatami","Joatami",{alt:[["1 Kronikave 3:12","Jotami"]],g:["1CH 3:12"],d:"Biri i Ozisë, mbret i Judës."}],
["ahazi","Ahazi",{g:["1CH 3:13","ISA 7:14"],d:"Atij Isaia i dha shenjën e virgjëreshës që do të lindë djalë, Emanuelin (Isaia 7:14); Mattheu e lidh këtë me lindjen e Krishtit (1:23)."}],
["ezekia","Ezekia",{g:["1CH 3:13","2KI 18:1-8"],d:"Mbret besnik; Zoti e shpëtoi Jerusalemin nga Asiria dhe i shtoi pesëmbëdhjetë vjet jetë (2 Mbretërve 18–20)."}],
["manassiu","Manassiu",{alt:[["1 Kronikave 3:13","Manaseu"]],g:["1CH 3:13","2CH 33:12-13"],d:"Mbretëroi gjatë dhe bëri shumë të këqija, por në fund u pendua (2 Kronikave 33:12-13)."}],
["amoni","Amoni",{g:["1CH 3:14"],d:"Biri i Manassiut, mbret i Judës."}],
["josia","Josia",{g:["1CH 3:14-15","2KI 22:8-13"],d:"Mbreti reformator që gjeti librin e ligjit në tempull (2 Mbretërve 22–23)."}],
["jehojakimi","Jehojakimi","g",{sb:1,g:["1CH 3:15-16"],d:"Biri i Josisë dhe ati i Jehonisë sipas 1 Kronikave 3:15-16; Mattheu e kalon."}],
["jehonia","Jehonia",{alt:[["1 Kronikave 3:16","Jehonjahu"]],g:["1CH 3:16-18","2KI 24:15"],d:"Mbreti që u shpërngul në Babiloni. Me të Mattheu mbyll grupin e dytë të katërmbëdhjetë brezave."}]];
MTK.forEach((e,j)=>{const k=typeof e[2]==="string"?e[2]:"m";add(e[0],e[1],k,33+(j+1)*21/19,k==="g"?-165:-BX,e[e.length-1])});
const LK1=[["natani","Natani",{key:1,alt:[["1 Kronikave 3:5","Natani"]],g:["2SA 5:14","1CH 3:5"],d:"Biri i Davidit dhe i Batshuas. Nuk mbretëroi; Llukai e çon linjën nëpërmjet tij. Nuk është profeti Natan."}],["matatai","Matatai"],["mainani","Mainani"],["meleai","Meleai"],["eliakim_l","Eliakimi"],["jonani","Jonani"],["josif_l1","Josifi"],["juda_l","Juda"],["simeoni_l","Simeoni"],["levi_l1","Levi"],["matati","Matati"],["jorimi","Jorimi"],["eliezeri","Eliezeri"],["josiu","Josiu"],["heri","Heri"],["elmodami","Elmodami"],["kosami","Kosami"],["adiu","Adiu"],["melki_l1","Melki"],["neriu","Neriu",{d:"Te Llukai, ati i Salatielit (3:27); te Mattheu, Salatieli është bir i Jehonisë."}]];
LK1.forEach((e,j)=>add(e[0],e[1],"l",34+j,BX,e[2]||{}));
add("salatieli","Salatieli","t",54,0,{key:1,alt:[["1 Kronikave 3:17","Shealtieli"]],g:["1CH 3:17","EZR 3:2"],d:"Të dy ungjilltarët e përmendin këtë emër; Mattheu e quan bir të Jehonisë, Llukai bir të Neriut. Nyja e përbashkët në pemë është për krahasim, jo provë se personat janë medoemos identikë."});
add("pedajahu","Pedajahu","g",55,-118,{sb:1,g:["1CH 3:18-19"],d:"Sipas 1 Kronikave 3:19 te Bibla «Së bashku», Zorobabeli ishte bir i Pedajahut, vëllait të Salatielit. Mattheu dhe Llukai e quajnë bir të Salatielit."});
add("zorobabeli","Zorobabeli","t",56,0,{key:1,g:["1CH 3:19","EZR 3:2","HAG 2:23"],d:"Një nga prijësit e kthimit të popullit nga Babilonia dhe të rindërtimit të tempullit (Ezra 3; Hagai 2:23). Pas tij linjat ndahen përsëri: Mattheu vazhdon me Abiudin, Llukai me Risain."});
const MT3=[["abiudi","Abiudi"],["eliakim_m","Eliakimi"],["azori","Azori"],["sadoku","Sadoku"],["akimi","Akimi"],["eliudi","Eliudi"],["eleazari","Eleazari"],["matani_m","Matani"],["jakovi_m","Jakovi",{d:"Te Mattheu, ati i Josifit (1:16). Llukai e quan Josifin «i Elit». Shiko shpjegimin për dy etërit e Josifit."}]];
MT3.forEach((e,j)=>add(e[0],e[1],"m",56+(j+1)*19/10,-BX,e[2]||{}));
const LK2=[["risai","Risai"],["joanani","Joanani"],["joda","Joda"],["josihi","Josihi"],["semeli","Semeli"],["matatiu_l1","Matatiu"],["maati","Maati"],["nagai","Nagai"],["esli","Esli"],["naumi","Naumi"],["amosi_l","Amosi"],["matatiu_l2","Matatiu"],["josif_l2","Josifi"],["janai","Janai"],["melki_l2","Melki"],["levi_l2","Levi"],["matani_l","Matani"],["eli","Eli",{d:"Te Llukai, Josifi është «i Elit» (3:23); te Mattheu, «Jakovit i lindi Josifi». Shiko shpjegimin për dy etërit e Josifit."}]];
LK2.forEach((e,j)=>add(e[0],e[1],"l",57+j,BX,e[2]||{}));
add("josifi","Josifi","t",75,0,{key:1,alt:[["Tradita kishtare","Shën Josif Vlesori"],[SB,"Jozefi"]],g:["MAT 1:18-25","LUK 3:23"],d:"Shën Josif Vlesori, njeri i drejtë dhe kujdestar i Hyjlindëses dhe i Fëmijës. Nuk është ati i Krishtit sipas mishit. Mattheu e quan bir të Jakovit, Llukai bir të Elit."});
add("maria","Maria","w",75,-150,{key:1,g:["LUK 1:26-38"],d:"Hyjlindësja. Mattheu e ndryshon formulën këtu: nuk thotë «Josifit i lindi», por «burri i Marisë, prej së cilës lindi Jisui që thuhet Krisht» (1:16)."});
add("jezui","Jisu Krishti","c",77.8,0,{key:1,alt:[[SB,"Jezu Krishti"]],g:["LUK 2:1-7"],d:"Biri i Perëndisë dhe biri i Davidit. Mattheu e nis me «Libri i gjenealogjisë së Jisu Krishtit, të birit të Davidit, të birit të Abrahamit», dhe Llukai e çon linjën lart deri te «i Adamit, i Perëndisë»."});

/* ================= the side branches ================= */
// sub-families in a small notation: A(B,C(D)),E — lower-case words are peoples
function parse(s){let i=0;const list=()=>{const out=[];while(i<s.length){let n="";while(i<s.length&&!",()".includes(s[i]))n+=s[i++];const o={n:n.trim().replace(/\?$/,""),u:/\?$/.test(n.trim())};if(s[i]==="("){i++;o.c=list();i++}if(o.n)out.push(o);if(s[i]===",")i++;else break}return out};return list()}
const cnt=t=>(t||[]).reduce((a,o)=>a+1+cnt(o.c),0);
const G=[
 {p:"adami",t:"Bijtë e tjerë të Adamit",r:"GEN 4:1-2",i:[["Kaini",{app:1,s:"Enoku(Iradi(Mehujaeli(Metushaeli(Lameku(Jabali,Jubali,Tubal-Kaini,Naama)))))",note:"Gratë e Lamekut ishin Ada dhe Zila (Zanafilla 4:19). Ky Enok është tjetër nga Enohu i linjës së Setit.",ref:"GEN 4:17-22",d:"Biri i parë i Adamit dhe Evës, punëtor i tokës. Nga smira vrau vëllain e tij Abelin. Zanafilla 4:17-22 jep pasardhësit e tij, që ndërtuan qytetin e parë dhe nisën blegtorinë, muzikën dhe punimin e metaleve."}],["Abeli",{app:1,g:["GEN 4:2-8","HEB 11:4"],d:"Bari i deleve. Perëndia e pëlqeu flinë e tij; u vra nga Kaini. Letra drejtuar Hebrenjve e përmend si të parin dëshmitar të besimit."}]]},
 {p:"noe",t:"Bijtë e tjerë të Noesë",r:"1CH 1:4-16",i:[["Jafeti",{s:"Gomeri(Ashkenazi,Rifati,Togarmahu),Magogu,Madai,Javani(Elishahu,Tarshishi,Kitimi,Rodanimi),Tubali,Mesheku,Tirasi",ref:"1CH 1:5-7",d:"Biri i Noesë, që shpëtoi në arkë bashkë me të. 1 Kronikave 1:5-7 jep bijtë dhe nipërit e tij, prej të cilëve dolën popujt e bregdeteve."}],["Kami",{s:"Kushi(Sebai,Havilahu,Sabtai,Ramai(Shebai,Dedani),Sabtekai,Nimrodi),Micraimi(luditët,anamitët,lehabitët,naftuhitët,patrusitët,kasluhitët,filistinët,kaftoritët),Puti,Kanaani(Sidoni,Heti,jebusitët,amoritët,girgashitët,hivitët,arkitët,sinitët,arvaditët,cemaritët,hamatitët)",ref:"1CH 1:8-16",d:"Biri i Noesë, që shpëtoi në arkë bashkë me të. 1 Kronikave 1:8-16 jep bijtë e tij dhe popujt që dolën prej tyre; ndër ta është Nimrodi, «i pari trim në tokë»."}]]},
 {p:"semi",t:"Bijtë e tjerë të Semit",r:"1CH 1:17",i:[["Elami"],["Ashuri"],["Ludi"],["Arami",{s:"Uci,Huli,Geteri,Mashi",ref:"GEN 10:23",note:"Zanafilla 10:23 i quan bij të Aramit; 1 Kronikave 1:17 i rendit bashkë me bijtë e Semit dhe të fundin e quan Mesheku."}]]},
 {p:"heberi",t:"Vëllai i Falekut",r:"1CH 1:19-23",i:[["Joktani",{s:"Almodadi,Shelefi,Hacarmaveti,Jerahu,Hadorami,Uzali,Diklahu,Ebali,Abimaeli,Shebai,Ofiri,Havilahu,Jobabi",ref:"1CH 1:20-23",d:"Biri i Heberit, vëllai i Falekut. 1 Kronikave 1:20-23 jep trembëdhjetë bijtë e tij."}]]},
 {p:"tharai",t:"Bijtë e tjerë të Tharait",r:"GEN 11:26-29",i:[["Nahori",{s:"Uci,Buzi,Kemueli(Arami),Kesedi,Hazoi,Pildashi,Idlafi,Betueli(Labani(Rakela)),Tebahu,Gahami,Tahashi,Makahu",ref:"GEN 22:20-24",note:"Bijtë e parë i lindi Milka, e bija e Haranit; katër të fundit Reumaja (Zanafilla 22:24). Betueli ishte ati i Rebekës, gruas së Isaakut, dhe i Labanit; Labani ishte ati i Leas dhe i Rakelës, grave të Jakovit (Zanafilla 22:23; 25:20; 29:16).",d:"Vëllai i Abrahamit. Gruaja e tij ishte Milka, e bija e Haranit (Zanafilla 11:29). Prej tij vijnë Rebeka, Lea dhe Rakela.",g:["GEN 11:26-29","GEN 22:20-24"]}],["Harani",{s:"Loti,Milka,Iska",ref:"GEN 11:27-29",d:"Vëllai i Abrahamit, ati i Lotit, i Milkës dhe i Iskës. Vdiq në Ur para të atit (Zanafilla 11:28)."}]]},
 {p:"abrahami",t:"Bijtë e tjerë të Abrahamit",r:"1CH 1:28-33",i:[["Ishmaeli",{s:"Nebajoti,Kedari,Adbeli,Mibsami,Mishmai,Dumahu,Masai,Hadadi,Temai,Jeturi,Nafishi,Kedmahu",ref:"1CH 1:29-31",d:"Biri i parë i Abrahamit, nga shërbëtorja egjiptiane e Sarës. 1 Kronikave 1:29-31 jep dymbëdhjetë bijtë e tij."}],["Zimrani",{d:"Bir i Abrahamit nga Ketura (1 Kronikave 1:32)."}],["Jokshani",{s:"Shebai,Dedani",ref:"1CH 1:32",d:"Bir i Abrahamit nga Ketura (1 Kronikave 1:32)."}],["Medani",{d:"Bir i Abrahamit nga Ketura (1 Kronikave 1:32)."}],["Midiani",{s:"Efahu,Eferi,Enoku,Abidai,Eldahu",ref:"1CH 1:33",d:"Bir i Abrahamit nga Ketura; prej tij vijnë midianitët (1 Kronikave 1:32-33)."}],["Ishbaku",{d:"Bir i Abrahamit nga Ketura (1 Kronikave 1:32)."}],["Shuahu",{d:"Bir i Abrahamit nga Ketura (1 Kronikave 1:32)."}]]},
 {p:"isaaku",t:"Vëllai binjak i Jakovit",r:"1CH 1:34-37",i:[["Esau",{app:1,s:"Elifazi(Temani,Omari,Cefoi,Gatami,Kenazi,Timnai,Amaleku),Reueli(Nahati,Zerahu,Shamahu,Mizahu),Jeushi,Jalami,Korahu",ref:"1CH 1:35-37",g:["GEN 25:25-34","HEB 12:16"],d:"Vëllai binjak i Jakovit, që shiti të drejtën e të parëlindurit për një gjellë (Zanafilla 25:29-34). Prej tij vijnë edomitët."}]]},
 {p:"jakovi",t:"Juda dhe vëllezërit e tij",r:"1CH 2:1-2",mt:1,i:[["Rubeni",{d:"I parëlinduri i Jakovit, nga Lea."}],["Simeoni",{d:"Biri i dytë i Jakovit, nga Lea."}],["Levi",{app:1,d:"Biri i tretë i Jakovit, nga Lea. Prej fisit të tij vijnë Moisiu, Aroni, priftërinjtë dhe levitët."}],["Isahari",{d:"Bir i Jakovit nga Lea."}],["Zabuloni",{d:"Bir i Jakovit nga Lea."}],["Dani",{d:"Bir i Jakovit nga Bilha, shërbëtorja e Rakelës."}],["Josifi",{alt:[[SB,"Jozefi"]],d:"Biri i parë i Rakelës. U shit në Egjipt, u bë sundimtar atje dhe shpëtoi familjen e tij nga uria (Zanafilla 37–50)."}],["Benjamini",{d:"Më i vogli i bijve të Jakovit, nga Rakela."}],["Neftaliu",{d:"Bir i Jakovit nga Bilha, shërbëtorja e Rakelës."}],["Gadi",{d:"Bir i Jakovit nga Zilfa, shërbëtorja e Leas."}],["Asheri",{d:"Bir i Jakovit nga Zilfa, shërbëtorja e Leas."}]]},
 {p:"juda",t:"Bijtë e tjerë të Judës",r:"1CH 2:3-8",i:[["Eri",{d:"I parëlinduri i Judës, nga Batshua kananeja; ishte i lig para Zotit dhe Zoti e bëri të vdesë (1 Kronikave 2:3)."}],["Onani",{d:"Biri i dytë i Judës (Zanafilla 38:8-10)."}],["Shelahu",{d:"Biri i tretë i Judës; Tamarës iu premtua për burrë (Zanafilla 38:11)."}],["Zarai",{mt:1,s:"Zimriu(Harmiu(Ahari)),Etani(Azarjahu),Hemani,Kalkoli,Darai",ref:"1CH 2:6-8",alt:[["1 Kronikave 2:4","Zerahu"]],d:"Binjaku i Faresit, nga Tamara; Mattheu e përmend bashkë me të (1:3)."}]]},
 {p:"faresi",t:"Vëllai i Esromit",r:"1CH 2:5",i:[["Hamuli",{d:"Biri i dytë i Faresit (1 Kronikave 2:5)."}]]},
 {p:"esromi",t:"Bijtë e tjerë të Esromit",r:"1CH 2:9-55",i:[
  ["Jerahmeli",{s:"Rami(Maaci,Jamini,Ekeri),Oreni,Ocemi,Ahijahu,Onami(Shamai(Nadabi(Seledi,Apajimi(Ishiu(Sheshani(Ahlai,Atai(Natani(Zabadi(Eflali(Obedi(Jehu(Azarjahu(Haleci(Eleasahu(Sismai(Shalumi(Jekamiahu(Elishamai)))))))))))))))),Abishuri(Ahbani,Molidi)),Jadai(Jetri,Jonatani(Peleti,Zazai)))",ref:"1CH 2:25-41",note:"Gratë: Atara (2:26) dhe Abihajla, gruaja e Abishurit (2:29). Atai lindi nga e bija e Sheshanit dhe Jarha, shërbëtori egjiptian (2:34-35).",d:"I parëlinduri i Esromit. 1 Kronikave 2:25-41 i ndjek pasardhësit e tij për trembëdhjetë breza."}],
  ["Kelubai",{s:"Jesheri,Shobabi,Ardoni,Huri(Uriu(Becaleli),Shobali(Haroehu),Salmai,Harefi),Meshai,Mareshahu(Hebroni(Korahu,Tapuahu,Rekemi(Shamai(Maoni)),Shemai(Rahami))),Harani(Gazezi),Mocai,Gazezi,Sheberi,Tirhanahu,Shafi,Shevai,Aksahaja,Jahdai?(Regemi,Jotami,Geshani,Peleti,Efahu,Shafi)",ref:"1CH 2:18-49",alt:[["1 Kronikave 2:18","Kalebi"]],note:"Gratë dhe nënat: Azuba, Jeriota, Efrata, Efa dhe Maka (2:18-19, 46, 48). 1 Kronikave 2:42-55 jep edhe pasardhës të tjerë, shpesh me emra qytetesh.",d:"Quhet edhe Kalebi. Prej tij, nëpërmjet Hurit dhe Uriut, vjen Becaleli, mjeshtri që ndërtoi tabernakullin (Dalja 31:2)."}],
  ["Segubi",{s:"Jairi",ref:"1CH 2:21-23",d:"Bir i Esromit nga e bija e Makirit, i lindur në pleqërinë e tij (1 Kronikave 2:21)."}],
  ["Ashhuri",{d:"Bir i Esromit, i lindur pas vdekjes së tij nga Abija (1 Kronikave 2:24)."}]]},
 {p:"jesseu",t:"Bijtë dhe bijat e tjera të Jesseut",r:"1CH 2:13-17",i:[["Eliabi",{d:"I parëlinduri i Jesseut (1 Kronikave 2:13)."}],["Abinadabi"],["Shimeai"],["Netaneli"],["Radai"],["Ocemi"],["Cerujaha",{f:1,s:"Abishai,Joabi,Asaheli",ref:"1CH 2:16",d:"Motra e Davidit, nëna e Abishait, Joabit dhe Asahelit, trimave të Davidit."}],["Abigajla",{f:1,s:"Amasai",ref:"1CH 2:17",d:"Motra e Davidit; me Jetërin pati Amasain (1 Kronikave 2:17)."}]]},
 {p:"davidi",t:"Bijtë dhe e bija e Davidit",r:"1CH 3:1-9",i:[["Amnoni",{d:"I parëlinduri i Davidit, nga Ahinoama (1 Kronikave 3:1)."}],["Danieli",{d:"Bir i Davidit nga Abigajla e Karmelit (1 Kronikave 3:1)."}],["Absalomi",{d:"Bir i Davidit nga Maka; u ngrit kundër të atit (2 Samuelit 15–18)."}],["Adonjahu",{d:"Bir i Davidit nga Hagita; deshi fronin para Solomonit (1 Mbretërve 1)."}],["Shefatjahu",{d:"Bir i Davidit nga Abitala (1 Kronikave 3:3)."}],["Itreami",{d:"Bir i Davidit nga Egla (1 Kronikave 3:3)."}],["Shimeai",{d:"Bir i Davidit nga Batshua, vëlla i Solomonit dhe i Natanit."}],["Shobabi",{d:"Bir i Davidit nga Batshua, vëlla i Solomonit dhe i Natanit."}],["Ibhari"],["Elishamai",{d:"Bir i Davidit i lindur në Jerusalem (1 Kronikave 3:6)."}],["Elifeleti",{d:"Bir i Davidit i lindur në Jerusalem (1 Kronikave 3:6)."}],["Nogahu"],["Nefegu"],["Jafiai"],["Elishamai",{d:"Bir i Davidit i lindur në Jerusalem; 1 Kronikave 3:6 dhe 3:8 japin dy bij me këtë emër."}],["Eliadai"],["Elifeleti",{d:"Bir i Davidit i lindur në Jerusalem; 1 Kronikave 3:6 dhe 3:8 japin dy bij me këtë emër."}],["Tamara",{f:1,d:"E bija e Davidit, motra e Absalomit (1 Kronikave 3:9)."}]],note:"Nënat: Ahinoama, Abigajla, Maka, Hagita, Abitala, Egla dhe Batshua (1 Kronikave 3:1-5)."},
 {p:"josia",at:"jehojakimi",t:"Bijtë e tjerë të Josisë",r:"1CH 3:15",side:"L",mt:1,i:[["Jonatani",{d:"I parëlinduri i Josisë (1 Kronikave 3:15)."}],["Sedekia",{d:"Mbreti i fundit i Judës para shkatërrimit të Jerusalemit (2 Mbretërve 24:17–25:7)."}],["Shalumi",{d:"Biri i katërt i Josisë; njihet edhe si Joahazi (Jeremia 22:11)."}]],note:"Mattheu i përmend këta si «Jehonia dhe vëllezërit e tij» (1:11)."},
 {p:"jehojakimi",at:"jehonia",t:"Biri tjetër i Jehojakimit",r:"1CH 3:16",side:"L",i:[["Sedekia",{d:"Bir i Jehojakimit, vëlla i Jehonisë (1 Kronikave 3:16)."}]]},
 {p:"jehonia",at:"salatieli",t:"Bijtë e tjerë të Jehonisë",r:"1CH 3:17-18",side:"L",i:[["Malkirami"],["Shenacari"],["Jekamiahu"],["Hoshamai"],["Nedabjahu"]]},
 {p:"pedajahu",at:"zorobabeli",t:"Biri tjetër i Pedajahut",r:"1CH 3:19",side:"L",i:[["Shimei"]]},
 {p:"zorobabeli",at:"abiudi",t:"Fëmijët e Zorobabelit te 1 Kronikave",r:"1CH 3:19-24",side:"L",i:[["Meshulami"],["Hananiahu",{s:"Pelatiahu(Jeshajahu(Refajahu(Arnani(Abdia(Shekanjahu(Shemajahu(Hatushi,Igali,Barjahu,Nearjahu(Eljoenai(Hodavjahu,Eliashibi,Pelajahu,Akubi,Johanani,Delajahu,Ananiu),Ezekia,Azrikami),Shafati)))))))",ref:"1CH 3:21-24",note:"Bibla «Së bashku» e lexon 1 Kronikave 3:21 si një zinxhir brezash: Pelatiahu, që pati për bir Jeshajahun, e kështu me radhë deri te Shekanjahu. Teksti hebraik lejon edhe lexime të tjera.",d:"Bir i Zorobabelit; 1 Kronikave 3:21-24 i ndjek pasardhësit e tij për disa breza."}],["Shelomita",{f:1,d:"E bija e Zorobabelit (1 Kronikave 3:19)."}],["Hashubahu"],["Oheli"],["Berekjahu"],["Hasadiahu"],["Jushab Hesedi"]],note:"Abiudi te Mattheu dhe Risai te Llukai nuk dalin te 1 Kronikave."}
];

/* ================= sources from the app's Gospel ================= */
const MV=SRC.MV, LKL=SRC.LK;
const MSEQ=["abrahami","isaaku","jakovi","juda","faresi","esromi","arami","aminadabi","naasoni","salmoni","boozi","ovidi","jesseu","davidi","solomoni","roboami","abiai","asai","josafati","jorami","ozia","joatami","ahazi","ezekia","manassiu","amoni","josia","jehonia","salatieli","zorobabeli","abiudi","eliakim_m","azori","sadoku","akimi","eliudi","eleazari","matani_m","jakovi_m","josifi","jezui"];
const MVER={abrahami:[1,2],isaaku:[2],jakovi:[2],juda:[2,3],faresi:[3],tamara:[3],esromi:[3],arami:[3,4],aminadabi:[4],naasoni:[4],salmoni:[4,5],boozi:[5],rahaba:[5],ovidi:[5],ruthi:[5],jesseu:[5,6],davidi:[1,6],gruaja:[6],solomoni:[6,7],roboami:[7],abiai:[7],asai:[7,8],josafati:[8],jorami:[8],ozia:[8,9],joatami:[9],ahazi:[9],ezekia:[9,10],manassiu:[10],amoni:[10],josia:[10,11],jehonia:[11,12],salatieli:[12],zorobabeli:[12,13],abiudi:[13],eliakim_m:[13],azori:[13,14],sadoku:[14],akimi:[14],eliudi:[14,15],eleazari:[15],matani_m:[15],jakovi_m:[15,16],josifi:[16],maria:[16],jezui:[1,16]};
const LIDS=["josifi","eli","matani_l","levi_l2","melki_l2","janai","josif_l2","matatiu_l2","amosi_l","naumi","esli","nagai","maati","matatiu_l1","semeli","josihi","joda","joanani","risai","zorobabeli","salatieli","neriu","melki_l1","adiu","kosami","elmodami","heri","josiu","eliezeri","jorimi","matati","levi_l1","simeoni_l","juda_l","josif_l1","jonani","eliakim_l","meleai","mainani","matatai","natani","davidi","jesseu","ovidi","boozi","salmoni","naasoni","aminadabi","arami","esromi","faresi","juda","jakovi","isaaku","abrahami","tharai","nahori","seruhu","ragavi","faleku","heberi","salai","kainani2","arfaksadi","semi","noe","lamehu","matusala","enohu","jaredi","maleleeli","kainani1","enosi","seti","adami"];
const LSEQ=LIDS.slice().reverse().concat(["jezui"]);
LIDS.forEach((id,i)=>{P[id].lk={i,gen:LKL[i][0],v:LKL[i][1],no:LIDS.length-i}});
P.jezui.lk={no:LIDS.length+1,v:23};
MSEQ.forEach((id,i)=>{const g=i<14?1:i<28?2:3;P[id].mt={g,no:g<3?i%14+1:i-27}});
["tamara","rahaba","ruthi","gruaja","maria"].forEach(id=>P[id].inMt=1);

/* ================= edges ================= */
const E=new Map();
const ed=(a,b,t)=>{const k=a+">"+b;if(!E.has(k))E.set(k,{a,b,t:new Set()});E.get(k).t.add(t)};
const seq=(arr,t)=>{for(let i=1;i<arr.length;i++)ed(arr[i-1],arr[i],t)};
seq(MSEQ,"M");seq(LSEQ,"L");
seq(["adami","seti","enosi","kainani1","maleleeli","jaredi","enohu","matusala","lamehu","noe","semi","arfaksadi","salai","heberi","faleku","ragavi","seruhu","nahori","tharai","abrahami","isaaku","jakovi","juda","faresi","esromi","arami","aminadabi","naasoni","salmoni","boozi","ovidi","jesseu","davidi","solomoni","roboami","abiai","asai","josafati","jorami","ahazjahu","joashi","amacjahu","ozia","joatami","ahazi","ezekia","manassiu","amoni","josia","jehojakimi","jehonia","salatieli","pedajahu","zorobabeli"],"G");
ed("davidi","natani","G");
[["eva","seti","G"],["sara","isaaku","G"],["rebeka","jakovi","G"],["lea","juda","G"],["tamara","faresi","M"],["rahaba","boozi","M"],["ruthi","ovidi","M"],["gruaja","solomoni","M"],["gruaja","natani","G"],["maria","jezui","M"]].forEach(([a,b,t])=>{ed(a,b,"W");ed(a,b,t)});
// every person in the side branches becomes a node of their own
const FEM=new Set(["Naama","Milka","Iska","Cerujaha","Abigajla","Shelomita","Tamara","Rakela","Aksahaja"]);
const SIDE=[];
G.forEach((g,gi)=>{g.items=g.i.map(([n,o],j)=>{o=Object.assign({},o||{});const om=o.mt;delete o.mt;const id="x"+gi+"_"+j;const tree=o.s?parse(o.s):null;
 const x=add(id,n,"x",0,0,Object.assign({grp:gi,par:g.p,tree,dep:0,root:id},o));if(g.mt||om)x.inMt=1;if(o.f)x.f=1;ed(g.p,id,"S");SIDE.push(x);
 x.desc=[];const walk=(t,parent,dep)=>(t||[]).forEach((c,k)=>{const cid=parent.id+"_"+k;const pp=/^[a-zëç]/.test(c.n);
  const y=add(cid,c.n,"y",0,0,{grp:gi,par:parent.id,dep,root:id,pp,u:c.u,f:FEM.has(c.n)?1:0,ref:o.ref,tree:c.c||null});ed(parent.id,cid,"S");x.desc.push(y);SIDE.push(y);walk(c.c,y,dep+1)});
 walk(tree,x,1);return x})});
const EL=[...E.values()];
const par={},chi={};
EL.forEach(e=>{(par[e.b]=par[e.b]||[]).push(e);(chi[e.a]=chi[e.a]||[]).push(e)});
const isT=p=>/[tc]/.test(p.k);
const isSide=p=>p.k==="x"||p.k==="y";
const cls=e=>{const a=P[e.a],b=P[e.b],t=e.t;
 if(t.has("S"))return isSide(a)?(b.u?"st u":"st"):"sr0";
 if(e.a==="josifi"&&e.b==="jezui")return"sup";
 if(t.has("W"))return"ew";
 if(isT(a)&&isT(b)&&((t.has("M")&&t.has("L"))||(t.has("L")&&t.has("G"))))return"tr";
 if(t.has("M"))return"sm"; if(t.has("L"))return"sl"; return"eg"};
const inM=id=>!!(P[id].mt||P[id].inMt), inL=id=>!!P[id].lk;
const toC=new Set(["jezui"]);{const st=["jezui"];while(st.length){const x=st.pop();(par[x]||[]).forEach(e=>{if(!e.t.has("S")&&!toC.has(e.a)){toC.add(e.a);st.push(e.a)}})}}
const all=Object.values(P);
const nPeoples=all.filter(p=>p.pp).length, nPersons=all.length-nPeoples;
$("cnt").innerHTML=`<b>${nPersons} persona</b> dhe ${nPeoples} popuj · sipas Mattheut, Llukait, Zanafillës dhe 1 Kronikave`;

/* ================= eras ================= */
const ERAS=[
 {n:"Nga Adami te Noeja",s:"Zanafilla 5 · Llukai 3:36-38",a:-3,b:9.5,c:"#173325",dot:"#86d0a2"},
 {n:"Pas përmbytjes",s:"Zanafilla 10–11 · Llukai 3:34-36",a:9.5,b:19.5,c:"#10303a",dot:"#72d3da"},
 {n:"Nga Abrahami te Davidi",s:"Mattheu 1:2-6 · Ruthi 4 · 1 Kronikave 2",a:19.5,b:33.5,c:"#34230d",dot:"#e7b75c"},
 {n:"Nga Davidi te shpërngulja",s:"Mattheu 1:6-11 · Llukai 3:27-31",a:33.5,b:55,c:"#3a1123",dot:"#ff98a6"},
 {n:"Nga shpërngulja te Krishti",s:"Mattheu 1:12-16 · Llukai 3:23-27",a:55,b:86,c:"#1d1946",dot:"#bcaaff"}];
const YT=-3*ROW, YB=86*ROW;
const NS="http://www.w3.org/2000/svg";
{const lg=$("bands");lg.setAttribute("y1",YT);lg.setAttribute("y2",YB);const pct=y=>((y*ROW-YT)/(YB-YT)).toFixed(4);
 let st=`<stop offset="0" stop-color="#120a10"/>`;ERAS.forEach((e,i)=>{st+=`<stop offset="${pct(e.a+.7)}" stop-color="${e.c}"/><stop offset="${pct(i===ERAS.length-1?70:e.b-.7)}" stop-color="${e.c}"/>`});
 st+=`<stop offset="${pct(79)}" stop-color="#40291a"/><stop offset="1" stop-color="#120a10"/>`;lg.innerHTML=st;
 const bg=$("bg");bg.setAttribute("y",YT-6000);bg.setAttribute("height",YB-YT+12000);const sp=$("spn");sp.setAttribute("y",YT);sp.setAttribute("height",YB-YT);}
$("seps").innerHTML=ERAS.slice(1).map(e=>`<line class="sepl" x1="-20000" x2="20000" y1="${e.a*ROW}" y2="${e.a*ROW}"/>`).join("");
$("rtr").innerHTML=ERAS.map(e=>`<span style="display:block;flex:${e.b-e.a};background:${e.dot}"></span>`).join("");
// gold dust, seeded so it is the same every time
{let z=7;const rnd=()=>(z=(z*16807)%2147483647)/2147483647;let d="";for(let i=0;i<260;i++){const y=YT+rnd()*(YB-YT),x=(rnd()-.5)*(rnd()<.7?700:2200),r=.8+rnd()*2.2;d+=`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" opacity="${(.08+rnd()*.32).toFixed(2)}"/>`}$("dust").innerHTML=d}



/* ================= great events of the Scriptures ================= */
const EV=[
 {id:"krijimi",n:"Krijimi",r:-1.9,x:0,a:"dawn",refs:["GEN 1:1-31","GEN 2:1-25"],d:"Në fillim Perëndia krijoi qiejt dhe tokën, dritën, jetën, dhe në fund njeriun sipas shëmbëlltyrës së Tij, dhe e vendosi në kopshtin e Edenit (Zanafilla 1–2)."},
 {id:"renia",n:"Rënia",r:-.9,x:0,a:"fall",refs:["GEN 3:1-24"],d:"Adami dhe Eva nuk iu bindën Perëndisë dhe u nxorën nga Edeni. Që aty Perëndia premtoi se fara e gruas do t'ia shtypë kokën gjarprit (Zanafilla 3:15), premtimi i parë që të çon te Krishti."},
 {id:"enohu_e",n:"Enoku merret",r:6.5,x:0,a:"ascend",refs:["GEN 5:21-24","HEB 11:5"],d:"Enoku eci me Perëndinë dhe nuk u gjet më, sepse Perëndia e mori pa parë vdekje (Zanafilla 5:24)."},
 {id:"permbytja",n:"Përmbytja e Madhe",r:9.55,x:0,a:"flood",refs:["GEN 6:5-22","GEN 7:1-24","GEN 8:1-22","GEN 9:8-17"],q:[["Me anë të besimit iu tregua Noes nga Perëndia për ato që ende nuk shiheshin, edhe si pati frikë Perëndie, ndërtoi një arkë për shpëtim të shtëpisë së tij; me anë të së cilës dënoi botën, edhe u bë trashëgimtar i drejtësisë që është me anë të besimit.","Hebrenjve 11:7 · Apostulli i Fjalës"],["… në ditët e Noes, ndërsa ndërtohej arka, në të cilën të paktët, domethënë tetë shpirtra shpëtuan me anë të ujit …","1 Pjetrit 3:20 · Apostulli i Fjalës"]],d:"Perëndia pa ligësinë e njerëzve dhe dërgoi ujërat e përmbytjes. Noeja, gruaja e tij, tre bijtë dhe nuset e tyre, tetë shpirtra, shpëtuan në arkë bashkë me kafshët. Pas përmbytjes Perëndia vuri ylberin si shenjë të besëlidhjes se ujërat nuk do ta shkatërrojnë më tokën (Zanafilla 9:13-15)."},
 {id:"babeli",n:"Kulla e Babelit",r:15.5,x:0,a:"tower",refs:["GEN 11:1-9","GEN 10:25"],d:"Njerëzit deshën të ndërtonin një qytet dhe një kullë që të arrinte deri në qiell. Perëndia ua ngatërroi gjuhën dhe i shpërndau mbi gjithë faqen e tokës (Zanafilla 11:1-9). Shkrimi nuk e lidh me një brez të caktuar; tradita e vendos në ditët e Falekut. Zanafilla 10:25 thotë se në ditët e Falekut toka u nda."},
 {id:"thirrja",n:"Thirrja e Abrahamit",r:19.58,x:0,a:"stars",refs:["GEN 12:1-3","GEN 15:5-6","GEN 17:1-8"],q:[["Me anë të besimit u bind Abrahami, kur u thirr të dalë në vendin që do të merrte për trashëgim, edhe doli pa ditur se ku shkon.","Hebrenjve 11:8 · Apostulli i Fjalës"],["Prandaj edhe prej një njeriu, edhe ky gati për të vdekur, lindën me shumicë njerëz si yjet e qiellit, edhe si rëra e panumërueshme buzë detit.","Hebrenjve 11:12 · Apostulli i Fjalës"]],d:"Perëndia e thirri Abramin të dalë nga vendi i tij dhe i premtoi: në ty do të bekohen të gjitha familjet e tokës (Zanafilla 12:3). E nxori jashtë natën dhe i tha të numërojë yjet: kështu do të jetë pasardhja jote (15:5)."},
 {id:"flijimi",n:"Flijimi i Isaakut",r:21.55,x:0,a:"beam",refs:["GEN 22:1-18"],q:[["Abrahami, ati ynë, a nuk doli i drejtë nga veprat, kur pruri Isaakun, të birin e tij, mbi theroren?","Jakovi 2:21 · Apostulli i Fjalës"]],d:"Perëndia e provoi Abrahamin dhe i kërkoi të birin. Në malin Moria engjëlli e ndali dorën e tij, dhe Perëndia siguroi një dash në vend të Isaakut (Zanafilla 22). Etërit e Kishës e shohin si shëmbëlltyrë të flijimit të Krishtit."},
 {id:"shkalla",n:"Shkalla e Jakovit",r:22.55,x:0,a:"ladder",refs:["GEN 28:10-22","GEN 32:28"],d:"Në Bethel Jakovi pa në ëndërr një shkallë që arrinte nga toka në qiell, me engjëjt e Perëndisë që ngjiteshin e zbritnin (Zanafilla 28:12). Kisha e këndon Hyjlindësen si shkallën qiellore."},
 {id:"egjipti",n:"Zbritja në Egjipt",r:24.55,x:0,a:"sand",refs:["GEN 46:1-27","GEN 50:20"],d:"Jakovi zbriti në Egjipt me gjithë shtëpinë e tij, ku Josifi, i biri, sundonte mbi vendin; me ta zbritën edhe Faresi dhe Esromi (Zanafilla 46:12)."},
 {id:"eksodi",n:"Eksodi",r:27.5,x:0,a:"sea",refs:["EXO 12:1-42","EXO 14:15-31"],q:[["Perëndia i këtij populli, i Izraelit, zgjodhi etërit tanë, edhe ngriti popullin që rrinte i huaj në dhe të Egjiptit, e me krahë të lartë i nxori ata prej tij.","Veprat 13:17 · Apostulli i Fjalës"],["Me anë të besimit shkuan nëpër Detin e Kuq si nëpër tokë, veprim të cilin kur e provuan Egjiptianët, u mbytën.","Hebrenjve 11:29 · Apostulli i Fjalës"]],d:"Pas Pashkës së parë, Perëndia e nxori Izraelin nga skllavëria e Egjiptit dhe e kaloi nëpër Detin e Kuq si në tokë të thatë (Dalja 12–14). Aminadabi dhe Naasoni ishin të asaj kohe."},
 {id:"sinai",n:"Ligji në Sinai",r:28.55,x:0,a:"tablets",refs:["EXO 19:16-25","EXO 20:1-17"],d:"Në malin Sinai, mes bubullimash, vetëtimash dhe një reje të dendur, Perëndia i dha Moisiut dhjetë urdhërimet dhe bëri besëlidhje me popullin (Dalja 19–20)."},
 {id:"jeriko",n:"Muret e Jerikosë",r:29.55,x:0,a:"walls",refs:["JOS 3:14-17","JOS 6:1-25"],q:[["Me anë të besimit ranë muret e Jerikosë, si u qerthëlluan shtatë ditë. Me anë të besimit lavira Rahab nuk humbi bashkë me ata që s'bindeshin, pasi priti zbuluesit me paqe.","Hebrenjve 11:30-31 · Apostulli i Fjalës"]],d:"Izraeli kaloi Jordanin dhe hyri në Kanaan. Pas shtatë ditësh rreth Jerikosë, muret ranë (Jozuehu 6). Rahaba, nëna e Boozit, u shpëtua me gjithë shtëpinë e saj."},
 {id:"davidi_e",n:"Davidi mbret",r:32.55,x:0,a:"crown",refs:["1SA 16:1-13","2SA 5:1-5","2SA 7:12-16"],d:"Samueli e vajosi Davidin, birin më të vogël të Jesseut. Davidi u bë mbret i gjithë Izraelit, dhe Perëndia i premtoi se froni i tij do të jetë i përjetshëm (2 Samuelit 7:16): premtim që përmbushet te Krishti."},
 {id:"tempulli",n:"Tempulli",r:34.65,x:-BX,a:"glory",refs:["1KI 6:1-38","1KI 8:10-11"],q:[["Edhe Solomoni i ndërtoi atij shtëpi.","Veprat 7:47 · Apostulli i Fjalës"]],d:"Solomoni ndërtoi tempullin në Jerusalem. Kur priftërinjtë dolën nga vendi i shenjtë, reja mbushi shtëpinë e Zotit, sepse lavdia e Zotit e kishte mbushur (1 Mbretërve 8:10-11)."},
 {id:"ndarja",n:"Mbretëria ndahet",r:35.75,x:-BX,a:"split",refs:["1KI 12:1-20"],d:"Në kohën e Roboamit, dhjetë fise u ndanë dhe bënë mbret Jeroboamin. Juda mbeti me shtëpinë e Davidit (1 Mbretërve 12)."},
 {id:"emanueli",n:"Profecia e Emanuelit",r:46.8,x:-BX,a:"seed",refs:["ISA 7:14","ISA 9:6-7"],q:[[MV[1]&&"Edhe gjithë kjo u bë, që të përmbushet e thëna prej Zotit me anë të profetit, që thotë: \"Ja virgjëresha do të mbetet shtatzënë, edhe do të lindë djalë, edhe do t'ia quash emrin Emanuel\", që e përkthyer do të thotë: Perëndia bashkë me ne.","Mattheu 1:22-23 · Ungjilli i Fjalës"]],d:"Në kohën e mbretit Ahaz, profeti Isaia dha shenjën e virgjëreshës që do të lindë djalë dhe do ta quajë Emanuel (Isaia 7:14)."},
 {id:"shperngulja",n:"Shpërngulja në Babiloni",r:53.45,x:-26,a:"river",refs:["2KI 24:10-17","2KI 25:1-21"],q:[[MV[11]+" "+MV[12],"Mattheu 1:11-12 · Ungjilli i Fjalës"]],d:"Nabukodonosori pushtoi Jerusalemin, dogji tempullin dhe e shpërnguli popullin në Babiloni (2 Mbretërve 24–25). Mattheu e bën këtë kufirin midis grupit të dytë dhe të tretë të brezave."},
 {id:"kthimi",n:"Kthimi nga Babilonia",r:56.55,x:0,a:"rebuild",refs:["EZR 1:1-11","EZR 3:8-13","HAG 2:1-9"],d:"Pas mërgimit babilonas, populli filloi të kthehej me dekretin e Kirit; Zorobabeli mori pjesë në kthimin dhe rindërtimin e tempullit (Ezra 1–6; Hagai 2)."},
 {id:"lindja",n:"Lindja e Krishtit",r:76.75,x:0,a:"star",refs:["MAT 1:18-25","MAT 2:1-12","LUK 2:1-20"],q:[[MV[1]&&"Edhe do të lindë djalë, edhe do t'ia quash emrin Jisu: sepse ai do të shpëtojë popullin e tij nga mëkatet e tyre.","Mattheu 1:21 · Ungjilli i Fjalës"],["Po kur erdhi plotësia e kohës, Perëndia dërgoi të Birin, që lindi prej gruaje dhe që ishte nën ligj …","Galatasve 4:4 · Apostulli i Fjalës"]],d:"Në Betlehem të Judesë, prej Virgjëreshës Mari, lindi Jisu Krishti, Biri i Perëndisë. Ylli i udhëhoqi magët deri te vendi ku ishte Fëmija (Mattheu 2:9-11)."}];
EV.forEach(e=>{e.y=e.r*ROW;P["ev_"+e.id]=Object.assign({k:"e",n:e.n,r:e.r},e,{id:"ev_"+e.id,eid:e.id})});
Object.assign(BOOK,{"1SA":"1 Samuelit",JAS:"Jakovi",ACT:"Veprat","1PE":"1 Pjetrit",GAL:"Galatasve"});

/* ================= laying out every side person ================= */
const Y=p=>p.r*ROW;
const SLOT=38,IND=30;
const tw=(n,f=17)=>n.length*f*.56;
const OCC={R:[],L:[]};
const free=(side,x0,x1,y0,y1)=>!OCC[side].some(o=>x0<o.x1+18&&x1>o.x0-18&&y0<o.y1+6&&y1>o.y0-6);
function placeBlock(b,side,want,commit){
 const start=side==="R"?(want>33.5*ROW&&want<76*ROW?250:228):(want>33.5*ROW&&want<76*ROW?-330:-322);const MAXX=1500;
 let y=want;for(let tries=0;tries<400;tries++){let x=start;let ok=false;
  while(Math.abs(x)<MAXX+b.w){const x0=side==="R"?x:x-b.w,x1=side==="R"?x+b.w:x;
   if(free(side,x0,x1,y-SLOT/2,y-SLOT/2+b.h)){ok=true;break}
   const hit=OCC[side].filter(o=>x0<o.x1+18&&x1>o.x0-18&&y-SLOT/2<o.y1+6&&y-SLOT/2+b.h>o.y0-6);
   x=side==="R"?Math.max(...hit.map(o=>o.x1))+20:Math.min(...hit.map(o=>o.x0))-20;
   if(Math.abs(x)>MAXX)break}
  if(ok){const x0=side==="R"?x:x-b.w;if(commit)OCC[side].push({x0,x1:x0+b.w,y0:y-SLOT/2,y1:y-SLOT/2+b.h});return{x,y,cost:Math.abs(x)+(y-want)*3}}
  y+=SLOT}
 return{x:start,y:want,cost:1e9}}
// a few fixed things the side branches must leave room for: mothers, events, the twin strands
EV.forEach(e=>{OCC.L.push({x0:-300,x1:-20,y0:e.y-18,y1:e.y+18})});
all.filter(p=>p.k==="w").forEach(p=>OCC.L.push({x0:-320,x1:-140,y0:Y(p)-18,y1:Y(p)+18}));
G.forEach((g,gi)=>{
 const want=g.at?Y(P[g.at]):Y(P[g.p])+ROW;
 const blocks=g.items.map(x=>{const nodes=[x,...x.desc];const w=Math.max(...nodes.map(n=>n.dep*IND+tw(n.n,n.dep?16:18)))+46;return{x,nodes,w,h:nodes.length*SLOT}});
 const trial=side=>{const save=OCC[side].slice();let c=0;blocks.forEach(b=>{c+=placeBlock(b,side,want,true).cost});OCC[side]=save;return c};
 let side=g.side||(trial("L")<trial("R")*.85?"L":"R");g.side=side;
 blocks.forEach(b=>{const{x,y}=placeBlock(b,side,want,true);const dir=side==="R"?1:-1;
  b.nodes.forEach((n,k)=>{n.side=side;n.x=x+dir*(10+n.dep*IND);n.r=(y+k*SLOT)/ROW})})});

/* ================= build the drawing ================= */
const path=(a,b)=>{const x1=a.x,y1=Y(a),x2=b.x,y2=Y(b);if(x1===x2)return`M${x1} ${y1}V${y2}`;
 if(Math.abs(y2-y1)<ROW*.6)return`M${x1} ${y1}C${(x1+x2)/2} ${y1},${(x1+x2)/2} ${y2},${x2} ${y2}`;
 const m=Math.min(ROW*.75,(y2-y1)*.5);return`M${x1} ${y1}C${x1} ${m+y1},${x2} ${y2-m},${x2} ${y2}`};
const sidePath=(a,b)=>{const dir=b.side==="R"?1:-1;
 if(isSide(a)){const x1=a.x,y1=Y(a)+6,x2=b.x,y2=Y(b);return`M${x1} ${y1}V${y2-12}Q${x1} ${y2},${x1+dir*12} ${y2}H${x2-dir*6}`}
 const x1=a.x+dir*(a.k==="t"?11:8),y1=Y(a),x2=b.x-dir*6,y2=Y(b);const dx=Math.max(50,Math.abs(x2-x1)*.5)*dir;return`M${x1} ${y1}C${x1+dx} ${y1},${x2-dx} ${y2},${x2} ${y2}`};
const CY=Y(P.jezui);
const tgt=b=>b==="jezui"?{x:0,r:(CY-56)/ROW}:P[b];
let gl="",eh="",sh="",ah="",gs="";
EL.forEach((e,i)=>{e.i=i;e.c=cls(e);
 if(e.c==="st"||e.c==="sr0"){e.d=sidePath(P[e.a],P[e.b]);sh+=`<path id="e${i}" class="ed ${e.c}" d="${e.d}"/>`;return}
 e.d=path(P[e.a],tgt(e.b));
 const m=(e.t.has("M")?" iM":"")+(e.t.has("L")?" iL":"");
 if(e.c==="tr"||e.c==="sm"||e.c==="sl")gl+=`<path class="ed gw1${m}" d="${e.d}"/><path class="ed gw2${m}" d="${e.d}"/>`;
 eh+=`<path id="e${i}" class="ed ${e.c}${m}" d="${e.d}"/>`;
 if(e.c==="sm"||e.c==="sl")ah+=`<path id="a${i}" class="ac ${e.c==="sm"?"m":"l"}" d="${e.d}"/>`});
$("glow").innerHTML=gl;$("sth").innerHTML=sh;$("edges").innerHTML=eh;$("accents").innerHTML=ah;
{const chain=ids=>ids.map((id,i)=>i?path(P[ids[i-1]],tgt(id)).replace(/^M[^CV]+/,""):`M${P[id].x} ${Y(P[id])}`).join("");
 $("shine").innerHTML=RM?"":`<path class="sh" d="${chain(LSEQ)}"/><path class="sh b" d="${chain(MSEQ)}"/>`+gs}

const labelRight=p=>p.x>=0&&p.k!=="w";
$("nodes").innerHTML=all.filter(p=>/[tmlgw]/.test(p.k)&&p.k.length===1).map(p=>{
 const R=labelRight(p),r=p.k==="t"?(p.key?11:9):p.k==="g"?6.5:7.5;
 const w=Math.max(90,tw(p.n,p.key?31:23)+r+40);
 return`<g class="nd ${p.k}${p.key?" key":""}${inM(p.id)?" iM":""}${inL(p.id)?" iL":""}" data-id="${p.id}" transform="translate(${p.x} ${Y(p)})">
<rect class="hit" x="${R?-22:-w}" y="-25" width="${w+22}" height="50"/>
${p.key?`<circle class="ring" r="${r+7}"/>`:""}<circle class="sr" r="${r+6}"/><circle class="dot" r="${r}"/><circle class="core" r="${p.k==="t"?r*.42:r*.38}"/>
<text class="lb" x="${R?r+10:-r-10}" y="${p.key?10:7}" text-anchor="${R?"start":"end"}">${esc(p.n)}</text>
${p.key?`<text class="fk" x="${R?r+12:-r-12}" y="12" text-anchor="${R?"start":"end"}">${esc(p.n)}</text>`:""}</g>`}).join("");
$("sides").innerHTML=SIDE.map(p=>{const R=p.side==="R",rt=p.k==="x",r=rt?5.5:4.2,w=tw(p.n,rt?18:16)+30;
 return`<g class="sn${rt?" rt":""}${p.f?" f":""}${p.pp?" pp":""}${p.inMt?" iM":""}" data-id="${p.id}" transform="translate(${p.x} ${Y(p)})">
<rect class="hit" x="${R?-14:-w}" y="-18" width="${w+14}" height="36"/><circle class="sr" r="${r+5}"/><circle class="dt" r="${r}"/>
<text x="${R?r+8:-r-8}" y="${rt?6:5.5}" text-anchor="${R?"start":"end"}">${esc(p.n)}</text></g>`}).join("");
// events: a small star on the line, its name beside it
$("evs").innerHTML=EV.map(e=>`<g class="ev" data-id="ev_${e.id}" transform="translate(${e.x} ${e.y})"><rect class="hit" x="-280" y="-20" width="300" height="40"/>
<circle class="eg" r="15"/><path class="es" d="M0 -9L2.2 -2.2 9 0 2.2 2.2 0 9 -2.2 2.2 -9 0 -2.2 -2.2Z"/><text class="et" x="-22" y="7" text-anchor="end">${esc(e.n)}</text></g>`).join("");

$("ch").setAttribute("transform",`translate(0 ${CY})`);
$("ch").innerHTML=`<g class="br"><circle r="230" fill="url(#halo)"/></g>
<g class="rot"><circle r="78" fill="none" stroke="#f0cd72" stroke-opacity=".7" stroke-width="1.2" stroke-dasharray="2 9" vector-effect="non-scaling-stroke"/></g>
<circle r="54" fill="#1b1020" stroke="#f6dc93" stroke-width="2.6" vector-effect="non-scaling-stroke"/>
<path d="M0 -54V54M-54 0H54" stroke="#f6dc93" stroke-width="1.6" vector-effect="non-scaling-stroke" opacity=".85"/>
<circle r="22" fill="url(#bead)"/>
<text class="cx" x="-96" y="9" text-anchor="end">IC</text><text class="cx" x="96" y="9">XC</text>
<text class="cl" y="118" text-anchor="middle">Jisu Krishti</text><text class="fk" y="160" text-anchor="middle">Jisu Krishti</text>
<rect class="hit" data-id="jezui" x="-130" y="-95" width="260" height="240"/>`;

const ann=(x,y,t,c,a="start")=>`<text class="ann ${c}" x="${x}" y="${y}" text-anchor="${a}">${esc(t)}</text>`;
$("anns").innerHTML=[
 ann(-BX-16,P.davidi.r*ROW+35,"Mattheu · Solomoni","m","end"),ann(BX+16,P.davidi.r*ROW+35,"Llukai · Natani","l"),
 ann(-BX-16,57.2*ROW+30,"Mattheu · Abiudi","m","end"),ann(BX+16,57.5*ROW+17,"Llukai · Risai","l"),
 `<text class="ann g" x="-165" y="${P.ahazjahu.r*ROW-30}" text-anchor="middle">1 Kronikave 3:11-12</text>`,
 `<text class="ann g" x="-165" y="${P.jehojakimi.r*ROW-28}" text-anchor="middle">1 Kronikave 3:15-16</text>`,
 `<text class="ann l" style="font-size:18px" x="230" y="${12*ROW-3}">vetëm te Llukai</text>`,
 ann(18,75.95*ROW,"«siç e pandehnin» · Llukai 3:23","y")].join("");

/* ================= scenes: one animation for every event ================= */
const rnd=(()=>{let z=11;return()=>(z=(z*16807)%2147483647)/2147483647})();
const SC={
 dawn:()=>`<g class="s-dawn">${Array.from({length:14},(_,i)=>`<path d="M0 0L${(Math.cos(i/14*Math.PI*2)*900).toFixed(0)} ${(Math.sin(i/14*Math.PI*2)*900).toFixed(0)}" class="ray" style="animation-delay:${i*.06}s"/>`).join("")}<circle r="60" class="sun"/></g>`,
 fall:()=>`<rect class="s-dim" x="-3000" y="-160" width="6000" height="320"/><path class="s-leaf" d="M0 -16C12 -6 12 6 0 16C-12 6 -12 -6 0 -16Z M0 -16V16"/>`,
 ascend:()=>Array.from({length:26},()=>`<circle class="s-up" cx="${((rnd()-.5)*420).toFixed(0)}" cy="${(rnd()*80).toFixed(0)}" r="${(1.5+rnd()*3).toFixed(1)}" style="animation-delay:${(rnd()*1.6).toFixed(2)}s"/>`).join(""),
 flood:()=>`<g class="s-rain">${Array.from({length:70},()=>`${(()=>{const x=((rnd()-.5)*2600).toFixed(0),y=(-420+rnd()*120).toFixed(0);return`<line x1="${x}" y1="${y}" x2="${x-6}" y2="${+y+34}" class="drop"`})()} style="animation-delay:${(rnd()*2.4).toFixed(2)}s"/>`).join("")}</g>
<g class="s-water"><rect x="-3200" y="-130" width="6400" height="520" fill="url(#water)"/><path class="wave" d="${(()=>{let d="M-3600 -130";for(let x=-3600;x<3600;x+=240)d+=`q60 -26 120 0t120 0`;return d})()}"/><path class="wave b" d="${(()=>{let d="M-3600 -110";for(let x=-3600;x<3600;x+=320)d+=`q80 -18 160 0t160 0`;return d})()}"/></g>
<g class="s-bow">${["#ff8a68","#f0cd72","#9be3a6","#86c9ff","#bcaaff"].map((c,i)=>`<path d="M-${620-i*22} 60A${620-i*22} ${620-i*22} 0 0 1 ${620-i*22} 60" stroke="${c}"/>`).join("")}</g>`,
 tower:()=>`<g class="s-tower">${Array.from({length:7},(_,i)=>`<rect x="${-70+i*8}" y="${-40-i*30}" width="${140-i*16}" height="26" rx="3" style="animation-delay:${i*.18}s;--tx:${((rnd()-.5)*900).toFixed(0)}px;--ty:${((rnd()-.2)*300).toFixed(0)}px"/>`).join("")}</g>`,
 stars:()=>Array.from({length:60},()=>{const x=((rnd()-.5)*2200).toFixed(0),y=((rnd()-.65)*360).toFixed(0),s=(.5+rnd()*1.2).toFixed(2);return`<g transform="translate(${x} ${y}) scale(${s})"><path class="s-star" d="M0 -10L2.4 -2.4 10 0 2.4 2.4 0 10 -2.4 2.4 -10 0 -2.4 -2.4Z" style="animation-delay:${(rnd()*2.2).toFixed(2)}s"/></g>`}).join(""),
 beam:()=>`<rect class="s-beam" x="-60" y="-900" width="120" height="900" fill="url(#beam)"/><circle class="s-ring" r="40"/>`,
 ladder:()=>`<g class="s-ladder"><path d="M-40 40V-700M40 40V-700" class="rail"/>${Array.from({length:12},(_,i)=>`<path d="M-40 ${20-i*60}H40" class="rung" style="animation-delay:${i*.16}s"/>`).join("")}<circle class="s-climb" r="6"/></g>`,
 sand:()=>`<circle class="s-sun" cx="0" cy="-60" r="70"/><g>${Array.from({length:60},()=>`<circle class="s-grain" cx="${((rnd()-.5)*1400).toFixed(0)}" cy="${((rnd()-.5)*160).toFixed(0)}" r="${(1+rnd()*2).toFixed(1)}" style="animation-delay:${(rnd()*2).toFixed(2)}s"/>`).join("")}</g>`,
 sea:()=>`<rect class="s-wall l" x="-1600" y="-150" width="1600" height="300" fill="url(#water)"/><rect class="s-wall r" x="0" y="-150" width="1600" height="300" fill="url(#water)"/><rect class="s-path" x="-24" y="-150" width="48" height="300"/>`,
 tablets:()=>`<g class="s-tab"><path d="M-62 40V-40A30 30 0 0 1 -2 -40V40Z"/><path d="M2 40V-40A30 30 0 0 1 62 -40V40Z"/></g><path class="s-bolt" d="M-180 -260L-140 -150 -170 -150 -120 -40"/><path class="s-bolt b" d="M190 -280L150 -170 180 -170 130 -60"/>`,
 walls:()=>`<g class="s-walls">${Array.from({length:12},(_,i)=>`<rect x="${-300+i*50}" y="${-46-(i%2)*24}" width="46" height="22" rx="2" style="animation-delay:${(.8+rnd()*.6).toFixed(2)}s;--r:${((rnd()-.5)*80).toFixed(0)}deg"/>`).join("")}${Array.from({length:12},(_,i)=>`<rect x="${-300+i*50}" y="-22" width="46" height="22" rx="2" style="animation-delay:${(.9+rnd()*.6).toFixed(2)}s;--r:${((rnd()-.5)*80).toFixed(0)}deg"/>`).join("")}</g>`,
 crown:()=>`<path class="s-crown" d="M-60 20L-70 -40 -30 -10 0 -60 30 -10 70 -40 60 20Z"/><circle class="s-ring" r="50"/>`,
 glory:()=>Array.from({length:14},(_,i)=>`<circle class="s-cloud" cx="${((rnd()-.5)*600).toFixed(0)}" cy="${((rnd()-.5)*120).toFixed(0)}" r="${(60+rnd()*90).toFixed(0)}" style="animation-delay:${(i*.12).toFixed(2)}s"/>`).join(""),
 split:()=>`<rect class="s-half l" x="-900" y="-4" width="900" height="8"/><rect class="s-half r" x="0" y="-4" width="900" height="8"/>`,
 seed:()=>`<circle class="s-seed" r="8"/>${[0,1,2,3].map(i=>`<circle class="s-ring" r="30" style="animation-delay:${i*.5}s"/>`).join("")}`,
 river:()=>`<rect class="s-dim" x="-3000" y="-120" width="6000" height="240"/>${[0,1,2,3,4].map(i=>`<path class="s-flow" style="animation-delay:${i*.2}s" d="M-1800 ${-40+i*20}${"q75 -12 150 0t150 0".repeat(12)}"/>`).join("")}`,
 rebuild:()=>`<g class="s-build">${Array.from({length:10},(_,i)=>`<rect x="${-100+(i%5)*40}" y="${-30-Math.floor(i/5)*28}" width="36" height="24" rx="2" style="animation-delay:${(i*.14).toFixed(2)}s"/>`).join("")}</g><circle class="s-ring" r="60"/>`,
 star:()=>`<g class="s-bstar"><path d="M0 -18L4 -4 18 0 4 4 0 18 -4 4 -18 0 -4 -4Z"/><path class="tail" d="M0 0L-260 -300"/></g>${Array.from({length:10},(_,i)=>`<path class="ray" d="M0 0L${(Math.cos(i/10*Math.PI*2)*500).toFixed(0)} ${(Math.sin(i/10*Math.PI*2)*500).toFixed(0)}" style="animation-delay:${2.2+i*.05}s"/>`).join("")}`};
const DUR={flood:7.5,sea:5,walls:4.5,star:5.5,stars:5,tower:5};
const played=new Set();
function play(id){const e=EV.find(x=>x.id===id);if(!e||RM)return;played.add(id);const g=document.createElementNS(NS,"g");g.setAttribute("class","scene s-"+e.a);g.setAttribute("transform",`translate(${e.a==="star"?0:e.x} ${e.a==="star"?CY-120:e.y})`);g.innerHTML=SC[e.a]();$("scene").appendChild(g);
 const m=document.querySelector(`.ev[data-id="ev_${id}"]`);m&&m.classList.add("go");setTimeout(()=>{g.remove();m&&m.classList.remove("go")},(DUR[e.a]||4)*1000+200)}

/* ================= camera ================= */
const sv=$("sv"),cam=$("cam");
let W=0,H=0,s=1,tx=0,ty=0,far=null,anim=null,TOP=180,RH=400,dirty=false,cs=1,ctx=0,cty=0,M=0,want=0;
const stage=$("stage"),fxcam=$("fxcam"),fx=$("fx");
const xs=SIDE.map(p=>p.x);
const B={x0:Math.min(-420,...xs)-120,x1:Math.max(420,...xs)+160,y0:YT+ROW,y1:CY+280};
const sheetH=()=>$("sheet").classList.contains("open")?$("sheet").getBoundingClientRect().height:0;
function fitLineS(){return (H-TOP-24)/(B.y1-B.y0)}
const MIN=()=>fitLineS()*.85, MAX=2.6;
// The drawing is redrawn only when movement stops. While a finger moves, the finished picture
// is moved and scaled as one layer on the graphics card, so nothing flickers or jumps.
function sane(){if(!isFinite(s)||!isFinite(tx)||!isFinite(ty)||s<=0){s=fitLineS()||.1;tx=W/2;ty=TOP+(H-TOP)/2-((B.y0+B.y1)/2)*s}}
function draw(){dirty=false;want=0;sane();cs=s;ctx=tx;cty=ty;stage.style.transform="";
 const T=`translate(${(tx+M).toFixed(2)} ${(ty+M).toFixed(2)}) scale(${s.toFixed(4)})`;cam.setAttribute("transform",T);fxcam.setAttribute("transform",T);
 const f=s<.5;if(f!==far){far=f;sv.classList.toggle("far",f)}if(f)sv.style.setProperty("--k",(15/s).toFixed(1));rail();era()}
function live(){dirty=false;if(want||!isFinite(s+tx+ty)){draw();return}const k=s/cs,dx=tx+M-k*(ctx+M),dy=ty+M-k*(cty+M);
 const L=-M+dx,T=-M+dy,R=L+k*(W+2*M),Bt=T+k*(H+2*M);
 if(k>2.2||k<.55||L>0||T>0||R<W||Bt<H){draw();return}
 stage.style.transform=`translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(${k.toFixed(4)})`;rail();era()}
const apply=()=>{if(!dirty){dirty=true;requestAnimationFrame(live)}};
const commitSoon=()=>{want=1;if(!dirty){dirty=true;requestAnimationFrame(live)}};
function resize(){const r=$("app").getBoundingClientRect();W=r.width;H=r.height;M=Math.round(Math.max(W,H)*.28);
 Object.assign(stage.style,{left:-M+"px",top:-M+"px",width:(W+2*M)+"px",height:(H+2*M)+"px"});
 TOP=Math.min(250,$("hdr").getBoundingClientRect().bottom+6);RH=$("rail").getBoundingClientRect().height}
const clampS=v=>Math.max(MIN(),Math.min(MAX,v));
function setView(cx,cy,sc,px,py){s=sc;tx=px-cx*s;ty=py-cy*s;draw()}
const ease=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2;
let moveT=0,mv=false;function moving(){if(!mv){mv=true;fx.classList.add("p")}clearTimeout(moveT);moveT=setTimeout(()=>{mv=false;fx.classList.remove("p");if(!anim&&!pts.size)commitSoon()},160)}
function fly(cx,cy,sc,px,py,dur=900){stop();if(RM||dur===0){setView(cx,cy,sc,px,py);return}
 const s0=s,x0=(px-tx)/s,y0=(py-ty)/s,t0=performance.now();const dist=Math.hypot(cx-x0,cy-y0)*Math.min(s0,sc);
 const step=n=>{const k=Math.min(1,(n-t0)/dur),e=ease(k);const sc2=Math.exp(Math.log(s0)+(Math.log(sc)-Math.log(s0))*e);
  const dip=dist>H*1.2?1-Math.sin(Math.PI*e)*Math.min(.5,dist/(H*10)):1;s=sc2*dip;const wx=x0+(cx-x0)*e,wy=y0+(cy-y0)*e;tx=px-wx*s;ty=py-wy*s;apply();moving();
  if(k<1)anim=requestAnimationFrame(step);else{anim=null;commitSoon()}};anim=requestAnimationFrame(step)}
function stop(){if(anim)cancelAnimationFrame(anim);anim=null}
function overview(dur=900){fly(0,(B.y0+B.y1)/2,fitLineS(),W/2,TOP+(H-TOP)/2,dur)}
function focusXY(x,y,dur=850){const sc=Math.min(Math.max(s,1.05),1.6);if(W>=900){fly(x,y,sc,(W-450)/2,TOP+(H-TOP)*.45,dur);return}const bot=H-Math.max(sheetH(),H*.5);fly(x,y,sc,W/2,TOP+(bot-TOP)*.55,dur)}
const focusNode=(p,dur)=>p.k==="c"?focusXY(0,Y(p)+30,dur):p.k==="e"?focusXY(p.x-90,p.y,dur):isSide(p)?focusXY(p.x+(p.side==="R"?70:-70),Y(p),dur):focusXY(p.x+(p.x<0?-60:p.x>0?60:["davidi","salatieli","zorobabeli"].includes(p.id)?-8:50),Y(p),dur);

let curEra=-1;
function era(){const wy=(TOP+(H-TOP)*.4-ty)/s/ROW;let i=ERAS.findIndex(e=>wy<e.b);if(i<0)i=ERAS.length-1;if(i!==curEra){curEra=i;const e=ERAS[i];$("era").innerHTML=`<i style="background:${e.dot}"></i><span><b>${esc(e.n)}</b></span>`;$("vw").style.borderColor=e.dot}}
function rail(){const a=ERAS[0].a*ROW,b=ERAS[ERAS.length-1].b*ROW;const t=Math.max(0,Math.min(1,((TOP-ty)/s-a)/(b-a))),u=Math.max(0,Math.min(1,((H-ty)/s-a)/(b-a)));$("vw").style.transform=`translateY(${(t*RH).toFixed(1)}px)`;$("vw").style.height=Math.max(10,(u-t)*RH)+"px"}
function autoplay(){if(!introDone||s<.32||sel)return;const y0=(TOP+(H-TOP)*.2-ty)/s,y1=(TOP+(H-TOP)*.75-ty)/s,x0=(-tx)/s,x1=(W-tx)/s;
 for(const e of EV)if(!played.has(e.id)&&e.y>y0&&e.y<y1&&e.x>x0-200&&e.x<x1+200){play(e.id);break}}
{const r=$("rail");let on=false;const go=e=>{const rr=r.getBoundingClientRect();const f=Math.max(0,Math.min(1,(e.clientY-rr.top)/rr.height));const a=ERAS[0].a*ROW,b=ERAS[ERAS.length-1].b*ROW;const wy=a+f*(b-a);stop();const cx=(W/2-tx)/s;tx=W/2-cx*s;ty=(TOP+(H-TOP)/2)-wy*s;apply();moving()};
 r.addEventListener("pointerdown",e=>{on=true;r.setPointerCapture(e.pointerId);if(s<.6){const cx=(W/2-tx)/s;s=clampS(.9);tx=W/2-cx*s}go(e);hideHint()});r.addEventListener("pointermove",e=>on&&go(e));r.addEventListener("pointerup",()=>on=false);r.addEventListener("pointercancel",()=>on=false)}

/* ================= gestures ================= */
const pts=new Map();let g=null,vx=0,vy=0,lt=0,lastTap=0;
function inertia(){let px=vx,py=vy,t0=performance.now();const step=n=>{const dt=Math.min(32,n-t0);t0=n;tx+=px*dt;ty+=py*dt;const f=Math.pow(.94,dt/16);px*=f;py*=f;apply();moving();if(Math.hypot(px,py)>.02)anim=requestAnimationFrame(step);else{anim=null;commitSoon()}};anim=requestAnimationFrame(step)}
sv.addEventListener("pointerdown",e=>{stop();sv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pts.size===1){g={m:"pan",x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:performance.now(),moved:false,tg:e.target};vx=vy=0;lt=performance.now()}
 else if(pts.size===2){const[a,b]=[...pts.values()];g={m:"pinch",d:Math.hypot(a.x-b.x,a.y-b.y)||1,mx:(a.x+b.x)/2,my:(a.y+b.y)/2,s0:s,tx0:tx,ty0:ty}}});
sv.addEventListener("pointermove",e=>{if(!pts.has(e.pointerId)||!g)return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(g.m==="pinch"&&pts.size>=2){const[a,b]=[...pts.values()];const d=Math.hypot(a.x-b.x,a.y-b.y),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;const wx=(g.mx-g.tx0)/g.s0,wy=(g.my-g.ty0)/g.s0;s=clampS(g.s0*d/g.d);tx=mx-wx*s;ty=my-wy*s;apply();moving();hideHint()}
 else if(g.m==="pan"){const dx=e.clientX-g.x,dy=e.clientY-g.y;if(Math.hypot(e.clientX-g.sx,e.clientY-g.sy)>8)g.moved=true;if(g.moved){tx+=dx;ty+=dy;const n=performance.now(),dt=Math.max(1,n-lt);vx=.7*vx+.3*dx/dt;vy=.7*vy+.3*dy/dt;lt=n;apply();moving();hideHint()}g.x=e.clientX;g.y=e.clientY}});
const up=e=>{if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);if(!g)return;
 if(g.m==="pan"&&pts.size===0){if(!g.moved&&performance.now()-g.t<450)tap(g.tg,e);else if(g.moved&&performance.now()-lt<80&&!RM)inertia();else if(g.moved)commitSoon();g=null}
 else if(g.m==="pinch"&&pts.size<2){const q=[...pts.values()][0];g=q?{m:"pan",x:q.x,y:q.y,sx:-999,sy:-999,t:0,moved:true}:null}};
sv.addEventListener("pointerup",up);sv.addEventListener("pointercancel",up);
sv.addEventListener("wheel",e=>{e.preventDefault();stop();const r=$("app").getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top;
 if(!e.ctrlKey&&Math.abs(e.deltaY)<50&&e.deltaMode===0&&Math.abs(e.deltaX)>0){tx-=e.deltaX;ty-=e.deltaY;apply();moving();return}
 const wx=(px-tx)/s,wy=(py-ty)/s;s=clampS(s*Math.exp(-e.deltaY*(e.ctrlKey?.01:.0016)));tx=px-wx*s;ty=py-wy*s;apply();moving();hideHint()},{passive:false});
function tap(tg,e){const h=tg.closest&&tg.closest("[data-id]");const now=performance.now();
 if(h){select(h.getAttribute("data-id"));return}
 if(now-lastTap<320){const r=$("app").getBoundingClientRect();const px=e.clientX-r.left,py=e.clientY-r.top;fly((px-tx)/s,(py-ty)/s,clampS(s*2.2),px,py,500);lastTap=0;return}
 lastTap=now;if(sel)close()}
addEventListener("keydown",e=>{
 if(document.activeElement===$("q"))return;const k=e.key,d=60;
 if(k==="ArrowDown"){ty-=d;apply()}if(k==="ArrowUp"){ty+=d;apply()}if(k==="ArrowLeft"){tx+=d;apply()}if(k==="ArrowRight"){tx-=d;apply()}
 const z=f=>{const ns=clampS(s*f);tx=W/2-(W/2-tx)/s*ns;ty=H/2-(H/2-ty)/s*ns;s=ns;apply()};if(k==="+"||k==="=")z(1.25);if(k==="-")z(1/1.25)});

/* ================= highlight ================= */
let mode="A",sel=null,introDone=false;
const edgeOk=e=>mode==="A"||e.t.has("S")||(mode==="M"?e.t.has("M"):e.t.has("L"));
function lineage(id){const ns=new Set([id]),es=new Set();
 const q=[id];while(q.length){const x=q.pop();(par[x]||[]).forEach(e=>{if(!edgeOk(e))return;es.add(e);if(!ns.has(e.a)){ns.add(e.a);q.push(e.a)}})}
 const d=[id],seen=new Set([id]);while(d.length){const x=d.pop();(chi[x]||[]).forEach(e=>{const okC=isSide(P[id])?e.t.has("S"):toC.has(e.b)&&!e.t.has("S");if(!okC||!edgeOk(e))return;es.add(e);ns.add(e.b);if(!seen.has(e.b)){seen.add(e.b);d.push(e.b)}})}
 return{ns,es}}
const elOf=id=>document.querySelector(`g[data-id="${id}"]`);
function paint(){
 sv.classList.remove("mM","mL");if(mode!=="A")sv.classList.add("m"+mode);
 document.querySelectorAll(".on").forEach(x=>x.classList.remove("on"));$("flow").innerHTML="";
 if(!sel||P[sel].k==="e"){sv.classList.remove("hl");$("ch").style.opacity="";return}
 const{ns,es}=lineage(sel);sv.classList.add("hl");
 ns.forEach(id=>{const n=elOf(id);n&&n.classList.add("on")});
 let f="";es.forEach(e=>{const p=$("e"+e.i);p&&p.classList.add("on");const a=$("a"+e.i);a&&a.classList.add("on");if(!RM)f+=`<path class="fl" d="${e.d}"/>`});$("flow").innerHTML=f;
 $("ch").style.opacity=ns.has("jezui")?1:.35}

/* ================= the sheet ================= */
const gen=n=>n.replace(/ia$/,"isë").replace(/a$/,"ës").replace(/e$/,"esë").replace(/([iu])$/,"$1t");
const kindTxt=p=>{if(p.k==="c")return["Krishti: pika përfundimtare e dy gjenealogjive","var(--gold)"];
 if(p.k==="e")return["Ngjarje e madhe e Shkrimit","var(--gold)"];
 if(p.k==="w")return[p.inMt?"Gratë që përmend Mattheu":"Nëna në linjën e Krishtit","var(--rose)"];
 if(p.k==="g")return["Te 1 Kronikave; Mattheu e kalon","var(--sb)"];
 if(p.k==="x")return[G[p.grp].t+" · "+link(G[p.grp].r).t,"#e0c58c"];
 if(p.k==="y")return[(p.pp?"Popull":"Pasardhës")+" i "+gen(P[p.root].n)+" · "+(p.ref?link(p.ref).t:""),"#cdb58a"];
 if(p.k==="m")return["Vetëm te Mattheu","var(--mt)"];
 if(p.k==="l")return["Vetëm te Llukai","var(--lk)"];
 const m=inM(p.id),l=inL(p.id);return[m&&l?"Te Mattheu dhe te Llukai":l?"Te Llukai dhe te Zanafilla":"Te Mattheu","var(--gold)"]};
const GN=["","Nga Abrahami te Davidi","Nga Davidi te shpërngulja","Nga shpërngulja te Krishti"];
function mark(text,words){let t=esc(text);words.filter(Boolean).forEach(w=>{const r=new RegExp("("+w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"\\p{L}*)","gu");t=t.replace(r,"<mark>$1</mark>")});return t}
const stem=n=>n.replace(/(ia|a|i|u|e)$/,"").slice(0,Math.max(3,n.length-2));
function lkVerse(v){let t=LKL.filter(x=>x[1]===v).map(x=>x[0]).join(", ");if(v===23)t="siç e pandehnin, i biri "+t;return t+(v===38?", i Perëndisë.":",")}
const cnt2=p=>{let n=0;const w=id=>(chi[id]||[]).forEach(e=>{if(e.t.has("S")){n++;w(e.b)}});w(p.id);return n};
const treeHTML=t=>`<ul>${t.map(o=>`<li class="${/^[a-zëç]/.test(o.n)?"pp":""}">${esc(o.n)}${o.c?`<span class="n">${cnt(o.c)}</span>`+treeHTML(o.c):""}</li>`).join("")}</ul>`;
const vlabel=vs=>vs.length>1?(vs[1]-vs[0]===1?vs[0]+"-"+vs[1]:vs.join(", ")):vs[0];
const dotc=e=>({tr:"var(--gold)",sm:"var(--mt)",sl:"var(--lk)",eg:"var(--sb)",ew:"var(--rose)",st:"#cdb58a",sr0:"#e0c58c",sup:"var(--gold)"}[e.c]);
const PASSAGE_SOURCE_LABEL={profecite:"Libri i Profecive",apostulli:"Apostulli",ungjilli:"Ungjilli"};
function fullPassages(p){
 const ids=CARD_PASSAGES[p.id]||[];
 if(!ids.length)return "";
 const html=ids.map(id=>{const r=PASSAGES[id];return '<article class="passage-reading"><h3>'+esc(r.label)+'</h3>'+r.blocks.map(text=>'<p>'+esc(text)+'</p>').join("")+'<small>'+esc(PASSAGE_SOURCE_LABEL[r.source])+' · '+esc(r.scope)+'</small></article>'}).join("");
 return '<details class="full passages"><summary>Lexime të plota të ruajtura ('+ids.length+')</summary>'+html+'</details>';
}
function fathersPanel(p){
 if(!PATA[p.id])return "";
 return '<details class="full"><summary>Shpjegimi i Etërve</summary>'+PATA[p.id].map(([title,body,url])=>'<h3>'+esc(title)+'</h3><p>'+esc(body)+'</p><div class="vr"><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">Lexo burimin</a></div>').join("")+'</details>';
}
function renderEvent(p){$("kd").innerHTML=`<i class="dot" style="background:var(--gold)"></i>Ngjarje e madhe e Shkrimit`;
 let h=`<div class="nm">${esc(p.n)}</div><p class="ds">${esc(p.d)}</p>`;
 (p.q||[]).filter(x=>x[0]).forEach(([t,src])=>h+=`<div class="q"><p>${esc(t)}</p><small>${esc(src)}</small></div>`);
 h+=fullPassages(p)+fathersPanel(p);
 const L=p.refs.map(link).filter(Boolean);h+=`<h3>Lexo në Bibël</h3><div class="vr">${L.map(l=>`<a href="${l.u}" target="_blank" rel="noopener noreferrer">${esc(l.t)}</a>`).join("")}</div>`;
 if(!(p.q||[]).length)h+=`<details class="full secondary"><summary>Burimi</summary><p class="note">Bibla «Së bashku» 2020 me DK.</p></details>`;
 if(!RM)h+=`<div class="nav"><button data-play="${p.eid}">Shiko përsëri</button></div>`;
 $("sc").innerHTML=`<div class="in">${h}</div>`;$("sc").scrollTop=0}
const PATRIARCH_RESURRECTION=["Shën Joan Gojarti, Homilia LXX mbi Mattheun 22:29–33","Gojarti shpjegon se përgjigjja e Krishtit kundër mohimit të ngjalljes mbështetet në fjalën e Perëndisë drejtuar Moisiut: Ai është Perëndia i Abrahamit, i Isaakut dhe i Jakovit. Kështu dëshmohet shpresa e ngjalljes së të vdekurve.","https://www.newadvent.org/fathers/200170.htm"];
const JACOB_LADDER=["Shën Augustini, Predikimi 72 mbi Joanin 1:48–51","Augustini lidh ëndrrën e Jakovit me fjalët e Krishtit për engjëjt që ngjiten e zbresin mbi Birin e njeriut. Në këtë lexim, shkalla drejton vëmendjen te Krishti, që bashkon qiellin me tokën.","https://www.newadvent.org/fathers/160372.htm"];
const PATA={
 abrahami:[PATRIARCH_RESURRECTION],
 isaaku:[PATRIARCH_RESURRECTION],
 jakovi:[PATRIARCH_RESURRECTION,JACOB_LADDER],
 ev_shkalla:[JACOB_LADDER],
 josifi:[["Eusebi i Qesarisë, Historia Kishtare I.7","Afrikani shpjegon dallimin mes prejardhjes natyrore dhe ligjore të Josifit, duke iu referuar ligjit të ngritjes së pasardhjes për vëllanë që vdiq pa fëmijë. Ky është shpjegim i transmetuar, jo formulë e vetë Ungjillit.","https://www.newadvent.org/fathers/250101.htm"],["Shën Joan Damaskini, Paraqitja e saktë e besimit orthodhoks IV.14","Damaskini e paraqet Josifin si të prejardhur nga shtëpia e Davidit dhe e dallon rolin e tij nga atësia sipas mishit e Krishtit.","https://www.newadvent.org/fathers/33044.htm"]],
 maria:[["Shën Joan Damaskini, Paraqitja e saktë e besimit orthodhoks IV.14","Damaskini e lidh Hyjlindësen me rrënjën e Davidit, sipas premtimeve të Perëndisë, dhe e shpjegon lindjen e Krishtit prej Virgjëreshës me veprimin e Shpirtit të Shenjtë.","https://www.newadvent.org/fathers/33044.htm"]],
 jakovi_m:[["Eusebi i Qesarisë, Historia Kishtare I.7","Afrikani propozon se Jakovi ishte ati natyror i Josifit, ndërsa Eli ati sipas ligjit.","https://www.newadvent.org/fathers/250101.htm"]],
 eli:[["Shën Augustini, Mbi pajtimin e ungjilltarëve II.3","Augustini e diskuton dallimin midis atësisë nga lindja dhe atësisë sipas ligjit. Në këtë mënyrë i lexon dy renditjet e emrave pa i bërë ato të njëjta.","https://www.newadvent.org/fathers/1602203.htm"]],
 ruthi:[["Shën Joan Gojarti, Homilia III mbi Mattheun, §§3,5","Gojarti e sheh largimin e Ruthit nga zakonet e popullit të saj dhe afrimin e saj me popullin e Perëndisë si shëmbëlltyrë të Kishës që afrohet te Krishti.","https://www.newadvent.org/fathers/200103.htm"]],
 tamara:[["Shën Joan Gojarti, Homilia III mbi Mattheun, §§3,5","Gojarti shpjegon se Krishti mori njerëzimin tonë pa u turpëruar nga dobësitë e paraardhësve, duke dëshmuar dashurinë e tij për njerëzit; prandaj historia e Tamarës nuk fshihet në gjenealogji.","https://www.newadvent.org/fathers/200103.htm"]],
 jezui:[["Shën Joan Damaskini, Paraqitja e saktë e besimit orthodhoks IV.14","Damaskini dallon lindjen e Krishtit prej Virgjëreshës sipas natyrës njerëzore nga ngjizja pa atë njerëzor, mbi ligjin e breznisë.","https://www.newadvent.org/fathers/33044.htm"]]
};
function render(p){
 if(p.k==="e")return renderEvent(p);
 const[kt,kc]=kindTxt(p);$("kd").innerHTML=`<i class="dot" style="background:${kc}"></i>${esc(kt)}`;
 let h=`<div class="nm">${esc(p.n)}</div>`;const ch=[];
 if(p.mt)ch.push(`<span class="chip m">Mattheu · ${GN[p.mt.g]}</span>`);
 if(p.lk)ch.push(`<span class="chip l">Llukai · brezi ${p.lk.no} nga Adami</span>`);
 if(p.ag){const[a,b,c]=p.ag;ch.push(`<span class="chip a">Zanafilla · ${c?a+" vjeç kur i lindi "+esc(c):a+" vjeç kur i lindën bijtë"}${b?" · jetoi "+b+" vjet":" · 365 vjet mbi tokë"}</span>`)}
 if(isSide(p)&&!p.pp){ch.push(`<span class="chip a">${p.u?"Lidhja me "+esc(gen(P[p.par].n).replace(/t$/,"n"))+" nuk thuhet":(p.f?"Bijë e ":"Bir i ")+esc(gen(P[p.par].n))}</span>`);const n=cnt2(p);if(n)ch.push(`<span class="chip a">${n} pasardhës në Shkrim</span>`)}
 if(ch.length)h+=`<div class="chips">${ch.join("")}</div>`;
 const dflt=p.k==="l"?`Përmendet vetëm në gjenealogjinë e Llukait (3:${p.lk.v}). Shkrimi nuk na thotë gjë tjetër për të.`:p.k==="m"?`Përmendet vetëm në gjenealogjinë e Mattheut (1:${(MVER[p.id]||[""])[0]}). Shkrimi nuk na thotë gjë tjetër për të.`:
  p.k==="x"?`${p.f?"E bija e":"Biri i"} ${gen(P[p.par].n)} sipas ${link(G[p.grp].r).t}.`:p.k==="y"&&p.u?`1 Kronikave 2:47 e jep te dega e Kalebit, por nuk thotë kujt i është bir. Prandaj fija e tij është me vija.`:p.k==="y"?(p.pp?`Popull që del prej ${gen(P[p.par].n)} sipas ${link(p.ref).t}.`:`${p.f?"E bija e":"Biri i"} ${gen(P[p.par].n)}, në degën e ${gen(P[p.root].n)} sipas ${link(p.ref).t}.`):"";
 h+=`<p class="ds">${esc(p.d||dflt)}</p>`;
 const st=stem(p.n.split(" ")[0]);
 if(MVER[p.id]){const vs=MVER[p.id];h+=`<div class="q m"><p>${vs.map(v=>mark(MV[v],p.id==="gruaja"?["gruaja e Uriut"]:[st])).join(" ")}</p><small>Mattheu 1:${vlabel(vs)}</small></div>`}
 if(p.k==="x"&&G[p.grp].p==="jakovi")h+=`<div class="q m"><p>${mark(MV[2],["vëllezërit e tij"])}</p><small>Mattheu 1:2</small></div>`;
 if(p.k==="x"&&p.n==="Zarai")h+=`<div class="q m"><p>${mark(MV[3],["Zarai"])}</p><small>Mattheu 1:3</small></div>`;
 if(p.k==="x"&&G[p.grp].p==="josia")h+=`<div class="q m"><p>${mark(MV[11],["vëllezërit e tij"])}</p><small>Mattheu 1:11</small></div>`;
 if(p.lk&&p.id!=="jezui")h+=`<div class="q l"><p>… ${mark(lkVerse(p.lk.v),[p.lk.gen])}</p><small>Llukai 3:${p.lk.v} · fragment</small></div>`;
 if(p.id==="jezui")h+=`<div class="q l"><p>… <mark>${esc(lkVerse(38))}</mark></p><small>Llukai 3:38 · fragment</small></div>`;
 if(p.k==="x"&&p.tree)h+=`<h3>Dega e plotë · ${esc(link(p.ref).t)}</h3><div class="tree">${treeHTML(p.tree)}</div>`;
 if(MVER[p.id]||p.lk){h+=`<details class="full"><summary>Lexo gjenealogjinë e plotë</summary>${MVER[p.id]?`<h3>Mattheu 1:1–17</h3><p>${Object.keys(MV).map(k=>esc(MV[k])).join(" ")}</p>`:""}${p.lk?`<h3>Llukai 3:23–4:1</h3><p>${esc(LK_READING)}</p>`:""}</details>`;}
 h+=fullPassages(p);
 h+=fathersPanel(p);
 const notes=[typeof p.note==="string"?p.note:"",p.k==="x"&&p===G[p.grp].items[0]&&G[p.grp].note?G[p.grp].note:""].filter(Boolean);
 let sourceDetails=notes.length?`<p class="note">${esc(notes.join(" "))}</p>`:"";
 if(p.alt&&p.alt.length)sourceDetails+=`<h3>Forma të tjera të emrit</h3><ul class="al">${p.alt.map(([a,b])=>`<li><b>${esc(b)}</b> · ${esc(a)}${/Zanafilla|Ruta|Kronikave/.test(a)&&!/Së bashku/.test(a)?" (Së bashku)":""}</li>`).join("")}</ul>`;
 if(p.app)sourceDetails+=`<p class="note">Apostulli i Fjalës së Shenjtë.</p>`;
 else if(p.sb||(isSide(p)&&!p.inMt))sourceDetails+=`<p class="note">Emri nga Bibla «Së bashku» 2020 me DK.</p>`;
 const refs=(p.g||[]).slice();if(p.k==="x"){refs.unshift(G[p.grp].r);if(p.ref)refs.push(p.ref)}if(p.k==="y"&&p.ref)refs.push(p.ref);
 if(MVER[p.id]){const vs=MVER[p.id];(vs.length>1&&vs[1]-vs[0]>1?vs.map(v=>[v]):[vs]).forEach(x=>refs.push("MAT 1:"+x[0]+(x.length>1?"-"+x[x.length-1]:"")))}
 if(p.lk&&p.lk.v)refs.push("LUK 3:"+p.lk.v);
 const L=[...new Set(refs)].map(link).filter(Boolean);
 if(L.length)h+=`<h3>Lexo në Bibël</h3><div class="vr">${L.map(l=>`<a href="${l.u}" target="_blank" rel="noopener noreferrer">${esc(l.t)}</a>`).join("")}</div>`;
 if(p.ag)sourceDetails+=`<p class="note">Moshat sipas tekstit hebraik të Zanafillës; Septuaginta jep shifra të tjera. Nuk janë datime historike të provuara.</p>`; if(sourceDetails)h+=`<details class="full secondary"><summary>Burimet</summary>${sourceDetails}</details>`;
 const nb=[];
 (par[p.id]||[]).filter(e=>(!e.t.has("W")||p.id==="jezui")&&edgeOk(e)).forEach(e=>nb.push(`<button data-go="${e.a}"><i style="background:${dotc(e)}"></i>↑ ${esc(P[e.a].n)}</button>`));
 (chi[p.id]||[]).filter(e=>edgeOk(e)&&(!e.t.has("W")||p.k==="w")).slice(0,24).forEach(e=>nb.push(`<button data-go="${e.b}"><i style="background:${dotc(e)}"></i>↓ ${esc(P[e.b].n)}</button>`));
 if(nb.length)h+=`<div class="nav">${nb.join("")}</div>`;
 if(["josifi","eli","jakovi_m","salatieli","zorobabeli","davidi","natani","solomoni","kainani2","arami","jorami","jehojakimi","ahazjahu","joashi","amacjahu","pedajahu","neriu","jezui","tamara","maria","gruaja"].includes(p.id))h+=`<div class="nav"><button data-info="1">Shpjegimi i dy gjenealogjive</button></div>`;
 $("sc").innerHTML=`<div class="in">${h}</div>`;$("sc").scrollTop=0}
function select(id,dur){const p=P[id];if(!p)return;sel=id;document.querySelectorAll(".sel").forEach(x=>x.classList.remove("sel"));const n=elOf(id);n&&n.classList.add("sel");
 render(p);$("sheet").classList.add("open");hashOn();paint();hideHint();requestAnimationFrame(()=>focusNode(p,dur));if(p.k==="e")setTimeout(()=>play(p.eid),(dur===0?0:dur||850)+50)}
let pushed=false;
const URA=window.FSUra||null;
function ngaUra(){if(URA)URA.hapur($("srch").classList.contains("open")||$("sheet").classList.contains("open"))}
function hashOn(){if(URA){ngaUra();return}try{if(!pushed&&location.hash!=="#karta"){location.hash="karta";pushed=true}}catch(e){}}
function hashOff(){if(URA)return;try{if(pushed&&location.hash==="#karta"){pushed=false;history.back()}}catch(e){}pushed=false}
addEventListener("hashchange",()=>{if(location.hash!=="#karta"&&pushed){pushed=false;if($("sheet").classList.contains("open"))close(true)}});
function close(fromBack){if(fromBack!==true)hashOff();sel=null;document.querySelectorAll(".sel").forEach(x=>x.classList.remove("sel"));$("sheet").classList.remove("open");$("sheet").classList.remove("plot");paint();ngaUra()}
$("bX").onclick=()=>close();
$("sc").addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(b){select(b.dataset.go);return}const pl=e.target.closest("[data-play]");if(pl){play(pl.dataset.play);return}if(e.target.closest("[data-info]"))info()});
function info(){sel=null;document.querySelectorAll(".sel").forEach(x=>x.classList.remove("sel"));paint();$("kd").innerHTML=`<i class="dot" style="background:var(--gold)"></i>Mattheu 1 dhe Llukai 3`;$("sc").innerHTML=`<div class="in">${$("infoT").innerHTML}</div>`;$("sc").scrollTop=0;$("sheet").classList.add("open");hashOn();hideHint()}
$("bI").onclick=info;$("bF").onclick=()=>{close();overview()};
{let y0=null;const hd=$("sheet").querySelector(".hd");hd.addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;y0=e.clientY;hd.setPointerCapture(e.pointerId)});hd.addEventListener("pointermove",e=>{if(y0===null)return;$("sheet").style.transition="none";$("sheet").style.transform=`translateY(${Math.max(0,e.clientY-y0)}px)`});const end=e=>{if(y0===null)return;const d=e.clientY-y0;y0=null;$("sheet").style.transition="";$("sheet").style.transform="";const S=$("sheet").classList;if(d<-24)S.add("plot");else if(d>70){if(S.contains("plot")&&d<H*.3)S.remove("plot");else close()}else if(Math.abs(d)<6&&W<900)S.toggle("plot")};hd.addEventListener("pointerup",end);hd.addEventListener("pointercancel",end)}
document.querySelectorAll(".seg button").forEach(b=>b.onclick=()=>{mode=b.dataset.m;document.querySelectorAll(".seg button").forEach(x=>x.setAttribute("aria-pressed",x===b));paint();if(sel)render(P[sel])});

/* ================= search ================= */
const norm=t=>t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const IDX=all.map(p=>({n:p.n,id:p.id,p,alt:(p.alt||[]).map(a=>a[1])}));
function openSearch(){$("srch").classList.add("open");results();ngaUra();setTimeout(()=>{$("q").focus();$("q").select()},30)}
function closeSearch(){$("srch").classList.remove("open");ngaUra()}
function results(){const q=norm($("q").value.trim());
 const L=IDX.filter(o=>q?(norm(o.n).includes(q)||o.alt.some(a=>norm(a).includes(q))):(o.p.k!=="y")).sort((a,b)=>{const r=o=>!q?0:norm(o.n)===q?0:norm(o.n).startsWith(q)?1:2;const kp=o=>"tmlcw".includes(o.p.k)?0:1;return r(a)-r(b)||kp(a)-kp(b)||a.p.r-b.p.r}).slice(0,160);
 $("res").innerHTML=L.map(o=>{const[kt,kc]=kindTxt(o.p);return`<button data-id="${o.id}"><i style="background:${kc}"></i><span>${esc(o.n)}</span><small>${esc(kt)}${o.p.lk?" · brezi "+o.p.lk.no:""}</small></button>`}).join("")||`<p class="note">Asnjë emër nuk përputhet.</p>`}
$("bS").onclick=openSearch;$("bQ").onclick=closeSearch;$("q").addEventListener("input",results);
$("res").addEventListener("click",e=>{const b=e.target.closest("[data-id]");if(b){closeSearch();select(b.dataset.id,1200)}});

let hinted=false;function hideHint(){if(hinted)return;hinted=true;$("hint").classList.add("off")}
// Kthimi: brenda aplikacionit del te Shkrimi i Shenjtë; «Mbrapa» e telefonit mbyll më parë çfarë është hapur.
const back=$("bBack");
if(URA){back.hidden=false;back.onclick=()=>URA.dil();
 URA.kthehu(()=>{if($("srch").classList.contains("open"))closeSearch();else if($("sheet").classList.contains("open"))close();else URA.dil()});
 const ruaj=()=>{if(introDone&&isFinite(s+tx+ty))URA.ruaj({mode,sel,c:[(W/2-tx)/s,(H/2-ty)/s,s],q:$("q").value})};
 addEventListener("pagehide",ruaj);setInterval(()=>{if(!document.hidden&&!pts.size&&!anim)ruaj()},1500)}
else try{const ref=document.referrer&&new URL(document.referrer);if(ref&&ref.origin===location.origin&&window.top===window&&history.length>1){back.hidden=false;back.onclick=()=>{if(location.hash==="#karta"){close();return}history.back()}}}catch(_){}
addEventListener("keydown",ev=>{if(ev.key==="Escape"){if($("srch").classList.contains("open"))closeSearch();else if($("sheet").classList.contains("open"))close();else if(URA)URA.dil()}});

/* ================= intro: the threads light up from Adam to Christ ================= */
function intro(d){
 resize();stage.classList.add("vis");
 if(d.mode){mode=d.mode;document.querySelectorAll(".seg button").forEach(x=>x.setAttribute("aria-pressed",x.dataset.m===mode))}
 overview(0);paint();introDone=true;
 if(d.q)$("q").value=d.q;if(d.c&&d.c.every(isFinite))setView(d.c[0],d.c[1],clampS(d.c[2]),W/2,H/2);
 if(d.sel&&P[d.sel])select(d.sel,0);else if(d.v){[s,tx,ty]=d.v;s=clampS(s);draw()}
}
new ResizeObserver(()=>{const ow=W,oh=H;const r=$("app").getBoundingClientRect();if(Math.abs(r.width-ow)<1&&Math.abs(r.height-oh)<1)return;resize();if(!ow)return;if(Math.abs(W-ow)<1&&Math.abs(H-oh)<180){draw();return}const cx=(ow/2-tx)/s,cy=(oh/2-ty)/s;s=clampS(s);tx=W/2-cx*s;ty=H/2-cy*s;draw()}).observe($("app"));
const boot=d=>{d=d||{};const f=document.fonts?Promise.all([document.fonts.load('600 24px "Cormorant Garamond"'),document.fonts.load('italic 600 21px "Cormorant Garamond"'),document.fonts.load('500 16px Manrope'),document.fonts.load('600 18px Manrope')]):Promise.resolve();Promise.race([f,new Promise(r=>setTimeout(r,2500))]).catch(()=>{}).then(()=>{intro(d);if(URA)URA.gati()})};
boot(URA&&URA.lexo()||{});
}
