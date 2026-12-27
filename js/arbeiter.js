// Die fünf bei der Arbeit, versteckt in der Blockwelt. ZOMECrash fliegt mit der Elytra und stürzt ab wie im Clip.
// Wo jemand steht, legt js/welt.js fest. Die Bewegungen stehen in css/style.css unter "Arbeiter".
import { el } from './hilfen.js';
import { baueKoerper, skinQuelle } from './figur.js';

/* ---------- Eigene kleine Pixelbilder: [Farbe, x, y, Breite, Höhe] ---------- */
const stiel = (n) => Array.from({ length: n }, (_, i) => [i % 3 ? '#8a6438' : '#6b4c29', 1 + i, 14 - i, 2, 1]);
const BILDER = {
  axt: [...stiel(12), ['#35636b', 10, 2, 5, 8], ['#4fc9c4', 11, 2, 3, 7], ['#c8fffb', 13, 3, 1, 6]],
  hacke: [...stiel(12), ['#8a6a1a', 10, 2, 5, 3], ['#f3cc3b', 11, 2, 3, 2], ['#f3cc3b', 13, 4, 2, 4]],
  spitzhacke: [...stiel(12), ['#35636b', 4, 1, 6, 2], ['#4fc9c4', 5, 1, 5, 1], ['#4fc9c4', 9, 2, 3, 2], ['#c8fffb', 11, 3, 2, 2], ['#4fc9c4', 12, 4, 2, 3], ['#4fc9c4', 13, 6, 2, 5], ['#35636b', 13, 10, 2, 2]],
  angel: stiel(14),
  kartoffel: [['#7c4f22', 4, 4, 9, 9], ['#7c4f22', 3, 6, 11, 5], ['#c98f49', 5, 5, 7, 7], ['#c98f49', 4, 7, 9, 3], ['#e2b36c', 6, 5, 4, 2], ['#7c4f22', 7, 9, 1, 1], ['#7c4f22', 10, 7, 1, 1]],
  rakete: [['#d8281c', 7, 1, 3, 3], ['#f4f1ea', 6, 4, 5, 8], ['#d8281c', 6, 7, 5, 2], ['#8a6438', 8, 12, 1, 3]],
  krone: [['#c08a1a', 3, 9, 10, 4], ['#ffd84d', 3, 8, 10, 3], ['#ffd84d', 3, 4, 2, 5], ['#ffd84d', 7, 3, 2, 5], ['#ffd84d', 11, 4, 2, 5], ['#d41c1c', 7, 9, 2, 2]],
};
/** Flügel, 10x20 Pixel, oben schmal und unten gezackt. */
const FLUEGEL = Array.from({ length: 20 }, (_, y) => {
  const b = y < 3 ? 6 + y : y < 13 ? 10 : 10 - Math.floor((y - 12) * 1.1);
  return [['#5d5970', 0, y, b, 1], ['#8f8aa6', 1, y, b - 2, 1], ...(y % 5 === 2 ? [['#b9b4cc', 1, y, b - 3, 1]] : []), [y % 2 ? '#77728d' : '#8f8aa6', 4, y, 1, 1]];
}).flat();

function pixelbild(teile, breite = 16, hoehe = 16) {
  const c = document.createElement('canvas');
  c.width = breite; c.height = hoehe;
  const g = c.getContext('2d');
  for (const [farbe, x, y, b, h] of teile) { g.fillStyle = farbe; g.fillRect(x, y, Math.max(0, b), h); }
  return `url(${c.toDataURL()})`;
}
function ding(name, klasse) {
  const i = el('i', { class: klasse });
  i.style.backgroundImage = pixelbild(BILDER[name]);
  return i;
}

/* ---------- Wer macht was ---------- */
const BERUFE = {
  battmel: { ort: 'holz', art: 'hackt', werkzeug: 'axt', span: '#a87f4c' },
  kim: { ort: 'acker', art: 'erntet', werkzeug: 'hacke', span: '#8a6242' },
  pat: { ort: 'mine', art: 'hackt', werkzeug: 'spitzhacke', span: '#4fe0d8' },
  jenny: { ort: 'lava', art: 'angelt', werkzeug: 'angel' },
};

const wesen = new Map(); // Ort -> Element
let volk;
let orte = null;

const setze = (e, x, y) => { e.style.left = `calc(var(--b) * ${x})`; e.style.top = `calc(var(--b) * ${y})`; };

function baueArbeiter(m, koerper) {
  const beruf = BERUFE[m.id];
  const e = el('div', { class: `wesen ${beruf.art}` }, koerper, el('b', { class: 'schildchen' }, m.name));
  for (const arm of ['arm-r', 'arm-l']) koerper.querySelector(`.${arm}`).append(ding(beruf.werkzeug, 'werkzeug'));
  if (beruf.span) for (let i = 0; i < 4; i++) {
    const s = el('i', { class: 'span' });
    s.style.background = beruf.span;
    s.style.setProperty('--n', i);
    e.append(s);
  }
  if (beruf.art === 'angelt') e.append(el('i', { class: 'schnur' }));
  wesen.set(beruf.ort, e);
}

/* ---------- ZOMECrash ---------- */
const ABSTURZ = 13; // Sekunde des Aufpralls
const RUNDE = 21;
const BEUTE = ['kartoffel', 'rakete', 'krone', 'kartoffel', 'kartoffel'];
let flieger = null;

function baueFlieger(m, koerper) {
  const bild = pixelbild(FLUEGEL, 10, 20);
  for (const seite of ['links', 'rechts']) {
    const f = el('i', { class: `fluegel ${seite}` });
    f.style.backgroundImage = bild;
    koerper.append(f);
  }
  const viele = (n, klasse) => Array.from({ length: n }, () => el('i', { class: klasse }));
  flieger = {
    koerper,
    e: el('div', { class: 'wesen fliegt' }, koerper),
    name: el('b', { class: 'schildchen frei' }, m.name),
    schweif: viele(7, 'schweif'),
    rauch: viele(10, 'rauch'),
    beute: BEUTE.map((b) => ding(b, 'beute')),
    meldung: el('p', { class: 'todesmeldung' }, `${m.name} fiel aus zu großer Höhe`),
  };
  volk.append(...flieger.schweif, flieger.e, ...flieger.beute, ...flieger.rauch, flieger.name, flieger.meldung);
}

/** Stelle auf der Flugbahn, weich durch alle Wegpunkte [Sekunde, x, y]. */
function flugbahn(t, weg) {
  let i = weg.findIndex((p) => p[0] > t) - 1;
  if (i < 0) i = t <= weg[0][0] ? 0 : weg.length - 2;
  const [a, b, c, d] = [weg[Math.max(0, i - 1)], weg[i], weg[i + 1], weg[Math.min(weg.length - 1, i + 2)]];
  const s = Math.min(1, Math.max(0, (t - b[0]) / (c[0] - b[0])));
  const dauer = c[0] - b[0];
  return [1, 2].map((k) => {
    const m0 = b === a ? c[k] - b[k] : ((c[k] - a[k]) / (c[0] - a[0])) * dauer;
    const m1 = c === d ? c[k] - b[k] : ((d[k] - b[k]) / (d[0] - b[0])) * dauer;
    return (2 * s ** 3 - 3 * s ** 2 + 1) * b[k] + (s ** 3 - 2 * s ** 2 + s) * m0 + (3 * s ** 2 - 2 * s ** 3) * c[k] + (s ** 3 - s ** 2) * m1;
  });
}

function zeichneFlug(t) {
  const { boden, burg, weite, himmel } = orte;
  const ziel = burg + (himmel < 19 ? 11 : 12.5); // schmal: neben dem Holzstapel landen
  const hoch = (n) => Math.max(1.5, boden - Math.min(n, himmel));
  const weg = [
    [0, -3, hoch(15)], [2.6, burg - 2, hoch(18)], [4.6, burg + 10, hoch(17)], [6.2, Math.min(weite - 2, burg + 23), hoch(14)],
    [7.4, burg + 15, hoch(10)], [9, burg + 3, hoch(13)], [10.4, burg + 4, hoch(18)], [11.6, burg + 10, hoch(19)],
    [12.4, burg + 12.6, hoch(12)], [ABSTURZ, ziel, boden - 0.9],
  ];
  const tot = t - ABSTURZ;
  const [x, y] = flugbahn(Math.min(t, ABSTURZ), weg);
  const zeige = (e, an) => { e.style.opacity = an; };
  const { e, koerper, name, schweif, rauch, beute, meldung } = flieger;

  // Blickrichtung aus der Flugrichtung
  const jetzt = Math.min(t, ABSTURZ - 0.05);
  const [x0, y0] = flugbahn(jetzt - 0.05, weg);
  const [x1, y1] = flugbahn(jetzt + 0.05, weg);
  const [vx, vy] = [x1 - x0, y1 - y0];
  let kipp = (Math.atan2(vy, vx) * 180) / Math.PI + 90;
  if (tot > 0) kipp += Math.min(1, tot / 0.5) * 80;
  const gier = 38 * (vx / (Math.hypot(vx, vy) || 1));
  setze(e, x, tot > 0 ? boden - 0.9 + Math.min(1, tot / 0.5) * 0.6 : y);
  koerper.style.transform = `rotateZ(${kipp.toFixed(1)}deg) rotateY(${gier.toFixed(1)}deg)`;
  e.classList.toggle('getroffen', tot > 0);
  zeige(e, tot < 1 ? 1 : 0);

  const ruft = t > 11.9;
  name.textContent = ruft ? 'HALLOOOOOOO' : 'ZOMECrash';
  setze(name, x, y - 1.7);
  zeige(name, tot < 0 ? 1 : 0);

  // Raketenschweif bei jedem Schub
  schweif.forEach((s, i) => {
    const frueher = t - 0.1 - i * 0.07;
    const schub = tot < 0 && frueher > 0 && (frueher % 4.4) < 1.5 && t < 11.9;
    if (schub) setze(s, ...flugbahn(frueher, weg));
    zeige(s, schub ? 1 - i / 7 : 0);
  });

  rauch.forEach((r, i) => {
    const s = tot - 0.9;
    const winkel = (i / rauch.length) * Math.PI * 2;
    if (s > 0 && s < 1.1) setze(r, ziel + Math.cos(winkel) * (0.4 + s * 1.3), boden - 0.6 + Math.sin(winkel) * 0.5 - s * 1.4);
    zeige(r, s > 0 && s < 1.1 ? 1 - s / 1.1 : 0);
  });

  // Alles, was im Rucksack war, fliegt heraus und bleibt liegen.
  beute.forEach((b, i) => {
    const s = Math.min(0.9, Math.max(0, tot - 0.05));
    const schweben = tot > 1 ? Math.sin(tot * 3 + i) * 0.08 : 0;
    setze(b, ziel + (i - 2) * 1.5 * (s / 0.9), boden - 0.45 - 4 * (1.6 + (i % 3) * 0.5) * (s / 0.9) * (1 - s / 0.9) + schweben);
    zeige(b, tot > 0.05 && t < RUNDE - 1 ? 1 : 0);
  });

  setze(meldung, burg + 9.5, boden + 1.4);
  zeige(meldung, tot > 0.3 && t < RUNDE - 1 ? 1 : 0);
}

function starteFlug() {
  let zeit = 0;
  let vorher = 0;
  let sichtbar = true;
  let gezeichnet = null;
  new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; }).observe(document.getElementById('kopf'));
  const takt = (jetzt) => {
    const ruht = volk.classList.contains('ruhe');
    if (orte && sichtbar) {
      if (!ruht) zeit = (zeit + Math.min(0.1, (jetzt - vorher) / 1000)) % RUNDE;
      if (!ruht || gezeichnet !== orte) zeichneFlug(ruht && zeit === 0 ? 4.6 : zeit);
      gezeichnet = orte;
    }
    vorher = jetzt;
    requestAnimationFrame(takt);
  };
  requestAnimationFrame(takt);
}

/* ---------- Schnittstelle ---------- */
/** js/welt.js meldet nach jedem Zeichnen, wo die Arbeitsplätze liegen. */
export function stelleAuf(neueOrte) {
  orte = neueOrte;
  for (const [ort, e] of wesen) {
    const o = orte[ort];
    e.hidden = !o;
    if (!o) continue;
    setze(e, o.x, o.y);
    e.classList.toggle('nach-links', Boolean(o.links));
  }
}

export function baueArbeiter3D(mitglieder) {
  volk = document.getElementById('volk');
  for (const m of mitglieder) {
    const quelle = skinQuelle(m);
    if (!quelle || (!BERUFE[m.id] && m.id !== 'zomecrash')) continue;
    const probe = new Image();
    probe.onload = () => {
      const koerper = baueKoerper(probe.src, probe.naturalHeight, m.arme === 'schmal');
      if (m.id === 'zomecrash') { baueFlieger(m, koerper); starteFlug(); return; }
      baueArbeiter(m, koerper);
      volk.append(wesen.get(BERUFE[m.id].ort));
      if (orte) stelleAuf(orte);
    };
    probe.src = quelle;
  }
}
