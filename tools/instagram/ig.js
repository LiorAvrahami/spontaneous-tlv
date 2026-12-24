/* ig.js - read-only helpers for scanning a public Instagram page in your own signed-in browser.
   Paste the whole file into the page's console (or the Claude in Chrome javascript tool) on instagram.com.
   It defines window.IG and keeps a copy in localStorage.__ig, so after a page load run (0,eval)(localStorage.__ig).
   Rules: only what is on screen (no private API), never opens a personal profile, and never returns usernames,
   names or photo links. People stay in window.__F inside the page; only counts and captions come out. */
(function igLib() {
  const S = ms => new Promise(r => setTimeout(r, ms));
  const U = async (f, ms = 8000, st = 120) => { const t = Date.now(); for (;;) { let v; try { v = f(); } catch (e) {} if (v) return v; if (Date.now() - t > ms) return null; await S(st); } };
  const dl = () => [...document.querySelectorAll('div[role="dialog"]')];
  const vis = l => [...document.querySelectorAll(`svg[aria-label="${l}"]`)].filter(s => s.getBoundingClientRect().width > 0);
  const btn = s => s && (s.closest('button') || s.closest('[role="button"]') || s.parentElement);
  const leaf = (r, re) => [...r.querySelectorAll('*')].find(e => !e.childElementCount && re.test((e.textContent || '').trim()));
  const num = s => { const m = String(s).replace(/,/g, '').match(/([\d.]+)\s*([KkMm]?)/); if (!m) return null; return Math.round(+m[1] * (/k/i.test(m[2]) ? 1e3 : /m/i.test(m[2]) ? 1e6 : 1)); };
  const code = h => (h.match(/\/(?:p|reel)\/([^/]+)/) || [])[1];
  const items = () => [...document.querySelectorAll('main a')].filter(a => /\/(p|reel)\/[^/]+\/?$/.test(a.getAttribute('href') || ''));
  const shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const clean = s => s.replace(/https?:\/\/\S+/g, '[link]').replace(/\n{2,}/g, '\n').trim();

  /* People rows of an open list: [user, photo, sex by first name]. The name is turned into M/F/U here and dropped. */
  const nameOf = i => { let r = i; for (let k = 0; k < 9 && r; k++) { r = r.parentElement; if (r && r.querySelector('button,[role="button"]') && r.innerText) break; } const t = r ? r.innerText.split('\n').map(x => x.trim()).filter(x => x && !/^(Follow|Following|Requested|Follow Back|Verified)$/.test(x)) : []; return t[1] || ''; };
  const sexByName = n => { const D = window.__N; if (!D) return 'U'; const w = n.toLowerCase().replace(/[^\p{L}\s'-]/gu, ' ').split(/[\s'-]+/).filter(Boolean)[0]; return !w ? 'U' : D.f.has(w) ? 'F' : D.m.has(w) ? 'M' : 'U'; };
  const rows = r => { const st = leaf(r, /^Suggested for you$/i); const o = []; r.querySelectorAll('img').forEach(i => { if (st && (st.compareDocumentPosition(i) & 4)) return; const m = (i.alt || '').match(/^(.+)'s profile picture$/); if (m) o.push([m[1], i.currentSrc || i.src, i]); }); return o; };
  const scr = d => [d, ...d.querySelectorAll('div')].filter(e => e.scrollHeight > e.clientHeight + 20 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)).sort((a, b) => b.scrollHeight - a.scrollHeight)[0];
  // The list is virtualized (about 20 rows exist at a time), so scroll in steps and collect as we go.
  const collect = async (d, target, stall = 3, wait = 700) => { const g = new Map(); const take = () => { let n = 0; for (const [u, s, i] of rows(d)) if (!g.has(u) && g.size < target) { g.set(u, [s, sexByName(nameOf(i))]); n++; } return n; }; take(); let k = 0;
    while (g.size < target && k < stall) { const sc = scr(d); const end = x => !x || x.scrollTop + x.clientHeight >= x.scrollHeight - 5; if (end(sc)) { await S(wait); const n = take(); k = n || !end(scr(d)) ? 0 : k + 1; } else { sc.scrollTop += Math.max(100, sc.clientHeight * 0.8); await S(170); take(); } }
    return [...g.entries()].map(([u, [s, n]]) => [u, s, n]); };

  const likeA = r => [...(r || document).querySelectorAll('a')].find(x => /liked_by/.test(x.getAttribute('href') || ''));
  const likesOf = r => { const t = [...r.querySelectorAll('a')].filter(x => /liked_by/.test(x.getAttribute('href') || '')).map(x => (x.textContent || '').trim()).join(' '); const m = t.match(/([\d.,]+[KM]?)\s+(likes?|others?)/i); return m ? num(m[1]) + (/others?/i.test(m[2]) ? 1 : 0) : null; };
  const dateOf = r => { const t = [...r.querySelectorAll('time[datetime]')].filter(x => !x.closest('ul')); const x = t.find(y => y.closest('a')) || t[0] || r.querySelector('time[datetime]'); return x ? x.getAttribute('datetime').slice(0, 10) : ''; };
  const modal = () => dl().find(d => d.querySelector('time[datetime]') && (likeA(d) || d.querySelector('svg[aria-label="Like"],svg[aria-label="Unlike"]')));
  const likesDlg = () => dl().find(x => leaf(x, /^Likes$/));
  const closeLikes = async () => { for (const d of dl().filter(x => leaf(x, /^Likes$/))) { const b = btn(d.querySelector('svg[aria-label="Close"]')); if (b) b.click(); } await U(() => !likesDlg(), 3000, 100); };
  // The first list after moving to a new post can come up empty: close it and try again, up to 3 times.
  const openLikes = async () => { for (let t = 0; t < 3; t++) { const a = await U(() => likeA(modal() || document), 6000); if (!a) return null; a.click(); const d = await U(() => { const x = likesDlg(); return x && rows(x).length > 0 && x; }, 1800 + 1200 * t, 150); if (d) return d; await closeLikes(); } return null; };
  const closeModal = async () => { const b = btn(vis('Close')[0]); if (b) b.click(); if (!await U(() => !modal(), 1500, 100)) { history.back(); await U(() => !modal(), 3000, 100); } };

  const IG = {};
  IG.bio = () => { const h = document.querySelector('header'); return h ? clean(h.innerText).slice(0, 900) : 'no header'; };

  /* Like counts of the latest posts, read from the overlay that appears when the mouse is over a grid photo. */
  IG.grid = async (want = 30) => { const G = window.__G = []; const seen = new Set(); let idle = 0; const left = () => G.filter(x => !x.pin).length < want; window.scrollTo(0, 0); await S(300);
    while (left() && idle < 6) { let n = 0;
      for (const a of items()) { const c = code(a.getAttribute('href')); if (seen.has(c)) continue; seen.add(c); n++;
        const ev = t => { a.dispatchEvent(new PointerEvent('pointer' + t, { bubbles: true, pointerType: 'mouse' })); a.dispatchEvent(new MouseEvent('mouse' + t, { bubbles: true })); };
        const T = () => [...a.querySelectorAll('*')].filter(e => !e.childElementCount && /^[\d.,]+[KM]?$/.test((e.textContent || '').trim())).map(e => num(e.textContent.trim()));
        ev('over'); const v = await U(() => { const q = T(); return q.length >= 2 && q; }, 700, 40) || T(); ev('out');
        G.push({ c, pin: !!a.querySelector('svg[aria-label="Pinned post icon"]'), l: v.length >= 2 ? v.at(-2) : -1, y: Math.round(a.getBoundingClientRect().top + scrollY) }); if (!left()) break; }
      if (!left()) break; idle = n ? 0 : idle + 1; window.scrollBy(0, 900); await S(n ? 500 : 900); }
    return `${G.length} posts, pinned ${G.filter(x => x.pin).length}, hidden likes ${G.filter(x => x.l < 0).length}, likes ${G.map(x => x.l).join(',')}`; };
  const openPost = async c => { const g = (window.__G || []).find(x => x.c === c); const f = () => items().find(a => code(a.getAttribute('href')) === c); let a = f(); if (!a && g) { window.scrollTo(0, Math.max(0, g.y - 300)); a = await U(f, 2500); } if (!a) return null; a.scrollIntoView({ block: 'center' }); a.click(); return U(() => { const m = modal(); return m && likeA(m) && m; }, 6000); };
  const likers = async (c, target) => { const m = await openPost(c); if (!m) { if (modal()) await closeModal(); return null; } const l = likesOf(m), dt = dateOf(m), t = clean((m.querySelector('h1') || {}).innerText || ''); const d = await openLikes(); const p = d ? await collect(d, target, target > 130 ? 6 : 3, target > 130 ? 1300 : 700) : []; await closeLikes(); await closeModal(); return { c, l, dt, p, t }; };

  /* A page's crowd: everyone Instagram lists (about 100 at most) on the 10 most-liked of the last 30 posts.
     __F gets a random `cap` of them. "regulars" = share of these people who liked 2 or more of the 10 posts.
     "loyalty" = chance that someone who liked one of these posts also liked another, corrected for cut-off lists. */
  IG.page = async ({ posts = 30, top = 10, cap = 240, ev = [], n = 260, skip = false } = {}) => { window.__F = null; window.__SEC = []; window.__C = []; const F = []; let head = '', info = '';
    if (!skip) { window.__st = 'grid'; head = await IG.grid(posts); const G = window.__G.filter(x => !x.pin && x.l > 0).sort((a, b) => b.l - a.l).slice(0, top).sort((a, b) => a.y - b.y); const P = new Map(), cnt = new Map(), L = []; let fails = 0;
      for (const g of G) { window.__st = 'page ' + L.length; const r = await likers(g.c, 130); if (!r || !r.p.length) { fails++; continue; } r.N = Math.max(r.l ?? g.l, r.p.length); L.push(r); r.p.forEach(x => { if (!P.has(x[0])) P.set(x[0], x); cnt.set(x[0], (cnt.get(x[0]) || 0) + 1); }); }
      let a = 0, b = 0; for (const i of L) for (const j of L) if (i !== j) { const q = new Set(j.p.map(x => x[0])); a += i.p.filter(x => q.has(x[0])).length * (i.N / i.p.length) * (j.N / j.p.length); b += j.N; }
      const reg = [...cnt.values()].filter(v => v > 1).length; const all = shuf([...P.values()]); IG.keep(all.map(x => x[0]));
      const s = all.slice(0, cap); window.__SEC.push(['page', 0, s.length]); F.push(...s);
      info = `posts used ${L.map(r => r.dt.slice(2) + ' n' + r.N + '/' + r.p.length).join(' ; ')} | fails ${fails} | listed ${L.reduce((x, r) => x + r.p.length, 0)} unique ${P.size} regulars ${reg} (${(100 * reg / Math.max(1, P.size)).toFixed(1)}%) loyalty ${(100 * a / Math.max(1, b)).toFixed(1)}%`; }
    const E = []; for (const c of ev) { window.__st = 'post ' + c; const r = await likers(c, n); if (!r) { E.push(c + ': not in grid'); continue; } const l = shuf(r.p); window.__C.push({ c, dt: r.dt, who: '', t: r.t }); window.__SEC.push([c, F.length, l.length]); F.push(...l); E.push(`${c} likes ${r.l} (${r.dt}, listed ${l.length})`); }
    window.__F = F; return [head, info, 'posts ' + E.join(' ; '), 'sections ' + window.__SEC.map(s => s.join(':')).join('|'), 'names ' + F.map(x => x[2]).join('')].join('\n'); };
  /* One post, opened on its own page (instagram.com/p/CODE/). append=true adds to the people already collected. */
  IG.post = async (n = 260, append = false) => { const F = append ? (window.__F || []) : []; if (!append) window.__SEC = []; const c = code(location.pathname); const d = await openLikes(); if (!d) throw new Error('Likes list did not open'); const L = shuf(await collect(d, n, 6, 1300)); const l = likesOf(document); window.__SEC.push([c, F.length, L.length]); F.push(...L); window.__F = F; await closeLikes(); return `${c} likes ${l} (${dateOf(document)}, listed ${L.length})\nsections ${window.__SEC.map(s => s.join(':')).join('|')}\nnames ${F.map(x => x[2]).join('')}`; };

  /* Salted hashes of a page's likers stay in this browser, only to count how much two crowds overlap. */
  const hash = s => { let h = 2166136261; for (const ch of localStorage.__salt + s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  IG.keep = us => { try { localStorage.__salt ||= Math.random().toString(36).slice(2); localStorage['__h_' + location.pathname.split('/')[1]] = us.map(hash).join(' '); } catch (e) {} };
  IG.overlap = () => { const K = Object.keys(localStorage).filter(k => k.startsWith('__h_')); const M = K.map(k => new Set(localStorage[k].split(' '))); const o = []; for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) { const x = [...M[i]].filter(v => M[j].has(v)).length; if (x > 2) o.push([K[i].slice(4), K[j].slice(4), M[i].size, M[j].size, x]); } return o.sort((a, b) => b[4] / Math.min(b[2], b[3]) - a[4] / Math.min(a[2], a[3])); };

  /* Followers of the page that is open. Instagram shows the newest first and often stops early. "also likers" = how many of them
     are among the people IG.page() found on this page's 10 most-liked posts. */
  IG.followers = async (n = 240) => { const a = [...document.querySelectorAll('a')].find(x => /\/followers\/?$/.test(x.getAttribute('href') || '')); if (!a) throw new Error('no followers link'); a.click(); const d = await U(() => dl().find(x => rows(x).length > 3), 9000); if (!d) throw new Error('Followers list did not open'); await S(800); const p = await collect(d, n, 5, 1300);
    const b = btn(d.querySelector('svg[aria-label="Close"]')); if (b) b.click(); const h = new Set((localStorage['__h_' + location.pathname.split('/')[1]] || '').split(' ')); const both = p.filter(x => h.has(hash(x[0]))).length; window.__F = shuf(p); window.__SEC = [['followers', 0, p.length]]; return `followers listed ${p.length} (${a.textContent.trim()}), also likers ${both} of ${h.size}\nnames ${window.__F.map(x => x[2]).join('')}`; };

  /* Captions of the latest posts, as shown when a post is open. IG.show() puts them in an <article> to read as page text. */
  IG.caps = async (n = 12, max = 450) => { const C = window.__C = []; window.scrollTo(0, 0); await S(300); const a = items()[0]; if (!a) throw new Error('no posts'); a.scrollIntoView({ block: 'center' }); a.click();
    for (let k = 0; k < n; k++) { const d = await U(modal, 6000); if (!d) break; await U(() => d.querySelector('h1'), 1000); const h = d.querySelector('h1'), c = code(location.pathname);
      const who = [...d.querySelectorAll('header a[href]')].map(x => (x.getAttribute('href') || '').replace(/\//g, '')).filter((x, i, q) => /^[\w.]+$/.test(x) && !/^(explore|reels?audio)/.test(x) && q.indexOf(x) === i).slice(0, 3).join('+');
      C.push({ c, dt: dateOf(d), who, t: h ? clean(h.innerText) : '(no caption)' }); window.__st = 'caption ' + k; if (k === n - 1) break;
      const b = btn(vis('Next post').at(-1) || vis('Next').at(-1)); if (!b) break; b.click(); if (!await U(() => code(location.pathname) && code(location.pathname) !== c, 5000, 80)) break; }
    await closeModal(); return IG.show(max); };
  IG.show = (max = 450) => { const o = document.getElementById('__caps'); if (o) o.remove(); const e = document.createElement('article'); e.id = '__caps'; e.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;overflow:hidden'; for (const r of window.__C || []) { const p = document.createElement('p'); p.textContent = `[${r.c}] ${r.dt} ${r.who}: ${r.t.slice(0, max)}`; e.append(p); } document.body.append(e); return `${(window.__C || []).length} captions`; };

  /* Long jobs run in the background: IG.start('page', {...}) then await IG.poll() until it stops saying "running". */
  IG.start = (f, ...a) => { window.__done = window.__err = null; window.__t0 = Date.now(); IG[f](...a).then(r => { window.__done = r; }).catch(e => { window.__err = String(e); }); return 'started ' + f; };
  IG.status = () => window.__err ? 'error: ' + window.__err : window.__done || ('running ' + (window.__st || '') + ' ' + Math.round((Date.now() - window.__t0) / 1000) + 's');
  IG.poll = async (ms = 27000) => { const t = Date.now(); while (!window.__done && !window.__err && Date.now() - t < ms) await S(300); return IG.status(); };

  /* Numbered photo sheets to classify from a screenshot. */
  IG.preload = async (ms = 22000) => { const F = window.__F || []; let ok = 0; await Promise.race([Promise.all(F.map(f => new Promise(r => { const i = new Image(); i.onload = () => { ok++; r(); }; i.onerror = r; i.src = f[1]; }))), S(ms)]); return `loaded ${ok}/${F.length}`; };
  IG.closeSheet = () => { const o = document.getElementById('__igsheet'); if (o) o.remove(); return 'closed'; };
  IG.sheet = (k = 0, cols = 15, rowsN = 9) => { IG.closeSheet(); const F = window.__F || []; const e = Math.min(F.length, k + cols * rowsN); const L = F.slice(k, e); if (!L.length) return 'nothing'; const lab = 11; const t = Math.floor(Math.min((innerWidth - 4) / cols, (innerHeight - 2) / rowsN - lab)) - 2;
    const o = document.createElement('div'); o.id = '__igsheet'; o.style.cssText = `position:fixed;inset:0;z-index:2147483647;background:#fff;display:grid;grid-template-columns:repeat(${cols},${t + 2}px);align-content:start;overflow:hidden`;
    L.forEach((f, i) => { const c = document.createElement('div'); c.style.cssText = `margin:1px;font:bold 10px/${lab}px sans-serif;text-align:center;color:#000`; const im = document.createElement('img'); im.src = f[1]; im.style.cssText = `width:${t}px;height:${t}px;object-fit:cover;display:block`; c.append(im, document.createTextNode(String(k + i))); o.append(c); });
    document.body.append(o); return `sheet ${k}-${e - 1} of ${F.length} cols ${cols} tile ${t} win ${innerWidth}x${innerHeight}`; };

  /* Forget everyone. all=true also removes the stored helper, name list and hashes. */
  IG.cleanup = (all = false) => { IG.closeSheet(); window.__F = window.__G = window.__SEC = window.__C = window.__done = window.__err = null; if (all) Object.keys(localStorage).filter(k => /^__(h_|ig|names|salt)/.test(k)).forEach(k => localStorage.removeItem(k)); return 'cleaned'; };

  try { const w = JSON.parse(localStorage.__names || 'null'); if (w) window.__N = { f: new Set(w.f.split(' ')), m: new Set(w.m.split(' ')) }; } catch (e) {}
  window.IG = IG;
  try { localStorage.setItem('__ig', '(' + igLib.toString() + ')()'); } catch (e) {}
  return 'IG ready' + (window.__N ? ' with names' : '');
})();
