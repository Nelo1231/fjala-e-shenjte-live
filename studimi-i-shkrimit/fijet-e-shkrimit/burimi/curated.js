// Vetëm proza redaksionale është rishikuar; citimet janë të paprekura.
const LINKS = [
  {
    "k": "p",
    "ti": "Pasardhësi i gruas",
    "echo": 1,
    "o": [
      "GEN",
      "3:15",
      null,
      "Perëndia i thotë gjarprit se pasardhësi i gruas do t'ia shtypë kokën, ndërsa ai do t'i plagosë thembrën."
    ],
    "n": [
      "ROM",
      "16:20",
      null,
      "Pavli premton se Perëndia i paqes së shpejti do ta shtypë Satanin nën këmbët e besimtarëve."
    ],
    "x": "Etërit e quajnë këtë varg «Ungjilli i parë». Pavli nuk e citon, por fjalët e tij e kujtojnë qartë."
  },
  {
    "k": "c",
    "ti": "Adami i parë dhe i fundit",
    "o": [
      "GEN",
      "2:7",
      null,
      "Perëndia i fryn njeriut të formuar prej dheu frymën e jetës dhe ai bëhet qenie e gjallë."
    ],
    "n": [
      "1CO",
      "15:45",
      "Kështu edhe është shkruar: Njeriu i parë, Adami, «u bë shpirt i gjallë»; Adami i fundit, shpirt jetëdhënës."
    ]
  },
  {
    "k": "c",
    "ti": "Një mish",
    "o": [
      "GEN",
      "2:24",
      null,
      "Burri lë atin dhe nënën, bashkohet me gruan e tij dhe të dy bëhen një mish."
    ],
    "n": [
      "MAT",
      "19:5",
      "«Për këtë punë njeriu do të lërë të atin e të ëmën, edhe do të ngjitet pas gruas së tij, edhe të dy do të jenë një mish.»"
    ]
  },
  {
    "k": "t",
    "ti": "Adami, forma e Atij që do të vinte",
    "o": [
      "GEN",
      "3:6",
      null,
      "Eva dhe Adami hanë nga pema e ndaluar, dhe me ta mëkati hyn në botë."
    ],
    "n": [
      "ROM",
      "5:14",
      "Por vdekja mbretëroi që prej Adamit deri te Moisiu, edhe mbi ata që nuk mëkatuan sipas shëmbëllimit të mëkatit të Adamit, i cili ishte forma e atij që do të vinte."
    ],
    "x": "Fjala greke këtu është «typos»: Adami është parafytyrimi i Krishtit."
  },
  {
    "k": "t",
    "ti": "Arka dhe pagëzimi",
    "o": [
      "GEN",
      "7:1-7",
      null,
      "Noeu hyn në arkë me familjen e tij dhe shpëtohet nga ujërat e përmbytjes."
    ],
    "n": [
      "1PE",
      "3:20-21",
      null,
      "Pjetri shkruan se tetë shpirtrat që u shpëtuan në arkë përmes ujit parafytyrojnë pagëzimin që na shpëton tani."
    ]
  },
  {
    "k": "c",
    "ti": "Bekimi i fiseve të dheut",
    "o": [
      "GEN",
      "22:18",
      null,
      "Perëndia i premton Abrahamit se në farën e tij do të bekohen të gjitha kombet e dheut."
    ],
    "n": [
      "ACT",
      "3:25",
      "Ju jeni bijtë e profetëve dhe të dhiatës që bëri Perëndia me etërit tanë, duke i thënë Abrahamit: «Edhe në farën tënde do të bekohen gjithë fiset e dheut.»"
    ]
  },
  {
    "k": "t",
    "ti": "Melkisedeku",
    "o": [
      "GEN",
      "14:18-19",
      "Atëherë Melkisedeku, mbreti i Salemit, solli bukë e verë. Ai ishte prifti i të Tejlartit Perëndi. Ai e bekoi e tha: «Bekuar qoftë Abrami nga Perëndia i Tejlartë, krijues i qiellit dhe i tokës!»"
    ],
    "n": [
      "HEB",
      "7:1",
      "Ky Melkisedeku ishte mbreti i Salemit, prift i fort të lartit Perëndi, i cili u takua me Abrahamin kur ky kthehej nga shpartallimi i mbretërve, edhe e bekoi."
    ],
    "x": "Buka dhe vera e Melkisedekut lexohen në Kishë si parafytyrim i Eukaristisë."
  },
  {
    "k": "c",
    "ti": "Besimi i Abrahamit",
    "o": [
      "GEN",
      "15:6",
      null,
      "Abrami i beson Zotit dhe kjo i numërohet për drejtësi."
    ],
    "n": [
      "GAL",
      "3:6-7",
      "Sikurse «Abrahami i besoi Perëndisë, dhe iu llogarit atij për drejtësi», dijeni pra, se ata që janë prej besimit, këta janë bij të Abrahamit."
    ]
  },
  {
    "k": "t",
    "ti": "Sara dhe Hagara",
    "o": [
      "GEN",
      "21:10-12",
      null,
      "Sara kërkon që shërbëtorja dhe biri i saj të largohen, sepse trashëgimtar do të jetë Isaaku."
    ],
    "n": [
      "GAL",
      "4:22-26",
      null,
      "Pavli i lexon dy gratë si dy besëlidhje: robëria e malit Sina dhe liria e Jerusalemit të lartë, që është nëna jonë."
    ]
  },
  {
    "k": "t",
    "ti": "Flijimi i Isaakut",
    "o": [
      "GEN",
      "22:1-14",
      null,
      "Abrahami çon birin e tij të vetëm, Isaakun, në mal për ta flijuar, dhe Perëndia siguron një dash në vend të tij."
    ],
    "n": [
      "HEB",
      "11:17-19",
      null,
      "Hebrenjve thotë se Abrahami besonte që Perëndia mund ta ngjallte të birin, dhe e mori sërish si në shëmbëlltyrë."
    ]
  },
  {
    "k": "t",
    "ti": "Shkalla e Jakovit",
    "echo": 1,
    "o": [
      "GEN",
      "28:12",
      "Në ëndërr pa një shkallë, që qëndronte në tokë, por maja e së cilës prekte qiellin. Engjëjt e Perëndisë hipnin e zbrisnin mbi shkallë."
    ],
    "n": [
      "JHN",
      "1:51",
      "Me të vërtetë, me të vërtetë po ju them juve, që tani e tutje do të shihni qiellin të hapur edhe engjëjt e Perëndisë duke u ngjitur e duke zbritur mbi Birin e njeriut."
    ],
    "x": "Jisui nuk e citon vargun, por e merr pamjen e tij. Në himnet e Kishës edhe Hyjlindësja quhet shkalla e Jakovit."
  },
  {
    "k": "c",
    "ti": "Perëndia i të gjallëve",
    "o": [
      "EXO",
      "3:6",
      null,
      "Nga ferrishtja që digjet Perëndia i thotë Moisiut: Unë jam Perëndia i Abrahamit, i Isaakut dhe i Jakovit."
    ],
    "n": [
      "MAT",
      "22:32",
      "«Unë jam Perëndia i Abrahamit, edhe Perëndia i Isaakut, edhe Perëndia i Jakovit.» Perëndia nuk është Perëndi të vdekurish, por të gjallësh."
    ]
  },
  {
    "k": "t",
    "ti": "Qengji i Pashkës",
    "o": [
      "EXO",
      "12:3-13",
      null,
      "Çdo familje ther një qengj pa të metë dhe me gjakun e tij shënon dyert, që vdekja të kalojë tutje."
    ],
    "n": [
      "1CO",
      "5:7",
      null,
      "Pavli shkruan se Krishti, Pashka jonë, u flijua për ne."
    ]
  },
  {
    "k": "p",
    "ti": "Asnjë kockë",
    "o": [
      "EXO",
      "12:46",
      null,
      "Asnjë kockë e qengjit të Pashkës nuk duhet thyer."
    ],
    "n": [
      "JHN",
      "19:36",
      "Sepse këto u bënë që të përmbushet Shkrimi: «Eshtër nuk do t'i thyhet.»"
    ]
  },
  {
    "k": "t",
    "ti": "Kalimi i Detit të Kuq",
    "o": [
      "EXO",
      "14:21-22",
      null,
      "Izraeli kalon përmes detit në të thatë, ndërsa ujërat qëndrojnë si mur djathtas dhe majtas."
    ],
    "n": [
      "1CO",
      "10:1-2",
      "Të gjithë etërit tanë ishin nën renë, edhe të gjithë shkuan përmes detit. Edhe të gjithë u pagëzuan në Moisiun në re e në det."
    ]
  },
  {
    "k": "t",
    "ti": "Mana dhe buka e vërtetë",
    "o": [
      "EXO",
      "16:14-15",
      null,
      "Në shkretëtirë populli gjen manën mbi tokë, bukën që Zoti i jep për të ngrënë."
    ],
    "n": [
      "JHN",
      "6:31-32",
      "Etërit tanë hëngrën mannën në shkretëtirë, siç është shkruar: «Bukë nga qielli u dha atyre të hanë.» Jisui, pra, u tha atyre: Me të vërtetë, me të vërtetë po ju them juve, nuk jua dha Moisiu bukën nga qielli, po im Atë ju jep juve bukën e vërtetë nga qielli."
    ]
  },
  {
    "k": "t",
    "ti": "Shkëmbi ishte Krishti",
    "o": [
      "EXO",
      "17:6",
      null,
      "Moisiu godet shkëmbin në Horeb dhe prej tij del ujë që të pijë populli."
    ],
    "n": [
      "1CO",
      "10:4",
      "Edhe të gjithë po atë pije shpirtërore pinë; sepse pinin nga shkëmbi shpirtëror që u vinte pas; edhe ky shkëmb ishte Krishti."
    ]
  },
  {
    "k": "c",
    "ti": "Ndero prindërit",
    "o": [
      "EXO",
      "20:12",
      null,
      "Ndero atin dhe nënën, që të jetosh gjatë në tokën që të jep Zoti."
    ],
    "n": [
      "EPH",
      "6:2-3",
      null,
      "Pavli u kujton fëmijëve se ky është urdhërimi i parë me premtim."
    ]
  },
  {
    "k": "c",
    "ti": "Gjaku i dhiatës",
    "o": [
      "EXO",
      "24:8",
      null,
      "Moisiu spërkat popullin me gjakun e flisë dhe thotë: ky është gjaku i besëlidhjes që Zoti bëri me ju."
    ],
    "n": [
      "HEB",
      "9:19-20",
      "…spërkati edhe vetë librin e gjithë popullin, duke thënë: «Ky është gjaku i dhiatës që urdhëroi Perëndia për ju.»"
    ]
  },
  {
    "k": "t",
    "ti": "Modeli i Tendës",
    "o": [
      "EXO",
      "25:40",
      null,
      "Zoti i thotë Moisiut ta ndërtojë Tendën dhe gjithë enët e saj sipas modelit që i tregoi në mal."
    ],
    "n": [
      "HEB",
      "8:5",
      "…të cilët shërbejnë sipas shembullit dhe sipas hijes së qielloreve, siç i qe thënë Moisiut, kur kishte për të ndërtuar tendën, sepse «Shiko», thotë ai, «t'i bësh të gjitha sipas formës që t'u tregua ty në mal.»"
    ],
    "x": "Tenda e ndërtuar sipas modelit qiellor është rrënja e teologjisë së tempullit: hija në tokë e asaj që është në qiell."
  },
  {
    "k": "t",
    "ti": "Lavdia në Tendë",
    "echo": 1,
    "o": [
      "EXO",
      "40:34-35",
      null,
      "Reja mbulon Tendën e takimit dhe lavdia e Zotit e mbush, aq sa Moisiu nuk mund të hyjë."
    ],
    "n": [
      "JHN",
      "1:14",
      "Edhe Fjala u bë mish, edhe banoi ndër ne, dhe pamë lavdinë e tij, lavdi si të vetëmlinduri prej Atit, plot me hir e me të vërtetë."
    ],
    "x": "Folja greke te Joani (eskēnōsen) do të thotë «ngriti tendën»: lavdia që mbushte Tendën tani banon në mish."
  },
  {
    "k": "c",
    "ti": "Duaje të afërmin",
    "o": [
      "LEV",
      "19:18",
      null,
      "Mos u hakmerr dhe mos mbaj mëri; duaje të afërmin tënd si veten."
    ],
    "n": [
      "MAT",
      "22:39",
      "Edhe i dyti, i ngjashëm me të, është: «Të duash të afërmin tënd si veten tënde.»"
    ]
  },
  {
    "k": "t",
    "ti": "Gjarpri prej bronzi",
    "o": [
      "NUM",
      "21:8-9",
      null,
      "Moisiu ngre një gjarpër prej bronzi mbi një shtyllë; kush e shikon pasi e ka kafshuar gjarpri, jeton."
    ],
    "n": [
      "JHN",
      "3:14-15",
      "Edhe sikurse Moisiu ngriti lart gjarprin në shkretëtirë, kështu duhet të ngrihet lart edhe Biri i njeriut, që kushdo që beson në atë, të mos humbasë, por të ketë jetë të përjetshme."
    ]
  },
  {
    "k": "c",
    "ti": "Urdhërimi i madh",
    "o": [
      "DEU",
      "6:5",
      null,
      "Duaje Zotin, Perëndinë tënd, me gjithë zemër, me gjithë shpirt dhe me gjithë fuqi."
    ],
    "n": [
      "MAT",
      "22:37-38",
      "«Të duash Zotin, Perëndinë tënd, me gjithë zemrën tënde dhe me gjithë shpirtin tënd edhe me gjithë mendjen tënde.» Ky është urdhërimi i parë dhe i madh."
    ]
  },
  {
    "k": "c",
    "ti": "Jo vetëm me bukë",
    "o": [
      "DEU",
      "8:3",
      null,
      "Zoti e ushqeu popullin me manë, që ta mësonte se njeriu nuk rron vetëm me bukë, por me çdo fjalë që del nga goja e Zotit."
    ],
    "n": [
      "LUK",
      "4:4",
      "Është shkruar: «Se njeriu nuk do të rrojë vetëm me bukë, po me çdo fjalë të Perëndisë.»"
    ]
  },
  {
    "k": "p",
    "ti": "Profeti si Moisiu",
    "o": [
      "DEU",
      "18:15",
      null,
      "Moisiu thotë se Zoti do të ngjallë një profet si ai nga mesi i popullit, dhe atë duhet ta dëgjojnë."
    ],
    "n": [
      "ACT",
      "3:22",
      null,
      "Petro në tempull dëshmon se ky profet që premtoi Moisiu është Jisui."
    ]
  },
  {
    "k": "c",
    "ti": "I varuri në dru",
    "o": [
      "DEU",
      "21:23",
      null,
      "Ai që varet në dru është nën mallkim."
    ],
    "n": [
      "GAL",
      "3:13",
      null,
      "Pavli shkruan se Krishti na shpengoi nga mallkimi i ligjit, duke u bërë vetë mallkim për ne."
    ]
  },
  {
    "k": "p",
    "ti": "Do t'i jem Atë",
    "o": [
      "2SA",
      "7:14",
      null,
      "Profeti Natan i thotë Davidit se Perëndia do t'i jetë atë pasardhësit të tij, dhe ai do t'i jetë bir."
    ],
    "n": [
      "HEB",
      "1:5",
      "Edhe përsëri: «Unë do t'i jem atij Atë, dhe ai do të më jetë Bir.»"
    ],
    "x": "Te Bibla «Së bashku» ky libër quhet 2 Samuelit."
  },
  {
    "k": "p",
    "oe": "2:7",
    "ti": "Ti je Biri im",
    "ps": 2,
    "o": [
      "PSA",
      "2:7",
      "Zoti më tha mua: Ti je biri im, unë sot të linda ty."
    ],
    "n": [
      "HEB",
      "1:5",
      "Sepse cilit prej engjëjve i tha ndonjëherë: «Ti je Biri im; unë sot të kam lindur»?"
    ]
  },
  {
    "k": "p",
    "oe": "2:1",
    "ti": "Pse u zemëruan kombet",
    "ps": 2,
    "o": [
      "PSA",
      "2:1-2",
      "Përse u zemëruan kombet, dhe popujt menduan kotësi? Mbretërit e dheut u rreshtuan dhe të parët u mblodhën bashkë me ta kundër Zotit edhe kundër të lyerit të tij."
    ],
    "n": [
      "ACT",
      "4:25-26",
      null,
      "Apostujt në lutje e shohin këtë psalm të përmbushur te Herodi e Ponc Pilati, që u bashkuan kundër Jisuit."
    ]
  },
  {
    "k": "p",
    "oe": "16:10",
    "ti": "Nuk do të shohë prishje",
    "ps": 16,
    "o": [
      "PSA",
      "15:10",
      "Se nuk do ta braktisësh shpirtin tim në hadh, as do ta lësh të shenjtin tënd të shikojë prishje."
    ],
    "n": [
      "ACT",
      "2:27",
      "Sepse nuk do të braktisësh shpirtin tim në Hadh, as do të lesh shenjtin tënd të shohë prishje."
    ],
    "x": "Petro thotë se Davidi vdiq dhe u varros, prandaj fliste për ngjalljen e Krishtit."
  },
  {
    "k": "p",
    "oe": "22:1",
    "ti": "Përse më braktise",
    "ps": 22,
    "o": [
      "PSA",
      "21:1",
      "O Perëndi, Perëndia im, hidhi sytë tek unë, përse më braktise? Larg shpëtimit janë fjalët e vuajtjeve të mia."
    ],
    "n": [
      "MRK",
      "15:34",
      "Edhe në të nëntën orë Jisui thirri me zë të madh, duke thënë: «Eloi, Eloi, lama sabakthani?», që e përkthyer do të thotë: «Perëndia im, Perëndia im, përse më braktise?»"
    ]
  },
  {
    "k": "p",
    "oe": "22:18",
    "ti": "Short për rrobën",
    "ps": 22,
    "o": [
      "PSA",
      "21:16",
      "Ndanë petkat e mia në mes tyre edhe hodhën short për rrobën time."
    ],
    "n": [
      "MAT",
      "27:35",
      "Edhe si e kryqëzuan, ndanë rrobat e tij duke hedhur short, që të përmbushet ç'është thënë nga profeti: «Ndanë rrobat e mia në mes tyre, edhe hodhën short mbi veshjen time.»"
    ]
  },
  {
    "k": "p",
    "oe": "34:20",
    "ti": "Zoti ruan eshtrat",
    "ps": 34,
    "o": [
      "PSA",
      "33:20",
      "Zoti ruan eshtrat e tyre dhe asnjë prej tyre nuk do të thyhet."
    ],
    "n": [
      "JHN",
      "19:36",
      "Sepse këto u bënë që të përmbushet Shkrimi: «Eshtër nuk do t'i thyhet.»"
    ]
  },
  {
    "k": "c",
    "oe": "40:6",
    "ti": "Më formove trupin",
    "ps": 40,
    "o": [
      "PSA",
      "39:9",
      "Therore dhe dhuratë nuk deshe, më formove trupin; therore me djegie të plotë dhe për mëkat nuk kërkove."
    ],
    "n": [
      "HEB",
      "10:5-7",
      null,
      "Hebrenjve ia vë këto fjalë Krishtit kur hyn në botë: flijimet nuk i deshe, por më përgatite një trup; ja, vij të bëj vullnetin tënd."
    ],
    "x": "Psaltiri i aplikacionit, i përkthyer nga greqishtja, e ka vetë «më formove trupin», njësoj si Hebrenjve. Teksti hebraisht thotë «më hape veshët»."
  },
  {
    "k": "p",
    "oe": "41:9",
    "ti": "Ngriti thembrën kundër meje",
    "ps": 41,
    "o": [
      "PSA",
      "40:10",
      "Edhe vetë njeriu i paqes sime, tek i cili kisha shpresë, ai që hante nga bukët e mia, ngriti thembrën kundër meje."
    ],
    "n": [
      "JHN",
      "13:18",
      null,
      "Jisui në Darkë e thotë këtë për Judën, që të përmbushet Shkrimi: ai që ha bukë me mua ngriti thembrën kundër meje."
    ]
  },
  {
    "k": "c",
    "oe": "45:6",
    "ti": "Froni yt, o Perëndi",
    "ps": 45,
    "o": [
      "PSA",
      "44:6-7",
      "Froni yt, o Perëndi, është në jetë të jetëve, shkop drejtësie është shkopi i mbretërisë sate. Deshe drejtësinë dhe pate mëri paudhësinë; prandaj Perëndia, Perëndia yt, të leu me vaj ngazëllimi shumë më tepër sesa shokët e tu."
    ],
    "n": [
      "HEB",
      "1:8-9",
      "Po për Birin thotë: «Froni yt, o Perëndi, është në jetë të jetës; shkop drejtësie është shkopi i mbretërisë sate. Deshe drejtësinë dhe urreve paudhësinë; prandaj të leu, o Perëndi, Perëndia yt, me vaj gëzimi më tepër se bashkëpjesëtarët e tu.»"
    ]
  },
  {
    "k": "c",
    "oe": "68:18",
    "ti": "U ngjite lart",
    "ps": 68,
    "o": [
      "PSA",
      "67:18",
      "U ngjite lart, robërove robërinë, more dhuratë nga njerëzit edhe nga të pabindurit, që të banosh mes tyre."
    ],
    "n": [
      "EPH",
      "4:8",
      null,
      "Pavli e lidh me Ngjitjen e Krishtit: u ngjit lart, robëroi robërinë dhe u dha dhurata njerëzve."
    ],
    "x": "Pavli thotë «u dha dhurata», jo «more dhurata»: Krishti merr që të japë."
  },
  {
    "k": "c",
    "oe": "69:9",
    "ti": "Zelli për shtëpinë tënde",
    "ps": 69,
    "o": [
      "PSA",
      "68:10",
      "Se zelli për shtëpinë tënde më hëngri, edhe të sharat e tyre që të shajnë ranë mbi mua."
    ],
    "n": [
      "JHN",
      "2:17",
      "Atëherë u ra ndër mend nxënësve të tij se është shkruar: «Zelli për shtëpinë tënde më hëngri.»"
    ]
  },
  {
    "k": "p",
    "oe": "69:21",
    "ti": "Uthulla",
    "ps": 69,
    "o": [
      "PSA",
      "68:22",
      "Edhe më dhanë vrer për të ngrënë, edhe në etjen time më dhanë uthull për të pirë."
    ],
    "n": [
      "JHN",
      "19:28-29",
      "Pas kësaj Jisui, duke ditur se tani mbaruan të gjitha, që të përmbushet Shkrimi, thotë: Kam etje. Edhe ishte atje një enë plot me uthull: edhe ata mbushën një sfungjer me uthull, edhe e vunë mbi një hisop, e ia prunë në gojë."
    ]
  },
  {
    "k": "p",
    "oe": "78:2",
    "ti": "Me paravoli",
    "ps": 78,
    "o": [
      "PSA",
      "77:2",
      "Do ta hap me shëmbëlltyra gojën time, do të flas të panjohurat që prej fillimit."
    ],
    "n": [
      "MAT",
      "13:35",
      "…që të përmbushet ç'është thënë nga profeti që thotë: «Do të hap gojën time me paravoli, do të flas të fshehta që nga themelimi i botës.»"
    ]
  },
  {
    "k": "c",
    "oe": "95:7",
    "ti": "Sot, në dëgjofshi",
    "ps": 95,
    "o": [
      "PSA",
      "94:8",
      "Sot, në dëgjofshi zërin e tij, mos e ashpërsoni zemrën tuaj, porsi atëherë që më zemëruat, në ditën e tundimit në shkretëtirë."
    ],
    "n": [
      "HEB",
      "3:7-8",
      "Prandaj, siç thotë Fryma e Shenjtë: «Sot në dëgjofsh zërin e atij, mos i ngurtësoni zemrat tuaja si në hidhërimin, në ditën e ngasjes në shkretëtirë.»"
    ]
  },
  {
    "k": "c",
    "oe": "110:1",
    "ti": "Rri në të djathtën time",
    "ps": 110,
    "o": [
      "PSA",
      "109:1",
      "I tha Zoti Zotit tim: Rri në të djathtën time, derisa t'i vë armiqtë e tu në nënkëmbëzën e këmbëve të tua."
    ],
    "n": [
      "MAT",
      "22:43-44",
      "Si, pra, Davidi në Frymë e quan atë Zot, duke thënë: «I tha Zoti Zotit tim: Rri në të djathtën time derisa të vë armiqtë e tu nënkëmbëse të këmbëve të tua»?"
    ]
  },
  {
    "k": "p",
    "oe": "110:4",
    "ti": "Prift sipas rendit të Melkisedekut",
    "ps": 110,
    "o": [
      "PSA",
      "109:5",
      "Zoti u betua edhe nuk do të pendohet; ti je prift në jetë të jetëve sipas rendit të Melkisedekut."
    ],
    "n": [
      "HEB",
      "7:21",
      "…me anë të atij që i tha atij: «Zoti u betua, edhe nuk do të pendohet. Ti je prift përjetë sipas urdhërit të Melkisedekut.»"
    ]
  },
  {
    "k": "p",
    "oe": "118:22",
    "ti": "Guri kryesor i qoshes",
    "ps": 118,
    "o": [
      "PSA",
      "117:22",
      "Guri që hodhën tej ndërtuesit, ky u bë kreu i qoshes."
    ],
    "n": [
      "MAT",
      "21:42",
      "Kurrë s'keni lexuar në shkrimet: «Guri, që flakën tej ndërtuesit, ky u bë kreu i qoshes; prej Zotit u bë kjo, dhe është e çuditshme në sytë tanë»?"
    ]
  },
  {
    "k": "p",
    "oe": "118:26",
    "ti": "I bekuar ai që vjen",
    "ps": 118,
    "o": [
      "PSA",
      "117:26",
      "I bekuar është ai që vjen në emrin e Zotit, u bekuam prej shtëpisë së Zotit."
    ],
    "n": [
      "MRK",
      "11:9",
      "Edhe ata që shkonin përpara, si dhe ata që vinin prapa, thërritnin duke thënë: Hosanna, bekuar është ai që vjen në emrin e Zotit!"
    ]
  },
  {
    "k": "c",
    "ti": "Qortimi i Atit",
    "o": [
      "PRO",
      "3:11-12",
      "Biri im, mos e shpërfill mësimin e Zotit e mos u bezdis nga qortimi i tij, se Zoti e ndreq atë që e do porsi një atë birin e dashur."
    ],
    "n": [
      "HEB",
      "12:5-6",
      null,
      "Hebrenjve e sjell si ngushëllim në vuajtje: Perëndia na edukon si bij, sepse e do atë që e qorton."
    ]
  },
  {
    "k": "p",
    "ti": "Emanueli",
    "o": [
      "ISA",
      "7:14",
      "Prandaj, vetë Zoti do t'ju japë një shenjë: Ja, virgjëresha do të mbetet shtatzënë, do të lindë një djalë dhe do ta quajë Emanuel."
    ],
    "n": [
      "MAT",
      "1:22-23",
      "Edhe gjithë kjo u bë, që të përmbushet e thëna prej Zotit me anë të profetit, që thotë: «Ja virgjëresha do të mbetet shtatzënë, edhe do të lindë djalë, edhe do t'ia quash emrin Emanuel», që e përkthyer do të thotë: Perëndia bashkë me ne."
    ],
    "x": "Mattheu ndjek përkthimin grek të Të Shtatëdhjetëve, ku fjala është «parthenos», virgjëreshë."
  },
  {
    "k": "p",
    "ti": "Drita në Galile",
    "sb": "ISA.9",
    "o": [
      "ISA",
      "9:1-2",
      null,
      "Populli që ecte në errësirë pa një dritë të madhe; mbi ata që banonin në hijen e vdekjes shkëlqeu drita, në Galilenë e kombeve."
    ],
    "n": [
      "MAT",
      "4:14-16",
      "…që të përmbushet ç'është thënë nga profeti Isaia, që thotë: «Dheu Zabulon edhe dheu Neftalim, në udhën e detit përtej Jordanit, Galilea e kombeve, populli që rrinte në errësirë pa dritë të madhe, edhe atyre që rrinin në vend e në hije të vdekjes u lindi dritë.»"
    ],
    "x": "Te Bibla «Së bashku» këto vargje janë Isaia 8:23 dhe 9:1."
  },
  {
    "k": "p",
    "ti": "Rrënja e Jeseut",
    "o": [
      "ISA",
      "11:10",
      null,
      "Rrënja e Jeseut do të ngrihet si flamur për popujt, dhe kombet do ta kërkojnë."
    ],
    "n": [
      "ROM",
      "15:12",
      null,
      "Pavli e sjell si dëshmi se edhe kombet do të shpresojnë te Krishti."
    ]
  },
  {
    "k": "p",
    "ti": "Vdekja u përpi",
    "o": [
      "ISA",
      "25:8",
      null,
      "Zoti do ta përpijë vdekjen përgjithmonë dhe do t'i fshijë lotët nga çdo fytyrë."
    ],
    "n": [
      "1CO",
      "15:54",
      null,
      "Pavli thotë se kur e vdekshmja të veshë pavdekësinë, do të përmbushet fjala: vdekja u përpi nga fitorja."
    ]
  },
  {
    "k": "c",
    "ti": "Guri në Sion",
    "o": [
      "ISA",
      "28:16",
      null,
      "Zoti vë në Sion një gur të provuar, gur qosheje të çmuar e themel të fortë; kush beson nuk do të turpërohet."
    ],
    "n": [
      "1PE",
      "2:6",
      null,
      "Petro e lidh me Krishtin, gurin e gjallë, mbi të cilin ndërtohen edhe besimtarët si gurë të gjallë."
    ]
  },
  {
    "k": "c",
    "ti": "Me buzë, jo me zemër",
    "o": [
      "ISA",
      "29:13",
      null,
      "Ky popull më afrohet me gojë dhe më nderon me buzë, por zemra e tij është larg meje."
    ],
    "n": [
      "MAT",
      "15:7-8",
      "Mirë profetizoi Isaia për ju, duke thënë: «Ky popull më afrohet me gojën e tyre, edhe më nderon me buzët, por zemra e tyre është larg prej meje.»"
    ]
  },
  {
    "k": "p",
    "ti": "Zëri në shkretëtirë",
    "o": [
      "ISA",
      "40:3",
      "Ja, një zë thërret: «Bëni gati në shkretëtirë një udhë për Zotin, rrafshoni nëpër stepë një shteg për Perëndinë tonë.»"
    ],
    "n": [
      "MAT",
      "3:3",
      "Sepse ky është ai që u fol nga profeti Isaia që thotë: «Zëri i atij që thërret në shkretëtirë: Bëni gati udhën e Zotit, bëni të drejta rrugët e tij.»"
    ]
  },
  {
    "k": "c",
    "ti": "Si bari i fushës",
    "o": [
      "ISA",
      "40:6-8",
      null,
      "Çdo njeri është si bari dhe lavdia e tij si lulja e fushës; bari thahet, lulja bie, por fjala e Perëndisë mbetet përjetë."
    ],
    "n": [
      "1PE",
      "1:24-25",
      null,
      "Petro thotë se kjo fjalë që mbetet përjetë është Ungjilli që u është shpallur besimtarëve."
    ]
  },
  {
    "k": "p",
    "ti": "Shërbëtori i butë",
    "o": [
      "ISA",
      "42:1-3",
      null,
      "Ja shërbëtori im, i zgjedhuri im: nuk do të bërtasë, nuk do ta thyejë kallamin e dërrmuar, as do ta shuajë fitilin që nxjerr tym."
    ],
    "n": [
      "MAT",
      "12:18-20",
      "«Ja shërbëtori im që e zgjodha, i dashuri im, që e pëlqeu shpirti im, do të vë Frymën time mbi atë, edhe do t'u shpallë gjykimin kombeve. … Kallam të dërrmuar nuk do të thyejë, edhe fitil liri që nxjerr tym nuk do të shuajë.»"
    ]
  },
  {
    "k": "c",
    "ti": "Këmbët e lajmëtarit",
    "o": [
      "ISA",
      "52:7",
      null,
      "Sa të bukura janë mbi male këmbët e atij që sjell lajme të mira dhe shpall paqen."
    ],
    "n": [
      "ROM",
      "10:15",
      "Siç është shkruar: «Sa të bukura janë këmbët e atyre që japin lajmin e mirë për paqe, të atyre që japin lajmin e mirë për të mirat.»"
    ]
  },
  {
    "k": "p",
    "ti": "Kush i besoi fjalës sonë",
    "o": [
      "ISA",
      "53:1",
      null,
      "Kush i besoi asaj që dëgjuam, dhe kujt iu zbulua krahu i Zotit?"
    ],
    "n": [
      "JHN",
      "12:38",
      "…që të përmbushet fjala e profetit Isaia që tha: «Zot, kush i besoi fjalës sonë? Edhe kujt iu zbulua krahu i Zotit?»"
    ]
  },
  {
    "k": "p",
    "ti": "Mori sëmundjet tona",
    "o": [
      "ISA",
      "53:4",
      null,
      "Ai mori mbi vete dobësitë tona dhe mbarti dhembjet tona."
    ],
    "n": [
      "MAT",
      "8:17",
      "…që të përmbushet ç'është thënë nga profeti Isaia, që thotë: «Ai mori sëmundjet tona, edhe mbajti lëngatat tona.»"
    ]
  },
  {
    "k": "p",
    "ti": "Si dele për therje",
    "o": [
      "ISA",
      "53:7-8",
      null,
      "Si qengj që çohet në thertore dhe si dele që hesht përpara qethësit, ai nuk e hapi gojën."
    ],
    "n": [
      "ACT",
      "8:32",
      "«U pru si dele për therje, edhe si qengj pa zë përpara atij që e qeth, kështu nuk hap gojën e tij.»"
    ],
    "x": "Filipi i shpjegon eunukut etiopas se ky varg flet për Jisuin."
  },
  {
    "k": "p",
    "ti": "Me të paudhët u numërua",
    "o": [
      "ISA",
      "53:12",
      null,
      "Ai e dha jetën deri në vdekje dhe u numërua me keqbërësit, duke mbartur mëkatet e shumë vetave."
    ],
    "n": [
      "LUK",
      "22:37",
      "Sepse po ju them juve, se edhe kjo e shkruar duhet të përmbushet në mua, se «Edhe me të paudhët u numërua»."
    ]
  },
  {
    "k": "c",
    "ti": "Shtëpi lutjeje",
    "o": [
      "ISA",
      "56:7",
      null,
      "Shtëpia ime do të quhet shtëpi lutjeje për të gjithë popujt."
    ],
    "n": [
      "MAT",
      "21:13",
      "Është shkruar: «Shtëpia ime do të quhet shtëpi lutjeje»; po ju e bëtë atë «shpellë kusarësh»."
    ]
  },
  {
    "k": "p",
    "ti": "Fryma e Zotit është mbi mua",
    "o": [
      "ISA",
      "61:1-2",
      "Fryma e Zotit është mbi mua, se vetë Zoti më ka vajosur, më ka dërguar t'u shpall lajmin e mirë të varfërve, t'u lidh plagët zemërthyerve, t'u shpall çlirimin të robëruarve, të burgosurve daljen nga burgu, të shpall vitin e hirit të Zotit."
    ],
    "n": [
      "LUK",
      "4:18-21",
      "«Fryma e Zotit është mbi mua, prandaj më leu me vaj, më dërgoi t'u ungjillëzoj të varfërve, të shëroj ata që e kanë zemrën të thyer, t'u shpall skllevërve liri…» Edhe zuri t'u thoshte atyre se sot u përmbush ky shkrim në veshët tuaj."
    ],
    "x": "I njëjti lexim i Isaisë hap Vitin e Ri Kishtar më 1 shtator, te Libri i Profecive."
  },
  {
    "k": "c",
    "ti": "Sy që nuk shohin",
    "o": [
      "ISA",
      "6:9-10",
      "Për të dëgjuar, do të dëgjoni, por nuk do të kuptoni, për të parë, do të shihni, por nuk do të dalloni. Trashe zemrën e këtij populli, shurdhoja veshët, verboja sytë."
    ],
    "n": [
      "MAT",
      "13:14-15",
      "…profecia e Isaisë, që thotë: «Për të dëgjuar do të dëgjoni, po nuk do të kuptoni, edhe duke parë do të vështroni, po nuk do të shikoni. Sepse u trash zemra e këtij populli.»"
    ]
  },
  {
    "k": "p",
    "ti": "Rakela qan bijtë e saj",
    "o": [
      "JER",
      "31:15",
      null,
      "Në Rama dëgjohet vaj e të qarë: Rakela qan bijtë e saj dhe nuk do të ngushëllohet, sepse ata nuk janë më."
    ],
    "n": [
      "MAT",
      "2:17-18",
      "Atëherë u përmbush ç'është thënë nga profeti Jeremia, që thotë: «Zë u dëgjua në Rama, vaj e të qarë dhe gjëmë shumë. Rakela qante djemtë e saj, edhe nuk donte të ngushëllohej, sepse nuk janë.»"
    ]
  },
  {
    "k": "p",
    "ti": "Dhiata e re",
    "o": [
      "JER",
      "31:31-33",
      null,
      "Zoti premton një besëlidhje të re: ligjin e tij do ta shkruajë në zemrat e popullit."
    ],
    "n": [
      "HEB",
      "8:8",
      "«Ja tek po vijnë ditë, thotë Zoti, edhe do të bëj një dhiatë të re me shtëpinë e Izraelit dhe me shtëpinë e Judës.»"
    ]
  },
  {
    "k": "p",
    "ti": "Biri i njeriut mbi retë",
    "o": [
      "DAN",
      "7:13-14",
      null,
      "Danieli sheh një si bir njeriu që vjen me retë e qiellit dhe merr një mbretëri që nuk do të shkatërrohet kurrë."
    ],
    "n": [
      "MAT",
      "26:64",
      "Që tani e tutje do të shihni Birin e njeriut duke ndenjur në anë të djathtë të fuqisë e duke ardhur mbi retë e qiellit."
    ]
  },
  {
    "k": "p",
    "ti": "Nga Egjipti thirra tim bir",
    "o": [
      "HOS",
      "11:1",
      null,
      "Kur Izraeli ishte fëmijë, Zoti e deshi dhe e thirri birin e tij nga Egjipti."
    ],
    "n": [
      "MAT",
      "2:15",
      "…që të përmbushet e thëna prej Zotit me anë të profetit, që thotë: «Nga Egjipti thirra tim bir.»"
    ]
  },
  {
    "k": "c",
    "ti": "Mëshirë dua",
    "o": [
      "HOS",
      "6:6",
      null,
      "Zoti thotë: mëshirë dua, jo flijim; njohjen e Perëndisë më shumë se olokaustet."
    ],
    "n": [
      "MAT",
      "9:13",
      null,
      "Jisui ua thotë farisenjve kur ha me tagrambledhësit: shkoni e mësoni ç'do të thotë «mëshirë dua, jo flijim»."
    ]
  },
  {
    "k": "p",
    "ti": "Ku është thumbi yt",
    "o": [
      "HOS",
      "13:14",
      null,
      "Zoti pyet: o vdekje, ku janë murtajat e tua? O varr, ku është shkatërrimi yt?"
    ],
    "n": [
      "1CO",
      "15:55",
      null,
      "Pavli e kthen në këngë fitoreje: ku është, o vdekje, thumbi yt? Ku është, o skëterrë, fitorja jote?"
    ],
    "x": "Pavli ndjek përkthimin grek. Këto fjalë këndohen në Fjalën e Pashkës së Shën Joan Gojartit."
  },
  {
    "k": "p",
    "oe": "2:28",
    "ti": "Fryma mbi çdo mish",
    "o": [
      "JOL",
      "3:1-2",
      null,
      "Zoti premton se do ta derdhë Frymën e tij mbi çdo mish, dhe bijtë e bijat do të profetizojnë."
    ],
    "n": [
      "ACT",
      "2:16-17",
      "Po kjo është ajo që është thënë me anë të profetit Joel: «Edhe në ditën e fundit, thotë Perëndia, do të derdh nga Fryma ime mbi çdo mish; edhe do të profetizojnë bijtë tuaj dhe bijat tuaja.»"
    ],
    "x": "Në botime të tjera këto vargje janë Joeli 2:28-29."
  },
  {
    "k": "p",
    "ti": "Tenda e Davidit",
    "o": [
      "AMO",
      "9:11-12",
      null,
      "Atë ditë Zoti do ta ngrejë sërish tendën e rënë të Davidit dhe do ta rindërtojë si në ditët e lashta."
    ],
    "n": [
      "ACT",
      "15:16-17",
      null,
      "Jakovi në Këshillin e Jerusalemit e sheh të përmbushur në hyrjen e kombeve në Kishë."
    ],
    "x": "Jakovi citon sipas përkthimit grek."
  },
  {
    "k": "t",
    "oe": "1:17",
    "ti": "Shenja e Jonait",
    "o": [
      "JON",
      "2:1",
      null,
      "Jonai qëndron tri ditë e tri net në barkun e peshkut të madh."
    ],
    "n": [
      "MAT",
      "12:40",
      "Sepse siç ishte Jonai në bark të peshkut të madh tri ditë e tri net, kështu do të jetë edhe Biri i njeriut në zemër të dheut tri ditë e tri net."
    ],
    "x": "Në botime të tjera ky varg është Jona 1:17."
  },
  {
    "k": "p",
    "oe": "5:2",
    "ti": "Betlehemi",
    "o": [
      "MIC",
      "5:1",
      null,
      "Prej teje, Betlehem, i vogël ndër krahinat e Judës, do të dalë ai që do të sundojë Izraelin."
    ],
    "n": [
      "MAT",
      "2:5-6",
      "Sepse kështu është shkruar me anë të profetit: «Edhe ti, Betlehem, dheu i Judesë, aspak nuk je më i vogli ndër të parët e Judesë, sepse prej teje do të dalë një prijës, i cili do të kullosë popullin tim Izrael.»"
    ],
    "x": "Në botime të tjera ky varg është Mikea 5:2."
  },
  {
    "k": "c",
    "ti": "I drejti prej besimi",
    "o": [
      "HAB",
      "2:4",
      null,
      "I drejti do të jetojë me anë të besimit të tij."
    ],
    "n": [
      "ROM",
      "1:17",
      "Sepse me anë të tij zbulohet drejtësia e Perëndisë prej besimi në besim, siç është shkruar: «I drejti prej besimi do të rrojë.»"
    ]
  },
  {
    "k": "p",
    "ti": "Mbreti yt vjen i butë",
    "o": [
      "ZEC",
      "9:9",
      null,
      "Gëzohu, bija e Sionit: mbreti yt vjen te ti, i drejtë dhe i butë, kaluar mbi një gomar."
    ],
    "n": [
      "MAT",
      "21:4-5",
      "Edhe gjithë kjo u bë që të përmbushet ç'është thënë me anë të profetit, që thotë: «Thojini bijës Sion: Ja mbreti yt tek po të vjen i butë dhe hipur mbi gomare dhe mbi pulisht.»"
    ]
  },
  {
    "k": "p",
    "ti": "Tridhjetë argjendë",
    "o": [
      "ZEC",
      "11:12-13",
      null,
      "Ia peshuan pagën tridhjetë sikla argjendi, dhe Zoti i thotë t'ia hedhë poçarit."
    ],
    "n": [
      "MAT",
      "27:9",
      "Atëherë u përmbush ç'është thënë me anë të profetit Jeremia, që thotë: «Edhe morën të tridhjetë argjendet, çmimin e atij që u çmua…»"
    ],
    "x": "Mattheu e quan fjalë të Jeremisë; studiuesit e lidhin me Zakarinë 11 bashkë me Jeremia 32."
  },
  {
    "k": "p",
    "ti": "Atë që e shpuan",
    "o": [
      "ZEC",
      "12:10",
      null,
      "Do ta shohin atë që e shpuan dhe do të vajtojnë për të si për të vetmin bir."
    ],
    "n": [
      "JHN",
      "19:37",
      "Edhe përsëri një tjetër shkrim thotë: «Do të vështrojnë në atë që shpuan.»"
    ]
  },
  {
    "k": "p",
    "ti": "Godit bariun",
    "o": [
      "ZEC",
      "13:7",
      null,
      "Godit bariun dhe delet do të shpërndahen."
    ],
    "n": [
      "MRK",
      "14:27",
      "Edhe Jisui u thotë atyre se të gjithë do të skandalizoheni për mua këtë natë, sepse është shkruar: «Do të godas bariun edhe dhentë do të shpërndahen.»"
    ]
  },
  {
    "k": "p",
    "ti": "Lajmëtari para fytyrës",
    "o": [
      "MAL",
      "3:1",
      "Ja, unë po dërgoj lajmëtarin tim, që të përgatisë udhën para meje. Dhe Zoti, që kërkoni, do të vijë befas në tempullin e tij."
    ],
    "n": [
      "MRK",
      "1:1-2",
      "Fillimi i ungjillit të Jisu Krishtit, Birit të Perëndisë, siç është shkruar në profetët: «Ja unë tek dërgoj engjëllin tim përpara faqes sate, i cili do të përgatisë udhën tënde përpara teje.»"
    ]
  },
  {
    "k": "p",
    "oe": "4:5",
    "ti": "Ilia që do të vinte",
    "o": [
      "MAL",
      "3:23-24",
      "Ja, unë do të dërgoj te ju profetin Ilia, përpara se të vijë dita e madhe dhe e tmerrshme e Zotit. Ai do t'i pajtojë etërit me fëmijët dhe fëmijët me etërit."
    ],
    "n": [
      "MAT",
      "11:13-14",
      "Sepse gjithë profetët dhe ligji profetizuan deri te Joani. Edhe në doni ta pranoni këtë gjë, ai është Ilia që do të vijë."
    ],
    "x": "Në botime të tjera këto vargje janë Malakia 4:5-6."
  }
];
