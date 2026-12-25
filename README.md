# Das Kartoffelreich

Webseite für unser Minecraft-Projekt. Reines HTML, CSS und JavaScript, ohne Build-Schritt. GitHub Pages zeigt sie an, GitHub Actions veröffentlicht sie und holt den Live-Status von Twitch.

## 1. Seite online bringen

1. Lege auf GitHub ein neues, **öffentliches** Repository an, zum Beispiel `kartoffelreich`. Der Hauptzweig muss `main` heißen.
2. Öffne darin **Settings > Pages** und stelle bei **Source** die Option **GitHub Actions** ein.
3. Lade den gesamten Inhalt dieses Ordners hoch, auch den Ordner `.github`. Am einfachsten geht das mit [GitHub Desktop](https://desktop.github.com). Im Browser geht es über **Add file > Upload files**. Prüfe danach, ob `.github/workflows` im Repo wirklich auftaucht.
4. Unter **Actions** läuft jetzt „Seite veröffentlichen“. Ist der Haken grün, findest du die Adresse unter **Settings > Pages**, meist `https://DEIN-NAME.github.io/kartoffelreich/`.

Falls du Schritt 2 erst nach dem Hochladen machst, schlägt der erste Lauf fehl. Starte ihn dann unter **Actions > Seite veröffentlichen > Run workflow** neu.

## 2. Minecraft-Namen oder UUIDs eintragen

Öffne `data/members.json` und trage bei `minecraft` den Java-Namen oder die UUID ein:

```json
{
  "id": "battmel",
  "name": "Battmel",
  "twitch": "battmel",
  "youtube": "",
  "tiktok": "",
  "minecraft": "HIER-NAME-ODER-UUID",
  "farbe": "#d99a2b",
  "ersatzSkin": "assets/skins/battmel.svg"
}
```

- **UUID ist besser als der Name**, weil sie nach einer Umbenennung gleich bleibt. Du findest sie auf [namemc.com](https://namemc.com).
- **Leeres Feld** (`""`): Die Seite zeigt die Kartoffelfigur aus `assets/skins/`.
- **Achtung bei Tippfehlern:** Die Skin-Dienste melden unbekannte Namen nicht als Fehler, sondern liefern einen Standard-Skin wie Steve. Siehst du Steve, stimmt der Name nicht. Gehört der falsche Name jemand anderem, erscheint dessen Skin.
- **Bedrock-Konten** kennen die Dienste nicht. Lege in dem Fall die Skin-Datei (PNG, 64×64) in `assets/skins/` und ergänze `"skinDatei": "assets/skins/name.png"`.
- **Schmale Arme:** Nutzt jemand das Modell „Slim“ (Alex), ergänze `"arme": "schmal"`. Sehen die Arme löchrig aus oder fehlt ein Streifen, ist diese Angabe falsch gesetzt.

Die Skins kommen von [minotar.net](https://minotar.net) und werden im Browser zu 3D-Figuren zusammengebaut (`js/figur.js`). Fällt der Dienst aus, erscheint das Ersatzbild. Geänderte Skins tauchen wegen des Zwischenspeichers manchmal erst nach einigen Stunden auf.

Die `id` solltest du nicht ändern, denn `data/media.json` bezieht sich darauf.

## 3. Bilder und Clips hinzufügen

Trage neue Beiträge in `data/media.json` ein, am einfachsten direkt auf GitHub über das Stift-Symbol. Für ein Bild sieht der Eintrag so aus wie unten, nur mit `"typ": "bild"` und `"src": "assets/uploads/dein-bild.png"`.

**Bild:**

1. Lade das Bild in `assets/uploads/`. Der Name darf keine Leerzeichen und Umlaute enthalten. Halte Bilder möglichst unter 1 MB.
2. Füge den Eintrag in `data/media.json` direkt hinter der ersten `[` ein.
3. Committe die Änderung. Nach ein bis zwei Minuten ist das Bild online.

**Clip:** Schritt 1 entfällt, der Link reicht.

```json
{
  "typ": "clip",
  "titel": "Der Creeper im Kartoffellager",
  "mitglied": ["battmel", "kim"],
  "datum": "2026-12-25",
  "src": "https://clips.twitch.tv/NAME-DES-CLIPS",
  "beschreibung": "Freiwilliger Text."
}
```

| Feld | Bedeutung |
| --- | --- |
| `typ` | `bild` oder `clip` |
| `mitglied` | Liste aus `zomecrash`, `battmel`, `kim`, `jenny`, `pat` (`kim` steht für garkeinempfang, `jenny` für Tschenny69) |
| `src` | Bild oder MP4 aus `assets/uploads/`, oder ein `https://`-Link (Twitch-Clip, YouTube, TikTok, MP4) |
| `vorschau` | freiwillig: Vorschaubild für Clips |
| `beispiel` | `true` zeigt das Schild „Beispiel“ |

Zwischen zwei Einträgen steht ein Komma, nach dem letzten keins. Bei einem Fehler bricht die Veröffentlichung ab, die alte Seite bleibt online, und unter **Actions** steht, was nicht stimmt.

**Ohne Schreibrechte** reicht man Beiträge über ein Issue ein (Vorlage „Beitrag für die Schatzkammer“) oder per Pull Request. Issues landen nicht von selbst auf der Seite: Jemand mit Schreibrechten muss das Bild und den Eintrag übernehmen.

**Beispiele entfernen:** Lösche die drei Einträge mit `"beispiel": true` und die Dateien `assets/uploads/beispiel-*`.

### Automatische Clips

Der Workflow „Clips holen“ füllt die Schatzkammer alle 4 Stunden von selbst (`data/auto-media.json`, nicht von Hand ändern):

- **YouTube:** Trage in `data/members.json` bei `youtube` die Kanal-ID ein, zum Beispiel `"youtube": "UC_x5XG1OV2P6uZZ5FSM9Ttw"`. Der Name mit `@` reicht nicht. Du findest die ID auf der Kanalseite in der Beschreibung unter **Kanal teilen > Kanal-ID kopieren**. Geholt werden die 6 neuesten Videos je Kanal. Ein Schlüssel ist nicht nötig.
- **Twitch:** Läuft automatisch, sobald Schritt 4 erledigt ist. Geholt werden je Kanal die 6 beliebtesten Clips der letzten 90 Tage.
- **TikTok:** Trage bei `tiktok` den Kontonamen ohne `@` ein. In der Schatzkammer erscheint dann „TikToks von …“ mit der offiziellen Profil-Einbettung, die immer die neuesten Videos zeigt. Einzelne Videos kannst du zusätzlich in `data/media.json` eintragen. Nimm dafür den langen Link aus der Adresszeile (`https://www.tiktok.com/@name/video/123…`), Kurzlinks von `vm.tiktok.com` öffnen sich nur in einem neuen Tab.

## 4. Live-Status mit Twitch verbinden

Ohne diesen Schritt funktioniert die Seite auch, zeigt aber „Status unbekannt“.

1. Melde dich auf [dev.twitch.tv/console](https://dev.twitch.tv/console) an. Twitch verlangt dafür die Zwei-Faktor-Anmeldung.
2. Wähle **Anwendungen > Anwendung registrieren**:
   - Name: frei wählbar, zum Beispiel `Kartoffelreich Status`
   - OAuth Redirect URL: `http://localhost` (wird nicht benutzt)
   - Kategorie: Website Integration
   - Client-Typ: Vertraulich
3. Öffne die Anwendung, kopiere die **Client-ID** und erzeuge ein **neues Geheimnis**.
4. Öffne im GitHub-Repo **Settings > Secrets and variables > Actions** und lege mit **New repository secret** zwei Einträge an:
   - `TWITCH_CLIENT_ID`
   - `TWITCH_CLIENT_SECRET`
5. Starte **Actions > Twitch-Status > Run workflow** einmal von Hand. Danach läuft alles automatisch.

Das Secret gehört **niemals** in eine Datei im Repo. Ist es doch einmal öffentlich geworden, erzeuge in der Twitch-Konsole sofort ein neues.

**Gut zu wissen:**

- Der Status wird etwa alle 10 Minuten geprüft. GitHub startet Zeitpläne oft verspätet, deshalb kann „LIVE“ auch einmal 20 Minuten nachhinken.
- Bleiben die Meldungen aus, wechselt die Seite auf „Status unbekannt“, statt Veraltetes zu zeigen: nach 3 Stunden bei „LIVE“, nach 13 Stunden bei „Offline“.
- In einem **privaten** Repo verbraucht der Zeitplan rund 4.300 Actions-Minuten im Monat und damit mehr als das kostenlose Kontingent. In öffentlichen Repos kostet er nichts.
- Ist `main` durch Regeln geschützt, darf der Workflow nicht committen. Erlaube es ihm in den Regeln oder verzichte auf den Schutz.
- Mit `?vorschau=live` am Ende der Adresse siehst du, wie die Seite aussieht, wenn jemand live ist. Dieser Stand ist erfunden.

## Lokal ansehen

Ein Doppelklick auf `index.html` genügt nicht, weil Browser dann keine JSON-Dateien laden. Starte stattdessen in diesem Ordner:

```
py -3 -m http.server 8350
```

und öffne `http://localhost:8350`. Unter macOS und Linux heißt der Befehl `python3 -m http.server 8350`.

Daten prüfen: `py -3 scripts/pruefe_daten.py`

## Aufbau

```
index.html                     Seite
css/style.css                  Gestaltung
js/                            Hofstaat, Live-Status, Galerie
data/members.json              die fünf Mitglieder
data/media.json                Bilder und Clips
data/auto-media.json           automatisch geholte Clips
data/live-status.json          wird automatisch geschrieben
assets/uploads/                eure Bilder und MP4s
assets/skins/                  Ersatzfiguren
assets/musik/                  der Song im Seitenkopf (Titel und Datei stehen in index.html)
scripts/twitch_status.py       fragt Twitch ab
scripts/clips_holen.py         holt YouTube-Videos und Twitch-Clips
scripts/pruefe_daten.py        prüft die JSON-Dateien
.github/workflows/             Veröffentlichung und Live-Status
.github/ISSUE_TEMPLATE/        Formular für Beiträge
```

## Datenschutz

Beim Öffnen lädt die Seite Skins von minotar.net, sobald Minecraft-Namen eingetragen sind. Der Dienst sieht dabei die IP-Adresse der Besucher. Mit automatischen Clips lädt sie außerdem Vorschaubilder von YouTube und Twitch. Die Player von Twitch, YouTube und TikTok werden erst geladen, wenn jemand auf „Hier ansehen“ oder einen Clip klickt. Ob ihr ein Impressum und eine Datenschutzerklärung braucht, müsst ihr selbst klären, beides ist nicht enthalten.
