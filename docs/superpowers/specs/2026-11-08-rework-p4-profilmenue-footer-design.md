# Rework 2.0, P4: Profilmenü und Footer

**Stand:** 8. November 2026 · **Grundlage:** Brief §5.3, §5.4; Rework-Audit §9 (E3, E4, E8, E9, E10); P2- und P3-Spezifikation. Im Brainstorming vom 8.11. gab es 6 Fragen. Abweichungen von der Empfehlung stehen bei den Entscheidungen.

## 1. Entscheidungen

1. **Ein Paket mit schlanken Seiten.** Profilmenü, Footer und alle Zielseiten kommen in einem Paket. Neue Seiten ohne Backend sind laut E10 ein ehrlicher Aufbau mit Testversions-Hinweis.
2. **Hilfe & Kinderschutz nur im Profilmenü und im Footer** (Entscheidung des Projektinitiators, abweichend von der Empfehlung). Das Herz in der Kopfleiste und der gelbe Punkt unten in der Seitenleiste entfallen. Begründung: Der Hub hat seinen eigenen Zweck und soll nicht wirken, als wären Hilfsangebote sein Hauptpunkt. Es reicht, wenn man sie findet. Die vorgemerkte Frage aus P2 ist damit erledigt.
3. **Kontowechsel der Testversion im Profilmenü**: Der Punkt „Ansicht wechseln (Testversion)“ öffnet einen Dialog mit der bisherigen Kontoliste (`RollenSchalter`). Im Echtbetrieb fällt der Punkt weg.
4. **Footer unter jeder Seite**: eine schlanke, elegante und kompakte Zeile ganz unten, am PC wie am Handy, nach heutiger Best Practice.
5. **Profilmenü am Handy als Bottom Sheet**, am PC als Dropdown unter dem Profilbild. Beides kommt aus einer Komponente.
6. **Feedback & Kontakt als Formular** in Dialogen. „Senden“ meldet in der Testversion, dass nichts verschickt wird. Mit Backend #38 geht es dann wirklich raus.

## 2. Kopfleiste

- Rechts steht nur der Knopf **Profilbild** (Initialen-Kreis in `konto.farbe`, 44 × 44 px, `aria-label` „Profilmenü öffnen“, `aria-haspopup="menu"` bzw. `"dialog"` am Handy, `aria-expanded`). P5 setzt die Glocke links daneben.
- Kein Kontoname (Brief §5.3).
- Am PC steht der Testdaten-Hinweis immer in der Kopfleiste. Der Kontoblock der Seitenleiste entfällt, die Regel aus P3 („nur, wenn die Leiste nicht offen ist“) gilt also nicht mehr.
- Links bleibt am PC der Knopf „Navigation“ (P3), am Handy Wortmarke und Testdaten-Hinweis (P2).

## 3. Profilmenü

### 3.1 Inhalt

Reihenfolge:

1. **Kopf:** großes Profilbild (64 px), voller Name (`konto.name`), E-Mail-Adresse.
   - Die Demo-Konten bekommen ein Feld `email` mit erfundenen Adressen unter der reservierten Domain `example.org`, z. B. `familie.berger@example.org`.
   - Bei Jugendkonten und Mitgliedern ab 18 gehört die Adresse zur Person selbst.
2. **Testversion:** „Ansicht wechseln“ (Icon für Wechsel) mit kleinem Testversions-Kennzeichen. Öffnet den Dialog aus §3.3.
3. Profil → `/profil`
4. Einstellungen → `/einstellungen`
5. Anleitung → `/anleitung`
6. Hilfe & Kinderschutz → `/hilfe`
7. Feedback & Kontakt → `/feedback`
8. Konto & Sicherheit → `/konto`
9. Trennlinie, dann **Ausloggen** (E9, wie heute `abmelden()` aus `lib/demo/sitzung.svelte.ts`).

- Jeder Punkt hat ein eigenes Lucide-Icon aus `lib/icons.ts` und ist mindestens 44 px hoch. Kein `transform` bei Hover oder Active.
- Die Daten liegen als reine Funktion `profilMenue()` in `lib/navigation.ts` (Einträge mit `id`, `label`, `pfad`, `icon`). Ausloggen und Ansicht wechseln sind Aktionen, keine Pfade.

### 3.2 Verhalten

- **PC (ab 960 px):**
  - Dropdown rechtsbündig unter dem Profilbild, `role="menu"` mit `menuitem`s.
  - Pfeil hoch/runter, Pos1/Ende bewegen den Fokus. Esc schließt und setzt den Fokus zurück aufs Profilbild.
  - Ein Klick daneben schließt, ebenso der Routenwechsel.
- **Handy (unter 960 px):**
  - Bottom Sheet als modaler `<dialog>` (Muster `Bestaetigung.svelte`) mit Griff oben und Kopf wie in §3.1.
  - Es schließt per Esc bzw. Zurück-Geste, Tippen auf den Hintergrund, Wischen nach unten und beim Routenwechsel.
  - Die Höhe ist höchstens 85 dvh, der Inhalt scrollt intern, die sichere Zone unten wird berücksichtigt.
- **Fokus:** Beim Öffnen landet er im Menü auf dem ersten Punkt, beim Schließen wieder auf dem Profilbild.
- **Bewegung:** Das Sheet fährt kurz hoch (`translate` nur beim Ein- und Ausblenden des Panels, nicht auf Klickzielen). Bei `prefers-reduced-motion` gibt es keine Animation.

### 3.3 Dialog „Ansicht wechseln“

- Ein modaler Dialog mit Titel „Ansicht wechseln (Testversion)“ und dem bisherigen `RollenSchalter` (Radios mit den Konten) samt Erklärsatz.
- Die Auswahl wechselt sofort, wie heute: Der Dialog schließt, und man landet auf der Startseite des Kontos.
- Das Ausloggen steht nicht mehr im Rollenschalter, sondern nur im Profilmenü. Der Rollenschalter verliert dafür seinen eigenen Abmelde-Knopf.

## 4. Aufräumen

- **Seitenleiste (P3)** wird reine Navigation:
  - Konto-Kasten (`Angemeldet`, Testdaten-Hinweis), `RollenSchalter`, Hilfe & Schutz und Einstellungen unten entfallen, ebenso das Konto-Icon der Icon-Leiste.
  - Unten bleibt nur der Modusknopf « bzw. ».
  - `fussNavigation` bzw. ihre Verwendungen werden entsprechend entfernt oder angepasst.
- **Menüseite `/mehr` (Handy):** Der Block „Konto & Hilfe“ entfällt. Die Seite zeigt nur noch Mein Bereich, Entdecken und Organisation.
- **E2E-Hilfen** (`lib/e2e-hilfen.ts`): `kontoWechseln` geht über Profilbild → „Ansicht wechseln“ → Radio, am PC wie am Handy. Alle Tests, die das Ausloggen, `.seitenleiste .angemeldet` oder den Rollenschalter in der Leiste nutzen, werden umgestellt.
- `Angemeldet.svelte` bleibt nur, wenn ihn noch etwas braucht, z. B. als Kopf im Profilmenü. Sonst wird er entfernt.

## 5. Seiten

Alle mit `SeitenKopf` und `<svelte:head><title>… · Jungschar-Hub</title>`. Hinweise auf die Testversion mit `InfoBox`.

- **`/profil` – Profil:**
  - Großes Profilbild, Name, Kontoart (`konto.titel`) und Gruppe(n) bzw. Stufe. Eine Leitung sieht ihre Gruppen, Eltern ihre Kinder mit Gruppe.
  - Darunter „Deine Bereiche“: Links zu den eigenen Bereichen, je nach Konto Meine Kinder bzw. Meine Daten, Leitungsraum, Gruppe, Minis-Dienstplan. Sie kommen aus `pcKategorien` bzw. `leitungsWerkzeuge`, nichts wird doppelt gepflegt.
  - Die Karte „Familie“ zieht von `/einstellungen` hierher. Keine doppelte Datenanzeige: Die Profilseite zeigt nur Namen und Gruppen und verlinkt Stammblätter statt sie zu wiederholen.
- **`/einstellungen`:** Benachrichtigungen, Fotos und Darstellung. „Familie“ wandert nach `/profil`, „Deine Daten“ nach `/konto`. Der Untertitel wird angepasst.
- **`/konto` – Konto & Sicherheit:**
  - Karten für E-Mail (Adresse plus Knopf „Ändern“), Passwort („Ändern“) und Anmeldung (Passkey empfohlen, 2FA; für die Leitung Pflicht laut E3, mit Hinweis „Ein Passkey zählt als 2FA, ein Gerät bleibt 30 Tage gemerkt“).
  - Dazu „Deine Daten“ (Herunterladen, Konto löschen).
  - Alle Knöpfe sind deaktiviert, oben steht eine `InfoBox`: „In der Testversion lässt sich hier nichts ändern. Mit dem Echtbetrieb …“.
- **`/anleitung` – Anleitung:**
  - Abschnitte für Eltern, Jugendliche, Mitglieder ab 18 und Leitung. Jeder ist ein `<details>` mit 3–6 kurzen Schritten in eigenen Worten.
  - Der Abschnitt der eigenen Kontoart steht oben und ist geöffnet.
  - Inhalt: wo man was findet (Start, Kalender, Aktivitäten, Menü bzw. Seitenleiste, Profilmenü), was die Testversion ist.
  - Keine Versprechen über Funktionen, die es nicht gibt.
- **`/feedback` – Feedback & Kontakt:**
  - Drei Karten: Feedback geben, Fehler melden, Kontaktanfrage. Jede öffnet einen Dialog mit Formular.
  - Felder: Betreff (vorbelegt nach Art, änderbar) und Nachricht (Pflicht, `maxlength` 2000, mit Zähler). Bei „Fehler melden“ zusätzlich ein Kasten „Wird mitgeschickt“ mit aktueller Seite (der Pfad, von dem man kam, sonst `/feedback`) und Gerät bzw. Browser (`navigator.userAgent` gekürzt) zum Abwählen.
  - „Senden“ prüft die Pflichtfelder, schließt den Dialog und zeigt die Meldung „In der Testversion wird nichts verschickt.“ (`Meldungen`).
  - Keine Adresse erfinden, nichts speichern.
- **`/impressum`, `/datenschutz`, `/nutzungsbedingungen`** (E8): Titel, `InfoBox` „Folgt mit dem Echtbetrieb. Die Texte werden vorher juristisch geprüft.“ und ein Satz, wofür die Seite da ist. Nichts erfinden, keine Betreiberangaben.
- **`/hilfe`** bleibt inhaltlich unverändert.

## 6. Footer

- Die Komponente `Fusszeile.svelte` steht in `AppRahmen` nach `main`, auf allen Seiten innerhalb des Rahmens.
- Inhalt genau: `Anleitung · Hilfe · Impressum · Datenschutz · Nutzungsbedingungen`. Kein Kontakt (Brief §5.4).
- Optik:
  - Eine leise Zeile mit `--text-klein`, gedämpfter Textfarbe und dünner Linie darüber.
  - Zentriert bzw. linksbündig zur Inhaltsspalte, Trennpunkte nur als Deko (`aria-hidden`).
  - Wird es zu schmal, wird umgebrochen statt gequetscht.
- Die Links haben eine Trefferfläche von mindestens 44 px Höhe. Sichtbar dürfen sie kompakt bleiben, dafür Padding statt großer Schrift.
- `nav aria-label="Rechtliches und Hilfe"`.
- Am Handy steht er über der unteren Leiste, das Padding von `main` wird entsprechend angepasst. Der Footer klebt nicht, er steht am Ende des Inhalts. Bei kurzen Seiten sitzt er trotzdem unten (`min-height` des Rahmens, Footer mit `margin-top: auto`).
- Die Seite `/einloggen` (außerhalb des Rahmens) bekommt denselben Footer, falls sie einen eigenen Rahmen hat.

## 7. Tests

- **Unit:**
  - `profilMenue()` liefert Einträge, Pfade und Icons ohne Dubletten.
  - Die Demo-Konten haben eine `email` unter `example.org`.
- **Komponenten:**
  - Das Profilmenü öffnet und schließt per Klick, Esc und Klick daneben, der Fokus kehrt zurück.
  - Pfeiltasten im Dropdown.
  - Der Ansicht-wechseln-Dialog wechselt das Konto.
  - Das Feedback-Formular prüft die Pflichtfelder und zeigt die Testversions-Meldung.
- **E2E:**
  - Kontowechsel über das Profilmenü am PC und am Handy (umgestellte Hilfen, alle bestehenden Dateien grün).
  - Ausloggen führt zu `/einloggen`.
  - Die Footer-Links führen zu den Seiten.
  - Das Bottom Sheet am Handy schließt per Hintergrund.
  - Kein Herz bzw. Hilfe-Knopf in der Kopfleiste.
  - `/konto` zeigt deaktivierte Knöpfe.
- **Sichtprüfung:** PC (Dropdown, Footer, Seiten) und 390 px (Sheet, Footer über der unteren Leiste).

## 8. Nicht in P4

- Glocke (P5).
- Echte Konto-Funktionen wie E-Mail ändern nach E4, Passwort, 2FA und Passkey, außerdem Versand und Speicherung von Feedback (Backend #38).
- Echte Rechtstexte (#39).
- Profilbild-Upload.
