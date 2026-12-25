// Die fünf Karten und alles, was sich mit dem Live-Status ändert.
import { el, svg, vorZeit, aufzaehlen, zeigeBuehne, einbettung } from './hilfen.js';
import { baueFigur, richteBewegungEin } from './figur.js';
import { setzeBurg } from './welt.js';

const MARKEN = { live: 'LIVE', offline: 'Offline', unbekannt: 'Status unbekannt' };
const twitchUrl = (m) => `https://www.twitch.tv/${encodeURIComponent(m.twitch)}`;

function twitchZeichen() {
  return svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' },
    svg('path', { fill: 'currentColor', 'fill-rule': 'evenodd', d: 'M5 1 1 5v14h5v4l4-4h4l9-9V1H5Zm16 8-4 4h-4l-3.500 3.500V13H6V3h15v6ZM16 5h2v5h-2V5Zm-5 0h2v5h-2V5Z' }));
}

/** Kopf des Skins von vorn: Gesicht und darüber die zweite Schicht. */
function gesicht(m) {
  const quelle = skinQuelle(m);
  const c = el('canvas', { class: 'gesicht', width: 8, height: 8, 'aria-hidden': 'true' });
  if (!quelle) return c;
  const bild = new Image();
  bild.onload = () => {
    const g = c.getContext('2d');
    g.drawImage(bild, 8, 8, 8, 8, 0, 0, 8, 8);
    g.drawImage(bild, 40, 8, 8, 8, 0, 0, 8, 8);
  };
  bild.src = quelle;
  return c;
}

function skinQuelle(m) {
  const name = (m.minecraft ?? '').trim();
  return m.skinDatei || (name && `https://minotar.net/skin/${encodeURIComponent(name)}`);
}

/** Zeigt sofort das Ersatzbild und tauscht es gegen die 3D-Figur, sobald der Skin geladen ist. */
function skinBild(m) {
  const bild = el('img', { src: m.ersatzSkin, alt: `Spielfigur von ${m.name}`, class: 'pixel', width: 160, height: 360 });
  const quelle = skinQuelle(m);
  if (!quelle) return bild;
  const probe = new Image();
  probe.onload = () => bild.replaceWith(baueFigur(probe.src, probe.naturalHeight, { name: m.name, schmal: m.arme === 'schmal' }));
  probe.src = quelle;
  return bild;
}

/** YouTube- und TikTok-Links, falls in data/members.json eingetragen. */
function weitereKanaele(m) {
  const links = [
    m.youtube && ['YouTube', `https://www.youtube.com/channel/${encodeURIComponent(m.youtube)}`],
    m.tiktok && ['TikTok', `https://www.tiktok.com/@${encodeURIComponent(m.tiktok.replace(/^@/, ''))}`],
  ].filter(Boolean);
  return links.length > 0 && el('p', { class: 'kanaele' }, ...links.map(([name, href]) =>
    el('a', { href, target: '_blank', rel: 'noopener', 'aria-label': `${m.name} auf ${name}, öffnet in neuem Tab` }, name)));
}

export function baueHofstaat(mitglieder) {
  document.getElementById('karten').replaceChildren(...mitglieder.map((m) => {
    const karte = el('li', { class: 'karte', id: `karte-${m.id}` },
      el('h3', {}, m.name),
      el('span', { class: 'marke unbekannt' }, MARKEN.unbekannt),
      el('div', { class: 'nische' }, skinBild(m)),
      el('a', { class: 'twitch', href: twitchUrl(m), target: '_blank', rel: 'noopener', 'aria-label': `${m.twitch}: Twitch-Kanal von ${m.name}, öffnet in neuem Tab` },
        twitchZeichen(), el('span', {}, m.twitch)),
      weitereKanaele(m),
      el('p', { class: 'sendung', hidden: true }));
    karte.style.setProperty('--f', m.farbe);
    return karte;
  }));

  const knopf = document.getElementById('bewegung');
  knopf.hidden = false;
  richteBewegungEin(knopf, document.getElementById('karten'));

  setzeBurg(mitglieder, []);
}

function zeigeStream(m) {
  zeigeBuehne({
    titel: `${m.name} live`,
    inhalt: einbettung(`https://player.twitch.tv/?channel=${encodeURIComponent(m.twitch)}&parent=${encodeURIComponent(location.hostname)}`, `Livestream von ${m.name}`),
    link: twitchUrl(m),
  });
}

function statusText(status, vorschau) {
  if (vorschau) return ['Vorschau: Dieser Live-Status ist erfunden und zeigt nur das Aussehen.', true];
  switch (status.lage) {
    case 'nicht-eingerichtet': return ['Der Live-Status ist noch nicht mit Twitch verbunden. Bis dahin verraten dir die Kanäle selbst, wer streamt.', true];
    case 'veraltet': return [`Der Live-Status ist veraltet${Number.isFinite(status.alter) ? ` (letzte Meldung ${vorZeit(status.alter)})` : ''}. Schau direkt auf den Kanälen vorbei.`, true];
    case 'fehler': return ['Der Live-Status konnte nicht geladen werden. Schau direkt auf den Kanälen vorbei.', true];
    default: return [`Live-Status zuletzt geprüft: ${vorZeit(status.alter)}`, false];
  }
}

let letzterStand = '';

export function zeigeStatus(status, mitglieder, vorschau = false) {
  const zustandVon = (m) => status.kanaele[m.twitch.toLowerCase()];
  const [text, hinweis] = statusText(status, vorschau);
  const zeile = document.getElementById('statuszeile');
  zeile.hidden = false;
  zeile.textContent = text;
  zeile.classList.toggle('hinweis', hinweis);

  // Rest nur anfassen, wenn sich etwas geändert hat (Fokus und Screenreader).
  const stand = JSON.stringify([status.lage, status.kanaele]);
  if (stand === letzterStand) return;
  letzterStand = stand;

  for (const m of mitglieder) {
    const { zustand, titel, spiel } = zustandVon(m);
    const karte = document.getElementById(`karte-${m.id}`);
    karte.classList.toggle('live', zustand === 'live');
    const marke = karte.querySelector('.marke');
    marke.className = `marke ${zustand}`;
    marke.textContent = MARKEN[zustand];
    const sendung = karte.querySelector('.sendung');
    sendung.hidden = !(zustand === 'live' && (spiel || titel));
    sendung.textContent = spiel ? `Spielt ${spiel}` : titel ?? '';
  }

  const live = mitglieder.filter((m) => zustandVon(m).zustand === 'live');
  setzeBurg(mitglieder, live);
  const leiste = document.getElementById('liveleiste');
  leiste.hidden = live.length === 0;
  leiste.replaceChildren(...live.map((m) => el('div', { class: 'live-eintrag' },
    gesicht(m),
    el('div', { class: 'blase' }, el('p', {}, el('strong', {}, `${m.name} ist live`), zustandVon(m).titel ? `: ${zustandVon(m).titel}` : ''),
    el('div', { class: 'taten' },
      el('button', { class: 'knopf klein', type: 'button', 'aria-label': `Stream von ${m.name} hier ansehen`, klick: () => zeigeStream(m) }, 'Hier ansehen'),
      el('a', { class: 'knopf klein', href: twitchUrl(m), target: '_blank', rel: 'noopener', 'aria-label': `Stream von ${m.name} auf Twitch öffnen` }, 'Auf Twitch öffnen'))))));

  const funk = document.getElementById('burgfunk');
  if (live.length) funk.textContent = `In der Burg brennt Licht: ${aufzaehlen(live.map((m) => m.name))} ${live.length > 1 ? 'sind' : 'ist'} live.`;
  else if (mitglieder.every((m) => zustandVon(m).zustand === 'offline')) funk.textContent = 'Die Burg ist dunkel: Gerade streamt niemand.';
  else funk.textContent = 'Wer streamt, hat in der Burg Licht an.';
}
