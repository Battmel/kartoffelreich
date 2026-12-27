// Zeichnet die Blockwelt hinter der Seite: Himmel, Burg, Acker, Erde, Stein, Tiefenschiefer, Lava, Grundgestein.
// Alle Texturen entstehen hier im Code, es werden keine Dateien aus Minecraft benutzt.

const T = 16; // Pixel je Block
const BURG = 19; // Breite der Burg in Blöcken
const TUERME = [7, 9, 12, 9, 7]; // Höhe je Turm
const ACKERTIEFE = 4; // so viele Reihen Boden zeigt der Seitenkopf unten

/** Fester Zufall: gleiche Stelle, gleicher Wert, damit die Welt beim Neuzeichnen gleich bleibt. */
function zufall(x, y, s = 0) {
  let n = Math.imul(x + 911, 374761393) ^ Math.imul(y + 577, 668265263) ^ Math.imul(s + 31, 1103515245);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function welle(x, s, weite) {
  const i = Math.floor(x / weite);
  const t = x / weite - i;
  return zufall(i, 0, s) * (1 - t) + zufall(i + 1, 0, s) * t;
}

/* ---------- Texturen ---------- */
const textur = {};
function male(name, farbe) {
  const c = document.createElement('canvas');
  c.width = T; c.height = T;
  const g = c.getContext('2d');
  for (let y = 0; y < T; y++) {
    for (let x = 0; x < T; x++) {
      const f = farbe(x, y);
      if (f) { g.fillStyle = f; g.fillRect(x, y, 1, 1); }
    }
  }
  textur[name] = c;
}
const aus = (farben, z) => farben[Math.min(farben.length - 1, Math.floor(z * farben.length))];
const korn = (farben, s) => (x, y) => aus(farben, zufall(x, y, s));
const streifen = (farben, s) => (x, y) => aus(farben, zufall(Math.floor((x + (y * 5) % 7) / 4), y, s) * 0.75 + zufall(x, y, s + 1) * 0.25);

const STEIN = ['#6c6c6c', '#747474', '#7d7d7d', '#858585'];
const SCHIEFER = ['#38383d', '#424248', '#4c4c53', '#57575e'];
const ERDE = ['#6b4a30', '#7b5638', '#8a6242', '#99704e'];

function baueTexturen() {
  const stein = streifen(STEIN, 1);
  const schiefer = streifen(SCHIEFER, 2);
  const erde = korn(ERDE, 3);
  male('stein', stein);
  male('schiefer', schiefer);
  male('erde', erde);
  male('andesit', korn(['#7f8081', '#8b8c8d', '#979899', '#a5a6a6'], 4));
  male('granit', korn(['#7f5443', '#8f6150', '#a0705d', '#b08572'], 5));
  male('kies', (x, y) => aus(['#5f5a58', '#77716e', '#8d8683', '#a29b97'], zufall(x >> 1, y >> 1, 6)));
  male('tuff', korn(['#4b4e47', '#585b53', '#666960', '#74776d'], 7));
  male('gras', (x, y) => (y < 3 + Math.floor(zufall(x, 0, 8) * 3) ? aus(['#4f7d2c', '#5d9034', '#6ba33e'], zufall(x, y, 9)) : erde(x, y)));
  male('acker', (x, y) => (y < 2 ? aus(['#3c2616', '#4a301d'], zufall(x >> 1, y, 10)) : erde(x, y)));
  male('kraut', (x, y) => {
    const stiel = [2, 6, 9, 13].findIndex((s) => Math.abs(x - s) <= (y > 6 && y < 12 && y % 3 ? 1 : 0));
    return stiel >= 0 && y > 4 + (stiel % 2) * 3 ? aus(['#3f8f2d', '#57ad3b', '#74c64e'], zufall(x, y, 11)) : null;
  });
  male('blumenkraut', (x, y) => {
    if ((x - 4) ** 2 + (y - 5) ** 2 < 3 || (x - 11) ** 2 + (y - 4) ** 2 < 3) return (x === 4 && y === 5) || (x === 11 && y === 4) ? '#f2c230' : '#f3eefb';
    return (Math.abs(x - 4) <= (y % 3 ? 1 : 0) || Math.abs(x - 11) <= (y % 3 ? 1 : 0)) && y > 5 ? aus(['#3f8f2d', '#57ad3b', '#74c64e'], zufall(x, y, 12)) : null;
  });
  male('laub', (x, y) => (zufall(x, y, 13) < 0.2 ? '#17301a' : aus(['#2c5a24', '#376d2b', '#458335'], zufall(x, y, 14))));
  male('stamm', (x, y) => aus(['#4b3820', '#5a4428', '#6a5132'], zufall(x, y >> 2, 15)));
  male('stirnholz', (x, y) => { const r = Math.hypot(x - 7.5, y - 7.5); return r > 8 ? null : r > 6.4 ? '#4b3820' : ['#b48a55', '#9b7443'][Math.floor(r / 1.6) % 2]; });
  male('bretter', (x, y) => (y % 4 === 3 || x === (y >> 2) % 2 * 8 ? '#6b4d2a' : aus(['#9b7443', '#a87f4c', '#b48a55'], zufall(x >> 2, y, 16))));
  male('ziegel', (x, y) => {
    const versatz = y < 8 ? 0 : 8;
    if (y % 8 === 7 || (x + versatz) % 16 === 15) return '#4d4a4c';
    if (y % 8 === 0 || (x + versatz) % 16 === 0) return '#a09c9b';
    return aus(['#7a7675', '#837f7d', '#8c8886'], zufall(x, y, 17));
  });
  male('gitter', (x, y) => (x % 4 < 2 || y % 8 === 2 ? '#2e2c30' : '#0f0c12'));
  male('fackel', (x, y) => {
    if (x < 7 || x > 8 || y < 5) return null;
    return y < 7 ? '#ffe98a' : y < 8 ? '#ff9d2e' : x === 7 ? '#8a6438' : '#6b4c29';
  });
  male('lava', (x, y) => aus(['#c43c0c', '#dd5a10', '#ef7f1a', '#ffb02e'], zufall(x >> 2, y >> 1, 18) * 0.8 + zufall(x, y, 19) * 0.2));
  male('grundgestein', (x, y) => aus(['#1b1b1d', '#333336', '#57575a', '#8a8a8c'], zufall(x >> 1, y >> 1, 20)));

  const flecken = [[3, 3], [10, 2], [6, 7], [12, 8], [2, 11], [9, 12]];
  const erz = (grund, [dunkel, mittel, hell]) => (x, y) => {
    for (const [fx, fy] of flecken) {
      const [dx, dy] = [x - fx, y - fy];
      if (dx >= 0 && dx < 3 && dy >= 0 && dy < 2) return dy === 0 ? (dx === 1 ? hell : mittel) : dx === 0 ? dunkel : mittel;
      if (dy === 2 && dx > 0 && dx < 3) return dunkel;
    }
    return grund(x, y);
  };
  const erze = {
    kohle: ['#1b1b1b', '#2b2b2b', '#444444'], eisen: ['#a1765b', '#d0a183', '#ecc9b0'], kupfer: ['#a24f2c', '#d9774a', '#4fae8b'],
    gold: ['#c08a1a', '#f3cc3b', '#fff3a0'], rubin: ['#7d0b0b', '#d41c1c', '#ff6a5a'], lapis: ['#153a8c', '#2a5bc7', '#6d96ec'],
    diamant: ['#1f9e9a', '#4fe0d8', '#c8fffb'], knolle: ['#8c5f2b', '#d2a155', '#f0cd8b'],
  };
  for (const [name, farben] of Object.entries(erze)) {
    male(name, erz(stein, farben));
    male(`${name}-tief`, erz(schiefer, farben));
  }
  male('knolle-erde', erz(erde, erze.knolle));

  // Nur für die Minispiele
  male('unterwelt', korn(['#4a1414', '#5c1c1a', '#6e2622', '#7e322a'], 21));
  male('wiese', korn(['#4f8a33', '#57953a', '#5f9f40', '#69aa48'], 22));
  male('weg', korn(['#a08048', '#ab8b52', '#b6965c', '#c2a269'], 23));
}
/** Alle Texturen als kleine Flächen, auch ohne die große Blockwelt nutzbar. */
export function ladeTexturen() {
  if (!textur.stein) baueTexturen();
  return textur;
}

/* ---------- Welt ---------- */
let mitglieder = [];
let liveIds = new Set();

function erzBei(x, y, tief) {
  // Je Feld von 7x6 Blöcken höchstens eine Ader
  const [fx, fy] = [Math.floor(x / 7), Math.floor(y / 6)];
  if (zufall(fx, fy, 40) > 0.62) return null;
  const [mx, my] = [fx * 7 + 2 + Math.floor(zufall(fx, fy, 41) * 3), fy * 6 + 2 + Math.floor(zufall(fx, fy, 42) * 2)];
  const abstand = Math.abs(x - mx) + Math.abs(y - my);
  if (abstand > 2 || (abstand > 0 && zufall(x, y, 43) < 0.25 + abstand * 0.2)) return null;
  const arten = tief ? ['gold', 'rubin', 'diamant', 'lapis', 'knolle', 'gold'] : ['kohle', 'kohle', 'eisen', 'kupfer', 'knolle', 'eisen'];
  return aus(arten, zufall(fx, fy, 44)) + (tief ? '-tief' : '');
}

function fleckBei(x, y, tief) {
  const [fx, fy] = [Math.floor(x / 15), Math.floor(y / 11)];
  const art = zufall(fx, fy, 50);
  if (art > 0.75) return null;
  const [mx, my] = [fx * 15 + 5 + zufall(fx, fy, 51) * 5, fy * 11 + 4 + zufall(fx, fy, 52) * 3];
  const r = ((x - mx) / 4.5) ** 2 + ((y - my) / 2.6) ** 2 + (zufall(x, y, 53) - 0.5) * 0.7;
  if (r > 1) return null;
  if (art < 0.2) return 'hoehle';
  return aus(tief ? ['tuff', 'kies', 'tuff'] : ['andesit', 'granit', 'kies', 'erde'], zufall(fx, fy, 54));
}

function zeichne(buehne, canvas) {
  const block = parseFloat(getComputedStyle(buehne).getPropertyValue('--b')) || 32;
  const oben = buehne.getBoundingClientRect().top;
  const reihe = (id, kante) => Math.round((document.getElementById(id).getBoundingClientRect()[kante] - oben) / block);
  const breite = buehne.clientWidth;
  const spalten = Math.ceil(breite / block) + 1;
  const reihen = Math.ceil(buehne.clientHeight / block);
  const boden = reihe('kopf', 'bottom') - ACKERTIEFE;
  const tiefe = reihe('schatzkammer', 'top');
  const breit = matchMedia('(min-width: 69rem)').matches;
  const burg = breit ? Math.min(spalten - BURG - 2, Math.round(breite / 2 / block) + 2) : Math.floor((breite / block - BURG) / 2);
  const burgEnde = burg + BURG;

  canvas.width = spalten * T;
  canvas.height = reihen * T;
  canvas.style.width = `${spalten * block}px`;
  canvas.style.height = `${reihen * block}px`;
  const g = canvas.getContext('2d');
  const setze = (name, x, y) => g.drawImage(textur[name], x * T, y * T);
  const flaeche = (farbe, x, y, b, h) => { g.fillStyle = farbe; g.fillRect(x, y, b, h); };
  const dunkler = (x, y, a) => flaeche(`rgba(8, 5, 14, ${a})`, x * T, y * T, T, T);
  const lichter = [];
  const vorn = []; // steht vor der Burg
  const liegenderStamm = (x, y) => vorn.push(['stirnholz', x, y]);

  // Himmel, Sterne und Hügel in der Ferne
  ['#141634', '#181b3e', '#1d2148', '#252853', '#30305e', '#3e3a67'].forEach((f, i, alle) => {
    const h = Math.ceil((boden * T) / alle.length);
    flaeche(f, 0, i * h, canvas.width, h + T * 3);
  });
  for (let i = 0; i < spalten * 1.4; i++) {
    const gross = zufall(i, 3, 60) < 0.2 ? 3 : 2;
    flaeche(zufall(i, 4, 60) < 0.5 ? '#c9cbe6' : '#8d90b8', Math.floor(zufall(i, 1, 60) * canvas.width), Math.floor(zufall(i, 2, 60) * boden * T * 0.75), gross, gross);
  }
  for (const [farbe, hoehe, weite, s] of [['#2b2c57', 8, 9, 61], ['#23254a', 5, 6, 62]]) {
    for (let x = 0; x < spalten; x++) {
      const h = Math.round(1 + welle(x, s, weite) * hoehe);
      flaeche(farbe, x * T, (boden - h) * T, T, (h + 3) * T);
    }
  }

  // Platz links neben dem Videofenster: Dort wächst der Baum, der gefällt wird.
  const fenster = document.querySelector('.kopf-text').getBoundingClientRect();
  const [fensterLinks, fensterRechts] = [fenster.left / block, fenster.right / block];
  const baum = breit && fensterLinks >= 7 ? Math.max(3, Math.floor(fensterLinks / 2) - 1) : null;

  // Oberfläche: flach bei Burg und Acker, sonst hügelig
  const acker = burg - 13;
  const flach = (x) => x >= acker - 1 && x <= burgEnde + 1;
  const oberkante = Array.from({ length: spalten }, (_, x) => {
    const weg = x < acker ? acker - x : x - burgEnde;
    return flach(x) ? boden : boden - Math.min(Math.floor(weg / 2), Math.round(welle(x, 63, 5) * 4));
  });
  if (baum) oberkante.fill(oberkante[baum], baum - 2, baum + 4);
  else if (breit) oberkante.fill(boden, 0, acker);

  // Alles unter der Erde
  for (let x = 0; x < spalten; x++) {
    const steinAb = boden + 5 + Math.round(welle(x, 64, 4) * 4);
    const tiefAb = tiefe + Math.round(welle(x, 65, 4) * 3);
    for (let y = oberkante[x]; y < reihen; y++) {
      if (y >= reihen - 1 || (y >= reihen - 3 && zufall(x, y, 66) < (y - reihen + 4) * 0.35)) { setze('grundgestein', x, y); continue; }
      if (y >= reihen - 6 && welle(x, 67, 5) > 0.42) { setze('lava', x, y); if (y === reihen - 6 && x % 4 === 0) lichter.push([x, y, 7, '255, 110, 20']); continue; }
      const tief = y >= tiefAb || (y > tiefAb - 3 && zufall(x, y, 68) < 0.35);
      if (y === oberkante[x]) setze(x >= acker && x < burg - 1 && breit ? 'acker' : 'gras', x, y);
      else if (y < steinAb) setze(zufall(x, y, 69) < 0.05 ? 'knolle-erde' : 'erde', x, y);
      else {
        const fleck = fleckBei(x, y, tief);
        const grund = tief ? 'schiefer' : 'stein';
        if (fleck === 'hoehle') {
          setze(grund, x, y);
          dunkler(x, y, 0.72);
          if (zufall(x, y, 70) < 0.09) { setze('fackel', x, y); lichter.push([x, y, 4, '255, 170, 70']); }
        } else setze(erzBei(x, y, tief) ?? fleck ?? grund, x, y);
      }
    }
  }

  // Kartoffelacker und Bäume
  if (breit) for (let x = Math.max(0, acker); x < burg - 1; x++) setze(zufall(x, 1, 71) < 0.35 ? 'blumenkraut' : 'kraut', x, boden - 1);
  const pflanzeBaum = (x, h) => {
    const fuss = oberkante[x];
    for (let i = 1; i <= h; i++) setze('stamm', x, fuss - i);
    // Runde, gleichmäßige Krone: Breite je Reihe von oben nach unten
    [0, 1, 2, 2, 1].forEach((r, dy) => {
      for (let dx = -r; dx <= r; dx++) {
        const y = fuss - h - 2 + dy;
        setze('laub', x + dx, y);
        dunkler(x + dx, y, dy * 0.055 + (dx === r && r ? 0.12 : 0));
        if (dy < 3 && (dy === 0 || Math.abs(dx) === r)) flaeche('#6ba33e', (x + dx) * T, y * T, T, 2);
      }
    });
  };
  if (baum) pflanzeBaum(baum, 6);
  // Weitere Bäume nur dort, wo die ganze Krone zu sehen ist
  for (let x = burgEnde + 4; x + 3 <= breite / block; x += 6) pflanzeBaum(x, 5 + Math.floor(zufall(x, 3, 73) * 2));
  const holz = breit ? 2 : burg + 14;
  if (!baum) for (const [dx, dy] of [[0, 1], [1, 1], [2, 1], [1, 2]]) liegenderStamm(holz + dx, boden - dy);
  if (!breit) for (let x = burg; x < burg + 3; x++) { setze('acker', x, boden); vorn.push(['kraut', x, boden - 1]); }

  /* Arbeitsplätze für js/arbeiter.js */
  const raum = (x0, x1, y0, y1) => {
    for (let x = x0 - 1; x <= x1 + 1; x++) for (let y = y0 - 1; y <= y1 + 1; y++) {
      setze('schiefer', x, y);
      if (x >= x0 && x <= x1 && y >= y0 && y <= y1) dunkler(x, y, 0.72);
    }
  };
  const fackel = (x, y) => { setze('fackel', x, y); lichter.push([x, y, 5, '255, 170, 70']); };

  // Mine zwischen Hofstaat und Schatzkammer
  const mineOben = Math.ceil((document.getElementById('bewegung').getBoundingClientRect().bottom - oben) / block + 0.3);
  const mineUnten = Math.floor((document.getElementById('schatz-titel').getBoundingClientRect().top - oben) / block - 0.3);
  const mineHoch = Math.min(3, Math.max(2, mineUnten - mineOben));
  const mineX = Math.round((breite / block) * 0.7);
  raum(mineX - 6, mineX, mineOben, mineOben + mineHoch - 1);
  fackel(mineX - 5, mineOben + mineHoch - 2);
  for (const [name, dx, dy] of [['diamant-tief', 1, 2], ['diamant-tief', 1, 1], ['diamant-tief', 2, 2], ['diamant-tief', 2, 3], ['gold-tief', -3, 0]]) setze(name, mineX + dx, mineOben + mineHoch - dy);

  // Lavasee ganz unten
  const seeX = Math.max(1, Math.round((breite / block) * 0.45) - 3);
  const seeY = reihen - 4;
  raum(seeX, seeX + 10, seeY - 3, seeY - 1);
  for (let x = seeX + 5; x <= seeX + 10; x++) for (const y of [seeY, seeY + 1]) setze('lava', x, y);
  lichter.push([seeX + 7, seeY, 6, '255, 110, 20'], [seeX + 9, seeY, 6, '255, 110, 20']);
  fackel(seeX + 1, seeY - 2);

  // Burg: ein Turm je Mitglied
  for (let x = burg; x < burgEnde; x++) {
    for (let y = boden - 4; y < boden; y++) { setze('ziegel', x, y); dunkler(x, y, 0.22); }
    if ((x - burg) % 2 === 0) { setze('ziegel', x, boden - 5); dunkler(x, boden - 5, 0.22); }
  }
  TUERME.forEach((h, i) => {
    const x0 = burg + i * 4;
    for (let y = 1; y <= h; y++) for (let dx = 0; dx < 3; dx++) setze('ziegel', x0 + dx, boden - y);
    setze('ziegel', x0, boden - h - 1);
    setze('ziegel', x0 + 2, boden - h - 1);
    const m = mitglieder[i];
    const an = m && liveIds.has(m.id);
    const [fx, fy] = [(x0 + 1) * T, (boden - h + 1) * T];
    flaeche('#2b2529', fx + 2, fy, 12, 22);
    flaeche(an ? '#ffd45e' : '#120d16', fx + 4, fy + 2, 8, 18);
    if (an) { flaeche('#fff1b0', fx + 6, fy + 5, 4, 10); lichter.push([x0 + 1, boden - h + 1, 5, '255, 190, 80']); }
    flaeche('#2b2529', fx + 7, fy + 9, 2, 2);
    // Fahne in der Farbe des Mitglieds
    flaeche('#5a4428', fx + 7, (boden - h - 3) * T, 2, 3 * T);
    flaeche(m?.farbe ?? '#c99a5b', fx + 9, (boden - h - 3) * T + 1, 16, 10);
    flaeche('#00000030', fx + 9, (boden - h - 3) * T + 9, 16, 2);
  });
  for (let y = 1; y <= 3; y++) setze('gitter', burg + 9, boden - y);
  for (const x of [burg + 8, burg + 10]) { setze('fackel', x, boden - 3); lichter.push([x, boden - 3, 4, '255, 170, 70']); }

  for (const v of vorn) setze(...v);

  // Es wird nach unten dunkler, Fackeln und Lava leuchten.
  const nacht = g.createLinearGradient(0, boden * T, 0, canvas.height);
  nacht.addColorStop(0, 'rgba(8, 5, 14, 0)');
  nacht.addColorStop(1, 'rgba(8, 5, 14, .38)');
  g.fillStyle = nacht;
  g.fillRect(0, boden * T, canvas.width, canvas.height);
  g.globalCompositeOperation = 'lighter';
  for (const [x, y, r, farbe] of lichter) {
    const [mx, my] = [(x + 0.5) * T, (y + 0.5) * T];
    const schein = g.createRadialGradient(mx, my, 0, mx, my, r * T);
    schein.addColorStop(0, `rgba(${farbe}, .38)`);
    schein.addColorStop(1, `rgba(${farbe}, 0)`);
    g.fillStyle = schein;
    g.fillRect(mx - r * T, my - r * T, 2 * r * T, 2 * r * T);
  }

  return {
    boden, burg, weite: breite / block, himmel: breit ? 19 : 16,
    holz: baum ? { x: baum + 1.95, y: oberkante[baum], links: true } : breit ? { x: 5.9, y: oberkante[5], links: true } : { x: holz - 0.6, y: boden },
    acker: breit ? { x: burg - 1.4, y: boden, links: true } : { x: burg + 3.9, y: boden, links: true },
    mine: { x: mineX + 0.05, y: mineOben + mineHoch },
    lava: { x: seeX + 4.2, y: seeY },
  };
}

let plane = () => {};

/** gemalt bekommt nach jedem Zeichnen die Arbeitsplätze. */
export function baueWelt(gemalt) {
  const buehne = document.getElementById('welt');
  const canvas = document.createElement('canvas');
  baueTexturen();
  buehne.prepend(canvas);
  let geplant = 0;
  plane = () => { geplant ||= requestAnimationFrame(() => { geplant = 0; gemalt(zeichne(buehne, canvas)); }); };
  new ResizeObserver(plane).observe(buehne);
}

/** Burgfenster leuchten, wenn das Mitglied streamt. */
export function setzeBurg(alle, live) {
  mitglieder = alle;
  liveIds = new Set(live.map((m) => m.id));
  plane();
}
