#!/usr/bin/env python3
"""Turn photo codes into data/crowd.json. Only totals leave this script: no usernames, names, photos or per-person rows.

Usage: python3 tools/crowd.py PRIVATE_DIR
PRIVATE_DIR (kept outside the repo) holds
  scans.jsonl      one line per scanned page (see docs/scanning.md)
  codes2/PAGE.txt  one code per photo
  uniform.json     smiles, outdoor and black-and-white photos, one character per photo (from tools/photos.py)
  overlap.json     {"pages": [[page, people]], "pairs": [[i, j, shared]]} from IG.overlap()
The codes and the accuracy of every number are explained in docs/reading-a-crowd.md.
"""
import json, math, re, sys, itertools, pathlib
OK = re.compile(r'^([DLINZ]|[MFU][0-6x][scgkapomt]*)$')
AGE = json.loads((pathlib.Path(__file__).parent / 'age_test.json').read_text())
RAW = [16, 25, 35, 45, 55, 65]                       # middle of the age groups I write down
YES = [                                              # yes/no properties of people who can be seen in their photo
    ('women', lambda t: None if t[0] == 'U' else t[0] == 'F'), ('young', lambda t: None if t[1] == 'x' else t[1] in '012'),
    ('smile', None), ('out', None), ('perform', lambda t: 'p' in t[2:]),
    ('company', lambda t: any(c in t[2:] for c in 'cgk')), ('animal', lambda t: 'a' in t[2:]), ('bw', None)]           # None = read by tools/photos.py
KIND = ['alone', 'couple', 'group', 'child', 'withpet', 'pet', 'art', 'thing', 'logo', 'none']

def sigma(m, f, total=None):
    """One standard error of the share of men. `total` = everyone who liked the post, when the sample is a large part of them."""
    n = m + f
    if not n: return None
    p = (m + 1) / (n + 2) if n < 20 or not m or not f else m / n
    v = p * (1 - p) / n
    if total: v *= max(0, total - n) / max(1, total - 1)
    return math.sqrt(v)

def sexes(T, total=None):
    m = sum(t[0] == 'M' for t in T); f = sum(t[0] == 'F' for t in T); s = sigma(m, f, total)
    return dict(n=len(T), m=m, f=f, se=None if s is None else round(100 * s, 1))

def age_counts(T): return [sum(t[0] in 'MFU' and t[1] == g for t in T) for g in '123456']
def ages(c):
    """True ages behind the ages I wrote: maximum likelihood with the measured mix-ups, pulled gently toward all pages together."""
    n = sum(c)
    if n < 40: return None
    M, prior, pull = AGE['p_read_given_true'], AGE['all_pages'], 40; p = prior[:]
    for _ in range(100):
        e = [pull * q for q in prior]
        for j in range(6):
            s = sum(p[t] * M[t][j] for t in range(8)) or 1e-9
            for t in range(8): e[t] += c[j] * p[t] * M[t][j] / s
        p = [x / sum(e) for x in e]
    mean = sum(a * b for a, b in zip(p, AGE['middle'])); raw = sum(a * b for a, b in zip(c, RAW)) / n
    sd = math.sqrt(sum(k * (a - raw) ** 2 for k, a in zip(c, RAW)) / n)
    g = [p[0] + p[1], p[2] + p[3], p[4] + p[5], p[6] + p[7]]
    return dict(mean=round(mean, 1), se=round(sd / math.sqrt(n), 1), g=[round(100 * x) for x in g])

def kind(t):
    if t[0] == 'D': return 'none'
    if t[0] == 'L': return 'logo'
    if t[0] == 'I': return 'art'
    if t[0] == 'N': return 'thing'
    if t[0] == 'Z': return 'pet'
    f = t[2:]
    return 'child' if 'k' in f else 'couple' if 'c' in f else 'group' if 'g' in f else 'withpet' if 'a' in f else 'alone'

def profile(T, U):
    """Everything about one crowd, as counts. U = the flags from tools/photos.py, one string per property."""
    flag = lambda k, i: None if U[k][i] == '-' else U[k][i] == '1'
    R = [[f(t) if f else flag(k, i) for k, f in YES] for i, t in enumerate(T) if t[0] in 'MFU']
    yes = {k: [sum(r[i] is True for r in R), sum(r[i] is not None for r in R)] for i, (k, _) in enumerate(YES)}
    pairs = []
    for i, j in itertools.combinations(range(len(YES)), 2):
        q = [(r[i], r[j]) for r in R if r[i] is not None and r[j] is not None]
        pairs.append([sum(a and b for a, b in q), sum(a and not b for a, b in q), sum(b and not a for a, b in q), sum(not a and not b for a, b in q)])
    K = [kind(t) for t in T]
    return dict(yes=yes, pairs=pairs, kind=[K.count(k) for k in KIND], read=age_counts(T), age=ages(age_counts(T)))

def together(P):
    """All pages as one crowd: add up the counts."""
    add = lambda L: [sum(x) for x in zip(*L)]; m, f = sum(p['m'] for p in P), sum(p['f'] for p in P); read = add([p['read'] for p in P])
    return dict(name='All pages together', n=sum(p['n'] for p in P), m=m, f=f, se=round(100 * sigma(m, f), 1), yes={k: add([p['yes'][k] for p in P]) for k, _ in YES}, pairs=[add(q) for q in zip(*[p['pairs'] for p in P])], kind=add([p['kind'] for p in P]), read=read, age=ages(read))

def main(src):
    """Pages and posts that are not in PRIVATE_DIR keep the numbers they have, so a new session needs only the new scans."""
    src, out, FL = pathlib.Path(src), pathlib.Path('data/crowd.json'), ('smile', 'out', 'bw'); old = json.loads(out.read_text()) if out.exists() else {'pages': {}, 'posts': {}}; pages, posts, new = old['pages'], old['posts'], []
    names = json.loads(pathlib.Path('data/pages.json').read_text()); UN = json.loads((src / 'uniform.json').read_text())
    for line in open(src / 'scans.jsonl'):
        r = json.loads(line); T = (src / 'codes2' / f"{r['set']}.txt").read_text().split(); U = UN.get(r['set'], {k: '-' * len(T) for k in FL})
        bad = [t for t in T if not OK.match(t)]
        if bad: sys.exit(f"{r['set']}: unknown codes {bad[:5]}")
        for sec in r['sections'].split('|'):
            key, a, n = sec.rsplit(':', 2); a, n = int(a), int(n); part = T[a:a + n]
            if len(part) != n: sys.exit(f"{r['set']} {key}: {len(part)} codes for {n} photos")
            if key == 'page':
                if r['set'] not in names: sys.exit(f"Add {r['set']} to data/pages.json")
                g = r['page']; k = g['unique'] * g['regulars'] / 100; was = pages.get(r['set'], {}); new.append(r['set'])
                pages[r['set']] = {'name': names[r['set']], **sexes(part), 'people': g['unique'], 'regulars': g['regulars'], 'regse': round(100 * math.sqrt(max(k, 1) * (1 - g['regulars'] / 100)) / g['unique'], 1), 'date': r['date'], **profile(part, {k: U[k][a:a + n] for k in FL}), **({'near': was['near']} if 'near' in was else {})}
            else:
                likes = r.get('likes', {}).get(key); posts[key] = {**sexes(part, likes), 'likes': likes, 'page': r['set'], 'date': r['date'], 'age': ages(age_counts(part))}
    if (src / 'overlap.json').exists():
        o = json.loads((src / 'overlap.json').read_text()); N = o['pages']; rate = sum(x for *_, x in o['pairs']) / sum(a[1] * b[1] for a, b in itertools.combinations(N, 2)); near = {k: {} for k, _ in N}
        for i, j, x in o['pairs']:
            lift = x / (N[i][1] * N[j][1] * rate)
            if x >= 5 and lift >= 1.5:
                for a, b in ((i, j), (j, i)): near[N[a][0]][N[b][0]] = [N[b][0], x, round(100 * x / N[a][1], 1), round(lift, 1)]
        for k, v in near.items():
            if k in pages:
                L = {q[0]: q for q in pages[k].pop('near', []) if q[0] not in near} | {q: w for q, w in v.items() if q in pages}
                if L: pages[k]['near'] = sorted(L.values(), key=lambda q: -q[3])
    text = json.dumps({'yes': [k for k, _ in YES], 'kinds': KIND, 'all': together(list(pages.values())), 'pages': pages, 'posts': posts}, ensure_ascii=False, separators=(',', ':')).replace('},"', '},\n"')
    out.write_text(text + '\n'); print(f"{len(new)} pages read, {len(pages)} pages and {len(posts)} posts in all, {sum(p['n'] for p in pages.values())} photos, {len(text) // 1024} KB")
if __name__ == '__main__': main(sys.argv[1])
