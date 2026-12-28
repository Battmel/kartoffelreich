# Das Kartoffelreich

Webseite für das Kartoffelreich (KOR), unsere Gruppe beim Minecraft-Projekt Adventure Craft. Reines HTML, CSS und JavaScript, ohne Build-Schritt. GitHub Pages zeigt sie an, GitHub Actions holt neue Videos.

## 1. Seite online bringen

1. Lege auf GitHub ein **öffentliches** Repository an, zum Beispiel `kartoffelreich`. Der Hauptzweig muss `main` heißen.
2. Lade den Inhalt dieses Ordners hoch (**Add file > Upload files**, Ordner mit der Maus hineinziehen).
3. Öffne **Settings > Pages**, wähle bei **Source** „Deploy from a branch“, dann `main` und `/ (root)`.
4. **Prüfe, ob der Ordner `.github` im Repo liegt.** Er geht beim Hochladen im Browser leicht verloren, und ohne ihn läuft keine Automatik. Fehlt er: **Add file > Create new file**, als Namen `.github/workflows/automatik.yml` eintippen und den Inhalt der gleichnamigen Datei einfügen.

Unter **Actions > Automatik > Run workflow** kannst du den Abruf jederzeit von Hand starten.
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

**Eigene Bilder und MP4s:** Lade die Datei einfach in `assets/uploads/`. Die Automatik nimmt sie nach ein paar Minuten in die Schatzkammer auf. Der Dateiname wird zum Titel, und Mitglieder darin werden erkannt: `Battmel baut die Burg.png` erscheint auch im Filter „Battmel“. Halte Bilder möglichst unter 1 MB.

**Eigener Text oder einzelne Links:** Trage den Beitrag in `data/media.json` zwischen den eckigen Klammern ein:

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

Zwischen zwei Einträgen steht ein Komma, nach dem letzten keins.

**Ohne Schreibrechte** reicht man Beiträge über ein Issue ein (Vorlage „Beitrag für die Schatzkammer“) oder per Pull Request. Issues landen nicht von selbst auf der Seite: Jemand mit Schreibrechten muss das Bild und den Eintrag übernehmen.

### Automatische Clips

Der Workflow „Automatik“ füllt die Schatzkammer mehrmals am Tag (geplant alle 30 Minuten, GitHub lässt aber viele Läufe aus) (`data/auto-media.json`, nicht von Hand ändern):

- **YouTube:** Trage in `data/members.json` bei `youtube` die Kanal-ID ein, zum Beispiel `"youtube": "UC_x5XG1OV2P6uZZ5FSM9Ttw"`. Der Name mit `@` reicht nicht. Du findest die ID auf der Kanalseite in der Beschreibung unter **Kanal teilen > Kanal-ID kopieren**. Geholt werden die 15 neuesten Videos je Kanal. Ein Schlüssel ist nicht nötig.
- **Twitch:** Läuft automatisch, sobald Schritt 4 erledigt ist. Geholt werden je Kanal die 20 neuesten Clips. Ohne Schritt 4 bleiben die eingetragenen Clips stehen.
- **TikTok:** Trage bei `tiktok` den Kontonamen ohne `@` ein. Geholt werden die Videos, die TikTok in der öffentlichen Profil-Einbettung zeigt, meist 13. Das ist keine zugesicherte Schnittstelle: Sperrt TikTok den Abruf, bleiben die alten Videos stehen, und ohne Videos erscheint stattdessen eine Karte mit dem Profil.

## 4. Live-Status und Twitch-Clips

**Wer live ist, erkennt die Seite von selbst**, ohne Einrichtung. Der Browser prüft dafür jede Minute das Vorschaubild jedes Kanals bei Twitch. Das ist keine zugesicherte Schnittstelle; fällt sie aus, steht dort „Status unbekannt“.

Freiwillig ist der Twitch-Zugang. Er ergänzt Titel und Spiel des Streams und holt Twitch-Clips:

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
5. Starte **Actions > Automatik > Run workflow** einmal von Hand. Danach läuft alles automatisch.

Das Secret gehört **niemals** in eine Datei im Repo. Ist es doch einmal öffentlich geworden, erzeuge in der Twitch-Konsole sofort ein neues.

**Gut zu wissen:**

- Ist `main` durch Regeln geschützt, darf der Workflow nicht committen. Erlaube es ihm in den Regeln oder verzichte auf den Schutz.
- Mit `?vorschau=live` am Ende der Adresse siehst du, wie die Seite aussieht, wenn jemand live ist. Dieser Stand ist erfunden.

## 5. Rangliste und Bewertungen

Die sieben Spiele liegen in `js/spiele/` und laufen ohne Einrichtung. Eigene Rekorde stehen nur im Browser.

Damit alle dieselbe Rangliste sehen und Besucher die Webseite bewerten können, braucht ihr eine kostenlose Datenbank bei Supabase. Ohne sie gilt die Rangliste nur auf dem eigenen Gerät, und Bewertungen sind gesperrt.

1. Auf https://supabase.com ein Konto anlegen und auf **New project** klicken. Region: Frankfurt.
2. Links **SQL Editor** öffnen, den ganzen Inhalt von `datenbank/bestenliste.sql` einfügen, **Run** klicken.
3. In den Projekteinstellungen die **Project URL** (`https://….supabase.co`) und unter **API Keys** den **Publishable key** kopieren.
4. Beides in `data/bestenliste.json` eintragen und hochladen:

```json
{
  "url": "https://DEIN-PROJEKT.supabase.co",
  "schluessel": "sb_publishable_…"
}
```

Der Publishable key darf öffentlich sein. Den **Secret key** (oder `service_role`) niemals eintragen.

- Kartoffelkönig der Woche: Platz 1 bringt je Spiel 10 Kronpunkte, Platz 2 bringt 9 und so weiter. Die meisten Kronpunkte gewinnen. Neue Woche ab Montag, 0 Uhr.
- Einen Eintrag löschen: im SQL Editor `delete from kor_punkte where lower(name) = lower('Spitzname');`
- Eine Bewertung löschen: `delete from kor_bewertungen where lower(name) = lower('Spitzname');`
- Der Server fängt unmögliche Punktzahlen ab. Geschickt gefälschte, aber mögliche Punkte erkennt er nicht.
- Kostenlose Supabase-Projekte pausieren, wenn etwa eine Woche niemand kommt. Dann dort auf **Restore** klicken.

## Lokal ansehen

Ein Doppelklick auf `index.html` genügt nicht, weil Browser dann keine JSON-Dateien laden. Starte stattdessen in diesem Ordner:

```
py -3 scripts/vorschau.py
```

und öffne `http://localhost:8350`. Unter macOS und Linux heißt der Befehl `python3 scripts/vorschau.py`.

Daten prüfen: `py -3 scripts/pruefe_daten.py`

## Aufbau

```
index.html                     Seite
kartoffeltube.html             bettet battmel.github.io/kartoffeltube ein
minispiele.html                Übersicht und Spiele
bewertung.html                 Bewertungen der Webseite
css/style.css                  Gestaltung
css/spiele.css                 Gestaltung der Minispiele
js/                            Hofstaat, Live-Status, Galerie
js/welt.js                     zeichnet die Blockwelt im Hintergrund
js/spiele/                     je Spiel eine Datei, rahmen.js, bilder.js und figuren.js für alle
js/bestenliste.js              Verbindung zur Bestenliste
data/bestenliste.json          Adresse und öffentlicher Schlüssel der Datenbank
datenbank/bestenliste.sql      richtet die Datenbank ein
assets/img/wappen.png          euer Logo
assets/schrift/                eigene Pixelschrift
data/members.json              die fünf Mitglieder
data/media.json                Bilder und Clips
data/auto-media.json           automatisch geholte Clips
data/live-status.json          wird automatisch geschrieben
assets/uploads/                eure Bilder und MP4s
assets/auto/                   Vorschaubilder der TikToks, automatisch
assets/skins/                  Ersatzfiguren, dazu kartoffel-laeufer.png für den Kartoffel-Runner
assets/musik/                  das Musikvideo im Seitenkopf (Titel und Datei stehen in index.html, höchstens 25 MB)
scripts/twitch_status.py       fragt Twitch ab
scripts/clips_holen.py         holt YouTube, TikTok, Uploads und Twitch-Clips
scripts/pruefe_daten.py        prüft die JSON-Dateien
.github/workflows/             Automatik und Veröffentlichung
.github/ISSUE_TEMPLATE/        Formular für Beiträge
```

## Datenschutz

Beim Öffnen lädt die Seite Skins von minotar.net, sobald Minecraft-Namen eingetragen sind. Für den Live-Status fragt sie Twitch. Diese Dienste sehen dabei die IP-Adresse der Besucher. Mit automatischen Clips lädt sie außerdem Vorschaubilder von YouTube und Twitch. Die Player von Twitch, YouTube und TikTok werden erst geladen, wenn jemand auf „Hier ansehen“ oder einen Clip klickt. Mit eingerichteter Bestenliste gehen Spitzname, Punkte und Bewertungen an Supabase; gegen Missbrauch speichert die Datenbank einen Prüfwert der IP-Adresse, der nach einem Tag bei der nächsten Anfrage gelöscht wird. Ob ihr ein Impressum und eine Datenschutzerklärung braucht, müsst ihr selbst klären, beides ist nicht enthalten.
