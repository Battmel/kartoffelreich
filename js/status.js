// Wertet data/live-status.json aus.

const STUNDE = 3600 * 1000;
// Das Skript bestätigt den Stand stündlich, solange jemand live ist, sonst alle 6 Stunden.
// Bleibt die Bestätigung aus, zeigen wir lieber "unbekannt" als etwas Falsches.
const LIVE_GILT = 3 * STUNDE;
const OFFLINE_GILT = 13 * STUNDE;

/** Ergebnis: { lage, alter, kanaele: { login: { zustand, titel, spiel } } } */
export function werteAus(roh, mitglieder, jetzt = Date.now()) {
  const kanaele = {};
  const setze = (zustand) => mitglieder.forEach((m) => { kanaele[m.twitch.toLowerCase()] = { zustand }; });
  setze('unbekannt');

  if (!roh) return { lage: 'fehler', kanaele };
  if (!roh.eingerichtet) return { lage: 'nicht-eingerichtet', kanaele };

  const alter = jetzt - Date.parse(roh.aktualisiert);
  if (!Number.isFinite(alter) || alter > OFFLINE_GILT) return { lage: 'veraltet', alter, kanaele };

  for (const login of Object.keys(kanaele)) {
    const eintrag = roh.kanaele?.[login];
    if (!eintrag) continue;
    if (!eintrag.live) kanaele[login] = { zustand: 'offline' };
    else if (alter <= LIVE_GILT) kanaele[login] = { zustand: 'live', titel: eintrag.titel, spiel: eintrag.spiel };
  }
  return { lage: 'ok', alter, kanaele };
}

/** Erfundener Stand für ?vorschau=live, damit man das Aussehen ohne Token prüfen kann. */
export function vorschauStatus(mitglieder) {
  const kanaele = Object.fromEntries(mitglieder.map((m, i) => [m.twitch.toLowerCase(),
    i % 3 === 0 ? { live: true, titel: 'Beispieltitel des Streams', spiel: 'Minecraft' } : { live: false }]));
  return { eingerichtet: true, aktualisiert: new Date().toISOString(), kanaele };
}
