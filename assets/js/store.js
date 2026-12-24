// Saved, hidden, planned and last visit stay in this browser only.
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
export const saved = new Set(read('saved', [])), hidden = new Set(read('hidden', []));
export const toggle = (set, key, id) => { set.has(id) ? set.delete(id) : set.add(id); write(key, [...set]); return set.has(id); };
export const clear = (set, key) => { set.clear(); write(key, []); };
const visit = read('visit', null);
export const lastVisit = visit?.prev && Date.now() - visit.at < 6 * 36e5 ? visit.prev : visit?.at ? new Date(visit.at).toISOString().slice(0, 10) : null;
write('visit', { at: visit && Date.now() - visit.at < 6 * 36e5 ? visit.at : Date.now(), prev: lastVisit });
/** plan: {event id: the date you saved or put in your calendar}; rated: what you answered after an event; skip: events you were not at. */
export const mine = { plan: {}, rated: {}, skip: [], unsent: [], device: '', ...read('mine', {}) };
export const keep = () => write('mine', mine);
export const recall = read, note = write;
