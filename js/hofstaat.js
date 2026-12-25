// Die fünf Karten, die Türme der Burg und alles, was sich mit dem Live-Status ändert.
import { el, svg, vorZeit, aufzaehlen, zeigeBuehne, einbettung } from './hilfen.js';
import { baueFigur, richteBewegungEin } from './figur.js';

// Mitte und Oberkante der fünf Türme in assets/img/szene.png
const TUERME = [[176, 52], [208, 44], [240, 30], [272, 44], [304, 52]];
const MARKEN = { live: 'LIVE', offline: 'Offline', unbekannt: 'Status unbekannt' };
const twitchUrl = (m) => `https://www.twitch.tv/${encodeURIComponent(m.twitch)}`;

function twitchZeichen() {
  return svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' },
    svg('path', { fill: 'currentColor', 'fill-rule': 'evenodd', d: 'M5 1 1 5v14h5v4l4-4h4l9-9V1H5Zm16 8-4 4h-4l-3.500 3.500V13H6V3h15v6ZM16 5h2v5h-2V5Zm-5 0h2v5h-2V5Z' }));
}

/** Zeigt sofort das Ersatzbild und tauscht es gegen die 3D-Figur, sobald der Skin geladen ist. */
function skinBild(m) {
  const bild = el('img', { src: m.ersatzSkin, alt: `Spielfigur von ${m.name}`, class: 'pixel', width: 160, height: 360 });
  const name = (m.minecraft ?? '').trim();
  const quelle = m.skinDatei || (name && `https://minotar.net/skin/${encodeURIComponent(name)}`);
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

  document.getElementById('tuerme').replaceChildren(...mitglieder.slice(0, TUERME.length).map((m, i) => {
    const [x, y] = TUERME[i];
    const f = y - 20;
    return svg('g', { class: 'turm', id: `turm-${m.id}` },
      svg('rect', { class: 'schein', x: x - 6, y: y + 3, width: 12, height: 15 }),
      svg('rect', { class: 'fenster', x: x - 2, y: y + 7, width: 4, height: 7 }),
      svg('path', { class: 'fahne-a', fill: m.farbe, d: `M${x + 1} ${f}h9v2h-2v2h2v2h-9z` }),
      svg('path', { class: 'fahne-b', fill: m.farbe, d: `M${x + 1} ${f}h3v1h6v2h-2v2h2v2h-6v-1h-3z` }));
  }));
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
    default: return [`Zuletzt bestätigt: ${vorZeit(status.alter)}`, false];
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
    document.getElementById(`turm-${m.id}`)?.classList.toggle('an', zustand === 'live');
  }

  const live = mitglieder.filter((m) => zustandVon(m).zustand === 'live');
  const leiste = document.getElementById('liveleiste');
  leiste.hidden = live.length === 0;
  leiste.replaceChildren(...live.map((m) => el('div', { class: 'live-eintrag' },
    el('p', {}, el('strong', {}, `${m.name} ist live`), zustandVon(m).titel ? `: ${zustandVon(m).titel}` : ''),
    el('div', { class: 'taten' },
      el('button', { class: 'knopf klein', type: 'button', 'aria-label': `Stream von ${m.name} hier ansehen`, klick: () => zeigeStream(m) }, 'Hier ansehen'),
      el('a', { class: 'knopf klein', href: twitchUrl(m), target: '_blank', rel: 'noopener', 'aria-label': `Stream von ${m.name} auf Twitch öffnen` }, 'Auf Twitch öffnen')))));

  const funk = document.getElementById('burgfunk');
  if (live.length) funk.textContent = `In der Burg brennt Licht: ${aufzaehlen(live.map((m) => m.name))} ${live.length > 1 ? 'sind' : 'ist'} live.`;
  else if (mitglieder.every((m) => zustandVon(m).zustand === 'offline')) funk.textContent = 'Die Burg ist dunkel: Gerade streamt niemand.';
  else funk.textContent = 'Wer streamt, hat in der Burg Licht an.';
}
