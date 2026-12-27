// Baut aus einer Minecraft-Skin-Datei (64x64 oder 64x32) eine 3D-Figur aus CSS-Flächen.
// Die Bewegungen stehen in css/style.css unter "3D-Figuren".
import { el } from './hilfen.js';

const START_DREHUNG = -28;

// Maße in Skin-Pixeln: Breite, Höhe, Tiefe | Position links/oben | Textur-Ecke: Grundschicht, zweite Schicht
function koerperteile(schmal, alt) {
  const arm = schmal ? 3 : 4;
  return [
    { teil: 'haupt', w: 8, h: 8, d: 8, x: 4, y: 0, uv: [0, 0], mantel: [32, 0], dicke: 1 },
    { teil: 'rumpf', w: 8, h: 12, d: 4, x: 4, y: 8, uv: [16, 16], mantel: [16, 32] },
    { teil: 'arm-r', w: arm, h: 12, d: 4, x: 4 - arm, y: 8, uv: [40, 16], mantel: [40, 32] },
    { teil: 'arm-l', w: arm, h: 12, d: 4, x: 12, y: 8, uv: alt ? [40, 16] : [32, 48], mantel: [48, 48], spiegeln: alt },
    { teil: 'bein-r', w: 4, h: 12, d: 4, x: 4, y: 20, uv: [0, 16], mantel: [0, 32] },
    { teil: 'bein-l', w: 4, h: 12, d: 4, x: 8, y: 20, uv: alt ? [0, 16] : [16, 48], mantel: [0, 48], spiegeln: alt },
  ];
}

const u = (n) => `calc(var(--u) * ${n})`;

function quader({ w, h, d, spiegeln }, [tu, tv], klasse) {
  const seiten = [
    // Name, Breite, Höhe, Textur x, Textur y, Drehung, Abstand zur Mitte
    ['vorn', w, h, tu + d, tv + d, '', d / 2],
    ['hinten', w, h, tu + 2 * d + w, tv + d, 'rotateY(180deg)', d / 2],
    ['rechts', d, h, tu, tv + d, 'rotateY(-90deg)', w / 2],
    ['links', d, h, tu + d + w, tv + d, 'rotateY(90deg)', w / 2],
    ['oben', w, d, tu + d, tv, 'rotateX(90deg)', h / 2],
    ['unten', w, d, tu + d + w, tv, 'rotateX(-90deg) scaleY(-1)', h / 2],
  ];
  return el('div', { class: klasse }, ...seiten.map(([name, b, ho, x, y, drehung, abstand]) => {
    const f = el('i', { class: name });
    Object.assign(f.style, {
      width: u(b), height: u(ho), left: u((w - b) / 2), top: u((h - ho) / 2),
      backgroundPosition: `${u(-x)} ${u(-y)}`,
      transform: `${drehung} translateZ(${u(abstand)})${spiegeln ? ' scaleX(-1)' : ''}`,
    });
    return f;
  }));
}

export function skinQuelle(m) {
  const name = (m.minecraft ?? '').trim();
  return m.skinDatei || (name && `https://minotar.net/skin/${encodeURIComponent(name)}`);
}

/** Nur der Körper, ohne Drehen und Beschriftung. */
export function baueKoerper(quelle, texturHoehe, schmal = false) {
  const alt = texturHoehe === 32;
  const figur = el('div', { class: 'figur' }, ...koerperteile(schmal, alt).map((t) => {
    const glied = el('div', { class: `glied ${t.teil}` }, quader(t, t.uv, 'schicht'));
    Object.assign(glied.style, { width: u(t.w), height: u(t.h), left: u(t.x), top: u(t.y) });
    if (!alt || t.teil === 'haupt') {
      const mantel = quader(t, t.mantel, 'schicht mantel');
      const plus = t.dicke ?? 0.5;
      mantel.style.transform = `scale3d(${1 + plus / t.w}, ${1 + plus / t.h}, ${1 + plus / t.d})`;
      glied.append(mantel);
    }
    return glied;
  }));
  figur.style.setProperty('--skin', `url("${quelle}")`);
  figur.style.setProperty('--skin-h', alt ? 32 : 64);
  return figur;
}

export function baueFigur(quelle, texturHoehe, { name, schmal = false }) {
  const figur = baueKoerper(quelle, texturHoehe, schmal);
  const buehne = el('div', {
    class: 'figur-buehne', tabindex: 0, role: 'img',
    'aria-label': `3D-Skin von ${name}, mit den Pfeiltasten links und rechts drehbar`,
  }, figur);

  let winkel = START_DREHUNG;
  const drehe = (grad) => { winkel += grad; figur.style.setProperty('--dreh', `${winkel}deg`); };
  drehe(0);

  let letztesX = null;
  buehne.addEventListener('pointerdown', (e) => { letztesX = e.clientX; buehne.setPointerCapture(e.pointerId); });
  buehne.addEventListener('pointermove', (e) => {
    if (letztesX === null) return;
    drehe((e.clientX - letztesX) * 0.9);
    letztesX = e.clientX;
  });
  for (const ende of ['pointerup', 'pointercancel']) buehne.addEventListener(ende, () => { letztesX = null; });
  buehne.addEventListener('keydown', (e) => {
    const grad = { ArrowLeft: -20, ArrowRight: 20 }[e.key];
    if (grad) { e.preventDefault(); drehe(grad); }
  });
  return buehne;
}

/** Schalter für alle Figuren. Wer im System weniger Bewegung wünscht, startet mit stehenden Figuren. */
export function richteBewegungEin(knopf, ...bereiche) {
  let ruht = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const zeige = () => {
    for (const b of bereiche) b.classList.toggle('ruhe', ruht);
    knopf.textContent = ruht ? 'Figuren bewegen' : 'Figuren anhalten';
  };
  knopf.addEventListener('click', () => { ruht = !ruht; zeige(); });
  zeige();
}
