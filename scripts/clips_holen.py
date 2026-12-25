"""Holt neue YouTube-Videos und beliebte Twitch-Clips nach data/auto-media.json.

YouTube: braucht nur die Kanal-ID ("youtube": "UC...") in data/members.json.
Twitch:  braucht TWITCH_CLIENT_ID und TWITCH_CLIENT_SECRET, wie der Live-Status.
TikTok:  wird hier nicht abgerufen, js/galerie.js bettet das Profil direkt ein.
"""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from pathlib import Path

from twitch_status import anfrage, anmelden

DATEN = Path(__file__).resolve().parent.parent / "data"
ZIEL = DATEN / "auto-media.json"
PRO_QUELLE = 6  # Videos bzw. Clips je Mitglied
TWITCH_TAGE = 90  # Zeitraum für die beliebtesten Twitch-Clips
NETZFEHLER = (urllib.error.URLError, TimeoutError, ValueError, KeyError, ET.ParseError)
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}


def youtube(mitglied, kanal):
    url = "https://www.youtube.com/feeds/videos.xml?" + urllib.parse.urlencode({"channel_id": kanal})
    for versuch in range(3):  # der Feed antwortet gelegentlich grundlos mit einem Fehler
        try:
            with urllib.request.urlopen(url, timeout=20) as antwort:
                feed = ET.fromstring(antwort.read())
            break
        except (urllib.error.URLError, TimeoutError):
            if versuch == 2:
                raise
            time.sleep(3)
    eintraege = []
    for e in feed.findall("a:entry", NS)[:PRO_QUELLE]:
        nummer = e.findtext("yt:videoId", namespaces=NS)
        eintraege.append({
            "typ": "clip",
            "titel": e.findtext("a:title", "", NS),
            "mitglied": [mitglied],
            "datum": e.findtext("a:published", "", NS)[:10],
            "src": f"https://www.youtube.com/watch?v={nummer}",
            "vorschau": f"https://i.ytimg.com/vi/{nummer}/hqdefault.jpg",
            "quelle": f"youtube:{mitglied}",
        })
    return eintraege


def twitch(mitglied, nutzer_id, kopf):
    seit = (datetime.now(timezone.utc) - timedelta(days=TWITCH_TAGE)).strftime("%Y-%m-%dT%H:%M:%SZ")
    bis = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    # Twitch sortiert nach Aufrufen, die beliebtesten zuerst.
    frage = urllib.parse.urlencode({"broadcaster_id": nutzer_id, "started_at": seit, "ended_at": bis, "first": PRO_QUELLE})
    return [{
        "typ": "clip",
        "titel": c["title"],
        "mitglied": [mitglied],
        "datum": c["created_at"][:10],
        "src": f"https://clips.twitch.tv/{c['id']}",
        "vorschau": c["thumbnail_url"],
        "quelle": f"twitch:{mitglied}",
    } for c in anfrage(f"https://api.twitch.tv/helix/clips?{frage}", kopf=kopf)["data"][:PRO_QUELLE]]


def main():
    mitglieder = json.loads((DATEN / "members.json").read_text(encoding="utf-8"))
    try:
        alt = json.loads(ZIEL.read_text(encoding="utf-8"))
    except (FileNotFoundError, ValueError):
        alt = []
    neu = []

    def sammle(quelle, holen):
        """Klappt ein Abruf nicht, bleiben die bisherigen Einträge dieser Quelle stehen."""
        try:
            fund = holen()
            print(f"{quelle}: {len(fund)}")
        except NETZFEHLER as fehler:
            fund = [e for e in alt if e.get("quelle") == quelle]
            print(f"::warning::{quelle} nicht abrufbar ({fehler}). Behalte {len(fund)} alte Einträge.")
        neu.extend(fund)

    for m in mitglieder:
        kanal = (m.get("youtube") or "").strip()
        if not kanal:
            continue
        treffer = re.search(r"(?:^|/channel/)(UC[\w-]{22})(?:$|[/?])", kanal)
        if not treffer:
            print(f"::warning::{m['name']}: \"youtube\" muss die Kanal-ID sein (UC und 22 weitere Zeichen), nicht \"{kanal}\".")
            continue
        sammle(f"youtube:{m['id']}", lambda: youtube(m["id"], treffer.group(1)))

    client_id = os.environ.get("TWITCH_CLIENT_ID", "").strip()
    secret = os.environ.get("TWITCH_CLIENT_SECRET", "").strip()
    if client_id and secret:
        ids, kopf, anmeldefehler = {}, None, None
        try:
            kopf = anmelden(client_id, secret)
            frage = urllib.parse.urlencode([("login", m["twitch"].lower()) for m in mitglieder])
            ids = {n["login"].lower(): n["id"] for n in anfrage(f"https://api.twitch.tv/helix/users?{frage}", kopf=kopf)["data"]}
        except NETZFEHLER as fehler:
            anmeldefehler = fehler

        for m in mitglieder:
            def holen():
                if anmeldefehler:
                    raise anmeldefehler
                return twitch(m["id"], ids[m["twitch"].lower()], kopf)
            sammle(f"twitch:{m['id']}", holen)
    else:
        print("::notice::Twitch-Secrets fehlen, hole nur YouTube.")

    if neu != alt:
        ZIEL.write_text(json.dumps(neu, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
        print(f"auto-media.json geschrieben: {len(neu)} Einträge.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
