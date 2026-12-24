import { endOf, toUTC } from './time.js';

const flat = s => s.replace(/[-:]/g, '') + '00';
const details = (e, place) => [e.what, e.price?.text, e.meetings ? `${e.meetings} meetings: ${e.schedule || ''}` : '', e.notes, e.links.instagram || e.links.source || e.links.tickets].filter(Boolean).join('\n\n');
const where = p => [p.name, p.address, p.city].filter(Boolean).join(', ');

/** Google Calendar's "new event" page, filled in. */
export function googleLink(e, place, start, weekly = false) {
  const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${flat(start)}/${flat(endOf(e, start))}`, ctz: 'Asia/Jerusalem', details: details(e, place), location: where(place) });
  if (weekly) q.set('recur', 'RRULE:FREQ=WEEKLY');
  return 'https://calendar.google.com/calendar/render?' + q;
}

const esc = s => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
const utc = s => new Date(toUTC(s)).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
const fold = l => l.replace(/(.{70})(?=.)/gu, '$1\r\n ');

/** An .ics file with one entry per start time, in UTC, each with a reminder two hours before. */
export function icsFile(e, place, starts) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const rows = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Spontaneous St.//EN', 'CALSCALE:GREGORIAN'];
  starts.forEach((s, i) => rows.push('BEGIN:VEVENT', `UID:${e.id}-${s.replace(/\D/g, '')}@spontaneous-tlv`, `DTSTAMP:${stamp}`, `DTSTART:${utc(s)}`, `DTEND:${utc(endOf(e, s))}`,
    `SUMMARY:${esc(e.title + (starts.length > 1 && e.meetings ? ` (${i + 1} of ${starts.length})` : ''))}`, `LOCATION:${esc(where(place))}`, `DESCRIPTION:${esc(details(e, place))}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, 'TRIGGER:-PT2H', 'END:VALARM', 'END:VEVENT'));
  rows.push('END:VCALENDAR');
  return rows.map(fold).join('\r\n') + '\r\n';
}
/** A calendar to subscribe to: [event, place, start] per entry. No reminders, because it holds everything. */
export function feed(name, rows) {
  const price = p => p.kind === 'free' ? 'Free' : p.min == null ? p.kind === 'donation' ? 'Pay what you like' : `Price not listed${p.note ? `. ${p.note}` : ''}` : `${p.min}${p.max && p.max !== p.min ? ` to ${p.max}` : ''} NIS${p.kind === 'donation' ? ', you choose' : ''}`;
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Spontaneous St.//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${esc(name)}`, 'X-WR-TIMEZONE:Asia/Jerusalem', 'REFRESH-INTERVAL;VALUE=DURATION:PT12H', 'X-PUBLISHED-TTL:PT12H'];
  for (const [e, p, s] of rows) L.push('BEGIN:VEVENT', `UID:${e.id}-${s.replace(/\D/g, '')}@spontaneous-tlv`, `DTSTAMP:${utc(e.added + 'T12:00')}`, `DTSTART:${utc(s)}`, `DTEND:${utc(endOf(e, s))}`, `SUMMARY:${esc((e.status ? 'Check first: ' : '') + e.title)}`, `LOCATION:${esc(where(p))}`,
    `DESCRIPTION:${esc([e.what, price(e.price), e.meetings ? `You sign up for ${e.meetings} meetings. ${e.schedule || ''}` : '', e.notes, 'https://lioravrahami.github.io/spontaneous-tlv/?e=' + e.id].filter(Boolean).join('\n\n'))}`, 'TRANSP:TRANSPARENT', 'END:VEVENT');
  return [...L, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
export function downloadIcs(e, place, starts) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([icsFile(e, place, starts)], { type: 'text/calendar' }));
  a.download = e.id + '.ics'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
