// Musikvideo im Seitenkopf. Startet nie von selbst und lädt erst beim ersten Abspielen.

const zeit = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// Lautstärke der ganzen Seite: Song und eigene MP4-Clips. Die Player von Twitch,
// YouTube und TikTok haben ihren eigenen Regler und lassen sich von hier nicht steuern.
const SPEICHER = 'kartoffelreich-lautstaerke';
const ton = { wert: 50, stumm: false };
try {
  const alt = JSON.parse(localStorage.getItem(SPEICHER));
  if (alt && alt.wert >= 0 && alt.wert <= 100) Object.assign(ton, { wert: Number(alt.wert), stumm: Boolean(alt.stumm) });
} catch { /* ohne Speicher gilt der Startwert */ }

export function stelleLautstaerkeEin(medium) {
  medium.volume = ton.wert / 100;
  medium.muted = ton.stumm || ton.wert === 0;
}

function richteLautstaerkeEin(lied) {
  const [regler, stumm, wert] = ['lied-laut', 'stumm', 'laut-wert'].map((id) => document.getElementById(id));
  const zeige = () => {
    const aus = ton.stumm || ton.wert === 0;
    regler.value = ton.stumm ? 0 : ton.wert;
    regler.style.setProperty('--p', `${regler.value}%`);
    regler.setAttribute('aria-valuetext', aus ? 'stumm' : `${ton.wert} Prozent`);
    wert.textContent = aus ? 'Stumm' : `${ton.wert} %`;
    stumm.classList.toggle('aus', aus);
    stumm.setAttribute('aria-label', aus ? 'Ton einschalten' : 'Ton ausschalten');
    stelleLautstaerkeEin(lied);
    try { localStorage.setItem(SPEICHER, JSON.stringify(ton)); } catch { /* nicht schlimm */ }
  };
  regler.addEventListener('input', () => { ton.wert = Number(regler.value); ton.stumm = false; zeige(); });
  stumm.addEventListener('click', () => {
    if (ton.wert === 0) { ton.wert = 50; ton.stumm = false; } else ton.stumm = !ton.stumm;
    zeige();
  });
  zeige();
}

export function richteMusikEin() {
  const $ = (id) => document.getElementById(id);
  const [spieler, lied, knopf, mini, verlauf, uhr] = ['musik', 'lied', 'lied-knopf', 'lied-mini', 'lied-verlauf', 'lied-zeit'].map($);
  const laenge = () => (Number.isFinite(lied.duration) ? lied.duration : Number(spieler.dataset.sekunden));

  const zeigeZeit = () => {
    verlauf.max = Math.floor(laenge());
    verlauf.value = lied.currentTime;
    verlauf.style.setProperty('--p', `${(lied.currentTime / laenge()) * 100}%`);
    verlauf.setAttribute('aria-valuetext', `${zeit(lied.currentTime)} von ${zeit(laenge())}`);
    uhr.textContent = `${zeit(lied.currentTime)} / ${zeit(laenge())}`;
  };

  let sichtbar = true;
  const zeigeZustand = () => {
    const laeuft = !lied.paused;
    spieler.classList.toggle('laeuft', laeuft);
    knopf.setAttribute('aria-label', laeuft ? 'Musikvideo anhalten' : 'Musikvideo abspielen');
    mini.hidden = !laeuft || sichtbar;
  };

  const umschalten = async () => {
    if (!lied.paused) { lied.pause(); return; }
    try { await lied.play(); } catch (fehler) {
      if (fehler.name === 'AbortError') return; // zu schnell wieder angehalten
      console.error(fehler);
      uhr.textContent = 'Video nicht abspielbar';
    }
  };

  richteLautstaerkeEin(lied);
  knopf.addEventListener('click', umschalten);
  // Im Vollbild übernimmt die Steuerung des Browsers, sonst würde ein Klick doppelt zählen.
  lied.addEventListener('click', () => { if (!lied.controls) umschalten(); });
  $('lied-gross').addEventListener('click', () => {
    if (lied.requestFullscreen) lied.requestFullscreen().catch(console.error);
    else lied.webkitEnterFullscreen?.(); // iPhone
    if (lied.paused) umschalten();
  });
  document.addEventListener('fullscreenchange', () => { lied.controls = document.fullscreenElement === lied; });
  mini.addEventListener('click', () => { lied.pause(); knopf.focus({ preventScroll: true }); });
  verlauf.addEventListener('input', () => { lied.currentTime = Number(verlauf.value); zeigeZeit(); });
  for (const e of ['play', 'pause', 'ended']) lied.addEventListener(e, zeigeZustand);
  for (const e of ['timeupdate', 'loadedmetadata']) lied.addEventListener(e, zeigeZeit);

  // Ist der Spieler aus dem Bild gescrollt, bleibt unten rechts ein Knopf zum Anhalten.
  new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; zeigeZustand(); }).observe(spieler);
  // Öffnet jemand einen Clip oder Stream, soll der Song nicht dazwischensingen.
  new MutationObserver(() => { if ($('buehne').open && $('buehne-inhalt').querySelector('iframe, video')) lied.pause(); })
    .observe($('buehne'), { attributes: true, attributeFilter: ['open'] });

  zeigeZeit();
  zeigeZustand();
  spieler.hidden = false;
}
