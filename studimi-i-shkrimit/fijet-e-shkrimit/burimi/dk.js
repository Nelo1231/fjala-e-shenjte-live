// Vetëm proza redaksionale është rishikuar; citimet janë të paprekura.
const DKLINKS = [
  {
    "k": "p",
    "ti": "I drejti që e përqeshin",
    "o": [
      "WIS",
      "2:18",
      null,
      "Të pabesët thonë për të drejtin: nëse ai është vërtet bir i Perëndisë, Perëndia do ta ndihmojë dhe do ta shpëtojë nga duart e armiqve."
    ],
    "n": [
      "MAT",
      "27:43",
      null,
      "Pranë kryqit kryepriftërinjtë thonë: pati besim te Perëndia, le ta shpëtojë tani, nëse e do, sepse tha: jam Biri i Perëndisë."
    ],
    "x": "Etërit e Kishës e lexojnë Urtësinë 2:12-20 si profeci të mundimeve të Krishtit."
  },
  {
    "k": "j",
    "ti": "Nga smira e djallit hyri vdekja",
    "o": [
      "WIS",
      "2:24",
      null,
      "Me smirën e djallit vdekja hyri në botë, dhe e provojnë ata që i përkasin atij."
    ],
    "n": [
      "ROM",
      "5:12",
      "Prandaj sikurse me anë të një njeriu hyri mëkati në botë, edhe me anë të mëkatit vdekja, edhe kështu shkoi vdekja mbi të gjithë njerëzit, sepse që të gjithë mëkatuan."
    ]
  },
  {
    "k": "j",
    "ti": "Si arin në furrë",
    "o": [
      "WIS",
      "3:5-6",
      "Se Perëndia i provoi dhe dolën të denjë për të. Si arin në furrë i sprovoi dhe i pranoi si fli shkrumbimi."
    ],
    "n": [
      "1PE",
      "1:6-7",
      null,
      "Petro shkruan se besimi i provuar në vuajtje është më i çmuar se ari që provohet në zjarr."
    ]
  },
  {
    "k": "j",
    "ti": "Armatura e drejtësisë",
    "o": [
      "WIS",
      "5:17-18",
      "Zellin do ta ngjeshë si armë dhe gjithë krijesën do ta armatosë që të mbrohet nga armiqtë. Do të veshë parzmore drejtësie dhe do të vërë në kokë si përkrenare drejtësinë e paanshme."
    ],
    "n": [
      "1TH",
      "5:8",
      "Por ne, pasi jemi të ditës, le të përmbajmë veten, duke veshur parzmoren e besimit e të dashurisë, edhe për përkrenare shpresën e shpëtimit."
    ],
    "x": "E njëjta pamje kthehet te Efesianëve 6:13-17."
  },
  {
    "k": "j",
    "ti": "Pasqyra e dritës së përjetshme",
    "o": [
      "WIS",
      "7:26",
      null,
      "Urtia është shkëlqimi i dritës së përjetshme, pasqyrë e pastër e veprimit të Perëndisë dhe shëmbëlltyrë e mirësisë së tij."
    ],
    "n": [
      "HEB",
      "1:3",
      null,
      "Hebrenjve e quan Birin shkëlqimin e lavdisë së Atit dhe vulën e qenies së tij."
    ],
    "x": "Etërit, si Shën Athanasi, i lexojnë këto fjalë për Fjalën, Birin e Perëndisë."
  },
  {
    "k": "j",
    "ti": "Trupi si tendë prej dheu",
    "o": [
      "WIS",
      "9:15",
      null,
      "Trupi që prishet e rëndon shpirtin, dhe tenda prej dheu e ngarkon mendjen që mendon shumë."
    ],
    "n": [
      "2CO",
      "5:1-4",
      null,
      "Pavli shkruan se kur të shembet tenda jonë tokësore, kemi një banesë nga Perëndia në qiej; në këtë tendë rënkojmë të rënduar."
    ]
  },
  {
    "k": "j",
    "ti": "Krijuesi njihet nga krijesat",
    "o": [
      "WIS",
      "13:5",
      null,
      "Nga madhështia dhe bukuria e krijesave, sipas krahasimit, njihet Krijuesi i tyre."
    ],
    "n": [
      "ROM",
      "1:20",
      "Sepse qëkurse u bë bota, të padukshmet e tij, fuqia e tij e përjetshme edhe hyjnia, duken qartë, duke u marrë me mend me anë të atyre që janë bërë, kaq sa ata të mos kenë se ç'të thonë."
    ]
  },
  {
    "k": "j",
    "ti": "Buka e engjëjve",
    "o": [
      "WIS",
      "16:20",
      null,
      "Popullin tënd e ushqeve me ushqimin e engjëjve dhe i dërgove nga qielli bukë të gatshme, me çdo shije."
    ],
    "n": [
      "JHN",
      "6:31",
      "Etërit tanë hëngrën mannën në shkretëtirë, siç është shkruar: «Bukë nga qielli u dha atyre të hanë.»"
    ]
  },
  {
    "k": "j",
    "ti": "Fjala e plotfuqishme zbriti nga qielli",
    "o": [
      "WIS",
      "18:14-15",
      null,
      "Kur qetësia e thellë mbulonte gjithçka dhe nata ishte në mes të rrugës, Fjala jote e plotfuqishme u hodh nga qielli, nga froni mbretëror."
    ],
    "n": [
      "JHN",
      "1:14",
      "Edhe Fjala u bë mish, edhe banoi ndër ne, dhe pamë lavdinë e tij, lavdi si të vetëmlinduri prej Atit, plot me hir e me të vërtetë."
    ],
    "x": "Kisha i këndon këto vargje në kohën e Krishtlindjes."
  },
  {
    "k": "j",
    "ti": "Urtia shpëtoi Noeun",
    "o": [
      "GEN",
      "7:1",
      null,
      "Zoti i thotë Noeut të hyjë në arkë me gjithë shtëpinë e tij, sepse e pa të drejtë."
    ],
    "n": [
      "WIS",
      "10:4",
      null,
      "Kur toka u përmbyt, urtia e shpëtoi sërish duke e drejtuar të drejtin mbi një dru të përçmuar."
    ]
  },
  {
    "k": "j",
    "ti": "Uji nga shkëmbi",
    "o": [
      "EXO",
      "17:6",
      null,
      "Moisiu godet shkëmbin në Horeb dhe prej tij del ujë që të pijë populli."
    ],
    "n": [
      "WIS",
      "11:4",
      null,
      "Kur patën etje të thirrën ty, dhe u dha ujë nga shkëmbi i thepisur, shuarje e etjes nga guri i fortë."
    ]
  },
  {
    "k": "c",
    "ti": "Tobia citon Amosin",
    "o": [
      "AMO",
      "8:10",
      null,
      "Zoti thotë: do t'i kthej festat tuaja në zi dhe këngët tuaja në vajtim."
    ],
    "n": [
      "TOB",
      "2:6",
      null,
      "Tobia kujton fjalën e profetit Amos: festat tuaja do të kthehen në zi dhe gjithë këngët tuaja në vajtim, dhe qau."
    ]
  },
  {
    "k": "j",
    "ti": "Atë që urren ti",
    "o": [
      "TOB",
      "4:15",
      null,
      "Tobia i thotë të birit: atë që urren ti, mos ia bëj askujt."
    ],
    "n": [
      "MAT",
      "7:12",
      null,
      "Jisui thotë: gjithçka që doni t'ju bëjnë njerëzit, bëjuani edhe ju atyre; ky është ligji dhe profetët."
    ]
  },
  {
    "k": "j",
    "ti": "Engjëlli që çon lutjet",
    "o": [
      "TOB",
      "12:12",
      null,
      "Engjëlli Rafael i thotë Tobisë se ai e çoi kujtimin e lutjes së tyre përpara lavdisë së Zotit."
    ],
    "n": [
      "REV",
      "8:3-4",
      null,
      "Një engjëll me temjanicë të artë qëndron para altarit, dhe tymi i temjanit ngjitet me lutjet e shenjtorëve përpara Perëndisë."
    ]
  },
  {
    "k": "j",
    "ti": "Shtatë engjëjt",
    "o": [
      "TOB",
      "12:15",
      null,
      "Unë jam Rafaeli, një nga shtatë engjëjt e shenjtë që qëndrojnë dhe hyjnë përpara lavdisë së Zotit."
    ],
    "n": [
      "REV",
      "8:2",
      null,
      "Joani sheh shtatë engjëjt që qëndrojnë përpara Perëndisë, dhe atyre u jepen shtatë boritë."
    ]
  },
  {
    "k": "j",
    "ti": "Jerusalemi prej gurësh të çmuar",
    "o": [
      "TOB",
      "13:16-17",
      null,
      "Tobia këndon se portat e Jerusalemit do të ndërtohen me safir e smerald, dhe muret me gurë të çmuar."
    ],
    "n": [
      "REV",
      "21:18-21",
      null,
      "Muri i Jerusalemit të ri është prej diaspri, themelet zbukuruar me çdo gur të çmuar, dhe portat janë margaritarë."
    ]
  },
  {
    "k": "j",
    "ti": "Zjarri dhe krimbi",
    "o": [
      "ISA",
      "66:24",
      null,
      "Krimbi i tyre nuk do të vdesë dhe zjarri i tyre nuk do të shuhet."
    ],
    "n": [
      "JDT",
      "16:17",
      null,
      "Judita këndon se Zoti do t'i ndëshkojë kombet që ngrihen kundër popullit të tij: do të vërë zjarr e krimba në mishin e tyre."
    ],
    "x": "E njëjta pamje kthehet te Marku 9:48."
  },
  {
    "k": "j",
    "ti": "Fale të afërmin",
    "o": [
      "SIR",
      "28:2",
      null,
      "Fale të afërmin për të keqen që të ka bërë, dhe atëherë, kur të lutesh, do të të falen mëkatet."
    ],
    "n": [
      "MAT",
      "6:14",
      null,
      "Jisui thotë: në ua falshi njerëzve fajet e tyre, edhe Ati juaj qiellor do t'jua falë juve."
    ]
  },
  {
    "k": "j",
    "ti": "Mos e shumëfisho fjalën në lutje",
    "o": [
      "SIR",
      "7:14",
      null,
      "Mos fol shumë në kuvendin e pleqve dhe mos i përsërit fjalët kur lutesh."
    ],
    "n": [
      "MAT",
      "6:7",
      null,
      "Jisui thotë: kur luteni, mos thoni fjalë të kota si paganët, që mendojnë se do të dëgjohen për shumë fjalë."
    ]
  },
  {
    "k": "j",
    "ti": "I pasuri që mendon për nesër",
    "o": [
      "SIR",
      "11:18-19",
      null,
      "Dikush pasurohet me kursim dhe thotë: tani do të prehem e do të ha nga të mirat e mia, por nuk e di se kur do t'i lërë të tjerëve."
    ],
    "n": [
      "LUK",
      "12:19-20",
      null,
      "Në shëmbëlltyrë i pasuri thotë: prehu, ha, pi e gëzohu; por Perëndia i thotë: i marrë, këtë natë do të ta kërkojnë shpirtin."
    ]
  },
  {
    "k": "j",
    "ti": "Thesari i lëmoshës",
    "o": [
      "SIR",
      "29:11",
      null,
      "Vendose thesarin tënd sipas urdhërimeve të të Tejlartit, dhe do të të sjellë më shumë dobi se ari."
    ],
    "n": [
      "MAT",
      "6:20",
      null,
      "Jisui thotë: mblidhni thesare në qiell, ku as tenja as ndryshku nuk i prish."
    ]
  },
  {
    "k": "j",
    "ti": "Ejani nën zgjedhën e urtisë",
    "o": [
      "SIR",
      "51:26-27",
      null,
      "Vëreni qafën nën zgjedhën e saj dhe le ta pranojë shpirti juaj mësimin; shihni me sytë tuaj se u lodha pak dhe gjeta prehje të madhe."
    ],
    "n": [
      "MAT",
      "11:28-29",
      "Ejani tek unë gjithë sa jeni të lodhur e të ngarkuar, edhe unë do t'ju preh ju. Ngrini zgjedhën time mbi veten tuaj, edhe mësoni prej meje, se jam i butë dhe i përulur në zemër. Edhe do të gjeni prehje në shpirtrat tuaj."
    ]
  },
  {
    "k": "j",
    "ti": "I shpejtë për të dëgjuar",
    "o": [
      "SIR",
      "5:11",
      null,
      "Ji i shpejtë për të dëgjuar dhe përgjigju me durim."
    ],
    "n": [
      "JAS",
      "1:19",
      "Vëllezër, çdo njeri le të jetë i shpejtë në të dëgjuar, i ngadaltë në të folur, i ngadaltë në zemërim."
    ]
  },
  {
    "k": "j",
    "ti": "Mos thuaj se Zoti më tundon",
    "o": [
      "SIR",
      "15:11-12",
      null,
      "Mos thuaj: për shkak të Zotit u largova; sepse ai nuk bën atë që urren."
    ],
    "n": [
      "JAS",
      "1:13",
      null,
      "Jakovi shkruan: askush të mos thotë kur tundohet se tundohet nga Perëndia, sepse Perëndia nuk tundon askënd."
    ]
  },
  {
    "k": "j",
    "ti": "Ilia që kthen zemrat",
    "o": [
      "MAL",
      "4:5-6",
      null,
      "Zoti premton të dërgojë profetin Ilia, që t'i pajtojë etërit me fëmijët."
    ],
    "n": [
      "SIR",
      "48:10",
      null,
      "Siraku këndon për Ilian, që është shkruar të vijë në kohën e caktuar për të kthyer zemrën e atit te biri."
    ]
  },
  {
    "k": "j",
    "ti": "Me frymë e fuqi të Ilias",
    "o": [
      "SIR",
      "48:10",
      null,
      "Ilia do të vijë për të kthyer zemrën e atit te biri dhe për të rindërtuar fiset e Jakovit."
    ],
    "n": [
      "LUK",
      "1:17",
      "Edhe ai do të vijë përpara atij me frymë e me fuqi të Ilias, për të kthyer zemrat e etërve mbi bijtë, edhe të pabindurit në urtësinë e të drejtëve, për t'i bërë gati Zotit një popull të përgatitur."
    ]
  },
  {
    "k": "j",
    "ti": "Ilia në qerre zjarri",
    "o": [
      "2KI",
      "2:11",
      null,
      "Ilia ngrihet në qiell me një qerre zjarri dhe me kuaj zjarri."
    ],
    "n": [
      "SIR",
      "48:9",
      null,
      "Siraku i drejtohet Ilias: ti u rrëmbeve në një shakullinë zjarri, në një qerre me kuaj të zjarrtë."
    ]
  },
  {
    "k": "j",
    "ti": "Enohu u pëlqeu Zotit",
    "o": [
      "GEN",
      "5:24",
      null,
      "Enohu eci me Perëndinë dhe nuk u gjet më, sepse Perëndia e mori."
    ],
    "n": [
      "SIR",
      "44:16",
      null,
      "Enohu i pëlqeu Zotit dhe u shpërngul, shembull pendimi për breznitë."
    ]
  },
  {
    "k": "j",
    "ti": "Abrahami, ati i shumë kombeve",
    "o": [
      "GEN",
      "22:16-18",
      null,
      "Zoti betohet se do ta bekojë Abrahamin dhe në farën e tij do të bekohen të gjitha kombet."
    ],
    "n": [
      "SIR",
      "44:19-21",
      null,
      "Abrahami, ati i madh i shumë kombeve, u gjet besnik në provë, dhe Zoti i premtoi me betim se kombet do të bekohen në farën e tij."
    ]
  },
  {
    "k": "j",
    "ti": "Urtia para shekujve",
    "o": [
      "PRO",
      "8:22-23",
      "Zoti më bëri të jem fillimi i udhës së tij, pikënisjen e veprave të tij, që në fillim. Qëmoti kam qenë caktuar, që në krye të herës, para se toka të zinte fill."
    ],
    "n": [
      "SIR",
      "24:9",
      null,
      "Urtia thotë: para shekujve, që në fillim, ai më krijoi, dhe deri në shekujt e shekujve nuk do të mbaroj."
    ]
  },
  {
    "k": "j",
    "ti": "Urtia që ngrihet në tendë",
    "o": [
      "SIR",
      "24:8",
      null,
      "Krijuesi i gjithçkaje i tha Urtisë të ngrejë tendën e saj te Jakovi dhe të trashëgojë Izraelin."
    ],
    "n": [
      "JHN",
      "1:14",
      "Edhe Fjala u bë mish, edhe banoi ndër ne, dhe pamë lavdinë e tij, lavdi si të vetëmlinduri prej Atit, plot me hir e me të vërtetë."
    ],
    "x": "Folja greke «banoi» te Joani do të thotë «ngriti tendën», si te Siraku."
  },
  {
    "k": "p",
    "ti": "U duk mbi dhé dhe jetoi me njerëzit",
    "o": [
      "BAR",
      "3:37-38",
      null,
      "Ai gjeti gjithë udhën e diturisë dhe ia dha Jakovit; pas kësaj u duk mbi dhé dhe jetoi me njerëzit."
    ],
    "n": [
      "JHN",
      "1:14",
      "Edhe Fjala u bë mish, edhe banoi ndër ne, dhe pamë lavdinë e tij, lavdi si të vetëmlinduri prej Atit, plot me hir e me të vërtetë."
    ],
    "x": "Shumë Etër, si Shën Kirili i Jerusalemit, e lexojnë Barukun 3:38 si profeci të Mishërimit."
  },
  {
    "k": "j",
    "ti": "Kush u ngjit në qiell",
    "o": [
      "BAR",
      "3:29-30",
      null,
      "Kush u ngjit në qiell dhe e mori urtinë e e zbriti nga retë? Kush e kaloi detin dhe e gjeti?"
    ],
    "n": [
      "ROM",
      "10:6",
      "Po drejtësia që është prej besimit thotë kështu: «Mos thuaj në zemrën tënde: Kush do të ngjitet në qiell?» domethënë, që të zbresë Krishtin."
    ],
    "x": "E njëjta pyetje gjendet te Ligji i Përtërirë 30:12-13."
  },
  {
    "k": "j",
    "ti": "U flijuan demonëve",
    "o": [
      "BAR",
      "4:7",
      null,
      "E zemëruat Krijuesin tuaj duke u flijuar demonëve dhe jo Perëndisë."
    ],
    "n": [
      "1CO",
      "10:20",
      null,
      "Pavli shkruan se ato që flijojnë paganët, ua flijojnë demonëve dhe jo Perëndisë."
    ]
  },
  {
    "k": "j",
    "ti": "Idhujt prej druri e ari",
    "o": [
      "JER",
      "10:3-5",
      null,
      "Idhujt e kombeve janë dru i prerë në pyll, i zbukuruar me argjend e ar; si dordolec në arë, nuk flasin dhe duhet t'i mbartin."
    ],
    "n": [
      "LJE",
      "1:8-16",
      null,
      "Letra e Jeremisë përshkruan idhujt e Babilonisë, të veshur me ar e argjend, që nuk mund ta shpëtojnë veten as nga ndryshku as nga hajdutët."
    ]
  },
  {
    "k": "j",
    "ti": "Neveria e shkretimit",
    "o": [
      "DAN",
      "11:31",
      null,
      "Danieli parasheh një mbret që do të ndotë shenjtëroren dhe do të vërë neverinë që shkreton."
    ],
    "n": [
      "1MA",
      "1:54",
      null,
      "Antioku ngre mbi altarin e flive neverinë e shkretimit, dhe nëpër qytetet e Judës ndërtohen altarë idhujsh."
    ]
  },
  {
    "k": "j",
    "ti": "Neveria në vendin e shenjtë",
    "o": [
      "1MA",
      "1:54",
      null,
      "Mbi altarin e tempullit ngrihet neveria e shkretimit."
    ],
    "n": [
      "MAT",
      "24:15",
      "Kur të shihni, pra, «neverinë e shkretimit», që është thënë nga profeti Daniel, duke ndenjur në vend të shenjtë, ai që lexon le ta kuptojë."
    ]
  },
  {
    "k": "j",
    "ti": "E kremtja e kushtimit",
    "o": [
      "1MA",
      "4:59",
      null,
      "Juda dhe vëllezërit vendosin që dita e kushtimit të altarit të kremtohet çdo vit me gëzim, tetë ditë."
    ],
    "n": [
      "JHN",
      "10:22",
      "Edhe u bë e kremtja e shenjtërimit të tempullit në Jerusalem, edhe ishte dimër."
    ],
    "x": "Kjo e kremte, Hanukah, lindi pas pastrimit të tempullit nga Makabenjtë."
  },
  {
    "k": "j",
    "ti": "Abrahami u gjet besnik në provë",
    "o": [
      "GEN",
      "22:1-2",
      null,
      "Perëndia e vë në provë Abrahamin dhe i kërkon të flijojë Isaakun."
    ],
    "n": [
      "1MA",
      "2:52",
      null,
      "Matatia u kujton bijve: a nuk u gjet Abrahami besnik në provë, dhe iu numërua për drejtësi?"
    ]
  },
  {
    "k": "j",
    "ti": "Danieli nga goja e luanëve",
    "o": [
      "DAN",
      "6:22",
      null,
      "Danieli thotë se Perëndia dërgoi engjëllin e tij dhe ua mbylli gojën luanëve."
    ],
    "n": [
      "1MA",
      "2:60",
      null,
      "Matatia kujton se Danieli, për shkak të pafajësisë, u shpëtua nga goja e luanëve."
    ]
  },
  {
    "k": "j",
    "ti": "Gratë morën të vdekurit të ngjallur",
    "o": [
      "2MA",
      "7:9",
      null,
      "I dyti nga shtatë vëllezërit i thotë mbretit: Mbreti i botës do të na ngjallë për jetë të përjetshme, ne që vdesim për ligjet e tij."
    ],
    "n": [
      "HEB",
      "11:35",
      "Gra morën të vdekurit e tyre të ngjallur; edhe të tjerë u munduan, sepse nuk pranuan shpëtimin, që të fitonin një ngjallje më të mirë."
    ],
    "x": "Etërit e lidhin Hebrenjve 11:35 me Eleazarin dhe shtatë vëllezërit Makabenj, që Kisha i kujton më 1 gusht."
  },
  {
    "k": "j",
    "ti": "Krijimi nga asgjëja",
    "o": [
      "2MA",
      "7:28",
      null,
      "Nëna i thotë birit: shiko qiellin e tokën dhe dije se Perëndia i bëri prej asgjëje."
    ],
    "n": [
      "HEB",
      "11:3",
      null,
      "Me besim kuptojmë se bota u krijua me fjalën e Perëndisë, që të dukshmet të dalin nga të padukshmet."
    ]
  },
  {
    "k": "j",
    "ti": "Arka e besëlidhjes e fshehur",
    "o": [
      "2MA",
      "2:4-5",
      null,
      "Jeremia fsheh Tendën, arkën dhe altarin e temjanit në një shpellë në malin ku Moisiu pa trashëgiminë e Perëndisë."
    ],
    "n": [
      "REV",
      "11:19",
      null,
      "Tempulli i Perëndisë në qiell hapet dhe në të duket arka e besëlidhjes së tij."
    ]
  },
  {
    "k": "j",
    "ti": "Profeti që lutet për popullin",
    "o": [
      "2MA",
      "15:14",
      null,
      "Juda sheh në ëndërr Jeremian, «mikun e vëllezërve, që lutet shumë për popullin dhe për qytetin e shenjtë»."
    ],
    "n": [
      "REV",
      "5:8",
      null,
      "Pleqtë mbajnë kupa të arta plot me temjan, që janë lutjet e shenjtorëve."
    ],
    "x": "Kisha e lexon si dëshmi se shenjtorët luten për të gjallët."
  },
  {
    "k": "j",
    "ti": "Lutja për të fjeturit",
    "o": [
      "2MA",
      "12:44-45",
      null,
      "Juda bën lutje dhe dërgon fli për të rënët, sepse shpresonte në ngjalljen e tyre: mendim i shenjtë e i devotshëm."
    ],
    "n": [
      "2TI",
      "1:16-18",
      null,
      "Pavli lutet që Zoti t'i japë Onesiforit mëshirë në atë ditë."
    ],
    "x": "Kisha Ortodokse e sjell Makabenjtë 12 si rrënjë të lutjes për të fjeturit."
  },
  {
    "k": "j",
    "ti": "Engjëjt në furrë dhe te luanët",
    "o": [
      "DAN",
      "3:25",
      null,
      "Mbreti sheh në furrë katër burra që ecin të lirë, dhe i katërti i ngjan një biri të perëndive."
    ],
    "n": [
      "3MA",
      "6:6-7",
      null,
      "Eleazari në lutje kujton tre djemtë që Perëndia i shpëtoi nga furra me vesë, dhe Danielin që e nxori nga gropa e luanëve."
    ]
  },
  {
    "k": "j",
    "ti": "Gjaku i dëshmorëve si shlyerje",
    "o": [
      "4MA",
      "17:21-22",
      null,
      "Dëshmorët u bënë si një shpërblim për mëkatin e kombit, dhe me gjakun e tyre e me vdekjen e tyre si flijim shlyerjeje, Perëndia e shpëtoi Izraelin."
    ],
    "n": [
      "ROM",
      "3:25",
      null,
      "Pavli shkruan se Perëndia e vuri Krishtin si shlyerje me anë të besimit, në gjakun e tij."
    ],
    "x": "Fjala greke «hilastērion» del në të dy vargjet."
  },
  {
    "k": "j",
    "ti": "Manasi u përul",
    "o": [
      "2CH",
      "33:12-13",
      null,
      "Në shtrëngim Manasi iu lut Zotit dhe u përul shumë, dhe Zoti e dëgjoi dhe e ktheu në Jerusalem."
    ],
    "n": [
      "MAN",
      "1:12-13",
      null,
      "Manasi rrëfen: kam mëkatuar, o Zot, kam mëkatuar dhe i njoh paudhësitë e mia; të lutem, më fal, o Zot, më fal."
    ],
    "x": "Kisha e këndon këtë lutje në Pasdarkën e Madhe."
  },
  {
    "k": "j",
    "ti": "Davidi dhe Goliathi",
    "o": [
      "1SA",
      "17:50-51",
      null,
      "Davidi e mund filistinin me hobe e me gur, i merr shpatën dhe ia pret kokën."
    ],
    "n": [
      "PS2",
      "1:5",
      "Dhe unë ia rrëmbeva shpatën atij, ia preva kokën atij dhe e hoqa turpin nga bijtë e Izraelit."
    ]
  },
  {
    "k": "j",
    "ti": "Djali i vogël që u vajos",
    "o": [
      "1SA",
      "16:11-13",
      null,
      "Samueli vajos Davidin, më të voglin e bijve të Jeseut, që kulloste delet."
    ],
    "n": [
      "PS2",
      "1:1-2",
      "I vogël isha ndër vëllezërit e mi dhe më i riu në shtëpinë e atit tim; kullotja delet e atit tim. … Ai dërgoi engjëllin e tij dhe më mori nga delet e atit tim, dhe më leu me vajin e mirosjes së tij."
    ]
  },
  {
    "k": "j",
    "ti": "Bekoni Zotin, të gjitha veprat",
    "o": [
      "PSA",
      "148:1-2",
      "Lavdërojeni Zotin prej qiejve, lavdërojeni atë në më të lartat. Lavdërojeni atë, gjithë engjëjt e tij; lavdërojeni atë, gjithë fuqitë e tij."
    ],
    "n": [
      "S3Y",
      "1:35-36",
      null,
      "Tre djemtë në furrë këndojnë: bekoni Zotin, të gjitha veprat e Zotit; lëvdojeni dhe lartësojeni në shekuj."
    ],
    "x": "Kisha e këndon Këngën e tre djemve si Oden e Tetë të kanonit në Mëngjesore."
  },
  {
    "k": "j",
    "ti": "Furra e ndezur",
    "o": [
      "DAN",
      "3:23",
      null,
      "Tre djemtë, Shadraku, Meshaku dhe Abednego, bien të lidhur në mes të furrës së ndezur."
    ],
    "n": [
      "S3Y",
      "1:1-2",
      null,
      "Në mes të flakës Azaria ngrihet, hap gojën dhe lutet duke rrëfyer."
    ]
  },
  {
    "k": "j",
    "ti": "Dy dëshmitarët e rremë",
    "o": [
      "DEU",
      "19:15-19",
      null,
      "Një çështje vendoset me fjalën e dy a tre dëshmitarëve, dhe dëshmitari i rremë merr dënimin që donte për tjetrin."
    ],
    "n": [
      "SUS",
      "1:61-62",
      null,
      "Pasi Danieli i zbulon pleqtë si dëshmitarë të rremë, kuvendi i dënon sipas ligjit të Moisiut, dhe gjaku i pafajshëm shpëtohet."
    ]
  },
  {
    "k": "j",
    "ti": "Idhulli që nuk ha",
    "o": [
      "ISA",
      "44:17-20",
      null,
      "Isaia përqesh atë që gdhend një idhull nga i njëjti dru me të cilin ngroh bukën, dhe i falet."
    ],
    "n": [
      "BEL",
      "1:7",
      null,
      "Danieli i thotë mbretit: ky Bel nga brenda është baltë e nga jashtë bronz, dhe kurrë nuk ka ngrënë e pirë."
    ]
  },
  {
    "k": "j",
    "ti": "Lutja e Mardokeut",
    "o": [
      "EST",
      "4:17",
      null,
      "Mardokeu shkon e bën gjithçka që i porositi Estera."
    ],
    "n": [
      "ADE",
      "13:9",
      null,
      "Mardokeu i lutet Zotit: o Zot, Mbret i plotfuqishëm, gjithçka është nën pushtetin tënd."
    ]
  },
  {
    "k": "j",
    "ti": "Pashka e Josias",
    "o": [
      "2CH",
      "35:1",
      null,
      "Josia kremton Pashkën e Zotit në Jerusalem, në ditën e katërmbëdhjetë të muajit të parë."
    ],
    "n": [
      "1ES",
      "1:1",
      null,
      "1 Ezra e nis rrëfimin me Pashkën që Josia kremtoi në Jerusalem."
    ]
  },
  {
    "k": "j",
    "ti": "Simeoni dhe shpata",
    "o": [
      "GEN",
      "34:25",
      null,
      "Simeoni dhe Levi marrin shpatat dhe hakmerren për motrën e tyre Dinën."
    ],
    "n": [
      "JDT",
      "9:2",
      null,
      "Judita lutet: o Zot, Perëndi i atit tim Simeon, që i dhe shpatën në dorë."
    ]
  }
];
