# Design Rework 2.0 – Phase 1: Audit

**Stand:** 2. November 2026 · **Code-Basis:** `main` = `14a096f` · **Branch:** `docs/rework-phase1-audit`
**Zweck:** Bestandsaufnahme vor dem Umbau (Auftrag §9, Phase 1). In Phase 1 wurde **kein Code geändert**. Widersprüche werden hier gesammelt, **nicht** aufgelöst; die Entscheidungen trifft der Projektinitiator.

Begleitdatei: [matrix.md](matrix.md) (Routen-, Feature- und Rollenmatrix).

---

## 1. Quellen und Sichtprüfung

### 1.1 Gelesen

| Quelle                                                                 | Umfang                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/design-rework-2.0/designbrief.md`                                | vollständig (481 Zeilen)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `docs/design-rework-2.0/claude-auftrag.md`, `README.md`                | vollständig                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `docs/STAND.md`                                                        | vollständig (§0–§6)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `docs/entscheidungen/0004-anmeldung-und-externe-dienste.md`            | vollständig                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Code auf `main` (maßgeblich)                                           | `apps/web/src/routes/**` (alle Seiten, Layouts, Umleitungen), `lib/navigation.ts`, `lib/demo/konten.ts`, `lib/demo/sitzung.svelte.ts`, `lib/demo/bereich.svelte.ts`, `lib/demo/freieSeiten.ts`, `lib/verwaltung/rechte.ts`, `lib/demo/*Aktionen.svelte.ts` (Rollenprüfungen per Suche), `lib/components/**` (Bestand, Rollenprüfungen per Suche), `lib/design/tokens.css`, `lib/wortschatz.ts`, `lib/demo/passwort.ts`, `lib/verwaltung/papier.ts`, `apps/api/src/index.ts`, Testdateien (`*.e2e.ts`, `*.spec.ts`) per Suche nach Rollen-/Negativfällen |
| Bestandsdokumente Teil A–C (`.superpowers/brainstorm/design-bericht/`) | nur als Referenz und gezielt (Gliederung, Abschnitte zu Navigation, Icons, Farben)                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

### 1.2 Screenshots

- **Bestand:** `.superpowers/brainstorm/design-bericht/shots/` enthält **76 JPG** (38 Handy, 38 PC) und eine `index.json`. Die Zahl „77“ in `STAND.md` zählt die `index.json` mit; der Brief nennt richtig 76.
- **Stand 1.11., also vor B1/B2:** veraltet bei Farben/Gruppenfarben, „Anmelden“ (heute `/einloggen`, „Einloggen“/„Ausloggen“), Glossar-/Erklär-Reitern (heute ⓘ über `Erklaerung.svelte`), Galerie-Sichtbarkeit (heute 3 Stufen seit D2) und Foto-Zustimmungen (heute im Stammblatt).
- **Tatsächlich geöffnet:** siehe §1.3. Über nicht geöffnete Bilder trifft dieses Audit keine Aussage.

### 1.3 Geöffnete Screenshots

**Bis Teil 1 wurde kein Screenshot geöffnet** (weder aus `shots/` noch frisch erzeugt). Alle Aussagen in diesem Dokument stammen aus dem Code. Die Sichtprüfung (Stichprobe aus `shots/` plus frische Aufnahmen 390/1280 px nach `.superpowers/sdd/rework-phase1/shots/`) ist für die Fortsetzung offen.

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

## Noch offen (Fortsetzung in neuer Sitzung)

Fertig sind §1 (ohne Sichtprüfung) und §2. Es fehlen die Abschnitte 3–8 des Auftrags. Hier die Zwischenergebnisse aus dem Code (`main` 14a096f), damit die nächste Sitzung direkt weitermachen kann.

### §3 Routen-/Feature-/Rollenmatrix (`matrix.md`, noch nicht angelegt)

- **Routen** (`apps/web/src/routes`): `/einloggen`, `/` (Start), `/kalender`, `/aktionen`, `/aktionen/[id]`, `/minis`, `/spiele`, `/fundbuero`, `/galerie`, `/hilfe`, `/einstellungen`, `/mehr`, `/mehr/infos`, `/mehr/pass`, `/mehr/kinder`, `/mehr/kinder/[kind]`, `/mehr/kinder/anmelden`, `/mehr/kinder/info/[kind]`, `/leitung`, `/leitung/gruppe`, `/leitung/gruppe/[kind]`, `/leitung/planen`, `/leitung/minis`, `/leitung/aktionen`, `/leitung/verwaltung`, `/leitung/verwaltung/protokoll`.
- **Umleitungen:** `/anmelden` → `/einloggen`; `/leitung/gruppen` → `/leitung/gruppe`; `/leitung/abzeichen` → `/leitung/gruppe#abzeichen`; `/leitung/termine` → `/leitung/planen`; `/leitung/info` → `/leitung/planen#infos`. **Abweichung:** `STAND.md` §2 nennt `/gruppen`, `/abzeichen`, `/termine`, `/info` ohne das Präfix `/leitung/`. Im Code liegen sie unter `/leitung/`.
- **Ohne Login frei:** nur `/einloggen`, `/anmelden` und `/hilfe` (`lib/demo/freieSeiten.ts`, Wächter in `routes/+layout.ts` und `+layout.svelte`).
- **Testkonten** (`lib/demo/konten.ts`):
  - Eltern = Familie Berger.
  - Jugend 14–17 = Sophie; Mitglied ab 18 = Elias (beide Rolle `jugend`).
  - GL = Katrin (Füchse, **hat das Elternkonto** Familie Huber mit Ben, `personId: 'p-katrin'` in `lib/demo/verwaltung.ts`) und Sarah (Wichtel, ohne Elternkonto).
  - Verantwortliche = Theresa und Veronika; Admin = Johanna (**Ursprungs-Admin**, `ursprung: true`).
  - **Es gibt kein Testkonto „Admin ohne Ursprung“** und **keine eingeteilte GL im Startzustand** (`demo.einteilungen = []`). Beides entsteht erst durch Aktionen („Zum Admin ernennen“ bzw. `EinteilungAnlegen`).
- **Bereichs- und Rollenlogik:** `lib/demo/bereich.svelte.ts` (`kontoSicht`, `navRolle`, `bereichBetreten`) und `lib/verwaltung/doppelrolle.ts`. Die Familien-Layouts (`/mehr/kinder`, `/mehr/infos`, `/mehr/pass`) setzen `bereichBetreten('familie')`. `routes/leitung/+layout.svelte` setzt `'leitung'`, macht bei einem Direktaufruf jede Person zur Leitung und zeigt „Kein Zugriff“ ohne Leitungsrolle.
- **Seitenvarianten:**
  - `/mehr/pass` und `/mehr/infos` nur für Eltern (sonst Leer-Zustand); `/mehr/kinder/anmelden` nur für Eltern („Nur für Eltern.“); `/mehr/kinder/info/[kind]` nur für gekoppelte Eltern eines Mitglieds.
  - `/kalender`: Eltern filtern nach Kind, die Leitung nach Gruppe, eine GL mit Elternkonto bekommt zusätzlich „meine Kinder“ (`mitMeinenKindern`). Standardansicht ist `'liste'`.
  - `/aktionen/[id]`: Der Anmeldeknopf zeigt nur die InfoBox „Noch nicht verfügbar“. Die Leitung bekommt einen Link zur Anmeldeliste.
  - Fundbüro und Galerie: Die Leitung (`demo.rolle === 'leitung'`) trägt aus bzw. setzt die Sichtbarkeit.
  - Die Leitungsraum-Karte „Verwaltung“ gibt es nur mit `istVerwaltung`.
- **Rechte im Demo-Frontend (wo geprüft):**
  - `lib/verwaltung/rechte.ts`: `istVerwaltung`, `istAdmin`, `hatGlRecht`, `istEingeschraenkt`, `darfKindSehen`/`teamDarfKind` (eigene Gruppen plus Einteilung am Stichtag, gesperrte Kinder nie), `istEigenesKind`. Test `rechte.spec.ts` (22 Fälle).
  - GL-Rechte (`GlRecht` in `modell.ts`): aufnehmen, stammblatt, abzeichen, anwesenheit, wechsel, herausnehmen, gruppe-bearbeiten, planen. Geprüft über `glRechtFehlt()` in `zustand.svelte.ts`:
    - planen: terminAnlegen, terminAbsagen, terminLoeschen, infoSenden, infoZurueckziehen
    - aufnehmen: kindAnlegen, einladungErneuern, gruppenCodeErzeugen, anmeldungBestaetigen, anmeldungAblehnen
    - wechsel: alle `wechsel*`
    - herausnehmen: ausGruppeNehmen, nichtMehrDabei, aufloesungBeantragen
    - abzeichen: abzeichenVergeben, abzeichenEntfernen
    - Rechte einschränken darf nur der Admin (`rechteAktionen.svelte.ts`, Test `rechteAktionen.spec.ts`).
  - `verwaltungAktionen.svelte.ts` (Test `verwaltungAktionen.spec.ts`, 104 Fälle):
    - `darfVerwalten` (Verantwortliche und Admin): kindLoeschen, Löschanfrage bestätigen/ablehnen, gruppeAnlegen, leereGruppeLoeschen, personAnlegen, glErnennen/glEntfernen, rolleNehmen (Verantwortliche nur durch den Admin).
    - `nurAdmin`: wiederherstellen (Papierkorb), aufloesungBestaetigen, gruppeAufloesenDirekt, gruppeSamtKindernLoeschen, stufeSetzen.
    - Den Papierkorb sehen Verantwortliche und Admin, Wiederherstellen kann nur `admin` (`Papierkorb.svelte`). **Das deckt sich mit Brief §14.4.**
  - `uebergabeAktionen.svelte.ts` (Test 49 Fälle):
    - Übergabe beantragen und bestätigen nur Verantwortliche (zwei verschiedene).
    - Widersprechen und Sperre aufheben: Admin.
    - zumAdminErnennen, uebergabeZustimmen, adminHerabstufen, ursprungWeitergeben/ursprungAbgeben: nur der Ursprungs-Admin, mit Passwortfeld (`passwort.ts` prüft nur „nicht leer“).
  - `protokollAktionen.svelte.ts`: Protokoll sowie Kind-Protokoll freigeben/zurücknehmen/schicken = Verwaltung; Archiv herunterladen/löschen = Admin; das freigegebene Kind-Protokoll sieht das Familienkonto.
  - Weitere Prüfungen:
    - `papierAktionen.svelte.ts`
    - `einteilungAktionen.svelte.ts` (Einteilung anlegen = Verwaltung)
    - `hinweisAktionen.svelte.ts` (Verwaltung)
    - `infoElternAktionen.svelte.ts` (das Mitglied koppelt seine Eltern)
    - Familie: `familie.svelte.ts` und `eigenesKind()` in vorschlagBestaetigen, loeschungBeantragen, elternteilEinladen
    - `sichtbarkeitSetzen`: nur Jugendliche 14–17 für sich selbst
  - **Befund (Risiko für §6):** Einige Aktionen in `zustand.svelte.ts` haben **keine eigene Rollenprüfung**, nur die Oberfläche blendet aus: `albumSichtbarkeit`, `fundAustragen`, `dienstEinteilen`, `tauschBestaetigen` (geprüft per Lesen des Codes). Bei `tauschZurueckziehen`, `tauschAnfragen`, `dienstZusagen`, `uebernehmen` und `fundMelden` fehlt sie ebenfalls (ermittelt per Suche, noch genau prüfen). Das widerspricht `STAND.md` §2 („Jede Aktion … prüft ihre Rolle selbst“). Außerdem darf jede Leitung den Minis-Plan ändern, auch ohne GL-Recht. Die Tests in `zustand.spec.ts` zu `albumSichtbarkeit`/`fundAustragen`/`dienstEinteilen` prüfen nur das Verhalten, keine Rolle.
- **Spalte „Brief“:** Die Kandidaten aus §17 markieren. §17 nennt das Profilmenü, die Konto-&-Sicherheit-Seite und die Glocke nur allgemein. **Nicht einzeln gekennzeichnet** sind: der Footer, Anleitung und Feedback & Kontakt im Profilmenü, das Verlängern und Widerrufen von Codes nach §11.5 (heute gibt es nur `gruppenCodeErzeugen` und `einladungErneuern`), der Ablauf „E-Mail ändern“ aus §15 und die Filter der Glocke.

### §4 Navigation heute → Brief

- **Heute** (`lib/navigation.ts`, Test `navigation.spec.ts` mit 14 Fällen, Regel „nie ein Menüpunkt pro Termin“):
  - Handy: 5 Punkte Start/Leitungsraum · Kalender · Aktionen · Minis · Mehr (`hauptNavigation`).
  - PC-Seitenleiste: Haupt (Start/Leitungsraum, Kalender, Aktionen, Minis); die Gruppe „Familie“ für Eltern und GL mit Elternkonto (Meine Kinder, Infos, Abenteuer-Pass) bzw. „Ich“ für Jugendliche und Mitglieder (Meine Daten → `/mehr/kinder`); „Werkzeuge“ (Spiele, Fundbüro, Galerie); im Fuß Hilfe & Schutz und Einstellungen (`fussNavigation`).
  - `/mehr` zeigt `mehrNavigation`.
- Die Leitungs-Unterseiten (`/leitung/*`) stehen heute **nicht** in der Navigation. Man erreicht sie nur über die Bereichskarten im Leitungsraum, die Verwaltung nur über ihre Karte bzw. `#anfragen`. Im Brief gehören sie unter „Organisation“.
- Kontowechsel („Du siehst die App als“) und Ausloggen liegen in `RollenSchalter.svelte` (am PC unten in der Seitenleiste, am Handy unter „Mehr“). Die Handy-Kopfleiste `KopfleisteHandy.svelte` zeigt den Kontonamen; Brief §5.3 schließt den Namen in der Kopfleiste aus.
- **Noch zu tun:** eine Tabelle „jede Route → Zielort“; der Sonderfall GL mit Elternkonto (Startpunkt Leitungsraum, Familienbereich unter „Mein Bereich“); „Aktivitäten“ als neue Route (§17).

### §5 Komponenten und Designsystem

- **Bestand** in `lib/components`:
  - Grundbausteine: AbenteuerPass, Angemeldet, AppRahmen, Bestaetigung, Erklaerung, Feld, FilterChips, Fortschritt, GruppenPunkt, Icon, InfoBox, KindAuswahl, KindMarke, Knopf, KopfleisteHandy, Leer, MehrMenue, Meldungen, Notrufnummer, OffiziellLink, Platzhalter, RollenSchalter, RueckLink, Schalter, SeitenKopf, Seitenleiste, StatusChip, TerminZeile, TestdatenHinweis, Umschalter, UntereNavigation.
  - Ordner: gruppe/, leitung/, meinkind/, protokoll/, stammblatt/, verwaltung/.
- **Vorhanden:** Dialog (`Bestaetigung`, natives `<dialog>`), Toast mit Rückgängig (`Meldungen` plus `lib/meldung.svelte.ts`), Leer-Zustand (`Leer`), Filter (`FilterChips`, laut STAND §0 noch 40 statt 44 px) und Umschalter.
- **Fehlt:** Bottom Sheet, Side Panel, Glocke mit Benachrichtigungsliste, Footer, Profil-Dropdown.
- **Icons:** `Icon.svelte` (SVG) steht neben Unicode-Zeichen im Text, z. B. „✓“, „›“, „→“ und „⋯“ in `aktionen/[id]`, `leitung/+layout.svelte` und `MehrMenue`. Die vollständige Zählung ist offen.
- Der Token-Abgleich Brief §3.1 gegen `lib/design/tokens.css` (174 Zeilen) ist noch nicht gemacht. Teil A §1 listet die Rohwerte.

### §6 Widersprüche und Risiken (gefunden, noch auszuformulieren)

- **2FA:** Entscheidung 0004 sagt: „Leitung … Passwort und 2FA verpflichtend“. Brief §15 sieht 2FA „als mögliche spätere Erweiterung“. Sichere Zwischenlösung: 0004 gilt, bis der Projektinitiator anders entscheidet.
- **E-Mail ändern ohne Bestätigungsmail** (Brief §15) gegen „höchste Sicherheitsstandards“ (STAND §6): offen, betrifft das Backend.
- **Minis:**
  - Code: Datenmodell `lib/demo/minis.ts` mit `Dienstrolle = 'Leuchter' | 'Kreuz' | 'Weihrauchfass' | 'Schiffchen'`. Dienste gibt es je **Gottesdienst** und Rolle; Tausch (`tauschAnfragen(gottesdienstId, rolle, mini)`) und Zusage laufen je Rolle.
  - Brief §12.1: nur Dienstwoche So–Sa, keine liturgischen Aufgaben.
- **Abmelden gegen Ausloggen:** In `wortschatz.ts` steht `ausloggen: { name: 'Ausloggen' }` (B2), Brief §5.3 nennt „Abmelden“.
- **Footer:** Brief §5.4 verlangt Impressum, Datenschutz und Nutzungsbedingungen. Im Code gibt es keine solchen Seiten (#39 offen, STAND §5). Keine Texte erfinden.
- **Anmeldung durch Familien:** Brief §9.2 sagt „vorhandene Anmeldefunktionen erhalten“. Im Code gibt es nur den Hinweis „Noch nicht verfügbar“ (`aktionen/[id]/+page.svelte`); die echte Anmeldung kommt erst in Phase 2 nach der DSFA.
- **Kalender-Standardansicht:** Der Code setzt `let ansicht = $state<Ansicht>('liste')`. **Kein Widerspruch**, nur bestätigen.
- **Papierkorb:** Der Code deckt sich mit Brief §14.4, kein Widerspruch.
- **„wird protokolliert“:** In der Oberfläche steht es nirgends, nur in Code-Kommentaren. Notfallkarte, Abholung und Küchennamen werden unsichtbar protokolliert (`notfallkarteOeffnen`, `abholungAnsehen`, `kuecheNamenAnsehen`). Das ist mit Brief §9.3/§10 vereinbar, solange das Rework keinen Hinweis einblendet.
- **Direktbeitritt per Einladungslink** (§11.5): Er ändert den heutigen Ablauf (Code einlösen, dann bestätigt die Leitung: `codeEinloesen`, `anmeldungBestaetigen`). Das ist eine Rechteänderung, dafür braucht es eine Entscheidung.
- **Glocke:** `demo.gelesen` gilt global statt je Konto. Der Brief schließt Badges an Navigationspunkten aus; zu prüfen ist, wo heute Zähler stehen (Leitungsraum-Karten, Umschalter „Aufnehmen (n)“).
- **Startpunkt GL mit Elternkonto** bei 4 Punkten: Punkt 1 ist der Leitungsraum, der Familienbereich ist nur über „Mein Bereich“ bzw. das Menü erreichbar.
- **Kein Backend** und **fehlende Rollenprüfungen** in einzelnen Aktionen (siehe Befund bei §3).

### §7 Offene Punkte (Brief §18 und weitere), noch zu schreiben

- Aus Brief §18: Minis-Algorithmus, Benachrichtigungsfilter, Upload-Grenzen, Rechtstexte, Feinheiten der IA. Für Upload-Grenzen gibt es ein Vorbild in `papier.ts`: PDF/JPG/PNG/HEIC, 10 MB.
- Weitere:
  - Testkonten für „Admin ohne Ursprung“ und „eingeteilte GL“ fehlen.
  - Eine Rolle „Minis-Verantwortliche“ fehlt.
  - Theme-Auswahl und dunkles Theme (#41).

### §8 Paketfolge, noch zu schreiben

- Phase 2: Tokens, Shell, 4-Punkte-Navigation, Seitenleiste mit 3 Zuständen, Kopfleiste ohne Namen, Profilmenü, Glocke, Footer ohne erfundene Texte.
- Phase 3: Seitengruppen.
- Phase 4: Higgsfield, zuerst Art Direction und ein Musterbild.
- Phase 5: QA.
- **Entscheidung des Projektinitiators:** Rework vor oder nach Backend #38 (laut STAND §5 heute „nach dem Design Rework 2.0“).
