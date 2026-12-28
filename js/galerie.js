// Schatzkammer: Filter und Galerie aus data/media.json.
import { el, svg, datumText, aufzaehlen, zeigeBuehne, einbettung } from './hilfen.js';
import { stelleLautstaerkeEin } from './musik.js';
import { deuteClip, istErlaubt } from './medien.js';

const REIHENFOLGE = ['zomecrash', 'battmel', 'pat', 'jenny', 'kim'];
const TYPEN = [['alle', 'Alles'], ['bild', 'Bilder'], ['clip', 'Clips'], ['twitch', 'Twitch'], ['youtube', 'YouTube'], ['tiktok', 'TikTok']];
const HERKUNFT = { twitch: 'Twitch-Clip', youtube: 'YouTube-Video', tiktok: 'TikTok-Video', tiktokprofil: 'TikTok-Profil', video: 'Video', link: 'Externer Clip' };
const PORTION = 24; // so viele Karten auf einmal
const wahl = { mitglied: 'alle', typ: 'alle' };

/** "etwa" ist ein ungefähres Datum: nur zum Sortieren, es wird nicht angezeigt. */
const zeitpunkt = (e) => String(e.datum || e.etwa || '');
const alsListe = (wert) => (Array.isArray(wert) ? wert : [wert]).filter(Boolean);

/** Nimmt nur Einträge, die sich sicher anzeigen lassen; der Rest wird in der Konsole gemeldet. */
function pruefe(eintraege) {
  const gesehen = new Set(); // von Hand eingetragene Clips gewinnen gegen automatisch geholte
  return eintraege.flatMap((e) => {
    const clip = e?.typ === 'clip' ? deuteClip(e.src) : null;
    const ok = e && (clip || (e.typ === 'bild' && istErlaubt(e.src)));
    if (!ok) { console.warn('media.json: Eintrag übersprungen', e); return []; }
    const schluessel = clip?.link ?? e.src;
    if (gesehen.has(schluessel)) return [];
    gesehen.add(schluessel);
    return [{ ...e, clip, mitglied: alsListe(e.mitglied) }];
  }).sort((a, b) => Boolean(b.oben) - Boolean(a.oben) || zeitpunkt(b).localeCompare(zeitpunkt(a)));
}

function oeffne(e) {
  const titel = e.titel || (e.typ === 'clip' ? 'Clip' : 'Bild');
  if (e.clip?.art === 'link') { window.open(e.clip.link, '_blank', 'noopener'); return; }
  let inhalt;
  if (e.typ === 'bild') inhalt = el('img', { src: e.src, alt: e.alt || titel });
  else if (e.clip.embed) {
    inhalt = einbettung(e.clip.embed, titel);
    inhalt.classList.toggle('hochkant', Boolean(e.clip.hochkant));
  }
  else {
    inhalt = el('video', { src: e.clip.link, controls: true, autoplay: true, playsinline: true });
    stelleLautstaerkeEin(inhalt);
  }
  zeigeBuehne({ titel, inhalt, text: e.beschreibung ?? '', link: e.clip?.link ?? e.src });
}

function vorschau(e) {
  const titel = e.titel || '';
  const bildquelle = e.typ === 'bild' ? e.src : istErlaubt(e.vorschau) ? e.vorschau : null;
  if (bildquelle) {
    const bild = el('img', { src: bildquelle, alt: '', loading: 'lazy' });
    bild.addEventListener('error', () => bild.replaceWith(`Bild nicht gefunden: ${titel}`), { once: true });
    return bild;
  }
  if (e.clip.art === 'video') return el('video', { src: `${e.clip.link}#t=0.1`, preload: 'metadata', muted: true, playsinline: true, tabindex: -1 });
  return el('span', { class: 'ohne-bild' }, HERKUNFT[e.clip.art]);
}

function karte(e, namen) {
  const istClip = e.typ === 'clip';
  const titel = e.titel || (istClip ? 'Clip' : 'Bild');
  const wer = aufzaehlen(e.mitglied.map((id) => namen.get(id) ?? id));
  return el('li', { class: 'schatz' },
    el('button', { class: 'schatz-bild', type: 'button', 'aria-label': `${titel} ${istClip ? 'abspielen' : 'vergrößern'}`, klick: () => oeffne(e) },
      vorschau(e),
      istClip && el('span', { class: 'spielknopf' }, svg('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true' }, svg('path', { d: 'M3 1h3v2h3v2h3v2h2v2h-2v2H9v2H6v2H3z' }))),
      e.beispiel && el('span', { class: 'beispiel' }, 'Beispiel')),
    el('div', { class: 'schatz-text' },
      el('h3', {}, titel),
      el('p', { class: 'wer' }, [istClip ? HERKUNFT[e.clip.art] : 'Bild', wer, datumText(e.datum)].filter(Boolean).join(', ')),
      e.beschreibung && el('p', { class: 'was' }, e.beschreibung)));
}

/** Ersatz, solange für ein TikTok-Konto noch keine einzelnen Videos geholt wurden. */
const tiktokProfile = (mitglieder, roh) => mitglieder.filter((m) => m.tiktok && !roh.some((e) => e?.quelle === `tiktok:${m.id}`)).map((m) => ({
  typ: 'clip', oben: true, titel: `TikToks von ${m.name}`, mitglied: [m.id],
  src: `https://www.tiktok.com/@${m.tiktok.trim().replace(/^@/, '')}`, beschreibung: 'Immer die neuesten Videos.',
}));

export function baueGalerie(roh, mitglieder) {
  const eintraege = pruefe([...tiktokProfile(mitglieder, roh), ...roh]);
  const namen = new Map(mitglieder.map((m) => [m.id, m.name]));
  const sortiert = [...mitglieder].sort((a, b) => REIHENFOLGE.indexOf(a.id) - REIHENFOLGE.indexOf(b.id));

  const mehr = document.getElementById('mehr');
  let grenze = PORTION;
  const zeichne = () => {
    const treffer = eintraege.filter((e) => (wahl.typ === 'alle' || e.typ === wahl.typ || e.clip?.art.startsWith(wahl.typ))
      && (wahl.mitglied === 'alle' || e.mitglied.includes(wahl.mitglied)));
    document.getElementById('galerie').replaceChildren(...treffer.slice(0, grenze).map((e) => karte(e, namen)));
    mehr.hidden = treffer.length <= grenze;
    document.getElementById('anzahl').textContent = treffer.length === 1 ? '1 Fundstück' : `${treffer.length} Fundstücke`;
    const leer = document.getElementById('leer');
    leer.hidden = treffer.length > 0;
    const was = { alle: 'Beiträge', bild: 'Bilder', clip: 'Clips', twitch: 'Twitch-Clips', youtube: 'YouTube-Videos', tiktok: 'TikToks' }[wahl.typ];
    const kanaele = document.getElementById('twitch-kanaele');
    kanaele.hidden = wahl.typ !== 'twitch';
    kanaele.replaceChildren('Alle Clips direkt auf Twitch:', ...sortiert.filter((m) => wahl.mitglied === 'alle' || m.id === wahl.mitglied).map((m) =>
      el('a', { href: `https://www.twitch.tv/${encodeURIComponent(m.twitch)}/clips?range=all`, target: '_blank', rel: 'noopener' }, m.name)));
    leer.textContent = `Noch keine ${was}${wahl.mitglied === 'alle' ? '' : ` mit ${namen.get(wahl.mitglied)}`}.`;
  };

  const knoepfe = (ziel, schluessel, optionen) => {
    const gruppe = document.getElementById(ziel);
    gruppe.replaceChildren(...optionen.map(([wert, text]) => el('button', {
      type: 'button', 'aria-pressed': String(wahl[schluessel] === wert),
      klick: (ev) => {
        wahl[schluessel] = wert;
        grenze = PORTION;
        for (const k of gruppe.children) k.setAttribute('aria-pressed', String(k === ev.currentTarget));
        zeichne();
      },
    }, text)));
  };
  mehr.addEventListener('click', () => {
    const erste = grenze;
    grenze += PORTION;
    zeichne();
    document.querySelectorAll('.schatz-bild')[erste]?.focus();
  });
  knoepfe('filter-mitglied', 'mitglied', [['alle', 'Alle'], ...sortiert.map((m) => [m.id, m.name])]);
  knoepfe('filter-typ', 'typ', TYPEN);
  zeichne();
}

export function galerieFehler() {
  const leer = document.getElementById('leer');
  leer.hidden = false;
  leer.textContent = 'Die Schatzkammer lässt sich gerade nicht öffnen: data/media.json fehlt oder enthält einen Schreibfehler.';
}
