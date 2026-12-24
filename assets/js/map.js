import { shortDate, timeOf, DAY, weekday } from './time.js';
import { esc } from './card.js';
let map, ready;
const dark = () => document.documentElement.dataset.theme ? document.documentElement.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
const load = () => ready ||= new Promise((ok, no) => { const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'assets/vendor/leaflet/leaflet.css'; document.head.append(c); const s = document.createElement('script'); s.src = 'assets/vendor/leaflet/leaflet.js'; s.onload = ok; s.onerror = no; document.head.append(s); });

/** One numbered pin per place; the number is how many of the listed events are there. */
export async function draw(main, bar, H, { P, open }) {
  await load();
  main.innerHTML = bar + `<div class="mapbox ${dark() ? 'night' : ''}" id="map"></div>`;
  map = L.map('map', { scrollWheelZoom: true }).setView([32.0645, 34.777], 14);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
  const at = {}; for (const [e, t] of H) if (P[e.place].lat) (at[e.place] ||= []).push([e, t]);
  const Q = Object.entries(at).map(([k, list]) => ({ p: P[k], list, ll: [P[k].lat, P[k].lon] })).sort((a, b) => b.list.length - a.list.length), layer = L.layerGroup().addTo(map);
  const popupOf = all => { const el = document.createElement('div');
    el.innerHTML = all.map(q => `<h4>${esc(q.p.name)}</h4>` + q.list.slice(0, 9).map(([e, t]) => `<button data-open="${e.id}"><b>${DAY[weekday(t)].slice(0, 3)} ${shortDate(t)} ${timeOf(t)}</b>${esc(e.title)}</button>`).join('') + (q.list.length > 9 ? `<p>and ${q.list.length - 9} more</p>` : '')).join('');
    el.addEventListener('click', ev => { const b = ev.target.closest('[data-open]'); if (b) open(b.dataset.open); }); return el; };
  /* Pins that would cover each other become one pin with their total; pressing it zooms in. */
  const paint = () => { layer.clearLayers(); const z = map.getZoom(), top = z >= map.getMaxZoom(), G = [];
    for (const q of Q) { const c = map.project(q.ll, z), g = G.find(g => Math.abs(g.c.x - c.x) < 34 && Math.abs(g.c.y - c.y) < 32); g ? g.all.push(q) : G.push({ c, all: [q] }); }
    for (const { all } of G) { const n = all.reduce((s, q) => s + q.list.length, 0), many = all.length > 1, name = many ? `${all.length} places` : all[0].p.name;
      const m = L.marker(all[0].ll, { icon: L.divIcon({ className: 'pin' + (many ? ' many' : ''), html: String(n), iconSize: [32, 30], iconAnchor: [16, 15] }), title: name, alt: `${name}, ${n} events` }).addTo(layer);
      if (!many || top) m.bindPopup(popupOf(all), { maxWidth: 300, maxHeight: 320 });
      else m.on('click', () => { const b = L.latLngBounds(all.map(q => q.ll)); map.setView(b.getCenter(), Math.max(z + 1, Math.min(map.getBoundsZoom(b, false, [90, 90]), map.getMaxZoom()))); }); } };
  /* Start where most places are; a few far ones may lie outside the first view. */
  const mid = i => Q.map(q => q.ll[i]).sort((a, b) => a - b)[Q.length >> 1], far = q => Math.hypot(q.ll[0] - mid(0), (q.ll[1] - mid(1)) * .85);
  if (Q.length) map.fitBounds([...Q].sort((a, b) => far(a) - far(b)).slice(0, Math.max(3, Math.ceil(Q.length * .8))).map(q => q.ll), { padding: [36, 36], maxZoom: 16 });
  paint(); map.on('zoomend', paint);
}
