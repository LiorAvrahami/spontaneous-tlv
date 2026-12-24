import { endOf, toUTC } from './time.js';
import { APP, describe } from './facts.js';
/* `data` = {pages, crowd}: the pages' links and the crowd numbers that go into every entry. */

const flat = s => s.replace(/[-:]/g, '') + '00';
const where = p => [p.name, p.address, p.city].filter(Boolean).join(', ');

/** Google Calendar's "new event" page, filled in. */
export function googleLink(e, place, start, weekly, data) {
  const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${flat(start)}/${flat(endOf(e, start))}`, ctz: 'Asia/Jerusalem', details: describe(e, data), location: where(place) });
  if (weekly) q.set('recur', 'RRULE:FREQ=WEEKLY');
  return 'https://calendar.google.com/calendar/render?' + q;
}

const esc = s => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
const utc = s => new Date(toUTC(s)).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
const bytes = new TextEncoder();
/** Lines of at most 75 bytes, as the format asks. */
const fold = l => { let out = '', n = 0; for (const c of l) { const b = bytes.encode(c).length; if (n + b > 74) { out += '\r\n '; n = 1; } out += c; n += b; } return out; };
const entry = (e, place, s, title, stamp, data) => ['BEGIN:VEVENT', `UID:${e.id}-${s.replace(/\D/g, '')}@spontaneous-tlv`, `DTSTAMP:${stamp}`, `DTSTART:${utc(s)}`, `DTEND:${utc(endOf(e, s))}`,
  `SUMMARY:${esc(title)}`, `LOCATION:${esc(where(place))}`, `URL:${APP}?e=${e.id}`, `DESCRIPTION:${esc(describe(e, data))}`];

/** An .ics file with one entry per start time, in UTC, each with a reminder two hours before. */
export function icsFile(e, place, starts, data) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', rows = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Spontaneous St.//EN', 'CALSCALE:GREGORIAN'];
  starts.forEach((s, i) => rows.push(...entry(e, place, s, e.title + (starts.length > 1 && e.meetings ? ` (${i + 1} of ${starts.length})` : ''), stamp, data), 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, 'TRIGGER:-PT2H', 'END:VALARM', 'END:VEVENT'));
  return [...rows, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
/** A calendar to subscribe to: [event, place, start, repeat rule or ''] per entry. No reminders, because it holds everything. */
export function feed(name, rows, data) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Spontaneous St.//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${esc(name)}`, 'X-WR-TIMEZONE:Asia/Jerusalem', 'REFRESH-INTERVAL;VALUE=DURATION:PT12H', 'X-PUBLISHED-TTL:PT12H'];
  for (const [e, p, s, rule] of rows) L.push(...entry(e, p, s, (e.status ? 'Check first: ' : '') + e.title, utc(e.added + 'T12:00'), data), ...(rule ? ['RRULE:' + rule] : []), 'TRANSP:TRANSPARENT', 'END:VEVENT');
  return [...L, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
export function downloadIcs(e, place, starts, data) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([icsFile(e, place, starts, data)], { type: 'text/calendar' }));
  a.download = e.id + '.ics'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
