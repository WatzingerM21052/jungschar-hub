# Design Rework 2.0 – Phase 1: Audit

**Stand:** 6. November 2026 · **Code-Basis:** `main` = `f6eede4` (Teil 1 auf `14a096f`; #90 war reine Doku, die Code-Aussagen gelten unverändert) · **Branch:** `docs/rework-phase1-audit-teil2`
**Zweck:** Bestandsaufnahme vor dem Umbau (Auftrag §9, Phase 1). In Phase 1 wurde **kein Code geändert**. Widersprüche werden hier gesammelt, **nicht** aufgelöst; die Entscheidungen trifft der Projektinitiator.

Begleitdatei: [matrix.md](matrix.md) (Routen-, Feature- und Rollenmatrix).

---

## 1. Quellen und Sichtprüfung

### 1.1 Gelesen

| Quelle                                                                 | Umfang                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/design-rework-2.0/designbrief.md`                                | vollständig (481 Zeilen)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `docs/archiv/design-rework-2.0/claude-auftrag.md`, `README.md`                | vollständig                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `docs/STAND.md`                                                        | vollständig (§0–§6)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `docs/entscheidungen/0004-anmeldung-und-externe-dienste.md`            | vollständig                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Code auf `main` (maßgeblich)                                           | `apps/web/src/routes/**` (alle Seiten, Layouts, Umleitungen), `lib/navigation.ts`, `lib/demo/konten.ts`, `lib/demo/sitzung.svelte.ts`, `lib/demo/bereich.svelte.ts`, `lib/demo/freieSeiten.ts`, `lib/verwaltung/rechte.ts`, `lib/demo/*Aktionen.svelte.ts` (Rollenprüfungen per Suche), `lib/components/**` (Bestand, Rollenprüfungen per Suche), `lib/design/tokens.css`, `lib/wortschatz.ts`, `lib/demo/passwort.ts`, `lib/verwaltung/papier.ts`, `apps/api/src/index.ts`, Testdateien (`*.e2e.ts`, `*.spec.ts`) per Suche nach Rollen-/Negativfällen |
| Bestandsdokumente Teil A–C (`.superpowers/brainstorm/design-bericht/`) | nur als Referenz und gezielt (Gliederung, Abschnitte zu Navigation, Icons, Farben)                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

### 1.2 Screenshots

- **Bestand:** `.superpowers/brainstorm/design-bericht/shots/` enthält **76 JPG** (38 Handy, 38 PC) und eine `index.json`. Die Zahl „77“ in `STAND.md` zählt die `index.json` mit; der Brief nennt richtig 76.
- **Stand 1.11., also vor B1/B2:** veraltet bei Farben/Gruppenfarben, „Anmelden“ (heute `/einloggen`, „Einloggen“/„Ausloggen“), Glossar-/Erklär-Reitern (heute ⓘ über `Erklaerung.svelte`), Galerie-Sichtbarkeit (heute 3 Stufen seit D2) und Foto-Zustimmungen (heute im Stammblatt).
- **Tatsächlich geöffnet:** siehe §1.3. Über nicht geöffnete Bilder trifft dieses Audit keine Aussage.

### 1.3 Geöffnete Screenshots

**Bis Teil 1 wurde kein Screenshot geöffnet** (weder aus `shots/` noch frisch erzeugt). Alle Aussagen in diesem Dokument stammen aus dem Code. Auch in Teil 2 wurde keiner geöffnet. Die Sichtprüfung (frische Aufnahmen 390/1280 px nach jedem Paket) gehört in Phase 2–5; die alten Bilder sind vor B1/B2 entstanden und taugen nur als Vergleich.

### 1.4 Was fehlt bzw. nicht geprüft wurde

- Es gibt **keinen Backend-Code** außer `GET /api/status` (siehe §2). Server-seitige Prüfungen, die der Auftrag (§3 Regel 2/3, §8) voraussetzt, existieren nicht.
- Der Brief verweist auf `Jungschar_Hub_Designbrief.md`; im Repo heißt die Datei `designbrief.md` (README nennt das).
- Teil A–C wurden nicht Zeile für Zeile gegen den Code abgeglichen; wo sie hier zitiert werden, ist die Abweichung genannt.
- Das Artifact „Design-Bericht“ (claude.ai) wurde nicht geöffnet; die lokalen Dateien sind die Quelle.

---

## 2. Architektur-Wahrheit: Es gibt kein Backend

**Heute ist der Jungschar-Hub eine reine Frontend-Testversion mit Fantasiedaten.** Das Backend (`apps/api/src/index.ts`, Hono) kennt genau einen Endpunkt, `GET /api/status` (Antwort `{status, version}`), plus CORS. Es gibt keine Datenbank, keine Konten, keine Sitzungen, keine Uploads, keinen Mailversand.

Daraus folgt, unmissverständlich:

- **Keine einzige Rechteprüfung ist heute serverseitig.** Alle Regeln laufen im Browser: reine Funktionen in `lib/verwaltung/rechte.ts` (`istVerwaltung`, `istAdmin`, `hatGlRecht`, `darfKindSehen`, `teamDarfKind`, `leitetGruppeVon`, `istEigenesKind`) und Aktionen in `lib/demo/*Aktionen.svelte.ts`, die vor jeder Änderung ihre Rolle selbst prüfen. Sie sind mit Unit-Tests (`*.spec.ts`, inkl. Negativfällen) abgesichert. Das ist eine **saubere Regelbeschreibung für das spätere Backend**, aber **kein Schutz**: Jede Person mit Browser-Konsole kann den Demo-Zustand ändern.
- **„Einloggen“ ist eine Rollenwahl.** `/einloggen` setzt per Knopf eine Testansicht (`lib/demo/sitzung.svelte.ts`, gespeichert im `sessionStorage`). Passwörter prüft `lib/demo/passwort.ts` nur auf „nicht leer“.
- **Ein Direktaufruf von `/leitung/*` macht jede eingeloggte Person zur Leitung** (`bereichBetreten('leitung')` in `routes/leitung/+layout.svelte` setzt die Hauptrolle). Das ist gewolltes Testverhalten und zeigt, dass Routen nicht geschützt sind.
- **„wird protokolliert“** heißt heute: ein Eintrag im Demo-Zustand (`protokollieren`), der beim Neuladen verschwindet.
- Die Matrix in [matrix.md](matrix.md) beschreibt deshalb **Sichtbarkeit und Regeln im Demo-Frontend**, nie Serverschutz. Die Spalte „wo geprüft“ nennt Frontend-Funktionen und Tests.

**Konsequenz für das Rework:** Auftrag §3 Regel 2 („Server-seitige Zugriffsprüfungen … bleiben erhalten“) und §8 lassen sich heute nur so erfüllen, dass die **bestehenden Frontend-Regeln und ihre Tests unverändert bleiben** und neue Oberflächen dieselben Funktionen aufrufen. Echte Autorisierung entsteht erst mit Backend #38.

### 2.1 Brief-Funktionen, die ohne Backend nicht echt umsetzbar sind

| Funktion (Brief)                                                                                                                      | Warum Backend nötig                                        | Im Demo-Frontend sinnvoll vorführbar?                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E-Mail-Einladungen für Leitung (§14.1), Benachrichtigung „per E-Mail“                                                                 | Mailversand, Token, Ablauf                                 | Ja: Einladungsliste mit Status ausstehend/angenommen/abgelaufen/widerrufen als Fantasiedaten, Hinweis „Testversion: keine Mail“                                                                                                  |
| Gruppen-Einladungslink mit Direktbeitritt (§11.5)                                                                                     | signierter, widerrufbarer Link, Gültigkeit serverseitig    | Teilweise: Code/Link-Verwaltung (verlängern, widerrufen, neu) als Zustand; Direktbeitritt erst nach Entscheidung (§6)                                                                                                            |
| Datei-Anhänge für Termine/Gruppeninfos (§17), Uploads allgemein                                                                       | Speicher (R2), Typ-/Größenprüfung, Virenscan, Aufbewahrung | Nur Oberfläche: Dropzone, Liste, Fortschritt simuliert. Vorbild: `PapierHochladen.svelte` prüft schon Typ (PDF/JPG/PNG/HEIC) und 10 MB, speichert die Datei aber nicht („Testversion: Die Datei selbst wird nicht gespeichert.“) |
| Konto & Sicherheit (§15): E-Mail ändern, Passwort ändern/Reset, Passkeys, verknüpfte Konten, Geräte/aktive Sitzungen, Sitzung beenden | echte Authentifizierung, Sitzungsverwaltung, Mails         | Nur als Seitenaufbau mit deaktivierten bzw. „Testversion“-markierten Knöpfen; keine vorgetäuschte Wirkung                                                                                                                        |
| Kontolöschung mit 90-Tage-Wiederherstellung, Wiederherstellungsantrag, Links (§15)                                                    | Fristen, Jobs, Einmal-Links, Linkscanner-Schutz            | Nur Erklärtext und Gefahrenbereich; heute steht unter Einstellungen „Deine Daten“ ein Hinweis auf den Echtbetrieb                                                                                                                |
| Benachrichtigungsglocke mit gelesen/ungelesen (§5.3)                                                                                  | Nachrichten je Konto, Zustellung, Push                     | Ja, aus vorhandenen Demo-Ereignissen (z. B. neue Infos `demo.gelesen`, Tauschanfragen, Anfragen) – aber `demo.gelesen` gilt heute **global**, nicht je Konto (STAND §0)                                                          |
| Push-/Mail-Benachrichtigungen                                                                                                         | Push-Dienst, Mail                                          | Nein; Schalter in `/einstellungen` sind schon heute ohne Wirkung                                                                                                                                                                 |
| Galerie mit echten Fotos und doppelter Freigabe (§13.1)                                                                               | Speicher, Freigabe-Workflow, DSFA (Phase 2)                | Nur Platzhalter/Illustrationen, wie heute                                                                                                                                                                                        |
| Minis-Generator als Vorschlag (§12.2)                                                                                                 | nicht zwingend Backend, aber Regeln offen (§18)            | Erst nach Spezifikation; ohne Backend nur als Demo                                                                                                                                                                               |
| Automatische Abzeichen und rückwirkende Neuberechnung (§11.4)                                                                         | dauerhafte Anwesenheitsdaten                               | Logik im Frontend testbar, aber nur im Demo-Zustand                                                                                                                                                                              |
| Kind-Protokoll als PDF verschicken, Admin-Übergabe-Vollzug, Fristen                                                                   | Jobs, Mail                                                 | Läuft heute als Demo (`uebergabenPruefen` beim Laden des Leitungsraums)                                                                                                                                                          |
| Datenexport                                                                                                                           | Server                                                     | Heute deaktiviert, bleibt so                                                                                                                                                                                                     |

---

## 3. Routen-, Feature- und Rollenmatrix

Die vollständige Matrix steht in [matrix.md](matrix.md): die zehn Rollen, alle Routen mit ihrem Zielort in der neuen Navigation, Rollen × Bereiche und eine Liste der Aktionen samt der Stelle, an der sie geprüft werden. Hier stehen nur die Ergebnisse.

### 3.1 Befund: Aktionen ohne eigene Prüfung

`STAND.md` §2 sagt: „Jede Aktion … prüft ihre Rolle selbst.“ Für die folgenden Aktionen in `lib/demo/zustand.svelte.ts` stimmt das nicht. Der Code wurde gelesen, nicht nur durchsucht.

| Klasse                         | Aktionen                                                                                                                                                                                                                           | Folge                                                                                                                                                                                      |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Fehlende Rollenprüfung**     | `dienstEinteilen`, `tauschBestaetigen`, `uebernahmeAblehnen`, `albumSichtbarkeit`, `fundAustragen`                                                                                                                                 | Nur die Oberfläche blendet die Knöpfe aus. `/leitung/minis` prüft nur das Leitungs-Layout. Damit ändert **jede Leitung** den Minis-Plan, auch eine eingeschränkte oder nur eingeteilte GL. |
| **Fehlende Identitätsprüfung** | `tauschAnfragen(…, von)`, `tauschZurueckziehen(…, von)`, `uebernehmen(id, wer)`, `dienstZusagen(schluessel)`, dazu die exportierten Umkehr-Funktionen `zusageZuruecknehmen`, `uebernahmeZurueckziehen`, `fundMeldungZurueckziehen` | Die Person kommt als Parameter herein und wird nicht mit der eingeloggten Person abgeglichen. `tauschZurueckziehen` löscht deshalb auch fremde Tauschanfragen.                             |

Die Tests in `zustand.spec.ts` prüfen bei diesen Aktionen nur das Verhalten, weder Rolle noch Person.

**Behoben mit P0 (6.11.):** Die Minis-Aktionen liegen jetzt in `lib/demo/minisAktionen.svelte.ts` und prüfen Rolle bzw. Person selbst. `fundAustragen` und `albumSichtbarkeit` verlangen die Leitung, `fundMelden` und `fundMeldungZurueckziehen` die Familienseite. Negativtests stehen in `minisAktionen.spec.ts` und `zustand.spec.ts`.

**Restrisiko:** Die Personenprüfung vergleicht Vornamen (`meineMinis()` gegen den Namen im Dienst). In den Testdaten gibt es keine doppelten Vornamen. Das Dienstwochen-Paket (E5) und Backend #38 müssen Kind-IDs statt Namen verwenden.

**Sichere Zwischenlösung (eigenes Paket, nicht Teil dieses Audits):** In jeder Aktion genau das erzwingen, was die Oberfläche heute schon ausblendet:

- Für die Leitungsaktionen gilt `demo.rolle === 'leitung'`.
- Die Minis-Aktionen nehmen die eingeloggte Person statt eines frei übergebenen Namens.
- Dazu kommen Negativtests.

**Nicht** raten, _welche_ Leitung den Minis-Plan führen darf. Der Code-Kommentar spricht von „Mini-Verantwortlichen“, diese Rolle gibt es aber nicht (§7).

### 3.2 Weitere Abweichungen von `STAND.md` §2

- Die Rollen 6, 7 und 9 haben **kein Testkonto**: eingeschränkte GL, eingeteilte GL und Admin ohne Ursprung. Sie entstehen nur durch Aktionen. Für die Rollen-Durchgänge in Phase 5 fehlt deshalb ein schneller Einstieg (§7).

### 3.3 Bestehend, §17 oder neu

- **§17-Erweiterungen ohne Code:**
  - Aktivitäten-Übersicht
  - Glocke
  - Profilmenü und Konto & Sicherheit
  - immersive Startseite
  - automatische Neuigkeiten
  - Titelillustrationen
  - Mehrgruppen-Termine
  - Dateianhänge
  - automatische Abzeichen
  - Direktbeitritt per Einladungslink
  - Einladungsverwaltung mit Verlauf
  - Minis-Generator
  - Teilnehmer-Detailansicht
  - Filter in den Anfragen
- **Neu, aber in §17 nicht gekennzeichnet:**
  - Footer mit fünf Links
  - „Anleitung“ und „Feedback & Kontakt“ im Profilmenü
  - Codes verlängern und widerrufen (§11.5); heute gibt es nur `gruppenCodeErzeugen` und `einladungErneuern`
  - der Ablauf „E-Mail ändern“ (§15)
  - die Filter der Glocke

  Diese Punkte werden in der Umsetzung wie §17 behandelt, also als Erweiterung markiert.

---

## 4. Navigation: heute und nach dem Brief

### 4.1 Heute

- **Handy** (`lib/navigation.ts`, `hauptNavigation`): fünf Punkte, nämlich Start/Leitungsraum · Kalender · Aktionen · Minis · Mehr.
- **PC-Seitenleiste:** Sie hat nur einen Zustand und lässt sich nicht einklappen. Sie besteht aus:
  - Haupt: Start/Leitungsraum, Kalender, Aktionen, Minis
  - „Familie“ für Eltern und GL mit Elternkonto bzw. „Ich“ für Jugend und Mitglieder
  - „Werkzeuge“: Spiele, Fundbüro, Galerie
  - im Fuß Hilfe & Schutz und Einstellungen (`fussNavigation`)
- **Leitungs-Unterseiten** stehen nicht in der Navigation. Man erreicht sie nur über die Karten im Leitungsraum.
- **Konto:** Kontowechsel und Ausloggen liegen in `RollenSchalter.svelte`, am PC unten in der Seitenleiste, am Handy unter „Mehr“. `KopfleisteHandy.svelte` zeigt den Kontonamen, und das schließt Brief §5.3 aus.
- **Test:** `navigation.spec.ts` (14 Fälle) mit der Regel „nie ein Menüpunkt pro Termin“.

### 4.2 Ziel

| Heute                                                                        | Ziel Handy (4 Punkte)                                            | Ziel PC-Seitenleiste                   |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------- |
| Start / Leitungsraum                                                         | 1 Start bzw. Leitungsraum                                        | Start / Leitungsraum                   |
| Kalender                                                                     | 2 Kalender                                                       | Kalender                               |
| Aktionen, Minis (2 Punkte)                                                   | 3 Aktivitäten → Übersicht mit zwei Zugängen                      | Kategorie Aktivitäten: Aktionen, Minis |
| Mehr                                                                         | 4 Menü                                                           | entfällt                               |
| Familie / Ich                                                                | Menü → Mein Bereich                                              | Kategorie Mein Bereich                 |
| Werkzeuge (Spiele, Fundbüro, Galerie)                                        | Menü → Entdecken                                                 | Kategorie Entdecken                    |
| Leitungsraum-Karten (Gruppe, Planen, Minis, Aktionen, Verwaltung, Protokoll) | Menü → Organisation (nur Leitung)                                | Kategorie Organisation (nur Leitung)   |
| Hilfe & Schutz, Einstellungen (Fuß)                                          | Profilmenü                                                       | Profilmenü                             |
| RollenSchalter (Kontowechsel, Ausloggen)                                     | Profilmenü; der Kontowechsel bleibt als Werkzeug der Testversion | Profilmenü                             |

Die genaue Zuordnung jeder Route steht in matrix.md §2.

### 4.3 Offene Stellen

- **GL mit Elternkonto:** Punkt 1 ist der Leitungsraum, der Familienbereich liegt unter „Mein Bereich“. Heute wechselt `bereichBetreten` beim Betreten die wirkende Rolle. Das muss in der neuen Struktur gleich bleiben (#79), sonst sieht Katrin ihr Kind mit Leitungsrechten.
- **`/leitung/minis` und `/leitung/aktionen`:** Fachlich gehören sie zu „Aktivitäten“, rechtlich zur Leitung. Vorschlag: unter Organisation einordnen und von der jeweiligen Aktivitäten-Seite aus für die Leitung verlinken. Das ist eine IA-Feinheit nach Brief §18 und wird vorgelegt.
- **Kategorie-Übersichtsseiten:** Laut Brief §5.2 führt der Kategoriename zu einer Übersicht. Für „Organisation“ ist das der heutige Leitungsraum. Für „Mein Bereich“ und „Entdecken“ gibt es noch keine Übersicht.
- **`/mehr`** bleibt als Route bestehen (wegen Lesezeichen), zeigt aber das Menü.

---

## 5. Komponenten und Designsystem

### 5.1 Tokens gegen Brief §3.1

`lib/design/tokens.css` übernimmt die Brief-Palette schon fast vollständig (B1, #85):

| Brief §3.1                                               | Token                                                                    | Gleich?    |
| -------------------------------------------------------- | ------------------------------------------------------------------------ | ---------- |
| Dunkles Petrol `#0b4a50`                                 | `--farbe-petrol-900` → `--navigation`                                    | ✓          |
| Haupt-Petrol `#007883`                                   | `--farbe-petrol-700` → `--akzent`                                        | ✓          |
| Helleres Petrol `#019aaa`                                | `--farbe-petrol-500`                                                     | ✓          |
| Helles Petrol `#d3ecee`                                  | `--farbe-petrol-100` → `--akzent-hell`                                   | ✓          |
| Sehr helles Petrol `#e6f4f5`                             | `--farbe-petrol-50` → `--navigation-text`                                | ✓          |
| Ocker / Dunkles Ocker / Helles Ocker                     | `--farbe-ocker`, `-dunkel`, `-hell`                                      | ✓          |
| Diözesan-Gelb `#fdc638`                                  | `--farbe-gelb` → `--hinweis`                                             | ✓          |
| Wappen-Rot `#b8312f` (Gefahr, kritisch)                  | `--farbe-wappen-rot`; **Gefahr nutzt aber `--warnung: #b42318`**         | Abweichung |
| Wappen-Grün `#3b7a3f` (positiv)                          | `--farbe-wappen-gruen`; **Erfolg nutzt aber `--erfolg: #2e6b32`**        | Abweichung |
| Hintergrund, Oberfläche, Haupttext, Sekundärtext, Linien | `--farbe-grund`, `-flaeche`, `-tinte`, `--farbe-text-2`, `--farbe-linie` | ✓          |

- **Über den Brief hinaus (bestehend, bleibt):**
  - Gruppenfarben, darunter Aktion = Oliv-Limette `#7d8807` (#86)
  - Kinderfarben
  - Flächen für Hinweis, Vorschlag, Warnung und Erfolg
- **Abweichung Rot/Grün:** Die Statustöne sind etwas dunkler als die Wappenfarben, vermutlich wegen des Kontrasts. Vorschlag: so lassen, denn das ist eine kleine visuelle Entscheidung (Auftrag §10). In Phase 2 die Kontrastwerte nachmessen und im Token-Kommentar festhalten.
- **Schriften:** DM Sans (`--schrift-text`) und DM Serif Display (`--schrift-anzeige`) sind gesetzt. ✓
- **Formen:** Es gibt vier Radien plus Blatt-Ecken und Pille. Brief §3.3 warnt vor „Pillen für alles“, heute sind Knöpfe, Chips und Navigation Pillen. Das wird in Phase 2 bewertet und nicht vorab geändert.
- **Schatten:** Es gibt keine Schatten-Tokens. Für Bottom Sheet, Side Panel und Profil-Dropdown braucht es zwei Stufen.
- **Themes:** Der Kopf von `tokens.css` nennt weitere Themes (klar, bento, kirchenjahr, abenteuer). Ein dunkles Theme und die Theme-Auswahl sind offen (#41).

### 5.2 Komponenten

- **Vorhanden und weiterzuverwenden:**
  - Bedienelemente: `Knopf`, `Feld`, `StatusChip`, `FilterChips`, `Umschalter`
  - Dialog und Meldungen: `Bestaetigung` (Dialog, natives `<dialog>`), `Meldungen` (Toast mit Rückgängig), `Leer`, `InfoBox`, `Erklaerung` (ⓘ, B2)
  - Seitenaufbau: `SeitenKopf`, `RueckLink`, `TerminZeile`
  - Navigation: `Seitenleiste`, `UntereNavigation`, `KopfleisteHandy`, `MehrMenue`, `RollenSchalter`
  - Sonstiges: `AbenteuerPass`, `Fortschritt`, `GruppenPunkt`, `KindMarke`, `TestdatenHinweis`
- **Fehlt:**
  - Bottom Sheet und Side Panel
  - Glocke mit Liste
  - Profil-Dropdown
  - Footer
  - einklappbare Seitenleisten-Kategorie
  - Bildbetrachter für die Galerie
  - Dropzone (Vorbild `PapierHochladen.svelte`)
- **Bekannte Lücke:** `FilterChips` und `Umschalter` sind noch 40 statt 44 px hoch (STAND §0, vorgemerkt für B3).
- **Überschneidungen:** `MehrMenue` und `Seitenleiste` bauen dieselbe Liste in zwei Formen. Mit dem Menü-Punkt und dem Profil-Dropdown kommen zwei weitere dazu. Vorschlag: eine Datenquelle (`lib/navigation.ts`) für alle Darstellungen.

### 5.3 Icons

Gezählt per Suche in `routes/**` und `lib/components/**` (`*.svelte`), Stand 6.11.:

- **`Icon.svelte`:** ein SVG-Satz mit 17 Namen, nur für die Navigation: `start`, `kalender`, `aktionen` (Zelt mit Wimpel), `minis`, `mehr`, `spiele`, `fundbuero`, `galerie`, `hilfe`, `leitung`, `dienstplan`, `gruppen`, `abzeichen`, `info`, `person`, `einstellungen`.
  - Er wird 6× direkt aufgerufen (`<Icon`) und etwa 24× über `icon`-Angaben in den Navigationsdaten.
  - Dazu kommen 6 weitere `<svg>` direkt im Markup.
- **Unicode-Zeichen** (Muster `[✓✗›→⋯←▾▸★☆✕×]`): 69 Stellen in 30 Dateien.
  - Verteilung: `→` 18, `✓` 14, `›` 12, `⋯` 12, `←` 10, `×` 2, `✕` 1.
  - Das `←` im Rücklink „← Gruppe {Name}“ ist eine B1-Entscheidung.
- **Emoji** (Muster U+1F300–1FAFF, U+2600–26FF): 25 Stellen in 7 Dateien.
  - **Abschnittssymbole im Stammblatt** (`symbol="🪪"`, `🚸`, `👨‍👧`, `🩹`, `💬`, `👪`, `📝`, `🔒`, `🕑`, `📅`) in `FamilienStammblatt`, `InfoKind`, `leitung/gruppe/[kind]` und `mehr/kinder/[kind]`. Das sind UI-Icons, und die erlaubt Brief §3.4 nicht.
  - `⚠` steht vor „Allergie“ (`KinderListe`, `leitung/gruppe/[kind]`), `🗓` in einer Textzeile (`LeitungVerwalten`).
  - Die Gruppensymbole (z. B. 🦊, Hinweis in `GruppeFelder`) sind Nutzerdaten und bleiben erlaubt (§3.4).
- **Folge für Phase 2:** Den `Icon`-Satz zu einem geschlossenen System ausbauen (Strichstärke 2, `viewBox` 24). Unicode-Zeichen und Abschnitts-Emoji schrittweise ersetzen. Wo kein gutes Icon passt, steht Text.

---

## 6. Widersprüche und Risiken

Hier wird nur gesammelt. Jeder Punkt wird dem Projektinitiator einzeln vorgelegt. Bis zur Entscheidung gilt die genannte sichere Zwischenlösung.

### 6.1 Widersprüche zwischen Brief, Entscheidungen und Code

| #   | Thema                                   | Brief                                                                                                            | Bestand (Code/Entscheidung)                                                                                                                                                                              | Sichere Zwischenlösung                                                                                                            |
| --- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| W1  | **2FA**                                 | §15: 2FA „als mögliche spätere Erweiterung“                                                                      | Entscheidung 0004: Für die Leitung sind Passwort und 2FA Pflicht                                                                                                                                         | 0004 gilt, bis anders entschieden ist. Die Seite Konto & Sicherheit bekommt einen Platz für 2FA.                                  |
| W2  | **E-Mail ändern ohne Bestätigungsmail** | §15: neue Adresse plus aktuelles Passwort genügen, an die alte Adresse geht eine Warnung mit „Das war nicht ich“ | STAND §6: höchste Sicherheitsstandards. Ohne Bestätigung kann ein Tippfehler das Konto aussperren, und ein Angreifer mit Passwort übernimmt die Adresse.                                                 | Betrifft nur das Backend. In der Oberfläche nur den Aufbau zeigen und die Regel offen lassen.                                     |
| W3  | **Minis: Aufgaben oder Dienstwochen**   | §12.1: nur Dienstwoche So–Sa mit eingeteilten Personen, keine liturgischen Aufgaben                              | `lib/demo/minis.ts`: `Dienstrolle = 'Leuchter' \| 'Kreuz' \| 'Weihrauchfass' \| 'Schiffchen'`, Dienste je Gottesdienst und Rolle, Tausch und Zusage je Rolle                                             | Das ist ein Umbau des Datenmodells, kein Design. Erst nach der Entscheidung anfassen und bis dahin das Modell unverändert lassen. |
| W4  | **Einladungslink mit Direktbeitritt**   | §11.5/§17: Mit einem persönlichen Link tritt man nach Annahme direkt bei                                         | Heute wird ein Code eingelöst und danach bestätigt die Leitung (`codeEinloesen`, `anmeldungBestaetigen`)                                                                                                 | Das ist eine Rechteänderung. Der heutige Ablauf bleibt bis zur Entscheidung.                                                      |
| W5  | **Anmeldung zu Aktionen**               | §9.2: „vorhandene Anmelde- und Kapazitätsfunktionen erhalten“                                                    | `aktionen/[id]` zeigt nur die InfoBox „Noch nicht verfügbar“. Die echte Anmeldung kommt in Phase 2 des Produkts nach der DSFA.                                                                           | Nichts erfinden. Den Hinweis im neuen Design übernehmen.                                                                          |
| W6  | **Footer-Rechtstexte**                  | §5.4: Impressum, Datenschutz, Nutzungsbedingungen                                                                | Diese Seiten gibt es nicht (#39)                                                                                                                                                                         | Den Footer bauen und die Links auf eine Seite „Folgt mit dem Echtbetrieb“ führen. Keine Texte erfinden.                           |
| W7  | **Abmelden oder Ausloggen**             | §5.3: „Abmelden“                                                                                                 | B2 (`wortschatz.ts`): `ausloggen: 'Ausloggen'` als Paar zu „Einloggen“ (`/einloggen`). „Anmelden“ meint in der App die Anmeldung von Kindern und zu Aktionen (`/mehr/kinder/anmelden`, `aktionen/[id]`). | B2 bleibt („Ausloggen“), bis anders entschieden ist.                                                                              |

### 6.2 Kein Widerspruch (bestätigt)

- **Kalender:** Die Standardansicht ist die Liste (`let ansicht = $state<Ansicht>('liste')`), wie im Brief §8.
- **Papierkorb:** Verantwortliche und Admin sehen ihn, wiederherstellen kann nur der Admin. Das deckt sich mit Brief §14.4.
- **„wird protokolliert“:** Der Satz steht nirgends in der Oberfläche, nur in Code-Kommentaren. Notfallkarte, Abholung und Küchennamen werden unsichtbar protokolliert (`notfallkarteOeffnen`, `abholungAnsehen`, `kuecheNamenAnsehen`). Das ist mit Brief §9.3/§10 vereinbar, solange das Rework keinen Hinweis einblendet.

### 6.3 Technische Risiken

| #   | Risiko                                                                             | Wirkung                                                                                                                         | Umgang                                                                                                                                      |
| --- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | **Kein Backend** (§2)                                                              | Keine Rechteprüfung ist echter Schutz. Auftrag §3 Regel 2/3 ist heute nur als Frontend-Regel erfüllbar.                         | Frontend-Regeln und ihre Tests bleiben unverändert, und neue Oberflächen rufen dieselben Funktionen auf. Echte Autorisierung kommt mit #38. |
| R2  | **Fehlende Rollen- und Identitätsprüfung** (§3.1)                                  | Die Regelbeschreibung für #38 ist an diesen Stellen lückenhaft, und das Rework könnte die Lücke in neue Oberflächen übernehmen. | Eigenes kleines Paket **vor** Phase 2, mit Negativtests                                                                                     |
| R3  | **`demo.gelesen` gilt global** statt je Konto                                      | Die Glocke zeigt nach einem Kontowechsel einen falschen Gelesen-Stand.                                                          | Für die Glocke ein Gelesen-Zustand je Konto. Der Umbau gehört in das Glocken-Paket.                                                         |
| R4  | **Direktaufruf `/leitung/*`** macht jede Person zur Leitung                        | Das ist gewolltes Testverhalten, verdeckt in Tests aber Rechtefehler der neuen Navigation.                                      | Navigationstests prüfen die Sichtbarkeit je Rolle, nicht nur die Erreichbarkeit.                                                            |
| R5  | **Zähler in der Oberfläche** gegen Brief §5.3 (keine Badges an Navigationspunkten) | Zähler wie „Anmeldeliste (n)“ sind Inhalt und erlaubt, Badges an Navigationspunkten nicht.                                      | Bei der Glocke prüfen, dass kein Navigationspunkt einen Zähler bekommt.                                                                     |
| R6  | **E2E mit echtem Datum**                                                           | Jeder Stichtag vom 13.10. bis 12.12. muss passen.                                                                               | Wie bisher: Tests legen ihre Daten selbst an.                                                                                               |
| R7  | **Datenmodell Minis** (W3)                                                         | Ein Umbau auf Dienstwochen ändert Tausch, Zusage und Leitungsplan und alle Tests dazu.                                          | Erst nach Entscheidung und Spezifikation, eigenes Paket                                                                                     |

---

## 7. Offene Punkte

### 7.1 Aus Brief §18

- **Minis-Algorithmus:** Unklar sind Verhinderungen, Ausfälle, die minimale Anzahl, ungerade Geschwisterzahl und zu wenige Oberminis. Dazu kommt die Grundsatzfrage W3.
- **Filter der Glocke:** Heute gibt es diese Ereignistypen im Demo-Zustand: neue Infos, Tauschanfragen und Übernahmen, Anmelde- und Beitrittsanfragen, Lösch- und Auflösungsanfragen, Admin-Übergaben, Hinweise. Die Filter werden erst festgelegt, wenn die Liste geprüft ist.
- **Upload-Grenzen:** Ein Vorbild gibt es in `lib/verwaltung/papier.ts` (PDF/JPG/PNG/HEIC, 10 MB). Offen sind Speicherfristen und Prüfung (Virenscan). Das gehört zum Backend.
- **Rechtstexte:** W6, #39.
- **IA-Feinheiten:** §4.3, also wohin `/leitung/minis` und `/leitung/aktionen` kommen, die Kategorie-Übersichten und die GL mit Elternkonto.

### 7.2 Weitere

- **Wer führt den Minis-Plan?** Im Code-Kommentar stehen „Mini-Verantwortliche“, eine solche Rolle gibt es nicht. Heute darf jede Leitung den Plan führen. Mögliche Antworten: ein neues `GlRecht` „minis“, eine eigene Rolle oder „alle Leitungen“. Das ist eine Rechtefrage.
- **Testkonten** für „Admin ohne Ursprung“ und „eingeteilte GL“ fehlen (§3.2). Mit ihnen ließen sich die Rollen in Phase 5 durchgehen, ohne vorher Aktionen auszuführen.
- **Theme-Auswahl und dunkles Theme:** #41.
- **Reihenfolge Rework und Backend #38:** Laut STAND §5 kommt das Backend „nach dem Design Rework 2.0“. Dafür spricht, dass das Rework die Oberflächen festlegt, die das Backend bedienen muss. Dagegen spricht, dass mehrere Brief-Funktionen (§2.1) ohne Backend nur Attrappen bleiben und dass R1/R2 erst mit dem Backend wirklich gelöst sind.

---

## 8. Umsetzungsplan (Paketfolge)

Jedes Paket bekommt einen eigenen Branch und PR, kurze Fragen vorab, Spezifikation, Plan, Umsetzung, Review und grüne CI. Nach jedem Paket gibt es Screenshots bei 390 und 1280 px.

| Paket                             | Inhalt                                                                                                                                                                              | Voraussetzung                 |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| **P0 Rollenfix**                  | Rollen- und Identitätsprüfung für die Aktionen aus §3.1 (sichere Zwischenlösung), Negativtests, `STAND.md` §2 korrigieren                                                           | Entscheidung „zuerst beheben“ |
| **P1 Tokens und Icons** (Phase 2) | Schatten-Tokens, Kontrastwerte Rot/Grün festhalten, `Icon`-Satz zum System ausbauen, Unicode/Emoji in Komponenten ersetzen, `FilterChips`/`Umschalter` 44 px                        | –                             |
| **P2 Shell Handy**                | 4-Punkte-Navigation, Aktivitäten-Übersicht (§17), Menü statt „Mehr“, Kopfleiste ohne Namen                                                                                          | P1; IA-Feinheiten §4.3        |
| **P3 Shell PC**                   | Seitenleiste mit drei Zuständen, einklappbaren Kategorien und gespeicherter Präferenz                                                                                               | P2                            |
| **P4 Profilmenü und Footer**      | Dropdown, Profilseite, Konto & Sicherheit nur als Aufbau (§2.1), Footer ohne erfundene Texte                                                                                        | P2; W1, W6, W7                |
| **P5 Glocke**                     | Liste und Panel, Bottom Sheet am Handy, Gelesen je Konto (R3)                                                                                                                       | P2; Filter §7.1               |
| **Phase 3**                       | Seitengruppen in dieser Reihenfolge: Start/Leitungsraum → Kalender/Aktivitäten/Aktionen → Minis (nach W3) → Familie/Mitglied/Entdecken → Gruppen und Verwaltung → Profil/Sicherheit | Phase 2                       |
| **Phase 4**                       | Higgsfield: zuerst Art Direction und ein Musterbild zur Freigabe, dann die Asset-Familie                                                                                            | Phase 3 in Teilen             |
| **Phase 5**                       | QA mit allen zehn Rollen, Leer- und Fehlerzustände, lange Texte, Tastatur, Reduced Motion                                                                                           | alles                         |

**Nicht ohne Entscheidung:** W2–W4 (E-Mail-Ablauf, Minis-Modell, Direktbeitritt) und alles, was Rechte verändert. Sie werden zurückgestellt, bis entschieden ist. Der Rest der jeweiligen Phase läuft weiter.

**Entscheidung des Projektinitiators:** Kommt das Rework vor oder nach Backend #38 (§7.2)?

---

## 9. Entscheidungen des Projektinitiators (6. November 2026)

| #   | Frage                            | Entscheidung                                                                                                                                                                                                                                                                                                                                                                                    |
| --- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | Rollenfix (§3.1)                 | **P0 zuerst**, vor Phase 2. Jede Aktion verlangt, was die Oberfläche heute voraussetzt (Leitung bzw. die eingeloggte Person). Dazu kommen Negativtests.                                                                                                                                                                                                                                         |
| E2  | Wer führt den Minis-Plan? (§7.2) | Eine **eigene, kombinierbare Zusatzrolle „Minis-Verantwortliche“**. Man kann sie zusätzlich zu GL, Verantwortliche usw. haben. In der Oberfläche ist sie klar von der GL getrennt, weil Minis kein Jungschar-Bereich sind. Sie kommt als eigenes Paket nach P0. P0 sichert bis dahin „ist Leitung“ ab.                                                                                          |
| E3  | 2FA (W1)                         | **Entscheidung 0004 bleibt: Für die Leitung ist 2FA Pflicht, aber bequem.** Ein Passkey zählt als 2FA. Ein Gerät bleibt 30 Tage gemerkt. Nachgefragt wird nur bei einem neuen Gerät oder Browser und bei heiklen Aktionen (Admin-Übergabe, Rechte ändern, Konto löschen).                                                                                                                       |
| E4  | E-Mail ändern (W2)               | Man gibt die neue Adresse und das aktuelle Passwort ein, die Leitung zusätzlich die 2FA. **Danach fragt ein Dialog nach und zeigt die neue Adresse groß an („Stimmt diese Adresse?“).** Es gibt **keinen** Bestätigungsklick an die neue Adresse. Die alte Adresse bekommt sofort eine Warnung, und ihr Link „Das war nicht ich“ bleibt eine Zeit lang gültig. Die Frist legt das Backend fest. |
| E5  | Minis-Modell (W3)                | **Wie im Brief: nur Dienstwochen (So–Sa) mit eingeteilten Personen**, keine liturgischen Aufgaben. Getauscht wird Person gegen Dienstwoche. Das wird ein eigenes Paket mit Spezifikation, der Generator wird separat besprochen. Bis dahin bleibt das alte Modell.                                                                                                                              |
| E6  | Einladungslink (W4)              | **Wie im Brief, mit Grenzen:** Ein persönlicher Link gehört zu genau einer Familie bzw. Person, gilt einmal, läuft ab (Vorschlag 14 Tage) und lässt sich widerrufen. Er führt zum direkten Beitritt, und die Leitung wird informiert. Der allgemeine Code braucht weiterhin die Bestätigung der Leitung.                                                                                        |
| E7  | Anmeldung zu Aktionen (W5)       | Keine Entscheidung nötig. Der Hinweis „Noch nicht verfügbar“ bleibt bis zur echten Anmeldung nach der DSFA.                                                                                                                                                                                                                                                                                     |
| E8  | Footer-Rechtstexte (W6)          | **Platzhalterseite** „Folgt mit dem Echtbetrieb“, als Testversion markiert. Die Texte kommen später mit juristischer Prüfung (#39).                                                                                                                                                                                                                                                             |
| E9  | Abmelden oder Ausloggen (W7)     | **„Ausloggen“ bleibt** (B2).                                                                                                                                                                                                                                                                                                                                                                    |
| E10 | Reihenfolge (§7.2)               | **Rework zuerst**, dann Backend #38. Konto & Sicherheit, Uploads und Mails gibt es bis dahin nur als Aufbau mit dem Hinweis auf die Testversion.                                                                                                                                                                                                                                                |

**Stand 7.11.:** P0, P0b, P1 und P2 sind erledigt.

**Neue Paketfolge:** P0 Rollenfix → P0b Zusatzrolle Minis-Verantwortliche → P1 Tokens/Icons → P2 Shell Handy → P3 Shell PC → P4 Profilmenü/Footer → P5 Glocke → Phase 3 (darin das Minis-Paket nach E5) → Phase 4 → Phase 5 → Backend #38.
