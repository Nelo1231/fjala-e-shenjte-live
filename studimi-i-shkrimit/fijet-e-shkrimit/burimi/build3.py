import csv,json,sys
R='/home/claude/scrollmapper/bible_databases/'
def counts(fn):
    bk={}
    for r in csv.DictReader(open(R+'formats/csv/'+fn,encoding='utf-8')):
        d=bk.setdefault(r['Book'],{});c=int(r['Chapter']);v=int(r['Verse']);d[c]=max(d.get(c,0),v)
    return {b:[d[c] for c in sorted(d)] for b,d in bk.items()}
K=counts('KJV.csv');KA=counts('KJVA.csv');LX=counts('FreLXX.csv')
# kodi, emri, shkurt, seksioni, burimi i numërimit, kodi OpenBible, kodi te «Së bashku» (bible.com 292)
B=[
("GEN","Zanafilla","Zan",0,"K:Genesis","Gen","GEN"),("EXO","Eksodi","Eks",0,"K:Exodus","Exod","EXO"),("LEV","Levitiku","Lev",0,"K:Leviticus","Lev","LEV"),("NUM","Numrat","Num",0,"K:Numbers","Num","NUM"),("DEU","Ligji i Përtërirë","LiP",0,"K:Deuteronomy","Deut","DEU"),
("JOS","Jozuehu","Joz",1,"K:Joshua","Josh","JOS"),("JDG","Gjyqtarët","Gjy",1,"K:Judges","Judg","JDG"),("RUT","Ruta","Rut",1,"K:Ruth","Ruth","RUT"),("1SA","1 Mbretërve","1 Mb",1,"K:I Samuel","1Sam","1SA"),("2SA","2 Mbretërve","2 Mb",1,"K:II Samuel","2Sam","2SA"),("1KI","3 Mbretërve","3 Mb",1,"K:I Kings","1Kgs","1KI"),("2KI","4 Mbretërve","4 Mb",1,"K:II Kings","2Kgs","2KI"),("1CH","1 Kronikave","1 Kr",1,"K:I Chronicles","1Chr","1CH"),("2CH","2 Kronikave","2 Kr",1,"K:II Chronicles","2Chr","2CH"),("EZR","Ezra","Ezr",1,"K:Ezra","Ezra","EZR"),("NEH","Nehemia","Neh",1,"K:Nehemiah","Neh","NEH"),
("1ES","1 Ezra","1 Ez",1,"L:I Esdras",None,"1ES"),("TOB","Tobia","Tob",1,"L:Tobit",None,"TOB"),("JDT","Judita","Jdt",1,"L:Judith",None,"JDT"),("EST","Estera","Est",1,"K:Esther","Esth","ESG"),("ADE","Shtesat e Esterës","ShEst",1,"X:ADE",None,"ESG"),
("1MA","1 Makabenjve","1 Mak",1,"L:I Maccabees",None,"1MA"),("2MA","2 Makabenjve","2 Mak",1,"L:II Maccabees",None,"2MA"),("3MA","3 Makabenjve","3 Mak",1,"L:III Maccabees",None,"3MA"),
("JOB","Jobi","Job",2,"K:Job","Job","JOB"),("PSA","Psalmet","Ps",2,"K:Psalms","Ps","PSA"),("PS2","Psalmi 151","Ps 151",2,"X:PS2",None,None),("PRO","Fjalët e Urta","FjU",2,"K:Proverbs","Prov","PRO"),("ECC","Predikuesi","Pred",2,"K:Ecclesiastes","Eccl","ECC"),("SNG","Kënga e Këngëve","KK",2,"K:Song of Solomon","Song","SNG"),("WIS","Urtësia e Solomonit","Urt",2,"L:Wisdom",None,"WIS"),("SIR","Siraku","Sir",2,"L:Sirach",None,"SIR"),
("ISA","Isaia","Is",3,"K:Isaiah","Isa","ISA"),("JER","Jeremia","Jer",3,"K:Jeremiah","Jer","JER"),("LAM","Vajtimet","Vaj",3,"K:Lamentations","Lam","LAM"),("BAR","Baruku","Bar",3,"L:Baruch",None,"BAR"),("LJE","Letra e Jeremisë","LJer",3,"L:Epistle of Jeremiah",None,None),("EZK","Jezekieli","Jez",3,"K:Ezekiel","Ezek","EZK"),("DAN","Danieli","Dan",3,"K:Daniel","Dan","DAG"),("S3Y","Kënga e tre djemve","K3D",3,"X:S3Y",None,None),("SUS","Suzana","Suz",3,"X:SUS",None,None),("BEL","Beli dhe Dragoi","Bel",3,"X:BEL",None,None),
("HOS","Osea","Os",4,"K:Hosea","Hos","HOS"),("JOL","Joeli","Jl",4,"K:Joel","Joel","JOL"),("AMO","Amosi","Am",4,"K:Amos","Amos","AMO"),("OBA","Abdia","Ab",4,"K:Obadiah","Obad","OBA"),("JON","Jona","Jon",4,"K:Jonah","Jonah","JON"),("MIC","Mikea","Mik",4,"K:Micah","Mic","MIC"),("NAM","Naumi","Na",4,"K:Nahum","Nah","NAM"),("HAB","Habakuku","Hab",4,"K:Habakkuk","Hab","HAB"),("ZEP","Sofonia","Sof",4,"K:Zephaniah","Zeph","ZEP"),("HAG","Hagai","Hag",4,"K:Haggai","Hag","HAG"),("ZEC","Zakaria","Zak",4,"K:Zechariah","Zech","ZEC"),("MAL","Malakia","Mal",4,"K:Malachi","Mal","MAL"),
("MAN","Lutja e Manasit","Man",5,"X:MAN",None,None),("4MA","4 Makabenjve","4 Mak",5,"L:IV Maccabees",None,None),
("MAT","Mattheu","Mt",6,"K:Matthew","Matt","MAT"),("MRK","Marku","Mk",6,"K:Mark","Mark","MRK"),("LUK","Llukai","Lk",6,"K:Luke","Luke","LUK"),("JHN","Joani","Jn",6,"K:John","John","JHN"),
("ACT","Veprat","Vep",7,"K:Acts","Acts","ACT"),
("ROM","Romakëve","Rom",8,"K:Romans","Rom","ROM"),("1CO","1 Korinthianëve","1 Ko",8,"K:I Corinthians","1Cor","1CO"),("2CO","2 Korinthianëve","2 Ko",8,"K:II Corinthians","2Cor","2CO"),("GAL","Galatianëve","Gal",8,"K:Galatians","Gal","GAL"),("EPH","Efesianëve","Ef",8,"K:Ephesians","Eph","EPH"),("PHP","Filipianëve","Fil",8,"K:Philippians","Phil","PHP"),("COL","Kolosianëve","Kol",8,"K:Colossians","Col","COL"),("1TH","1 Thesalonikasve","1 Th",8,"K:I Thessalonians","1Thess","1TH"),("2TH","2 Thesalonikasve","2 Th",8,"K:II Thessalonians","2Thess","2TH"),("1TI","1 Timotheut","1 Ti",8,"K:I Timothy","1Tim","1TI"),("2TI","2 Timotheut","2 Ti",8,"K:II Timothy","2Tim","2TI"),("TIT","Titit","Tit",8,"K:Titus","Titus","TIT"),("PHM","Filimonit","Flm",8,"K:Philemon","Phlm","PHM"),("HEB","Hebrenjve","Heb",8,"K:Hebrews","Heb","HEB"),
("JAS","Jakovi","Jak",9,"K:James","Jas","JAS"),("1PE","1 Petros","1 Pe",9,"K:I Peter","1Pet","1PE"),("2PE","2 Petros","2 Pe",9,"K:II Peter","2Pet","2PE"),("1JN","1 Joanit","1 Jn",9,"K:I John","1John","1JN"),("2JN","2 Joanit","2 Jn",9,"K:II John","2John","2JN"),("3JN","3 Joanit","3 Jn",9,"K:III John","3John","3JN"),("JUD","Judha","Jud",9,"K:Jude","Jude","JUD"),
("REV","Zbulesa","Zb",10,"K:Revelation of John","Rev","REV")]
X={"ADE":([13,12,6,18,19,16,24],10),"PS2":([5],1),"S3Y":([68],1),"SUS":([64],1),"BEL":([42],1),"MAN":([15],1)}
DK={"1ES","TOB","JDT","ADE","1MA","2MA","3MA","PS2","WIS","SIR","BAR","LJE","S3Y","SUS","BEL","MAN","4MA"}
books=[];start={};T=0;OBI={}
for i,(c,n,a,s,src,ob,sb) in enumerate(B):
    k,name=src.split(':',1)
    if k=='K': ch=K[name];f=1
    elif k=='L': ch=LX[name];f=1
    else: ch,f=X[name]
    books.append({"c":c,"n":n,"a":a,"s":s,"dk":c in DK,"f":f,"ch":ch,"sb":sb})
    start[c]=T;T+=sum(ch)
    if ob: OBI[ob]=i
print('books',len(books),'verses',T,file=sys.stderr)
cs=[]
for b in books:
    o=[];t=start[b['c']]
    for n in b['ch']: o.append(t);t+=n
    cs.append(o)
def vi(ref):
    b,c,v=ref.split('.');bi=OBI[b];bk=books[bi];c=int(c);v=int(v)
    if c<1 or c>len(bk['ch']): return None
    return cs[bi][c-1]+min(v,bk['ch'][c-1])-1
links=[]
for i,l in enumerate(open(R+'sources/extras/cross_references.txt',encoding='utf-8')):
    if i==0: continue
    a,b,v=l.rstrip('\n').split('\t')[:3];v=int(v)
    if v<3: continue
    fa=vi(a)
    if '-' in b: x,y=b.split('-');tb=vi(x);te=vi(y)
    else: tb=te=vi(b)
    if None in (fa,tb,te) or te<tb: continue
    links.append((fa,tb,min(te-tb,99),v))
links.sort()
def write(fn,rows):
    out=[];pa=0
    for a,b,n,v in rows: out.append(f"{a-pa},{b-a},{n},{v}");pa=a
    open(fn,'w').write('\n'.join(out))
write('/home/user/v3/top.csv',[r for r in links if r[3]>=10])
write('/home/user/v3/rest.csv',[r for r in links if r[3]<10])
json.dump(books,open('/home/user/v3/books.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print('links',len(links),file=sys.stderr)
