// Der gemeinsame Rahmen aller Minispiele: Start- und Endbildschirm, Punkte, Rekord, Ton, Tastatur und Touch.
// Ein Spiel liefert { id, name, kurz, anleitung, sprueche, kachel(g, w, h), start(api) }.
// start gibt { takt(dt), zeichne(g), zeiger?(art, x, y), taste?(code, gedrueckt), schluss?() } zurück.
import { el } from '../hilfen.js';
import { starteLauf, eintragefeld } from '../bestenliste.js';

/* ---------- Speicher (geht auch, wenn der Browser ihn sperrt) ---------- */
export function lies(name) { try { return localStorage.getItem(name); } catch { return null; } }
export function merke(name, wert) { try { localStorage.setItem(name, wert); } catch { /* dann eben ohne */ } }
export const rekord = (id) => Number(lies(`kor-rekord-${id}`)) || 0;

const GROSS = [[1e18, 'Trill.'], [1e15, 'Brd.'], [1e12, 'Bio.'], [1e9, 'Mrd.'], [1e6, 'Mio.']];
export function zahl(n) {
  const [teiler, name] = GROSS.find(([t]) => n >= t) ?? [];
  if (!teiler) return Math.floor(n).toLocaleString('de-DE');
  return `${(Math.floor((n / teiler) * 100) / 100).toLocaleString('de-DE')} ${name}`;
}

/* ---------- Ton: alles hier erzeugt, keine Dateien ---------- */
let klang = null;
let tonAus = lies('kor-ton-aus') === '1';
const TOENE = { // [Wellenform, Startfrequenz, Endfrequenz, Dauer, Lautstärke, Verzögerung]
  plus: [['square', 520, 780, 0.09, 0.05, 0]],
  gold: [['square', 660, 660, 0.07, 0.05, 0], ['square', 990, 990, 0.14, 0.05, 0.07]],
  muenze: [['square', 880, 1180, 0.08, 0.035, 0]],
  schlecht: [['sawtooth', 200, 80, 0.22, 0.07, 0]],
  huepf: [['triangle', 300, 520, 0.1, 0.09, 0]],
  klopf: [['triangle', 160, 60, 0.09, 0.2, 0]],
  helm: [['square', 1200, 700, 0.06, 0.04, 0]],
  schnitt: [['sawtooth', 1400, 500, 0.07, 0.03, 0]],
  schuss: [['triangle', 220, 90, 0.08, 0.06, 0]],
  bumm: [['sawtooth', 130, 35, 0.5, 0.12, 0], ['square', 70, 30, 0.45, 0.08, 0.03]],
  kauf: [['square', 440, 440, 0.05, 0.05, 0], ['square', 587, 587, 0.09, 0.05, 0.05]],
  nacht: [['triangle', 330, 165, 0.6, 0.1, 0]],
  tag: [['triangle', 262, 262, 0.12, 0.09, 0], ['triangle', 392, 392, 0.2, 0.09, 0.12]],
  ende: [['square', 392, 392, 0.14, 0.05, 0], ['square', 330, 330, 0.14, 0.05, 0.15], ['square', 220, 165, 0.4, 0.05, 0.3]],
  rekord: [['square', 523, 523, 0.1, 0.05, 0], ['square', 659, 659, 0.1, 0.05, 0.11], ['square', 784, 784, 0.1, 0.05, 0.22], ['square', 1046, 1046, 0.3, 0.05, 0.33]],
};
function ton(name) {
  if (tonAus) return;
  try {
    klang ??= new (window.AudioContext ?? window.webkitAudioContext)();
    if (klang.state === 'suspended') klang.resume();
    for (const [form, von, bis, dauer, laut, spaeter] of TOENE[name]) {
      const [o, v, t] = [klang.createOscillator(), klang.createGain(), klang.currentTime + spaeter];
      o.type = form;
      o.frequency.setValueAtTime(von, t);
      o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
      v.gain.setValueAtTime(laut, t);
      v.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
      o.connect(v).connect(klang.destination);
      o.start(t);
      o.stop(t + dauer);
    }
  } catch { /* ohne Ton weiterspielen */ }
}

/* ---------- Spielfeld ---------- */
const FEIN = 3; // Bildpunkte je Spielpixel, damit Schrift scharf bleibt
const TASTE = /^(Arrow(Left|Right|Up|Down)|Space|Enter|Key[ADWS]|(Digit|Numpad)[1-9])$/;

/** Öffnet ein Spiel in `ort` und gibt eine Funktion zum Aufräumen zurück. */
export function oeffneSpiel(spiel, ort) {
  const hoch = window.innerWidth < 700 && window.innerHeight > window.innerWidth;
  const [breite, hoehe] = spiel.format?.(hoch) ?? (hoch ? [240, 340] : [400, 240]);
  const leinwand = el('canvas', { width: breite * FEIN, height: hoehe * FEIN, 'aria-label': `Spielfeld: ${spiel.name}`, role: 'img' });
  const g = leinwand.getContext('2d');
  g.scale(FEIN, FEIN);
  g.imageSmoothingEnabled = false;
  if (spiel.scrollbar) leinwand.style.touchAction = 'manipulation';

  const punkteFeld = el('b', {}, '0');
  const rekordFeld = el('b', {}, zahl(rekord(spiel.id)));
  const zusatz = el('span', { class: 'zusatz' });
  const tonKnopf = el('button', { class: 'knopf klein', type: 'button', klick: () => { tonAus = !tonAus; merke('kor-ton-aus', tonAus ? '1' : '0'); zeigeTon(); ton('plus'); } });
  const zeigeTon = () => { tonKnopf.textContent = tonAus ? 'Ton ist aus' : 'Ton ist an'; };
  zeigeTon();

  const schirm = el('div', { class: 'schirm' });
  const leiste = el('div', { class: 'leiste' });
  const buehne = el('div', { class: 'spielfeld' }, leinwand, schirm);
  ort.style.setProperty('--verhaeltnis', breite / hoehe);
  ort.classList.toggle('mit-leiste', Boolean(spiel.scrollbar));
  ort.dataset.spiel = spiel.id;
  ort.replaceChildren(
    el('div', { class: 'spielkopf' },
      el('a', { class: 'knopf klein', href: '#' }, 'Alle Spiele'),
      el('p', { class: 'stand' }, el('span', {}, `${spiel.einheit ?? 'Punkte'} `, punkteFeld), el('span', {}, 'Rekord ', rekordFeld), zusatz),
      tonKnopf),
    buehne, leiste);

  let runde = null; // läuft gerade
  let lauf = null; // Startmarke für die Bestenliste
  let punkte = 0;
  let bild = 0;
  let vorher = 0;
  let sperre = 0;

  const zeigePunkte = () => { const t = zahl(punkte); if (punkteFeld.textContent !== t) punkteFeld.textContent = t; };

  function zeigeSchirm(titel, zeilen, knopfText) {
    const knopf = el('button', { class: 'knopf haupt-knopf', type: 'button', klick: beginne }, knopfText);
    schirm.replaceChildren(el('div', { class: 'tafel' }, el('h2', { role: 'status' }, titel), ...zeilen, knopf));
    schirm.hidden = false;
    schirm.scrollTop = 0;
    return knopf;
  }
  function sichereRekord() {
    if (punkte <= rekord(spiel.id)) return false;
    merke(`kor-rekord-${spiel.id}`, Math.floor(punkte));
    rekordFeld.textContent = zahl(punkte);
    return true;
  }

  const api = {
    breite, hoehe, hoch, ton, leiste, sichereRekord,
    punkte(n) { punkte = Math.max(0, punkte + n); zeigePunkte(); return punkte; },
    setze(n) { punkte = n; zeigePunkte(); },
    zusatz(text) { if (zusatz.textContent !== text) zusatz.textContent = text; },
    ende(titel, extra) {
      if (!runde) return;
      runde.schluss?.();
      runde.zeichne(g);
      runde = null;
      leiste.replaceChildren();
      buehne.classList.remove('laeuft');
      const alt = rekord(spiel.id);
      const neu = sichereRekord();
      ton(neu ? 'rekord' : 'ende');
      const spruch = spiel.sprueche.filter(([ab]) => punkte >= ab).at(-1)[1];
      const knopf = zeigeSchirm(titel, [
        el('p', { class: 'ergebnis' }, `${zahl(punkte)} ${spiel.einheit ?? (punkte === 1 ? 'Punkt' : 'Punkte')}`),
        el('p', {}, neu ? 'Neuer Rekord! Das Reich verneigt sich.' : `Dein Rekord: ${zahl(alt)}`),
        el('p', {}, spruch),
        extra,
        eintragefeld(spiel, Math.floor(punkte), lauf),
      ], 'Nochmal spielen');
      // Kurz sperren, damit wildes Tippen nicht sofort neu startet.
      knopf.disabled = true;
      sperre = setTimeout(() => { knopf.disabled = false; knopf.focus({ preventScroll: true }); }, 700);
    },
  };

  function beginne() {
    punkte = 0;
    zeigePunkte();
    api.zusatz('');
    schirm.hidden = true;
    leiste.replaceChildren();
    buehne.classList.add('laeuft');
    document.activeElement?.blur();
    lauf = starteLauf(spiel);
    runde = spiel.start(api);
    ton('huepf');
    vorher = performance.now();
    cancelAnimationFrame(bild);
    bild = requestAnimationFrame(takt);
  }

  function takt(jetzt) {
    const aktuell = runde;
    if (!aktuell) return;
    aktuell.takt(Math.min(0.04, Math.max(0, (jetzt - vorher) / 1000)));
    vorher = jetzt;
    if (!runde) return;
    aktuell.zeichne(g);
    bild = requestAnimationFrame(takt);
  }

  const zeiger = (art) => (e) => {
    if (!runde) return;
    if (!spiel.scrollbar) e.preventDefault();
    const r = leinwand.getBoundingClientRect();
    runde.zeiger?.(art, ((e.clientX - r.left) / r.width) * breite, ((e.clientY - r.top) / r.height) * hoehe);
  };
  leinwand.addEventListener('pointerdown', (e) => { if (runde && !spiel.scrollbar) { try { leinwand.setPointerCapture(e.pointerId); } catch { /* Finger schon weg */ } } zeiger('druck')(e); });
  leinwand.addEventListener('pointermove', zeiger('zug'));
  leinwand.addEventListener('pointerup', zeiger('los'));
  leinwand.addEventListener('pointercancel', zeiger('los'));

  const taste = (gedrueckt) => (e) => {
    if (!runde || !TASTE.test(e.code) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.('input')) return;
    if (e.target.closest?.('button, a') && (e.code === 'Space' || e.code === 'Enter')) return;
    e.preventDefault();
    if (!e.repeat) runde.taste?.(e.code, gedrueckt);
  };
  const [runter, rauf] = [taste(true), taste(false)];
  window.addEventListener('keydown', runter);
  window.addEventListener('keyup', rauf);

  spiel.kachel(g, breite, hoehe);
  zeigeSchirm(spiel.name, spiel.anleitung.map((z) => el('p', {}, z)), 'Los geht’s').focus({ preventScroll: true });

  return () => {
    runde?.schluss?.();
    if (runde && spiel.dauerhaft) sichereRekord();
    runde = null;
    clearTimeout(sperre);
    cancelAnimationFrame(bild);
    window.removeEventListener('keydown', runter);
    window.removeEventListener('keyup', rauf);
    ort.replaceChildren();
  };
}
