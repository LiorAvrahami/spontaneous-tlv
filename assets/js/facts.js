// Plain facts about an event, as text. Used by the page and by tools/feed.mjs, so nothing here may need a browser.
import { estimate } from './crowd.js';
export const APP = 'https://lioravrahami.github.io/spontaneous-tlv/';

/** "1 event", "12 events". */
export const many = (n, w = 'event') => `${n} ${n === 1 ? w : w + 's'}`;
export function priceText(p) {
  if (p.kind === 'free') return 'Free';
  const range = p.min == null ? '' : p.max && p.max !== p.min ? `${p.min} to ${p.max} NIS` : `${p.min} NIS`;
  if (p.kind === 'donation') return range ? `${range}, you choose` : 'Pay what you like';
  return range || 'Price not listed';
}

/* key in "links": [name, icon], in the order they are listed. Any other key is shown under its own name. */
const LINK = { tickets: ['Tickets', 'ticket'], form: ['Sign-up form', 'ticket'], whatsapp: ['WhatsApp group', 'message-circle'], telegram: ['Telegram', 'send'], instagram: ['Instagram', 'camera'], website: ['Website', 'globe'],
  facebook: ['Facebook', 'external-link'], playlist: ['Playlist', 'music'], music: ['Their music', 'music'], source: ['Source', 'external-link'] };
const same = u => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
/** Every useful link of an event: its own, then its page's (data/pages.json), each address once. */
export function linksOf(e, pages = {}) {
  const rank = k => k in LINK ? Object.keys(LINK).indexOf(k) : .5, seen = new Set(), once = u => !seen.has(same(u)) && seen.add(same(u));
  const name = (k, u) => k === 'tickets' && e.price.kind !== 'paid' ? 'Sign up' : k === 'whatsapp' && u.includes('/channel/') ? 'WhatsApp channel' : k === 'source' && u.includes('meetup.com') ? 'Meetup' : k === 'source' && u.includes('facebook.com') ? 'Facebook' : LINK[k]?.[0] || k;
  const out = Object.entries({ ...pages[e.account]?.links, ...e.links }).filter(([, u]) => u).sort((a, b) => rank(a[0]) - rank(b[0])).filter(([, u]) => once(u)).map(([k, url]) => ({ k, url, name: name(k, url), icon: LINK[k]?.[1] || 'external-link' }));
  const page = `https://www.instagram.com/${e.account}/`; if (e.account && once(page)) out.push({ k: 'page', url: page, name: '@' + e.account, icon: 'camera' });
  return out;
}

/** The estimate for this event, then the counts behind it in the same three lines as in Lior's own calendar. */
export function statLines(e, crowd) {
  const post = e.post && crowd?.posts[e.post], page = e.account && crowd?.pages[e.account], day = d => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(2, 4)}`;
  const mf = s => { const m = Math.round(100 * s.m / (s.m + s.f)); return `${m}:${100 - m} ±${Math.max(1, Math.round(s.se))}`; };
  const likely = crowd && estimate(e, crowd);
  return [likely && `Likely M:F ${mf(likely)}`, post && `Likes: ${post.likes ?? `${post.n}+`}`, post && post.m + post.f > 0 && `Post M:F ${mf(post)}`, page && `Page M:F ${mf(page)} (@${e.account}, ${day(page.date)})`].filter(Boolean);
}

/** The text inside a calendar entry: the event, all its links, and the crowd numbers at the bottom. */
export function describe(e, { pages, crowd } = {}) {
  const price = priceText(e.price) + (e.price.note ? `. ${e.price.note}` : '');
  return [e.what, [price, e.doors && `Doors ${e.doors}`].filter(Boolean).join('\n'), e.meetings ? `You sign up for ${e.meetings} meetings. ${e.schedule || ''}`.trim() : '', e.notes ? (e.status ? 'Check first: ' : '') + e.notes : '',
    [...linksOf(e, pages).map(l => `${l.name}: ${l.url}`), `In the app: ${APP}?e=${e.id}`].join('\n'), statLines(e, crowd).join('\n')].filter(Boolean).join('\n\n');
}
