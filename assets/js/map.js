import { shortDate, timeOf, DAY, weekday } from './time.js';
import { esc } from './card.js';
let map, layer, tiles, ready;
const load = () => ready ||= new Promise((ok, no) => { const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'assets/vendor/leaflet/leaflet.css'; document.head.append(c); const s = document.createElement('script'); s.src = 'assets/vendor/leaflet/leaflet.js'; s.onload = ok; s.onerror = no; document.head.append(s); });

/** One numbered pin per place; the number is how many of the listed events are there. */
export async function draw(main, bar, H, { P, open }) {
  await load();
  main.innerHTML = bar + '<div class="mapbox" id="map"></div>';
  const dark = document.documentElement.dataset.theme ? document.documentElement.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
  map = L.map('map', { scrollWheelZoom: true }).setView([32.0645, 34.777], 14);
  L.tileLayer(`https://{s}.basemaps.cartocdn.com/${dark ? 'dark_all' : 'rastertiles/voyager'}/{z}/{x}/{y}{r}.png`, { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>' }).addTo(map);
  const at = {}; for (const [e, t] of H) if (P[e.place].lat) (at[e.place] ||= []).push([e, t]);
  const pts = [];
  for (const [k, L1] of Object.entries(at)) {
    const p = P[k]; pts.push([p.lat, p.lon]);
    const el = document.createElement('div');
    el.innerHTML = `<h4>${esc(p.name)}</h4>` + L1.slice(0, 9).map(([e, t]) => `<button data-open="${e.id}"><b>${DAY[weekday(t)].slice(0, 3)} ${shortDate(t)} ${timeOf(t)}</b>${esc(e.title)}</button>`).join('') + (L1.length > 9 ? `<p>and ${L1.length - 9} more</p>` : '');
    el.addEventListener('click', ev => { const b = ev.target.closest('[data-open]'); if (b) open(b.dataset.open); });
    L.marker([p.lat, p.lon], { icon: L.divIcon({ className: 'pin', html: String(L1.length), iconSize: [32, 30], iconAnchor: [16, 15] }), title: p.name, alt: `${p.name}, ${L1.length} events` }).addTo(map).bindPopup(el, { maxWidth: 300 });
  }
  if (pts.length) map.fitBounds(pts, { padding: [40, 40], maxZoom: 16 });
}
