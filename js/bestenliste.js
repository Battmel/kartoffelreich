// Rangliste der Minispiele. Die Datenbank (Supabase) wird mit datenbank/bestenliste.sql eingerichtet,
// Adresse und öffentlicher Schlüssel stehen in data/bestenliste.json. Fehlen sie,
// gilt die Rangliste nur auf dem eigenen Gerät.
import { el, ladeJson } from './hilfen.js';

const NAME = 'kor-spitzname';
const zugang = ladeJson('data/bestenliste.json').then(pruefeZugang).catch(() => null);

function pruefeZugang({ url = '', schluessel = '' }) {
  if (!/^https:\/\/[\w-]+\.supabase\.co\/?$/.test(url) || !schluessel) return null;
  // Geheime Schlüssel dürfen nie auf einer Webseite stehen.
  let rolle = '';
  try { rolle = JSON.parse(atob(schluessel.split('.')[1])).role; } catch { /* neues Schlüsselformat */ }
  if (schluessel.startsWith('sb_secret_') || rolle === 'service_role') { console.error('data/bestenliste.json enthält einen GEHEIMEN Schlüssel. Bitte sofort ersetzen und in Supabase sperren.'); return null; }
  return { url: url.replace(/\/$/, ''), schluessel };
}

export async function rufe(funktion, daten = {}) {
  const z = await zugang;
  if (!z) return null;
  const antwort = await fetch(`${z.url}/rest/v1/rpc/${funktion}`, {
    method: 'POST',
    headers: { apikey: z.schluessel, 'Content-Type': 'application/json' },
    body: JSON.stringify(daten),
  });
  if (!antwort.ok) throw new Error(`Bestenliste: HTTP ${antwort.status}`);
  return antwort.json();
}

export const istEingerichtet = async () => Boolean(await zugang);
export const holeListe = async (spiel, zeitraum) => ((await zugang) ? rufe('kor_liste', { p_spiel: spiel, p_zeitraum: zeitraum }) : eigeneListe(spiel, zeitraum));

/* ---------- Rangliste auf diesem Gerät, solange es keine Datenbank gibt ---------- */
const EIGENE = 'kor-rangliste';
function liesEigene() { try { return JSON.parse(localStorage.getItem(EIGENE)) ?? {}; } catch { return {}; } }
function eigeneListe(spiel, zeitraum) {
  const ab = new Date();
  ab.setHours(0, 0, 0, 0);
  if (zeitraum === 'woche') ab.setDate(ab.getDate() - ((ab.getDay() + 6) % 7));
  const beste = new Map(); // jeder Name einmal, mit seinem besten Ergebnis
  for (const e of [...(liesEigene()[spiel] ?? [])].sort((a, b) => b.punkte - a.punkte)) {
    if ((zeitraum === 'gesamt' || e.zeit >= ab.getTime()) && !beste.has(e.name.toLowerCase())) beste.set(e.name.toLowerCase(), e);
  }
  return [...beste.values()].slice(0, 10).map((e, i) => ({ platz: i + 1, name: e.name, punkte: e.punkte }));
}
function trageEigeneEin(spiel, roh, punkte) {
  const name = roh.trim().replace(/\s+/g, ' ');
  if (!/^[A-Za-zÄÖÜäöüß0-9 _.-]{2,16}$/.test(name) || !/[A-Za-zÄÖÜäöüß]/.test(name)) return { ok: false, grund: 'Bitte 2 bis 16 Buchstaben oder Zahlen.' };
  const alle = liesEigene();
  alle[spiel] = [...(alle[spiel] ?? []), { name, punkte, zeit: Date.now() }].sort((a, b) => b.punkte - a.punkte).slice(0, 100);
  try { localStorage.setItem(EIGENE, JSON.stringify(alle)); } catch { return { ok: false, grund: 'Dein Browser lässt das Speichern nicht zu.' }; }
  return { ok: true, platz: eigeneListe(spiel, 'woche').find((e) => e.name.toLowerCase() === name.toLowerCase())?.platz };
}
export const holeKoenig = () => rufe('kor_koenig');

/** Meldet dem Server den Beginn einer Runde. Er misst selbst, wie lange sie gedauert hat. */
export function starteLauf(spiel) {
  // Das Klickerspiel läuft über Tage, deshalb behält es seine Startmarke.
  const ablage = `kor-lauf-${spiel.id}`;
  if (spiel.dauerhaft) { try { const alt = localStorage.getItem(ablage); if (alt) return Promise.resolve(alt); } catch { /* ohne Speicher */ } }
  return rufe('kor_start', { p_spiel: spiel.id }).then((lauf) => {
    if (lauf && spiel.dauerhaft) { try { localStorage.setItem(ablage, lauf); } catch { /* ohne Speicher */ } }
    return lauf;
  }).catch(() => null);
}

/** Feld für den Spitznamen auf dem Endbildschirm. */
export function eintragefeld(spiel, punkte, lauf) {
  const huelle = el('div', { class: 'eintragen' });
  zugang.then((z) => {
    if (punkte <= 0) return;
    let name = '';
    try { name = localStorage.getItem(NAME) ?? ''; } catch { /* ohne Speicher */ }
    const feld = el('input', { type: 'text', maxlength: 16, required: true, autocomplete: 'off', placeholder: 'Spitzname', 'aria-label': 'Dein Name für die Rangliste', value: name });
    const knopf = el('button', { class: 'knopf klein', type: 'submit' }, 'In die Rangliste');
    const meldung = el('p', { role: 'status' });
    const form = el('form', {}, el('strong', {}, 'Trag deinen Namen ein:'), feld, knopf);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      knopf.disabled = true;
      meldung.textContent = 'Der Bote reitet los …';
      try {
        const marke = z && await lauf;
        const r = !z ? trageEigeneEin(spiel.id, feld.value, punkte) : marke ? await rufe('kor_eintragen', { p_lauf: marke, p_name: feld.value, p_punkte: punkte }) : { ok: false, grund: 'Diese Runde wurde ohne Verbindung gestartet. Spiel noch eine!' };
        meldung.textContent = r.ok ? `Eingetragen! ${r.platz ? `Du bist diese Woche auf Platz ${r.platz}.` : 'Für die Top 10 reicht es noch nicht.'}` : r.grund;
        if (r.ok) { form.hidden = true; document.dispatchEvent(new Event('kor-eingetragen')); try { localStorage.setItem(NAME, feld.value.trim()); } catch { /* ohne Speicher */ } }
        else knopf.disabled = false;
      } catch { meldung.textContent = 'Der Bote ist im Matsch stecken geblieben. Versuch es gleich nochmal.'; knopf.disabled = false; }
    });
    huelle.append(form, meldung);
  });
  return huelle;
}
