/* What a crowd looks like, worked out from the totals in data/crowd.json. Shared by the cards and the "Who comes" page. */
const pc = (k, n) => { if (!n) return null; const p = k / n, q = (k + 1) / (n + 2), u = k && k < n ? p : q; return { v: 100 * p, e: 100 * Math.sqrt(u * (1 - u) / n), k, n }; };
/* `extra` = how far a page's number can be off because of the reader itself, in points (docs/reading-a-crowd.md). */
const yes = (id, extra = 0) => s => { const x = s.yes && pc(...s.yes[id]); if (x) x.e = Math.hypot(x.e, extra); return x; };
const kind = (i, C) => s => s.kind && pc(s.kind[C.kinds.indexOf(i)], s.n);

/** Everything that is measured. `high` and `low` are said about a page that stands out. */
export const METRICS = [
  { id: 'women', name: 'Women', icon: 'venus', unit: '%', get: s => pc(s.f, s.m + s.f) },
  { id: 'age', name: 'Average age', icon: 'cake', unit: '', get: s => s.age && { v: s.age.mean, e: s.age.se }, high: 'older than most', low: 'younger than most' },
  { id: 'smile', name: 'Smiling', icon: 'smile', unit: '%', get: yes('smile', 2), high: 'lots of smiling', low: 'few smiles' },
  { id: 'perform', name: 'Playing or performing', icon: 'guitar', unit: '%', get: yes('perform'), high: 'many performers' },
  { id: 'regulars', name: 'Regulars', icon: 'house', unit: '%', get: s => s.regulars == null ? null : { v: s.regulars, e: s.regse }, high: 'many regulars', low: 'few regulars' },
  { id: 'out', name: 'Photo taken outdoors', icon: 'trees', unit: '%', get: yes('out', 2), high: 'many outdoor photos', low: 'few outdoor photos' },
  { id: 'company', name: 'With a partner, friends or a child', icon: 'users-round', unit: '%', get: yes('company'), high: 'often photographed with others' },
  { id: 'art', name: 'A drawing instead of a face', icon: 'palette', unit: '%', kind: 'art', high: 'many drawings instead of faces' },
  { id: 'bw', name: 'Black and white photo', icon: 'contrast', unit: '%', get: yes('bw'), high: 'many black and white photos' },
  { id: 'logo', name: 'A business, not a person', icon: 'store', unit: '%', kind: 'logo', high: 'many businesses' },
];
export const METRIC = Object.fromEntries(METRICS.map(m => [m.id, m]));
export function setup(C) { for (const m of METRICS) if (m.kind) m.get = kind(m.kind, C); for (const m of METRICS) { const v = Object.values(C.pages).map(s => m.get(s)?.v).filter(x => x != null), a = v.reduce((x, y) => x + y, 0) / v.length; m.mean = a; m.sd = Math.sqrt(v.reduce((x, y) => x + (y - a) ** 2, 0) / v.length); m.min = Math.min(...v); m.max = Math.max(...v); } }
export const show = (m, x) => `${x.v < 1 && x.v > 0 && m.unit ? '<1' : Math.round(x.v)}${m.unit}`;
export const pm = x => x.e < 0.95 ? '±1' : `±${Math.round(x.e)}`;

/** Up to `k` ways in which this page differs from the others: over one spread away, and more than twice its own error. */
export function standsOut(s, k = 2) {
  return METRICS.filter(m => m.high || m.low).map(m => { const x = m.get(s); if (!x) return null; const d = x.v - m.mean; return Math.abs(d) > m.sd && Math.abs(d) > 2 * x.e && (d > 0 ? m.high : m.low) ? { m, z: Math.abs(d) / m.sd, t: d > 0 ? m.high : m.low } : null; }).filter(Boolean).sort((a, b) => b.z - a.z).slice(0, k);
}
/** Tags worked out from the crowd, for the filters. */
export function crowdTags(s) {
  if (!s || !s.yes) return []; const g = id => METRIC[id].get(s), t = [];
  if (g('age')) t.push(g('age').v < 28.6 ? 'younger' : g('age').v > 31.5 ? 'older' : '');
  if (g('regulars')?.v >= 16) t.push('regulars'); if (g('smile').v > METRIC.smile.mean + 0.6 * METRIC.smile.sd) t.push('smiley'); return t.filter(Boolean);
}
/** 100 people in the same proportions as the sample (largest remainder). */
export function hundred(counts) {
  const n = counts.reduce((a, b) => a + b, 0), x = counts.map(c => 100 * c / n), r = x.map(Math.floor); let left = 100 - r.reduce((a, b) => a + b, 0);
  x.map((v, i) => [v - r[i], i]).sort((a, b) => b[0] - a[0]).slice(0, left).forEach(([, i]) => r[i]++); return r;
}
/** Two yes/no properties: [both, only the first, only the second, neither] -> link strength and its size in standard errors. */
export function link([a, b, c, d]) { const q = (a + b) * (c + d) * (a + c) * (b + d); if (!q) return null; const r = (a * d - b * c) / Math.sqrt(q); return { r, z: r * Math.sqrt(a + b + c + d), first: pc(a, a + b), second: pc(c, c + d) }; }
export const pairAt = (n, i, j) => { if (i > j) [i, j] = [j, i]; return i * n - i * (i + 1) / 2 + (j - i - 1); };

/* ---------- one estimate per event ----------
   An event's crowd is usually like its page's crowd, sometimes very different, and its own post says which. tools/model.py learned from
   the counted posts how large that difference tends to be. A post with few likes therefore moves the estimate a little, a post with many decides it. */
const X = Array.from({ length: 181 }, (_, i) => -4.5 + i / 20), SHARE = X.map(v => 1 / (1 + Math.exp(-v))), memo = new Map();
const likely = (f, m) => { const l = SHARE.map(p => f * Math.log(p) + m * Math.log(1 - p)), top = Math.max(...l); return l.map(v => Math.exp(v - top)); };
/** {m, f, se}: men and women in percent and the standard error in points, or null when neither the page nor the post was counted. */
export function estimate(e, C) {
  const page = C.pages[e.account], post = C.posts[e.post], M = C.model; if (!M || !page && !(post && post.m + post.f)) return null;
  const id = `${page ? e.account : ''}|${post ? e.post : ''}`; if (memo.has(id)) return memo.get(id);
  const L = page ? likely(page.f, page.m) : null, P = X.map((v, i) => Math.exp(-(((v - M.mu) / M.s) ** 2) / 2) * (L ? L[i] : 1));
  let W = X.map(v => P.reduce((s, p, j) => p < 1e-9 ? s : s + p * (1 + ((v - X[j] - M.shift) / M.tau) ** 2 / M.nu) ** (-(M.nu + 1) / 2), 0));
  if (post) { const K = likely(post.f, post.m); W = W.map((w, i) => w * K[i]); }
  const sum = W.reduce((a, b) => a + b, 0), f = W.reduce((s, w, i) => s + w * SHARE[i], 0) / sum, sd = Math.sqrt(W.reduce((s, w, i) => s + w * (SHARE[i] - f) ** 2, 0) / sum);
  const r = { m: 100 * (1 - f), f: 100 * f, se: 100 * sd }; memo.set(id, r); return r;
}
