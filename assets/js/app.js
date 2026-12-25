import { icon } from './icons.js';
import { GROUPS, PAGE_GROUP, HOW, TAG, WEEKDAYS } from './tags.js';
import { nowIL, dayOf, addDays, addMinutes, weekday, occurrences, splitDates, shortDate, timeOf, longDate, endOf, DAY, DAY_HE, DAY_AR } from './time.js';
import { googleLink, downloadIcs } from './calendar.js';
import { card, chip, details, esc, WORD, PAGE_MARK } from './card.js';
import { listen, closeHow } from './how.js';
import { saved, hidden, myPages, notPages, toggle, lastVisit, mine, keep, recall, note } from './store.js';
import { setup, crowdTags, estimate } from './crowd.js';
import { learn, score, why, liked, hid } from './taste.js';
import { FROM, km, tripHtml, catchable, trip, quick, pairs, pairHtml } from './tonight.js';
import { askHtml, answer, flush } from './after.js';
import { many } from './facts.js';

const $ = s => document.querySelector(s);
let NOW, TODAY; const clock = () => { NOW = nowIL(); TODAY = dayOf(NOW); }; clock();
let E = [], P = {}, PAGES = {}, C = { pages: {}, posts: {} }, here = null;
const S = { short: false, view: 'list', day: '', tags: new Map(), q: '', sort: 'time', saved: false, past: false, open: '', page: '', mode: 'map', x: 'women', y: 'age', from: recall('from', 'me') };

/* ---------- data ---------- */
function prepare(e) {
  const w = estimate(e, C)?.f ?? null, mid = e.size ? (e.size[0] + e.size[1]) / 2 : null, p = P[e.place];
  e.next = occurrences(e, NOW, 75); e.all = e.next.length ? e.next : (e.dates || [e.start]);
  e.facets = new Set([e.price.kind, { 1: 'community', 2: 'indie', 3: 'commercial' }[e.com], e.kind, ...e.tags, p.area,
    mid == null ? '' : mid <= 25 ? 'small' : mid <= 80 ? 'medium' : 'big', w == null ? '' : w > 60 ? 'morewomen' : w < 40 ? 'moremen' : 'balanced', e.lang?.includes('en') ? 'english' : '', ...crowdTags(e.account && C.pages[e.account])]);
  e.from = [e.account && '@' + e.account, 'at:' + e.place].filter(Boolean); e.women = w; e.age = C.pages[e.account]?.age?.mean ?? null; e.text = [e.title, e.what, p.name, p.address, e.account, e.notes, ...e.tags].join(' ').toLowerCase();
}
const partOfDay = t => t >= '22:00' || t < '05:00' ? 'late' : t >= '20:00' ? 'evening' : t >= '17:00' ? 'early' : 'daytime';
const timeTags = at => [WEEKDAYS[weekday(at)], partOfDay(timeOf(at))];
const tagsAt = (e, at) => [...e.facets, ...timeTags(at)].filter(Boolean), fits = (e, at) => score(tagsAt(e, at)) + (isMine(e) ? 1.2 : 0);
/** The page behind an event: on Instagram, or else its place. Empty when the address is only told later. */
const pageOf = e => e.account ? '@' + e.account : /tba$/.test(e.place) ? '' : 'at:' + e.place;
const isMine = e => e.from.some(k => myPages.has(k)), isHidden = e => hidden.has(e.id) || e.from.some(k => notPages.has(k));
/** What a page has coming up, whatever the filters say. */
const ahead = k => E.filter(e => e.next.length && e.from.includes(k)).length;
/** Learn again from what you saved, planned, rated and hid. */
function relearn() {
  const T = e => tagsAt(e, mine.plan[e.id] || e.next[0] || e.all.at(-1)), again = (e, v) => Object.entries(mine.rated).some(([k, r]) => k.startsWith(e.id + '|') && r.again === v);
  const page = k => E.filter(e => e.from.includes(k)).map(T);
  learn(E.map(T), [...E.filter(e => (saved.has(e.id) || mine.plan[e.id] || again(e, '0')) && !again(e, '1')).map(e => [T(e)]), ...[...myPages].map(page)], [...E.filter(e => hidden.has(e.id) || again(e, '1')).map(e => [T(e)]), ...[...notPages].map(page)]);
}

/** What the chosen tags ask for. To count what pressing a tag would show, `group` leaves out the "or" tags of one group and `tag` leaves out one tag. */
function rules(group, tag) {
  const any = {}, all = [], not = [];
  for (const [t, how] of S.tags) if (t === tag) continue; else if (how === 'all') all.push(t); else if (how === 'not') not.push(t); else if (TAG[t].group !== group) (any[TAG[t].group] ||= []).push(t);
  return { any: Object.values(any), all, not };
}
/** Does the event, at this start time, pass? */
function matches(e, at, R) {
  if (S.saved && !saved.has(e.id)) return false;
  if (!S.saved && isHidden(e) && e.id !== S.open) return false;
  if (S.q && !S.q.toLowerCase().split(/\s+/).every(w => e.text.includes(w))) return false;
  const T = timeTags(at), has = t => e.facets.has(t) || T.includes(t) || e.from.includes(t) || t === 'mypages' && isMine(e);
  return R.all.every(has) && !R.not.some(has) && R.any.every(g => g.some(has));
}
const inDay = (at, day) => day === 'weekend' ? [5, 6].includes(weekday(at)) && dayOf(at) <= addDays(TODAY, 7 - (weekday(TODAY) === 6 ? 1 : 0)) : dayOf(at) === day || (day === TODAY && at < NOW && dayOf(at) < TODAY);
/** [event, start] pairs to show: every start on a chosen day, else only the next one. */
function hits(day = S.day, R = rules()) {
  const out = [];
  for (const e of E) {
    if (S.past) { if (!e.next.length) { const at = e.all.at(-1); if (matches(e, at, R)) out.push([e, at]); } continue; }
    if (day) { for (const at of e.next) if (inDay(at, day) && matches(e, at, R)) out.push([e, at]); }
    else { const at = e.next.find(a => matches(e, a, R)); if (at) out.push([e, at]); }
  }
  return out;
}
/** Is anything chosen that leaves events out? */
const narrowed = () => !!(S.tags.size || S.day || S.q || S.saved);
/** What passes, for each Instagram page: {account: [[event, start], …]}, the soonest first and every event once. */
function byPage() { const o = {}; for (const [e, at] of hits().sort(SORTS.time[1])) if (e.account && !o[e.account]?.some(x => x[0] === e)) (o[e.account] ||= []).push([e, at]); return o; }
const away = p => here && p.lat ? km(here, [p.lat, p.lon]) : 999;
const SORTS = {
  time: ['By date', (a, b) => a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0],
  you: ['For you', (a, b) => fits(...b) - fits(...a)],
  women: ['Most women first', (a, b) => (b[0].women ?? -1) - (a[0].women ?? -1)],
  young: ['Youngest crowd first', (a, b) => (a[0].age ?? 99) - (b[0].age ?? 99)],
  com: ['Least commercial first', (a, b) => a[0].com - b[0].com],
  price: ['Cheapest first', (a, b) => (a[0].price.min ?? 999) - (b[0].price.min ?? 999)],
  near: ['Nearest to me', (a, b) => away(P[a[0].place]) - away(P[b[0].place])],
};

/* ---------- address bar ---------- */
function readUrl() {
  const q = new URLSearchParams(location.search);
  S.view = ['tonight', 'list', 'map', 'crowds'].includes(q.get('view')) ? q.get('view') : 'list'; S.day = q.get('day') || ''; S.q = q.get('q') || ''; S.sort = SORTS[q.get('sort')] ? q.get('sort') : 'time';
  S.tags = new Map((q.get('tags') || '').split(',').flatMap(t => { const h = HOW.find(h => h[3] && t.startsWith(h[3])) || HOW[0], id = t.slice(h[3].length); return id === 'weekend' ? [['fri', h[0]], ['sat', h[0]]] : TAG[id] ? [[id, h[0]]] : []; })); S.saved = q.has('saved'); S.past = q.has('past'); S.open = q.get('e') || ''; S.page = q.get('p') || ''; S.mode = ['net', 'table'].includes(q.get('show')) ? q.get('show') : 'map'; S.x = q.get('x') || 'women'; S.y = q.get('y') || 'age';
  if (S.day && S.day !== 'weekend' && S.day < TODAY) S.day = '';
}
/** The chosen tags as they stand in the address: "music,and-solo,not-watch". */
const tagText = () => [...S.tags].map(([t, how]) => HOW.find(h => h[0] === how)[3] + t);
/** What counts as another view. A change here is a step for the browser's Back button; anything else only updates the address. */
const viewKey = () => [S.view, S.day, tagText().sort(), S.saved, !!S.q, ...(S.view === 'crowds' ? [S.page, S.mode] : [S.past])].join('|');
let shown = null, back = false, layer = null, quiet = false, reuse = false;
function writeUrl() {
  const q = []; if (S.view !== 'list') q.push('view=' + S.view);
  if (S.day) q.push('day=' + S.day); if (S.tags.size) q.push('tags=' + tagText().join(',')); if (S.q) q.push('q=' + encodeURIComponent(S.q)); if (S.saved) q.push('saved');
  if (S.view === 'crowds') { if (S.page) q.push('p=' + S.page); if (S.mode !== 'map') q.push('show=' + S.mode); if (S.x !== 'women' || S.y !== 'age') q.push('x=' + S.x, 'y=' + S.y); }
  else { if (S.sort !== 'time') q.push('sort=' + S.sort); if (S.past) q.push('past'); if (S.open) q.push('e=' + S.open); }
  const url = location.pathname + (q.length ? '?' + q.join('&') : ''), key = viewKey();
  if (shown === null || key === shown || layer || reuse) history.replaceState(reuse ? { y: 0 } : history.state, '', url);
  else { keepPlace(); history.pushState({ y: 0 }, '', url); }
  shown = key; reuse = false;
}
/** Remember how far down this view is scrolled, to return to the same spot. */
const keepPlace = () => { clearTimeout(keepPlace.t); history.replaceState({ ...history.state, y: Math.round(scrollY), n: rows }, ''); };
history.scrollRestoration = 'manual';
addEventListener('scroll', () => { clearTimeout(keepPlace.t); keepPlace.t = setTimeout(keepPlace, 200); }, { passive: true });
async function restore() {
  const y = history.state?.y || 0; back = true;
  try { await draw(); fill(history.state?.n || 0); } finally { back = false; }
  const there = () => scrollTo({ top: y, behavior: 'instant' }); there(); requestAnimationFrame(there);   // twice, in case an animation was still moving the page
}

/* The filters on a phone and the popups lie over the page. Back closes them, just like the cross. */
function openLayer(hide) { keepPlace(); layer = { hide, key: shown }; history.pushState(history.state, ''); }
/** `leave`: something in the layer opens another view, which then takes the layer's place in the history. */
function closeLayer(leave = false) {
  if (!layer) return; const l = layer; layer = null; l.hide();
  if (leave) reuse = true; else if (shown === l.key) { quiet = true; history.back(); } else toTop();
}
addEventListener('popstate', () => {
  clearTimeout(keepPlace.t); closeHow();
  if (quiet) { quiet = false; return; }
  if (layer) { const l = layer; layer = null; l.hide(); if (shown !== l.key) { quiet = true; history.forward(); toTop(); } return; }   // the chosen tags stay; one more Back undoes them
  readUrl(); shown = viewKey(); drawTools(); restore();
});
const panel = () => $('#filters');
function openPanel() { openLayer(() => { panel().classList.remove('open'); document.body.style.overflow = ''; }); panel().classList.add('open'); document.body.style.overflow = 'hidden'; panel().querySelector('.x').focus({ preventScroll: true }); }
const box = $('#popup');
function popup(title, html) {
  const under = layer; if (under) { layer = null; under.hide(); }   // from the filters on a phone: take their place in the history
  box.innerHTML = `<div class="phead"><h2 id="popup-title">${title}</h2><button class="btn icon" data-act="close" aria-label="Close">${icon('x')}</button></div><div class="pbody">${html}</div>`;
  if (under) layer = { hide: () => box.close(), key: under.key }; else openLayer(() => box.close());
  box.showModal(); box.querySelector('.pbody').scrollTop = 0;
}
box.addEventListener('cancel', ev => { ev.preventDefault(); closeLayer(); });
box.addEventListener('click', ev => { if (ev.target === box) closeLayer(); });
/** After the filters change, start again from the first event. */
const toTop = () => { const y = $('#layout').offsetTop - $('#dates').offsetHeight; if (scrollY > y) scrollTo({ top: y, behavior: 'instant' }); };

/* ---------- parts of the page ---------- */
function drawViews() {
  $('#views').innerHTML = [['tonight', 'moon-star', 'Tonight'], ['list', 'layout-list', 'Events'], ['map', 'map', 'Map'], ['crowds', 'chart-scatter', 'Who comes']].map(([v, i, t]) => `<button data-view="${v}" ${S.view === v ? 'aria-current="page"' : ''}>${icon(i)}${t}</button>`).join('');
}
const isDark = () => document.documentElement.dataset.theme ? document.documentElement.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
const themeText = () => isDark() ? 'Day colours' : 'Night colours';
function drawTools() {
  const b = (act, ic, name, more = '') => `<button class="btn tall icon ${act}" data-act="${act}" aria-label="${name}" title="${name}" ${more}>${icon(ic)}</button>`;
  $('#tools').innerHTML = `<label class="search" title="Search">${icon('search')}<input id="q" type="search" placeholder="Search" aria-label="Search events" value="${esc(S.q)}"></label>${b('saved', 'bookmark', 'Saved events', `aria-pressed="${S.saved}"`)}${b('theme', isDark() ? 'sun' : 'moon', themeText())}${b('about', 'info', 'About')}`;
}
function drawDates() {
  const near = S.view === 'tonight', days = Array.from({ length: near ? 14 : 24 }, (_, i) => addDays(TODAY, i)), n = d => near ? evening(d).length : hits(d).length, plate = (v, small, big, count, cls = '') => `<button class="plate ${cls} ${count ? '' : 'none'}" data-day="${v}" aria-pressed="${S.day === v || near && !S.day && v === TODAY}" aria-label="${v && v !== 'weekend' ? longDate(v) : big}, ${many(count)}"><small>${small}</small><b>${big}</b><i>${count}</i></button>`;
  const keep = $('#dates').scrollLeft; const past = S.past; S.past = false;
  $('#dates').innerHTML = `<button class="plate fplate" data-act="fopen" aria-label="Filters${S.tags.size ? `, ${S.tags.size} on` : ''}">${icon('sliders-horizontal')}<small>${S.tags.size ? `${S.tags.size} on` : 'Filters'}</small></button>` + (near ? '' : plate('', 'Any', 'All days', hits('').length, 'word') + plate('weekend', 'Fri, Sat', 'Weekend', hits('weekend').length, 'word wk'))
    + days.map((d, i) => plate(d, i === 0 ? 'Today' : DAY[weekday(d)].slice(0, 3), shortDate(d), n(d), [5, 6].includes(weekday(d)) ? 'wk' : '')).join('');
  S.past = past; $('#dates').scrollLeft = keep;
}
/** How many events each tag of a group would show; for a "not", how many it keeps away. A weekday counts every event that has a date on it, not only its next one. */
function countTags(g) {
  const cnt = {}, run = (R, only) => {
    const add = L => { for (const t of new Set(L)) if (!only || t === only) cnt[t] = (cnt[t] || 0) + 1; };
    if (g.id === 'wd') for (const e of E) add((S.past ? e.next.length ? [] : e.all.slice(-1) : e.next).filter(at => matches(e, at, R)).map(at => WEEKDAYS[weekday(at)]));
    else for (const [e, at] of hits(S.day, R)) add([...e.facets, ...timeTags(at), ...e.from, isMine(e) ? 'mypages' : '']);
  };
  run(rules(g.id)); for (const [t, how] of S.tags) if (how === 'not' && TAG[t].group === g.id) run(rules(g.id, t), t);
  return cnt;
}
/** The group of your own pages: there once you bookmarked one, or while one is used as a filter. */
function pageGroup() { const ids = [...new Set([...myPages, ...[...S.tags.keys()].filter(t => TAG[t].group === 'page' && t !== 'mypages')])].filter(k => TAG[k]); return ids.length ? [{ ...PAGE_GROUP, name: myPages.size ? PAGE_GROUP.name : 'Page', tags: [...(myPages.size ? ['mypages'] : []), ...ids].map(k => [k]) }] : []; }
/** How many events the filters leave in this view, and in words; "Who comes" counts pages. */
const total = () => S.view === 'crowds' ? Object.keys(byPage()).filter(k => C.pages[k]).length : S.view === 'tonight' ? evening(S.day && S.day !== 'weekend' ? S.day : TODAY).length : hits().length;
function drawFilters() {
  const el = panel(), keep = [el.scrollTop, el.querySelector('.fbody')?.scrollTop], focus = el.contains(document.activeElement) && document.activeElement.dataset.tag;
  el.innerHTML = `<div class="fhead"><b>Filters</b>${S.tags.size ? `<button class="btn" data-act="clear">${icon('undo-2')}Clear ${S.tags.size}</button>` : ''}<button class="btn icon x" data-act="fdone" aria-label="Close the filters">${icon('x')}</button></div><div class="fbody">${recall('how', 0) ? '' : `<p class="note">${matchMedia('(hover:none)').matches ? 'Hold' : 'Right-click'} a filter for “and” or “not”</p>`}` + [...pageGroup(), ...GROUPS].map(g => {
    const cnt = countTags(g), n = id => `<i>${cnt[id] || 0}</i>`, zero = id => cnt[id] ? '' : 'zero', plate = (id, name, i) => { const how = S.tags.get(id), word = how && how !== 'any' ? WORD[how] : ''; return `<button class="wd ${i > 4 ? 'wk' : ''} ${zero(id)}" data-tag="${id}" aria-pressed="${!!how}" ${word ? `data-how="${how}"` : ''} aria-label="${word} ${name}, ${many(cnt[id] || 0)}"><b>${DAY[i].slice(0, 3)}</b>${word ? `<i>${word}</i>` : n(id)}</button>`; };
    return `<section class="fgroup"><h3>${g.name}</h3>${g.id === 'wd' ? `<div class="wds">${g.tags.map(([id, name], i) => plate(id, name, i)).join('')}</div>`
      : `<div class="chips">${g.tags.map(([id]) => chip(id, S.tags.get(id), n(id), zero(id))).join('')}${g.id === 'page' && myPages.size ? `<button class="chip" data-act="yours">${icon('pen-line')}Edit</button>` : ''}</div>`}</section>`;
  }).join('') + `</div><button class="btn primary fdone" data-act="fdone">Show ${many(total(), S.view === 'crowds' ? 'page' : 'event')}</button>`;
  el.scrollTop = keep[0]; if (keep[1]) el.querySelector('.fbody').scrollTop = keep[1]; if (focus) el.querySelector(`[data-tag="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
}
const ctx = () => ({ places: P, pages: PAGES, crowd: C, tags: S.tags, now: NOW, flat: S.view === 'list' && (S.sort !== 'time' || S.past), isNew: e => lastVisit && e.added > lastVisit, dates: e => e.next, was, mine: isMine, page: pageInfo,
  fit: S.sort === 'you' ? (e, at) => { const w = why(tagsAt(e, at)); return w.length ? `<p class="fit">${icon('sparkles')}Like what you saved: ${w.map(t => esc(TAG[t].name.toLowerCase())).join(', ')}</p>` : ''; } : null });
const wordFor = k => k[0] === '@' ? 'page' : 'place', pageName = k => TAG[k]?.name || k.replace(/^@|^at:/, '');
const pageInfo = e => { const key = pageOf(e); return key && { key, name: pageName(key), word: wordFor(key), n: ahead(key), mine: myPages.has(key) }; };
/** The last time this event took place, up to a month ago, or null. */
const was = e => { if (e.start > NOW) return null; const L = occurrences({ ...e }, addDays(NOW, -30), 30).filter(at => at <= NOW); return L.at(-1) || null; };
const title = n => S.past ? 'Already happened' : S.saved ? 'Saved events' : S.day === 'weekend' ? 'This weekend' : S.day === TODAY ? 'Today' : S.day ? longDate(S.day) : 'Coming up';

/** The chosen filters as chips, with the words that show how they work together: Music or Jazz, and Free, not You watch. */
function chosen() {
  const one = t => chip(t, S.tags.get(t), icon('x')), L = [], seen = {};
  for (const [t, how] of S.tags) { const g = TAG[t].group; if (how !== 'any') L.push([one(t), how]); else if (!seen[g]) { seen[g] = 1; L.push([[...S.tags].filter(([u, h]) => h === 'any' && TAG[u].group === g).map(([u]) => one(u)).join('<em>or</em>'), how]); } }
  return L.length ? `<div class="active">${L.map(([html, how], i) => `<span>${i && how === 'any' ? '<em>and</em>' : ''}${html}</span>`).join('')}</div>` : '';
}
function drawBar(n) {
  return `<div class="bar"><h1>${title(n)}: ${many(n)}</h1><div class="btns"><label class="sort ${S.sort === 'time' ? '' : 'on'}" title="Sort">${icon('arrow-down-wide-narrow')}<select id="sort" aria-label="Sort">${Object.entries(SORTS).map(([k, v]) => `<option value="${k}" ${S.sort === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label>
    ${S.view === 'list' ? `<button class="btn icon" data-act="short" aria-pressed="${S.short}" aria-label="Short list" title="Short list: one line per event">${icon('rows-3')}</button>` : ''}
    ${S.saved && n ? `<button class="btn" data-act="icsall">${icon('calendar-plus')}Add all to calendar</button>` : ''}</div>${chosen()}</div>`;
}
/** Above the saved events: the pages you bookmarked, each one press away from its events. */
const shelf = () => S.saved && myPages.size ? `<div class="shelf"><h2>Bookmarked pages</h2><div class="chips">${[...myPages].map(k => `<button class="chip" data-only="${esc(k)}">${icon(TAG[k]?.icon || 'map-pin')}${esc(pageName(k))}<i>${ahead(k)}</i></button>`).join('')}<button class="chip" data-act="yours">${icon('pen-line')}Edit</button></div></div>` : '';
const LEGEND = `<p class="legend"><span><i class="curb free"></i>free</span><span><i class="curb donation"></i>you choose</span><span><i class="curb paid"></i>paid</span><span><i class="curb stop"></i>check before going</span></p>`;

function drawList() {
  const H = hits().sort((a, b) => SORTS[S.sort][1](a, b) || SORTS.time[1](a, b)), c = ctx(), main = $('#main');
  if (S.past) H.sort((a, b) => a[1] < b[1] ? 1 : -1);
  if (!H.length) { queue = []; main.innerHTML = drawBar(0) + shelf() + `<div class="empty"><p>${S.saved && !S.tags.size && !S.day && !S.q ? `No ${myPages.size ? 'single events saved' : 'saved events'} yet. Press the bookmark on an event to keep it here.` : 'No event passes all of these. Take off a filter or pick another day.'}</p>${S.tags.size || S.day || S.q || S.saved ? `<button class="btn" data-act="reset">${icon('undo-2')}Show everything</button>` : ''}</div>`; return; }
  let day = ''; queue = H.map(([e, at]) => {
    const d = dayOf(at) < TODAY && !S.past ? TODAY : dayOf(at); let head = '';
    if (!c.flat && d !== day) { head = `<div class="dayhead"><div class="road"></div><div class="curb"></div><h2 class="daysign"><span class="num">${shortDate(d)}</span><span class="names"><span class="en">${d === TODAY ? 'Today, ' : ''}${DAY[weekday(d)]}</span><span class="loc"><span lang="he">יום ${DAY_HE[weekday(d)]}</span><span lang="ar">${DAY_AR[weekday(d)]}</span></span></span></h2></div>`; day = d; }
    return [e.id, () => head + card(e, at, c)];
  });
  main.innerHTML = drawBar(H.length) + shelf() + askBanner() + (S.sort === 'you' ? `<p class="hint">${icon('sparkles')}${liked + hid ? `Learned from ${many(liked, 'bookmark')} and ${hid} hidden.` : 'Save what you like and hide what you don\u2019t, and this order learns.'}</p>` : ''); main.classList.toggle('short', S.short); rows = 0; fill();
  if (S.open) openEvent(S.open, true);
}
/* A long list is written in steps, as you scroll. */
let queue = [], rows = 0; const STEP = 50;
/** Write the next rows; until there are `n`, or until event `id` is there. */
function fill(n = 0, id = '') {
  const main = $('#main'); if (n && rows >= n) return;
  do { const L = queue.splice(0, STEP); rows += L.length; main.querySelector('.rest')?.remove(); main.insertAdjacentHTML('beforeend', L.map(x => x[1]()).join('') + (queue.length ? '<p class="rest"></p>' : '')); if (L.some(x => x[0] === id)) break; } while (queue.length && (rows < n || id));
  const end = main.querySelector('.rest'); if (end) more.observe(end);
}
const more = new IntersectionObserver(L => { if (L.some(x => x.isIntersecting)) { more.disconnect(); fill(); } }, { rootMargin: '0px 0px 1400px' });

/* ---------- tonight ---------- */
/** Everything from 5 in the morning of this day to 5 the next morning. */
function evening(day) {
  const a = day + 'T05:00', b = addDays(day, 1) + 'T05:00', out = [], R = rules();
  for (const e of E) for (const at of e.next) if ((at >= a || day === TODAY && at < NOW) && at < b && matches(e, at, R)) out.push([e, at]);
  return out.sort(SORTS.time[1]);
}
let duo = null, asked = false;
function drawTonight() {
  if (S.from === 'me' && !here && !asked) { asked = true; locate(); }
  const day = S.day && S.day !== 'weekend' ? S.day : TODAY, now = day === TODAY ? NOW : null, main = $('#main'), from = S.from === 'me' && here ? here : (FROM[S.from] || FROM.center).slice(1), at = e => P[e.place].lat ? [P[e.place].lat, P[e.place].lon] : null;
  const far = e => at(e) ? quick(trip(from, at(e))) : 30, all = evening(day), H = now ? all.filter(([e, t]) => t > addMinutes(NOW, 180) || catchable(e, t, NOW, far(e))) : all.filter(([, t]) => t >= day + (weekday(day) > 4 ? 'T10:00' : 'T16:00'));
  const c = { ...ctx(), trip: (e, t) => tripHtml(from, P[e.place], t, now) }, group = (name, L) => L.length ? `<h2 class="part">${name}</h2>` + L.map(([e, t]) => card(e, t, c)).join('') : '';
  const two = pairs(now ? H : H.filter(([, t]) => t < addDays(day, 1) + 'T00:30'), at, fits, from, now), word = now && NOW.slice(11) < '16:00' ? 'Today' : now ? 'Tonight' : DAY[weekday(day)];
  const pick = `<label class="sort from" title="Measure from">${icon('map-pin')}<select id="from" aria-label="Measure from"><option value="me" ${S.from === 'me' ? 'selected' : ''}>Where I am</option>${Object.entries(FROM).map(([k, [name]]) => `<option value="${k}" ${S.from === k || S.from === 'me' && !here && k === 'center' && denied ? 'selected' : ''}>${name}</option>`).join('')}</select></label>`;
  const next = Array.from({ length: 7 }, (_, i) => addDays(day, i + 1)).find(d => evening(d).length);
  queue = []; main.classList.add('short');
  main.innerHTML = `<div class="bar"><h1>${word} near you: ${H.length}</h1><div class="btns">${pick}</div>${chosen()}</div>`
    + (two.length ? `<button class="btn twob" data-act="pairs">${icon('route')}Two in one evening: ${two.length} ${two.length === 1 ? 'idea' : 'ideas'}</button>` : '')
    + (H.length ? '' : `<div class="empty"><p>${now ? 'Nothing more that you can still reach tonight.' : 'Nothing on this evening.'}</p>${next ? `<button class="btn" data-day="${next}">${icon('calendar-days')}See ${DAY[weekday(next)]}</button>` : ''}</div>`)
    + (now ? group('On now', H.filter(([, t]) => t <= NOW)) + group('In the next 3 hours', H.filter(([, t]) => t > NOW && t <= addMinutes(NOW, 180))) + group('Later', H.filter(([, t]) => t > addMinutes(NOW, 180))) : H.map(([e, t]) => card(e, t, c)).join(''));
  duo = () => popup('Two in one evening', `<ul class="two-in">${two.map(p => pairHtml(p, P, from)).join('')}</ul>`);
  if (S.open) openEvent(S.open, true);
}

/* ---------- was it true? ---------- */
const DAYS_AGO = at => dayOf(at) === TODAY ? 'today' : dayOf(at) === addDays(TODAY, -1) ? 'yesterday' : longDate(at);
/** Something you planned that ended in the last ten days and that you did not answer about yet. */
const toAsk = () => Object.entries(mine.plan).map(([id, at]) => [byId(id), at]).filter(([e, at]) => e && endOf(e, at) < NOW && at > addDays(NOW, -10) && !mine.rated[`${e.id}|${at}`] && !mine.skip.includes(`${e.id}|${at}`)).sort((a, b) => a[1] < b[1] ? 1 : -1);
function askBanner() {
  const [e, at] = toAsk()[0] || []; if (!e || S.past || S.saved) return '';
  return `<div class="askbar" data-id="${e.id}" data-at="${at}"><p>How was <b>${esc(e.title)}</b> ${DAYS_AGO(at)}?</p><button class="btn primary" data-act="ask">${icon('thumbs-up')}I was there</button><button class="btn" data-act="wasnt">I wasn't</button></div>`;
}
const ask = (e, at) => popup('Was it true?', askHtml(e, at, DAYS_AGO(at)));
const SUBSCRIBE = f => `https://calendar.google.com/calendar/r?cid=${encodeURIComponent('webcal://lioravrahami.github.io/spontaneous-tlv/' + f + '.ics')}`, out = 'target="_blank" rel="noopener"', REPO = 'https://github.com/LiorAvrahami/spontaneous-tlv';
function drawFoot() {
  const past = E.filter(e => !e.next.length).length, gone = [...hidden].filter(byId).length + notPages.size, latest = E.map(e => e.added).sort().at(-1);
  $('#foot').innerHTML = `<button class="btn" data-act="about">${icon('info')}About</button>${past ? `<button class="btn" data-act="past" aria-pressed="${S.past}">${icon('history')}${past} past events</button>` : ''}${gone ? `<button class="btn" data-act="yours">${icon('eye-off')}${gone} hidden</button>` : ''}<span>Last gathered on ${longDate(latest)}</span>`;
}
const about = () => popup('About', `<p>Small live things in Tel Aviv, Ramat Gan and Givatayim: jams, circles, markets, odd films. Each one was read at its source.</p>
  <h3>Filters</h3><p>Press one to use it. ${matchMedia('(hover:none)').matches ? 'Hold it' : 'Right-click it'} to choose how: <b>or</b> (this or another one of its group), <b>and</b> (must have), <b>not</b> (must not have).</p>
  <h3>Pages</h3><p>Open an event to bookmark the page behind it, or to hide all its events. An event without an Instagram page goes by its place.</p>
  <h3>In your calendar</h3><p>Subscribe once and it stays up to date.</p><div class="btns"><a class="btn" href="${SUBSCRIBE('events')}" ${out}>${icon('calendar-plus')}All events</a><a class="btn" href="${SUBSCRIBE('weekend')}" ${out}>${icon('calendar-plus')}Fridays and Saturdays</a></div><p class="note">For another calendar app: <a href="events.ics">events.ics</a>, <a href="weekend.ics">weekend.ics</a></p>
  <h3>The curb shows the price</h3>${LEGEND}
  <h3>Who comes</h3><p>A bigger dot is a page with more events; the filters change the size, and pages without a fitting event disappear. The numbers are read from the profile photos of people who <b>liked</b> the posts, not of followers. It describes a crowd, never a person. The likely crowd of an event joins its own post with its page: a few likes move it a little, a hundred decide it. The black line is one standard error. Ages are how old people look, and can all be off by up to 5 years. <a href="${REPO}/blob/main/docs/reading-a-crowd.md" ${out}>How it is measured</a></p>
  <h3>For you</h3><p>One of the ways to sort. It learns from the events and pages you bookmark and hide, on your own device; nothing is sent.</p>
  <h3>Was it true?</h3><p>After an event you saved, the app asks what you saw. Your answer is sent without your name and corrects the next guesses.</p>
  <h3>How commercial (ממוסחר)</h3><ul>${GROUPS.find(g => g.id === 'com').tags.map(([, name, ic, note]) => `<li>${icon(ic)}<span><b>${name}.</b> ${esc(note)}</span></li>`).join('')}</ul>
  <h3>Before you go</h3><p>Times and prices change, so open the source first.</p>
  <div class="btns"><button class="btn" data-act="theme">${icon(isDark() ? 'sun' : 'moon')}${themeText()}</button><a class="btn" href="${REPO}" ${out}>${icon('code')}Code and data</a></div>
  <p class="note">Icons by <a href="https://lucide.dev" ${out}>Lucide</a>, map by <a href="https://www.openstreetmap.org/copyright" ${out}>OpenStreetMap</a></p>`);
/** Everything you bookmarked or hid, to change your mind about. */
function yoursHtml() {
  const H = [...hidden].map(byId).filter(Boolean), line = (attr, name, small, act, word) => `<li ${attr}><span>${name}<small>${small}</small></span><button class="btn" data-act="${act}">${word}</button></li>`;
  const pages = (set, act, word) => [...set].sort((a, b) => ahead(b) - ahead(a)).map(k => line(`data-key="${esc(k)}"`, set === myPages && ahead(k) ? `<button data-only="${esc(k)}">${esc(pageName(k))}</button>` : esc(pageName(k)), `${many(ahead(k))} coming up`, act, word)).join('');
  const part = (name, html) => html ? `<h3>${name}</h3><ul class="yours">${html}</ul>` : '';
  return part('Bookmarked pages', pages(myPages, 'pgsave', 'Remove')) + part('Hidden pages', pages(notPages, 'pgback', 'Bring back')) + part('Hidden events', H.map(e => line(`data-id="${e.id}"`, esc(e.title), esc(P[e.place].name), 'evback', 'Bring back')).join(''))
    || '<p>Nothing is bookmarked or hidden now. Open an event to bookmark or hide the page behind it.</p>';
}
const yours = () => popup('Bookmarked and hidden', yoursHtml());
async function draw() {
  writeUrl(); drawViews(); drawDates(); drawFoot(); $('#layout').classList.toggle('wide', S.view === 'crowds'); drawFilters();
  if (S.view === 'list') drawList(); else if (S.view === 'tonight') drawTonight();
  else if (S.view === 'map') { const m = await import('./map.js'); if (S.view !== 'map') return; m.draw($('#main'), drawBar(hits().length), hits(), { P, open: id => { S.view = 'list'; S.open = id; S.sort = 'time'; draw(); } }); }
  else { const m = await import('./crowds.js'); if (S.view !== 'crowds') return; m.draw($('#main'), { C, S, popup, changed: writeUrl, chosen: chosen(), narrowed: narrowed(), events: byPage(), mine: k => myPages.has('@' + k), barred: k => notPages.has('@' + k), go: (o, toOne) => { Object.assign(S, o); redraw().then(() => { if (o.page && (toOne || innerWidth <= 1240)) $('.one').scrollIntoView({ block: 'start', behavior: 'smooth' }); }); } }); }
}
/** Draw again without moving the page. */
const redraw = () => { const y = scrollY, n = rows; return draw().then(() => { if (S.view === 'list' && n > rows) fill(n); scrollTo({ top: y, behavior: 'instant' }); }); };

/* ---------- actions ---------- */
/** Show one event in the full list. */
function goTo(id) { closeLayer(true); S.view = 'list'; S.day = S.q = ''; S.tags.clear(); S.saved = S.past = false; S.sort = 'time'; S.open = id; drawTools(); return draw(); }
/** A short message; `undo` puts a button on it. */
const toast = (t, undo) => {
  const x = $('#toast'); x.textContent = t; x.classList.toggle('act', !!undo); x.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => x.classList.remove('on'), undo ? 7000 : 2400);
  if (undo) { const b = document.createElement('button'); b.textContent = 'Undo'; b.onclick = () => { x.classList.remove('on'); undo(); }; x.append(b); }
};
/** Use a tag as "any", "all" or "not", or take it off. */
function setTag(id, how) { if (how) S.tags.set(id, how); else S.tags.delete(id); if (how && how !== 'not' && TAG[id].group === 'wd') S.day = ''; S.open = ''; if (S.view === 'crowds') redraw(); else { draw(); if (!layer) toTop(); } }
/** Only the events of one page. */
function onlyPage(k) { closeLayer(true); resetAll(); S.tags.set(k, 'any'); S.view = 'list'; draw(); scrollTo({ top: 0 }); }
/** Bookmark a page, or take the bookmark off, without closing the open event. */
function bookmarkPage(k) {
  if (notPages.has(k)) toggle(notPages, 'notPages', k); const on = toggle(myPages, 'myPages', k); relearn(); toast(on ? `${pageName(k)} is bookmarked` : `${pageName(k)} is no longer bookmarked`);
  if (S.view !== 'list' && S.view !== 'tonight' || box.open || S.saved) return redraw();
  document.querySelectorAll(`[data-key="${CSS.escape(k)}"] [data-act=pgsave]`).forEach(b => b.setAttribute('aria-pressed', on));
  document.querySelectorAll('.row').forEach(r => { r.querySelector('.mark.pg')?.remove(); if (isMine(byId(r.dataset.id))) r.querySelector('h3').insertAdjacentHTML('beforeend', PAGE_MARK); }); drawFilters();
}
/** Hide all events of a page, everywhere in the app. */
function hidePage(k) {
  const had = myPages.has(k), swap = () => { toggle(notPages, 'notPages', k); if (had) toggle(myPages, 'myPages', k); relearn(); };
  swap(); S.tags.delete(k); S.open = ''; if ('@' + S.page === k) S.page = ''; redraw(); toast(`${pageName(k)} is hidden`, () => { swap(); redraw(); });
}
const byId = id => E.find(e => e.id === id);
function openEvent(id, scroll) {
  const find = () => document.querySelector(`.row[data-id="${CSS.escape(id)}"]`); if (!find() && queue.some(x => x[0] === id)) fill(0, id);
  const row = find(); if (!row) return false;
  const slab = row.querySelector('.slab'), b = row.querySelector('[data-act=open]'), was = slab.querySelector('.more');
  slab.classList.toggle('full', !(was && !scroll));
  if (was && !scroll) { was.remove(); b.setAttribute('aria-expanded', 'false'); if (S.open === id) { S.open = ''; writeUrl(); } return true; }
  if (!was) slab.insertAdjacentHTML('beforeend', details(byId(id), ctx()));
  b.setAttribute('aria-expanded', 'true'); S.open = id; writeUrl();
  if (scroll && !back) { row.scrollIntoView({ block: 'start', behavior: 'instant' }); slab.classList.add('flash'); setTimeout(() => slab.classList.remove('flash'), 1700); }
  return true;
}
const CAL = () => ({ pages: PAGES, crowd: C });
const closeMenus = () => document.querySelectorAll('.menu').forEach(m => { m.previousElementSibling?.setAttribute('aria-expanded', 'false'); m.remove(); });
function calMenu(btn, e, at) {
  const open = btn.getAttribute('aria-expanded') === 'true'; closeMenus(); if (open) return;
  const D = e.next.length ? e.next.slice(0, 12) : [at], weekly = e.repeat === 'weekly' && e.kind === 'dropin';
  btn.setAttribute('aria-expanded', 'true');
  btn.insertAdjacentHTML('afterend', `<div class="menu">${D.length > 1 ? `<label>Which date<select>${D.map(d => `<option value="${d}" ${d === at ? 'selected' : ''}>${longDate(d)}, ${timeOf(d)}</option>`).join('')}</select></label>` : ''}
    ${weekly ? '<label class="ck"><input type="checkbox">Repeat every week</label>' : ''}
    <a class="btn primary" data-act="gcal" target="_blank" rel="noopener" href="#">${icon('calendar-plus')}Google Calendar</a>
    <button class="btn" data-act="ics">${icon('download')}Calendar file (.ics)</button>${e.kind === 'course' ? `<button class="btn" data-act="icscourse">${icon('calendar-range')}All the meetings (.ics)</button>` : ''}</div>`);
  const m = btn.nextElementSibling, set = () => { m.querySelector('[data-act=gcal]').href = googleLink(e, P[e.place], m.querySelector('select')?.value || at, m.querySelector('.ck input')?.checked, CAL()); };
  m.addEventListener('change', set); set();
}
async function share(e) {
  const url = location.origin + location.pathname + '?e=' + e.id;
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: e.title, text: e.what, url }); } catch { /* closed */ } return; }
  try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { toast(url); }
}
let denied = false;
/** Ask the browser where you are, then draw. */
function locate() {
  const no = () => { denied = true; if (S.sort === 'near') S.sort = 'time'; toast(S.view === 'tonight' ? 'No location, so measured from Tel Aviv centre' : 'Allow location to sort by distance'); draw(); };
  if (!navigator.geolocation) return no();
  navigator.geolocation.getCurrentPosition(p => { here = [p.coords.latitude, p.coords.longitude]; denied = false; draw(); }, no, { timeout: 8000, maximumAge: 3e5 });
}
/** Remember the date you saved or put in your calendar, to ask about it afterwards. */
const plan = (id, at) => { if (at) mine.plan[id] = at; else delete mine.plan[id]; keep(); relearn(); };
const yoursAgain = () => { if (box.open) box.querySelector('.pbody').innerHTML = yoursHtml(); };
const resetAll = () => { S.tags.clear(); S.day = ''; S.q = ''; S.saved = S.past = false; S.open = ''; S.sort = 'time'; drawTools(); };

document.addEventListener('click', ev => {
  const t = ev.target, row = t.closest('.row'), e = row && byId(row.dataset.id), at = row?.dataset.at;
  if (!t.closest('.pop')) closeMenus();
  const tag = t.closest('[data-tag]'); if (tag) { const id = tag.dataset.tag; setTag(id, S.tags.has(id) ? '' : 'any'); return; }
  const only = t.closest('[data-only]'); if (only) { onlyPage(only.dataset.only); return; }
  const day = t.closest('[data-day]'); if (day) { S.day = S.day === day.dataset.day ? '' : day.dataset.day; S.past = false; S.open = ''; draw(); if (scrollY > 220) scrollTo({ top: $('#dates').offsetTop }); return; }
  const v = t.closest('[data-view]'); if (v) { S.view = v.dataset.view; S.open = ''; if (S.view === 'tonight') S.day = ''; if (S.view === 'tonight' || S.view === 'crowds') S.past = false; draw(); if (S.view === 'tonight') scrollTo({ top: 0 }); return; }
  const act = t.closest('[data-act]')?.dataset.act;
  if (t.closest('#home')) { ev.preventDefault(); resetAll(); S.view = 'list'; draw(); scrollTo({ top: 0 }); return; }
  const go = t.closest('[data-event]'); if (go) { goTo(go.dataset.event); return; }
  if (!act) { if ((S.short || S.view === 'tonight') && row && t.closest('.slab:not(.full)') && !t.closest('a,label,select,button')) openEvent(e.id); return; }   // the whole short card opens it
  if (act === 'open') openEvent(e.id);
  else if (act === 'crowd') { S.view = 'crowds'; S.page = e.account; S.open = ''; S.past = false; draw(); scrollTo({ top: 0 }); }
  else if (act === 'cal') calMenu(t.closest('button'), e, at);
  else if (act === 'ics' || act === 'icscourse') { const m = t.closest('.menu'); downloadIcs(e, P[e.place], act === 'icscourse' ? occurrences(e, e.start, 400).slice(0, e.meetings) : [m.querySelector('select')?.value || at], CAL()); plan(e.id, m.querySelector('select')?.value || at); closeMenus(); toast('Calendar file downloaded'); }
  else if (act === 'gcal') plan(e.id, t.closest('.menu').querySelector('select')?.value || at);
  else if (act === 'pairs') duo();
  else if (act === 'ask') { const b = t.closest('.askbar'); ask(byId(b.dataset.id), b.dataset.at); }
  else if (act === 'wasnt') { const b = t.closest('.askbar'); mine.skip.push(`${b.dataset.id}|${b.dataset.at}`); keep(); b.remove(); }
  else if (act === 'was') ask(e, was(e));
  else if (act === 'save') { const on = toggle(saved, 'saved', e.id); plan(e.id, on ? at : ''); t.closest('button').setAttribute('aria-pressed', on); toast(on ? 'Saved' : 'Removed from saved'); }
  else if (act === 'share') share(e);
  else if (act === 'hide') { const swap = () => { toggle(hidden, 'hidden', e.id); relearn(); S.open = ''; redraw(); }; swap(); toast('Event hidden', swap); }
  else if (act === 'pgsave') { bookmarkPage(t.closest('[data-key]').dataset.key); yoursAgain(); }
  else if (act === 'pghide') hidePage(t.closest('[data-key]').dataset.key);
  else if (act === 'pgback') { toggle(notPages, 'notPages', t.closest('[data-key]').dataset.key); relearn(); redraw(); yoursAgain(); }
  else if (act === 'evback') { toggle(hidden, 'hidden', t.closest('[data-id]').dataset.id); relearn(); redraw(); yoursAgain(); }
  else if (act === 'yours') yours();
  else if (act === 'clear') { S.tags.clear(); draw(); }
  else if (act === 'reset') { resetAll(); draw(); }
  else if (act === 'saved') { S.saved = !S.saved; S.past = false; drawTools(); draw(); }
  else if (act === 'past') { S.past = !S.past; S.day = ''; S.view = 'list'; draw(); scrollTo({ top: 0 }); }
  else if (act === 'icsall') { let k = 0; for (const [x, a] of hits()) setTimeout(() => downloadIcs(x, P[x.place], [a], CAL()), 350 * k++); }
  else if (act === 'short') { S.short = !S.short; try { localStorage.setItem('short', S.short ? '1' : '0'); } catch { /* fine */ } S.open = ''; draw(); }
  else if (act === 'about') about();
  else if (act === 'close') closeLayer();
  else if (act === 'theme') { const r = document.documentElement, dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; r.dataset.theme = dark ? 'light' : 'dark'; try { localStorage.setItem('theme', r.dataset.theme); } catch { /* fine */ } drawTools(); if (t.closest('#popup')) t.closest('button').innerHTML = icon(isDark() ? 'sun' : 'moon') + themeText(); if (S.view !== 'list') draw(); }
  else if (act === 'fopen') openPanel();
  else if (act === 'fdone') closeLayer();
});
document.addEventListener('submit', ev => {
  const f = ev.target.closest('.ask'); if (!f) return; ev.preventDefault(); const e = byId(f.dataset.id), g = estimate(e, C), r = answer(f, g);
  if (!r) return toast('Pick at least one answer'); relearn();
  $('.pbody').innerHTML = `<p><b>Thank you.</b> ${r.men !== '' && g ? `You saw ${100 - r.men}% women. The app guessed ${Math.round(g.f)}%, give or take ${Math.round(g.se)}.` : 'This makes the next guesses better.'}</p>`; $('.askbar')?.remove();
});
document.addEventListener('input', ev => { if (ev.target.name === 'men') { const r = ev.target, m = +r.value; r.dataset.set = 1; r.style.setProperty('--m', m + '%'); const [a, b] = r.parentElement.querySelectorAll('output'); a.innerHTML = icon('mars') + m; b.innerHTML = 100 - m + icon('venus'); return; } if (ev.target.id === 'q') { S.q = ev.target.value.trim(); S.open = ''; if (S.view === 'tonight') S.view = 'list'; clearTimeout(share.t); share.t = setTimeout(draw, 140); } });
document.addEventListener('change', ev => { if (ev.target.id === 'from') { S.from = ev.target.value; note('from', S.from); if (S.from === 'me' && !here) return locate(); draw(); } if (ev.target.id === 'sort') { S.sort = ev.target.value; if (S.sort === 'near' && !here) return locate(); draw(); } });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') { closeMenus(); if (panel().classList.contains('open')) closeLayer(); } if (ev.key === '/' && !/INPUT|SELECT/.test(document.activeElement.tagName)) { ev.preventDefault(); $('#q').focus(); } });

listen({ now: id => S.tags.get(id), count: (id, how) => { const old = S.tags; S.tags = new Map(old).set(id, how); const n = S.view === 'tonight' ? total() : hits().length; S.tags = old; return n; }, choose: (id, how) => { note('how', 1); setTag(id, how); } });

const get = f => fetch('data/' + f, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
try {
  [E, P, C, PAGES] = await Promise.all(['events', 'places', 'crowd', 'pages'].map(f => get(f + '.json')));
  S.short = innerWidth <= 960; try { const v = localStorage.getItem('short'); if (v !== null) S.short = v === '1'; } catch { /* fine */ }   // a phone starts with the short list
  setup(C);
  for (const e of E) if (e.account) PAGES[e.account] ||= { name: '@' + e.account };
  for (const k in PAGES) TAG['@' + k] = { id: '@' + k, name: PAGES[k].name, icon: 'circle-user-round', group: 'page' };
  for (const k in P) TAG['at:' + k] = { id: 'at:' + k, name: P[k].name, icon: 'map-pin', group: 'page' };
  readUrl(); E.forEach(splitDates); E.forEach(prepare); relearn(); flush(); drawTools(); if (history.state?.y) await restore(); else await draw(); draw.done = true; $('#dates [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
} catch (err) { console.error(err); $('#main').innerHTML = '<p class="empty">The event list did not load. Check your connection and reload the page.</p>'; }
/* An app left open on a phone comes back hours later: count the time again. */
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || layer || !E.length || nowIL().slice(0, 15) === NOW.slice(0, 15)) return; keepPlace(); clock(); E.forEach(prepare); if (S.day && S.day !== 'weekend' && S.day < TODAY) S.day = ''; restore(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
