// Kartoffel-Runner: endlos laufen, springen, ducken, Münzen sammeln.
import { skinFigur, texturen, KARTOFFEL, KRONE, MUENZE, SCHWEIN, FLEDERMAUS, ZAUN, SCHILD, MAGNET, klotz, stelle, himmel, kacheln, vorlage, schwebetexte, kruemel, schrift } from './bilder.js';

// Der Läufer ist ein normaler 64x64-Skin und lässt sich durch Austauschen der Datei ändern.
const LAEUFER = await skinFigur(new URL('../../assets/skins/kartoffel-laeufer.png?v=10', import.meta.url).href, 37);
const BODEN = 40;
const METER = 16; // Pixel je Meter
const WELTEN = [
  { name: 'Feld', oben: 'gras', unten: 'erde', male(g, w, h) { himmel(g, w, h, ['#5b8fd0', '#78a8dc', '#9cc4e6', '#c4def0'], 0); for (let i = 0; i < 5; i++) klotz(g, '#ffffff', (i * 97) % w, 18 + ((i * 29) % 50), 34, 8); } },
  { name: 'Höhle', oben: 'stein', unten: 'schiefer', male(g, w, h) { kacheln(g, texturen.schiefer, 0, 0, w, h); klotz(g, 'rgba(8,5,14,.68)', 0, 0, w, h); for (let i = 0; i < w; i += 26) klotz(g, '#38383d', i, 0, 10, 8 + ((i * 7) % 26)); } },
  { name: 'Unterwelt', oben: 'unterwelt', unten: 'unterwelt', male(g, w, h) { himmel(g, w, h, ['#2a0a0c', '#40100f', '#5c1a10', '#7c2a12'], 0); for (let i = 0; i < w; i += 34) klotz(g, '#1e0809', i, 0, 16, 14 + ((i * 11) % 40)); } },
];

function held(g, x, y, schritt, geduckt, inDerLuft) {
  if (LAEUFER) {
    const bild = geduckt ? LAEUFER.kriech[Math.floor(schritt * 0.7) % 2] : inDerLuft ? LAEUFER.sprung : LAEUFER.lauf[Math.floor(schritt * 1.2) % 6];
    stelle(g, bild, x, y + 1);
    return;
  }
  // Ersatz, falls der Skin nicht lädt
  const [b, h] = geduckt ? [34, 15] : [28, 23];
  const wipp = inDerLuft ? 0 : Math.floor(schritt) % 2;
  const beine = geduckt ? 3 : 6;
  klotz(g, '#5a3a1a', x - 7 + (wipp ? 3 : 0), y - beine, 4, beine);
  klotz(g, '#5a3a1a', x + 4 - (wipp ? 3 : 0), y - beine, 4, beine);
  g.drawImage(KARTOFFEL.normal, Math.round(x - b / 2), Math.round(y - beine - h + 2 - wipp), b, h);
  g.drawImage(KRONE, Math.round(x - 9), Math.round(y - beine - h - 5 - wipp), 18, 9);
}

export default {
  id: 'runner',
  name: 'Kartoffel-Runner',
  kurz: 'Lauf, kleine Majestät! Die Schweine haben Hunger.',
  anleitung: [
    'Springen: Leertaste, Pfeil hoch oder Tippen. Ducken: Pfeil runter oder nach unten wischen.',
    'Spring über Lava, Zäune und Schweine. Duck dich unter Fledermäusen.',
    'Punkte sind Meter plus Münzen. Der Schild rettet dich einmal, der Magnet zieht Münzen an.',
  ],
  sprueche: [[0, 'Selbst Kartoffelpüree kommt weiter.'], [150, 'Nicht schlecht für jemanden ohne Knie.'], [500, 'Die Schweine geben auf und bestellen Pizza.'], [1200, 'Majestät, der Marathon ist vorbei. Schon lange.']],

  kachel(g, w, h) {
    WELTEN[0].male(g, w, h);
    kacheln(g, texturen.gras, 0, h - 32, w, 16); kacheln(g, texturen.erde, 0, h - 16, w, 16);
    held(g, w * 0.3, h - 32, 0, false, true);
    stelle(g, ZAUN, w * 0.55, h - 32, 1.5);
    stelle(g, SCHWEIN[0], w * 0.8, h - 31);
    for (let i = 0; i < 3; i++) stelle(g, MUENZE, w * 0.45 + i * 18, h - 62 - (i % 2) * 6, 1.5);
  },

  start({ breite, hoehe, setze, zusatz, ton, ende }) {
    const boden = hoehe - BODEN;
    const px = Math.round(breite * 0.22);
    const kulissen = WELTEN.map((w) => vorlage(breite, hoehe, w.male));
    const [texte, krumen] = [schwebetexte(), kruemel()];
    let [weg, zeit, muenzen, y, vy, schild, magnet, schutz, naechstes, naechsteHilfe, schritt, duckZeit] = [0, 0, 0, boden, 0, false, 0, 0, 60, 1500, 0, 0];
    let duckt = false;
    let tipp = null; // begonnene Berührung
    let welt = 0;
    let banner = 2;
    let dinge = []; // Hindernisse, Münzen, Hilfen; x zählt in der Welt

    const amBoden = () => y >= boden;
    const ueberGrube = () => dinge.some((d) => d.art === 'lava' && weg + px > d.x + 3 && weg + px < d.x + d.b - 3);
    const springe = () => { if (amBoden() && !duckt) { vy = -345; y -= 1; ton('huepf'); } };
    const ducke = (an) => { duckt = an; if (an && !amBoden()) vy = Math.max(vy, 420); };

    function pflanze(tempo) {
      const x = weg + breite + 30;
      const z = Math.random();
      const spaet = Math.min(1, zeit / 40);
      const reihe = (vonX, hoch, n, bogen) => { for (let i = 0; i < n; i++) dinge.push({ art: 'muenze', x: vonX + i * 18, y: boden - hoch - (bogen ? Math.sin((i / (n - 1)) * Math.PI) * 30 : 0), b: 12 }); };
      if (z < 0.26) { const b = 34 + Math.random() * 14 + spaet * 26; dinge.push({ art: 'lava', x, b }); reihe(x + b / 2 - 36, 34, 5, true); }
      else if (z < 0.5) { dinge.push({ art: 'zaun', x, b: 18, h: 21 }); if (Math.random() < 0.6) reihe(x - 27, 32, 5, true); }
      else if (z < 0.74) dinge.push({ art: 'schwein', x: x + 30, b: 30, h: 15, v: 28 + spaet * 20 });
      else if (zeit > 6) { dinge.push({ art: 'fledermaus', x: x + 20, b: 26, y: boden - 34, h: 13, v: 24 }); reihe(x - 20, 10, 4); }
      else reihe(x, 14, 6);
      const luecke = tempo * (0.95 + Math.random() * 0.7) + 40;
      if (Math.random() < 0.35) reihe(x + luecke * 0.45, 14, 4);
      if (weg > naechsteHilfe) { dinge.push({ art: Math.random() < 0.5 ? 'schild' : 'magnet', x: x + luecke * 0.55, y: boden - 46, b: 18 }); naechsteHilfe = weg + 3200 + Math.random() * 2200; }
      naechstes = weg + luecke;
    }

    function treffer(titel) {
      if (schutz > 0) return;
      if (schild) { schild = false; schutz = 1.4; vy = -345; y = Math.min(y, boden - 1); ton('helm'); texte.neu('Schild weg!', px, y - 40, '#9ab8ff'); return; }
      ton('schlecht');
      ende(titel);
    }

    return {
      stand: () => ({ weg, px, y, boden, dinge, zeit }), // für Tests
      takt(dt) {
        zeit += dt; banner -= dt; schutz -= dt; magnet -= dt; duckZeit -= dt;
        const tempo = Math.min(290, 125 + zeit * 1.7);
        weg += tempo * dt;
        schritt += tempo * dt * 0.09;
        if (tipp && !tipp.fertig && performance.now() - tipp.seit > 80) { tipp.fertig = true; springe(); }
        if (duckt && !tipp && duckZeit <= 0 && duckZeit > -9) ducke(false);

        const meter = weg / METER;
        const neueWelt = Math.floor(meter / 250) % 3;
        if (neueWelt !== welt) { welt = neueWelt; banner = 2; ton('tag'); }
        setze(Math.floor(meter) + muenzen);
        zusatz(`${Math.floor(meter)} m  Münzen ${muenzen}`);

        // Springen und fallen; über einer Grube fehlt der Boden.
        const grube = ueberGrube() && schutz <= 0;
        if (y < boden || vy < 0 || grube) {
          vy += 1080 * dt; y += vy * dt;
          if (y >= boden && !grube && y < boden + 9) { y = boden; vy = 0; }
          if (y > boden + 9) { treffer('In die Lava geplumpst!'); if (schutz <= 0) return; }
        }

        if (weg > naechstes) pflanze(tempo);
        const hoch = duckt ? 17 : 27;
        for (const d of dinge) {
          if (d.v) d.x -= d.v * dt;
          const sx = d.x - weg;
          if (d.art === 'lava') continue;
          if (d.art === 'muenze' || d.art === 'schild' || d.art === 'magnet') {
            const [ax, ay] = [px - sx, y - 14 - d.y];
            const nah = Math.hypot(ax, ay);
            if (magnet > 0 && d.art === 'muenze' && nah < 95) { d.x += (ax / nah) * 330 * dt + tempo * dt * 0.8; d.y += (ay / nah) * 330 * dt; }
            if (Math.abs(ax) < 18 && Math.abs(ay) < 20) {
              d.weg = true;
              if (d.art === 'muenze') { muenzen++; ton('muenze'); }
              else { ton('gold'); if (d.art === 'schild') schild = true; else magnet = 9; texte.neu(d.art === 'schild' ? 'Schild!' : 'Magnet!', px, y - 40, '#ffd84d'); }
            }
            continue;
          }
          const unten = d.art === 'fledermaus' ? d.y + d.h : boden;
          if (Math.abs(sx - px) < d.b / 2 + 7 && y - hoch < unten && y > unten - d.h + 2) {
            treffer({ zaun: 'Voll gegen den Zaun!', schwein: 'Vom Schwein gefressen!', fledermaus: 'Fledermaus im Gesicht!' }[d.art]);
            if (schutz <= 0) return;
          }
        }
        dinge = dinge.filter((d) => !d.weg && d.x + d.b > weg - 40);
        texte.takt(dt); krumen.takt(dt);
      },
      zeichne(g) {
        const w = WELTEN[welt];
        g.drawImage(kulissen[welt], 0, 0);
        for (let i = 0; i < 8; i++) { // Hügel ziehen langsamer vorbei
          const hx = ((i * 74 - weg * 0.25) % 592 + 592) % 592 - 80;
          klotz(g, ['#6f9f58', '#26262b', '#3a100e'][welt], hx, boden - 18 - (i % 3) * 13, 74, 60);
        }
        const start = -(weg % 16);
        kacheln(g, texturen[w.oben], start, boden, breite + 16, 16);
        kacheln(g, texturen[w.unten], start, boden + 16, breite + 16, BODEN - 16);
        for (const d of dinge) {
          const sx = d.x - weg;
          if (d.art === 'lava') { klotz(g, '#1b0d08', sx, boden, Math.round(d.b), BODEN); g.save(); g.beginPath(); g.rect(sx, boden + 8, d.b, BODEN); g.clip(); kacheln(g, texturen.lava, sx, boden + 8 + Math.round(Math.sin(zeit * 4)), d.b, BODEN); g.restore(); }
          else if (d.art === 'zaun') stelle(g, ZAUN, sx, boden, 1.5);
          else if (d.art === 'schwein') stelle(g, SCHWEIN[Math.floor(zeit * 8) % 2], sx, boden + 1);
          else if (d.art === 'fledermaus') stelle(g, FLEDERMAUS[Math.floor(zeit * 9) % 2], sx, d.y + 12);
          else if (d.art === 'muenze') stelle(g, MUENZE, sx, d.y + 6, 1.5);
          else stelle(g, d.art === 'schild' ? SCHILD : MAGNET, sx, d.y + 10 + Math.sin(zeit * 4) * 2, 2);
        }
        if (schutz <= 0 || Math.floor(schutz * 12) % 2) held(g, px, y, schritt, duckt, !amBoden());
        if (schild) { g.strokeStyle = '#8fb0ff'; g.lineWidth = 2; g.strokeRect(px - 20, Math.round(y) - 40, 40, 42); }
        if (magnet > 0) { g.drawImage(MAGNET, 6, 6, 15, 12); klotz(g, '#d8281c', 25, 10, Math.round(magnet * 5), 4); }
        krumen.zeichne(g); texte.zeichne(g);
        if (banner > 0) schrift(g, w.name, breite / 2, 42, '#ffd84d', 20);
      },
      zeiger(art, x, zy) {
        if (art === 'druck') tipp = { y: zy, seit: performance.now(), fertig: false };
        else if (art === 'zug' && tipp && !tipp.duckt && zy - tipp.y > 9) { tipp.fertig = true; tipp.duckt = true; duckZeit = 0.55; ducke(true); }
        else if (art === 'los' && tipp) { if (!tipp.fertig) springe(); tipp = null; duckZeit = Math.max(duckZeit, 0); }
      },
      taste(code, an) {
        if (['Space', 'ArrowUp', 'KeyW', 'Enter'].includes(code)) { if (an) springe(); else if (vy < -150) vy = -150; }
        if (code === 'ArrowDown' || code === 'KeyS') { duckZeit = an ? -10 : 0; ducke(an); }
      },
    };
  },
};
