// Event times are Israel local time, written "YYYY-MM-DDTHH:MM". They sort and compare as plain strings.
const TZ = 'Asia/Jerusalem';
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const parts = ms => Object.fromEntries(fmt.formatToParts(new Date(ms)).map(x => [x.type, x.value]));
const ms = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), +s.slice(11, 13) || 0, +s.slice(14, 16) || 0);
const str = t => new Date(t).toISOString().slice(0, 16);

export const nowIL = () => { const p = parts(Date.now()); return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`; };
export const dayOf = s => s.slice(0, 10);
export const timeOf = s => s.slice(11, 16);
export const addDays = (s, n) => str(ms(s) + n * 864e5).slice(0, s.length);
export const addMinutes = (s, n) => str(ms(s) + n * 6e4);
export const minutesBetween = (a, b) => (ms(b) - ms(a)) / 6e4;
export const weekday = s => new Date(ms(s.slice(0, 10) + 'T12:00')).getUTCDay();

/** Israel local string -> real UTC milliseconds, daylight saving included. */
export function toUTC(s) {
  const wall = ms(s);
  const offset = t => { const p = parts(t); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Math.floor(t / 6e4) * 6e4; };
  return wall - offset(wall - offset(wall));
}

export const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const DAY_HE = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
export const DAY_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const shortDate = s => `${+s.slice(8, 10)}.${+s.slice(5, 7)}`;
export const longDate = s => `${DAY[weekday(s)]} ${+s.slice(8, 10)} ${MONTH[+s.slice(5, 7) - 1]}`;

const nthOf = s => Math.ceil(+s.slice(8, 10) / 7);
function nthWeekday(year, month, wd, n) { // month 1-12
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  return `${year}-${String(month).padStart(2, '0')}-${String(1 + ((wd - first + 7) % 7) + (n - 1) * 7).padStart(2, '0')}`;
}

/** End of the showing that starts at `at`. A date may carry its own end: "start/end". */
export const endOf = (e, at) => e.ends?.[at] || addMinutes(at, duration(e));

/** Every start time of an event from `from` (a local string) to `days` days later. */
export function occurrences(e, from, days = 60) {
  const end = addDays(from.slice(0, 10), days) + 'T23:59', out = [];
  const push = s => { if (endOf(e, s) > from && s <= end && !(e.skip || []).includes(s.slice(0, 10)) && (!e.until || s.slice(0, 10) <= e.until)) out.push(s); };
  if (e.dates) e.dates.forEach(push);
  else if (e.repeat === 'weekly' || e.repeat === 'biweekly') { const step = e.repeat === 'weekly' ? 7 : 14; for (let s = e.start; s <= end; s = addDays(s, step)) push(s); }
  else if (e.repeat === 'monthly') { const wd = weekday(e.start), n = nthOf(e.start); let y = +e.start.slice(0, 4), m = +e.start.slice(5, 7); for (let k = 0; k < 14; k++) { push(nthWeekday(y, m, wd, n) + e.start.slice(10)); if (++m > 12) { m = 1; y++; } } }
  else push(e.start);
  return out;
}
/** Splits "start/end" dates once, after loading. */
export function splitDates(e) { if (e.dates) { e.ends = {}; e.dates = e.dates.map(d => { const [a, b] = d.split('/'); if (b) e.ends[a] = b; return a; }); } return e; }
export const duration = e => e.end ? Math.max(15, minutesBetween(e.start, e.end)) : 120;
