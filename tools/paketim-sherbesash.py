#!/usr/bin/env python3
"""Build exact reader payloads from approved tagged sources; never synthesize missing text."""
import argparse, json, re
from pathlib import Path
from lutja_pas_ungjillit import lines as lutja_lines, validate_matins
from tekste_statike import validate_theos_kyrios

class Tagged:
    def __init__(self, cfg):
        self.cfg = cfg
        self.role = None
        self.out = []

    def add(self, kind, text, **fields):
        self.out.append(dict(kind=kind, text=text, **fields))

    def line(self, line, macros=()):
        z = line.strip()
        if not z or z.startswith('! '):
            return
        if z == '@ps103':
            self.add('hymn', self.cfg['ps103'] + ' Dielli njeh të perënduarit e tij. Ti përhap errësirë dhe bëhet natë. Sa madhështore janë veprat e tua, o Zot! Të gjitha i ke bërë me urtësi.')
        elif z == '@stichologia':
            for text, _ in self.cfg['stich']:
                self.add('hymn', text)
        elif z == '@lutja_pas_ungjillit':
            for text in lutja_lines(self.cfg.get('lutja_pas_ungjillit')):
                self.line(text, macros)
        elif z.startswith('@'):
            key = z[1:]
            if key in macros:
                raise ValueError('Recursive macro: ' + key)
            self.line(self.cfg['aa'][key], macros + (key,))
            if key == 'kujto':
                self.line('Psalti|Ty, o Zot.', macros)
        elif z.startswith('## '):
            self.add('sub', z[3:])
        elif z.startswith('# '):
            self.role = None
            self.add('heading', z[2:])
        elif z.startswith('^ '):
            for text in z[2:].split(' · '):
                self.add('tone', text)
        elif z.startswith('+ '):
            self.add('hymn', z[2:])
        elif z.startswith('= '):
            self.add('plain', z[2:])
        elif z.startswith('• '):
            self.add('plain', z)
        elif '|' in z:
            label, body = z.split('|', 1)
            text, *refs = body.split(' || ')
            role = label.rstrip('!')
            kind = 'verse' if role.startswith('Vargu') else 'plain'
            if kind == 'verse' and text.startswith(('Lavdi Atit', 'Tani e përherë')):
                self.add('center', text)
                return
            if kind == 'verse':
                role = 'Vargu'
            display = role if self.role != role or label.endswith('!') or kind == 'verse' else ''
            gap = self.role == 'Psalti' and role in ('Dhjaku', 'Prifti')
            if kind != 'verse':
                self.role = role
            refs = [(r.split()[-1] + ' herë') if r.startswith('PËRSËRITJE ') else r for r in refs]
            fields = {}
            if display: fields['role'] = display
            if refs: fields['refs'] = refs
            if gap: fields['gap'] = True
            self.add(kind, text, **fields)
        else:
            raise ValueError('Unsupported service line: ' + z[:80])

    def render(self):
        for line in self.cfg['raw'].splitlines():
            self.line(line)
        return self.out

def emit(dir, name, obj):
    raw = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    (dir / (name + '.json')).write_text(raw + '\n', encoding='utf8')
    (dir / (name + '.js')).write_text('window.FS_DATA=window.FS_DATA||{};window.FS_DATA[' + json.dumps(name) + ']=' + raw + ';\n', encoding='utf8')

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--output',type=Path,default=Path('data'))
    p.add_argument('--add-variants', action='store_true', help='Append only variants to existing release bundles; keep other data intact')
    p.add_argument('--sources',type=Path,help='JSON with date → service → source description')
    p.add_argument('services',nargs='+',metavar='DATE,TAB,JSON,PDF')
    args=p.parse_args()
    bydate={}
    sources=json.loads(args.sources.read_text(encoding='utf8')) if args.sources else {}
    for row in args.services:
        date,token,fn,pdf=row.split(',',3)
        tab,sep,variant=token.partition(':')
        if not re.fullmatch(r'\d{4}-\d{2}-\d{2}',date) or tab not in {'men','mbr','oret'} or (sep and (tab,variant) not in {('mbr','8-lexime'), ('men','rendi-i-zgjeruar'), ('mbr','rendi-i-zgjeruar')}):
            raise ValueError('Invalid date/tab for ' + row)
        cfg=json.loads(Path(fn).read_text(encoding='utf8'))
        if pdf and not re.fullmatch(r'pdf/\d{4}/sherbesat/[A-Za-z0-9_-]+\.pdf',pdf):
            raise ValueError('PDF path must explicitly match public asset convention')
        if pdf and not Path(pdf).is_file(): raise ValueError('PDF asset missing')
        doc={k:cfg[k] for k in ('titulli','data','kremtja')}
        doc['blocks']=Tagged(cfg).render()
        if tab == 'men':
            validate_matins(doc['blocks'], date + ' ' + token)
            validate_theos_kyrios(doc['blocks'], date + ' ' + token)
        if pdf:doc['pdf']=pdf
        src=sources.get(date,{}).get(token)
        if src:doc['sources']=src
        if args.add_variants:
            if not variant: raise ValueError('--add-variants requires alternate services only')
            if date not in bydate:
                bydate[date]=json.loads((args.output / ('sherbesa-ditore-'+date+'.json')).read_text(encoding='utf8'))
        day=bydate.setdefault(date,{})
        if variant:
            if tab not in day:raise ValueError('Default service must precede its optional variant')
            alts=day[tab].setdefault('alternates',{})
            if variant in alts:raise ValueError('Duplicate variant')
            alts[variant]=doc
        else:
            if tab in day:raise ValueError('Duplicate service')
            day[tab]=doc
    args.output.mkdir(parents=True,exist_ok=True)
    for date,docs in bydate.items():emit(args.output,'sherbesa-ditore-'+date,docs)
    if not args.add_variants: emit(args.output,'sherbesa-ditore',{d:list(docs) for d,docs in bydate.items()})

if __name__=='__main__':main()
