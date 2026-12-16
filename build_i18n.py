import json,glob,os
P=[json.load(open(f)) for f in sorted(glob.glob('site/data/packs/*.json'))]
ev={e['id']:e for p in P for e in p['events']}
roles={f"{e['id']}@{c}" for e in ev.values() for c,_ in e['chars']}
trig={f"{t['from']}>{t['to']}" for p in P for t in p['triggers']}
chars={c['id'] for p in P for c in p['characters']}
ents={o['id'] for p in P for o in p['entities']+p['universes']}
prods={x['id']:x for p in P for x in p['productions']}
out={'events':{},'roles':{},'triggers':{},'characters':{},'entities':{},'productions':{}}
bad=[]
for f in sorted(glob.glob('i18n/en/*.txt')):
    for ln in open(f,encoding='utf-8'):
        s=ln.strip()
        if not s or s[0]=='#': continue
        k=s[0]; parts=[x.strip() for x in s[2:].split('|')]
        key=parts[0]
        if k=='E': (out['events'].__setitem__(key,parts[1:3]) if key in ev else bad.append(s))
        elif k=='R': (out['roles'].__setitem__(key,parts[1]) if key in roles else bad.append(s))
        elif k=='T': (out['triggers'].__setitem__(key,parts[1]) if key in trig else bad.append(s))
        elif k=='C': (out['characters'].__setitem__(key,parts[1:3]) if key in chars else bad.append(s))
        elif k=='O': (out['entities'].__setitem__(key,parts[1:3]) if key in ents else bad.append(s))
        elif k=='P': (out['productions'].__setitem__(key,parts[1]) if key in prods else bad.append(s))
print('tanınmayan anahtar:',len(bad)); print('\n'.join(bad[:30]))
os.makedirs('site/data/i18n',exist_ok=True)
json.dump(out,open('site/data/i18n/en.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print({k:len(v) for k,v in out.items()})
tr=[x['name'] for x in prods.values() if any(w in x['name'] for w in ['sezon','üçleme','Aralık']) and x['id'] not in out['productions']]
print('çevrilmemiş yapım adları:',tr)
