"""Gjeografia e Shenjtë: vendet (me koordinata) dhe lidhja e Etërve / shenjtorëve me vendin dhe shekullin.

Koordinatat e Shqipërisë merren nga GeoNames (CC-BY 4.0); të tjerat janë të qyteteve / manastireve të njohura.
Regex-i i fundit gjen vendin në tekstin e Sinaksarit (tekst pa shkronja të mëdha).
"""

# id, emri, lat, lon, rajoni, shekujt, përshkrimi, regex për Sinaksarin
# (manastiret e Shijonit, Kolkondasit, Apolonisë dhe Mesopotamit: pozicioni i saktë nga OpenStreetMap, dhjetor 2026)
PLACES = [
    # ---- Toka e Shenjtë dhe Lindja ----
    ("jerusalemi", "Jerusalemi", 31.778, 35.235, "Toka e Shenjtë", "I", "Qyteti i Mundimeve, i Kryqit dhe i Ngjalljes së Krishtit; Kisha e parë e Apostujve.", r"jerusalem"),
    ("betlehemi", "Betlehemi", 31.705, 35.200, "Toka e Shenjtë", "I", "Vendi i Lindjes së Krishtit.", r"betlehem"),
    ("nazareti", "Nazareti", 32.700, 35.297, "Galilea", "I", "Qyteti i Ungjillëzimit të Hyjlindëses.", r"nazaret"),
    ("kana", "Kana e Galilesë", 32.746, 35.339, "Galilea", "I", "Mrekullia e parë e Krishtit; atdheu i apostullit Natanail.", r"\bkan[aë]\b.{0,12}galile"),
    ("lida", "Lida (Diospoli)", 31.951, 34.888, "Palestinë", "IV", "Varri i Shën Gjergjit Dëshmor.", r"\blid(a|ë|ës)\b|diospol"),
    ("gaza", "Gaza", 31.502, 34.467, "Palestinë", "VI", "Shën Dorotheu, Shën Varsanufi dhe Joani Profet.", r"\bgaz(a|ë|ës)\b"),
    ("damasku", "Damasku", 33.511, 36.306, "Siri", "I · VIII", "Kthimi i apostullit Pavël; Shën Joan Damaskinoi.", r"\bdamask(u|ut|un|ë)\b|damaskin(o|oi|oit)\b"),
    ("antiokia", "Antiokia", 36.202, 36.160, "Siri", "I · IV", "Aty dishepujt u quajtën për herë të parë “të krishterë”; Shën Ignati, Shën Joan Gojarti.", r"antioki"),
    ("edesa", "Edesa", 37.159, 38.792, "Mesopotami", "IV", "Shën Efrem Siriani.", r"\bedes"),
    ("nisibi", "Nisibi", 37.077, 41.215, "Mesopotami", "IV", "Atdheu i Shën Efrem Sirianit.", r"nisib"),
    ("ninevia", "Ninevia", 36.359, 43.152, "Mesopotami", "VII", "Shën Isaku Siriani, episkop i Ninevisë.", r"ninev"),
    ("tarsi", "Tarsi", 36.917, 34.895, "Kiliki", "I", "Atdheu i apostullit Pavël.", r"\btars"),
    # ---- Egjipti dhe Sinai ----
    ("aleksandria", "Aleksandria", 31.200, 29.918, "Egjipt", "I · IV", "Kisha e apostullit Mark; Shën Athanasi i Madh, Shën Kirili, Shën Katerina.", r"aleksandri"),
    ("skiti", "Shkretëtira e Skitit", 30.318, 30.350, "Egjipt", "IV–V", "Etërit e Shkretëtirës: Shën Makari, Ava Pimeni, Ava Arseni, Ava Moisiu…", r"\bskit|egjipt|tebaid|thebaid"),
    ("kolzimi", "Mali Kolzim (Shën Andoni)", 28.924, 32.348, "Egjipt", "IV", "Shpella dhe manastiri i Shën Andonit të Madh, ati i murgjërisë.", r"kolzim"),
    ("peluzi", "Peluzi", 31.042, 32.546, "Egjipt", "V", "Shën Isidori i Peluzit.", r"peluz"),
    ("sinai", "Mali Sinai", 28.556, 33.976, "Sinai", "VI–VII", "Manastiri i Shën Katerinës; Shën Joani i Shkallës.", r"\bsina[ji]"),
    # ---- Azia e Vogël ----
    ("kapadokia", "Kesaria e Kapadokisë", 38.722, 35.487, "Kapadoki", "IV", "Shën Vasili i Madh; vendi i Etërve Kapadokas.", r"kapadoki"),
    ("nazianzi", "Nazianzi", 38.318, 34.384, "Kapadoki", "IV", "Shën Grigori Teologu.", r"nazian"),
    ("nisa", "Nisa e Kapadokisë", 38.950, 34.700, "Kapadoki", "IV", "Shën Grigori i Nisës (vendndodhja e përafërt).", r"grigor\w* i nis[eë]s"),
    ("sebastia", "Sebastia", 39.750, 37.017, "Armeni e Vogël", "IV", "40 Dëshmorët e Sebastisë; Shën Vlashi.", r"sebasti"),
    ("komana", "Komana e Pontit", 40.350, 36.620, "Pont", "V", "Fjetja e Shën Joan Gojartit në mërgim (407).", r"koman(a|ë|ës)\b"),
    ("nikea", "Nikea", 40.429, 29.720, "Bitini", "IV · VIII", "Sinodi i Parë (325) dhe i Shtatë (787) Ekumenik.", r"\bnike(a|ës|ë)\b"),
    ("nikomidia", "Nikomidia", 40.766, 29.917, "Bitini", "IV", "Shën Pantelejmoni dhe shumë dëshmorë.", r"nikom[ie]di"),
    ("kalqedoni", "Kalqedoni", 40.987, 29.027, "Bitini", "V", "Sinodi i Katërt Ekumenik (451); Shën Eufemia.", r"kalqedon|kalkedon|halkedon"),
    ("efesi", "Efesi", 37.941, 27.342, "Azi", "I · V", "Apostulli Joan Teolog; Sinodi i Tretë Ekumenik (431).", r"\befes"),
    ("smirna", "Smirna", 38.419, 27.129, "Azi", "II", "Shën Polikarpi, dishepull i Joanit.", r"smirn"),
    ("mira", "Mira e Likisë", 36.259, 29.985, "Liki", "IV", "Shën Nikolla, kryepeshkop i Mirës.", r"likis"),
    ("patmosi", "Patmosi", 37.309, 26.547, "Egje", "I", "Apostulli Joan shkroi Apokalipsin.", r"patmo"),
    ("kostandinopoja", "Kostandinopoja", 41.008, 28.978, "Bizant", "IV–XV", "Kryeqyteti i Perandorisë së Krishterë; Shën Sofia; Gojarti, Teologu i Ri.", r"k[o]n?stan[dt]inopo"),
    # ---- Ballkani dhe Greqia ----
    ("athosi", "Mali i Shenjtë (Athosi)", 40.157, 24.326, "Maqedoni", "X–XXI", "Kopshti i Hyjlindëses: Lavra, Vatopedi, Iviri…", r"mal(i|in|it) (e |të )?shenjt|athos|agjiorit|agjion oros|lavr(a|ën|ës) e madhe"),
    ("selaniku", "Selaniku", 40.640, 22.944, "Maqedoni", "IV · XIV", "Shën Dhimitri dëshmor; Shën Grigor Pallamai.", r"selanik|thesalonik"),
    ("meteoret", "Meteorët", 39.721, 21.631, "Thesali", "XIV", "Manastiret mbi shkëmbinj.", r"meteor"),
    ("athina", "Athina", 37.976, 23.736, "Atikë", "I", "Pavli në Areopag; Dionisi Areopagiti.", r"athin"),
    ("korinti", "Korinti", 37.906, 22.878, "Peloponez", "I", "Kisha e themeluar nga apostulli Pavël.", r"korint"),
    ("egjina", "Egjina", 37.747, 23.428, "Egje", "XX", "Shën Nektari i Egjinës.", r"egjin"),
    ("korfuzi", "Korfuzi", 39.624, 19.922, "Jon", "IV", "Lipsanet e Shën Spiridonit të Trimithundës.", r"korfuz|kerkir"),
    ("qiproja", "Qiproja (Salamina)", 35.184, 33.903, "Qipro", "I · IV", "Apostulli Varnava; Shën Epifani; Shën Spiridoni.", r"\bq?k?ipro|salamin"),
    ("ohri", "Ohri", 41.117, 20.802, "Liqeni i Ohrit", "IX–X", "Shën Klementi i Ohrit; Kryepeshkopata e Ohrit.", r"\bohr(i|it|in)\b|\boh[eë]r"),
    ("naumi", "Shën Naumi", 40.914, 20.741, "Liqeni i Ohrit", "X", "Manastiri i Shën Naumit.", r"\bnaum"),
    ("qelija", "Manastiri i Qelies", 44.240, 19.890, "Serbi", "XX", "Shën Justin Popoviçi.", r"popovi[cç]|qelie"),
    # ---- Perëndimi ----
    ("roma", "Roma", 41.902, 12.496, "Itali", "I", "Martirizimi i apostujve Pjetër e Pavël.", r"\brom(ë|ës|a|ën|en)\b"),
    ("lioni", "Lioni", 45.760, 4.835, "Gali", "II", "Shën Ireneu, episkop i Lionit.", r"\blion(i|it)?\b"),
    ("kartagjena", "Kartagjena", 36.853, 10.323, "Afrikë", "III", "Shën Kipriani dëshmor; sinodet e Kartagjenës.", r"kartagjen"),
    # ---- Rusia ----
    ("kievi", "Kievi (Lavra e Shpellave)", 50.434, 30.557, "Rus", "XI", "Shën Antoni e Shën Theodhosi i Shpellave.", r"kiev|pe[cç]ersk"),
    ("moska", "Moska", 55.752, 37.617, "Rusi", "XIV–XIX", "Shën Filareti i Moskës.", r"mosk"),
    ("optina", "Optina", 54.053, 35.833, "Rusi", "XIX", "Pleqtë e Optinës: Shën Amvrosi…", r"optin"),
    ("sarovi", "Sarovi", 54.924, 43.318, "Rusi", "XIX", "Shën Serafimi i Sarovit.", r"sarov"),
    ("zadonsku", "Zadonsku", 52.390, 38.925, "Rusi", "XVIII", "Shën Tikhoni i Zadonskut.", r"zadonsk"),
    ("petersburgu", "Shën Petersburgu", 59.939, 30.316, "Rusi", "XIX–XX", "Shën Ignati Brianchaninov; Shën Joani i Kronshtadit.", r"peters?burg|pet[eë]rburg|kronshtad"),
    ("vyrica", "Vyrica", 59.410, 30.341, "Rusi", "XX", "Shën Serafimi i Vyricës.", r"vyric"),
    ("simferopoli", "Simferopoli", 44.952, 34.102, "Krime", "XX", "Shën Luka, kryepeshkop i Krimesë, mjek.", r"simferopol|krime"),
    # ---- Viset tona ----
    ("durresi", "Durrësi (Dyrrahu)", 41.3235, 19.4546, "Shqipëri", "I–II", "Pavli predikoi “deri në Iliri” (Rom. 15:19); Shën Asti, peshkop i Dyrrahut, dëshmor; atdheu i Shën Joan Kukuzelit.", r"durr[eë]s|dyrrah|dirrah|\biliri"),
    ("shijoni", "Manastiri i Shën Joan Vladimirit", 41.1181, 20.0228, "Elbasan · Shqipëri", "XI · XIV", "Lipsanet e Shën Joan Vladimirit, mbretit dëshmor (1016); manastiri u ngrit më 1381.", r"joan\w* vladimir|gjon\w* vladimir|elbasan|shijon"),
    ("kolkondasi", "Kolkondasi (Shën Kozmai)", 40.8030, 19.5433, "Fier · Shqipëri", "XVIII", "Shën Kozmai i Etolisë, Apostulli i Kombeve, dëshmor më 24 gusht 1779.", r"kolkond|kozma\w* i etoli|etolis"),
    ("ardenica", "Manastiri i Ardenicës", 40.8186, 19.5927, "Fier · Shqipëri", "XIII", "Manastiri i Fjetjes së Hyjlindëses (1282).", r"ardenic"),
    ("apolonia", "Manastiri i Apolonisë", 40.7204, 19.4717, "Fier · Shqipëri", "XIII", "Kisha e Shën Mërisë në Apoloni.", r"apoloni"),
    ("berati", "Berati", 40.7058, 19.9522, "Shqipëri", "VI–XVIII", "Kodikët e Beratit; ikonat e Onufrit; Shën Nikodhimi nga Vithkuqi, dëshmor në Berat (1722).", r"\berat"),
    ("bylisi", "Bylisi", 40.5422, 19.7382, "Shqipëri", "V–VI", "Bazilikat paleokristiane.", r"bylis"),
    ("voskopoja", "Voskopoja", 40.6330, 20.5888, "Korçë · Shqipëri", "XVIII", "Kishat e pikturuara, shtypshkronja dhe Akademia e Re.", r"voskopoj|moskopoj"),
    ("mesopotami", "Manastiri i Mesopotamit", 39.9057, 20.1007, "Delvinë · Shqipëri", "XIII", "Kisha e Shën Nikollës.", r"mesopotam"),
    ("butrinti", "Butrinti", 39.7461, 20.0212, "Sarandë · Shqipëri", "VI", "Pagëzimorja dhe Bazilika e Madhe.", r"butrint"),
    ("tirana", "Tirana", 41.3274, 19.8186, "Shqipëri", "XXI", "Katedralja e Ngjalljes së Krishtit, Kisha Orthodhokse Autoqefale e Shqipërisë.", r"\btiran"),
    ("korca", "Korça", 40.6186, 20.7808, "Shqipëri", "XX", "Katedralja e Ngjalljes; Mitropolia e Korçës.", r"kor[cç](a|ë|ës)\b"),
]

# Shenjtorët kryesorë të çdo vendi (për emrat mbi pika, kur sot s'ka kujtim aty)
SAINTS = {
    "jerusalemi": ["Shën Jakovi, vëllai i Zotit", "Shën Kirili i Jerusalemit"],
    "betlehemi": ["Lindja e Krishtit"],
    "nazareti": ["Ungjillëzimi i Hyjlindëses"],
    "kana": ["Apostulli Natanail"],
    "lida": ["Shën Gjergji Dëshmor"],
    "gaza": ["Shën Dorotheu i Gazës"],
    "damasku": ["Shën Joan Damaskinoi"],
    "antiokia": ["Shën Ignati Hyjprurësi", "Shën Joan Gojarti"],
    "edesa": ["Shën Efrem Siriani"],
    "nisibi": ["Shën Efrem Siriani"],
    "ninevia": ["Shën Isaku Siriani"],
    "tarsi": ["Apostulli Pavël"],
    "aleksandria": ["Shën Athanasi i Madh", "Shën Kirili i Aleksandrisë"],
    "skiti": ["Shën Makari i Madh", "Ava Pimeni"],
    "kolzimi": ["Shën Andoni i Madh"],
    "peluzi": ["Shën Isidori i Peluzit"],
    "sinai": ["Shën Joani i Shkallës", "Shën Katerina"],
    "kapadokia": ["Shën Vasili i Madh"],
    "nazianzi": ["Shën Grigori Teologu"],
    "nisa": ["Shën Grigori i Nisës"],
    "sebastia": ["40 Dëshmorët e Sebastisë", "Shën Vlashi"],
    "komana": ["Shën Joan Gojarti"],
    "nikea": ["Sinodi i Parë Ekumenik"],
    "nikomidia": ["Shën Pantelejmoni"],
    "kalqedoni": ["Shën Eufemia"],
    "efesi": ["Apostulli Joan Teolog"],
    "smirna": ["Shën Polikarpi"],
    "mira": ["Shën Nikolla"],
    "patmosi": ["Apostulli Joan Teolog"],
    "kostandinopoja": ["Shën Joan Gojarti", "Shën Simeoni Teologu i Ri"],
    "athosi": ["Shën Paisi Agjioriti", "Shën Siluani i Athosit"],
    "selaniku": ["Shën Dhimitri", "Shën Grigor Pallamai"],
    "meteoret": ["Shën Athanasi i Meteorëve"],
    "athina": ["Shën Dionisi Areopagiti"],
    "korinti": ["Apostulli Pavël"],
    "egjina": ["Shën Nektari i Egjinës"],
    "korfuzi": ["Shën Spiridoni"],
    "qiproja": ["Apostulli Varnava", "Shën Epifani"],
    "ohri": ["Shën Klementi i Ohrit"],
    "naumi": ["Shën Naumi"],
    "qelija": ["Shën Justin Popoviçi"],
    "roma": ["Apostujt Pjetër e Pavël"],
    "lioni": ["Shën Ireneu i Lionit"],
    "kartagjena": ["Shën Kipriani i Kartagjenës"],
    "kievi": ["Shën Antoni i Shpellave"],
    "moska": ["Shën Filareti i Moskës"],
    "optina": ["Shën Amvrosi i Optinës"],
    "sarovi": ["Shën Serafimi i Sarovit"],
    "zadonsku": ["Shën Tikhoni i Zadonskut"],
    "petersburgu": ["Shën Joani i Kronshtadit"],
    "vyrica": ["Shën Serafimi i Vyricës"],
    "simferopoli": ["Shën Luka i Krimesë"],
    "durresi": ["Shën Asti i Durrësit", "Shën Joan Kukuzeli"],
    "shijoni": ["Shën Joan Vladimiri"],
    "kolkondasi": ["Shën Kozmai i Etolisë"],
    "ardenica": ["Fjetja e Hyjlindëses"],
    "apolonia": ["Shën Mëria"],
    "berati": ["Shën Nikodhimi nga Vithkuqi"],
    "bylisi": ["Bazilikat e lashta"],
    "voskopoja": ["Kishat e Voskopojës"],
    "mesopotami": ["Shën Nikolla"],
    "butrinti": ["Pagëzimorja e Butrintit"],
    "tirana": ["Ngjallja e Krishtit"],
    "korca": ["Ngjallja e Krishtit"],
}

# Etërit e "Thesarit" → vendet ku jetuan / shkruan / u martirizuan, dhe shekulli
FATHERS = [
    (r"isak\w* (siri|i siris)", ["ninevia"], "VII", "jetoi dhe shkroi"),
    (r"gojart", ["antiokia", "kostandinopoja", "komana"], "IV–V", "predikoi, ishte kryepeshkop, fjeti në mërgim"),
    (r"maksim\w* rr[eë]fimtar", ["kostandinopoja"], "VII", "jetoi dhe rrëfeu besimin"),
    (r"vasil\w* i madh", ["kapadokia"], "IV", "kryepeshkop"),
    (r"paisi\w* agjiorit", ["athosi"], "XX", "jetoi si murg"),
    (r"porfir", ["athosi", "athina"], "XX", "murg në Kafsokalivi, shërbeu në Athinë"),
    (r"athanas\w* i madh", ["aleksandria"], "IV", "kryepeshkop"),
    (r"grigor\w* teolog", ["nazianzi", "kostandinopoja"], "IV", "jetoi dhe shkroi"),
    (r"grigor\w* i nis", ["nisa"], "IV", "episkop"),
    (r"nektar", ["egjina"], "XX", "themeloi manastirin dhe fjeti"),
    (r"amvros\w* i optin", ["optina"], "XIX", "plak i Optinës"),
    (r"tikhon\w* i zadonsk", ["zadonsku"], "XVIII", "jetoi"),
    (r"filaret\w* i mosk", ["moska"], "XIX", "mitropolit"),
    (r"kozma\w* i kolkond|kozma\w* i etoli", ["kolkondasi"], "XVIII", "predikoi dhe u martirizua"),
    (r"pallam", ["selaniku", "athosi"], "XIV", "kryepeshkop i Selanikut"),
    (r"serafim\w* i sarov", ["sarovi"], "XIX", "jetoi"),
    (r"serafim\w* i vyric", ["vyrica"], "XX", "jetoi"),
    (r"siluan", ["athosi"], "XX", "murg në Manastirin e Shën Pantelejmonit"),
    (r"andon\w* i madh|anton\w* i madh", ["kolzimi"], "IV", "jetoi në shkretëtirë"),
    (r"joan\w* i shkall", ["sinai"], "VII", "igumen dhe shkroi Shkallën"),
    (r"nikodim\w* agjiorit", ["athosi"], "XVIII", "shkroi Filokalinë dhe Pidalionin"),
    (r"makar\w* i madh", ["skiti"], "IV", "jetoi"),
    (r"efrem", ["nisibi", "edesa"], "IV", "jetoi dhe shkroi"),
    (r"sinklitiki", ["aleksandria"], "IV", "jetoi"),
    (r"simeon\w* teolog", ["kostandinopoja"], "X–XI", "igumen"),
    (r"evagr", ["skiti"], "IV", "jetoi në shkretëtirë"),
    (r"dorothe\w* i gaz", ["gaza"], "VI", "jetoi"),
    (r"brian[cç]aninov", ["petersburgu"], "XIX", "jetoi"),
    (r"justin popovi", ["qelija"], "XX", "jetoi"),
    (r"luka i simferopol", ["simferopoli"], "XX", "kryepeshkop"),
    (r"isidor\w* i peluz", ["peluzi"], "V", "jetoi"),
    (r"hesiki\w* i jerusalem", ["jerusalemi"], "V", "prift"),
    (r"filothe\w* i sinait", ["sinai"], "", "jetoi"),
    (r"irene\w* i lion", ["lioni"], "II", "episkop"),
    (r"ignat\w* i antioki", ["antiokia", "roma"], "I–II", "episkop, u martirizua në Romë"),
    (r"kiprian\w* i kartagjen", ["kartagjena"], "III", "episkop dhe dëshmor"),
    (r"^ava |^amma |et[eë]rit e shkret|arseni i madh", ["skiti"], "IV–V", "jetoi në shkretëtirë"),
]

# ---- Vende të tjera të shenjtorëve shqiptarë (sipas Sinaksarit të aplikacionit; koordinatat nga GeoNames) ----
PLACES += [
    ("vlora", "Vlora (Avlona)", 40.4696, 19.4838, "Shqipëri", "II–III", "Shën Elefteri, episkop i Vlorës, dhe shokët e tij; Shën Danaksi dëshmor.", r"\bvlor|avlon"),
    ("lukova", "Lukova", 39.9922, 19.9139, "Sarandë · Shqipëri", "", "Vendlindja e oshënarit Nifon.", r"lukov"),
    ("vithkuqi", "Vithkuqi", 40.5250, 20.5825, "Korçë · Shqipëri", "XVIII", "Vendlindja e Shën Nikodhimit, i cili u martirizua në Berat (1722). Këtu nderohet edhe Shën Jakovi, asket dhe martir i ri (1 nëntor).", r"vithkuq"),
    ("ulpiana", "Ulpiana e Ilirisë", 42.598, 21.180, "Dardani", "II", "Dëshmorët Flori dhe Lauri.", r"ulpian"),
]
SAINTS.update({
    "berati": ["Shën Nikodhimi nga Vithkuqi"],
    "vithkuqi": [],
    "durresi": ["Shën Asti i Durrësit", "Martirët e Durrësit", "Shën Joan Kukuzeli", "Shën Andoni Rrëfyesi", "Apostulli Qesar"],
    "butrinti": ["Shën Therini"],
    "ohri": ["Shën Klementi i Ohrit", "Shën Erasmi i Ohrit"],
    "vlora": ["Shën Elefteri i Vlorës", "Shën Danaksi"],
    "lukova": ["Shën Nifoni i Lukovës"],
    "ulpiana": ["Shën Flori dhe Lauri"],
    "kostandinopoja": ["Shën Joan Gojarti", "Shën Kristo Kopshtari"],
})

# Shenjtorët shqiptarë (data, emri, vendi, shekulli) — të gjithë nga Sinaksari i aplikacionit
ALB = [
    ("01-16", "Shën Danaksi nga Vlora, dëshmor", "vlora", "III"),
    ("02-12", "Shën Kristo Kopshtari nga Shqipëria, dëshmor i ri", "kostandinopoja", "XVIII"),
    ("04-23", "Shën Therini, dëshmor në Butrint", "butrinti", ""),
    ("05-22", "Shën Joan Vladimiri, mbret dhe dëshmor", "shijoni", "XI"),
    ("06-02", "Shën Erasmi i Ohrit dhe 20 000 dëshmorët", "ohri", "III–IV"),
    ("06-14", "Shën Nifoni nga Lukova e Shqipërisë, oshënar", "lukova", "XIV"),
    ("07-06", "Shën Asti, episkop i Durrësit, dëshmor", "durresi", "II"),
    ("07-07", "Martirët e Durrësit: Peregrini, Lukiani, Pompi, Isiki, Papia, Satornini, Gjermani", "durresi", "II"),
    ("07-10", "Shën Nikodhimi nga Vithkuqi, dëshmor në Berat", "berati", "XVIII"),
    ("08-18", "Shën Flori dhe Lauri nga Ulpiana e Ilirisë", "ulpiana", "II"),
    ("08-24", "Shën Kozmai i Etolisë, Apostulli i Kombeve", "kolkondasi", "XVIII"),
    ("10-01", "Shën Joan Kukuzeli nga Durrësi", "durresi", "XII"),
    ("11-02", "Shën Andoni Rrëfyesi, kryepiskop i Durrësit dhe i Selanikut", "durresi", "IX"),
    ("12-08", "Apostulli Qesar, episkop në Durrës", "durresi", "I"),
    ("12-15", "Shën Elefteri, episkop i Vlorës, dhe shokët", "vlora", "II"),
]

# Kishat (OpenStreetMap, ODbL) — Voskopoja, Vithkuqi dhe katedralet; m = maketa 3D (0 pa kambanore, 1, 2, "t" kambanore më vete)
CHURCHES = [
    # Voskopoja
    ("Kisha e Shën Kollit", 40.63165, 20.58921, "Voskopojë", "1721", 1),
    ("Kisha e Shën Mëhillit", 40.62912, 20.58701, "Voskopojë", "1722", 0),
    ("Kisha e Shën Thanasit", 40.63817, 20.58999, "Voskopojë", "1724", 0),
    ("Kisha e Fjetjes së Shën Mërisë", 40.63500, 20.59020, "Voskopojë", "1699", 1),
    ("Kisha e Profet Ilisë", 40.63576, 20.58340, "Voskopojë", "1751", 0),
    ("Kisha e Shën Premtes", 40.63930, 20.59379, "Voskopojë", "", 0),
    ("Kisha e Shën Harallambit", 40.62478, 20.58700, "Voskopojë", "", 0),
    ("Manastiri i Shën Prodhromit", 40.64557, 20.60288, "Voskopojë", "1632", 1),
    # Vithkuqi
    ("Kisha e Shën Gjergjit", 40.52822, 20.58836, "Vithkuq", "", 1),
    ("Kisha e Shën Kozmait", 40.53118, 20.59977, "Vithkuq", "", 0),
    ("Kisha e Shën Mërisë", 40.52465, 20.59483, "Vithkuq", "", 0),
    ("Kisha e Shën Mëhillit", 40.52754, 20.57817, "Vithkuq", "", 0),
    ("Kisha e Shën Nikodhimit", 40.52318, 20.58758, "Vithkuq", "1999", 0),
    ("Kisha e Shën Kostandinit", 40.53445, 20.58439, "Vithkuq", "", 0),
    ("Kisha e Ungjillëzimit", 40.53292, 20.58058, "Vithkuq", "", 0),
]
CATHEDRALS = [
    ("Katedralja e Ngjalljes së Krishtit", 41.32655, 19.81760, "Tiranë", "t"),
    ("Katedralja e Shën Palit dhe Shën Astit", 41.31066, 19.44880, "Durrës", 1),
    ("Kisha Orthodhokse e Lezhës", 41.78167, 19.64094, "Lezhë", 1),
    ("Katedralja e Lindjes së Zotit", 42.06866, 19.51498, "Shkodër", 1),
    ("Katedralja e Ringjalljes", 40.61574, 20.78083, "Korçë", 2),
    ("Katedralja e Shën Dhimitrit", 40.70399, 19.95622, "Berat", 1),
    ("Kisha e Shën Gjergjit", 40.72573, 19.55971, "Fier", 1),
    ("Katedralja e Ngjalljes së Krishtit", 40.08040, 20.14771, "Gjirokastër", 1),
    ("Kisha e Shën Mërisë", 41.11550, 20.08037, "Elbasan", 0),
]

# Emri i shkurtër që del te pika në hartë (vetëm pika + emri)
ALB_SHORT = {
    "01-16": "Shën Danaksi", "02-12": "Shën Kristo Kopshtari", "04-23": "Shën Therini",
    "05-22": "Shën Joan Vladimiri", "06-02": "Shën Erasmi i Ohrit", "06-14": "Shën Nifoni i Lukovës",
    "07-06": "Shën Asti i Durrësit", "07-07": "Martirët e Durrësit", "07-10": "Shën Nikodhimi nga Vithkuqi",
    "08-18": "Shën Flori dhe Lauri", "08-24": "Shën Kozmai i Etolisë", "10-01": "Shën Joan Kukuzeli",
    "11-02": "Shën Andoni Rrëfyesi", "12-08": "Apostulli Qesar", "12-15": "Shën Elefteri i Vlorës",
}

# ---- Shtesa nga burime orthodhokse (OCA; J. Sanidopoulos, Mystagogy; Wikipedia/OrthodoxWiki) ----
PLACES += [
    ("policani", "Poliçani i Pogonit", 40.1300, 20.3503, "Gjirokastër · Shqipëri", "XVII–XVIII",
     "Shën Sofiani, episkop i Drinopojës († 26 nëntor 1711), i nderuar si shenjtor vendas; reliktet e tij ruhen në kishën e Kryeengjëjve në Poliçan.", r"poli[çc]an"),
    ("pojani", "Pojani i Korçës", 40.72583, 20.8375, "Korçë · Shqipëri", "XIX",
     "Vendlindja e Shën Niketës, dëshmor i ri, i varur në Sera të Shtunën e Madhe të vitit 1808.", r"\bpojan"),
    ("krusedoli", "Manastiri i Krushedollit", 45.1200, 19.9400, "Serbi", "XV–XVI",
     "Shën Angjelina, nga familja shqiptare e Arianitëve (lindi rreth 1440), murgeshë; reliktet e saj ruhen në manastirin e Krushedollit.", r"kru[sš]edol"),
]
SAINTS.update({
    "policani": ["Shën Sofiani i Drinopojës"],
    "pojani": ["Shën Niketa nga Pojani"],
    "krusedoli": ["Shën Angjelina Arianiti"],
})
ALB += [
    ("04-04", "Shën Niketa nga Pojani i Korçës, dëshmor i ri në Sera", "pojani", "XIX"),
    ("07-30", "Shën Angjelina Arianiti, murgeshë, nga familja shqiptare e Arianitëve", "krusedoli", "XV–XVI"),
    ("11-26", "Shën Sofiani, episkop i Drinopojës, nga Poliçani i Pogonit", "policani", "XVIII"),
]
ALB.sort(key=lambda a: a[0])
ALB_SHORT.update({"04-04": "Shën Niketa nga Pojani", "07-30": "Shën Angjelina Arianiti", "11-26": "Shën Sofiani i Drinopojës"})

# ---- Shtesa 2: shenjtorë me origjinë shqiptare (Sinaksari i aplikacionit, 23 shtator; J. Sanidopoulos) ----
PLACES += [
    ("konica", "Konica e Epirit", 40.0453, 20.7483, "Epir (sot Greqi)", "XIX",
     "Vendlindja e Shën Joanit, dëshmor i ri, i lindur mysliman, i cili u martirizua për Krishtin (sipas Sinaksarit: në Agrinio të Etolisë, 1824).", r"konic"),
    ("faistosi", "Faistosi i Kretës", 35.0510, 24.8140, "Kretë", "XIX",
     "Shën Joan Dragati, ushtar shqiptar (Arnaut-Janis), që jetoi në Agios Ioannis të Faistosit; fjeti më 1845.", r"faisto"),
]
SAINTS.update({"konica": ["Shën Joani nga Konica"], "faistosi": ["Shën Joan Dragati"]})
ALB += [
    ("09-23", "Shën Joani nga Konica, dëshmor i ri, i lindur mysliman", "konica", "XIX"),
    ("05-19", "Shën Joan Dragati (Arnaut-Janis), ushtar shqiptar në Kretë", "faistosi", "XIX"),
]
ALB.sort(key=lambda a: a[0])
ALB_SHORT.update({"09-23": "Shën Joani nga Konica", "05-19": "Shën Joan Dragati"})

# ---- Shën Jakovi i Vithkuqit (1 nëntor; Sinaksari: asket dhe martir i ri, me nxënësit, u varën më 1520) ----
SAINTS["vithkuqi"] = ["Shën Jakovi"]
ALB += [("11-01", "Shën Jakovi, asket dhe martir i ri, me nxënësit Jakov dhjakun dhe Dhionis murgun", "vithkuqi", "XVI")]
ALB.sort(key=lambda a: a[0])
ALB_SHORT["11-01"] = "Shën Jakovi"
