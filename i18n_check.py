import json,glob,sys,os
P=[json.load(open(f)) for f in sorted(glob.glob('site/data/packs/*.json'))]
have={'E':set(),'R':set(),'T':set(),'C':set(),'O':set(),'P':set()}
for f in glob.glob('i18n/en/*.txt'):
    for ln in open(f,encoding='utf-8'):
        s=ln.strip()
        if not s or s[0]=='#': continue
        k=s[0]; key=s[2:].split('|')[0].strip(); have[k].add(key)
want=sys.argv[1] if len(sys.argv)>1 else None
miss=[]
for p in P:
    if want and not p['id'].startswith(want): continue
    for e in p['events']:
        if e['id'] not in have['E']: miss.append('E '+e['id'])
        for c,r in e['chars']:
            if f"{e['id']}@{c}" not in have['R']: miss.append(f"R {e['id']}@{c} | {r}")
    for t in p['triggers']:
        if f"{t['from']}>{t['to']}" not in have['T']: miss.append(f"T {t['from']}>{t['to']} | {t['reason']}")
    for c in p['characters']:
        if c['id'] not in have['C']: miss.append('C '+c['id'])
    for o in p['entities']+p['universes']:
        if o['id'] not in have['O']: miss.append('O '+o['id'])
print(len(miss)); print('\n'.join(miss[:200]))
