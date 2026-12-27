// Kartoffel-Ernte: 60 Sekunden, 5x5 Felder, nur reife Kartoffeln anklicken.
import { texturen, KARTOFFEL, klotz, stelle, himmel, kacheln, vorlage, schwebetexte, schrift, kruemel } from './bilder.js';

const ZEIT = 60;
const N = 5;
const WERT = { normal: 10, gold: 50, gift: -20 };

function pflanze(g, f, mx, unten, s) {
  if (f.stufe === 1) { klotz(g, '#57ad3b', mx - 1, unten - 9, 2, 7); klotz(g, '#74c64e', mx - 5, unten - 11, 4, 3); klotz(g, '#74c64e', mx + 1, unten - 11, 4, 3); return; }
  if (f.stufe === 2) { g.drawImage(texturen.kraut, mx - 12, unten - 25, 24, 24); return; }
  g.drawImage(texturen.kraut, mx - 12, unten - 34, 24, 24);
  stelle(g, KARTOFFEL[f.art], mx, unten - 2, s);
}

export default {
  id: 'ernte',
  name: 'Kartoffel-Ernte',
  kurz: 'Nur die Reifen! Der Rest braucht noch Sonne.',
  anleitung: [
    '60 Sekunden: Klick nur auf reife Kartoffeln (+10).',
    'Gold bringt 50 und ist schnell weg. Unreif kostet 5, giftig grün 20.',
    'Treffer in Folge zählen bis zu fünffach. Tastatur: Pfeile und Leertaste.',
  ],
  sprueche: [[0, 'Die Kartoffeln lachen noch heute über dich.'], [400, 'Reicht für eine kleine Portion Pommes.'], [1800, 'Der Acker ist leer, der Topf ist voll!'], [4000, 'Bauernkönig! Bitte einmal krönen lassen.']],

  kachel(g, w, h) {
    himmel(g, w, h);
    kacheln(g, texturen.acker, 0, h - 32, w, 16);
    kacheln(g, texturen.erde, 0, h - 16, w, 16);
    [[-70, { stufe: 1 }], [-38, { stufe: 2 }], [0, { stufe: 3, art: 'normal' }], [42, { stufe: 3, art: 'gold' }], [82, { stufe: 3, art: 'gift' }]].forEach(([dx, f]) => pflanze(g, f, w / 2 + dx, h - 30, 2));
  },

  start({ breite, hoehe, punkte, zusatz, ton, ende }) {
    const F = Math.floor(Math.min(breite - 8, hoehe - 14) / N);
    const [ox, oy] = [Math.floor((breite - N * F) / 2), hoehe - N * F - 5];
    const felder = Array.from({ length: N * N }, (_, i) => ({ x: ox + (i % N) * F, y: oy + Math.floor(i / N) * F, stufe: 0, t: Math.random() * 2.2, art: 'normal' }));
    const grund = vorlage(breite, hoehe, (g) => {
      kacheln(g, texturen.gras, 0, 0, breite, 16);
      kacheln(g, texturen.erde, 0, 16, breite, hoehe);
      for (const f of felder) { g.drawImage(texturen.acker, f.x + 1, f.y + 1, F - 2, F - 2); klotz(g, '#3c2616', f.x + 5, f.y + F - 9, F - 10, 5); }
    });
    const [texte, krumen] = [schwebetexte(), kruemel()];
    let [zeit, serie, wahl] = [0, 0, -1];
    const faktor = () => Math.min(5, 1 + Math.floor(serie / 3));

    // Wartezeit bis zur nächsten Stufe; wird im Lauf der Runde kürzer.
    const dauer = (f) => {
      const tempo = 1 + (zeit / ZEIT) * 1.5;
      if (f.stufe === 0) return (0.6 + Math.random() * 2) / tempo;
      if (f.stufe < 3) return (1 + Math.random() * 0.8) / tempo;
      return { normal: 2.4, gold: 1.15, gift: 2.6 }[f.art] / Math.sqrt(tempo);
    };
    const leere = (f) => { f.stufe = 0; f.t = dauer(f); };

    function ernte(f) {
      if (!f || !f.stufe) return;
      const mx = f.x + F / 2;
      let wert = f.stufe < 3 ? -5 : WERT[f.art];
      if (wert > 0) { serie++; wert *= faktor(); ton(f.art === 'gold' ? 'gold' : 'plus'); krumen.neu(mx, f.y + F - 10, ['#6b4a30', '#8a6242'], 6); }
      else { serie = 0; ton('schlecht'); }
      punkte(wert);
      texte.neu(wert > 0 ? `+${wert}` : `${wert}`, mx, f.y + 14, wert < 0 ? '#ff7a6a' : f.art === 'gold' ? '#ffd84d' : '#ffffff');
      leere(f);
    }

    return {
      takt(dt) {
        zeit += dt;
        const rest = ZEIT - zeit;
        zusatz(`Zeit ${Math.max(0, Math.ceil(rest))}  Combo x${faktor()}`);
        if (rest <= 0) { ende('Feierabend!'); return; }
        for (const f of felder) {
          f.t -= dt;
          if (f.t > 0) continue;
          f.stufe = (f.stufe + 1) % 4;
          if (f.stufe === 3) { const z = Math.random(); f.art = z < 0.06 ? 'gold' : z < 0.24 ? 'gift' : 'normal'; }
          f.t = dauer(f);
        }
        texte.takt(dt); krumen.takt(dt);
      },
      zeichne(g) {
        g.drawImage(grund, 0, 0);
        felder.forEach((f, i) => {
          if (f.stufe) pflanze(g, f, f.x + F / 2, f.y + F - 5, 2);
          if (i === wahl) { g.strokeStyle = '#ffd84d'; g.lineWidth = 2; g.strokeRect(f.x + 2, f.y + 2, F - 4, F - 4); }
        });
        krumen.zeichne(g); texte.zeichne(g);
        if (faktor() > 1) schrift(g, `x${faktor()}`, breite - 6, 12, '#ffd84d', 12, 'right');
      },
      zeiger(art, x, y) {
        if (art !== 'druck') return;
        wahl = -1;
        ernte(felder.find((f) => x >= f.x && x < f.x + F && y >= f.y && y < f.y + F));
      },
      taste(code, an) {
        if (!an) return;
        if (wahl < 0) { wahl = 12; return; }
        if (code === 'Space' || code === 'Enter') ernte(felder[wahl]);
        const [dx, dy] = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[code] ?? [0, 0];
        wahl = ((Math.floor(wahl / N) + dy + N) % N) * N + (((wahl % N) + dx + N) % N);
      },
    };
  },
};
