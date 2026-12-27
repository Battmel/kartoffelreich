// Bewertungsseite: Sterne, Name und ein kurzer Text. Gespeichert wird in derselben Datenbank wie die Rangliste.
import { el, svg, vorZeit } from './hilfen.js';
import { ladeTexturen } from './welt.js';
import { rufe, istEingerichtet } from './bestenliste.js';

const STERN = ['.....#.....', '....###....', '....###....', '###########', '.#########.', '..#######..', '..#######..', '.####.####.', '.##.....##.'];
const WORTE = ['Rohe Kartoffel', 'Etwas mehlig', 'Solide Beilage', 'Richtig lecker', 'Königlich!'];
const feld = (id) => document.getElementById(id);

const stern = (voll = true) => svg('svg', { viewBox: '0 0 11 9', class: voll ? 'stern voll' : 'stern', 'aria-hidden': 'true' },
  svg('path', { d: STERN.flatMap((z, y) => [...z].map((p, x) => (p === '#' ? `M${x} ${y}h1v1h-1z` : ''))).join('') }));
const sterne = (n) => el('span', { class: 'sterne', role: 'img', 'aria-label': `${n} von 5 Sternen` }, ...[1, 2, 3, 4, 5].map((i) => stern(i <= n)));

feld('sterne-wahl').append(...WORTE.map((wort, i) => el('label', { title: wort },
  el('input', { type: 'radio', name: 'sterne', value: i + 1, required: true, 'aria-label': `${i + 1} ${i ? 'Sterne' : 'Stern'}: ${wort}` }), stern())));

async function zeige() {
  const hinweis = feld('stimmen-hinweis');
  try {
    const { anzahl, schnitt, verteilung, liste } = await rufe('kor_bewertungen');
    hinweis.textContent = anzahl ? '' : 'Noch keine Bewertung. Mach du den Anfang!';
    feld('schnitt').replaceChildren(...(anzahl ? [
      el('p', { class: 'note' }, el('strong', {}, Number(schnitt).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })), sterne(Math.round(schnitt)), `${anzahl} ${anzahl === 1 ? 'Bewertung' : 'Bewertungen'}`),
      el('ul', { class: 'verteilung' }, ...[5, 4, 3, 2, 1].map((n) => el('li', {}, `${n}`, el('meter', { min: 0, max: anzahl, value: verteilung[n] ?? 0, 'aria-label': `${n} Sterne` }), `${verteilung[n] ?? 0}`))),
    ] : []));
    feld('stimmen').replaceChildren(...liste.map((b) => el('li', {},
      el('p', { class: 'wer' }, el('strong', {}, b.name), sterne(b.sterne), el('span', {}, vorZeit(Date.now() - new Date(b.zeit)))), b.text && el('p', {}, b.text))));
  } catch { hinweis.textContent = 'Die Bewertungen lassen sich gerade nicht laden. Schau später nochmal vorbei.'; }
}

feld('formular').addEventListener('submit', async (e) => {
  e.preventDefault();
  const [knopf, meldung] = [feld('absenden'), feld('meldung')];
  knopf.disabled = true;
  meldung.textContent = 'Der Bote reitet los …';
  try {
    const r = await rufe('kor_bewerten', { p_name: feld('name').value, p_sterne: Number(e.target.elements.sterne.value), p_text: feld('text').value });
    meldung.textContent = r.ok ? 'Danke! Deine Bewertung ist da.' : r.grund;
    if (r.ok) { e.target.reset(); zeige(); }
  } catch { meldung.textContent = 'Das hat nicht geklappt. Versuch es gleich nochmal.'; }
  knopf.disabled = false;
});

const { erde, gras } = ladeTexturen();
document.documentElement.style.setProperty('--erde', `url(${erde.toDataURL()})`);
document.documentElement.style.setProperty('--gras', `url(${gras.toDataURL()})`);

if (await istEingerichtet()) zeige();
else {
  feld('absenden').disabled = true;
  feld('meldung').textContent = 'Bewertungen sind noch nicht freigeschaltet.';
  feld('stimmen-hinweis').replaceChildren('Hier stehen bald eure Bewertungen. Bis dahin: ', el('a', { href: 'https://discord.com/invite/fwfsAfuX9q', target: '_blank', rel: 'noopener' }, 'Sag es uns auf Discord'), '.');
}
