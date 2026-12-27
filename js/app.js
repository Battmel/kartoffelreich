import { ladeJson, richteBuehneEin } from './hilfen.js';
import { baueHofstaat, zeigeStatus } from './hofstaat.js';
import { werteAus, vorschauStatus, frageTwitch, verbinde } from './status.js';
import { baueWelt } from './welt.js';
import { baueArbeiter3D, stelleAuf } from './arbeiter.js';
import { richteMusikEin } from './musik.js';
import { baueGalerie, galerieFehler } from './galerie.js';
import { holeKoenig } from './bestenliste.js';

const STATUS_ALLE_MS = 60 * 1000;
const vorschau = new URLSearchParams(location.search).get('vorschau') === 'live';

async function aktualisiereStatus(mitglieder) {
  if (vorschau) { zeigeStatus(werteAus(vorschauStatus(mitglieder), mitglieder), mitglieder, true); return; }
  const [roh, direkt] = await Promise.all([ladeJson('data/live-status.json').catch(() => null), frageTwitch(mitglieder)]);
  zeigeStatus(verbinde(werteAus(roh, mitglieder), direkt), mitglieder);
}

/** Bester Minispieler der Woche, sobald die Bestenliste eingerichtet ist. */
async function zeigeWochenkoenig() {
  const [k] = (await holeKoenig().catch(() => null)) ?? [];
  if (!k) return;
  document.getElementById('wochenkoenig-name').textContent = k.name;
  document.getElementById('wochenkoenig').hidden = false;
}

async function start() {
  baueWelt(stelleAuf);
  richteBuehneEin();
  richteMusikEin();
  zeigeWochenkoenig();
  const [mitglieder, medien, automatisch] = await Promise.all([
    ladeJson('data/members.json'),
    ladeJson('data/media.json').catch((fehler) => { console.error(fehler); return null; }),
    ladeJson('data/auto-media.json').catch(() => []),
  ]);

  baueHofstaat(mitglieder);
  baueArbeiter3D(mitglieder);
  if (Array.isArray(medien)) baueGalerie([...medien, ...(Array.isArray(automatisch) ? automatisch : [])], mitglieder);
  else galerieFehler();

  await aktualisiereStatus(mitglieder);
  setInterval(() => { if (!document.hidden) aktualisiereStatus(mitglieder); }, STATUS_ALLE_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) aktualisiereStatus(mitglieder); });
}

start().catch((fehler) => {
  console.error(fehler);
  const zeile = document.getElementById('statuszeile');
  zeile.hidden = false;
  zeile.classList.add('hinweis');
  zeile.textContent = 'Der Hofstaat konnte nicht geladen werden: data/members.json fehlt oder enthält einen Schreibfehler.';
});
