// Hau die Kartoffel: neun Löcher, ein Holzhammer, drei Leben.
import { texturen, KARTOFFEL, HELM, CREEPER, HAMMER, klotz, stelle, himmel, kacheln, vorlage, schwebetexte, kruemel, herzen } from './bilder.js';

function loch(g, x, y, vorn) {
  if (vorn) { klotz(g, '#7b5638', x - 24, y, 48, 5); klotz(g, '#5e4029', x - 22, y + 5, 44, 4); return; }
  klotz(g, '#5e4029', x - 24, y - 5, 48, 10);
  klotz(g, '#1c110a', x - 20, y - 4, 40, 8);
}
/** Der Creeper steckt bis zur Brust im Loch. */
function creeper(g, x, y, tief) {
  g.save();
  g.beginPath(); g.rect(x - 26, y - 60, 52, 61); g.clip();
  stelle(g, CREEPER, x, y + 13 + tief, 1);
  g.restore();
}
function hammer(g, x, y, schlag) {
  g.save();
  g.translate(x + 10, y + 12);
  g.rotate(schlag ? -0.75 : 0.35);
  g.drawImage(HAMMER, -14, -26, 32, 28);
  g.restore();
}

export default {
  id: 'hau',
  name: 'Hau die Kartoffel',
  kurz: 'Neun Löcher, ein Hammer, null Mitleid.',
  anleitung: [
    'Hau drauf, sobald eine Kartoffel auftaucht (+10). Mit Helm zweimal hauen (+30).',
    'Finger weg von Creepern! Jedes kostet eines von 3 Leben.',
    'Tastatur: Zahlen 1 bis 9.',
  ],
  sprueche: [[0, 'Der Hammer gehört am anderen Ende angefasst.'], [150, 'Die Kartoffeln haben jetzt leichte Kopfschmerzen.'], [500, 'Kartoffelbrei für das ganze Dorf!'], [1200, 'Hammermäßig. Im wahrsten Sinne.']],

  kachel(g, w, h) {
    himmel(g, w, h);
    kacheln(g, texturen.gras, 0, h - 48, w, 16);
    kacheln(g, texturen.erde, 0, h - 32, w, 32);
    const m = w / 2;
    for (const [x, b] of [[m - 58, KARTOFFEL.normal], [m, null], [m + 58, KARTOFFEL.normal]]) { loch(g, x, h - 24); if (b) stelle(g, b, x, h - 24, 2); else creeper(g, x, h - 24, 0); loch(g, x, h - 24, true); }
    stelle(g, HELM, m + 58, h - 38, 2);
    hammer(g, m - 48, h - 66, false);
  },

  start({ breite, hoehe, punkte, zusatz, ton, ende }) {
    const [dx, dy] = [breite / 3, (hoehe - 34) / 3];
    const loecher = Array.from({ length: 9 }, (_, i) => ({ x: Math.round(dx * ((i % 3) + 0.5)), y: Math.round(26 + dy * (Math.floor(i / 3) + 0.82)), art: null }));
    const grund = vorlage(breite, hoehe, (g) => {
      kacheln(g, texturen.gras, 0, 0, breite, 16);
      kacheln(g, texturen.erde, 0, 16, breite, hoehe);
      for (const l of loecher) loch(g, l.x, l.y);
    });
    const [texte, krumen] = [schwebetexte(), kruemel()];
    let [zeit, naechste, leben, schlag, wackeln] = [0, 0.7, 3, 0, 0];
    let zeigt = null; // Stelle des Hammers

    function haue(l) {
      schlag = 0.12;
      if (!l?.art || l.getroffen) { ton('klopf'); return; }
      if (l.art === 'knalli') {
        leben--; wackeln = 0.35; ton('bumm');
        krumen.neu(l.x, l.y - 14, ['#4fa336', '#ffb02e', '#efe6d2'], 18, 150, 4, 4);
        texte.neu('BUMM!', l.x, l.y - 34, '#ff7a6a');
        l.art = null;
        if (leben <= 0) ende('Bumm. Das war’s!');
        return;
      }
      if (l.helm) { l.helm = false; l.t = Math.min(l.t, 0.15 + (l.dauer - 0.15) * 0.3); ton('helm'); texte.neu('Klonk!', l.x, l.y - 36, '#dfe4ea'); krumen.neu(l.x, l.y - 28, ['#9aa0a8', '#dfe4ea'], 5); return; }
      const wert = l.warHelm ? 30 : 10;
      punkte(wert); ton('klopf'); ton('plus');
      texte.neu(`+${wert}`, l.x, l.y - 34, wert > 10 ? '#ffd84d' : '#ffffff');
      krumen.neu(l.x, l.y - 12, ['#c98f49', '#e8c07f'], 7);
      l.getroffen = true;
      l.t = l.dauer - 0.16;
    }

    return {
      takt(dt) {
        zeit += dt; schlag -= dt; wackeln -= dt; naechste -= dt;
        const tempo = 1 + zeit / 38; // wird ohne Ende schneller
        zusatz(`Tempo x${tempo.toFixed(1).replace('.', ',')}`);
        if (naechste <= 0) {
          naechste = (0.5 + Math.random() * 0.45) / tempo;
          const frei = loecher.filter((l) => !l.art);
          const l = frei[Math.floor(Math.random() * frei.length)];
          if (l) {
            const z = Math.random();
            const boes = Math.min(0.34, 0.17 + zeit * 0.002);
            const helm = z > 0.8;
            Object.assign(l, { art: z < boes ? 'knalli' : 'kartoffel', helm, warHelm: helm, getroffen: false, t: 0, dauer: 0.3 + (helm ? 1.9 : 1.35) / tempo ** 0.75 });
          }
        }
        for (const l of loecher) if (l.art) { l.t += dt; if (l.t >= l.dauer) l.art = null; }
        texte.takt(dt); krumen.takt(dt);
      },
      zeichne(g) {
        g.save();
        if (wackeln > 0) g.translate(Math.round(Math.sin(wackeln * 90) * 3), 0);
        g.drawImage(grund, 0, 0);
        for (const l of loecher) {
          if (l.art) {
            const auf = Math.max(0, Math.min(1, l.t / 0.14, (l.dauer - l.t) / 0.14));
            if (l.art === 'knalli') { creeper(g, l.x, l.y, 40 * (1 - auf)); loch(g, l.x, l.y, true); continue; }
            g.save();
            g.beginPath(); g.rect(l.x - 26, l.y - 60, 52, 61); g.clip();
            const unten = l.y + 2 + 36 * (1 - auf);
            stelle(g, KARTOFFEL.normal, l.x, unten, 2);
            if (l.helm) stelle(g, HELM, l.x, unten - 14, 2);
            g.restore();
          }
          loch(g, l.x, l.y, true);
        }
        g.restore();
        krumen.zeichne(g); texte.zeichne(g);
        herzen(g, leben, 5, 3);
        if (zeigt) hammer(g, zeigt[0], zeigt[1], schlag > 0);
      },
      zeiger(art, x, y) {
        zeigt = [x, y];
        if (art !== 'druck') return;
        haue(loecher.find((l) => Math.abs(l.x - x) < Math.min(32, dx / 2) && y > l.y - 40 && y < l.y + 14));
      },
      taste(code, an) {
        const n = Number(code.match(/^(Digit|Numpad)(\d)$/)?.[2]);
        if (!an || !n) return;
        // Auf dem Ziffernblock liegt die 7 oben links.
        const i = code.startsWith('Numpad') ? (2 - Math.floor((n - 1) / 3)) * 3 + ((n - 1) % 3) : n - 1;
        zeigt = [loecher[i].x, loecher[i].y - 16];
        haue(loecher[i]);
      },
    };
  },
};
