# -*- coding: utf-8 -*-
"""Gallery-only, date-scoped duplicate detection. Never deletes media/source rows.
Exact identities (same canonical URL, byte hash, or identical decoded RGBA pixels)
are grouped automatically. Perceptual candidates are logged for manual visual review,
never automatically suppressed. Previously visually confirmed groups are preserved.
"""
import argparse
import collections
import datetime
import hashlib
import json
import os
import re
import tempfile
import urllib.parse
from pathlib import Path
from PIL import Image, ImageOps

OWN = ("https://nelo1231.github.io/fjala-e-shenjte-live/",
       "https://fjala.pages.dev/",
       "https://raw.githubusercontent.com/Nelo1231/fjala-e-shenjte-live/main/")
DATE = re.compile(r"^20\d\d-\d\d-\d\d$")
AI = re.compile(r"\b(?:ai-generated|made with ai|krijuar me ai|gjeneruar me ai|midjourney|dall[ -]?e)\b", re.I)
RANK = [r"krisht|zot(it)?\b|shpëtimtar|pantokrator|ngjallj|lindja e krishtit|shpërfytyrim|pagëzimi i zotit|kryqi", r"hyjlindës|virgjër|shën mari|zonja", r"kremt|festa|e kremtja|synaksi|sinaks", r"pagëzor|prodrom", r"apostu|ungjilltar", r"kryepisk|episkop|patriark|hierark|mitropolit|papa", r"dëshmor|martir", r"murg|asket|i nderuar|e nderuar|shenjtëror"]
RANK = [re.compile(x,re.I) for x in RANK]

def canonical(file):
    """Canonicalize only known aliases and straightforward Wikimedia resizes."""
    if not isinstance(file, str):
        return ""
    for prefix in OWN:
        if file.startswith(prefix):
            p = urllib.parse.unquote(file[len(prefix):].split("?", 1)[0].split("#", 1)[0])
            return p if all(x not in (".", "..") for x in p.split("/")) else file
    if re.match(r"^/?(?:img|data)/", file):
        p = urllib.parse.unquote(file.lstrip("/").split("?", 1)[0].split("#", 1)[0])
        return p if all(x not in (".", "..") for x in p.split("/")) else file
    u = urllib.parse.urlsplit(file)
    if u.scheme == "https" and u.netloc in ("upload.wikimedia.org", "thumb.wikimedia.org"):
        p = urllib.parse.unquote(u.path)
        query = urllib.parse.parse_qsl(u.query, keep_blank_values=True)
        if not all(k.startswith("utm_") for k,v in query): return file
        thumb = re.match(r"^/wikipedia/commons/thumb/([0-9a-f]/[0-9a-f]{2}/[^/]+)/\d+px-([^/]+)$", p)
        if thumb:
            p = "/wikipedia/commons/" + thumb.group(1)
        if re.match(r"^/wikipedia/commons/[0-9a-f]/[0-9a-f]{2}/[^/]+$", p):
            return "https://upload.wikimedia.org" + p
    return file

def verified(x):
    def https(s):
        if not isinstance(s,str): return False
        u=urllib.parse.urlsplit(s)
        return u.scheme=="https" and bool(u.hostname) and not u.username and not u.password
    return (x.get("verified") is True and all(isinstance(x.get(k),str) and x[k].strip() for k in ("saintId","author","license")) and https(x.get("file")) and https(x.get("source"))) or (x.get("publicByAuthor") is True and any(x.get("file","").startswith(p+d) for p in OWN[:1] for d in ("data/admin/img/","img/admin/")))

def gallery_rows(root,layer):
    hidden=set(layer.get("hide",[]))
    rows=[]
    for m in range(1,13):
        f=root/"data"/f"imazhet_{m:02}.json"
        if not f.exists(): continue
        for x in json.loads(f.read_text(encoding="utf-8")).get("images",[]):
            file=x.get("file",""); day=x.get("dita","")
            if DATE.fullmatch(day) and re.search(r"(^|/)ig_",file) and file not in hidden and not AI.search(" ".join(str(x.get(k,"")) for k in ("title","shenjtori","source","author","license"))):
                rows.append(dict(day=day,id=file,file=file,title=x.get("title","")))
    for x in layer.get("add",[]):
        if x.get("id") and x["id"] not in hidden and DATE.fullmatch(x.get("dita","")) and verified(x):
            rows.append(dict(day=x["dita"],id=x["id"],file=x["file"],title=x.get("shenjtori","")))
    return rows

def identity(root, file):
    c=canonical(file); keys=[("url",c)]
    if not c.startswith(("img/","data/")): return keys,None
    p=root/c
    try:
        b=p.read_bytes()
        keys.append(("bytes",hashlib.sha256(b).hexdigest()))
        with Image.open(p) as im:
            im=ImageOps.exif_transpose(im).convert("RGBA")
            keys.append(("pixels",im.size,hashlib.sha256(im.tobytes()).hexdigest()))
            gray=list(im.convert("L").resize((9,8), Image.Resampling.LANCZOS).getdata())
            dh=sum((gray[y*9+x+1]>gray[y*9+x]) << (y*8+x) for y in range(8) for x in range(8))
            return keys,(dh,im.width/im.height)
    except (OSError,ValueError):
        return keys,None

def preference(row, order):
    pos=order.index(row["id"]) if row["id"] in order else 100000
    rank=next((i for i,rx in enumerate(RANK) if rx.search(row.get("title",""))),len(RANK))
    return pos,rank,row["file"],row["id"]

def groups(root,layer):
    rows=gallery_rows(root,layer)
    daily=collections.defaultdict(list)
    for row in rows:daily[row["day"]].append(row)
    cached={};result=[];near=[]
    for day, items in sorted(daily.items()):
        # Keep same ID once: identical URL duplicates already handled by app.
        items={x["id"]:x for x in items};order=layer.get("order",{}).get(day,[])
        sets={id_:id_ for id_ in items}
        def find(x):
            while sets[x]!=x:
                sets[x]=sets[sets[x]];x=sets[x]
            return x
        def union(a,b):sets[find(a)]=find(b)
        seen={}
        for id_,x in items.items():
            file=x["file"]
            if file not in cached:cached[file]=identity(root,file)
            keys,_=cached[file]
            for key in keys:
                if key in seen:union(id_,seen[key])
                else:seen[key]=id_
        comps=collections.defaultdict(list)
        for id_,x in items.items():comps[find(id_)].append(x)
        for comp in comps.values():
            if len(comp)>1:
                comp.sort(key=lambda x: preference(x,order))
                result.append({"day":day,"entries":[{"id":x["id"],"file":x["file"]} for x in comp]})
        # Diagnostic only: near-identical local image candidates. Never auto-hide.
        ids=list(items)
        for i,a in enumerate(ids):
            pa=cached[items[a]["file"]][1]
            if not pa: continue
            for b in ids[i+1:]:
                if find(a)==find(b):continue
                pb=cached[items[b]["file"]][1]
                if pb and abs(pa[1]/pb[1]-1)<.08 and (pa[0]^pb[0]).bit_count()<=4:
                    near.append((day,a,b))
    return result,near,len(rows)

def run(root,write=False):
    p=root/"data/admin/shtresa.json"
    if not p.exists(): return 0
    state=json.loads(p.read_text(encoding="utf-8")); layer=state.get("ikona") or {}
    exact,near,count=groups(root,layer)
    previous=layer.get("galleryDuplicates") or {}
    new={"manual":previous.get("manual",[]),"exact":exact}
    print(f"Galeria: {count} referenca; {len(exact)} grupe identike; {len(near)} kandidatë për kontroll vizual (nuk fshihen).")
    for row in near[:60]:print("KONTROLL VIZUAL",*row)
    if write and new!=previous:
        layer["galleryDuplicates"]=new
        state["ikona"]=layer
        state["updated"]=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00","Z")
        with tempfile.NamedTemporaryFile("w",encoding="utf-8",dir=p.parent,delete=False) as f:
            name=f.name;json.dump(state,f,ensure_ascii=False,indent=2);f.write("\n")
        os.replace(name,p)
    return len(exact)

if __name__=="__main__":
    ap=argparse.ArgumentParser();ap.add_argument("--root",default=str(Path(__file__).resolve().parent.parent));ap.add_argument("--write",action="store_true")
    a=ap.parse_args();run(Path(a.root),a.write)
