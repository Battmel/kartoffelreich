"""Füllt data/auto-media.json: YouTube, TikTok, Twitch-Clips und neue Dateien aus assets/uploads/.

YouTube: braucht die Kanal-ID ("youtube": "UC...") in data/members.json.
TikTok:  braucht den Kontonamen ("tiktok"). Liest die öffentliche Profil-Einbettung. Das ist
         keine zugesicherte Schnittstelle: Ändert TikTok sie, bleiben die alten Einträge stehen.
Twitch:  braucht TWITCH_CLIENT_ID und TWITCH_CLIENT_SECRET (freiwillig).
Uploads: Bilder und Videos, die noch nicht in data/media.json stehen, erscheinen von selbst.
"""
import html
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path

from twitch_status import anfrage, anmelden

WURZEL = Path(__file__).resolve().parent.parent
DATEN = WURZEL / "data"
ZIEL = DATEN / "auto-media.json"
UPLOADS = WURZEL / "assets" / "uploads"
COVER = WURZEL / "assets" / "auto"
PRO_QUELLE = 15  # Videos je Kanal
TWITCH_CLIPS = 20  # neueste Clips je Kanal
TWITCH_TAGE = (14, 30, 90, 365, None)  # Zeiträume in Tagen, None = alle
FEHLER = (OSError, ValueError, KeyError, ET.ParseError)
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
ENDUNGEN = {".png": "bild", ".jpg": "bild", ".jpeg": "bild", ".webp": "bild", ".gif": "bild", ".mp4": "clip", ".webm": "clip"}


def lade(url):
    """Holt eine Adresse; die Feeds antworten gelegentlich grundlos mit einem Fehler."""
    for versuch in range(3):
        try:
            with urllib.request.urlopen(url, timeout=20) as antwort:
                return antwort.read()
        except OSError:
            if versuch == 2:
                raise
            time.sleep(2)


def sauber(titel, ersatz):
    """Entfernt die Hashtag-Kette am Ende und kürzt lange Titel."""
    text = re.sub(r"(\s*#\S+)+\s*$", "", titel).strip() or ersatz
    return text if len(text) <= 90 else text[:88].rsplit(" ", 1)[0] + " …"


def youtube(mitglied, kanal):
    feed = ET.fromstring(lade("https://www.youtube.com/feeds/videos.xml?" + urllib.parse.urlencode({"channel_id": kanal})))
    eintraege = []
    for e in feed.findall("a:entry", NS)[:PRO_QUELLE]:
        nummer = e.findtext("yt:videoId", namespaces=NS)
        eintraege.append({
            "typ": "clip",
            "titel": sauber(e.findtext("a:title", "", NS), "YouTube-Video"),
            "mitglied": [mitglied],
            "datum": e.findtext("a:published", "", NS)[:10],
            "src": f"https://www.youtube.com/watch?v={nummer}",
            "vorschau": f"https://i.ytimg.com/vi/{nummer}/hqdefault.jpg",
            "quelle": f"youtube:{mitglied}",
        })
    return eintraege


def speichere_cover(nummer, url):
    """TikTok-Bildadressen laufen ab, deshalb liegt eine kleine Kopie im Repo."""
    ziel = COVER / f"tiktok-{nummer}.jpg"
    if not ziel.exists():
        try:
            from PIL import Image
            bild = Image.open(io.BytesIO(lade(url))).convert("RGB")
            bild.thumbnail((480, 860))
            COVER.mkdir(parents=True, exist_ok=True)
            bild.save(ziel, quality=78, optimize=True)
        except (ImportError, *FEHLER) as fehler:
            print(f"::warning::Vorschaubild {nummer} fehlt: {fehler}")
            return None
    return f"assets/auto/{ziel.name}"


def tiktok(mitglied, konto):
    seite = lade(f"https://www.tiktok.com/embed/@{urllib.parse.quote(konto)}").decode("utf-8")
    roh = re.search(r'<script id="__FRONTITY_CONNECT_STATE__" type="application/json">(.*?)</script>', seite, re.S)
    if not roh:
        raise ValueError("TikTok hat den Aufbau der Einbettung geändert")
    daten = json.loads(roh.group(1))["source"]["data"]
    videos = next((d["videoList"] for d in daten.values() if isinstance(d, dict) and d.get("videoList")), None)
    if not videos:
        raise ValueError("keine Videos in der Einbettung")
    videos = [v for v in videos if not v.get("privateItem")][:PRO_QUELLE]
    with ThreadPoolExecutor(6) as pool:
        cover = list(pool.map(lambda v: speichere_cover(v["id"], v["coverUrl"]), videos))
    eintraege = []
    for v, bild in zip(videos, cover):
        e = {
            "typ": "clip",
            "titel": sauber(html.unescape(v.get("desc") or ""), "TikTok-Video"),
            "mitglied": [mitglied],
            # Die Video-Nummer enthält den Zeitpunkt des Hochladens.
            "datum": datetime.fromtimestamp(int(v["id"]) >> 32, timezone.utc).strftime("%Y-%m-%d"),
            "src": f"https://www.tiktok.com/@{konto}/video/{v['id']}",
            "quelle": f"tiktok:{mitglied}",
        }
        if bild:
            e["vorschau"] = bild
        eintraege.append(e)
    return eintraege


def twitch(mitglied, nutzer_id, kopf):
    """Die neuesten Clips. Twitch sortiert nur nach Aufrufen, deshalb wird der Zeitraum
    schrittweise größer, bis genug Clips da sind, und hier nach Datum sortiert."""
    jetzt = datetime.now(timezone.utc)
    form = "%Y-%m-%dT%H:%M:%SZ"
    clips = {}
    for tage in TWITCH_TAGE:
        frage = {"broadcaster_id": nutzer_id, "first": 100}
        if tage:
            frage |= {"started_at": (jetzt - timedelta(days=tage)).strftime(form), "ended_at": jetzt.strftime(form)}
        for c in anfrage(f"https://api.twitch.tv/helix/clips?{urllib.parse.urlencode(frage)}", kopf=kopf)["data"]:
            clips.setdefault(c["id"], c)
        if len(clips) >= TWITCH_CLIPS:
            break
    neueste = sorted(clips.values(), key=lambda c: c["created_at"], reverse=True)[:TWITCH_CLIPS]
    return [{
        "typ": "clip",
        "titel": c["title"],
        "mitglied": [mitglied],
        "datum": c["created_at"][:10],
        "src": f"https://clips.twitch.tv/{c['id']}",
        "vorschau": c["thumbnail_url"],
        "quelle": f"twitch:{mitglied}",
    } for c in neueste]


def uploads(mitglieder, alt):
    """Jede neue Datei wird ein Beitrag. Der Dateiname liefert Titel und Mitglieder."""
    von_hand = {e.get("src") for e in json.loads((DATEN / "media.json").read_text(encoding="utf-8"))}
    frueher = {e["src"]: e for e in alt if e.get("quelle") == "upload"}
    heute = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    eintraege = []
    for datei in sorted(UPLOADS.glob("*")) if UPLOADS.is_dir() else []:
        src = f"assets/uploads/{datei.name}"
        typ = ENDUNGEN.get(datei.suffix.lower())
        if not typ or src in von_hand or datei.name.startswith("beispiel-"):
            continue
        if re.search(r"[?#%\\]", datei.name):
            print(f"::warning::{datei.name}: bitte ohne die Zeichen ? # % benennen.")
            continue
        klein = datei.stem.lower()
        eintraege.append({
            "typ": typ,
            "titel": re.sub(r"[\s_-]+", " ", datei.stem).strip(),
            "mitglied": [m["id"] for m in mitglieder if m["name"].lower() in klein or re.search(rf"\b{re.escape(m['id'])}\b", klein.replace("_", " "))],
            "datum": frueher.get(src, {}).get("datum", heute),
            "src": src,
            "quelle": "upload",
        })
    return eintraege


def main():
    mitglieder = json.loads((DATEN / "members.json").read_text(encoding="utf-8"))
    try:
        alt = json.loads(ZIEL.read_text(encoding="utf-8"))
    except (FileNotFoundError, ValueError):
        alt = []

    aufgaben = [("upload", lambda: uploads(mitglieder, alt))]
    for m in mitglieder:
        kanal = (m.get("youtube") or "").strip()
        if kanal:
            treffer = re.search(r"(?:^|/channel/)(UC[\w-]{22})(?:$|[/?])", kanal)
            if treffer:
                aufgaben.append((f"youtube:{m['id']}", lambda i=m["id"], k=treffer.group(1): youtube(i, k)))
            else:
                print(f"::warning::{m['name']}: \"youtube\" muss die Kanal-ID sein (UC und 22 weitere Zeichen), nicht \"{kanal}\".")
        konto = (m.get("tiktok") or "").strip().lstrip("@")
        if konto:
            aufgaben.append((f"tiktok:{m['id']}", lambda i=m["id"], k=konto: tiktok(i, k)))

    client_id = os.environ.get("TWITCH_CLIENT_ID", "").strip()
    secret = os.environ.get("TWITCH_CLIENT_SECRET", "").strip()
    if client_id and secret:
        ids, kopf = {}, None
        try:
            kopf = anmelden(client_id, secret)
            frage = urllib.parse.urlencode([("login", m["twitch"].lower()) for m in mitglieder])
            ids = {n["login"].lower(): n["id"] for n in anfrage(f"https://api.twitch.tv/helix/users?{frage}", kopf=kopf)["data"]}
        except FEHLER as fehler:
            print(f"::warning::Twitch-Anmeldung fehlgeschlagen: {fehler}")
        for m in mitglieder:
            aufgaben.append((f"twitch:{m['id']}", lambda i=m["id"], n=m["twitch"].lower(): twitch(i, ids[n], kopf)))
    else:  # ohne Zugang bleiben die vorhandenen Twitch-Clips stehen
        print("::notice::Twitch-Secrets fehlen, Twitch-Clips bleiben unverändert.")
        aufgaben.append(("twitch", lambda: [e for e in alt if e.get("quelle", "").startswith("twitch:")]))

    def fuehre_aus(aufgabe):
        """Klappt ein Abruf nicht, bleiben die bisherigen Einträge dieser Quelle stehen."""
        quelle, holen = aufgabe
        try:
            fund = holen()
            print(f"{quelle}: {len(fund)}")
        except FEHLER as fehler:
            fund = [e for e in alt if e.get("quelle") == quelle]
            print(f"::warning::{quelle} nicht abrufbar ({fehler}). Behalte {len(fund)} alte Einträge.")
        return fund

    with ThreadPoolExecutor(6) as pool:
        neu = [e for fund in pool.map(fuehre_aus, aufgaben) for e in fund]

    if neu != alt:
        ZIEL.write_text(json.dumps(neu, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
        print(f"auto-media.json geschrieben: {len(neu)} Einträge.")

    # Vorschaubilder von Videos, die nicht mehr gezeigt werden, aufräumen.
    benutzt = {e.get("vorschau") for e in neu}
    for bild in COVER.glob("tiktok-*.jpg"):
        if f"assets/auto/{bild.name}" not in benutzt:
            bild.unlink()
    return 0


if __name__ == "__main__":
    sys.exit(main())
