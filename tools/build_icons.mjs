// Builds assets/js/icons.js from Lucide's SVGs. Usage: node tools/build_icons.mjs path/to/lucide-static/icons
import { readFileSync, writeFileSync } from 'node:fs';
const dir = process.argv[2];
const names = `sprout store building-2 gift hand-heart banknote ticket ticket-check ticket-percent music mic-vocal guitar drum footprints party-popper dices puzzle palette scissors drama laugh clapperboard book-open-text pen-line presentation microscope dumbbell utensils wine flower-2 church tree-pine shopping-basket code trees languages camera
person-standing eye user-round users users-round ghost sofa phone-off sparkles rainbow
calendar-1 repeat calendar-range calendar-plus calendar-days calendar-check clock sunrise moon-star sun moon
map-pin map train-front navigation external-link share-2 bookmark bookmark-check eye-off x check chevron-down chevron-right chevron-left sliders-horizontal search shuffle download info triangle-alert heart venus-and-mars venus mars chart-scatter smile dog baby
cake contrast paw-print mountain circle-user-round image table-2 waypoints arrow-left-right user-round-search undo-2 rotate-ccw copy circle-check tags arrow-down-wide-narrow house scan-face flask-conical message-circle hand flame history star globe layout-list rows-3 circle-help venetian-mask heart-handshake telescope bike route send thumbs-up locate-fixed ban`.split(/\s+/);
const out = {};
for (const n of [...new Set(names)]) {
  try { const s = readFileSync(`${dir}/${n}.svg`, 'utf8'); out[n] = s.replace(/<!--.*?-->/gs, '').replace(/^[\s\S]*?<svg[\s\S]*?>/, '').replace('</svg>', '').replace(/\s*\n\s*/g, '').replace(/ \/>/g, '/>').trim(); }
  catch { console.error('missing', n); }
}
writeFileSync('assets/js/icons.js', `// Icons: Lucide (https://lucide.dev), ISC License. Built by tools/build_icons.mjs\nconst P = ${JSON.stringify(out, null, 0)};\nexport const icon = (name, cls = '') => \`<svg class="i \${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">\${P[name] || P['circle-help']}</svg>\`;\n`);
console.log(Object.keys(out).length, 'icons');
