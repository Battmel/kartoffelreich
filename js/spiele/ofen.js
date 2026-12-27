// Heiße Kartoffel: den Balken im perfekten Bereich stoppen.
import { texturen, faerbeKnolle, mische, klotz, stelle, kacheln, vorlage, schwebetexte, schrift, herzen } from './bilder.js';

const STUFEN = 30;
const fertige = {};
/** Kartoffel je nach Garzeit: gar läuft von 0 (roh) über 1 (perfekt) bis 2 (Kohle). */
function knolle(gar) {
  const i = Math.max(0, Math.min(STUFEN, Math.round((gar / 2) * STUFEN)));
  const t = (i / STUFEN) * 2;
  return fertige[i] ??= faerbeKnolle(t < 1 ? mische('#ead9a0', '#d98a2b', t) : mische('#d98a2b', '#241c1a', t - 1));
}
function ofen(g, mx, oben, gar, glut) {
  const [b, h] = [150, 112];
  const x = Math.round(mx - b / 2);
  kacheln(g, texturen.ziegel, x, oben, b - 6, h);
  klotz(g, '#2b2529', x + 14, oben + 14, b - 28 - 2, h - 30);
  klotz(g, mische('#3a120a', '#8a2a0c', glut), x + 18, oben + 18, b - 38, h - 38);
  for (let i = 0; i < 9; i++) {
    const hoch = 8 + ((i * 37 + Math.floor(glut * 40) * (i + 3)) % 13);
    klotz(g, '#e8641a', x + 22 + i * 12, oben + h - 20 - hoch, 9, hoch);
    klotz(g, '#ffd23e', x + 25 + i * 12, oben + h - 20 - hoch / 2, 4, hoch / 2);
  }
  klotz(g, '#5f5a5c', x + 18, oben + h - 32, b - 38, 3);
  stelle(g, knolle(gar), mx - 1, oben + h - 32, 4);
}

export default {
  id: 'ofen',
  name: 'Heiße Kartoffel',
  kurz: 'Roh ist doof, Kohle auch. Triff die Mitte!',
  anleitung: [
    'Der Zeiger läuft von roh bis Kohle. Stoppe ihn im goldenen Bereich.',
    'Genau in der Mitte: 100 Punkte. Perfekter Bereich: 50. Daneben: ein Leben weg.',
    'Klicken, tippen oder Leertaste. Es wird jede Runde schneller.',
  ],
  sprueche: [[0, 'Der Rauchmelder kennt dich jetzt beim Namen.'], [300, 'Außen knusprig, innen fragwürdig.'], [900, 'Goldbraun! Der Hofkoch wird nervös.'], [1800, 'Drei Sterne und eine Krone für die Küche.']],

  kachel(g, w, h) {
    kacheln(g, texturen.bretter, 0, 0, w, h);
    klotz(g, 'rgba(8,5,14,.45)', 0, 0, w, h);
    ofen(g, w / 2, Math.round(h / 2 - 52), 1, 0.6);
  },

  start({ breite, hoehe, punkte, zusatz, ton, ende }) {
    const grund = vorlage(breite, hoehe, (g) => { kacheln(g, texturen.bretter, 0, 0, breite, hoehe); klotz(g, 'rgba(8,5,14,.45)', 0, 0, breite, hoehe); });
    const texte = schwebetexte();
    const [bx, bb] = [16, breite - 32];
    const by = hoehe - 52;
    const oben = Math.round((by - 112) / 2);
    let [nr, leben, ort, mitte, weite, pause, zeit] = [0, 3, 0, 0, 0, 0, 0];
    let gestoppt = false;

    function neueRunde() {
      nr++;
      ort = 0;
      gestoppt = false;
      weite = Math.max(0.055, 0.24 * 0.93 ** (nr - 1));
      mitte = 0.5 + Math.random() * 0.28;
      zusatz(`Runde ${nr}`);
    }
    const tempo = () => Math.min(1.7, 0.34 * 1.075 ** (nr - 1));
    const kern = () => Math.max(0.007, weite * 0.13); // halbe Breite der goldenen Mitte

    function stoppe() {
      if (gestoppt) return;
      gestoppt = true;
      const weg = Math.abs(ort - mitte);
      const mx = breite / 2;
      if (weg <= kern()) { punkte(100); ton('gold'); texte.neu('Volltreffer! +100', mx, by - 12, '#ffd84d'); }
      else if (weg <= weite / 2) { punkte(50); ton('plus'); texte.neu('Knusprig! +50', mx, by - 12); }
      else { leben--; ton('schlecht'); texte.neu(ort < mitte ? 'Noch roh. Bäh!' : 'Kohle! Hust.', mx, by - 12, '#ff7a6a'); }
      pause = 0.95;
    }
    neueRunde();

    return {
      takt(dt) {
        zeit += dt;
        texte.takt(dt);
        if (gestoppt) {
          pause -= dt;
          if (pause <= 0) { if (leben <= 0) ende('Küche geschlossen!'); else neueRunde(); }
          return;
        }
        ort += tempo() * dt;
        if (ort >= 1) { ort = 1; stoppe(); }
      },
      zeichne(g) {
        g.drawImage(grund, 0, 0);
        const gar = ort < mitte ? ort / mitte : 1 + (ort - mitte) / (1 - mitte);
        ofen(g, breite / 2, oben, gar, 0.5 + Math.sin(zeit * 7) * 0.3);
        klotz(g, '#000000', bx - 3, by - 3, bb + 6, 24);
        for (let i = 0; i < bb; i += 4) {
          const p = i / bb;
          klotz(g, p < mitte ? mische('#ead9a0', '#b5702a', p / mitte) : mische('#8a4a1c', '#1b1514', (p - mitte) / (1 - mitte)), bx + i, by, Math.min(4, bb - i), 18);
        }
        const [px, pb] = [bx + (mitte - weite / 2) * bb, weite * bb];
        klotz(g, '#4f9a35', px, by, Math.round(pb), 18);
        klotz(g, '#ffd23e', bx + (mitte - kern()) * bb, by, Math.max(2, Math.round(kern() * 2 * bb)), 18);
        klotz(g, '#ffffff', bx + ort * bb - 2, by - 6, 4, 30);
        klotz(g, '#000000', bx + ort * bb - 3, by - 6, 1, 30); klotz(g, '#000000', bx + ort * bb + 2, by - 6, 1, 30);
        schrift(g, 'roh', bx, by + 36, '#ead9a0', 10, 'left');
        schrift(g, 'perfekt', bx + mitte * bb, by + 36, '#ffd84d');
        schrift(g, 'Kohle', bx + bb, by + 36, '#a59a96', 10, 'right');
        herzen(g, leben, 6, 5);
        texte.zeichne(g);
      },
      zeiger(art) { if (art === 'druck') stoppe(); },
      taste(code, an) { if (an && (code === 'Space' || code === 'Enter')) stoppe(); },
    };
  },
};
