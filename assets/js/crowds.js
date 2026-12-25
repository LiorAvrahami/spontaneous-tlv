/* The "Who comes" page: every crowd on one map, then one crowd up close. */
import { icon } from './icons.js';
import { esc, mfBar, pageButtons } from './card.js';
import { METRICS, METRIC, show, pm, standsOut, hundred, link, pairAt } from './crowd.js';
import { shortDate, timeOf, weekday, DAY } from './time.js';
import { priceText, many } from './facts.js';

const KINDS = { alone: ['user-round', 'alone in the photo'], couple: ['heart', 'with a partner'], group: ['users-round', 'with friends'], child: ['baby', 'with a child'], withpet: ['dog', 'with an animal'], pet: ['paw-print', 'an animal alone'], art: ['palette', 'a drawing or artwork'], thing: ['mountain', 'a place or an object'], logo: ['store', 'a business'], none: ['circle-user-round', 'no photo'] };
const AGES = ['Under 25', '25 to 34', '35 to 49', '50 and up'];
/* id: [name, icon, who has it, who does not, "… of them" sentence] */
const YES = {
  women: ['Women', 'venus', 'Women', 'Men', 'are women'], young: ['Looks under 30', 'cake', 'People who look under 30', 'People who look 30 or older', 'look under 30'],
  smile: ['Smiling', 'smile', 'People who smile', 'People who don\'t smile', 'smile'], out: ['Outdoors', 'trees', 'Photographed outdoors', 'Not outdoors', 'are photographed outdoors'],
  perform: ['Performing', 'guitar', 'People who play or perform', 'Everyone else', 'play or perform'], company: ['With others', 'users-round', 'Photographed with others', 'Alone in the photo', 'are photographed with others'],
  animal: ['With an animal', 'dog', 'People with an animal', 'No animal', 'have an animal in the photo'], bw: ['Black and white', 'contrast', 'Black and white photo', 'Colour photo', 'chose black and white'] };
const PAIR = ['women', 'young', 'smile', 'out', 'perform', 'company', 'bw'];
const NS = 'http://www.w3.org/2000/svg', svg = (t, a = {}, kids = []) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); e.append(...kids); return e; };
const ticks = (a, b, n = 6) => { const r = (b - a) / n, p = 10 ** Math.floor(Math.log10(r)), s = [1, 2, 5, 10].map(k => k * p).find(k => k >= r), o = []; for (let v = Math.ceil(a / s) * s; v <= b + 1e-9; v += s) o.push(+v.toFixed(6)); return o; };

/** `events`: what passes the filters, per page. `narrowed`: is a filter on; then a page without a fitting event is left out. `mine` and `barred`: is a page bookmarked or hidden. */
export function draw(main, { C, S, events, narrowed, chosen, mine, barred, go, changed, popup }) {
  let mode = S.mode; const n = k => events[k]?.length || 0, here = k => !barred(k) && (!narrowed || n(k) > 0), count = Object.keys(C.pages).filter(here).length;
  const id = C.pages[S.page] ? S.page : '', s = id ? C.pages[id] : C.all, x = METRIC[S.x] || METRIC.women, y = METRIC[S.y] && S.y !== x.id ? METRIC[S.y] : x.id === 'age' ? METRIC.women : METRIC.age;
  const opt = (v, not) => METRICS.map(m => `<option value="${m.id}" ${m === v ? 'selected' : ''} ${m === not ? 'disabled' : ''}>${m.name}</option>`).join('');
  main.innerHTML = `<div class="bar"><h1>Who comes${narrowed ? `: ${many(count, 'page')}` : ''}</h1>${chosen}</div>
  <div class="who"><section class="panel cmap" aria-label="All crowds">
    <div class="modes" role="group" aria-label="How to show the pages">${[['map', 'chart-scatter', 'Compare'], ['net', 'waypoints', 'Shared people'], ['table', 'table-2', 'Table']].map(([m, i, t]) => `<button data-mode="${m}" aria-pressed="${mode === m}">${icon(i)}${t}</button>`).join('')}</div>
    <div class="axes" ${mode === 'net' ? 'hidden' : ''}><label>Across <select data-axis="x">${opt(x, y)}</select></label><button class="btn icon" data-swap aria-label="Swap the two axes" title="Swap the two axes">${icon('arrow-left-right')}</button><label>Up <select data-axis="y">${opt(y, x)}</select></label></div>
    <div class="plot"></div><p class="sizes"></p><p class="rel"></p></section>
    <section class="panel one" aria-live="polite">${profile(id, s, C, { L: events[id] || [], narrowed, mine: mine(id) })}</section></div>`;
  const box = main.querySelector('.plot'), pts = Object.entries(C.pages).map(([k, p]) => ({ k, p, a: x.get(p), b: y.get(p), n: n(k), mine: mine(k), here: here(k) })).filter(q => q.a && q.b), shown = pts.filter(q => q.here);
  const pick = k => go({ page: k === id ? '' : k }), rel = main.querySelector('.rel'), key = main.querySelector('.sizes');
  const paint = () => {
    key.innerHTML = ''; if (!count) { rel.textContent = ''; box.innerHTML = '<div class="empty"><p>No page has an event that passes all of these.</p><button class="btn" data-act="reset">Show every page</button></div>'; return; }
    if (mode === 'table') { drawTable(box, C, x, id, here, n); rel.textContent = `Sorted by ${x.name.toLowerCase()}`; } else if (mode === 'net') rel.innerHTML = network(box, C, id, pick, here);
    else { scatter(box, pts, x, y, id, pick); key.innerHTML = sizeKey(shown, box.clientWidth); rel.innerHTML = relation(shown, x, y); }
  };
  paint(); let w = box.clientWidth; draw.obs?.disconnect(); (draw.obs = new ResizeObserver(() => { if (box.clientWidth !== w) { w = box.clientWidth; paint(); } })).observe(box);
  const pair = main.querySelector('.pairs'); if (pair) pairs(pair, s, C);
  main.onchange = e => { const a = e.target.dataset.axis; if (a) go({ [a]: e.target.value }); };
  main.onclick = e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.mode) { mode = S.mode = t.dataset.mode; changed(); main.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b === t)); main.querySelector('.axes').hidden = mode === 'net'; paint(); }
    else if ('swap' in t.dataset) go({ x: y.id, y: x.id });
    else if ('page' in t.dataset) go({ page: t.dataset.page }, true);
    else if ('up' in t.dataset) popup(`${esc(s.name)}: coming up`, upcoming(events[id]));
  };
}

/* ---------- the map of crowds ---------- */
function relation(P, x, y) {
  if (P.length < 6) return 'Too few pages to see a link between the two';
  const n = P.length, m = f => P.reduce((s, p) => s + f(p), 0) / n, ax = m(p => p.a.v), ay = m(p => p.b.v), c = m(p => (p.a.v - ax) * (p.b.v - ay)), r = c / Math.sqrt(m(p => (p.a.v - ax) ** 2) * m(p => (p.b.v - ay) ** 2)), e = (1 - r * r) / Math.sqrt(n - 1);
  const words = Math.abs(r) < 2 * e ? 'No clear link between the two' : `Pages with ${x.id === 'age' ? 'an older crowd' : `more “${esc(x.name.toLowerCase())}”`} tend to have ${y.id === 'age' ? (r > 0 ? 'an older' : 'a younger') + ' crowd' : `${r > 0 ? 'more' : 'less'} “${esc(y.name.toLowerCase())}”`}`;
  return `${words} (r = ${r < 0 ? '−' : ''}${Math.abs(r).toFixed(2)} ± ${e.toFixed(2)})`;
}
/** A dot grows with every event, but less and less: with the logarithm of their number. */
const radius = (n, W) => n ? 5 + (W < 480 ? 2.6 : 3.4) * Math.log(n) : 3.5;
const before = {};   // each page's last radius, to grow or shrink from
function sizeKey(P, W) {
  const top = Math.max(...P.map(p => p.n)), steps = [1, 2, 5, 10, 20, 40, 80, 160].filter(v => v <= top), L = steps.length < 4 ? steps : [1, steps[steps.length >> 1], steps.at(-1)];
  const dot = (r, cls = '') => `<svg width="${Math.ceil(2 * r + 4)}" height="${Math.ceil(2 * r + 4)}" aria-hidden="true"><circle cx="50%" cy="50%" r="${r.toFixed(1)}" class="dot ${cls}"/></svg>`;
  return L.map((v, i) => `<span>${dot(radius(v, W))}${i === L.length - 1 ? many(v) : v}</span>`).join('') + (P.some(p => !p.n) ? `<span>${dot(radius(0, W), 'none')}nothing coming up</span>` : '') + (P.some(p => p.mine) ? `<span>${dot(6, 'mine')}bookmarked</span>` : '');
}
function scatter(box, all, X, Y, sel, pick) {
  const P = all.filter(p => p.here), W = Math.max(300, box.clientWidth), H = Math.round(Math.min(560, Math.max(340, Math.min(W * .8, innerHeight - 330)))), L = 46, R = 14, T = 12, B = 44; box.replaceChildren();
  const range = f => { const v = all.map(f);   /* of every page, so the dots keep their places when a filter takes some away */ let a = Math.min(...v), b = Math.max(...v); const d = (b - a) * .07 || 1; return [a - d, b + d]; }, [x0, x1] = range(p => p.a.v), [y0, y1] = range(p => p.b.v);
  const px = v => L + (v - x0) / (x1 - x0) * (W - L - R), py = v => H - B - (v - y0) / (y1 - y0) * (H - T - B);
  const el = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'group', 'aria-label': `${X.name} across, ${Y.name} up, one dot per page` });
  for (const v of ticks(x0, x1)) el.append(svg('line', { x1: px(v), x2: px(v), y1: T, y2: H - B, class: 'grid' }), svg('text', { x: px(v), y: H - B + 18, 'text-anchor': 'middle' }, [v + X.unit]));
  for (const v of ticks(y0, y1)) el.append(svg('line', { x1: L, x2: W - R, y1: py(v), y2: py(v), class: 'grid' }), svg('text', { x: L - 8, y: py(v) + 5, 'text-anchor': 'end' }, [v + Y.unit]));
  el.append(svg('text', { x: (L + W - R) / 2, y: H - 5, 'text-anchor': 'middle', class: 'ax' }, [X.name]), svg('text', { x: 0, y: 0, transform: `translate(12 ${(T + H - B) / 2}) rotate(-90)`, 'text-anchor': 'middle', class: 'ax' }, [Y.name]));
  const Q = P.map(p => ({ ...p, cx: px(p.a.v), cy: py(p.b.v), on: p.k === sel, r: radius(p.n, W) })), err = svg('g', { class: 'err' }), dots = svg('g'), names = svg('g', { class: 'names' }); el.append(err, dots, names);
  const cross = q => [svg('line', { x1: px(Math.max(x0, q.a.v - q.a.e)), x2: px(Math.min(x1, q.a.v + q.a.e)), y1: q.cy, y2: q.cy }), svg('line', { x1: q.cx, x2: q.cx, y1: py(Math.max(y0, q.b.v - q.b.e)), y2: py(Math.min(y1, q.b.v + q.b.e)) })];
  Q.sort((a, b) => b.r - a.r || a.on - b.on);   // small dots lie on top of big ones, also of the chosen one
  for (const q of Q) { const c = svg('circle', { cx: q.cx, cy: q.cy, r: before[q.k] ?? q.r, class: `dot ${q.n ? '' : 'none'} ${q.mine ? 'mine' : ''} ${q.on ? 'on' : ''}`, tabindex: 0, role: 'button', 'aria-label': `${q.p.name}, ${many(q.n)}: ${X.name} ${show(X, q.a)} ${pm(q.a)}, ${Y.name} ${show(Y, q.b)} ${pm(q.b)}` }); c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(q.k); } }); c.addEventListener('focus', () => tip(q)); c.addEventListener('blur', () => tip(null)); dots.append(c); q.c = c; }
  box.append(el); requestAnimationFrame(() => Q.forEach(q => q.c.setAttribute('r', q.r))); for (const p of all) before[p.k] = p.here ? radius(p.n, W) : 0;
  /* names: bookmarked pages and big dots first, then the outermost, and only where there is room */
  const mx = Q.reduce((s, q) => s + q.cx, 0) / Q.length, my = Q.reduce((s, q) => s + q.cy, 0) / Q.length, taken = [], hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3], covers = (z, b, m) => Math.hypot(z.cx - Math.max(b[0] - m, Math.min(z.cx, b[2] + m)), z.cy - Math.max(b[1], Math.min(z.cy, b[3]))) < z.r;
  /* `covers`: 7 px free at both ends, so that no name seems to belong to somebody else's dot */
  const far = q => (q.on ? 1e9 : 0) + (q.mine ? 9 : 0) + (q.n > 3 ? q.r / 9 : 0) + Math.hypot((q.cx - mx) / W, (q.cy - my) / H);
  for (const q of [...Q].sort((a, b) => far(b) - far(a))) { const t = svg('text', { class: q.on ? 'on' : '' }, [q.p.name]); names.append(t); const w = t.getComputedTextLength(), h = 13; let ok = false;
    const s = q.r * .7 + 3; for (const [dx, dy, an] of [[q.r + 5, 4, 0], [-q.r - 5, 4, 1], [0, -q.r - 5, .5], [0, q.r + 14.5, .5], [q.r + 4, -4, 0], [q.r + 4, 12, 0], [-q.r - 4, -4, 1], [-q.r - 4, 12, 1], [s, -s + 2, 0], [s, s + 7, 0], [-s, -s + 2, 1], [-s, s + 7, 1], [-q.r, -q.r - 5, 0], [-q.r, q.r + 14.5, 0], [q.r, -q.r - 5, 1], [q.r, q.r + 14.5, 1]]) { const X0 = q.cx + dx - an * w, b = [X0 - 1, q.cy + dy - h + 3, X0 + w + 1, q.cy + dy + 2]; if (b[0] < L || b[2] > W - 2 || b[1] < 0 || b[3] > H - B) continue; if (taken.some(k => hit(k, b)) || Q.some(z => covers(z, b, z === q ? 0 : 7))) continue; t.setAttribute('x', X0); t.setAttribute('y', q.cy + dy); taken.push(b); ok = true; break; }
    if (!ok) t.remove(); }
  const tt = document.createElement('div'); tt.className = 'tip'; tt.hidden = true; box.append(tt); const on = Q.find(q => q.on); if (on) err.append(...cross(on));
  function tip(q) { err.replaceChildren(...(on ? cross(on) : []), ...(q && q !== on ? cross(q) : [])); Q.forEach(z => z.c.classList.toggle('hot', z === q)); tt.hidden = !q; if (!q) return; tt.replaceChildren(); const b = document.createElement('b'); b.textContent = q.p.name; tt.append(b);
    for (const [m, v] of [[X, q.a], [Y, q.b]]) { const d = document.createElement('div'), n = document.createElement('strong'); n.textContent = `${show(m, v)} ${pm(v)}`; d.append(n, ' ' + m.name); tt.append(d); }
    const d = document.createElement('div'); d.textContent = q.n ? many(q.n) : 'Nothing coming up'; tt.append(d);
    const k = box.clientWidth / W, l = q.cx * k, right = l > box.clientWidth * .6; tt.style.left = right ? '' : l + q.r + 8 + 'px'; tt.style.right = right ? box.clientWidth - l + q.r + 8 + 'px' : ''; tt.style.top = Math.max(0, q.cy * k - 30) + 'px'; }
  const near = e => { const r = el.getBoundingClientRect(), k = W / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k; const d = q => Math.hypot(q.cx - x, q.cy - y) - q.r, on = Q.filter(q => d(q) < 1).sort((a, b) => a.r - b.r)[0], q = on || Q.reduce((a, b) => d(b) < d(a) ? b : a); return d(q) < 26 ? q : null; };
  el.addEventListener('pointermove', e => { const q = near(e); tip(q); el.style.cursor = q ? 'pointer' : ''; }); el.addEventListener('pointerleave', () => tip(null)); el.addEventListener('click', e => { const q = near(e); if (q) pick(q.k); });
}
/* ---------- pages that share people ---------- */
const places = new Map();
/** Where to put each page: springs pull linked pages together, everything else pushes apart. The tidiest of 60 tries wins. */
function arrange(wide, L, W, H) {
  const key = `${W}x${H}`; if (places.has(key)) return places.get(key); const n = wide.length, k = 0.82 * Math.sqrt(W * H / n), bx = (P, i, v) => Math.max(wide[i] / 2 + 3, Math.min(W - wide[i] / 2 - 3, v)), by = v => Math.max(22, Math.min(H - 12, v)); let best = null;
  for (let seed = 1; seed <= 60; seed++) { let r = seed * 7919; const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648, P = wide.map(() => [rnd() * W, rnd() * H]);
    for (let t = 0; t < 240; t++) { const T = W / 7 * (1 - t / 240) + .5, D = P.map(p => [(W / 2 - p[0]) * .05, (H / 2 - p[1]) * .09]);
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const x = P[i][0] - P[j][0], y = P[i][1] - P[j][1], d = Math.hypot(x, y) || .1, f = k * k / d / d; D[i][0] += x * f; D[i][1] += y * f; D[j][0] -= x * f; D[j][1] -= y * f; }
      for (const [i, j, w] of L) { const x = P[i][0] - P[j][0], y = P[i][1] - P[j][1], f = Math.hypot(x, y) / k * w; D[i][0] -= x * f; D[i][1] -= y * f; D[j][0] += x * f; D[j][1] += y * f; }
      P.forEach((p, i) => { const d = Math.hypot(...D[i]) || 1, m = Math.min(d, T) / d; p[0] = bx(P, i, p[0] + D[i][0] * m); p[1] = by(p[1] + D[i][1] * m); }); }
    let bad = 0; for (let t = 0; t < 260; t++) { bad = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const x = P[j][0] - P[i][0], y = P[j][1] - P[i][1], ox = (wide[i] + wide[j]) / 2 + 6 - Math.abs(x), oy = 32 - Math.abs(y); if (ox <= 0 || oy <= 0) continue; bad++; if (ox < oy * 1.3) { const s = (ox / 4 + .3) * (x < 0 ? -1 : 1); P[i][0] -= s; P[j][0] += s; } else { const s = (oy / 4 + .3) * (y < 0 ? -1 : 1); P[i][1] -= s; P[j][1] += s; } } P.forEach((p, i) => { p[0] = bx(P, i, p[0]); p[1] = by(p[1]); }); if (!bad) break; }
    const s = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let cross = 0; for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const [i, j] = L[a], [u, v] = L[b]; if (i === u || i === v || j === u || j === v) continue; if (s(P[i], P[j], P[u]) * s(P[i], P[j], P[v]) < 0 && s(P[u], P[v], P[i]) * s(P[u], P[v], P[j]) < 0) cross++; }
    const score = cross + 25 * bad; if (!best || score < best.score) best = { score, P }; }
  places.set(key, best.P); return best.P;
}
function network(box, C, sel, pick, here) {
  const links = new Map(); for (const [k, p] of Object.entries(C.pages)) for (const [o, shared, , lift] of p.near || []) if (lift >= 2.6 && C.pages[o]) links.set([k, o].sort().join('|'), [k, o, shared, lift]);
  const L = [...links.values()], ids = [...new Set(L.flatMap(l => [l[0], l[1]]))].sort(), W = Math.max(320, box.clientWidth), H = Math.round(W < 480 ? W * 1.5 : Math.min(540, W * .82)); box.replaceChildren();
  const el = svg('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'group', 'aria-label': 'Pages that share people' }), g = svg('g', { class: 'ties' }), d = svg('g'), nm = svg('g', { class: 'names' }); el.append(g, d, nm); box.append(el);
  const T = ids.map(k => { const t = svg('text', { class: k === sel ? 'on' : '' }, [C.pages[k].name]); nm.append(t); return t; }), P = arrange(T.map(t => t.getComputedTextLength()), L.map(l => [ids.indexOf(l[0]), ids.indexOf(l[1]), Math.min(l[3], 30) ** .25]), W, H);
  /* Every page keeps its place; those that a filter takes away leave a gap. */
  const on = ids.map(here); T.forEach((t, i) => { if (!on[i]) t.remove(); });
  for (const [a, b, n, x] of L) { if (!here(a) || !here(b)) continue; const [i, j] = [ids.indexOf(a), ids.indexOf(b)], t = svg('line', { x1: P[i][0], y1: P[i][1], x2: P[j][0], y2: P[j][1], 'stroke-width': Math.min(9, .7 + x ** .62).toFixed(1), class: a === sel || b === sel ? 'on' : '' }); t.append(svg('title', {}, [`${C.pages[a].name} and ${C.pages[b].name} share ${n} people, ${x} times more than chance`])); g.append(t); }
  ids.forEach((k, i) => { if (!on[i]) return; const c = svg('circle', { cx: P[i][0], cy: P[i][1], r: k === sel ? 8 : 5.5, class: k === sel ? 'dot on' : 'dot', tabindex: 0, role: 'button', 'aria-label': `${C.pages[k].name}, tied to ${L.filter(l => (l[0] === k || l[1] === k) && here(l[0]) && here(l[1])).map(l => C.pages[l[0] === k ? l[1] : l[0]].name).join(', ')}` }); c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(k); } }); d.append(c); T[i].setAttribute('x', P[i][0]); T[i].setAttribute('y', P[i][1] - 10); T[i].setAttribute('text-anchor', 'middle'); });
  el.addEventListener('click', e => { const r = el.getBoundingClientRect(), k = W / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k, d = i => on[i] ? Math.hypot(P[i][0] - x, P[i][1] - 5 - y) : 1e9, i = ids.reduce((a, _, q) => d(q) < d(a) ? q : a, 0); if (d(i) < 34) pick(ids[i]); });
  const alone = Object.entries(C.pages).filter(([k]) => !ids.includes(k) && here(k)).sort((a, b) => a[1].name < b[1].name ? -1 : 1);
  return `Thicker line: more people in common than chance.${alone.length ? ` <span class="alone">No strong tie: ${alone.map(([k, p]) => `<button data-page="${esc(k)}">${esc(p.name)}</button>`).join(', ')}.</span>` : ''}`;
}
function drawTable(box, C, by, sel, here, n) {
  const L = Object.entries(C.pages).filter(([k]) => here(k)).sort((a, b) => (by.get(b[1])?.v ?? -1) - (by.get(a[1])?.v ?? -1));
  box.innerHTML = `<div class="tscroll" tabindex="0"><table><thead><tr><th scope="col">Page</th><th scope="col">Events</th>${METRICS.map(m => `<th scope="col" ${m === by ? 'aria-sort="descending"' : ''}>${esc(m.name)}</th>`).join('')}<th scope="col">Photos read</th></tr></thead><tbody>${L.map(([k, p]) => `<tr ${k === sel ? 'class="on"' : ''}><th scope="row"><button data-page="${esc(k)}">${esc(p.name)}</button></th><td>${n(k)}</td>${METRICS.map(m => { const v = m.get(p); return `<td>${v ? `${show(m, v)} <small>${pm(v)}</small>` : ''}</td>`; }).join('')}<td>${p.n}</td></tr>`).join('')}</tbody></table></div>`;
}

/* ---------- one crowd ---------- */
/** The popup behind "Coming up": one row per event, pressing it opens the event in the list. */
const upcoming = L => `<div class="evs">${L.map(([e, at]) => `<button data-event="${e.id}"><span class="plate ${[5, 6].includes(weekday(at)) ? 'wk' : ''}"><small>${DAY[weekday(at)].slice(0, 3)}</small><b>${shortDate(at)}</b></span><span><b>${esc(e.title)}</b><small>${timeOf(at)}, ${esc(priceText(e.price))}${e.next.length > 1 ? `, ${esc(e.kind === 'dropin' && e.schedule ? e.schedule : 'more dates')}` : ''}</small></span></button>`).join('')}</div>`;
function profile(id, s, C, { L, narrowed, mine }) {
  const cap = t => t[0].toUpperCase() + t.slice(1), out = id ? standsOut(s, 3).map(o => o.t) : [], K = C.kinds, H = hundred(s.kind);
  const wall = K.flatMap((k, i) => Array(H[i]).fill(k)), age = s.age;
  return `<header ${id ? `data-key="@${esc(id)}"` : ''}><h2>${esc(s.name)}</h2>${id ? `<a class="btn" href="https://www.instagram.com/${esc(id)}/" target="_blank" rel="noopener">${icon('camera')}@${esc(id)}</a>${pageButtons({ word: 'page', mine }, true)}<button class="btn icon" data-page="" aria-label="Back to all pages together" title="Back to all pages together">${icon('x')}</button>` : ''}</header>
  <p class="sum">${cap([age && `about <b>${Math.round(age.mean)}</b> on average`, ...out].filter(Boolean).join(', '))}. <small>${s.n.toLocaleString('en')} photos${s.date ? `, ${shortDate(s.date + 'T00:00')}` : ''}</small></p>
  ${mfBar(s, 'Men and women', `from likes, ±${Math.max(1, Math.round(s.se))}`)}
  ${L.length ? `<button class="btn up" data-up>${icon('calendar-days')}Coming up: ${many(L.length)}</button>` : `<p class="note">${!id ? 'Press a dot to meet one crowd' : narrowed ? 'None of its events passes the filters' : 'Nothing coming up'}</p>`}
  <h3>If 100 of them came</h3>
  <div class="wall" role="img" aria-label="${K.map((k, i) => H[i] ? `${H[i]} ${KINDS[k][1]}` : '').filter(Boolean).join(', ')}">${wall.map(k => icon(KINDS[k][0], k === 'alone' ? '' : 'other')).join('')}</div>
  <ul class="wkey">${K.map((k, i) => H[i] ? `<li>${icon(KINDS[k][0], k === 'alone' ? '' : 'other')}<b>${H[i]}</b> ${KINDS[k][1]}</li>` : '').join('')}</ul>
  ${age ? `<h3>Ages</h3><div class="ages" role="img" aria-label="${AGES.map((a, i) => `${a}: ${age.g[i]}%`).join(', ')}">${AGES.map((a, i) => `<div><span class="col"><i style="height:${Math.max(1, age.g[i])}%"></i>${id ? `<u style="bottom:${C.all.age.g[i]}%"></u>` : ''}<b style="bottom:${Math.max(id ? C.all.age.g[i] : 0, age.g[i])}%">${age.g[i]}%</b></span><small>${a}</small></div>`).join('')}</div><p class="note">${id ? '<u class="avg"></u> all pages. ' : ''}Can be off by up to 5 years</p>` : ''}
  ${id ? `<h3>Compared with the other pages</h3><div class="strips">${METRICS.map(m => { const v = m.get(s); if (!v) return ''; const lo = m.min, w = m.max - m.min || 1, at = q => Math.max(0, Math.min(100, 4 + 92 * (q - lo) / w)); return `<div class="strip"><span class="nm">${icon(m.icon)}${esc(m.name)}</span><span class="track"><small>${Math.round(lo)}</small><span class="line">${Object.entries(C.pages).filter(([k]) => k !== id).map(([, p]) => m.get(p)).filter(Boolean).map(q => `<i style="left:${at(q.v).toFixed(1)}%"></i>`).join('')}<em style="left:${at(v.v - v.e).toFixed(1)}%;width:${(at(v.v + v.e) - at(v.v - v.e)).toFixed(1)}%"></em><b style="left:${at(v.v).toFixed(1)}%"></b></span><small>${Math.round(m.max)}</small></span><span class="val"><b>${show(m, v)}</b> ${pm(v)}</span></div>`; }).join('')}</div><p class="note"><i class="kd"></i> this page and its error <i class="kl"></i> the other pages</p>` : ''}
  <h3>What goes together in this crowd</h3><div class="pairs"></div>
  ${s.near?.length ? `<h3>The same people also like</h3><div class="near">${s.near.slice(0, 8).map(([k, , , lift]) => `<button class="chip" data-page="${esc(k)}">${esc(C.pages[k].name)}<i>${lift < 10 ? lift.toFixed(1) : Math.round(lift)}×</i></button>`).join('')}</div><p class="note">${s.near[0][3] < 10 ? s.near[0][3].toFixed(1) : Math.round(s.near[0][3])}× means ${s.near[0][3] < 10 ? s.near[0][3].toFixed(1) : Math.round(s.near[0][3])} times more people in common than chance</p>` : ''}`;
}

/* ---------- links between properties inside one crowd ---------- */
function pairs(box, s, C) {
  const N = C.yes.length, at = (a, b) => { const i = C.yes.indexOf(a), j = C.yes.indexOf(b), q = s.pairs[pairAt(N, i, j)]; return i < j ? q : [q[0], q[2], q[1], q[3]]; };
  const L = []; PAIR.forEach((r, i) => PAIR.forEach((c, j) => { if (j < i) { const q = at(c, r), k = link(q); L.push({ r, c, i, j, k, sure: !!k && Math.abs(k.z) > 2.58 && Math.min(q[0] + q[1], q[2] + q[3], q[0] + q[2], q[1] + q[3]) >= 5 }); } }));
  const best = [...L].filter(l => l.sure).sort((a, b) => Math.abs(b.k.z) - Math.abs(a.k.z))[0] || L[0];
  const fill = l => !l.sure ? '' : `background:color-mix(in srgb,var(--${l.k.r > 0 ? 'more' : 'less'}) ${Math.round(28 + 72 * Math.min(1, Math.abs(l.k.r) / .45))}%,var(--slab))`;
  box.innerHTML = `<div class="grid7">${PAIR.slice(1).map((r, i) => `<span class="rn">${YES[r][0]}${icon(YES[r][1])}</span>${PAIR.slice(0, -1).map((c, j) => { const l = L.find(q => q.r === r && q.c === c); return l ? `<button class="cellb ${l.sure ? '' : 'un'}" data-k="${L.indexOf(l)}" style="${fill(l)}" aria-label="${YES[c][0]} and ${YES[r][0]}: ${l.sure ? (l.k.r > 0 ? 'go together' : 'avoid each other') : 'too close to call'}"></button>` : '<span></span>'; }).join('')}`).join('')}<span></span>${PAIR.slice(0, -1).map(c => `<span class="cn" title="${YES[c][0]}">${icon(YES[c][1])}</span>`).join('')}</div><div class="why" aria-live="polite"></div>
  <p class="note"><i class="k kmore"></i> more often together than chance <i class="k kless"></i> less often <i class="k kun"></i> too close to call</p>`;
  const why = box.querySelector('.why'), pick = l => { box.querySelectorAll('.cellb').forEach(b => b.classList.toggle('on', L[b.dataset.k] === l)); const A = YES[l.c], B = YES[l.r]; if (!l.k) { why.innerHTML = '<p>Not enough people to say.</p>'; return; }
    why.innerHTML = `<p>How many ${B[4]}?</p>${[[A[2], l.k.first], [A[3], l.k.second]].map(([t, v]) => `<div class="two"><span>${esc(t)} <small>(${v.n})</small></span><span class="tr"><i style="width:${v.v.toFixed(1)}%"></i><em style="left:${Math.max(0, v.v - v.e).toFixed(1)}%;width:${(Math.min(100, v.v + v.e) - Math.max(0, v.v - v.e)).toFixed(1)}%"></em></span><b>${show({ unit: '%' }, v)}</b></div>`).join('')}<p class="note">${l.sure ? `Not a fluke: the odds are ${Math.abs(l.k.z) > 3.9 ? 'under 1 in 10,000' : Math.abs(l.k.z) > 3.3 ? 'under 1 in 1,000' : 'under 1 in 100'}.` : 'This difference could be chance.'}</p>`; };
  box.addEventListener('click', e => { const b = e.target.closest('.cellb'); if (b) { e.stopPropagation(); pick(L[b.dataset.k]); } }); pick(best);
}
