import { mfBar } from './card.js';
export function draw(main, { C }) {
  const L = Object.entries(C.pages).filter(([, s]) => s.m + s.f >= 40).sort((a, b) => b[1].f / (b[1].m + b[1].f) - a[1].f / (a[1].m + a[1].f));
  main.innerHTML = `<div class="bar"><h1>Who likes each page</h1></div><div style="display:grid;gap:14px;max-width:720px">${L.map(([k, s]) => mfBar(s, '@' + k, `±${Math.round(s.se)}`)).join('')}</div>`;
}
