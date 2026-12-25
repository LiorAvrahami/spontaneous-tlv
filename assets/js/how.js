/* Right click on a filter, or hold it on a touch screen, to choose how it is used: "or", "and" or "not". */
import { icon } from './icons.js';
import { esc } from './card.js';
import { HOW, TAG } from './tags.js';

const HOLD = 450;   // milliseconds; phones open their own menus after 500
let menu = null, chip = null, timer = 0, held = false, touch = false, x0 = 0, y0 = 0, was = 0;

export function closeHow(back) { if (!menu) return; menu.remove(); menu = null; if (back) chip.focus({ preventScroll: true }); }

/** `now(id)`: how a tag is used, or nothing. `count(id, how)`: how many events that would leave. `choose(id, how)`: use it like that; '' takes it off. */
export function listen({ now, count, choose }) {
  function open(from, at) {
    closeHow(); chip = from; const id = from.dataset.tag, T = TAG[id], used = now(id); if (!T) return;
    menu = document.createElement('div'); menu.className = 'how'; menu.dataset.id = id; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', `How to use “${T.name}”`);
    menu.innerHTML = `<p>${icon(T.icon)}${esc(T.name)}</p>${HOW.map(([h, word, full]) => `<button role="menuitemradio" aria-checked="${used === h}" data-use="${h}"><b>${word}</b><span>${full}</span><i>${count(id, h)}</i></button>`).join('')}${used ? `<button role="menuitem" data-use=""><b>${icon('x')}</b><span>Take off</span></button>` : ''}`;
    document.body.append(menu);
    const r = from.getBoundingClientRect(); was = r.top; const w = menu.offsetWidth, h = menu.offsetHeight, fit = (v, max) => Math.max(8, Math.min(v, max - 8));
    let left = at ? at[0] : r.left, top = at ? at[1] : touch ? r.top - h - 8 : r.bottom + 6;
    if (top + h > innerHeight - 8) top = (at ? at[1] : r.top - 6) - h; if (top < 8) top = r.bottom + 6;
    menu.style.left = fit(left, innerWidth - w) + 'px'; menu.style.top = fit(top, innerHeight - h) + 'px';
    (menu.querySelector('[aria-checked=true]') || menu.querySelector('button')).focus({ preventScroll: true });
  }
  const over = ev => ev.target.closest?.('[data-tag]');
  document.addEventListener('contextmenu', ev => {
    if (menu?.contains(ev.target)) return ev.preventDefault();
    const c = over(ev); if (!c) return closeHow(); ev.preventDefault(); clearTimeout(timer);
    if (held) return;   // holding it has opened the menu already
    held = touch; open(c, ev.button === 2 && !touch ? [ev.clientX, ev.clientY] : null);
  });
  document.addEventListener('pointerdown', ev => {
    clearTimeout(timer); held = false; touch = ev.pointerType === 'touch' || ev.pointerType === 'pen'; const c = touch && over(ev);
    if (c && !menu) { x0 = ev.clientX; y0 = ev.clientY; timer = setTimeout(() => { held = true; open(c); }, HOLD); }
  }, true);
  document.addEventListener('pointermove', ev => { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 10) clearTimeout(timer); }, { passive: true });
  for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => clearTimeout(timer));
  /* Letting go after holding must not press the filter, and a press beside the open menu only closes it. */
  document.addEventListener('click', ev => {
    if (!held && !menu) return; ev.preventDefault(); ev.stopImmediatePropagation(); if (held) { held = false; return; }
    const b = ev.target.closest('.how [data-use]'), id = menu.dataset.id; if (!b && menu.contains(ev.target)) return; closeHow(!!b); if (b) choose(id, b.dataset.use);
  }, true);
  document.addEventListener('keydown', ev => {
    if (!menu) return; const L = [...menu.querySelectorAll('button')], i = L.indexOf(document.activeElement), step = { ArrowDown: 1, ArrowUp: -1 }[ev.key];
    if (step) { ev.preventDefault(); L[(i + step + L.length) % L.length].focus(); } else if (ev.key === 'Escape' || ev.key === 'Tab') { ev.preventDefault(); ev.stopImmediatePropagation(); closeHow(true); }
  }, true);
  addEventListener('scroll', () => { if (menu && Math.abs(chip.getBoundingClientRect().top - was) > 24) closeHow(); }, { capture: true, passive: true }); addEventListener('resize', () => closeHow());   // the menu does not move along
}
