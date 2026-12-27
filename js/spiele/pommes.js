// Pommes-Ninja: fliegende Kartoffeln zerschneiden, TNT in Ruhe lassen.
import { texturen, KARTOFFEL, TNT, klotz, stelle, himmel, kacheln, vorlage, schwebetexte, kruemel, herzen } from './bilder.js';

const FRITTEN = ['#ffd766', '#f5bf3f', '#ffe9a0', '#e0a02c'];

function spur(g, punkte, jetzt) {
  for (let i = 1; i < punkte.length; i++) {
    const [a, b] = [punkte[i - 1], punkte[i]];
    if (b.neu) continue;
    const frisch = Math.max(0, 1 - (jetzt - b.t) / 0.22);
    const schritte = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3));
    for (let s = 0; s <= schritte; s++) {
      const [x, y] = [a.x + ((b.x - a.x) * s) / schritte, a.y + ((b.y - a.y) * s) / schritte];
      const d = Math.round(2 + frisch * 5);
      klotz(g, `rgba(255, 190, 60, ${frisch * 0.35})`, x - d, y - d, d * 2, d * 2);
      klotz(g, `rgba(255, 246, 200, ${frisch})`, x - d / 2, y - d / 2, d, d);
    }
  }
}

export default {
  id: 'pommes',
  name: 'Pommes-Ninja',
  kurz: 'Zieh durch! Aus Kartoffeln werden Pommes.',
  anleitung: [
    'Maus gedrückt halten oder mit dem Finger ziehen und Kartoffeln zerschneiden (+10, Gold +50).',
    'Mehrere mit einem Schnitt bringen einen Bonus.',
    'TNT berühren heißt: vorbei. Drei Kartoffeln fallen lassen auch.',
  ],
  sprueche: [[0, 'Das war eher Kartoffelsalat.'], [200, 'Eine kleine Portion, rot-weiß.'], [700, 'Die Fritteuse kommt nicht mehr hinterher!'], [1500, 'Großmeister der gelben Klinge.']],

  kachel(g, w, h) {
    himmel(g, w, h, ['#2a1626', '#43203a', '#6a3040', '#8a4a3c'], 24);
    kacheln(g, texturen.bretter, 0, h - 16, w, 16);
    g.drawImage(KARTOFFEL.normal, w * 0.2, h * 0.3, 40, 33);
    stelle(g, TNT, w * 0.8, h * 0.72, 1);
    for (let i = 0; i < 7; i++) klotz(g, FRITTEN[i % 4], w * 0.43 + i * 7, h * 0.35 + ((i * 17) % 26), 4, 20);
    spur(g, [{ x: w * 0.12, y: h * 0.7, t: 0 }, { x: w * 0.62, y: h * 0.18, t: 0 }], 0.05);
  },

  start({ breite, hoehe, punkte, zusatz, ton, ende }) {
    const grund = vorlage(breite, hoehe, (g) => { himmel(g, breite, hoehe, ['#2a1626', '#43203a', '#6a3040', '#8a4a3c'], 30); kacheln(g, texturen.bretter, 0, hoehe - 10, breite, 16); });
    const [texte, krumen] = [schwebetexte(), kruemel()];
    let [zeit, naechste, leben, geschnitten] = [0, 0.6, 3, 0];
    let dinge = [];
    let klinge = [];
    let haelt = false;
    let schnitt = { n: 0, bis: 0, x: 0, y: 0 };

    function wirf() {
      const g = 300;
      const stufe = Math.min(1, zeit / 70);
      const n = 1 + Math.floor(Math.random() * (1.6 + stufe * 3.2));
      for (let i = 0; i < n; i++) {
        const z = Math.random();
        const x = breite * (0.15 + Math.random() * 0.7);
        const hoch = hoehe * (0.62 + Math.random() * 0.3);
        dinge.push({
          art: z < 0.1 + stufe * 0.1 ? 'tnt' : z > 0.95 ? 'gold' : 'normal', x, y: hoehe + 20 + i * 14,
          vx: (breite / 2 - x) * (0.25 + Math.random() * 0.35), vy: -Math.sqrt(2 * g * hoch), g, w: Math.random() * 6, dw: (Math.random() - 0.5) * 7,
        });
      }
      naechste = 1.75 - stufe * 0.75 + Math.random() * 0.4;
    }
    function bonus() {
      if (schnitt.n > 1) { const b = schnitt.n * 10; punkte(b); ton('gold'); texte.neu(`${schnitt.n}er-Schnitt! +${b}`, schnitt.x, schnitt.y - 16, '#ffd84d'); }
      schnitt.n = 0;
    }
    function pruefe(a, b) {
      for (const d of dinge) {
        if (d.weg) continue;
        // Abstand der Kartoffelmitte zur Schnittlinie
        const [lx, ly] = [b.x - a.x, b.y - a.y];
        const t = Math.max(0, Math.min(1, ((d.x - a.x) * lx + (d.y - a.y) * ly) / (lx * lx + ly * ly || 1)));
        if (Math.hypot(a.x + lx * t - d.x, a.y + ly * t - d.y) > (d.art === 'tnt' ? 13 : 19)) continue;
        d.weg = true;
        if (d.art === 'tnt') { krumen.neu(d.x, d.y, ['#ff9d2e', '#ffe98a', '#c93a24'], 40, 220, 5, 5); ton('bumm'); ende('BUMM! Das war TNT.'); return; }
        const wert = d.art === 'gold' ? 50 : 10;
        punkte(wert); geschnitten++; ton(d.art === 'gold' ? 'gold' : 'schnitt');
        krumen.neu(d.x, d.y, d.art === 'gold' ? ['#fff3b0', '#ffd23e'] : FRITTEN, 9, 110, 4, 17);
        texte.neu(`+${wert}`, d.x, d.y - 8, d.art === 'gold' ? '#ffd84d' : '#ffffff');
        schnitt = { n: schnitt.n + 1, bis: zeit + 0.28, x: d.x, y: d.y };
      }
    }

    return {
      takt(dt) {
        zeit += dt; naechste -= dt;
        zusatz(`Geschnitten ${geschnitten}`);
        if (naechste <= 0) wirf();
        if (schnitt.n && zeit > schnitt.bis) bonus();
        for (const d of dinge) {
          d.vy += d.g * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.w += d.dw * dt;
          if (d.y > hoehe + 24 && d.vy > 0 && !d.weg) {
            d.weg = true;
            if (d.art === 'normal') { leben--; ton('schlecht'); texte.neu('Platsch!', Math.max(24, Math.min(breite - 24, d.x)), hoehe - 16, '#ff7a6a'); if (leben <= 0) { ende('Drei am Boden. Schade!'); return; } }
          }
        }
        dinge = dinge.filter((d) => !d.weg);
        klinge = klinge.filter((p) => zeit - p.t < 0.22);
        texte.takt(dt); krumen.takt(dt);
      },
      zeichne(g) {
        g.drawImage(grund, 0, 0);
        for (const d of dinge) {
          g.save(); g.translate(d.x, d.y); g.rotate(d.w); if (d.art === 'tnt') stelle(g, TNT, 0, 17, 0.95); else g.drawImage(KARTOFFEL[d.art], -17, -14, 34, 28); g.restore();
        }
        krumen.zeichne(g); spur(g, klinge, zeit); texte.zeichne(g);
        herzen(g, leben, 6, 6);
      },
      zeiger(art, x, y) {
        const p = { x, y, t: zeit, neu: art === 'druck' };
        if (art === 'los') { haelt = false; return; }
        if (art === 'druck') { haelt = true; klinge.push(p); pruefe(p, p); return; }
        if (!haelt) return;
        const a = klinge.at(-1) ?? p;
        klinge.push(p);
        pruefe(a, p);
      },
    };
  },
};
