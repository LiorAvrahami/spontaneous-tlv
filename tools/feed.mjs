// Writes events.ics (everything) and weekend.ics (Fridays and Saturdays), which any calendar app can subscribe to.
// Run from the repo folder: node tools/feed.mjs   (tools/merge.py runs it by itself)
import { readFileSync, writeFileSync } from 'node:fs';
import { feed } from '../assets/js/calendar.js';
import { nowIL, addDays, occurrences, splitDates, weekday, toUTC, endOf, minutesBetween } from '../assets/js/time.js';
const read = f => JSON.parse(readFileSync(`data/${f}.json`)), P = read('places'), E = read('events'), data = { pages: read('pages'), crowd: read('crowd') }, from = addDays(nowIL(), -1).slice(0, 10) + 'T00:00', rows = [];
/* Dates of one event that are 7 (or 14) days apart, with the same length and the same clock time, become one repeating entry. */
const utc = at => toUTC(at) / 864e5, same = (e, a, b, d) => Math.abs(utc(b) - utc(a) - d) < 1e-9 && minutesBetween(a, endOf(e, a)) === minutesBetween(b, endOf(e, b));
const runs = (e, D) => { const out = []; for (let i = 0; i < D.length;) { let n = 1, d = 7; if (i + 1 < D.length) { d = same(e, D[i], D[i + 1], 14) ? 14 : 7; while (i + n < D.length && same(e, D[i + n - 1], D[i + n], d)) n++; } out.push([e, P[e.place], D[i], n > 1 ? `FREQ=WEEKLY;INTERVAL=${d / 7};COUNT=${n}` : '', n]); i += n; } return out; };
const make = keep => rows.flatMap(([e, D]) => keep ? [5, 6].flatMap(w => runs(e, D.filter(at => weekday(at) === w))) : [...new Set(D.map(weekday))].flatMap(w => runs(e, D.filter(at => weekday(at) === w)))).sort((a, b) => a[2] < b[2] ? -1 : 1);
for (const e of E) { splitDates(e); rows.push([e, occurrences(e, from, 60).sort()]); }
for (const [file, name, L] of [['events', 'Spontaneous St.', make(false)], ['weekend', 'Spontaneous St. weekends', make(true)]]) { writeFileSync(file + '.ics', feed(name, L, data)); console.log(file + '.ics', L.length, 'entries,', L.reduce((s, r) => s + r[4], 0), 'dates'); }
