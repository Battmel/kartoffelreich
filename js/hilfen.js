// Kleine Helfer, die alle Bereiche nutzen.

/** Baut ein Element. Texte landen immer als textContent, nie als HTML. */
export function el(tag, attribute = {}, ...kinder) {
  const knoten = document.createElement(tag);
  for (const [name, wert] of Object.entries(attribute)) {
    if (wert == null || wert === false) continue;
    if (name === 'klick') knoten.addEventListener('click', wert);
    else knoten.setAttribute(name, wert === true ? '' : wert);
  }
  knoten.append(...kinder.filter((k) => k != null && k !== false));
  return knoten;
}

const SVG = 'http://www.w3.org/2000/svg';
export function svg(tag, attribute = {}, ...kinder) {
  const knoten = document.createElementNS(SVG, tag);
  for (const [name, wert] of Object.entries(attribute)) knoten.setAttribute(name, wert);
  knoten.append(...kinder);
  return knoten;
}

export async function ladeJson(pfad) {
  const antwort = await fetch(pfad, { cache: 'no-cache' });
  if (!antwort.ok) throw new Error(`${pfad}: HTTP ${antwort.status}`);
  return antwort.json();
}

export function datumText(iso) {
  const datum = /^\d{4}-\d{2}-\d{2}$/.test(iso ?? '') ? new Date(`${iso}T12:00:00`) : null;
  if (!datum || Number.isNaN(datum.getTime())) return '';
  return datum.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/ /g, '\u00a0');
}

export function vorZeit(ms) {
  const minuten = Math.max(0, Math.round(ms / 60000));
  if (minuten < 1) return 'gerade eben';
  const f = new Intl.RelativeTimeFormat('de', { numeric: 'always' });
  if (minuten < 60) return f.format(-minuten, 'minute');
  if (minuten < 60 * 48) return f.format(-Math.round(minuten / 60), 'hour');
  return f.format(-Math.round(minuten / 1440), 'day');
}

export function aufzaehlen(namen) {
  return new Intl.ListFormat('de', { type: 'conjunction' }).format(namen);
}

/** Großansicht für Bilder, Clips und Streams. Fremde Player laden erst hier. */
export function zeigeBuehne({ titel, inhalt, text = '', link = '' }) {
  const dialog = document.getElementById('buehne');
  document.getElementById('buehne-titel').textContent = titel;
  document.getElementById('buehne-inhalt').replaceChildren(inhalt);
  document.getElementById('buehne-text').textContent = text;
  const anker = document.getElementById('buehne-link');
  anker.hidden = !link;
  if (link) anker.href = link;
  dialog.showModal();
}

export function richteBuehneEin() {
  const dialog = document.getElementById('buehne');
  document.getElementById('buehne-zu').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  // Inhalt entfernen, sonst läuft der Ton weiter.
  dialog.addEventListener('close', () => document.getElementById('buehne-inhalt').replaceChildren());
}

export function einbettung(url, titel) {
  return el('iframe', { src: url, title: titel, allow: 'autoplay; fullscreen; encrypted-media', allowfullscreen: true });
}
