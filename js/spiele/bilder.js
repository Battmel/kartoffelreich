// Pixelbilder und Zeichenhilfen für alle Minispiele. Alles selbst gezeichnet, keine Originaldateien.
import { ladeTexturen } from '../welt.js';
export { skinFigur, CREEPER, GEGNER, SCHWEIN, FLEDERMAUS, TNT } from './figuren.js';

export const texturen = ladeTexturen();

export const klotz = (g, farbe, x, y, b, h) => { g.fillStyle = farbe; g.fillRect(Math.round(x), Math.round(y), b, h); };
export const mische = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;

/** Zeichnet einmal auf eine eigene Fläche, z. B. für Hintergründe, die sich nicht ändern. */
export function vorlage(w, h, male) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  male(g, w, h);
  return c;
}
function sprite(zeilen, farben) {
  return vorlage(zeilen[0].length, zeilen.length, (g) => zeilen.forEach((z, y) => [...z].forEach((f, x) => { if (farben[f]) { g.fillStyle = farben[f]; g.fillRect(x, y, 1, 1); } })));
}
/** Bild mittig bei x, unten bei y. Blockfiguren bringen ihre Größe als b und h mit. */
export function stelle(g, bild, x, y, s = 1, gespiegelt = false) {
  const [b, h] = [(bild.b ?? bild.width) * s, (bild.h ?? bild.height) * s];
  g.save();
  g.imageSmoothingEnabled = Boolean(bild.b);
  g.translate(Math.round(x), Math.round(y - h));
  if (gespiegelt) g.scale(-1, 1);
  g.drawImage(bild, Math.round(-b / 2), 0, b, h);
  g.restore();
}
export function kacheln(g, bild, x, y, b, h) {
  for (let i = 0; i < b; i += 16) for (let j = 0; j < h; j += 16) g.drawImage(bild, Math.round(x + i), Math.round(y + j));
}
export function himmel(g, w, h, farben = ['#141634', '#1d2148', '#30305e', '#3e3a67'], sterne = 40) {
  farben.forEach((f, i) => klotz(g, f, 0, Math.floor((i * h) / farben.length), w, Math.ceil(h / farben.length) + 1));
  for (let i = 0; i < sterne; i++) klotz(g, i % 3 ? '#8d90b8' : '#e2e4f5', (i * 97) % w, (i * i * 13) % Math.floor(h * 0.7), 1, 1);
}

/* ---------- Kartoffel, 16x13 ---------- */
// Schräg liegende Knolle mit dunklem Rand, Licht von links oben und ein paar Augen.
const DELLEN = ['6,3', '11,2', '12,6', '3,7', '8,8', '9,5', '5,10', '13,4'];
const innen = (x, y) => {
  const [dx, dy] = [x - 7.5, y - 6];
  const [a, b] = [dx * 0.94 - dy * 0.34, dx * 0.34 + dy * 0.94];
  return (Math.abs(a) / 7.9) ** 2.4 + (Math.abs(b) / 5.1) ** 2.4 <= 1;
};
export function faerbeKnolle(haut, gift = false) {
  const ton = (t) => (t < 0 ? mische(haut, '#3a1c00', -t) : mische(haut, '#fff0b8', t));
  return vorlage(16, 13, (g) => {
    for (let y = 0; y < 13; y++) for (let x = 0; x < 16; x++) {
      if (!innen(x, y)) continue;
      const rand = !innen(x - 1, y) || !innen(x + 1, y) || !innen(x, y - 1) || !innen(x, y + 1);
      const licht = 0.42 - Math.hypot(x - 5, y - 5) * 0.075 + (((x * 7 + y * 13) % 5) - 2) * 0.035;
      let f = rand ? ton(x + y > 13 ? -0.68 : -0.5) : ton(Math.max(-0.3, licht));
      if (!rand && DELLEN.includes(`${x},${y}`)) f = gift ? '#4c6b16' : ton(-0.36);
      if (!rand && gift && (x * 5 + y * 3) % 11 === 0) f = '#b9d24a';
      klotz(g, f, x, y, 1, 1);
    }
  });
}
export const KARTOFFEL = { normal: faerbeKnolle('#d3a04a'), gold: faerbeKnolle('#ffd21e'), gift: faerbeKnolle('#8fae35', true) };

export const KRONE = sprite(['g...gg...g', 'gg.gggg.gg', 'gggggggggg', 'ggrggggrgg', 'dddddddddd'], { g: '#ffd84d', d: '#c08a1a', r: '#d41c1c' });
export const HELM = sprite(['....ssssss....', '..sshhsssss...', '.sshhsssssssd.', '.ssssssssssdd.', 'sssssssssssddd', 'dddddddddddddd'], { s: '#9aa0a8', h: '#dfe4ea', d: '#5f646c' });
export const HERZ = sprite(['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], { r: '#e02a2a', w: '#ffb0a8' });
export const HERZLEER = sprite(['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], { r: '#4a3438' });
export const MUENZE = sprite(['..gggg..', '.gwwggg.', 'gwgddggg', 'gwgdgggd', 'gggdgggd', 'ggggddgd', '.gggggd.', '..dddd..'], { g: '#ffd23e', w: '#fff3b0', d: '#b57f14' });
export const HAMMER = sprite([
  'dddddddddddd....', 'dbbbbbbbbbbdd...', 'dblblbblblbdd...', 'dbbbbbbbbbbdd...', 'dblbbblbbbbdd...', 'dbbbbbbbbbbdd...', 'dddddddddddd....', '.....dhhd.......', '.....dhhd.......', '.....dhhd.......', '.....dhhd.......', '.....dhhd.......', '.....dhhd.......', '.....dddd.......',
], { d: '#3b2712', b: '#a87f4c', l: '#8a6438', h: '#8a6438' });
export const ZAUN = sprite(['.bb......bb.', 'bbbb....bbbb', 'bdbb....bdbb', 'bdbbbbbbbdbb', 'bdbllllllbbb', 'bdbb....bdbb', 'bdbb....bdbb', 'bdbbbbbbbdbb', 'bdbllllllbbb', 'bdbb....bdbb', 'bdbb....bdbb', 'bdbb....bdbb', 'bdbb....bdbb', 'bdbb....bdbb'], { b: '#8a6438', d: '#5a4020', l: '#a87f4c' });
export const SCHILD = sprite(['bbbbbbbbbb', 'bwccccccgb', 'bcccwwcccb', 'bccwwwwccb', 'bcccwwcccb', 'bcccccccgb', '.bccccggb.', '..bccggb..', '...bggb...', '....bb....'], { b: '#1c2c66', c: '#4a78e0', g: '#2f55b0', w: '#ffffff' });
export const MAGNET = sprite(['rrr....rrr', 'rrr....rrr', 'www....www', 'rrr....rrr', 'rrr....rrr', 'rrrr..rrrr', '.rrrrrrrr.', '..rrrrrr..'], { r: '#d8281c', w: '#e8e8e8' });

/* ---------- Kleine Effekte ---------- */
/** Aufsteigende Texte wie "+10". */
export function schwebetexte() {
  let liste = [];
  return {
    neu(text, x, y, farbe = '#ffffff') { liste.push({ text, x, y, farbe, t: 0 }); },
    takt(dt) { for (const s of liste) { s.t += dt; s.y -= 24 * dt; } liste = liste.filter((s) => s.t < 0.9); },
    zeichne(g) { for (const s of liste) schrift(g, s.text, s.x, s.y, s.farbe); },
  };
}
export function schrift(g, text, x, y, farbe = '#ffffff', groesse = 10, richtung = 'center') {
  g.font = `${groesse}px Kartoffelpixel, monospace`;
  g.textAlign = richtung;
  g.fillStyle = '#000'; g.fillText(text, Math.round(x) + 1, Math.round(y) + 1);
  g.fillStyle = farbe; g.fillText(text, Math.round(x), Math.round(y));
}
/** Fliegende Bröckchen. */
export function kruemel() {
  let liste = [];
  return {
    neu(x, y, farben, n = 8, wucht = 90, b = 3, h = 3) {
      for (let i = 0; i < n; i++) liste.push({ x, y, b, h, vx: (Math.random() - 0.5) * wucht * 2, vy: -Math.random() * wucht - 20, farbe: farben[i % farben.length], t: 0, w: Math.random() * 6 });
    },
    takt(dt) { for (const p of liste) { p.t += dt; p.vy += 320 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.w += dt * 7; } liste = liste.filter((p) => p.t < 1.1); },
    zeichne(g) {
      for (const p of liste) {
        if (p.h < 6) { klotz(g, p.farbe, p.x, p.y, p.b, p.h); continue; }
        g.save(); g.translate(p.x, p.y); g.rotate(p.w); g.fillStyle = p.farbe; g.fillRect(-p.b / 2, -p.h / 2, p.b, p.h); g.restore();
      }
    },
  };
}
export function herzen(g, anzahl, x, y, von = 3) { for (let i = 0; i < von; i++) g.drawImage(i < anzahl ? HERZ : HERZLEER, x + i * 17, y, 14, 12); }
