#!/usr/bin/env python3
"""Turn short lines into events. Writing 100 events this way takes a third of the typing that full JSON takes.

Usage: python3 tools/lines.py gathered.txt > new.jsonl        (then: python3 tools/merge.py new.jsonl)

@ id | name | address | city | area | lat, lon                 a new place, added to data/places.json
~ ST = https://www.secrettelaviv.com/tickets/*                  a short name for long addresses: write ST:pub-quiz-49
= place=levontin7; com=2; size=80-200; tags=music,watch        what holds for all lines below, until the next "="
WHEN | title | what happens | PRICE | TAGS | LINKS | more      one event; the last fields may be left out

WHEN   2026-12-28 20:30-23:00     2026-12-28 20:30 (end is guessed)     2026-12-28 20:30, 2027-01-02 21:00     weekly 2026-12-27 20:30-23:00
       2026-12-28 & 2027-01-04 & 2027-01-11 20:30-23:00                 also biweekly and monthly
PRICE  free   donation   donation 50-100   70   70-90   ?         and a note after a colon: 70: cheaper in advance
TAGS   +jazz,solo adds to the block's tags; jazz,solo replaces them
LINKS  one address, or name=address name=address. A bare address becomes "tickets" for a paid event with a ticket shop, else "source"
more   key=value; key=value   for place com size why kind meetings schedule until skip doors notes status lang account post faith repeat when where proof hours(default length) id tickets source instagram website whatsapp
       when= and where= are required: the date, time and place exactly as the linked page gives them. proof= is that page, if it is not the first link
"""
import json, re, sys, pathlib, datetime, unicodedata, urllib.parse
P = pathlib.Path('data/places.json'); places = json.loads(P.read_text()); used = {e['id'] for e in json.loads(pathlib.Path('data/events.json').read_text())}
SHOP = re.compile(r'ticket|eventer|goshow|go-out|smarticket|leaan|eventbrite|tickchak|zygo|eventim|presentor|barby|kupat|billeto|eventbuzz|pres\.', re.I)
LINKS = 'tickets form whatsapp telegram instagram website facebook playlist music source'.split()
def fields(s): return {k.strip(): v.strip() for k, v in (x.split('=', 1) for x in s.split(';') if '=' in x)}
def stamp(d, t): return f'{d}T{t}'
def after(d, a, b):   # the end of an event that may pass midnight
    day = datetime.date.fromisoformat(d) + datetime.timedelta(days=b <= a); return f'{day}T{b}'
def when(s, hours):
    out = {}; m = re.match(r'(weekly|biweekly|monthly)\s+', s)
    if m: out['repeat'] = m[1]; s = s[m.end():]
    D = []
    for part in s.split(','):
        m = re.fullmatch(r'\s*([\d\-& ]+?)\s+(\d\d:\d\d)(?:-(\d\d:\d\d))?\s*', part)
        if not m: raise ValueError('bad time: ' + part)
        for d in m[1].split('&'):
            d = d.strip(); a = stamp(d, m[2]); b = after(d, m[2], m[3]) if m[3] else (datetime.datetime.fromisoformat(a) + datetime.timedelta(hours=hours)).isoformat()[:16]; D.append((a, b)); guess = not m[3]
    D.sort(); out['start'], out['end'] = D[0]
    if guess: out['endGuess'] = True
    span = lambda x: datetime.datetime.fromisoformat(x[1]) - datetime.datetime.fromisoformat(x[0])
    if len(D) > 1: out['dates'] = [a if span((a, b)) == span(D[0]) else f'{a}/{b}' for a, b in D]
    return out
def price(s):
    s, _, note = s.partition(':'); s = s.strip(); out = {'kind': 'free'} if s in ('free', '0') else {'kind': 'donation' if s.startswith('donation') else 'paid'}
    n = [int(x) for x in re.findall(r'\d+', s)]
    if out['kind'] != 'free' and n: out['min'], out['max'] = n[0], n[-1]
    if note.strip(): out['note'] = note.strip()
    return out
def slug(t): return re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode().lower()).strip('-')
block, short, n, bad = {}, {}, 0, 0
def full(u):   # ST:pub-quiz-49 -> the whole address
    m = re.match(r'(\w+):(?!//)(.+)', u); return short[m[1]].replace('*', m[2]) if m and m[1] in short else u
for i, line in enumerate(open(sys.argv[1]), 1):
    line = line.strip()
    if not line or line[0] == '#': continue
    try:
        if line[0] == '@':
            k, name, address, city, area, ll = [x.strip() for x in line[1:].split('|')]; lat, lon = (ll.split(',') + [''])[:2]
            if k not in places: places[k] = {'name': name, 'address': address, 'city': city, 'area': area, 'lat': float(lat) if lat.strip() else None, 'lon': float(lon) if lon.strip() else None}
            continue
        if line[0] == '=': block = fields(line[1:]); continue
        if line[0] == '~': k, _, u = line[1:].partition('='); short[k.strip()] = u.strip(); continue
        f = [x.strip() for x in re.sub(r'(\s*\|)+\s*$', '', line).split(' | ')] + [''] * 7; b = {**block, **fields(f[6])}; e = {'title': f[1], 'what': f[2]}; e.update(when(f[0], float(b.pop('hours', 2.5))))
        e['price'] = price(f[3] or b.pop('price', '?')); b.pop('price', None); T = f[4].lstrip('+'); e['tags'] = list(dict.fromkeys(([] if f[4] and f[4][0] != '+' else b.get('tags', '').split(',')) + T.split(','))); e['tags'] = [t for t in e['tags'] if t]; b.pop('tags', None)
        L = {k: b.pop(k) for k in LINKS if k in b}; web = lambda u: urllib.parse.quote(u, safe="%/:?&=#@+,;~!$'()*")   # Hebrew addresses may be written as they look
        for x in f[5].split():
            k, _, u = x.partition('='); k, u = (k, full(u)) if k in LINKS else ('', full(x)); L[k or ('tickets' if e['price']['kind'] == 'paid' and SHOP.search(u) else 'source')] = web(u)
        e['links'] = L; e['com'] = int(b.pop('com', 2)); lo, _, hi = b.pop('size', '20-60').partition('-'); e['size'] = [int(lo), int(hi or lo)]
        if 'when' in b or 'where' in b: e['proof'] = {'url': web(full(b.pop('proof', ''))) or next(iter(L.values())), 'when': b.pop('when', ''), 'where': b.pop('where', ''), 'seen': datetime.date.today().isoformat()}
        if 'why' in b: e['sizeWhy'] = b.pop('why')
        if 'lang' in b: e['lang'] = b.pop('lang').split(',')
        if 'skip' in b: e['skip'] = b.pop('skip').split(',')
        if 'meetings' in b: e['meetings'] = int(b.pop('meetings'))
        e['kind'] = b.pop('kind', 'course' if 'meetings' in e else 'dropin' if 'repeat' in e else 'once'); k = b.pop('id', '') or slug(f"{b['place']}-{e['title']}")[:60].strip('-')
        if k in used: k += '-' + e['start'][5:10].replace('-', '')
        used.add(k); print(json.dumps({'id': k, **e, **b}, ensure_ascii=False)); n += 1
    except Exception as x: bad += 1; print(f'line {i}: {x}: {line[:110]}', file=sys.stderr)
P.write_text('{\n' + ',\n'.join(f'{json.dumps(k)}:{json.dumps(v, ensure_ascii=False)}' for k, v in places.items()) + '\n}\n'); print(n, 'events,', bad, 'lines with a mistake', file=sys.stderr)
