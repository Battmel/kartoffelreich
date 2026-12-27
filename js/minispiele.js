// Übersicht der Minispiele. Neues Spiel: Datei in js/spiele/ anlegen, hier importieren und in SPIELE eintragen
// (dazu eine Zeile in der importmap von minispiele.html).
import { el } from './hilfen.js';
import { texturen } from './spiele/bilder.js';
import { oeffneSpiel, rekord, zahl } from './spiele/rahmen.js';
import { istEingerichtet, holeListe } from './bestenliste.js';
import ernte from './spiele/ernte.js';
import hau from './spiele/hau.js';
import ofen from './spiele/ofen.js';
import runner from './spiele/runner.js';
import pommes from './spiele/pommes.js';
import koenig from './spiele/koenig.js';
import turm from './spiele/turm.js';

const SPIELE = [ernte, hau, ofen, runner, pommes, koenig, turm];
const ZEITEN = [['tag', 'Heute'], ['woche', 'Diese Woche'], ['gesamt', 'Gesamt']];

const uebersicht = document.getElementById('uebersicht');
const ort = document.getElementById('spiel');
let raeumeAuf = null;

function baueKacheln() {
  document.getElementById('kacheln').replaceChildren(...SPIELE.map((s) => {
    const bild = el('canvas', { width: 600, height: 336, 'aria-hidden': 'true' });
    const g = bild.getContext('2d');
    g.scale(3, 3);
    g.imageSmoothingEnabled = false;
    s.kachel(g, 200, 112);
    const bester = rekord(s.id);
    return el('li', {}, el('a', { class: 'spielkachel', href: `#${s.id}` },
      bild, el('strong', {}, s.name), el('span', {}, s.kurz), el('em', {}, bester ? `Dein Rekord: ${zahl(bester)}` : 'Noch kein Rekord')));
  }));
}

/* ---------- Bestenliste ---------- */
let [listenSpiel, listenZeit] = [SPIELE[0].id, 'woche'];
async function zeigeListe() {
  // Im Spiel steht unter dem Feld nur die Liste dieses Spiels.
  const imSpiel = !ort.hidden;
  document.getElementById('liste-spiel').hidden = imSpiel;
  document.getElementById('liste-titel').textContent = imSpiel ? `Rangliste: ${SPIELE.find((s) => s.id === listenSpiel).name}` : 'Rangliste';
  const gruppe = (id, werte, wahl, setze) => document.getElementById(id).replaceChildren(...werte.map(([wert, name]) =>
    el('button', { type: 'button', 'aria-pressed': String(wert === wahl), klick: () => { setze(wert); zeigeListe(); } }, name)));
  gruppe('liste-spiel', SPIELE.map((s) => [s.id, s.name]), listenSpiel, (w) => { listenSpiel = w; });
  gruppe('liste-zeit', ZEITEN, listenZeit, (w) => { listenZeit = w; });
  const [liste, hinweis] = [document.getElementById('liste'), document.getElementById('liste-hinweis')];
  const gefragt = `${listenSpiel} ${listenZeit}`;
  const eigene = !(await istEingerichtet());
  if (!eigene) hinweis.textContent = 'Der Hofschreiber sucht die Rolle …';
  try {
    const eintraege = await holeListe(listenSpiel, listenZeit);
    if (gefragt !== `${listenSpiel} ${listenZeit}`) return;
    liste.replaceChildren(...eintraege.map((e) => el('li', {}, el('b', {}, `${e.platz}.`), el('span', {}, e.name), el('em', {}, zahl(e.punkte)))));
    hinweis.textContent = `${eintraege.length ? '' : 'Noch niemand hier. Der Thron ist frei! '}${eigene ? 'Diese Rangliste gilt nur für dieses Gerät.' : ''}`;
  } catch { liste.replaceChildren(); hinweis.textContent = 'Die Bestenliste schläft gerade. Schau später nochmal vorbei.'; }
}

function zeige() {
  raeumeAuf?.();
  raeumeAuf = null;
  const spiel = SPIELE.find((s) => `#${s.id}` === location.hash);
  uebersicht.hidden = Boolean(spiel);
  ort.hidden = !spiel;
  document.title = `${spiel ? spiel.name : 'Minispiele'} | Das Kartoffelreich`;
  if (spiel) { raeumeAuf = oeffneSpiel(spiel, ort); listenSpiel = spiel.id; window.scrollTo(0, 0); }
  else baueKacheln();
  zeigeListe();
}

document.documentElement.style.setProperty('--erde', `url(${texturen.erde.toDataURL()})`);
document.documentElement.style.setProperty('--gras', `url(${texturen.gras.toDataURL()})`);
await Promise.race([document.fonts?.load('12px Kartoffelpixel').catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
window.addEventListener('hashchange', zeige);
document.addEventListener('kor-eingetragen', zeigeListe);
zeige();
