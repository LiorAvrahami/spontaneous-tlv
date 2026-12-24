/* "Tonight": what you can still reach, when to leave, and two events that fit in one evening. */
import { icon } from './icons.js';
import { esc } from './card.js';
import { addMinutes, minutesBetween, timeOf, endOf } from './time.js';

/** Where to measure from when you do not share your location. */
export const FROM = { center: ['Tel Aviv centre', 32.0779, 34.7741], south: ['Florentin', 32.0567, 34.7700], north: ['Tel Aviv north', 32.0935, 34.7790], jaffa: ['Jaffa', 32.0545, 34.7566], givatayim: ['Givatayim', 32.0722, 34.8089], ramatgan: ['Ramat Gan', 32.0823, 34.8141] };
export const km = (a, b) => { const k = Math.PI / 180; return 6371 * Math.hypot((b[1] - a[1]) * k * Math.cos(a[0] * k), (b[0] - a[0]) * k); };
/** Rough minutes: streets are 1.3 times the straight line; 4.8 km/h on foot; 15 km/h by bike and 3 minutes to lock it. */
export const trip = (a, b) => { const d = 1.3 * km(a, b); return { walk: Math.max(1, Math.round(d / 4.8 * 60)), bike: Math.max(4, Math.round(d / 15 * 60 + 3)) }; };
const FAR = 35;   // minutes on foot; beyond that the bike time decides when to leave
export const quick = t => t.walk <= FAR ? t.walk : t.bike;

/* You can drop into these late and leave early. A film, a show or a talk you see from start to end. */
const OPEN = ['party', 'market', 'games', 'social', 'drinks', 'openmic', 'volunteer'], WHOLE = ['film', 'stage', 'talk', 'comedy', 'craft', 'worship', 'wellness'];
const loose = e => e.kind !== 'course' && e.tags.some(t => OPEN.includes(t)) && !e.tags.some(t => WHOLE.includes(t));
/** Is it worth setting out now for something that has started or is about to? */
export const catchable = (e, at, now, min) => { const there = addMinutes(now, min); return loose(e) ? minutesBetween(there, endOf(e, at)) >= 45 : there <= addMinutes(at, 10); };

const maps = (from, to, how, via) => 'https://www.google.com/maps/dir/?api=1&' + new URLSearchParams({ origin: from.join(','), destination: to.join(','), travelmode: how, ...(via && { waypoints: via.join(',') }) });
/** The line on a card: how far, and when to leave. */
export function tripHtml(from, p, at, now) {
  if (!p.lat) return ''; const t = trip(from, [p.lat, p.lon]), far = t.walk > FAR, leave = addMinutes(at, -quick(t));
  return `<p class="trip">${far ? '' : `<span>${icon('footprints')}${t.walk} min</span>`}<span>${icon('bike')}${t.bike} min</span><b>${now && at <= now ? 'go now' : now && leave <= now ? 'leave now' : `leave by ${timeOf(leave)}`}</b></p>`;
}

/** Pairs of events for one evening. H: [event, start]; `at(e)`: its place as [lat, lon]; `value`: how good an event is. */
export function pairs(H, at, value, from, now) {
  const out = [], use = {}, L = H.filter(([e]) => at(e) && e.kind !== 'course');
  for (const [a, sa] of L) {
    const in0 = now ? addMinutes(now, quick(trip(from, at(a)))) : sa, came = in0 > sa ? in0 : sa; if (now && !catchable(a, sa, now, quick(trip(from, at(a))))) continue;
    const ea = endOf(a, sa), free = loose(a) ? addMinutes(came, 75) : ea; if (free > ea) continue;   // stay at least an hour and a quarter
    for (const [b, sb] of L) {
      if (a.id === b.id || sb < sa || sb < addMinutes(came, 45)) continue; const { walk } = trip(at(a), at(b)); if (walk > 30) continue;
      let leave = addMinutes(sb, -walk); if (leave > ea) leave = ea; if (leave < free) leave = free;
      const there = addMinutes(leave, walk), late = minutesBetween(sb, there); if (late < -45 || late > (loose(b) ? Math.min(60, minutesBetween(sb, endOf(b, sb)) - 60) : 5)) continue;
      out.push({ a, sa, b, sb, leave, walk, there: there > sb ? there : sb, v: value(a, sa) + value(b, sb) - walk / 12 - Math.abs(late) / 30 + (a.tags.filter(t => b.tags.includes(t)).length < 3 ? .6 : 0) + (at(a) + '' === at(b) + '' ? .4 : 0) });
    }
  }
  return out.sort((x, y) => y.v - x.v).filter(p => { if ((use[p.a.id] || 0) > 1 || (use[p.b.id] || 0) > 1) return false; use[p.a.id] = (use[p.a.id] || 0) + 1; use[p.b.id] = (use[p.b.id] || 0) + 1; return true; }).slice(0, 4);
}
export const pairHtml = (p, places, from) => { const A = places[p.a.place], B = places[p.b.place], one = (e, t, q) => `<button data-event="${e.id}"><time>${timeOf(t)}</time><span><b>${esc(e.title)}</b><small>${esc(q.name)}</small></span></button>`;
  return `<li>${one(p.a, p.sa, A)}<a class="hop" target="_blank" rel="noopener" href="${esc(maps(from, [B.lat, B.lon], 'walking', [A.lat, A.lon]))}">${icon('footprints')}${p.walk <= 1 ? 'same place' : `leave ${timeOf(p.leave)}, ${p.walk} min walk`}</a>${one(p.b, p.there, B)}</li>`; };
