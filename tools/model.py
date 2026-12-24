#!/usr/bin/env python3
"""Learn how much an event's crowd differs from its page's crowd, and store it as "model" in data/crowd.json.

Usage: python3 tools/model.py [--test]      needs numpy and scipy. Run it after tools/crowd.py.
The app uses these five numbers to turn a page and a post into one estimate per event (estimate() in assets/js/crowd.js):
  page share of women, in logits    ~ normal(mu, s)
  event share, given its page       ~ page + shift + tau * Student t with nu degrees of freedom
A Student t instead of a bell curve, because most events look like their page and a few are very different.
--test hides most likers of each post, predicts them, and compares the methods. No page helps to predict its own events.
"""
import json, sys, pathlib, numpy as np
from scipy.special import expit
from scipy.stats import norm, t as student
from scipy.optimize import minimize
F, NU = pathlib.Path('data/crowd.json'), 3
C, E = json.loads(F.read_text()), json.loads(pathlib.Path('data/events.json').read_text())
x = np.linspace(-4.5, 4.5, 361); step = x[1] - x[0]; share = expit(x)
def likely(f, m): L = f * np.log(expit(x)) + m * np.log(expit(-x)); return np.exp(L - L.max()), L.max()
of = {e['post']: e['account'] for e in E if e.get('post') and e.get('account') in C['pages']}
D = [(C['posts'][p]['f'], C['posts'][p]['m'], a) for p, a in sorted(of.items()) if p in C['posts'] and C['posts'][p]['f'] + C['posts'][p]['m']]
P = {a: (p['f'], p['m']) for a, p in C['pages'].items()}
def small(f, start): return minimize(f, start, method='Nelder-Mead', options=dict(xatol=.002, fatol=.002)).x
mu, s = small(lambda q: -sum(np.log((likely(*p)[0] * norm.pdf(x, q[0], np.exp(q[1]))).sum()) for p in P.values()), [.4, -1]); s = np.exp(s)
page = {a: (lambda v: v / v.sum())(likely(*p)[0] * norm.pdf(x, mu, s)) for a, p in P.items()}
def before(a, tau, shift): v = (student.pdf((x[:, None] - x[None, :] - shift) / tau, NU) / tau) @ page[a]; return v / v.sum()
def fit(D):
    A = sorted({a for *_, a in D})
    def miss(q): B = {a: before(a, np.exp(q[0]), q[1]) for a in A}; return -sum(np.log((likely(f, m)[0] * B[a]).sum()) for f, m, a in D)
    tau, shift = small(miss, [-1.1, .16]); return float(np.exp(tau)), float(shift)
tau, shift = fit(D)
C['model'] = dict(mu=round(float(mu), 3), s=round(float(s), 3), tau=round(tau, 3), shift=round(shift, 3), nu=NU)
F.write_text(json.dumps(C, ensure_ascii=False, separators=(',', ':')).replace('},"', '},\n"') + '\n'); print(len(D), 'posts,', len(P), 'pages:', C['model'])
if '--test' in sys.argv:
    rng, big = np.random.default_rng(7), [d for d in D if d[0] + d[1] >= 40]; par = {a: fit([d for d in D if d[2] != a]) for a in {d[2] for d in big}}
    print('likers seen | how far off, in points: page only, post only, combined | stated error | truth inside the 68% and 95% range')
    for k in (0, 3, 8, 17, 40):
        R = []
        for f, m, a in big:
            if f + m < k + 20: continue
            b = before(a, *par[a])
            for _ in range(60):
                fa = int(rng.hypergeometric(f, m, k)) if k else 0; n = f + m - k; y = (f - fa) / n; v = b * likely(fa, k - fa)[0]; v /= v.sum(); mean = (v * share).sum()
                ys = np.sort(rng.binomial(n, share[np.minimum(360, np.searchsorted(v.cumsum(), rng.random(400)))]) / n)
                R.append(((page[a] * share).sum() - y, (fa + 1) / (k + 2) - y, mean - y, y * (1 - y) / n, (v * (share - mean) ** 2).sum(), ys[64] <= y <= ys[336], ys[10] <= y <= ys[390]))
        R = np.array(R, float); off = [100 * np.sqrt(max(0, (R[:, i] ** 2).mean() - R[:, 3].mean())) for i in range(3)]
        print(f'{k:11d} | {off[0]:.1f}, {off[1]:.1f}, {off[2]:.1f} | {100 * np.sqrt(R[:, 4].mean()):.1f} | {100 * R[:, 5].mean():.0f}% and {100 * R[:, 6].mean():.0f}%')
