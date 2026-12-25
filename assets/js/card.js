import { icon } from './icons.js';
import { TAG, HOW } from './tags.js';
import { timeOf, dayOf, longDate, shortDate, DAY, weekday, endOf } from './time.js';
import { saved } from './store.js';
import { METRIC, standsOut, estimate } from './crowd.js';
import { priceText, linksOf } from './facts.js';

export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const sizeText = s => s ? `${s[0]} to ${s[1]} people` : '';
const curb = e => e.status ? 'stop' : e.price.kind, CURB = { stop: 'Check before you go', free: 'Free', donation: 'You choose the price', paid: 'Paid' };
/** A title whose arrow never wraps to a line of its own. */
const titled = t => { const i = t.lastIndexOf(' ') + 1; return `${esc(t.slice(0, i))}<span class="nb">${esc(t.slice(i))}${icon('chevron-down', 'chev')}</span>`; };

/** Men and women bar. s = {m, f, se} counts from profile photos. */
export function mfBar(s, label, right = '') {
  if (!s || !(s.m + s.f)) return '';
  const m = 100 * s.m / (s.m + s.f), men = Math.round(m), e = s.se ?? 0;
  const text = `${label}: ${men}% men and ${100 - men}% women, plus or minus ${Math.round(e)} points`;
  return `<div class="mf" role="img" aria-label="${esc(text)}"><div class="lab"><b>${esc(label)}</b><span>${right}</span></div>
    <div class="mfbar" style="--m:${m.toFixed(1)}%;--e:${e.toFixed(1)}%"><span class="m">${icon('mars')}${men}</span><span class="track"><span class="err"></span></span><span class="w">${100 - men}${icon('venus')}</span></div></div>`;
}
const pm = s => `<abbr title="Likely error (one standard error)">±${Math.max(1, Math.round(s.se))}</abbr>`;
const likes = p => p.likes == null ? `${p.n}+ likes` : `${p.likes} ${p.likes === 1 ? 'like' : 'likes'}`;
/** The one estimate of an event's crowd, worked out from its post and its page together. */
export function crowdHtml(e, C) {
  const s = estimate(e, C), post = C.posts[e.post], page = C.pages[e.account];
  if (!s) return `<p class="nocrowd">${e.account ? 'Crowd not counted yet' : 'No Instagram page'}</p>`;
  return mfBar(s, 'Likely crowd', `${post ? likes(post) + ' ' : ''}${pm(s)}`) + (page ? facts(page) : '');
}
/** What was really counted, behind that estimate. */
function countedHtml(e, C) {
  const post = C.posts[e.post], page = C.pages[e.account]; if (!post && !page) return '';
  return `<div><h4>Counted likes</h4><div class="crowd">${post ? mfBar(post, 'This post', `${likes(post)} ${pm(post)}`) || `<p class="nocrowd">This post: ${likes(post)}, nobody recognisable yet.</p>` : ''}${page ? mfBar(page, 'The page', pm(page)) : ''}</div></div>`;
}
/** Age and the one thing that stands out most, in a line of words. */
const facts = s => { const out = standsOut(s, 3).filter(o => o.m.id !== 'age').slice(0, 1); return `<p class="facts">${s.age ? `<span>${icon('cake')}about ${Math.round(s.age.mean)}</span>` : ''}${out.map(o => `<span>${icon(o.m.icon)}${o.t}</span>`).join('')}<button data-act="crowd">Meet this crowd</button></p>`; };

export const WORD = Object.fromEntries(HOW.map(h => [h[0], h[1]]));
/** A filter as a button. `how`: any, all, not, or nothing when it is off. `more` comes after the name: a count or a cross. */
export const chip = (id, how, more = '', cls = '') => { const T = TAG[id], word = how && how !== 'any'; return T ? `<button class="chip ${cls}" data-tag="${esc(id)}" aria-pressed="${!!how}" ${word ? `data-how="${how}"` : ''} ${T.note ? `title="${esc(T.note)}"` : ''}>${word ? `<em>${WORD[how]}</em> ` : icon(T.icon)}${esc(T.name)}${more}</button>` : ''; };
export const PAGE_MARK = `<span class="mark pg" role="img" aria-label="From a page you bookmarked" title="From a page you bookmarked">${icon('bookmark')}</span>`;

/** One event. `at` = the start time shown on the road. */
export function card(e, at, ctx) {
  const { places, pages, crowd, tags, now, flat, isNew } = ctx, p = places[e.place], end = endOf(e, at), wa = linksOf(e, pages).find(l => l.k === 'whatsapp');
  const live = at <= now && end > now, others = ctx.dates(e).filter(d => d !== at);
  const when = e.schedule || (others.length ? 'Also ' + others.slice(0, 4).map(shortDate).join(', ') : '');
  const shown = [{ 1: 'community', 2: 'indie', 3: 'commercial' }[e.com], ...e.tags].slice(0, 8);
  return `<div class="row" data-id="${e.id}" data-at="${at}">
  <div class="road">${flat ? `<span class="d">${DAY[weekday(at)].slice(0, 3)} ${shortDate(at)}</span>` : ''}<time datetime="${at}">${timeOf(at)}</time><small>${live ? 'on now, ' : ''}${e.endGuess ? 'about ' : ''}to ${timeOf(end)}</small></div>
  <div class="curb ${curb(e)}" title="${CURB[curb(e)]}"></div>
  <div class="cell"><article class="slab" id="e-${e.id}">
    <div class="body">
      <h3><button data-act="open" aria-expanded="false">${titled(e.title)}</button>${isNew(e) ? '<span class="mark">New</span>' : ''}${ctx.mine(e) ? PAGE_MARK : ''}</h3>
      <p class="meta"><span>${icon('map-pin')}${esc(p.name)}</span><span>${icon(TAG[e.price.kind].icon)}${esc(priceText(e.price))}${e.price.note && e.price.note.length < 62 ? ` <small>${esc(e.price.note)}</small>` : ''}</span>${e.size ? `<span>${icon('users')}${sizeText(e.size)}</span>` : ''}${e.kind === 'dropin' && when ? `<span>${icon('repeat')}${esc(when)}</span>` : ''}${e.kind === 'course' ? `<span class="mini">${icon('calendar-range')}${e.meetings} meetings</span>` : ''}${e.status ? `<span class="mini warn">${icon('triangle-alert')}Check first</span>` : ''}</p>
      ${ctx.trip ? ctx.trip(e, at) : ''}
      <p class="what">${esc(e.what)}</p>
      ${e.kind === 'course' ? `<p class="course">${icon('calendar-range')}<span><b>You sign up for ${e.meetings} meetings.</b> ${esc(e.schedule || '')}</span></p>` : ''}
      ${e.kind === 'once' && when ? `<p class="course">${icon('calendar-days')}<span>${esc(when)}</span></p>` : ''}
      ${e.status ? `<p class="check">${icon('triangle-alert')}<span><b>Check first.</b> ${esc(e.notes || '')}</span></p>` : ''}
      ${ctx.fit ? ctx.fit(e, at) : ''}
      <div class="tagline">${shown.map(t => chip(t, tags.get(t))).join('')}</div>
    </div>
    <div class="side"><div class="crowd">${crowdHtml(e, crowd)}</div>
      <div class="acts">
        <div class="pop"><button class="btn primary" data-act="cal" aria-expanded="false">${icon('calendar-plus')}Add to calendar</button></div>
        ${e.links.instagram ? `<a class="btn" href="${esc(e.links.instagram)}" target="_blank" rel="noopener">${icon('camera')}Instagram</a>` : e.links.source ? `<a class="btn" href="${esc(e.links.source)}" target="_blank" rel="noopener">${icon('external-link')}Source</a>` : ''}
        ${e.links.tickets ? `<a class="btn" href="${esc(e.links.tickets)}" target="_blank" rel="noopener">${icon('ticket')}${e.price.kind === 'paid' ? 'Tickets' : 'Sign up'}</a>` : ''}
        ${wa ? `<a class="btn icon" href="${esc(wa.url)}" target="_blank" rel="noopener" aria-label="${wa.name}" title="${wa.name}">${icon('message-circle')}</a>` : ''}
        <button class="btn icon" data-act="save" aria-pressed="${saved.has(e.id)}" aria-label="Save" title="Save">${icon('bookmark')}</button>
        <button class="btn icon" data-act="share" aria-label="Share" title="Share">${icon('share-2')}</button>
      </div></div>
  </article></div></div>`;
}

/** Bookmark or hide a whole page. `pg`: {word: page or place, mine: is it bookmarked}; they act on the nearest data-key. */
export const pageButtons = (pg, small) => [['pgsave', 'bookmark', 'Bookmark', `aria-pressed="${pg.mine}"`], ['pghide', 'ban', 'Hide', '']].map(([act, ic, w, more]) => `<button class="btn ${small ? 'icon' : ''}" data-act="${act}" ${more} ${small ? `aria-label="${w} ${pg.word}" title="${w} ${pg.word}"` : ''}>${icon(ic)}${small ? '' : `${w} ${pg.word}`}</button>`).join('');

/** The part that opens when you press the title. */
export function details(e, ctx) {
  const p = ctx.places[e.place], next = ctx.dates(e).slice(0, 8), q = encodeURIComponent([p.name, p.address, p.city].filter(Boolean).join(', '));
  const rows = [
    ['Price', priceText(e.price) + (e.price.note ? `. ${e.price.note}` : '')],
    e.doors && ['Doors', e.doors], e.notes && !e.status && ['Good to know', e.notes],
    e.size && ['Group size', `${sizeText(e.size)} (estimate). ${e.sizeWhy || ''}`],
    e.faith && ['Congregation', e.faith],
    ['Where', [p.address, p.city].filter(Boolean).join(', ') || p.name],
    e.lang?.length && ['Language', e.lang.map(l => ({ he: 'Hebrew', en: 'English', ar: 'Arabic', ru: 'Russian', es: 'Spanish', fr: 'French', uk: 'Ukrainian' }[l] || l)).join(', ')],
    next.length > 1 && ['Next dates', next.map(d => `${DAY[weekday(d)].slice(0, 3)} ${shortDate(d)}`).join(', ')],
  ].filter(Boolean);
  const pg = ctx.page(e), one = `<button class="btn" data-act="hide">${icon('eye-off')}Hide event</button>`;
  return `<div class="more"><div><dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl></div>
    <div><h4>Links</h4><div class="links">
      ${p.lat ? `<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${q}">${icon('navigation')}Directions</a>` : ''}
      ${linksOf(e, ctx.pages).filter(l => !['instagram', 'tickets'].includes(l.k)).map(l => `<a class="btn" target="_blank" rel="noopener" href="${esc(l.url)}">${icon(l.icon)}${esc(l.name)}</a>`).join('')}
      ${ctx.was?.(e) ? `<button class="btn" data-act="was">${icon('thumbs-up')}I was there</button>` : ''}${pg ? '' : one}</div></div>
    ${pg ? `<div data-key="${esc(pg.key)}"><h4>${esc(pg.name)}</h4><div class="links">${pageButtons(pg)}${pg.n > 1 ? `<button class="btn" data-only="${esc(pg.key)}">${icon('calendar-days')}All ${pg.n} events</button>` : ''}${one}</div></div>` : ''}${countedHtml(e, ctx.crowd)}</div>`;
}
export const dayHead = d => ({ en: `${DAY[weekday(d)]}`, date: shortDate(d), long: longDate(d) });
