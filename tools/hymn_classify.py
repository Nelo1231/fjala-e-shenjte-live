# -*- coding: utf-8 -*-
"""Klasifikimi i himneve të gjetura: gjuha/stacioni, interpretuesi (c), shenja bizantine (b), prova liturgjike."""
import re

# (regex mbi «titull + kanal», emri i interpretuesit/korit, stacioni ose None, bizantin 1/0/None)
PERF = [
    (r"kabarn[oó]s|καβαρν|Κάβαρν|Καβαρν", "Nikodimos Kabarnos", "el", 1),
    (r"stanitsas|στανίτσα|στανιτσα|Στανίτσ", "Thrasyvoulos Stanitsas", "el", 1),
    (r"nafpliotis|ναυπλι[ωώ]τ|Nafplio", "Iakovos Nafpliotis", "el", 1),
    (r"lycourgos|lykourgos|angelopoulos|αγγελόπουλ|Αγγελοπουλ|organum|ελληνική βυζαντινή χορωδία", "Lycourgos Angelopoulos · Greek Byzantine Choir", "el", 1),
    (r"taliadoros|ταλιαδώρ|Ταλιαδωρ", "Charilaos Taliadoros", "el", 1),
    (r"karamanis|καραμάνη|Καραμάν", "Athanasios Karamanis", "el", 1),
    (r"chatzimarkos|hatzimarkos|χατζημάρκ|Χατζημαρκ", "Manolis Chatzimarkos", "el", 1),
    (r"tsamkiran|τσαμκιρ|Τσαμκιρ", "Matthaios Tsamkiranis", "el", 1),
    (r"sourlantz|σουρλαντζ|Σουρλαντζ", "Dimitrios Sourlantzis", "el", 1),
    (r"gaitanos|γαϊτάν|Γαϊτάν", "Petros Gaitanos", "el", 1),
    (r"kanellos|κανέλλ|Κανελλ", "Spyros Kanellos", "el", 1),
    (r"vasilikos|βασιλικ[οό]ς|Βασιλικός", "Theodoros Vasilikos", "el", 1),
    (r"stathis|στάθη[ςv]|Στάθη", "Gregorios Stathis", "el", 1),
    (r"arvanitis|αρβανίτη|Αρβανιτ", "Ioannis Arvanitis", "el", 1),
    (r"daniilid|δανιηλίδ|δανιηλαίω|Δανιηλ", "Daniilidon Sisterhood", "el", 1),
    (r"ormylia|ορμύλια|Ορμυλι", "Ormylia Monastery Nuns", "el", 1),
    (r"tropos|τρόπος.*χορ|Χορός Ψαλτών", "Tropos Byzantine Choir", "el", 1),
    (r"μαΐστορες|maistores|μαΐστωρ", "Maistores tis Psaltikis Technis", "el", 1),
    (r"ρωμανός ο μελωδός|Romanos the Melodist|Ρωμανός ο Μελωδός", "Romanos the Melodist Choir", "el", 1),
    (r"simonopetra|σιμωνόπετρα|σίμωνος πέτρα|Σιμωνοπετρ|Σιμωνόπετρ|Σίμωνος", "Simonopetra Monastery", "athos", 1),
    (r"vatopedi|vatopaidi|βατοπα[ιί]δ|Βατοπα", "Vatopedi Monastery", "athos", 1),
    (r"docheiariou|δοχειαρ|Δοχειαρ", "Docheiariou Monastery", "athos", 1),
    (r"xenophontos|ξενοφ[ωώ]ντ|Ξενοφ", "Xenophontos Monastery", "athos", 1),
    (r"gregoriou|γρηγορίου.*(μον|athos|όρο)|Μονή Γρηγορίου", "Gregoriou Monastery", "athos", 1),
    (r"pantokrator|παντοκράτορ|Παντοκρατ", "Pantokrator Monastery", "athos", 1),
    (r"iviron|ιβήρων|Ιβήρων", "Iviron Monastery", "athos", 1),
    (r"chilandar|hilandar|χιλανδαρ|Хиландар|Хиландарск", "Hilandar Monastery", "sr", 1),
    (r"koutloumousi|κουτλουμ|Κουτλουμ", "Koutloumousi Monastery", "athos", 1),
    (r"philotheou|φιλοθέου|Φιλοθέου", "Philotheou Monastery", "athos", 1),
    (r"great lavra|μεγίστης λαύρας", "Great Lavra Monastery", "athos", 1),
    (r"cappella romana", "Cappella Romana", "el", 1),
    (r"boston byzantine", "Boston Byzantine Choir", "en", 1),
    (r"anchiskhati|ანჩისხატ|anchisxati|Anchisxati", "Anchiskhati Choir", "ka", 1),
    (r"basiani|ბასიანი", "Basiani Ensemble", "ka", 1),
    (r"rustavi|რუსთავი", "Rustavi Ensemble", "ka", 1),
    (r"sameba|სამების|Holy Trinity Cathedral.*(Tbilisi|Georgia)", "Sameba Cathedral Choir", "ka", 1),
    (r"shavnabada|შავნაბადა", "Shavnabada Monastery Choir", "ka", 1),
    (r"sakhioba|საქიობა|Sakhioba", "Sakhioba", "ka", 1),
    (r"svetitskhoveli|სვეტიცხოვლ|სვეტიცხოველ|Svetitskhoveli", "Svetitskhoveli Choir", "ka", 1),
    (r"gelati|გელათ", "Gelati Tradition", "ka", 1),
    (r"zedashe|ზედაშე", "Zedashe", "ka", 1),
    (r"mtiebi|მთიები", "Mtiebi", "ka", 1),
    (r"iveron|iviron.*(sisters|nuns)|ივერონ|SISTERS OF THE IVERON", "Iveron Monastery Sisters", "ka", 1),
    (r"ilia ii|ილია მეორე|patriarch ilia|საქართველოს საპატრიარქო|Patriarchate of Georgia|Georgian Patriarchate", "Georgian Patriarchate", "ka", 1),
    (r"erkomaishvili|ერქომაიშვილ", "Anzor Erkomaishvili", "ka", 1),
    (r"tronos|Tronos", "Grupul Psaltic Tronos", "ro", 1),
    (r"stavropoleos", "Stavropoleos Monastery", "ro", 1),
    (r"byzantion|Byzantion", "Byzantion Iași", "ro", 1),
    (r"putna", "Putna Monastery", "ro", 1),
    (r"sf\.? roman melodul|roman melodul", "Corul Psaltic Sf. Roman Melodul", "ro", 1),
    (r"divna|melodi|melόdi|Дивна", "Divna Ljubojević · Melodi", "sr", 1),
    (r"kovilj|Ковиљ", "Kovilj Monastery", "sr", 1),
    (r"mojsije petrović|Мојсије Петровић|Mojsije Petrovic|Мојсије", "Mojsije Petrović Choir", "sr", 1),
    (r"decani|dečani|Дечани|Dečani", "Visoki Dečani", "sr", 1),
    (r"žiča|zica|Žiče|Жича", "Žiča Monastery", "sr", 1),
    (r"studenica|Студеница", "Studenica Monastery", "sr", 1),
    (r"bigorski|бигорски|Бигорск", "Bigorski Monastery", "mk", 1),
    (r"kukuzel|кукузел|Кукузел|Kukuzel", None, None, 1),   # emri sipas kanalit; stacioni sipas shkrimit
    (r"valaam|валаам", "Valaam Monastery Choir", "ru", None),
    (r"sretensk|сретенск|Sretensky", "Sretensky Monastery Choir", "ru", None),
    (r"novospassk|новоспасск", "Novospassky Monastery Choir", "ru", None),
    (r"trinity.sergi|троице.сергиев|сергиевой лавры|Sergiev", "Trinity-Sergius Lavra Choir", "ru", None),
    (r"christ the saviour|храма христа спасителя|Moscow Patriarch", "Moscow Patriarchate Choir", "ru", None),
    (r"optina|оптин", "Optina Pustyn Choir", "ru", None),
    (r"pskov|псково", "Pskov-Caves Monastery Choir", "ru", None),
    (r"donsk|донско", "Donskoy Monastery Choir", "ru", None),
    (r"st\.? tikhon", "St. Tikhon's Monastery Choir", "en", None),
    (r"jordanville", "Holy Trinity Monastery Jordanville", "en", None),
    (r"mount lebanon|جبل لبنان", "Mount Lebanon Choir", "ar", 1),
    (r"balamand|البلمند", "Balamand Monastery Choir", "ar", 1),
    (r"sons of antioch", "Sons of Antioch", "ar", 1),
    (r"shën joan kukuzeli|shen joan kukuzeli|kori bizantin|Shkolla e Muzik", "Kori Bizantin Shën Joan Kukuzeli", "sq", 1),
]
PERF_RX = [(re.compile(r, re.I), n, l, b) for r, n, l, b in PERF]

BYZ = re.compile(r"byzantin|βυζαντιν|ψαλτ|ψάλλ|psaltic|psaltik|ήχος|ηχος|ἦχος|\btone\s*[1-8]|\bmode\s*[1-8]|glasul|\bglas\b|глас|знамен|znamenn|византи|візант|بيزنط|لحن|bizantin|bizant|vizantij|pojanje|појање|пеење|пење|athos|άγιον όρος|αγιορειτ|kabarnos|stanitsas|ტაძრ|საგალობ|გალობ", re.I)

LIT = re.compile(
    r"ήχος|ηχος|ἦχος|απολυτ[ίι]κ|κοντ[άα]κ|τροπ[άα]ρι|κανών|καταβασ|χερουβικ|άξιον|αξιον|θεοτόκε|υπερμάχ|μεγαλυν|δοξολογ|δοξαστικ|ευλογητάρ|προκείμεν|κοινωνικ|ιδιόμελ|στιχηρ|ψαλμ|παράκλησ|ακάθιστ|χαιρετισμ|επιτάφι|εγκώμι|ψάλλ|ψαλτ|πολυέλε|τρισάγι|άγιος ο θεός|κύριε ελέησον|χριστός ανέστη|χριστός γενν|φως ιλαρόν|δυνάμεις|σιγησάτω|ύμνο|λειτουργικ|μέλος|αναστάσιμ|αινείτε|τη υπερμάχω|αγνή παρθένε|"
    r"agni parthene|axion|theotoke|ypermacho|apolyt|kontak|cherub|kyrie|christos anesti|christos genate|doxa|megalyn|trisagion|agios o theos|byzantine|psalt|tropar|\btone\b|\bmode\b|paraklesis|akathist|epitaph|orthodox|stichera|canon|matins|vespers|alleluia|theotokos|nativity|pascha|resurrection|chant|hymn|liturgy|psalm|"
    r"heruvic|troparul|condac|glasul|bizantin|cântar|cantar|pricesn|acatist|prohod|paraclis|hristos a|liturghi|binecuv|îngerul|născătoare|aliluia|stihir|polieleu|catavasi|irmos|"
    r"херувим|достойно|тропар|кондак|стихир|ирмос|глас|знамен|распев|пение|песнопе|богородиц|воскрес|свят|свете тихий|аллилуия|литург|вечерн|утрен|акафист|псалом|господи|помилуй|пасх|рожд|благослови|ангел вопи|појање|пеење|црквен|црковн|църковн|хор|химн|молитв|отче наш|хвалите|"
    r"pojanje|crkven|himna|vaskrs|bogorodice|heruvimsk|dostojno|gospode|vizantij|božić|hristos vaskrse|otče|"
    r"ترتيل|ترنيم|ترانيم|تراتيل|تسبح|لحن|المسيح قام|قدوس|والدة|الميلاد|القيامة|الشاروبيم|مجدل|بيزنط|جوقة|"
    r"საგალობ|გალობ|ღმერთ|ღვთისმშობ|ქრისტე|უფალ|წმიდა|ქერუბიმ|ღირს|მამაო ჩვენო|ალილუია|ალელუია|გუნდ|მგალობ|ხმა|ტაძრ|მონასტერ|აღდგომ|შობ|ვნების|"
    r"qerubim|cherubim|ts.?mindao|ghmerto|ghvtis|qriste|shen khar|venakhi|romelni|sagalobel|gandagana|"
    r"himn|bizantin|lutje|psal|krishti|hyjlind|apolitik|tingull|kreshm|pashk|liturgji|lavd|shenjt|lumurim|zot", re.I)

GEO_FOLK = re.compile(r"chakrulo|ჩაკრულო|mravalzhamier|მრავალჟამიერ.*(suprat|სუფრ)|suliko|სულიკო|tsin.?tsqaro|trio mandili|ხალხური|folk|სიმღერა|ლექსი|arabic|aramaic|არამეულ|ave maria|dancing|ცეკვ|work song|lazhghvash|gandagana|ganda?gana|hunting|ნადირ|love song|სიყვარულ|supra|table song|wedding|ქორწილ|svanuri|სვანურ|lile|ლილე|khasanbegura|krimanchuli|კრიმანჭულ|mgzavrebi|მგზავრებ|orovela|ოროველა", re.I)
# kodi i gjuhës nga shkrimi
GEO = re.compile(r"[\u10a0-\u10ff]")
GRK = re.compile(r"[\u0370-\u03ff\u1f00-\u1fff]")
CYR = re.compile(r"[\u0400-\u04ff]")
ARB = re.compile(r"[\u0600-\u06ff]")
ATHOS_RX = re.compile(r"athos|άγιον όρος|αγιορειτ|μονή (βατοπα|σιμων|δοχει|ξενοφ|γρηγορ|παντοκρ|κουτλουμ|φιλοθ|διονυσ|ιβήρων|χιλανδ|μεγίστης|σταυρονικ|καρακάλ|αγίου παύλου|ζωγράφου|δοχειαρίου)|ι\.μ\.? ?(βατοπ|σιμων|δοχ|ξενοφ|γρηγ|παντοκρ|κουτλ|φιλοθ|ιβήρ|χιλ)|simonopetra|σιμωνόπετρα|vatop|βατοπα|docheiar|δοχειαρ|xenophon|ξενοφ|χιλανδ|hilandar|karyes|καρυές|πρωτάτο|iviron|ιβήρων", re.I)


NAT = re.compile(r"(serbian|srpsk|српск|србск|bulgarian|българск|bulgar|macedonian|македонск|russian|русск|ukrainian|slavonic|церковнославян|romanian|românesc|rumun|greek|ελληνικ|arabic|lebanon|antioch|beirut|damascus|albanian|shqip|georgian|gruzin)", re.I)
NATL = {"serbi": "sr", "srpsk": "sr", "српск": "sr", "србск": "sr", "bulga": "bg", "бълга": "bg", "maced": "mk", "македо": "mk", "russi": "ru", "русск": "ru", "ukrai": "ru", "slavo": "ru", "церко": "ru", "roman": "ro", "românes": "ro", "rumun": "ro", "greek": "el", "ελλην": "el", "arabi": "ar", "leban": "ar", "antio": "ar", "beiru": "ar", "damas": "ar", "alban": "sq", "shqip": "sq", "georg": "ka", "gruzi": "ka"}
def natl(w):
    w = w.lower()
    for k, v in NATL.items():
        if w.startswith(k[:4]): return v
    return "en"


GRK_TR = re.compile(r"agni parthene|axion|theotok|ypermach|christos anesti|kyrie|apolyt|kontak|tropar|ichos|echos|cherouvik|kratim|paraklis|kabarnos|stanitsas|byzantine", re.I)


def classify(title, author, qlang):
    """→ (lang, performer, byz)"""
    txt = title + " | " + author
    perf = lang = byz = None
    for rx, n, l, b in PERF_RX:
        if rx.search(txt):
            perf, lang, byz = n, l, b
            break
    if GEO.search(title) or GEO.search(author):
        lang = "ka"
    elif lang is None:
        if GRK.search(title):
            lang = "athos" if ATHOS_RX.search(txt) else "el"
        elif ARB.search(title):
            lang = "ar"
        elif CYR.search(title):
            nat = NAT.search(txt)
            if nat: lang = natl(nat.group(1))
            elif re.search(r"[ѓќѕ]", title): lang = "mk"
            elif re.search(r"[ћђ]|ј", title): lang = "sr"
            elif re.search(r"[ыэё]", title): lang = "ru"
            elif re.search(r"[а-я]ъ[а-я]", title.lower()): lang = "bg"
            elif qlang in ("sr", "mk", "bg", "ru"): lang = qlang
            else: lang = "ru"
        else:
            nat = NAT.search(txt)
            if nat:
                lang = natl(nat.group(1))
            elif qlang in ("sq", "ro", "sr", "mk", "bg", "en"):
                lang = qlang
            elif qlang in ("el", "athos") and GRK_TR.search(txt):
                lang = "athos" if ATHOS_RX.search(txt) else "el"
            else:
                lang = "en"
    if lang == "athos" and not ATHOS_RX.search(txt) and perf is None:
        lang = "el"
    if perf is None:
        a = re.sub(r"\s*-\s*Topic$", "", author or "").strip()
        a = re.sub(r"\s*(official( channel)?|vevo|tv|channel)$", "", a, flags=re.I).strip()
        perf = a[:60] if a and not re.match(r"^(release|various artists|youtube|unknown)$", a, re.I) else ""
    if byz is None:
        byz = 1 if (lang in ("sq", "el", "athos", "ka") or BYZ.search(txt)) else 0
    perf = re.sub(r"\s+", " ", (perf or "").replace("\u2631", "").replace("\u2671", "")).strip(" \"'")
    if re.match(r"^(kori bizantin|shkolla e muzik|kori radio)", perf, re.I): perf = "Kori Bizantin Shën Joan Kukuzeli"
    elif re.match(r"^orthodox christian chants", perf, re.I): perf = "Orthodox Christian Chants"
    return lang, perf, int(bool(byz))
