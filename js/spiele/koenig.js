// Vom Bauern zum Kartoffelkönig: Klickerspiel mit Upgrades, Rängen, Erfolgen und Spielstand.
import { el } from '../hilfen.js';
import { lies, merke, zahl } from './rahmen.js';
import { texturen, KARTOFFEL, KRONE, klotz, stelle, himmel, kacheln, vorlage, schwebetexte, schrift, kruemel } from './bilder.js';

const SPEICHER = 'kor-koenig';
const PAUSE_HOECHSTENS = 8 * 3600; // Sekunden
export const KAEUFE = [ // [id, Name, Grundpreis, Kartoffeln je Sekunde, Spruch]
  ['dorf', 'Dorfbewohner', 15, 0.2, 'Arbeitet für Suppe.'],
  ['feld', 'Feld', 100, 1, 'Riecht nach Zukunft.'],
  ['graben', 'Wassergraben', 900, 7, 'Nasse Füße, dicke Knollen.'],
  ['hof', 'Bauernhof', 9000, 45, 'Mit Hahn. Leider.'],
  ['fabrik', 'Pommesfabrik', 95000, 300, 'Außen Metall, innen Fett.'],
  ['schloss', 'Kartoffelschloss', 1200000, 2400, 'Zugbrücke aus Rösti.'],
];
const RAENGE = [ // [ab, Name, Himmel, Boden oben, Boden unten]
  [0, 'Knollenknecht', ['#5b8fd0', '#78a8dc', '#9cc4e6', '#c4def0'], 'erde', 'erde'],
  [500, 'Feldbauer', ['#4a9ad8', '#6cb4e4', '#94cdea', '#cfe8d0'], 'gras', 'erde'],
  [20000, 'Pommesritter', ['#6a3f7a', '#a0566e', '#d87c58', '#f4b060'], 'gras', 'erde'],
  [1000000, 'Knollengraf', ['#141634', '#1d2148', '#30305e', '#3e3a67'], 'ziegel', 'ziegel'],
  [50000000, 'Kartoffelkönig', ['#4a1030', '#7a1c3c', '#b0402c', '#f0a020'], 'bretter', 'ziegel'],
];
const summe = (s) => KAEUFE.reduce((n, [id]) => n + (s.hat[id] ?? 0), 0);
const ERFOLGE = [ // [id, Name, Bedingung]
  ['klick1', 'Erste Knolle: Sie hat gequiekt.', (s) => s.klicks >= 1],
  ['klick100', 'Fingerfutter: 100-mal geklickt.', (s) => s.klicks >= 100],
  ['klick2000', 'Sehnenscheide lässt grüßen: 2.000 Klicks.', (s) => s.klicks >= 2000],
  ['chef', 'Endlich Chef: dein erster Dorfbewohner.', (s) => s.hat.dorf >= 1],
  ['dorf25', 'Überbevölkerung: 25 Dorfbewohner, ein Klo.', (s) => s.hat.dorf >= 25],
  ['nass', 'Nasse Socken: 10 Wassergräben.', (s) => s.hat.graben >= 10],
  ['fett', 'Alles in Butter: die erste Pommesfabrik.', (s) => s.hat.fabrik >= 1],
  ['schloss', 'Eigenheim: ein Schloss aus Kartoffeln.', (s) => s.hat.schloss >= 1],
  ['alles', 'Sammelwut: 100 Anschaffungen.', (s) => summe(s) >= 100],
  ['krone', 'Majestät! Du bist Kartoffelkönig.', (s) => s.gesamt >= 50000000],
];
export const preis = ([, , grund], hat) => Math.ceil(grund * 1.15 ** hat);
export const proSekunde = (hat) => KAEUFE.reduce((n, [id, , , rate]) => n + rate * (hat[id] ?? 0), 0);
const rang = (gesamt) => RAENGE.filter(([ab]) => gesamt >= ab).length - 1;

function ladeStand() {
  const leer = { kartoffeln: 0, gesamt: 0, klicks: 0, hat: {}, erfolge: [], zuletzt: Date.now() };
  for (const [id] of KAEUFE) leer.hat[id] = 0;
  try {
    const s = JSON.parse(lies(SPEICHER));
    const gut = (n) => (Number.isFinite(n) && n >= 0 ? n : 0);
    if (s) {
      for (const f of ['kartoffeln', 'gesamt', 'klicks']) leer[f] = gut(s[f]);
      for (const [id] of KAEUFE) leer.hat[id] = Math.floor(gut(s.hat?.[id]));
      leer.erfolge = ERFOLGE.map(([id]) => id).filter((id) => s.erfolge?.includes(id));
      leer.zuletzt = Math.min(Date.now(), gut(s.zuletzt) || Date.now());
    }
  } catch { /* kaputter Spielstand: neu anfangen */ }
  return leer;
}

/** Kleine Bilder der Anschaffungen, Fuß bei (x, y). */
const HAEUSER = {
  dorf(g, x, y) { klotz(g, '#5a3a1a', x - 4, y - 5, 3, 5); klotz(g, '#5a3a1a', x + 1, y - 5, 3, 5); klotz(g, '#3f7a2c', x - 5, y - 13, 10, 8); klotz(g, '#e0a878', x - 4, y - 21, 8, 8); klotz(g, '#ffd84d', x - 6, y - 22, 12, 2); klotz(g, '#1b120b', x - 2, y - 18, 1, 2); klotz(g, '#1b120b', x + 1, y - 18, 1, 2); },
  feld(g, x, y) { g.drawImage(texturen.acker, x - 16, y - 4, 32, 8); for (let i = 0; i < 4; i++) { klotz(g, '#57ad3b', x - 13 + i * 8, y - 10, 2, 7); klotz(g, '#74c64e', x - 15 + i * 8, y - 12, 6, 3); } },
  graben(g, x, y) { klotz(g, '#5f5a58', x - 17, y - 4, 34, 8); klotz(g, '#2f6fd0', x - 15, y - 3, 30, 5); klotz(g, '#8fc0ff', x - 9, y - 2, 8, 1); klotz(g, '#8fc0ff', x + 4, y, 6, 1); },
  hof(g, x, y) { klotz(g, '#a8321e', x - 14, y - 17, 28, 17); klotz(g, '#5a2a1a', x - 17, y - 21, 34, 5); klotz(g, '#5a2a1a', x - 11, y - 25, 22, 4); klotz(g, '#f0e2ba', x - 5, y - 11, 10, 11); klotz(g, '#a8321e', x - 1, y - 11, 2, 11); },
  fabrik(g, x, y) { klotz(g, '#7f8081', x - 18, y - 18, 36, 18); klotz(g, '#5f6061', x - 14, y - 32, 6, 14); klotz(g, '#5f6061', x - 4, y - 28, 6, 10); klotz(g, '#ffd766', x + 6, y - 27, 3, 9); klotz(g, '#ffd766', x + 10, y - 29, 3, 11); klotz(g, '#ffd766', x + 14, y - 26, 3, 8); klotz(g, '#ffe98a', x - 13, y - 12, 6, 5); klotz(g, '#ffe98a', x - 3, y - 12, 6, 5); klotz(g, '#ffe98a', x + 7, y - 12, 6, 5); },
  schloss(g, x, y) { for (const [dx, h] of [[-20, 30], [12, 30], [-6, 42]]) { klotz(g, '#c98f49', x + dx, y - h, 12, h); klotz(g, '#e8c07f', x + dx, y - h - 4, 3, 4); klotz(g, '#e8c07f', x + dx + 9, y - h - 4, 3, 4); klotz(g, '#3b2712', x + dx + 4, y - h + 6, 4, 6); } klotz(g, '#b57c3a', x - 20, y - 18, 44, 18); klotz(g, '#3b2712', x - 4, y - 12, 8, 12); klotz(g, '#d41c1c', x + 1, y - 56, 9, 6); klotz(g, '#5a4428', x - 1, y - 56, 2, 12); },
};

function kulisse(w, h, stufe) {
  return vorlage(w, h, (g) => {
    const [, , farben, oben, unten] = RAENGE[stufe];
    himmel(g, w, h, farben, stufe === 3 ? 50 : 0);
    if (stufe < 3) { klotz(g, stufe === 2 ? '#ffe98a' : '#fff3b0', w - 46, 18, 22, 22); klotz(g, '#ffffff', 30, 28, 34, 8); klotz(g, '#ffffff', w * 0.55, 46, 26, 7); }
    if (stufe === 3) klotz(g, '#e6e8f5', w - 44, 18, 20, 20);
    if (stufe === 4) for (let i = 0; i < w; i += 40) { klotz(g, '#ffd84d', i + 8, 0, 14, 40); klotz(g, '#c08a1a', i + 8, 40, 14, 4); klotz(g, '#d41c1c', i + 12, 8, 6, 18); }
    kacheln(g, texturen[oben], 0, h - 64, w, 16);
    kacheln(g, texturen[unten], 0, h - 48, w, 48);
  });
}
function knolle(g, x, y, s, kroenung) {
  g.drawImage(KARTOFFEL.normal, x - 8 * s, y - 6.5 * s, 16 * s, 13 * s);
  if (kroenung) g.drawImage(KRONE, x - 5 * s * 0.9, y - 6.5 * s - 3.6 * s, 9 * s, 4.5 * s);
}

export default {
  id: 'koenig',
  name: 'Vom Bauern zum Kartoffelkönig',
  kurz: 'Klick dich hoch, vom Knecht bis zur Krone.',
  einheit: 'Kartoffeln',
  dauerhaft: true,
  scrollbar: true,
  anleitung: [
    'Klick auf die große Kartoffel und kauf dir fleißige Helfer.',
    'Sie ernten auch, wenn du weg bist: bis zu 8 Stunden lang.',
    'Dein Spielstand wird von allein gespeichert.',
  ],
  sprueche: [[0, 'Jeder König hat mal klein angefangen.'], [500, 'Der Acker kennt schon deinen Namen.'], [20000, 'Ritter der goldenen Fritte!'], [1000000, 'Von und zu Knolle, bitte.'], [50000000, 'Lang lebe der Kartoffelkönig!']],

  kachel(g, w, h) {
    g.drawImage(kulisse(w, h, 1), 0, 0);
    HAEUSER.hof(g, w * 0.17, h - 56); HAEUSER.dorf(g, w * 0.3, h - 52); HAEUSER.schloss(g, w * 0.83, h - 56);
    knolle(g, w / 2, h * 0.5, Math.min(6, h / 24), true);
  },

  start({ breite, hoehe, leiste, setze, zusatz, ton, sichereRekord, ende }) {
    let s = ladeStand();
    let kulisseNr = rang(s.gesamt);
    let bild = kulisse(breite, hoehe, kulisseNr);
    const [texte, krumen] = [schwebetexte(), kruemel()];
    const [mx, my, S] = [breite / 2, hoehe * 0.42, breite > 300 ? 7 : 6];
    let [druck, speicherIn, zeigeIn, meldungBis, uhr] = [0, 5, 0, 0, 0];
    let meldung = '';

    const melde = (text, sekunden = 4) => { meldung = text; meldungBis = uhr + sekunden; };
    const klickWert = () => 1 + Math.floor(proSekunde(s.hat) * 0.03);
    const speichere = () => { merke(SPEICHER, JSON.stringify(s)); sichereRekord(); };
    const bekomme = (n) => { s.kartoffeln += n; s.gesamt += n; };

    /** Rechnet nach der echten Uhr, also auch für Zeit im Hintergrund oder mit geschlossener Seite. */
    function hole() {
      const jetzt = Date.now();
      const weg = Math.max(0, (jetzt - s.zuletzt) / 1000);
      s.zuletzt = jetzt;
      const n = proSekunde(s.hat) * Math.min(PAUSE_HOECHSTENS, weg);
      bekomme(n);
      if (weg > 60 && n >= 1) melde(`Während du weg warst: +${zahl(n)}`, 7);
    }

    /* Laden unter dem Spielfeld */
    const reihen = KAEUFE.map((k) => {
      const [anzahl, kosten] = [el('b', {}), el('span', { class: 'kosten' })];
      const knopf = el('button', { class: 'kauf', type: 'button', klick: () => {
        const p = preis(k, s.hat[k[0]]);
        if (s.kartoffeln < p) return;
        s.kartoffeln -= p; s.hat[k[0]]++; ton('kauf'); frische(); speichere();
      } }, el('strong', {}, k[1], ' ', anzahl), kosten, el('small', {}, `+${zahl1(k[3])} je Sekunde. ${k[4]}`));
      return { k, knopf, anzahl, kosten };
    });
    const erfolgListe = el('ul', { class: 'erfolge' });
    const erfolgTitel = el('summary', {});
    leiste.append(
      el('div', { class: 'laden' }, ...reihen.map((r) => r.knopf)),
      el('details', { class: 'tafel' }, erfolgTitel, erfolgListe),
      el('p', { class: 'taten' },
        el('button', { class: 'knopf klein', type: 'button', klick: () => ende('Feierabend!', el('p', {}, `Rang: ${RAENGE[rang(s.gesamt)][1]}. Mit „Nochmal spielen“ geht es genau hier weiter.`)) }, 'Feierabend machen'),
        el('button', { class: 'knopf klein', type: 'button', klick: () => {
          if (!confirm('Wirklich ganz von vorn anfangen? Alle Kartoffeln, Käufe und Erfolge sind dann weg.')) return;
          merke(SPEICHER, ''); s = ladeStand(); frische(); melde('Alles auf Anfang. Mut hast du!');
        } }, 'Von vorn anfangen')));

    function zahl1(n) { return n < 10 ? n.toLocaleString('de-DE', { maximumFractionDigits: 1 }) : zahl(n); }
    function frische() {
      for (const { k, knopf, anzahl, kosten } of reihen) {
        const p = preis(k, s.hat[k[0]]);
        anzahl.textContent = s.hat[k[0]] ? `x${s.hat[k[0]]}` : '';
        kosten.textContent = `${zahl(p)} Kartoffeln`;
        knopf.setAttribute('aria-disabled', String(s.kartoffeln < p));
      }
      setze(s.gesamt);
      zusatz(`Rang: ${RAENGE[rang(s.gesamt)][1]}`);
    }
    function zeigeErfolge() {
      erfolgTitel.textContent = `Erfolge: ${s.erfolge.length} von ${ERFOLGE.length}`;
      erfolgListe.replaceChildren(...ERFOLGE.map(([id, name]) => el('li', { class: s.erfolge.includes(id) ? 'hat' : null }, s.erfolge.includes(id) ? name : '???')));
    }
    function pruefe() {
      for (const [id, name, erfuellt] of ERFOLGE) if (!s.erfolge.includes(id) && erfuellt(s)) { s.erfolge.push(id); melde(`Erfolg! ${name}`, 5); ton('rekord'); zeigeErfolge(); }
      if (s.erfolge.length && s.gesamt === 0) zeigeErfolge();
      const r = rang(s.gesamt);
      if (r !== kulisseNr) { if (r > kulisseNr) { melde(`Neuer Rang: ${RAENGE[r][1]}!`, 5); ton('tag'); } kulisseNr = r; bild = kulisse(breite, hoehe, r); }
    }
    function klicke(x, y) {
      const n = klickWert();
      bekomme(n); s.klicks++; druck = 0.1; ton('klopf');
      texte.neu(`+${zahl(n)}`, x + (Math.random() - 0.5) * 26, y - 14, '#ffffff');
      krumen.neu(x, y, ['#c98f49', '#e8c07f'], 3, 70);
    }

    hole(); frische(); zeigeErfolge();
    const beimGehen = () => { if (document.visibilityState === 'hidden') { hole(); speichere(); } };
    document.addEventListener('visibilitychange', beimGehen);
    window.addEventListener('pagehide', speichere);

    return {
      schluss() { hole(); setze(s.gesamt); speichere(); document.removeEventListener('visibilitychange', beimGehen); window.removeEventListener('pagehide', speichere); },
      takt(dt) {
        uhr += dt; druck -= dt; speicherIn -= dt; zeigeIn -= dt;
        hole();
        if (zeigeIn <= 0) { zeigeIn = 0.15; pruefe(); frische(); }
        if (speicherIn <= 0) { speicherIn = 5; speichere(); }
        texte.takt(dt); krumen.takt(dt);
      },
      zeichne(g) {
        g.drawImage(bild, 0, 0);
        const plaetze = breite > 300 ? { feld: [46, 36], graben: [58, 14], dorf: [80, 46], hof: [40, 62], fabrik: [breite - 104, 58], schloss: [breite - 42, 62] } : { feld: [28, 34], graben: [36, 14], dorf: [58, 54], hof: [26, 62], fabrik: [breite - 78, 30], schloss: [breite - 30, 62] };
        for (const [id] of KAEUFE.toReversed?.() ?? [...KAEUFE].reverse()) {
          if (!s.hat[id]) continue;
          const [x, v] = plaetze[id];
          HAEUSER[id](g, x, hoehe - v);
          schrift(g, `${s.hat[id]}`, x + 14, hoehe - v + 8, '#ffd84d', 8);
        }
        knolle(g, mx, my + 8, S * (druck > 0 ? 0.93 : 1 + Math.sin(uhr * 2) * 0.012), kulisseNr === 4);
        krumen.zeichne(g); texte.zeichne(g);
        schrift(g, `${zahl(s.kartoffeln)} Kartoffeln`, mx, hoehe - 24, '#ffffff', breite > 300 ? 13 : 11);
        schrift(g, `+${zahl1(proSekunde(s.hat))} je Sekunde`, mx, hoehe - 12, '#ffd84d', 9);
        if (uhr < meldungBis) {
          const zeilen = meldung.length * 5.8 > breite - 16 ? [meldung.slice(0, meldung.lastIndexOf(' ', meldung.length * 0.6)), meldung.slice(meldung.lastIndexOf(' ', meldung.length * 0.6) + 1)] : [meldung];
          klotz(g, 'rgba(0,0,0,.72)', 4, 4, breite - 8, 8 + zeilen.length * 12);
          zeilen.forEach((z, i) => schrift(g, z, mx, 16 + i * 12, '#ffd84d', 9));
        }
      },
      zeiger(art, x, y) { if (art === 'druck' && Math.abs(x - mx) < 8.5 * S && Math.abs(y - my - 8) < 8 * S) klicke(x, y); },
      taste(code, an) { if (an && (code === 'Space' || code === 'Enter')) klicke(mx, my); },
    };
  },
};
