/* "Was it true?": after an event you tap what you saw. The answer goes, without a name, to a private form, and later corrects the app's guesses. */
import { icon } from './icons.js';
import { esc } from './card.js';
import { mine, keep } from './store.js';
const FORM = { url: 'https://docs.google.com/forms/d/e/1FAIpQLSdREsjQv7EQSiQLofBCyfbsreegXpx95Et9tqXqwjRN_Mwp_A/formResponse', entry: 'entry.1130463708' };
const PEOPLE = ['Under 10', '10 to 25', '25 to 50', '50 to 100', 'Over 100'], AGE = ['Under 25', '25 to 30', '30 to 35', '35 to 45', 'Over 45'], AGAIN = ['Yes', 'No'];
const pick = (name, title, L) => `<fieldset><legend>${title}</legend><div class="picks">${L.map((t, i) => `<label><input type="radio" name="${name}" value="${i}"><span>${t}</span></label>`).join('')}</div></fieldset>`;

export const askHtml = (e, at, day) => `<form class="ask" data-id="${e.id}" data-at="${at}"><p><b>${esc(e.title)}</b>, ${esc(day)}</p>
  ${pick('people', 'How many people came?', PEOPLE)}
  <fieldset class="mw"><legend>Men and women</legend><div class="mwrow"><output>?</output><input type="range" name="men" min="0" max="100" step="5" value="50" aria-label="Percent men"><output>?</output></div><p class="note">Drag the line: men on the left, women on the right.</p></fieldset>
  ${pick('age', 'Average age', AGE)}${pick('again', 'Would you go again?', AGAIN)}
  <button class="btn primary" type="submit">${icon('send')}Send</button><p class="note">Sent without your name. Skip what you don't know.</p></form>`;

/** One line per answer: event|start|people|men %|age|again|what the app guessed|random device number. */
export function answer(form, guess) {
  const v = n => form.querySelector(`[name=${n}]:checked`)?.value ?? '', men = form.querySelector('[name=men]'), r = { people: v('people'), men: men.dataset.set ? men.value : '', age: v('age'), again: v('again') };
  if (!Object.values(r).some(x => x !== '')) return null;
  const { id, at } = form.dataset; mine.rated[`${id}|${at}`] = r;
  mine.device ||= Math.random().toString(36).slice(2, 8); mine.unsent.push([id, at, r.people === '' ? '' : PEOPLE[r.people], r.men, r.age === '' ? '' : AGE[r.age], r.again === '' ? '' : AGAIN[r.again], guess ? `${Math.round(guess.m)}±${Math.round(guess.se)}` : '', mine.device].join('|')); keep(); flush(); return r;
}
/** Sends what is waiting. An answer given without a connection goes out the next time the app opens. */
export async function flush() {
  while (FORM.url && mine.unsent.length) { try { await fetch(FORM.url, { method: 'POST', mode: 'no-cors', body: new URLSearchParams({ [FORM.entry]: mine.unsent[0] }) }); } catch { return; } mine.unsent.shift(); keep(); }
}
