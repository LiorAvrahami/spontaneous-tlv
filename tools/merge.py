#!/usr/bin/env python3
"""Add or replace events in data/events.json from .jsonl files (one event per line) and check every event.

Usage: python3 tools/merge.py [new.jsonl ...]      without files it only checks and re-sorts data/events.json
"""
import json, sys, re, pathlib, datetime, shutil, subprocess
D = pathlib.Path('data'); P = json.loads((D / 'places.json').read_text())
TAGS = set(re.findall(r"\['([a-z]+)',", pathlib.Path('assets/js/tags.js').read_text().split('PAGE_GROUP')[0]))
DT = re.compile(r'^\d{4}-\d\d-\d\dT\d\d:\d\d$'); SPAN = re.compile(r'^\d{4}-\d\d-\d\dT\d\d:\d\d(/\d{4}-\d\d-\d\dT\d\d:\d\d)?$')
f = D / 'events.json'; E = {e['id']: e for e in json.loads(f.read_text())} if f.exists() else {}
today = datetime.date.today().isoformat(); added = changed = 0
def dates(e): return {d.split('/')[0] for d in e.get('dates', [e['start']])}
def words(e): return set(re.findall(r'[a-z]{4,}', e['title'].lower()))
def close(o, e):   # the same day and at most an hour apart: some sites write when the doors open, others when it starts
    T = datetime.datetime.fromisoformat; return any(a[:10] == b[:10] and abs((T(a) - T(b)).total_seconds()) <= 3600 for a in dates(o) for b in dates(e))
def twin(e):   # the same thing under another id: same place or same page, same time, similar title
    for o in E.values():
        near = 2 * len(words(o) & words(e)) >= min(len(words(o)), len(words(e)))   # at least half of the shorter title's words
        if o['id'] != e['id'] and near and close(o, e) and (o['place'] == e['place'] or set(filter(None, o['links'].values())) & {u for k, u in e['links'].items() if u and k in ('tickets', 'source')}): return o['id']
for path in sys.argv[1:]:
    for line in open(path):
        if not line.strip(): continue
        e = json.loads(line); old = E.get(e['id']); same = None if old else twin(e)
        if same: print(f"skipped {e['id']}: already there as {same}"); continue
        e['added'] = old['added'] if old else e.get('added', today)
        e.pop('new', None); e.pop('cal', None); added += old is None; changed += old is not None and old != e; E[e['id']] = e
bad = []
for i, e in E.items():
    def need(ok, msg): ok or bad.append(f'{i}: {msg}')
    for k in ('title', 'what', 'start', 'kind', 'price', 'com', 'size', 'place', 'tags', 'links'): need(k in e, 'missing ' + k)
    need(e['place'] in P, 'unknown place ' + e['place']); need(DT.match(e['start']), 'bad start'); need(not e.get('end') or DT.match(e['end']) and e['end'] > e['start'], 'bad end')
    need(all(SPAN.match(d) for d in e.get('dates', [])), 'bad dates'); need(set(e['tags']) <= TAGS, f"unknown tags {set(e['tags']) - TAGS}")
    need(e['kind'] in ('once', 'dropin', 'course'), 'kind'); need(e['price']['kind'] in ('free', 'donation', 'paid'), 'price'); need(e['com'] in (1, 2, 3), 'com')
    need(e['kind'] != 'course' or e.get('meetings'), 'a course needs its number of meetings'); need(any(e['links'].values()), 'no link'); need(all(re.match(r'https?://\S+$', u) for u in e['links'].values() if u), 'a link is not an address')
    need(len(e['title']) <= 70, f"title is {len(e['title'])} characters"); need(len(e['what']) <= 330, f"text is {len(e['what'])} characters")
if bad: print('\n'.join(bad)); sys.exit(1)
L = sorted(E.values(), key=lambda e: (e['start'], e['id']))
f.write_text('[\n' + ',\n'.join(json.dumps(e, ensure_ascii=False) for e in L) + '\n]\n'); print(f'{len(L)} events, {added} added, {changed} changed')
if shutil.which('node'): subprocess.run(['node', 'tools/feed.mjs'], check=True)   # events.ics and weekend.ics
else: print('Node is missing: run "node tools/feed.mjs" somewhere before you push')
