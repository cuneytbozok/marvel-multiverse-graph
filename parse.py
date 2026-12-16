#!/usr/bin/env python3
"""Kaynak .txt paketlerini JSON paketlerine çevirir ve tutarlılığı denetler.
Kullanım: python3 parse.py  -> site/data/packs/*.json + site/data/manifest.json
"""
import json, re, sys, glob, os
SRC = os.path.join(os.path.dirname(__file__), 'src')
OUT = os.path.join(os.path.dirname(__file__), 'site', 'data')
os.makedirs(os.path.join(OUT, 'packs'), exist_ok=True)

def parse_file(path):
    pack = {'id': os.path.basename(path)[:-4], 'universes': [], 'entities': [], 'characters': [],
            'productions': [], 'events': [], 'relations': [], 'triggers': []}
    cur = None
    for ln, raw in enumerate(open(path, encoding='utf-8'), 1):
        line = raw.rstrip('\n')
        s = line.strip()
        if not s or s.startswith('#'):
            continue
        def parts(n):
            p = [x.strip() for x in s[2:].split('|')]
            if len(p) < n:
                sys.exit(f'{path}:{ln}: eksik alan: {s}')
            return p[:n-1] + [' | '.join(p[n-1:])] if len(p) > n else p
        k = s[:2]
        if k == 'U ':
            i, n, d = parts(3); pack['universes'].append({'id': i, 'name': n, 'desc': d}); cur = None
        elif k == 'O ':
            i, n, t, d = parts(4); pack['entities'].append({'id': i, 'name': n, 'kind': t, 'desc': d}); cur = None
        elif k == 'C ':
            i, n, u, d = parts(4)
            if n == '—': continue
            pack['characters'].append({'id': i, 'name': n, 'universe': u, 'desc': d}); cur = None
        elif k == 'P ':
            i, n, t, y, u, ph = parts(6)
            pack['productions'].append({'id': i, 'name': n, 'kind': t, 'year': y, 'universe': u, 'phase': ph}); cur = None
        elif k == 'R ':
            a, b, l = parts(3); pack['relations'].append({'a': a, 'b': b, 'label': l}); cur = None
        elif k == 'E ':
            i, w, pr, n, d = parts(5)
            cur = {'id': i, 'when': w, 'productions': [x.strip() for x in pr.split(',') if x.strip()],
                   'name': n, 'desc': d, 'chars': [], 'ents': [], 'universe': None, 'order': len(pack['events'])}
            pack['events'].append(cur)
        elif s[0] in '@&~<>?':
            if cur is None:
                sys.exit(f'{path}:{ln}: olay dışında alt satır: {s}')
            body = s[1:].strip()
            if s[0] == '@':
                for item in [x.strip() for x in body.split(';') if x.strip()]:
                    if '=' in item:
                        c, r = item.split('=', 1); cur['chars'].append([c.strip(), r.strip()])
                    else:
                        cur['chars'].append([item, ''])
            elif s[0] == '&':
                cur['ents'] += [x.strip() for x in body.split(',') if x.strip()]
            elif s[0] == '~':
                cur['universe'] = body
            else:
                inferred = s.startswith('?')
                if inferred:
                    s2 = s[1:]; d = s2[0]; body = s2[1:].strip()
                else:
                    d = s[0]
                tid, _, reason = body.partition('=')
                tid = tid.strip(); reason = reason.strip()
                ev = 'inferred' if inferred else 'explicit'
                if d == '<':
                    pack['triggers'].append({'from': tid, 'to': cur['id'], 'reason': reason, 'evidence': ev})
                else:
                    pack['triggers'].append({'from': cur['id'], 'to': tid, 'reason': reason, 'evidence': ev})
        else:
            sys.exit(f'{path}:{ln}: tanınmayan satır: {s}')
    return pack

files = sorted(glob.glob(os.path.join(SRC, '*.txt')))
packs = [parse_file(f) for f in files]

# birleşik denetim
ids = {}
def reg(kind, x, pid):
    if x['id'] in ids and ids[x['id']][0] != kind:
        print(f'UYARI: kimlik çakışması {x["id"]} ({ids[x["id"]][0]} vs {kind})')
    ids[x['id']] = (kind, pid)
for p in packs:
    for k, key in [('universe', 'universes'), ('entity', 'entities'), ('character', 'characters'), ('production', 'productions'), ('event', 'events')]:
        for x in p[key]:
            reg(k, x, p['id'])
errs = []
prods = {i for i, (k, _) in ids.items() if k == 'production'}
for p in packs:
    for e in p['events']:
        for pr in e['productions']:
            if ids.get(pr, ('',))[0] != 'production': errs.append(f"{p['id']}: {e['id']} yapım yok: {pr}")
        for c, _ in e['chars']:
            if ids.get(c, ('',))[0] != 'character': errs.append(f"{p['id']}: {e['id']} karakter yok: {c}")
        for o in e['ents']:
            if ids.get(o, ('',))[0] not in ('entity', 'universe', 'character'): errs.append(f"{p['id']}: {e['id']} varlık yok: {o}")
        if e['universe'] and ids.get(e['universe'], ('',))[0] != 'universe': errs.append(f"{p['id']}: {e['id']} evren yok: {e['universe']}")
    for t in p['triggers']:
        for x in (t['from'], t['to']):
            if ids.get(x, ('',))[0] != 'event': errs.append(f"{p['id']}: tetik hedefi olay değil: {x}")
    for r in p['relations']:
        for x in (r['a'], r['b']):
            if x not in ids: errs.append(f"{p['id']}: ilişki ucu yok: {x}")
    for pr in p['productions']:
        if ids.get(pr['universe'], ('',))[0] != 'universe': errs.append(f"{p['id']}: {pr['id']} evren yok: {pr['universe']}")
for e in errs: print('HATA:', e)
if errs and '--force' not in sys.argv:
    sys.exit(f'{len(errs)} hata')

manifest = {'version': 1, 'packs': []}
for p in packs:
    json.dump(p, open(os.path.join(OUT, 'packs', p['id'] + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    manifest['packs'].append(p['id'] + '.json')
json.dump(manifest, open(os.path.join(OUT, 'manifest.json'), 'w'), ensure_ascii=False, indent=1)
tot = lambda k: sum(len(p[k]) for p in packs)
print(f"paket {len(packs)} | olay {tot('events')} | karakter {tot('characters')} | yapım {tot('productions')} | varlık {tot('entities')} | evren {tot('universes')} | tetik {tot('triggers')} | ilişki {tot('relations')}")
