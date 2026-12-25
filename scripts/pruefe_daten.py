"""Prüft die JSON-Dateien vor dem Veröffentlichen und erklärt Fehler verständlich."""
import json
import re
import sys
from pathlib import Path

WURZEL = Path(__file__).resolve().parent.parent
fehler = []


def lade(name):
    pfad = WURZEL / "data" / name
    try:
        return json.loads(pfad.read_text(encoding="utf-8"))
    except FileNotFoundError:
        fehler.append(f"data/{name} fehlt.")
    except json.JSONDecodeError as e:
        fehler.append(f"data/{name}, Zeile {e.lineno}: kein gültiges JSON ({e.msg}). Oft fehlt ein Komma zwischen zwei Einträgen, oder nach dem letzten steht eins zu viel.")
    return None


def vorhanden(rel):
    """Achtet auf Groß- und Kleinschreibung, auch unter Windows."""
    pfad = WURZEL
    for teil in rel.split("/"):
        if teil == ".." or not pfad.is_dir() or teil not in {p.name for p in pfad.iterdir()}:
            return False
        pfad = pfad / teil
    return pfad.is_file()


def pruefe_quelle(ort, feld, wert):
    if not isinstance(wert, str) or not wert:
        fehler.append(f'{ort}: "{feld}" fehlt.')
    elif wert.startswith("https://"):
        return
    elif not re.fullmatch(r"assets/uploads/[A-Za-z0-9_.\-/]+", wert):
        fehler.append(f'{ort}: "{feld}" muss mit https:// oder assets/uploads/ beginnen und darf keine Leerzeichen oder Umlaute enthalten ({wert}).')
    elif not vorhanden(wert):
        fehler.append(f"{ort}: Datei {wert} gibt es nicht. Groß- und Kleinschreibung muss genau stimmen.")


mitglieder = lade("members.json")
medien = lade("media.json")
lade("live-status.json")
if (WURZEL / "data" / "auto-media.json").exists():
    lade("auto-media.json")

ids = set()
if mitglieder is not None:
    if not isinstance(mitglieder, list):
        fehler.append("data/members.json muss eine Liste in eckigen Klammern sein.")
        mitglieder = []
    for nr, m in enumerate(mitglieder, 1):
        for feld in ("id", "name", "twitch", "farbe", "ersatzSkin"):
            if not isinstance(m, dict) or not m.get(feld):
                fehler.append(f'members.json, Mitglied {nr}: "{feld}" fehlt.')
        if isinstance(m, dict):
            ids.add(m.get("id"))
            if m.get("ersatzSkin") and not vorhanden(m["ersatzSkin"]):
                fehler.append(f"members.json, Mitglied {nr}: Datei {m['ersatzSkin']} gibt es nicht.")

if medien is not None:
    if not isinstance(medien, list):
        fehler.append("data/media.json muss eine Liste in eckigen Klammern sein.")
        medien = []
    for nr, e in enumerate(medien, 1):
        if not isinstance(e, dict):
            fehler.append(f"media.json, Eintrag {nr}: muss in geschweiften Klammern stehen.")
            continue
        ort = f"media.json, Eintrag {nr} ({e.get('titel', 'ohne Titel')})"
        if e.get("typ") not in ("bild", "clip"):
            fehler.append(f'{ort}: "typ" muss "bild" oder "clip" sein.')
        pruefe_quelle(ort, "src", e.get("src"))
        if e.get("vorschau"):
            pruefe_quelle(ort, "vorschau", e["vorschau"])
        wer = e.get("mitglied")
        wer = wer if isinstance(wer, list) else [wer]
        for person in wer:
            if person not in ids:
                fehler.append(f'{ort}: Mitglied "{person}" gibt es nicht. Erlaubt: {", ".join(sorted(map(str, ids)))}.')
        if e.get("datum") and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(e["datum"])):
            fehler.append(f'{ort}: "datum" muss wie 2026-12-25 aussehen.')

for f in fehler:
    print(f"::error::{f}")
if not fehler:
    print(f"Alles in Ordnung: {len(mitglieder)} Mitglieder, {len(medien)} Medien.")
sys.exit(1 if fehler else 0)
