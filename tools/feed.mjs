// Writes events.ics (everything) and weekend.ics (Fridays and Saturdays), which any calendar app can subscribe to.
// Run from the repo folder: node tools/feed.mjs   (tools/merge.py runs it by itself)
import { readFileSync, writeFileSync } from 'node:fs';
import { feed } from '../assets/js/calendar.js';
import { nowIL, addDays, occurrences, splitDates, weekday } from '../assets/js/time.js';
const read = f => JSON.parse(readFileSync(`data/${f}.json`)), P = read('places'), E = read('events'), data = { pages: read('pages'), crowd: read('crowd') }, from = addDays(nowIL(), -1).slice(0, 10) + 'T00:00', rows = [];
for (const e of E) { splitDates(e); for (const at of occurrences(e, from, 60)) rows.push([e, P[e.place], at]); }
rows.sort((a, b) => a[2] < b[2] ? -1 : 1);
for (const [file, name, L] of [['events', 'Spontaneous St.', rows], ['weekend', 'Spontaneous St. weekends', rows.filter(r => [5, 6].includes(weekday(r[2])))]]) { writeFileSync(file + '.ics', feed(name, L, data)); console.log(file + '.ics', L.length, 'entries'); }
