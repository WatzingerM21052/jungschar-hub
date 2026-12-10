# Design-Runde, Paket D1: Widersprüche und Zelt-Icon

**Stand:** 31. Oktober 2026, gemeinsam festgelegt.

**Grundlage:** Bestandsaufnahme der Design-Runde (Entwurfsfläche „Design-Runde Jungschar-Hub“, Befund-IDs F-… und L-…). Die Reihenfolge ist entschieden:
1. dieses Paket mit den Widersprüchen
2. die Fotos als eigenes Paket D2
3. die gemeinsamen Bausteine
4. die einzelnen Bereiche

**Ziel:** Die App zeigt nichts mehr, was sich widerspricht oder fälschlich nach Warnung aussieht.

## 1. Icons (F-01, L-04, L-16, L-25)

- **Aktionen:** Das Icon „Aktionen“ wird ein **Zelt mit Boden, offenem Eingang und Wimpel**. Es ist eine Strichzeichnung im Stil der übrigen Icons in `Icon.svelte` (24er-Raster, nur Linien) und darf nicht als Dreieck mit Mittelstrich lesbar sein.
- **Warndreieck:** ⚠ steht nur noch für Warnungen bzw. Allergien.
- **Kinderliste der Leitung:** Neben ⚠ steht sichtbar „Allergie“, nicht nur für Screenreader.
- **Chip im Stammblatt (Leitung):**
  - Er nennt die Allergen-Kurznamen: „⚠ Allergie: Schalenfrüchte“, bei mehreren durch Komma getrennt.
  - Ein Tipp springt zur Notfallkarte, öffnet sie aber nicht. Es entsteht also kein Protokolleintrag.
  - Die Kurznamen sind schon heute ohne Aufklappen sichtbar (Prüfliste V11).

## 2. Aktionen (F-17, F-18)

- **Wer angemeldet ist:** Ein Kind gilt als angemeldet, wenn es einen Kalendertermin mit `aktionId === aktion.id` gibt, in dessen `fuer` das Kind steht.
- **Karte in der Aktionsliste (Familie, Jugend):**
  - Die Fußzeile zeigt den Stand der eigenen Kinder: „✓ Lena angemeldet“ bzw. bei mehreren „✓ Lena, Jonas angemeldet“.
  - Ist keines angemeldet:
    - bei offener Anmeldung „Anmeldung bis {Datum}“,
    - nach Anmeldeschluss „Anmeldung beendet“, ohne „bis …“.
  - Für die Leitung bleibt die Karte, wie sie ist.
- **Detailseite, Familie:**
  - Die Statusbox hat eine Zeile je eigenem Kind: „Lena ✓ angemeldet“ bzw. „Jonas – nicht angemeldet“.
  - Bei offener Anmeldung bleiben Auswahl und Knopf wie heute, aber nur für die noch nicht angemeldeten Kinder. Sind alle angemeldet, gibt es keinen Knopf.
  - Nach Anmeldeschluss gibt es kein Auswahlfeld und keinen Knopf, auch keinen ausgegrauten. Stattdessen steht „Anmeldung beendet. Fragen? Die Gruppenleitung hilft weiter.“
- **Detailseite, Jugend:** wie bei der Familie, mit „Du bist angemeldet ✓“ bzw. „Du bist nicht angemeldet“.
- **Leitung** (auch GL mit eigenem Kind, Paket „GL zugleich Elternteil“): Die Anmelde-Knöpfe für eigene Kinder folgen denselben Regeln.

## 3. Minis (F-11, F-20, F-21)

- **Vergangen:** Ein Gottesdienst gilt als vergangen, wenn `start` vor dem Stichtag liegt. Verglichen wird nur der Tag, nicht die Uhrzeit (`start.slice(0, 10) < stichtag`).
- **„Meine Dienste“:**
  - Vergangene Dienste stehen unten in einem eingeklappten Bereich „Vergangen ({n})“ (natives `<details>`), ohne die Knöpfe „Bin da“ und „Tausch anfragen“.
  - Kommende Dienste bleiben wie heute.
- **Tauschbörse:** Gesuche zu vergangenen Gottesdiensten werden nicht angezeigt. Die Daten bleiben, wie sie sind.
- **Name des Reiters:**
  - Eltern: „Dienste von {Vorname}“, bei mehreren Mini-Kindern „Dienste unserer Kinder“.
  - Jugendliche und Mitglieder: „Meine Dienste“.

## 4. Bitte erledigen (F-09)

- **Neue Aufgabe:** In `kindAufgaben` steht ganz vorne „Notfallkarte von {Vorname} ausfüllen“ (Eltern) bzw. „Deine Notfallkarte ausfüllen“ (Jugend, Mitglied), mit dem Pfad zum Stammblatt.
- **Wann sie erscheint:** Wenn das Konto die Daten pflegen darf (`rechte.daten`) und keine gültige Gesundheits-Einwilligung besteht (`!gesundheitGueltig`). Das ist dieselbe Bedingung wie die rote Marke „Notfallkarte nicht ausgefüllt“ unter „Meine Kinder“.
- **Dringlichkeit:** Die Aufgabe ist dringend, also so markiert, wie „Bitte erledigen“ das für Überfälliges tut.

## Nicht in diesem Paket

- **Fotos (F-31, F-54):** kommen in Paket D2.
- **Bausteine:** ⓘ-Erklärungen, kompakte Listenzeilen, Dialoge und der Wortschatz (z. B. „anmelden“) kommen später.
- **Gruppenfarben im Kalender:** gehören zum Farbsystem bei den Bausteinen.

## Tests

- **Reine Regeln mit Grenzfällen:** vergangen ja/nein am selben Tag, angemeldete Kinder je Aktion, die neue Aufgabe. Vorhandene Aufgaben-Tests anpassen, wenn sich ihre Zahl ändert.
- **Komponenten bzw. E2E:**
  - Detailseite einer beendeten Aktion ohne Formular.
  - Angemeldetes Kind mit ✓.
  - Vergangene Dienste eingeklappt und ohne Knöpfe.
  - Neues Icon in der Navigation.
- **Datum:** Testdaten folgen dem echten Datum (Stichtag 13.10. bis 12.12.). Deshalb legen die Tests Gottesdienste, Tausche und Termine selbst an bzw. setzen den Stichtag in Komponententests, statt an „vergangen“ oder „kommend“ der Startdaten zu hängen.
