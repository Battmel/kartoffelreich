// Blockfiguren im Minecraft-Look. Jede Figur besteht aus Quadern mit Pixelhaut und wird einmal schräg von oben
// auf eine Fläche gezeichnet. Die Muster sind hier selbst gemalt, es sind keine Originaldateien.
const FEINHEIT = 5; // gezeichnete Pixel je Spielpixel, damit auch große Darstellungen scharf bleiben

const zufall = (a, b, c) => { let n = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Gesprenkelte Haut aus mehreren Farben. */
const haut = (farben, saat) => (seite, u, v) => farben[Math.floor(zufall(u + seite * 31, v, saat) * farben.length)];
/** Legt Zeichen aus `zeilen` auf eine Seite; Punkt heißt: Haut darunter zeigen. */
const mit = (grund, seite, zeilen, farben) => (s, u, v, b, h) => (s === seite && farben[zeilen[v]?.[u]]) || grund(s, u, v, b, h);

const [VORN, HINTEN, RECHTS, LINKS, OBEN, UNTEN] = [0, 1, 2, 3, 4, 5];

function drehe([x, y, z], [rx, ry, rz]) {
  let c = Math.cos(rz), s = Math.sin(rz);
  [x, y] = [x * c - y * s, x * s + y * c];
  c = Math.cos(rx); s = Math.sin(rx);
  [y, z] = [y * c - z * s, y * s + z * c];
  c = Math.cos(ry); s = Math.sin(ry);
  return [x * c + z * s, y, -x * s + z * c];
}

/** Alle sichtbaren Hautpixel als Vierecke, hinten zuerst. */
function vierecke(teile, gier, nick) {
  const liste = [];
  for (const { groesse: [b, h, t], ort: [x, y, z], dreh = [0, 0, 0], achse = [0, 0, 0], versatz = [0, 0, 0], dicker = 0, farbe } of teile) {
    const mitte = [x + b / 2, y + h / 2, z + t / 2];
    const weite = [b, h, t].map((n) => (n + dicker * 2) / n);
    const punkt = (p) => {
      const q = drehe(p.map((n, i) => mitte[i] + (n - mitte[i]) * weite[i] - achse[i]), dreh).map((n, i) => n + achse[i] + versatz[i]);
      const [px, py, pz] = drehe(q, [0, gier, 0]);
      return [px, -(py * Math.cos(nick) - pz * Math.sin(nick)), pz * Math.cos(nick) + py * Math.sin(nick)];
    };
    const [X, Y, Z] = [x + b, y + h, z + t];
    const seiten = [
      [VORN, [x, Y, Z], [1, 0, 0], [0, -1, 0], b, h], [HINTEN, [X, Y, z], [-1, 0, 0], [0, -1, 0], b, h],
      [RECHTS, [X, Y, Z], [0, 0, -1], [0, -1, 0], t, h], [LINKS, [x, Y, z], [0, 0, 1], [0, -1, 0], t, h],
      [OBEN, [x, Y, z], [1, 0, 0], [0, 0, 1], b, t], [UNTEN, [x, y, Z], [1, 0, 0], [0, 0, -1], b, t],
    ];
    for (const [seite, o, du, dv, nu, nv] of seiten) {
      const ecke = (u, v) => punkt(o.map((n, i) => n + du[i] * u + dv[i] * v));
      const [a, eu, ev] = [ecke(0, 0), ecke(1, 0), ecke(0, 1)];
      const [ux, uy, uz, vx, vy, vz] = [eu[0] - a[0], eu[1] - a[1], eu[2] - a[2], ev[0] - a[0], ev[1] - a[1], ev[2] - a[2]];
      if (ux * vy - uy * vx <= 0.001 && !(dicker && ux * vy - uy * vx < -0.001)) continue; // Rückseite, nur bei Hüten sichtbar
      const [nx, ny] = [uy * vz - uz * vy, uz * vx - ux * vz];
      const licht = Math.max(0.5, Math.min(1.08, 0.86 - ny * 0.26 - nx * 0.24));
      for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) {
        const f = farbe(seite, u, v, nu, nv);
        if (!f) continue;
        const e = [ecke(u, v), ecke(u + 1, v), ecke(u + 1, v + 1), ecke(u, v + 1)];
        liste.push({ e, tiefe: (e[0][2] + e[2][2]) / 2, f: `rgb(${rgb(f).map((n) => Math.min(255, Math.round(n * licht))).join()})` });
      }
    }
  }
  return liste.sort((p, q) => p.tiefe - q.tiefe);
}

/** Zeichnet mehrere Haltungen im gleichen Rahmen. `hoehe` ist die Höhe in Spielpixeln. */
function figur(haltungen, hoehe, gier = 0.62, nick = 0.42, masstab = 0) {
  const alle = haltungen.map((t) => vierecke(t, gier, nick));
  const ecken = alle.flat().flatMap((q) => q.e);
  const grenze = (i, f) => ecken.reduce((n, e) => f(n, e[i]), f === Math.min ? Infinity : -Infinity);
  const [x0, x1, y0, y1] = [grenze(0, Math.min), grenze(0, Math.max), grenze(1, Math.min), grenze(1, Math.max)];
  const s = masstab || (hoehe * FEINHEIT) / (y1 - y0);
  const male = (liste) => {
    const c = document.createElement('canvas');
    c.width = Math.ceil((x1 - x0) * s) + 2; c.height = Math.ceil((y1 - y0) * s) + 2;
    c.b = c.width / FEINHEIT; c.h = c.height / FEINHEIT; c.masstab = s;
    const g = c.getContext('2d');
    g.lineWidth = 0.8; g.lineJoin = 'round';
    for (const q of liste) {
      g.fillStyle = g.strokeStyle = q.f;
      g.beginPath();
      for (const [x, y] of q.e) g.lineTo((x - x0) * s + 1, (y - y0) * s + 1);
      g.closePath(); g.fill(); g.stroke();
    }
    return c;
  };
  return alle.map((liste) => {
    const bild = male(liste);
    // Helle Fassung für Treffer
    bild.hell = Object.assign(document.createElement('canvas'), { width: bild.width, height: bild.height, b: bild.b, h: bild.h });
    const g = bild.hell.getContext('2d');
    g.drawImage(bild, 0, 0);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255, 90, 80, .55)'; g.fillRect(0, 0, bild.width, bild.height);
    return bild;
  });
}

/* ---------- Creeper ---------- */
const GRUEN = haut(['#4f9a45', '#5fb052', '#6cc45c', '#3f8238', '#7fcf72', '#a5d79c', '#57a34b', '#2f6a2c', '#c4dcc0', '#5fb052'], 3);
const creeperKopf = mit(GRUEN, VORN, ['........', '........', '.gk..kg.', '.kk..kk.', '...kk...', '..kkkk..', '..kkkk..', '..k..k..'], { k: '#0a0f0a', g: '#1c3a1a' });
const pfote = (seite, u, v, b, h) => (seite !== OBEN && v >= h - 2 ? ((u + v) % 2 ? '#0c120c' : '#24401f') : GRUEN(seite, u, v));
const creeper = [
  { groesse: [4, 6, 4], ort: [-4, 0, -6], farbe: pfote }, { groesse: [4, 6, 4], ort: [0, 0, -6], farbe: pfote },
  { groesse: [8, 12, 4], ort: [-4, 6, -2], farbe: GRUEN },
  { groesse: [4, 6, 4], ort: [-4, 0, 2], farbe: pfote }, { groesse: [4, 6, 4], ort: [0, 0, 2], farbe: pfote },
  { groesse: [8, 8, 8], ort: [-4, 18, -4], farbe: creeperKopf },
];
export const [CREEPER] = figur([creeper], 46, -0.5);

/* ---------- Zombie und Mutant ---------- */
const FAUL = haut(['#4f7a3a', '#5a8743', '#466d34', '#62914a', '#527f3d'], 5);
const HEMD = haut(['#0f9a9c', '#12a8a8', '#0c8b90', '#17b3b0', '#109fa0'], 6);
const HOSE = haut(['#3b3a92', '#4341a3', '#34337f', '#3f3d9a'], 7);
const SCHUH = haut(['#55555a', '#626268', '#4a4a50'], 8);
const zombieKopf = mit(FAUL, VORN, ['dddddddd', 'd......d', '........', '........', '.kk..kk.', '...dd...', '..dddd..', '........'], { k: '#0b0f0a', d: '#3a5c2b' });
const bein = (schuhe) => (s, u, v, b, h) => (s !== OBEN && v >= h - schuhe ? SCHUH : HOSE)(s, u, v);
const aermel = (lang) => (s, u, v) => (s === OBEN || (s !== UNTEN && v < lang) ? HEMD : FAUL)(s, u, v);
const zombie = (w) => [
  { groesse: [4, 12, 4], ort: [-4, 0, -2], dreh: [w, 0, 0], achse: [0, 12, 0], farbe: bein(2) },
  { groesse: [4, 12, 4], ort: [0, 0, -2], dreh: [-w, 0, 0], achse: [0, 12, 0], farbe: bein(2) },
  { groesse: [8, 12, 4], ort: [-4, 12, -2], farbe: HEMD },
  { groesse: [4, 12, 4], ort: [-8, 12, -2], dreh: [-1.45 + w * 0.15, 0, 0], achse: [0, 22, 0], farbe: aermel(4) },
  { groesse: [4, 12, 4], ort: [4, 12, -2], dreh: [-1.45 - w * 0.15, 0, 0], achse: [0, 22, 0], farbe: aermel(4) },
  { groesse: [8, 8, 8], ort: [-4, 24, -4], farbe: zombieKopf },
];
// Riesiger Oberkörper, kleiner Kopf, zerrissenes Hemd.
const flecken = (s, u, v, b, h) => ((zufall(Math.floor(u / 3) + s * 7, Math.floor(v / 2), 12) > 0.8 || (s === VORN && v < 9 && Math.abs(u - b / 2 + 0.5) < 5 - v * 0.55)) ? FAUL : HEMD)(s, u, v);
const zerrissen = (s, u, v, b, h) => (s !== OBEN && v > h * 0.55 && zufall(Math.floor(u / 2) + s, Math.floor(v / 2), 13) > 0.5 ? FAUL : HOSE)(s, u, v);
const pranke = (s, u, v, b, h) => (s === OBEN || (s !== UNTEN && v < h * 0.45 + zufall(u, s, 4) * 3) ? HEMD : FAUL)(s, u, v);
const mutant = (w) => [
  { groesse: [7, 13, 7], ort: [-8, 0, -4], dreh: [w, 0, 0], achse: [0, 13, 0], farbe: zerrissen },
  { groesse: [7, 13, 7], ort: [1, 0, -4], dreh: [-w, 0, 0], achse: [0, 13, 0], farbe: zerrissen },
  { groesse: [12, 6, 8], ort: [-6, 13, -4], farbe: HEMD },
  { groesse: [22, 14, 12], ort: [-11, 19, -6], dreh: [0.14, 0, 0], achse: [0, 19, 0], farbe: flecken },
  { groesse: [8, 24, 8], ort: [-20, 8, -3], dreh: [-w * 0.9 - 0.15, 0, -0.12], achse: [-15, 31, 0], farbe: pranke },
  { groesse: [8, 24, 8], ort: [12, 8, -3], dreh: [w * 0.9 - 0.15, 0, 0.12], achse: [15, 31, 0], farbe: pranke },
  { groesse: [8, 8, 8], ort: [-4, 32, 1], farbe: zombieKopf },
];

/* ---------- Skelett ---------- */
const KNOCHEN = haut(['#c4c4c0', '#d2d2ce', '#b4b4b0', '#dededa'], 9);
const schaedel = mit(KNOCHEN, VORN, ['........', '........', '........', '........', '.kk..kk.', '...gg...', '.gggggg.', '........'], { k: '#26262a', g: '#6a6a6c' });
const rippen = (s, u, v, b) => (s !== OBEN && v % 3 === 2 && u > 0 && u < b - 1 ? '#4c4c50' : KNOCHEN(s, u, v));
const HOLZ = haut(['#7a5226', '#8d6230', '#6a451e'], 10);
const skelett = (w) => [
  { groesse: [2, 12, 2], ort: [-3, 0, -1], dreh: [w, 0, 0], achse: [0, 12, 0], farbe: KNOCHEN },
  { groesse: [2, 12, 2], ort: [1, 0, -1], dreh: [-w, 0, 0], achse: [0, 12, 0], farbe: KNOCHEN },
  { groesse: [8, 12, 4], ort: [-4, 12, -2], farbe: rippen },
  { groesse: [2, 12, 2], ort: [-6, 12, -1], dreh: [-1.4, 0.35, 0], achse: [-5, 23, 0], farbe: KNOCHEN },
  { groesse: [2, 12, 2], ort: [4, 12, -1], dreh: [-1.4, 0, 0], achse: [5, 23, 0], farbe: KNOCHEN },
  ...[[17, 10], [14, 9], [28, 9]].map(([y, z], i) => ({ groesse: [1, i ? 4 : 12, 1], ort: [5, i === 1 ? y : y, z + (i ? 0 : 2)], farbe: HOLZ })),
  { groesse: [8, 8, 8], ort: [-4, 24, -4], farbe: schaedel },
];

/* ---------- Spinne ---------- */
const PELZ = haut(['#3a322b', '#443b33', '#2f2822', '#4d443b', '#3a322b'], 11);
const spinnenKopf = mit(PELZ, VORN, ['........', '..r..r..', '.r....r.', 'rRr..rRr', '.rrRRrr.', '...rr...', '..g..g..', '..g..g..'], { r: '#b01212', R: '#ff3a2a', g: '#8a8278' });
const spinne = (w) => [
  ...[0, 1, 2, 3].flatMap((i) => [-1, 1].map((s) => ({
    groesse: [16, 2, 2], ort: [s < 0 ? -18 : 2, 7, 3 - i * 2.4],
    dreh: [0, s * ((i - 1.5) * 0.42 + (i % 2 ? w : -w)), s * -0.5], achse: [s * 2, 8, 4 - i * 2.4], farbe: PELZ,
  }))),
  { groesse: [10, 8, 12], ort: [-5, 5, -15], farbe: PELZ },
  { groesse: [6, 6, 6], ort: [-3, 6, -3], farbe: PELZ },
  { groesse: [8, 8, 8], ort: [-4, 5, 3], farbe: spinnenKopf },
];

export const GEGNER = {
  zombie: figur([zombie(0.45), zombie(-0.45)], 29),
  skelett: figur([skelett(0.45), skelett(-0.45)], 29),
  spinne: figur([spinne(0.16), spinne(-0.16)], 19, 0.75, 0.5),
  boss: figur([mutant(0.32), mutant(-0.32)], 46, 0.5, 0.3),
};

/* ---------- Schwein und Fledermaus (laufen nach links) ---------- */
const ROSA = haut(['#f0a5a2', '#ea9a98', '#f4b1ad', '#e79290'], 14);
const ruessel = mit(ROSA, VORN, ['....', 'k..k', '....'], { k: '#8a3f46' });
const schweinKopf = mit(ROSA, VORN, ['........', '........', '........', 'kw....wk'], { k: '#15100f', w: '#ffffff' });
const huf = (s, u, v, b, h) => (s !== OBEN && v === h - 1 ? '#a8645f' : ROSA(s, u, v));
const schwein = (w) => [
  ...[[-4, 3, w], [0, 3, -w], [-4, -9, -w], [0, -9, w]].map(([x, z, d]) => ({ groesse: [4, 6, 4], ort: [x, 0, z], dreh: [d, 0, 0], achse: [0, 6, z + 2], farbe: huf })),
  { groesse: [10, 8, 16], ort: [-5, 6, -9], farbe: ROSA },
  { groesse: [8, 8, 8], ort: [-4, 8, 6], farbe: schweinKopf },
  { groesse: [4, 3, 1], ort: [-2, 9, 14], farbe: ruessel },
];
export const SCHWEIN = figur([schwein(0.4), schwein(-0.4)], 19, -1.0, 0.3);

const DUNKEL = haut(['#4a3a2c', '#54432f', '#3f3126', '#5c4a36'], 15);
const FLUEGEL = haut(['#2f2620', '#382e26', '#28201b'], 16);
const flatterKopf = mit(DUNKEL, VORN, ['......', '......', '.k..k.', '......', '.wkkw.', '......'], { k: '#0c0908', w: '#e8e0d4' });
const fledermaus = (w) => [
  { groesse: [12, 10, 1], ort: [-15, 0, -1], dreh: [0, 0, -w], achse: [-3, 8, 0], farbe: (s, u, v) => (v > 7 && u % 4 === 1 ? null : FLUEGEL(s, u, v)) },
  { groesse: [12, 10, 1], ort: [3, 0, -1], dreh: [0, 0, w], achse: [3, 8, 0], farbe: (s, u, v) => (v > 7 && u % 4 === 2 ? null : FLUEGEL(s, u, v)) },
  { groesse: [6, 10, 5], ort: [-3, 0, -3], farbe: DUNKEL },
  { groesse: [6, 6, 6], ort: [-3, 10, -3], farbe: flatterKopf },
  { groesse: [2, 4, 1], ort: [-4, 16, 0], farbe: DUNKEL }, { groesse: [2, 4, 1], ort: [2, 16, 0], farbe: DUNKEL },
];
export const FLEDERMAUS = figur([fledermaus(0.55), fledermaus(-0.45)], 21, -0.5, 0.15);

/* ---------- TNT ---------- */
const STANGEN = haut(['#d8341c', '#c92c16', '#e2452a'], 17);
const tnt = (s, u, v) => {
  if (s === OBEN || s === UNTEN) return u % 4 === 3 || v % 4 === 3 ? '#8c2214' : (u % 4 === 1 && v % 4 === 1 ? '#3a1410' : '#d8c8b4');
  if (v < 5 || v > 10) return u % 4 === 3 ? '#96230f' : STANGEN(s, u, v);
  const t = ['................', '.kkk.k..k.kkk...', '..k..kk.k..k....', '..k..k.kk..k....', '..k..k..k..k....', '................'];
  return t[v - 5][(u + 15) % 16] === 'k' ? '#1c1614' : '#e9e4dc';
};
export const [TNT] = figur([[{ groesse: [16, 16, 16], ort: [-8, 0, -8], farbe: tnt }]], 36, 0.7, 0.5);

/* ---------- Figur aus einem Minecraft-Skin (64x64) ---------- */
/** Liefert { lauf, sprung, kriech } oder null, wenn das Bild fehlt. Läuft nach rechts. */
export async function skinFigur(adresse, hoehe) {
  const bild = new Image();
  bild.src = adresse;
  try { await bild.decode(); } catch { return null; }
  const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(bild, 0, 0);
  const daten = g.getImageData(0, 0, 64, 64).data;
  // Lage der sechs Seiten eines Quaders im Skin, Ecke bei (x, y)
  const aus = (x, y, b, h, t) => {
    const ecke = { [VORN]: [x + t, y + t], [HINTEN]: [x + 2 * t + b, y + t], [RECHTS]: [x + t + b, y + t], [LINKS]: [x, y + t], [OBEN]: [x + t, y], [UNTEN]: [x + t + b, y] };
    return (seite, u, v) => {
      const i = ((ecke[seite][1] + v) * 64 + ecke[seite][0] + u) * 4;
      return daten[i + 3] < 128 ? null : `#${[0, 1, 2].map((k) => daten[i + k].toString(16).padStart(2, '0')).join('')}`;
    };
  };
  const [kopf, hut, rumpf] = [aus(0, 0, 8, 8, 8), aus(32, 0, 8, 8, 8), aus(16, 16, 8, 12, 4)];
  const [armR, armL, beinR, beinL] = [aus(40, 16, 4, 12, 4), aus(32, 48, 4, 12, 4), aus(0, 16, 4, 12, 4), aus(16, 48, 4, 12, 4)];
  // Drehungen der Glieder; `lage` verschiebt Hüfte, Schultern und Kopf (zum Kriechen)
  const haltung = ({ br, bl, ar, al, r = 0, lage = [[0, 0, 0], [0, 0, 0], [0, 0, 0]] }) => {
    const [huefte, schulter, oben] = lage;
    return [
      { groesse: [4, 12, 4], ort: [-4, 0, -2], dreh: [br, 0, 0], achse: [0, 12, 0], versatz: huefte, farbe: beinR },
      { groesse: [4, 12, 4], ort: [0, 0, -2], dreh: [bl, 0, 0], achse: [0, 12, 0], versatz: huefte, farbe: beinL },
      { groesse: [8, 12, 4], ort: [-4, 12, -2], dreh: [r, 0, 0], achse: [0, 12, 0], versatz: huefte, farbe: rumpf },
      { groesse: [4, 12, 4], ort: [-8, 12, -2], dreh: [ar, 0, 0], achse: [0, 22, 0], versatz: schulter, farbe: armR },
      { groesse: [4, 12, 4], ort: [4, 12, -2], dreh: [al, 0, 0], achse: [0, 22, 0], versatz: schulter, farbe: armL },
      { groesse: [8, 8, 8], ort: [-4, 24, -4], versatz: oben, farbe: kopf },
      { groesse: [8, 8, 8], ort: [-4, 24, -4], versatz: oben, dicker: 0.5, farbe: hut },
    ];
  };
  const schritte = Array.from({ length: 6 }, (_, i) => Math.sin((i / 6) * Math.PI * 2) * 0.85);
  const [gier, nick, L] = [0.66, 0.22, Math.PI / 2];
  const stehend = figur([...schritte.map((w) => haltung({ br: w, bl: -w, ar: -w, al: w })), haltung({ br: -0.7, bl: 0.5, ar: 0.6, al: -2.7 })], hoehe, gier, nick);
  const kriech = figur([0.35, -0.35].map((w) => haltung({ br: L + w * 0.5, bl: L - w * 0.5, ar: -1.2 + w, al: -1.2 - w, r: L, lage: [[0, -9, -2], [0, -18, 9], [0, -23, 13]] })), 0, gier, nick, stehend[0].masstab);
  return { lauf: stehend.slice(0, 6), sprung: stehend[6], kriech };
}
