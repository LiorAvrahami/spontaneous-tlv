#!/usr/bin/env python3
"""Turn photo codes into data/crowd.json. Only totals leave this script: no usernames, names, photos or per-person rows.

Usage: python3 tools/crowd.py PRIVATE_DIR
PRIVATE_DIR (kept outside the repo) holds scans.jsonl, one line per scanned page, and codes2/<page>.txt with one code per photo.
The codes are explained in docs/scanning.md.
"""
import json, math, re, sys, collections, pathlib
OK = re.compile(r'^([DLINZ]|[MFU][0-6x][scgkapomt]*)$')

def sigma(m, f, total=None):
    """One standard error of the share of men. `total` = everyone who liked the post, when the sample is a large part of them."""
    n = m + f
    if not n: return None
    p = (m + 1) / (n + 2) if n < 20 or not m or not f else m / n
    v = p * (1 - p) / n
    if total: v *= max(0, total - n) / max(1, total - 1)
    return math.sqrt(v)

def summary(tokens, total=None):
    m = sum(t[0] == 'M' for t in tokens); f = sum(t[0] == 'F' for t in tokens)
    s = sigma(m, f, total)
    return dict(n=len(tokens), m=m, f=f, se=None if s is None else round(100 * s, 1))

def main(src):
    src = pathlib.Path(src); pages, posts = {}, {}
    for line in open(src / 'scans.jsonl'):
        r = json.loads(line); toks = (src / 'codes2' / f"{r['set']}.txt").read_text().split()
        bad = [t for t in toks if not OK.match(t)]
        if bad: sys.exit(f"{r['set']}: unknown codes {bad[:5]}")
        for sec in r['sections'].split('|'):
            key, start, n = sec.rsplit(':', 2); part = toks[int(start):int(start) + int(n)]
            if len(part) != int(n): sys.exit(f"{r['set']} {key}: {len(part)} codes for {n} photos")
            if key == 'page': pages[r['set']] = {**summary(part), 'listed': r['page']['listed'], 'people': r['page']['unique'], 'regulars': r['page']['regulars'], 'date': r['date']}
            else:
                likes = r.get('likes', {}).get(key); posts[key] = {**summary(part, likes), 'likes': likes, 'page': r['set'], 'date': r['date']}
    out = json.dumps({'pages': pages, 'posts': posts}, ensure_ascii=False, separators=(',', ':')).replace('},"', '},\n"')
    pathlib.Path('data/crowd.json').write_text(out + '\n'); print(len(pages), 'pages', len(posts), 'posts')
if __name__ == '__main__': main(sys.argv[1])
