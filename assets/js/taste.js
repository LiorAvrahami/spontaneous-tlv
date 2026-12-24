/* "For you": counts which tags turn up among the events you liked and among those you hid. Nothing leaves this browser.
   Weights are natural logarithms: 0.7 doubles the odds. Everybody starts from what this list is for: small, social and not commercial. */
import { TAG } from './tags.js';
const START = { community: .9, indie: .2, commercial: -1.2, joinin: .5, cozy: .6, social: .5, solo: .4, weird: .4, small: .3, medium: .2, big: -.5, course: -.6, fri: .4, sat: .4, early: .3 };
const CALM = 4;   // a tag needs a few events before it counts: the lists behave as if they already held this many average events
let learned = {}; export let liked = 0, hid = 0;
/** Each argument is a list of events, every event given as its list of tags. */
export function learn(all, yes, no) {
  const count = L => { const o = {}; for (const T of L) for (const t of T) o[t] = (o[t] || 0) + 1; return o; }, base = count(all), up = count(yes), down = count(no);
  learned = {}; liked = yes.length; hid = no.length;
  for (const t in base) { const b = base[t] / all.length, more = (o, n) => Math.log(((o[t] || 0) + CALM * b) / ((n + CALM) * b)); learned[t] = more(up, yes.length) - more(down, no.length); }
}
/** How well an event with these tags fits. Tags overlap (a jam is music, joining in and cozy), so what was learned counts half. */
export const score = T => T.reduce((s, t) => s + (START[t] || 0) + (learned[t] || 0) / 2, 0);
/** The tags that lift this event most, for "because": what it is and its vibe before price or crowd. */
const weight = t => learned[t] + (['do', 'vibe'].includes(TAG[t]?.group) ? 1 : 0);
export const why = T => T.filter(t => TAG[t] && learned[t] > .3).sort((a, b) => weight(b) - weight(a)).slice(0, 3);
