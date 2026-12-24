import { icon } from './icons.js';
import { GROUPS, TAG, WEEKDAYS } from './tags.js';
import { nowIL, dayOf, addDays, addMinutes, weekday, occurrences, splitDates, shortDate, timeOf, longDate, endOf, DAY, DAY_HE, DAY_AR } from './time.js';
import { googleLink, downloadIcs } from './calendar.js';
import { card, details, esc } from './card.js';
import { saved, hidden, toggle, clear, lastVisit, mine, keep, recall, note } from './store.js';
import { setup, crowdTags, estimate } from './crowd.js';
import { learn, score, why, liked, hid } from './taste.js';
import { FROM, km, tripHtml, catchable, trip, quick, pairs, pairHtml } from './tonight.js';
import { askHtml, answer, flush } from './after.js';

const $ = s => document.querySelector(s);
let NOW, TODAY; const clock = () => { NOW = nowIL(); TODAY = dayOf(NOW); }; clock();
let E = [], P = {}, PAGES = {}, C = { pages: {}, posts: {} }, here = null;
const S = { short: false, view: 'list', day: '', tags: new Set(), q: '', sort: 'time', saved: false, past: false, open: '', page: '', mode: 'map', x: 'women', y: 'age', from: recall('from', 'me') };

/* ---------- data ---------- */
function prepare(e) {
  const w = estimate(e, C)?.f ?? null, mid = e.size ? (e.size[0] + e.size[1]) / 2 : null, p = P[e.place];
  e.next = occurrences(e, NOW, 75); e.all = e.next.length ? e.next : (e.dates || [e.start]);
  e.facets = new Set([e.price.kind, { 1: 'community', 2: 'indie', 3: 'commercial' }[e.com], e.kind, ...e.tags, p.area,
    mid == null ? '' : mid <= 25 ? 'small' : mid <= 80 ? 'medium' : 'big', w == null ? '' : w > 60 ? 'morewomen' : w < 40 ? 'moremen' : 'balanced', e.lang?.includes('en') ? 'english' : '', ...crowdTags(e.account && C.pages[e.account])]);
  e.women = w; e.age = C.pages[e.account]?.age?.mean ?? null; e.text = [e.title, e.what, p.name, p.address, e.account, e.notes, ...e.tags].join(' ').toLowerCase();
}
const partOfDay = t => t >= '22:00' || t < '05:00' ? 'late' : t >= '20:00' ? 'evening' : t >= '17:00' ? 'early' : 'daytime';
const timeTags = at => [WEEKDAYS[weekday(at)], partOfDay(timeOf(at))];
const tagsAt = (e, at) => [...e.facets, ...timeTags(at)].filter(Boolean), fits = (e, at) => score(tagsAt(e, at));
/** Learn again from what you saved, planned, rated and hid. */
function relearn() {
  const T = e => tagsAt(e, mine.plan[e.id] || e.next[0] || e.all.at(-1)), again = (e, v) => Object.entries(mine.rated).some(([k, r]) => k.startsWith(e.id + '|') && r.again === v);
  learn(E.map(T), E.filter(e => (saved.has(e.id) || mine.plan[e.id] || again(e, '0')) && !again(e, '1')).map(T), E.filter(e => hidden.has(e.id) || again(e, '1')).map(T));
}

/** Does the event, at this start time, match? `skip` leaves one tag group out, to count its options. */
function matches(e, at, skip) {
  if (S.saved && !saved.has(e.id)) return false;
  if (!S.saved && hidden.has(e.id)) return false;
  if (S.q && !S.q.toLowerCase().split(/\s+/).every(w => e.text.includes(w))) return false;
  const T = timeTags(at);
  for (const g of GROUPS) { if (g.id === skip) continue; const on = g.tags.filter(t => S.tags.has(t[0])); if (on.length && !on.some(t => e.facets.has(t[0]) || T.includes(t[0]))) return false; }
  return true;
}
const inDay = (at, day) => day === 'weekend' ? [5, 6].includes(weekday(at)) && dayOf(at) <= addDays(TODAY, 7 - (weekday(TODAY) === 6 ? 1 : 0)) : dayOf(at) === day || (day === TODAY && at < NOW && dayOf(at) < TODAY);
/** [event, start] pairs to show: every start on a chosen day, else only the next one. */
function hits(day = S.day, skip = null) {
  const out = [];
  for (const e of E) {
    if (S.past) { if (!e.next.length) { const at = e.all.at(-1); if (matches(e, at, skip)) out.push([e, at]); } continue; }
    if (day) { for (const at of e.next) if (inDay(at, day) && matches(e, at, skip)) out.push([e, at]); }
    else { const at = e.next.find(a => matches(e, a, skip)); if (at) out.push([e, at]); }
  }
  return out;
}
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
  S.tags = new Set((q.get('tags') || '').split(',').flatMap(t => t === 'weekend' ? ['fri', 'sat'] : TAG[t] ? [t] : [])); S.saved = q.has('saved'); S.past = q.has('past'); S.open = q.get('e') || ''; S.page = q.get('p') || ''; S.mode = ['net', 'table'].includes(q.get('show')) ? q.get('show') : 'map'; S.x = q.get('x') || 'women'; S.y = q.get('y') || 'age';
  if (S.day && S.day !== 'weekend' && S.day < TODAY) S.day = '';
}
/** What counts as another view. A change here is a step for the browser's Back button; anything else only updates the address. */
const viewKey = () => S.view === 'crowds' ? ['crowds', S.page, S.mode].join('|') : [S.view, S.day, [...S.tags].sort(), S.saved, S.past, !!S.q].join('|');
let shown = null, back = false, layer = null, quiet = false, reuse = false;
function writeUrl() {
  const q = []; if (S.view !== 'list') q.push('view=' + S.view);
  if (S.view === 'crowds') { if (S.page) q.push('p=' + S.page); if (S.mode !== 'map') q.push('show=' + S.mode); if (S.x !== 'women' || S.y !== 'age') q.push('x=' + S.x, 'y=' + S.y); }
  else {
    if (S.day) q.push('day=' + S.day); if (S.tags.size) q.push('tags=' + [...S.tags].join(',')); if (S.q) q.push('q=' + encodeURIComponent(S.q));
    if (S.sort !== 'time') q.push('sort=' + S.sort); if (S.saved) q.push('saved'); if (S.past) q.push('past'); if (S.open) q.push('e=' + S.open);
  }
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
  clearTimeout(keepPlace.t);
  if (quiet) { quiet = false; return; }
  if (layer) { const l = layer; layer = null; l.hide(); if (shown !== l.key) { quiet = true; history.forward(); toTop(); } return; }   // the chosen tags stay; one more Back undoes them
  readUrl(); shown = viewKey(); drawTools(); restore();
});
const panel = () => $('#filters');
function openPanel() { openLayer(() => { panel().classList.remove('open'); document.body.style.overflow = ''; }); panel().classList.add('open'); document.body.style.overflow = 'hidden'; panel().querySelector('.x').focus({ preventScroll: true }); }
const box = $('#popup');
function popup(title, html) {
  if (layer) closeLayer(); box.innerHTML = `<div class="phead"><h2 id="popup-title">${title}</h2><button class="btn icon" data-act="close" aria-label="Close">${icon('x')}</button></div><div class="pbody">${html}</div>`;
  openLayer(() => box.close()); box.showModal(); box.querySelector('.pbody').scrollTop = 0;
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
  const near = S.view === 'tonight', days = Array.from({ length: near ? 14 : 24 }, (_, i) => addDays(TODAY, i)), n = d => near ? evening(d).length : hits(d).length, plate = (v, small, big, count, cls = '') => `<button class="plate ${cls} ${count ? '' : 'none'}" data-day="${v}" aria-pressed="${S.day === v || near && !S.day && v === TODAY}" aria-label="${v && v !== 'weekend' ? longDate(v) : big}, ${count} events"><small>${small}</small><b>${big}</b><i>${count}</i></button>`;
  const keep = $('#dates').scrollLeft; const past = S.past; S.past = false;
  $('#dates').innerHTML = `<button class="plate fplate" data-act="fopen" aria-label="Filters${S.tags.size ? `, ${S.tags.size} on` : ''}">${icon('sliders-horizontal')}<small>${S.tags.size ? `${S.tags.size} on` : 'Filters'}</small></button>` + (near ? '' : plate('', 'Any', 'All days', hits('').length, 'word') + plate('weekend', 'Fri, Sat', 'Weekend', hits('weekend').length, 'word wk'))
    + days.map((d, i) => plate(d, i === 0 ? 'Today' : DAY[weekday(d)].slice(0, 3), shortDate(d), n(d), [5, 6].includes(weekday(d)) ? 'wk' : '')).join('');
  S.past = past; $('#dates').scrollLeft = keep;
}
/** How many events each tag of a group would show. A weekday counts every event that has a date on it, not only its next one. */
function countTags(g) {
  const cnt = {}, add = L => { for (const t of new Set(L)) cnt[t] = (cnt[t] || 0) + 1; };
  if (g.id === 'wd') for (const e of E) add((S.past ? e.next.length ? [] : e.all.slice(-1) : e.next).filter(at => matches(e, at, 'wd')).map(at => WEEKDAYS[weekday(at)]));
  else for (const [e, at] of hits(S.day, g.id)) add([...e.facets, ...timeTags(at)]);
  return cnt;
}
function drawFilters() {
  const el = panel(), keep = [el.scrollTop, el.querySelector('.fbody')?.scrollTop], focus = el.contains(document.activeElement) && document.activeElement.dataset.tag, n = hits().length;
  el.innerHTML = `<div class="fhead"><b>Filters</b>${S.tags.size ? `<button class="btn" data-act="clear">${icon('undo-2')}Clear ${S.tags.size}</button>` : ''}<button class="btn icon x" data-act="fdone" aria-label="Close the filters">${icon('x')}</button></div><div class="fbody">` + GROUPS.map(g => {
    const cnt = countTags(g);
    const a = id => `data-tag="${id}" aria-pressed="${S.tags.has(id)}"`;
    return `<section class="fgroup"><h3>${g.name}</h3>${g.id === 'wd' ? `<div class="wds">${g.tags.map(([id, name], i) => `<button class="wd ${i > 4 ? 'wk' : ''} ${cnt[id] ? '' : 'zero'}" ${a(id)} aria-label="${name}, ${cnt[id] || 0} events"><b>${DAY[i].slice(0, 3)}</b><i>${cnt[id] || 0}</i></button>`).join('')}</div>`
      : `<div class="chips">${g.tags.map(([id, name, ic, note]) => `<button class="chip ${cnt[id] ? '' : 'zero'}" ${a(id)} ${note ? `title="${esc(note)}"` : ''}>${icon(ic)}${esc(name)}<i>${cnt[id] || 0}</i></button>`).join('')}</div>`}</section>`;
  }).join('') + `</div><button class="btn primary fdone" data-act="fdone">Show ${n} ${n === 1 ? 'event' : 'events'}</button>`;
  el.scrollTop = keep[0]; if (keep[1]) el.querySelector('.fbody').scrollTop = keep[1]; if (focus) el.querySelector(`[data-tag="${focus}"]`)?.focus({ preventScroll: true });
}
const ctx = () => ({ places: P, pages: PAGES, crowd: C, tags: S.tags, now: NOW, flat: S.view === 'list' && (S.sort !== 'time' || S.past), isNew: e => lastVisit && e.added > lastVisit, dates: e => e.next, was,
  fit: S.sort === 'you' ? (e, at) => { const w = why(tagsAt(e, at)); return w.length ? `<p class="fit">${icon('sparkles')}Like what you saved: ${w.map(t => esc(TAG[t].name.toLowerCase())).join(', ')}</p>` : ''; } : null });
/** The last time this event took place, up to a month ago, or null. */
const was = e => { if (e.start > NOW) return null; const L = occurrences({ ...e }, addDays(NOW, -30), 30).filter(at => at <= NOW); return L.at(-1) || null; };
const title = n => S.past ? 'Already happened' : S.saved ? 'Saved events' : S.day === 'weekend' ? 'This weekend' : S.day === TODAY ? 'Today' : S.day ? longDate(S.day) : 'Coming up';

function drawBar(n) {
  const on = [...S.tags].map(t => `<button class="chip" data-tag="${t}" aria-pressed="true">${icon(TAG[t].icon)}${esc(TAG[t].name)}${icon('x')}</button>`).join('');
  return `<div class="bar"><h1>${title(n)}: ${n} ${n === 1 ? 'event' : 'events'}</h1><div class="btns"><label class="sort ${S.sort === 'time' ? '' : 'on'}" title="Sort">${icon('arrow-down-wide-narrow')}<select id="sort" aria-label="Sort">${Object.entries(SORTS).map(([k, v]) => `<option value="${k}" ${S.sort === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label>
    ${S.view === 'list' ? `<button class="btn icon" data-act="short" aria-pressed="${S.short}" aria-label="Short list" title="Short list: one line per event">${icon('rows-3')}</button>` : ''}
    ${S.saved && n ? `<button class="btn" data-act="icsall">${icon('calendar-plus')}Add all to calendar</button>` : ''}</div>${on ? `<div class="active">${on}</div>` : ''}</div>`;
}
const LEGEND = `<p class="legend"><span><i class="curb free"></i>free</span><span><i class="curb donation"></i>you choose</span><span><i class="curb paid"></i>paid</span><span><i class="curb stop"></i>check before going</span></p>`;

function drawList() {
  const H = hits().sort((a, b) => SORTS[S.sort][1](a, b) || SORTS.time[1](a, b)), c = ctx(), main = $('#main');
  if (S.past) H.sort((a, b) => a[1] < b[1] ? 1 : -1);
  if (!H.length) { queue = []; main.innerHTML = drawBar(0) + `<div class="empty"><p>${S.saved ? 'Nothing saved yet. Press the bookmark on an event to keep it here.' : 'No event has all of these. Take off a tag or pick another day.'}</p>${S.tags.size || S.day || S.q || S.saved ? `<button class="btn" data-act="reset">${icon('undo-2')}Show everything</button>` : ''}</div>`; return; }
  let day = ''; queue = H.map(([e, at]) => {
    const d = dayOf(at) < TODAY && !S.past ? TODAY : dayOf(at); let head = '';
    if (!c.flat && d !== day) { head = `<div class="dayhead"><div class="road"></div><div class="curb"></div><h2 class="daysign"><span class="num">${shortDate(d)}</span><span class="names"><span class="en">${d === TODAY ? 'Today, ' : ''}${DAY[weekday(d)]}</span><span class="loc"><span lang="he">יום ${DAY_HE[weekday(d)]}</span><span lang="ar">${DAY_AR[weekday(d)]}</span></span></span></h2></div>`; day = d; }
    return [e.id, () => head + card(e, at, c)];
  });
  main.innerHTML = drawBar(H.length) + askBanner() + (S.sort === 'you' ? `<p class="hint">${icon('sparkles')}${liked + hid ? `Learned from ${liked} saved and ${hid} hidden.` : 'Save what you like and hide what you don\u2019t, and this order learns.'}</p>` : ''); main.classList.toggle('short', S.short); rows = 0; fill();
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
  const a = day + 'T05:00', b = addDays(day, 1) + 'T05:00', out = [];
  for (const e of E) for (const at of e.next) if ((at >= a || day === TODAY && at < NOW) && at < b && matches(e, at)) out.push([e, at]);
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
  main.innerHTML = `<div class="bar"><h1>${word} near you: ${H.length}</h1><div class="btns">${pick}</div>${S.tags.size ? `<div class="active">${[...S.tags].map(t => `<button class="chip" data-tag="${t}" aria-pressed="true">${icon(TAG[t].icon)}${esc(TAG[t].name)}${icon('x')}</button>`).join('')}</div>` : ''}</div>`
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
  const past = E.filter(e => !e.next.length).length, latest = E.map(e => e.added).sort().at(-1);
  $('#foot').innerHTML = `<button class="btn" data-act="about">${icon('info')}About</button>${past ? `<button class="btn" data-act="past" aria-pressed="${S.past}">${icon('history')}${past} past events</button>` : ''}${hidden.size ? `<button class="btn" data-act="unhide">${icon('eye')}Bring back ${hidden.size} hidden</button>` : ''}<span>Last gathered on ${longDate(latest)}</span>`;
}
const about = () => popup('About', `<p>Small live things in Tel Aviv, Ramat Gan and Givatayim: jams, circles, markets, odd films. Each one was read at its source.</p>
  <h3>In your calendar</h3><p>Subscribe once and it stays up to date.</p><div class="btns"><a class="btn" href="${SUBSCRIBE('events')}" ${out}>${icon('calendar-plus')}All events</a><a class="btn" href="${SUBSCRIBE('weekend')}" ${out}>${icon('calendar-plus')}Fridays and Saturdays</a></div><p class="note">For another calendar app: <a href="events.ics">events.ics</a>, <a href="weekend.ics">weekend.ics</a></p>
  <h3>The curb shows the price</h3>${LEGEND}
  <h3>Who comes</h3><p>Read from the profile photos of people who <b>liked</b> the posts, not of followers. It describes a crowd, never a person. The likely crowd of an event joins its own post with its page: a few likes move it a little, a hundred decide it. The black line is one standard error. Ages are how old people look, and can all be off by up to 5 years. <a href="${REPO}/blob/main/docs/reading-a-crowd.md" ${out}>How it is measured</a></p>
  <h3>For you</h3><p>One of the ways to sort. It learns from what you save and hide, on your own device; nothing is sent.</p>
  <h3>Was it true?</h3><p>After an event you saved, the app asks what you saw. Your answer is sent without your name and corrects the next guesses.</p>
  <h3>How commercial (ממוסחר)</h3><ul>${GROUPS.find(g => g.id === 'com').tags.map(([, name, ic, note]) => `<li>${icon(ic)}<span><b>${name}.</b> ${esc(note)}</span></li>`).join('')}</ul>
  <h3>Before you go</h3><p>Times and prices change, so open the source first.</p>
  <div class="btns"><button class="btn" data-act="theme">${icon(isDark() ? 'sun' : 'moon')}${themeText()}</button><a class="btn" href="${REPO}" ${out}>${icon('code')}Code and data</a></div>
  <p class="note">Icons by <a href="https://lucide.dev" ${out}>Lucide</a>, map by <a href="https://www.openstreetmap.org/copyright" ${out}>OpenStreetMap</a></p>`);
async function draw() {
  writeUrl(); drawViews(); drawDates(); drawFoot();
  const wide = S.view === 'crowds'; $('#layout').classList.toggle('wide', wide); $('#filters').hidden = wide; $('#dates').hidden = wide;
  if (!wide) drawFilters();
  if (S.view === 'list') drawList(); else if (S.view === 'tonight') drawTonight();
  else if (S.view === 'map') { const m = await import('./map.js'); if (S.view !== 'map') return; m.draw($('#main'), drawBar(hits().length), hits(), { P, open: id => { S.view = 'list'; S.open = id; S.sort = 'time'; draw(); } }); }
  else { const m = await import('./crowds.js'); if (S.view !== 'crowds') return; m.draw($('#main'), { C, E, S, popup, changed: writeUrl, go: (o, toOne) => { const y = scrollY; Object.assign(S, o); draw().then(() => { const one = $('.one'); if (o.page && (toOne || innerWidth < 1000)) one.scrollIntoView({ block: 'start', behavior: 'smooth' }); else scrollTo({ top: y }); }); } }); }
}

/* ---------- actions ---------- */
/** Show one event in the full list. */
function goTo(id) { closeLayer(true); S.view = 'list'; S.day = S.q = ''; S.tags.clear(); S.saved = S.past = false; S.sort = 'time'; S.open = id; drawTools(); return draw(); }
const toast = t => { const x = $('#toast'); x.textContent = t; x.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => x.classList.remove('on'), 2400); };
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
const resetAll = () => { S.tags.clear(); S.day = ''; S.q = ''; S.saved = S.past = false; S.open = ''; S.sort = 'time'; drawTools(); };

document.addEventListener('click', ev => {
  const t = ev.target, row = t.closest('.row'), e = row && byId(row.dataset.id), at = row?.dataset.at;
  if (!t.closest('.pop')) closeMenus();
  const tag = t.closest('[data-tag]'); if (tag) { const id = tag.dataset.tag; S.tags.has(id) ? S.tags.delete(id) : S.tags.add(id); if (S.tags.has(id) && TAG[id].group === 'wd') S.day = ''; S.open = ''; if (S.view === 'crowds') S.view = 'list'; draw(); if (!layer) toTop(); return; }
  const day = t.closest('[data-day]'); if (day) { S.day = S.day === day.dataset.day ? '' : day.dataset.day; S.past = false; S.open = ''; draw(); if (scrollY > 220) scrollTo({ top: $('#dates').offsetTop }); return; }
  const v = t.closest('[data-view]'); if (v) { S.view = v.dataset.view; S.open = ''; if (S.view === 'tonight') { S.day = ''; S.past = false; } draw(); if (S.view === 'tonight') scrollTo({ top: 0 }); return; }
  const act = t.closest('[data-act]')?.dataset.act;
  if (t.closest('#home')) { ev.preventDefault(); resetAll(); S.view = 'list'; draw(); scrollTo({ top: 0 }); return; }
  const go = t.closest('[data-event]'); if (go) { goTo(go.dataset.event); return; }
  if (!act) { if ((S.short || S.view === 'tonight') && row && t.closest('.slab:not(.full)') && !t.closest('a,label,select,button')) openEvent(e.id); return; }   // the whole short card opens it
  if (act === 'open') openEvent(e.id);
  else if (act === 'crowd') { S.view = 'crowds'; S.page = e.account; S.open = ''; draw(); scrollTo({ top: 0 }); }
  else if (act === 'cal') calMenu(t.closest('button'), e, at);
  else if (act === 'ics' || act === 'icscourse') { const m = t.closest('.menu'); downloadIcs(e, P[e.place], act === 'icscourse' ? occurrences(e, e.start, 400).slice(0, e.meetings) : [m.querySelector('select')?.value || at], CAL()); plan(e.id, m.querySelector('select')?.value || at); closeMenus(); toast('Calendar file downloaded'); }
  else if (act === 'gcal') plan(e.id, t.closest('.menu').querySelector('select')?.value || at);
  else if (act === 'pairs') duo();
  else if (act === 'ask') { const b = t.closest('.askbar'); ask(byId(b.dataset.id), b.dataset.at); }
  else if (act === 'wasnt') { const b = t.closest('.askbar'); mine.skip.push(`${b.dataset.id}|${b.dataset.at}`); keep(); b.remove(); }
  else if (act === 'was') ask(e, was(e));
  else if (act === 'save') { const on = toggle(saved, 'saved', e.id); plan(e.id, on ? at : ''); t.closest('button').setAttribute('aria-pressed', on); toast(on ? 'Saved' : 'Removed from saved'); }
  else if (act === 'share') share(e);
  else if (act === 'hide') { toggle(hidden, 'hidden', e.id); relearn(); S.open = ''; draw(); toast('Hidden. You can bring it back at the bottom of the page'); }
  else if (act === 'unhide') { clear(hidden, 'hidden'); relearn(); draw(); }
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
document.addEventListener('input', ev => { if (ev.target.name === 'men') { const r = ev.target, m = +r.value; r.dataset.set = 1; r.style.setProperty('--m', m + '%'); const [a, b] = r.parentElement.querySelectorAll('output'); a.innerHTML = icon('mars') + m; b.innerHTML = 100 - m + icon('venus'); return; } if (ev.target.id === 'q') { S.q = ev.target.value.trim(); S.open = ''; if (S.view === 'crowds' || S.view === 'tonight') S.view = 'list'; clearTimeout(share.t); share.t = setTimeout(draw, 140); } });
document.addEventListener('change', ev => { if (ev.target.id === 'from') { S.from = ev.target.value; note('from', S.from); if (S.from === 'me' && !here) return locate(); draw(); } if (ev.target.id === 'sort') { S.sort = ev.target.value; if (S.sort === 'near' && !here) return locate(); draw(); } });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') { closeMenus(); if (panel().classList.contains('open')) closeLayer(); } if (ev.key === '/' && !/INPUT|SELECT/.test(document.activeElement.tagName)) { ev.preventDefault(); $('#q').focus(); } });

const get = f => fetch('data/' + f, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
try {
  [E, P, C, PAGES] = await Promise.all(['events', 'places', 'crowd', 'pages'].map(f => get(f + '.json')));
  S.short = innerWidth <= 960; try { const v = localStorage.getItem('short'); if (v !== null) S.short = v === '1'; } catch { /* fine */ }   // a phone starts with the short list
  setup(C); readUrl(); E.forEach(splitDates); E.forEach(prepare); relearn(); flush(); drawTools(); if (history.state?.y) await restore(); else await draw(); draw.done = true; $('#dates [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
} catch (err) { console.error(err); $('#main').innerHTML = '<p class="empty">The event list did not load. Check your connection and reload the page.</p>'; }
/* An app left open on a phone comes back hours later: count the time again. */
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || layer || !E.length || nowIL().slice(0, 15) === NOW.slice(0, 15)) return; keepPlace(); clock(); E.forEach(prepare); if (S.day && S.day !== 'weekend' && S.day < TODAY) S.day = ''; restore(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
