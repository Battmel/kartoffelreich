// Live-Status: fragt Twitch direkt aus dem Browser und ergänzt Titel aus data/live-status.json.

/**
 * Twitch leitet das Vorschaubild eines Kanals auf ein Platzhalterbild um, wenn er offline ist.
 * Das braucht keinen Zugang. Ergebnis je Kanal: true, false oder null (nicht erreichbar).
 */
export async function frageTwitch(mitglieder) {
  // Twitch merkt sich jede Bildgröße bis zu 5 Minuten und meldet so lange noch "live".
  // Jede Minute eine andere Breite ergibt eine frische Antwort.
  const breite = 80 + (Math.floor(Date.now() / 60000) % 400);
  const paare = await Promise.all(mitglieder.map(async (m) => {
    const login = m.twitch.toLowerCase();
    try {
      const antwort = await fetch(`https://static-cdn.jtvnw.net/previews-ttv/live_user_${encodeURIComponent(login)}-${breite}x45.jpg`,
        { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(8000) });
      return [login, antwort.ok ? !antwort.redirected : null];
    } catch { return [login, null]; }
  }));
  return Object.fromEntries(paare);
}

/** Die direkte Auskunft ist frischer und geht vor. */
export function verbinde(stand, direkt) {
  const logins = Object.keys(stand.kanaele);
  if (logins.every((l) => direkt[l] == null)) return stand;
  const kanaele = Object.fromEntries(logins.map((l) => {
    if (direkt[l] == null) return [l, stand.kanaele[l]];
    if (!direkt[l]) return [l, { zustand: 'offline' }];
    return [l, stand.kanaele[l].zustand === 'live' ? stand.kanaele[l] : { zustand: 'live' }];
  }));
  return { lage: 'ok', alter: 0, kanaele };
}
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
