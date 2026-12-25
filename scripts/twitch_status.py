"""Schreibt data/live-status.json anhand der Twitch-API.

Braucht nur die Python-Standardbibliothek und die Umgebungsvariablen
TWITCH_CLIENT_ID und TWITCH_CLIENT_SECRET (auf GitHub: Actions-Secrets).
"""
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

DATEN = Path(__file__).resolve().parent.parent / "data"
ZIEL = DATEN / "live-status.json"

# Ohne Änderung wird nur ab und zu neu geschrieben, damit nicht alle 10 Minuten
# ein Commit entsteht. js/status.js verlässt sich auf diese Abstände.
BESTAETIGEN_LIVE = timedelta(hours=1)
BESTAETIGEN_OFFLINE = timedelta(hours=6)


def anfrage(url, daten=None, kopf=None):
    koerper = urllib.parse.urlencode(daten).encode() if daten else None
    with urllib.request.urlopen(urllib.request.Request(url, koerper, kopf or {}), timeout=20) as antwort:
        return json.load(antwort)


def anmelden(client_id, secret):
    token = anfrage(
        "https://id.twitch.tv/oauth2/token",
        {"client_id": client_id, "client_secret": secret, "grant_type": "client_credentials"},
    )["access_token"]
    return {"Client-Id": client_id, "Authorization": f"Bearer {token}"}


def frage_twitch(client_id, secret, logins):
    kopf = anmelden(client_id, secret)

    def helix(pfad, feld):
        return anfrage(f"https://api.twitch.tv/helix/{pfad}?" + urllib.parse.urlencode([(feld, n) for n in logins]), kopf=kopf)["data"]

    bekannt = {n["login"].lower() for n in helix("users", "login")}
    for login in logins:
        if login not in bekannt:
            print(f"::warning::Twitch kennt den Kanal '{login}' nicht. Schreibweise in data/members.json prüfen.")

    # /streams liefert nur Kanäle, die gerade senden.
    streams = {s["user_login"].lower(): s for s in helix("streams", "user_login")}
    return {
        login: (
            {"live": True, "titel": s["title"], "spiel": s["game_name"], "seit": s["started_at"]}
            if (s := streams.get(login))
            else {"live": False}
        )
        for login in logins
    }


def muss_schreiben(alt, kanaele, jetzt):
    if not alt.get("eingerichtet") or alt.get("kanaele") != kanaele:
        return True
    try:
        zuletzt = datetime.fromisoformat(alt["aktualisiert"].replace("Z", "+00:00"))
    except (KeyError, AttributeError, ValueError):
        return True
    abstand = BESTAETIGEN_LIVE if any(k["live"] for k in kanaele.values()) else BESTAETIGEN_OFFLINE
    return jetzt - zuletzt >= abstand


def main():
    client_id = os.environ.get("TWITCH_CLIENT_ID", "").strip()
    secret = os.environ.get("TWITCH_CLIENT_SECRET", "").strip()
    if not (client_id and secret):
        print("::notice::TWITCH_CLIENT_ID oder TWITCH_CLIENT_SECRET fehlt. Live-Status bleibt unverändert.")
        return 0

    mitglieder = json.loads((DATEN / "members.json").read_text(encoding="utf-8"))
    logins = [m["twitch"].lower() for m in mitglieder]
    try:
        kanaele = frage_twitch(client_id, secret, logins)
    except urllib.error.HTTPError as fehler:
        hinweis = " Client-ID und Secret prüfen." if fehler.code in (400, 401, 403) else ""
        print(f"::error::Twitch antwortet mit HTTP {fehler.code}.{hinweis}")
        return 1
    except (urllib.error.URLError, TimeoutError) as fehler:
        print(f"::error::Twitch nicht erreichbar: {fehler}")
        return 1

    try:
        alt = json.loads(ZIEL.read_text(encoding="utf-8"))
    except (FileNotFoundError, ValueError):
        alt = {}

    jetzt = datetime.now(timezone.utc)
    print("Live:", ", ".join(n for n, k in kanaele.items() if k["live"]) or "niemand")
    if muss_schreiben(alt, kanaele, jetzt):
        neu = {"eingerichtet": True, "aktualisiert": jetzt.strftime("%Y-%m-%dT%H:%M:%SZ"), "kanaele": kanaele}
        ZIEL.write_text(json.dumps(neu, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
        print("live-status.json geschrieben.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
