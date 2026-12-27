// Verteidige das Kartoffelreich: tagsüber bauen, nachts 20 Wellen überstehen.
import { el } from '../hilfen.js';
import { texturen, KARTOFFEL, KRONE, GEGNER, klotz, stelle, kacheln, vorlage, schwebetexte, schrift, kruemel } from './bilder.js';

const K = 24; // Kantenlänge eines Feldes
const [LANG, KURZ] = [16, 10];
const TAG = 30;
const NAECHTE = 20;
export const SCHWERE = { wachstum: 1.18, lohn: 3 }; // Leben der Gegner je Nacht, Kartoffeln fürs Überleben
const ECKEN = [[-1, 2], [3, 2], [3, 7], [7, 7], [7, 2], [11, 2], [11, 6], [14, 6]];

export const BAUTEN = {
  mauer: { name: 'Mauer', weg: true, preis: [20, 25, 45], leben: [70, 160, 340], info: 'hält Gegner auf' },
  kanone: { name: 'Kartoffel-Kanone', preis: [50, 60, 110], schaden: [20, 40, 78], pause: [1.05, 0.95, 0.85], weite: [2.8, 3.1, 3.5], info: 'ein dicker Treffer' },
  werfer: { name: 'Pommes-Werfer', preis: [45, 55, 100], schaden: [4, 8, 15], pause: [0.24, 0.22, 0.2], weite: [2.1, 2.3, 2.6], info: 'schnell, wenig Schaden' },
  lava: { name: 'Lavafalle', weg: true, preis: [60, 70, 120], schaden: [24, 46, 88], pause: [1.6, 1.4, 1.2], weite: [0.9, 1, 1.1], info: 'trifft alle auf dem Feld' },
};
const ARTEN = {
  zombie: { leben: 42, tempo: 0.8, geld: 5, kostet: 1, haut: 11, punkte: 10 },
  spinne: { leben: 24, tempo: 1.65, geld: 4, kostet: 1, haut: 7, punkte: 10 },
  skelett: { leben: 34, tempo: 0.72, geld: 6, kostet: 1, haut: 8, punkte: 15 },
  boss: { leben: 430, tempo: 0.5, geld: 70, kostet: 5, haut: 40, punkte: 150 },
};
const ZIFFER = /^(?:Digit|Numpad)(\d)$/;

/** Alle Wegfelder in Laufrichtung. */
function wegfelder(hoch) {
  const liste = [];
  for (let i = 1; i < ECKEN.length; i++) {
    const [[ax, ay], [bx, by]] = [ECKEN[i - 1], ECKEN[i]];
    const n = Math.abs(bx - ax) + Math.abs(by - ay);
    for (let s = i === 1 ? 0 : 1; s <= n; s++) liste.push([ax + Math.sign(bx - ax) * s, ay + Math.sign(by - ay) * s]);
  }
  return hoch ? liste.map(([x, y]) => [y, x]) : liste;
}
function maleBau(g, bau, mx, my, winkel = 0) {
  const st = bau.stufe ?? 0;
  const farbe = ['#8a6438', '#b9bec6', '#ffd23e'][st];
  if (bau.art === 'mauer') {
    g.drawImage(texturen.ziegel, mx - 11, my - 13, 22, 22);
    klotz(g, farbe, mx - 11, my - 15, 5, 4); klotz(g, farbe, mx - 3, my - 15, 6, 4); klotz(g, farbe, mx + 6, my - 15, 5, 4);
    if (bau.leben < BAUTEN.mauer.leben[st]) { klotz(g, '#000', mx - 10, my + 7, 20, 3); klotz(g, '#7ddb2e', mx - 10, my + 7, Math.max(1, Math.round((20 * bau.leben) / BAUTEN.mauer.leben[st])), 3); }
  } else if (bau.art === 'lava') {
    klotz(g, farbe, mx - 11, my - 11, 22, 22);
    g.drawImage(texturen.lava, mx - 9, my - 9, 18, 18);
  } else {
    klotz(g, '#4d4a4c', mx - 9, my - 7, 18, 16); klotz(g, farbe, mx - 9, my - 9, 18, 4);
    g.save();
    g.translate(mx, my - 3); g.rotate(winkel);
    if (bau.art === 'kanone') { g.fillStyle = '#2b2b30'; g.fillRect(-5, -4, 16, 8); g.fillStyle = farbe; g.fillRect(8, -5, 4, 10); }
    else { g.fillStyle = '#c93a24'; g.fillRect(-6, -5, 11, 10); g.fillStyle = '#ffd766'; g.fillRect(5, -4, 7, 2); g.fillRect(5, -1, 9, 2); g.fillRect(5, 2, 7, 2); }
    g.restore();
    if (bau.betaeubt > 0) schrift(g, '?!', mx, my - 12, '#9ab8ff', 9);
  }
}

export default {
  id: 'turm',
  name: 'Verteidige das Kartoffelreich',
  kurz: 'Tagsüber bauen, nachts beten. 20 Nächte lang.',
  scrollbar: true,
  format: (hoch) => (hoch ? [KURZ * K, LANG * K] : [LANG * K, KURZ * K]),
  anleitung: [
    'Tagsüber hast du 30 Sekunden: Feld antippen und unten etwas bauen.',
    'Mauern und Lavafallen gehören auf den Weg, Türme daneben. Alles hat 3 Stufen.',
    'Besiegte Gegner bringen Kartoffeln. Überlebe 20 Nächte! Tastatur: Pfeile und Zahlen.',
  ],
  sprueche: [[0, 'Die Zombies schicken eine Dankeskarte.'], [1500, 'Tapfer! Es roch nur ein wenig verbrannt.'], [5000, 'Die Mauer steht. Meistens.'], [12000, 'Das Reich baut dir ein Denkmal aus Püree.']],

  kachel(g, w, h) {
    kacheln(g, texturen.wiese, 0, 0, w, h);
    const y = Math.round(h * 0.62);
    for (let x = 0; x < w; x += K) g.drawImage(texturen.weg, x, y - 12, K, K);
    maleBau(g, { art: 'mauer', stufe: 1, leben: 999 }, w * 0.58, y);
    maleBau(g, { art: 'kanone', stufe: 2 }, w * 0.5, y - 32, 2.6);
    maleBau(g, { art: 'werfer', stufe: 0 }, w * 0.65, y - 32, 2.9);
    stelle(g, GEGNER.boss[0], w * 0.13, y + 11, 1.1); stelle(g, GEGNER.zombie[0], w * 0.29, y + 10, 1.1); stelle(g, GEGNER.spinne[0], w * 0.43, y + 10, 1.1);
    stelle(g, KARTOFFEL.normal, w * 0.86, y + 8, 2); stelle(g, KRONE, w * 0.86, y - 16, 1.6);
  },

  start({ breite, hoehe, hoch, leiste, punkte, zusatz, ton, ende }) {
    const [sp, re] = [breite / K, hoehe / K];
    const pfad = wegfelder(hoch);
    const aufWeg = new Map(pfad.map(([x, y], i) => [`${x},${y}`, i]));
    const ziel = pfad.at(-1);
    const [texte, krumen] = [schwebetexte(), kruemel()];
    const bauten = new Map(); // "x,y" -> { art, stufe, x, y, i, warte, leben, winkel, betaeubt, gekostet }
    let gegner = [];
    let schuesse = [];
    let kommt = [];
    let [geld, leben, nacht, uhr, phase, zeit] = [150, 20, 1, TAG, 'tag', 0];
    let wahl = null;

    const grund = vorlage(breite, hoehe, (g) => {
      kacheln(g, texturen.wiese, 0, 0, breite, hoehe);
      for (const [x, y] of pfad) g.drawImage(texturen.weg, x * K, y * K, K, K);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const [x, y] = [ziel[0] + dx, ziel[1] + dy];
        if (!aufWeg.has(`${x},${y}`) || (dx === 0 && dy === 0)) { g.drawImage(texturen.acker, x * K, y * K, K, K); if (dx || dy) g.drawImage(texturen.kraut, x * K + 2, y * K - 2, 20, 20); }
      }
    });
    const gesperrt = (x, y) => Math.abs(x - ziel[0]) <= 1 && Math.abs(y - ziel[1]) <= 1;
    const mitte = (weg) => {
      const i = Math.max(0, Math.min(pfad.length - 1, Math.floor(weg)));
      const [a, b] = [pfad[i], pfad[Math.min(pfad.length - 1, i + 1)]];
      const t = Math.max(0, Math.min(1, weg - i));
      return [(a[0] + (b[0] - a[0]) * t + 0.5) * K, (a[1] + (b[1] - a[1]) * t + 0.5) * K];
    };

    /* ---------- Bauen ---------- */
    function baue(art, x, y) {
      const b = BAUTEN[art];
      const key = `${x},${y}`;
      if (phase !== 'tag' || bauten.has(key) || gesperrt(x, y) || x < 0 || y < 0 || x >= sp || y >= re) return false;
      if (aufWeg.has(key) !== Boolean(b.weg) || geld < b.preis[0]) return false;
      geld -= b.preis[0];
      bauten.set(key, { art, stufe: 0, x, y, i: aufWeg.get(key), warte: 0, winkel: Math.PI, betaeubt: 0, leben: b.leben?.[0], gekostet: b.preis[0] });
      ton('kauf'); zeigeLeiste();
      return true;
    }
    function verbessere(x, y) {
      const o = bauten.get(`${x},${y}`);
      const p = o && BAUTEN[o.art].preis[o.stufe + 1];
      if (phase !== 'tag' || !p || geld < p) return false;
      geld -= p; o.stufe++; o.gekostet += p;
      if (o.leben) o.leben = BAUTEN.mauer.leben[o.stufe];
      ton('kauf'); texte.neu(`Stufe ${o.stufe + 1}!`, (x + 0.5) * K, y * K, '#ffd84d'); zeigeLeiste();
      return true;
    }
    function reisseAb(x, y) {
      const o = bauten.get(`${x},${y}`);
      if (phase !== 'tag' || !o) return;
      geld += Math.floor(o.gekostet * 0.6);
      bauten.delete(`${x},${y}`); ton('klopf'); zeigeLeiste();
    }

    let aktionen = [];
    function zeigeLeiste() {
      aktionen = [];
      const text = el('p', { class: 'hinweis-zeile' });
      if (phase === 'nacht') text.textContent = 'Es ist Nacht! Bauen geht erst wieder am Tag.';
      else if (!wahl) text.textContent = 'Tippe auf ein Feld, um dort zu bauen.';
      else {
        const [x, y] = wahl;
        const o = bauten.get(`${x},${y}`);
        if (gesperrt(x, y)) text.textContent = 'Hier wachsen die Kartoffeln. Bitte nicht zubauen!';
        else if (o) {
          const b = BAUTEN[o.art];
          text.textContent = `${b.name}, Stufe ${o.stufe + 1} von 3`;
          const p = b.preis[o.stufe + 1];
          if (p) aktionen.push([`Ausbauen (${p})`, geld >= p, () => verbessere(x, y)]);
          aktionen.push([`Abreißen (+${Math.floor(o.gekostet * 0.6)})`, true, () => reisseAb(x, y)]);
        } else {
          const weg = aufWeg.has(`${x},${y}`);
          text.textContent = weg ? 'Auf dem Weg:' : 'Neben dem Weg:';
          for (const [art, b] of Object.entries(BAUTEN)) if (Boolean(b.weg) === weg) aktionen.push([`${b.name} (${b.preis[0]})`, geld >= b.preis[0], () => baue(art, x, y), b.info]);
        }
      }
      leiste.replaceChildren(text, el('p', { class: 'taten' },
        ...aktionen.map(([name, geht, tu, info], i) => el('button', { class: 'knopf klein', type: 'button', disabled: !geht, klick: tu }, `${i + 1}. ${name}`, info && el('small', {}, `: ${info}`))),
        phase === 'tag' && el('button', { class: 'knopf klein nacht-knopf', type: 'button', klick: beginneNacht }, 'Nacht starten')));
    }

    /* ---------- Nacht ---------- */
    function beginneNacht() {
      if (phase !== 'tag') return;
      phase = 'nacht'; uhr = 0; ton('nacht');
      const n = 4 + Math.round(nacht * 1.7);
      const reihe = Array.from({ length: n }, (_, i) => (nacht >= 3 && i % 4 === 3 ? 'skelett' : nacht >= 2 && i % 3 === 1 ? 'spinne' : 'zombie'));
      if (nacht % 5 === 0) reihe.push('boss');
      const abstand = Math.max(0.42, 1.25 - nacht * 0.045);
      kommt = reihe.map((art, i) => ({ art, um: i * abstand + (art === 'boss' ? 1.5 : 0) }));
      zeigeLeiste();
    }
    function beendeNacht() {
      const lohn = 20 + nacht * SCHWERE.lohn;
      geld += lohn; punkte(100 * nacht);
      if (nacht >= NAECHTE) { punkte(leben * 100); ende('Das Reich ist gerettet!'); return; }
      nacht++; phase = 'tag'; uhr = TAG; schuesse = [];
      for (const o of bauten.values()) { o.betaeubt = 0; if (o.leben) o.leben = BAUTEN.mauer.leben[o.stufe]; }
      ton('tag'); texte.neu(`Geschafft! +${lohn}`, breite / 2, hoehe / 2, '#ffd84d');
      zeigeLeiste();
    }
    function verletze(e, n) {
      if (e.leben <= 0) return;
      e.leben -= n; e.blitz = 0.08;
      if (e.leben > 0) return;
      const a = ARTEN[e.art];
      geld += a.geld; punkte(a.punkte);
      const [x, y] = mitte(e.weg);
      texte.neu(`+${a.geld}`, x, y - 12, '#ffd84d');
      krumen.neu(x, y, ['#e4e0ea', '#b9b4cc'], e.art === 'boss' ? 26 : 6);
      ton(e.art === 'boss' ? 'bumm' : 'plus');
    }

    function taktGegner(dt) {
      const mauern = [...bauten.values()].filter((o) => o.art === 'mauer');
      for (const e of gegner) {
        const a = ARTEN[e.art];
        e.blitz -= dt; e.warte -= dt;
        const [x, y] = mitte(e.weg);
        const mauer = mauern.filter((m) => m.leben > 0 && m.i > e.weg - 0.2).sort((p, q) => p.i - q.i)[0];
        const abstand = mauer ? mauer.i - e.weg : Infinity;
        if (abstand <= (e.art === 'skelett' ? 2.4 : 0.75)) {
          if (e.warte <= 0) {
            e.warte = 1; mauer.leben -= a.haut * (1 + nacht * 0.06);
            if (e.art === 'skelett') schuesse.push({ art: 'pfeil', x, y: y - 6, zx: (mauer.x + 0.5) * K, zy: (mauer.y + 0.5) * K, t: 0, dauer: 0.22 });
            if (mauer.leben <= 0) { bauten.delete(`${mauer.x},${mauer.y}`); krumen.neu((mauer.x + 0.5) * K, (mauer.y + 0.5) * K, ['#7a7675', '#a09c9b'], 12); ton('klopf'); }
          }
          continue;
        }
        if (e.art === 'skelett' && e.warte <= 0) {
          // Ohne Mauer schießt es auf Türme und legt sie kurz lahm.
          const turm = [...bauten.values()].find((o) => !BAUTEN[o.art].weg && o.betaeubt <= 0 && Math.hypot((o.x + 0.5) * K - x, (o.y + 0.5) * K - y) < 2.6 * K);
          if (turm) { turm.betaeubt = 1.4; e.warte = 4; schuesse.push({ art: 'pfeil', x, y: y - 6, zx: (turm.x + 0.5) * K, zy: (turm.y + 0.5) * K, t: 0, dauer: 0.22 }); }
        }
        e.weg += a.tempo * dt;
        if (e.weg >= pfad.length - 1) {
          e.leben = 0; leben -= a.kostet; ton('schlecht');
          texte.neu(`-${a.kostet} Leben`, (ziel[0] + 0.5) * K, ziel[1] * K, '#ff7a6a');
        }
      }
      gegner = gegner.filter((e) => e.leben > 0);
    }
    function taktTuerme(dt) {
      for (const o of bauten.values()) {
        const b = BAUTEN[o.art];
        if (!b.schaden) continue;
        o.warte -= dt; o.betaeubt -= dt;
        if (o.warte > 0 || o.betaeubt > 0) continue;
        const [mx, my] = [(o.x + 0.5) * K, (o.y + 0.5) * K];
        const nah = gegner.filter((e) => { const [x, y] = mitte(e.weg); return e.weg >= -0.3 && Math.hypot(x - mx, y - my) <= b.weite[o.stufe] * K; });
        if (!nah.length) continue;
        o.warte = b.pause[o.stufe];
        if (o.art === 'lava') { for (const e of nah) verletze(e, b.schaden[o.stufe]); krumen.neu(mx, my, ['#ffb02e', '#ef7f1a', '#c43c0c'], 8, 80); continue; }
        const opfer = nah.reduce((p, q) => (q.weg > p.weg ? q : p));
        const [x, y] = mitte(opfer.weg);
        o.winkel = Math.atan2(y - my, x - mx);
        schuesse.push({ art: o.art, x: mx, y: my - 3, zx: x, zy: y, opfer, schaden: b.schaden[o.stufe], t: 0, dauer: o.art === 'kanone' ? 0.16 : 0.1 });
        if (o.art === 'kanone') ton('schuss');
      }
      for (const s of schuesse) {
        s.t += dt;
        if (s.opfer) [s.zx, s.zy] = mitte(s.opfer.weg);
        if (s.t >= s.dauer && s.opfer) verletze(s.opfer, s.schaden);
      }
      schuesse = schuesse.filter((s) => s.t < s.dauer);
    }

    zeigeLeiste();
    return {
      baue, verbessere, beginneNacht, stand: () => ({ geld, leben, nacht, phase, pfad, bauten }), // auch für Tests
      takt(dt) {
        zeit += dt;
        zusatz(`${phase === 'tag' ? `Tag ${Math.ceil(uhr)} s` : 'Nacht'} ${nacht}/${NAECHTE}  Leben ${Math.max(0, leben)}  Vorrat ${geld}`);
        texte.takt(dt); krumen.takt(dt);
        if (phase === 'tag') { uhr -= dt; if (uhr <= 0) beginneNacht(); return; }
        uhr += dt;
        while (kommt.length && kommt[0].um <= uhr) {
          const { art } = kommt.shift();
          const l = ARTEN[art].leben * SCHWERE.wachstum ** (nacht - 1);
          gegner.push({ art, weg: -0.5, leben: l, voll: l, warte: 0, blitz: 0, dy: (Math.random() - 0.5) * 6 });
        }
        taktGegner(dt);
        if (leben <= 0) { ende(`Nacht ${nacht}: Das Feld ist leer gefuttert!`); return; }
        taktTuerme(dt);
        gegner = gegner.filter((e) => e.leben > 0);
        if (!gegner.length && !kommt.length) beendeNacht();
      },
      zeichne(g) {
        g.drawImage(grund, 0, 0);
        const flach = [...bauten.values()].sort((a, b) => a.y - b.y);
        for (const o of flach) if (o.art === 'lava') maleBau(g, o, (o.x + 0.5) * K, (o.y + 0.5) * K);
        stelle(g, KARTOFFEL.normal, (ziel[0] + 0.5) * K, (ziel[1] + 0.9) * K, 1.6);
        stelle(g, KRONE, (ziel[0] + 0.5) * K, (ziel[1] + 0.9) * K - 19, 1.4);
        for (const o of flach) if (o.art !== 'lava') maleBau(g, o, (o.x + 0.5) * K, (o.y + 0.5) * K, o.winkel);
        for (const e of [...gegner].sort((a, b) => mitte(a.weg)[1] - mitte(b.weg)[1])) {
          const [x, y] = mitte(e.weg);
          const a = ARTEN[e.art];
          const fuss = y + 9 + e.dy;
          const bild = GEGNER[e.art][Math.floor(zeit * a.tempo * 5 + e.dy) & 1];
          stelle(g, e.blitz > 0 ? bild.hell : bild, x, fuss, 1, mitte(e.weg + 0.2)[0] < x - 1);
          const ho = bild.h;
          if (e.leben < e.voll) { klotz(g, '#000', x - 9, fuss - ho - 5, 18, 3); klotz(g, '#e02a2a', x - 9, fuss - ho - 5, Math.max(1, Math.round((18 * e.leben) / e.voll)), 3); }
        }
        for (const s of schuesse) {
          const t = s.t / s.dauer;
          const [x, y] = [s.x + (s.zx - s.x) * t, s.y + (s.zy - s.y) * t];
          if (s.art === 'kanone') g.drawImage(KARTOFFEL.normal, x - 5, y - 4, 10, 8);
          else klotz(g, s.art === 'pfeil' ? '#e8e8e8' : '#ffd766', x - 3, y - 1, 6, 2);
        }
        if (phase === 'nacht') klotz(g, 'rgba(14, 12, 50, .38)', 0, 0, breite, hoehe);
        if (wahl && phase === 'tag') {
          const [x, y] = wahl;
          const o = bauten.get(`${x},${y}`);
          const weite = o && BAUTEN[o.art].weite?.[o.stufe];
          if (weite) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1; g.beginPath(); g.arc((x + 0.5) * K, (y + 0.5) * K, weite * K, 0, 7); g.stroke(); }
          g.strokeStyle = '#ffd84d'; g.lineWidth = 2; g.strokeRect(x * K + 1, y * K + 1, K - 2, K - 2);
        }
        krumen.zeichne(g); texte.zeichne(g);
      },
      zeiger(art, x, y) {
        if (art !== 'druck' || phase !== 'tag') return;
        wahl = [Math.min(sp - 1, Math.max(0, Math.floor(x / K))), Math.min(re - 1, Math.max(0, Math.floor(y / K)))];
        zeigeLeiste();
      },
      taste(code, an) {
        if (!an || phase !== 'tag') return;
        const n = Number(code.match(ZIFFER)?.[1]);
        if (n) { const a = aktionen[n - 1]; if (a?.[1]) a[2](); return; }
        const [dx, dy] = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[code] ?? [0, 0];
        wahl = wahl ? [(wahl[0] + dx + sp) % sp, (wahl[1] + dy + re) % re] : [Math.floor(sp / 2), Math.floor(re / 2)];
        zeigeLeiste();
      },
    };
  },
};
