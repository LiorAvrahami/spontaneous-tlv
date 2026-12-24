import { icon } from './icons.js';
import { TAG } from './tags.js';
import { timeOf, dayOf, longDate, shortDate, DAY, weekday, endOf } from './time.js';
import { saved } from './store.js';
import { METRIC, standsOut } from './crowd.js';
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
export function crowdHtml(e, C) {
  const post = e.post && C.posts[e.post], page = e.account && C.pages[e.account];
  if (!post && !page) return `<p class="nocrowd">${e.account ? 'Crowd not counted yet' : 'No Instagram page'}</p>`;
  const pm = s => `<abbr title="Likely error (one standard error). The fewer the people, the bigger it is.">±${Math.max(1, Math.round(s.se))}</abbr>`;
  const likes = post ? (post.likes == null ? `${post.n}+ likes` : `${post.likes} ${post.likes === 1 ? 'like' : 'likes'}`) : '';
  return (post ? mfBar(post, 'This post', `${likes} ${post.m + post.f ? pm(post) : ''}`) || `<p class="nocrowd">This post: ${likes}, nobody recognisable yet.</p>` : '') + (page ? mfBar(page, 'The page', pm(page)) + facts(page) : '');
}
/** Age and the one thing that stands out most, in a line of words. */
const facts = s => { const out = standsOut(s, 3).filter(o => o.m.id !== 'age').slice(0, 1); return `<p class="facts">${s.age ? `<span>${icon('cake')}about ${Math.round(s.age.mean)}</span>` : ''}${out.map(o => `<span>${icon(o.m.icon)}${o.t}</span>`).join('')}<button data-act="crowd">Meet this crowd</button></p>`; };

const chip = (id, on) => TAG[id] ? `<button class="chip" data-tag="${id}" aria-pressed="${on.has(id)}">${icon(TAG[id].icon)}${esc(TAG[id].name)}</button>` : '';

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
      <h3><button data-act="open" aria-expanded="false">${titled(e.title)}</button>${isNew(e) ? '<span class="mark">New</span>' : ''}</h3>
      <p class="meta"><span>${icon('map-pin')}${esc(p.name)}</span><span>${icon(TAG[e.price.kind].icon)}${esc(priceText(e.price))}${e.price.note && e.price.note.length < 62 ? ` <small>${esc(e.price.note)}</small>` : ''}</span>${e.size ? `<span>${icon('users')}${sizeText(e.size)}</span>` : ''}${e.kind === 'dropin' && when ? `<span>${icon('repeat')}${esc(when)}</span>` : ''}${e.kind === 'course' ? `<span class="mini">${icon('calendar-range')}${e.meetings} meetings</span>` : ''}${e.status ? `<span class="mini warn">${icon('triangle-alert')}Check first</span>` : ''}</p>
      <p class="what">${esc(e.what)}</p>
      ${e.kind === 'course' ? `<p class="course">${icon('calendar-range')}<span><b>You sign up for ${e.meetings} meetings.</b> ${esc(e.schedule || '')}</span></p>` : ''}
      ${e.kind === 'once' && when ? `<p class="course">${icon('calendar-days')}<span>${esc(when)}</span></p>` : ''}
      ${e.status ? `<p class="check">${icon('triangle-alert')}<span><b>Check first.</b> ${esc(e.notes || '')}</span></p>` : ''}
      <div class="tagline">${shown.map(t => chip(t, tags)).join('')}</div>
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
  return `<div class="more"><div><dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl></div>
    <div><h4>Links</h4><div class="links">
      ${p.lat ? `<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${q}">${icon('navigation')}Directions</a>` : ''}
      ${linksOf(e, ctx.pages).filter(l => !['instagram', 'tickets'].includes(l.k)).map(l => `<a class="btn" target="_blank" rel="noopener" href="${esc(l.url)}">${icon(l.icon)}${esc(l.name)}</a>`).join('')}
      <button class="btn" data-act="hide">${icon('eye-off')}Hide this event</button></div></div></div>`;
}
export const dayHead = d => ({ en: `${DAY[weekday(d)]}`, date: shortDate(d), long: longDate(d) });
