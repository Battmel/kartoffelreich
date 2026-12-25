// Erkennt, was hinter einem Clip-Link steckt.

const HTTPS = /^https:\/\//i;
export const LOKAL = /^assets\/(uploads|auto)\/[^?#%\\:]+$/;

/** Nur https-Links und Dateien aus assets/uploads/ und assets/auto/ sind erlaubt. */
export function istErlaubt(quelle) {
  return typeof quelle === 'string' && !quelle.includes('..') && (HTTPS.test(quelle) || LOKAL.test(quelle));
}

/** Liefert { art: 'twitch' | 'youtube' | 'tiktok' | 'video' | 'link', embed?, link } oder null. */
export function deuteClip(quelle) {
  if (!istErlaubt(quelle)) return null;
  if (LOKAL.test(quelle)) return /\.(mp4|webm)$/i.test(quelle) ? { art: 'video', link: quelle } : null;

  let url;
  try { url = new URL(quelle); } catch { return null; }
  const host = url.hostname.replace(/^(www|m)\./, '');
  const teile = url.pathname.split('/').filter(Boolean);

  let slug = null;
  if (host === 'clips.twitch.tv') slug = teile[0] === 'embed' ? url.searchParams.get('clip') : teile[0];
  if (host === 'twitch.tv' && teile[1] === 'clip') slug = teile[2];
  if (host === 'twitch.tv' && teile[0] === 'clip') slug = teile[1];
  if (slug && /^[\w-]+$/.test(slug)) {
    const eltern = encodeURIComponent(location.hostname);
    return { art: 'twitch', link: `https://clips.twitch.tv/${slug}`, embed: `https://clips.twitch.tv/embed?clip=${slug}&parent=${eltern}&autoplay=true` };
  }

  let yt = null;
  if (host === 'youtu.be') yt = teile[0];
  if (host === 'youtube.com') yt = url.searchParams.get('v') ?? (['shorts', 'embed', 'live'].includes(teile[0]) ? teile[1] : null);
  if (yt && /^[\w-]{6,}$/.test(yt)) {
    return { art: 'youtube', link: `https://www.youtube.com/watch?v=${yt}`, embed: `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1` };
  }

  // Offizielle Profil-Einbettung: zeigt immer die neuesten Videos des Kontos.
  if (host === 'tiktok.com' && teile.length === 1 && /^@[\w.]+$/.test(teile[0])) {
    return { art: 'tiktokprofil', hochkant: true, link: `https://www.tiktok.com/${teile[0]}`, embed: `https://www.tiktok.com/embed/${teile[0]}` };
  }
  if (host === 'tiktok.com' && teile[1] === 'video' && /^\d+$/.test(teile[2] ?? '')) {
    return { art: 'tiktok', hochkant: true, link: `https://www.tiktok.com/${teile[0]}/video/${teile[2]}`, embed: `https://www.tiktok.com/player/v1/${teile[2]}?autoplay=1` };
  }

  if (/\.(mp4|webm)$/i.test(url.pathname)) return { art: 'video', link: url.href };
  return { art: 'link', link: url.href };
}
