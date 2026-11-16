# Rework P9e: Minis – Grundlagen für Familien

**Stand:** 16. November 2026 · Vorgänger: P9c (#128), P9c2 (#132) · Reihenfolge laut E-P9c-8: P9e, dann P9f Leitung, dann P9d Bildwelt

Familien, Jugendliche und Mitglieder sollen ohne Suchen sehen, wann ihre Minis dran sind, daran erinnert werden und die Dienste in den eigenen Kalender übernehmen können. Die App hat noch kein Backend (#38): Alles läuft im Browser mit Fantasiedaten.

## Entscheidungen

| ID      | Punkt                 | Entscheidung                                                                                                                                                                                                                                                                                                                                                                           |
| ------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E-P9e-1 | Zuschnitt             | P9e bringt „Du bist dran“, Erinnerung und Kalender-Export. **„Plan offline“ wird ein eigenes Paket P9e2** direkt danach, zusammen mit dem PWA-Grundgerüst (#40: Service Worker, installierbar, App-Hülle offline).                                                                                                                                                                     |
| E-P9e-2 | „Du bist dran“        | **Hervorgehobene Karte** auf der Startseite und oben in „Meine Wochen“ (/minis), sobald die eigene Dienstwoche läuft. Davor die ruhige Vorschau wie bisher, neu mit Abstand in Worten („in 6 Tagen“, „ab Sonntag“). Keine Marke in der Navigation.                                                                                                                                     |
| E-P9e-3 | Erinnerung            | **In der App:** Meldungen in der Glocke (Art `minis`), dazu Schalter in den Einstellungen. Push und E-Mail folgen mit dem Backend; bis dahin steht dabei, dass Erinnerungen nur in der App erscheinen.                                                                                                                                                                                 |
| E-P9e-4 | Zeitpunkte            | Zwei Erinnerungen: **eine Woche vorher** (am Sonntag vor Beginn der Dienstwoche, also 7 Tage vor `beginn`) und **am Vortag** jedes eigenen Gottesdienstes. Beide einzeln abschaltbar, beide standardmäßig an.                                                                                                                                                                          |
| E-P9e-5 | Kalender-Export       | **Download** einer `.ics`-Datei, kein Abo (das braucht das Backend). Inhalt: je kommendem Gottesdienst der eigenen Dienstwochen ein Termin mit Uhrzeit, Ort und Erinnerung am Vorabend. Keine ganztägigen Wochenbalken.                                                                                                                                                                |
| E-P9e-6 | Datensparsamkeit      | In Glocken-Meldungen und in der `.ics`-Datei stehen **keine Namen** (weder eigene Kinder noch andere Minis), nur Titel, Zeit und Ort (Konzept v2, Kalender landen oft in fremden Clouds). Die Karte in der App nennt den Vornamen des eigenen Kindes wie bisher.                                                                                                                       |
| E-P9e-7 | Wochen „für alle“     | Wochen, in denen alle Minis gebeten sind (`alle`, z. B. 20.–26.12.), zählen für Karte, Erinnerung und Export wie eine eigene Dienstwoche. Die Karte sagt dann „Diese Woche sind alle Minis gebeten“ statt „… ist Jonas dran“.                                                                                                                                                          |
| E-P9e-8 | Abmeldung, Vertretung | Maßgeblich ist `dientBei`: Ein Gottesdienst, für den das eigene Kind abgemeldet ist, erscheint weder als „dran“ noch in Erinnerung oder Export. Eine bestätigte Vertretung in einer fremden Woche zählt als eigener Dienst (Karte: nächster Gottesdienst; Erinnerung am Vortag; Export), löst aber weder die Hervorhebung „Diese Woche …“ noch die Erinnerung „eine Woche vorher“ aus. |

## 1. „Du bist dran“

Eine gemeinsame Karte `DienstKarte` ersetzt die heutige Minis-Zeile der Startseite und die Karte „Nächste Dienstwoche“ in „Meine Wochen“. Ihr Zustand kommt aus einer reinen Funktion (`lib/minis/dran.ts`), das Datum kommt von außen.

| Zustand     | Wann                                                                            | Anzeige                                                                                                                                                                                                                                                           |
| ----------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `davor`     | Die nächste eigene Woche beginnt in der Zukunft.                                | Ruhig wie bisher: Etikett „Nächste Dienstwoche von Jonas“, Zeitraum, dazu „in 6 Tagen“ (ab 2 Tagen), „ab morgen“ (1 Tag). Erster Gottesdienst der Woche.                                                                                                          |
| `laeuft`    | Heute liegt in der eigenen Woche und mindestens ein eigener Gottesdienst kommt. | Hervorgehoben (Fläche `--hinweis-flaeche`, kräftiger Rand, Icon): Überschrift „Diese Woche ist Jonas dran“. Groß der nächste Gottesdienst: „heute 9:30“, „morgen 9:30“ oder „Do., 24. Dez. · 16:00“, mit Titel und Ort. Darunter die übrigen kommenden der Woche. |
| `geschafft` | Heute liegt in der eigenen Woche, alle eigenen Gottesdienste sind vorbei.       | Ruhig: „Für diese Woche geschafft. Danke!“ und darunter klein die nächste eigene Woche, falls es eine gibt.                                                                                                                                                       |
| `keine`     | Keine kommende eigene Woche im veröffentlichten Plan.                           | Wie bisher (Startseite: keine Karte; „Meine Wochen“: bestehender Leer-Text).                                                                                                                                                                                      |

- **Anrede:** Eltern lesen den Vornamen („… ist Jonas dran“), Jugendliche und Mitglieder nach der du-Regel „Du bist dran“. Zwei eigene Minis in derselben Woche: „… sind Jonas und Mia dran“. Sind sie in verschiedenen Wochen, gilt die frühere; die andere erscheint wie bisher unter „Weitere Wochen“.
- **Hervorhebung:** Farbe ist nie die einzige Information (Überschrift und Icon sagen dasselbe). Kein transform auf Hover oder Active. Die Karte bleibt ein Link auf /minis (Startseite) bzw. trägt den Knopf „… kann nicht“ (Meine Wochen) wie bisher.
- **Startseite:** Der Kinder-Filter der Eltern gilt weiter (nur Minis unter den gezeigten Kindern).

## 2. Erinnerung

- **Quelle:** reine Funktion `lib/minis/erinnerung.ts`, die aus Dienstwochen, Gottesdiensten, Vertretungen, eigenen Mini-IDs, Einstellungen und `jetzt` die heute gültigen Meldungen liefert. Sie werden wie die übrigen berechneten Meldungen in die Glocke eingespeist (`zusammenfuehren`), Art `minis`, Link auf /minis.
- **Eine Woche vorher:** gilt vom Sonntag 7 Tage vor `beginn` bis zum Samstag vor `beginn`. Text: „Nächste Woche: Dienstwoche der Minis“, Unterzeile der Zeitraum („22.–28. November“). Stabile ID `minis-woche:<beginn>`, damit „gelesen“ hält.
- **Am Vortag:** gilt am Kalendertag vor dem Gottesdienst (ganztägig, bis Mitternacht). Text: „Morgen 9:30: Ministrieren“, Unterzeile Titel und Ort. Stabile ID `minis-vortag:<gottesdienst-id>`. Zwei Gottesdienste am selben Tag ergeben zwei Meldungen.
- **Einstellungen**, Abschnitt „Benachrichtigungen“: Der vorhandene Schalter „Erinnerung am Vortag“ heißt künftig „Gruppenstunden: am Vortag“. Neu, nur für Konten mit eigenen Minis: „Minis: eine Woche vorher“ und „Minis: am Vortag“. Darunter der Satz: „Erinnerungen erscheinen derzeit in der Glocke der App. Nachrichten aufs Handy folgen später.“
- **Speicherung:** je Konto im Demo-Zustand (`demo`), mit Zurücksetzen der Testdaten wieder auf „an“. Die Schalter der Einstellungen-Seite sind heute lokale Variablen ohne Wirkung; die beiden Minis-Schalter wirken wirklich.
- Nirgends steht „wird protokolliert“.

## 3. Kalender-Export

- **Wo:** Knopf „In meinen Kalender“ in „Meine Wochen“ unter der Karte (nur wenn es kommende eigene Dienste gibt), dazu im ⋯ des Plans der Eintrag „Meine Dienste in den Kalender“ (nur Familien-Seite, nur mit eigenen Minis).
- **Datei:** `minis-dienste.ics`, erzeugt von einer reinen Funktion `lib/minis/ics.ts` und über `lib/herunterladen.ts` gespeichert.
- **Inhalt je Termin:**
  - `SUMMARY`: „Ministrieren: <Titel des Gottesdienstes>“
  - `DTSTART`/`DTEND`: Ortszeit mit `TZID=Europe/Vienna` samt `VTIMEZONE`, Dauer 60 Minuten
  - `LOCATION`: Ort des Gottesdienstes (z. B. „Pfarrkirche Hofkirchen an der Trattnach“)
  - `UID`: fest aus der Gottesdienst-ID (`<id>@jungschar-hub`), damit ein zweiter Import nichts verdoppelt
  - `VALARM`: Anzeige am Vortag um 18:00
  - keine `DESCRIPTION` mit Namen, keine `ATTENDEE`
- **Umfang:** alle kommenden eigenen Dienste im veröffentlichten Plan (E-P9e-7/8), nach Zeit geordnet. Mehrere eigene Minis beim selben Gottesdienst ergeben einen Termin.
- **Format:** RFC 5545: Zeilenende CRLF, Zeilen über 75 Oktette gefaltet, `,` `;` `\` und Zeilenumbrüche in Texten maskiert, `DTSTAMP` aus `jetzt`.
- **Hinweis neben dem Knopf** (als ⓘ bzw. kleine Zeile): „Der Kalender aktualisiert sich nicht von selbst. Nach einem neuen Plan oder einer Änderung bitte noch einmal übernehmen.“
- Nach dem Download eine kurze Meldung („Datei gespeichert. Öffne sie, um die Termine zu übernehmen.“).

## 4. Aufbau

| Einheit                                   | Aufgabe                                                                                                  | Hängt ab von                                |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `lib/minis/dran.ts`                       | Zustand der Karte (`davor`, `laeuft`, `geschafft`, `keine`) samt nächstem Gottesdienst, Tagen bis Beginn | `dienstwochen.ts`                           |
| `lib/minis/erinnerung.ts`                 | Heute gültige Erinnerungen als Meldungen                                                                 | `dienstwochen.ts`, `meldungen.ts` (nur Typ) |
| `lib/minis/ics.ts`                        | Text der `.ics`-Datei aus einer Liste von Diensten                                                       | nichts außer Typen                          |
| `lib/components/minis/DienstKarte.svelte` | Anzeige der vier Zustände, Anrede, Slot für Aktionen                                                     | `dran.ts`                                   |
| Demo-Zustand                              | Minis-Erinnerungseinstellungen je Konto                                                                  | bestehendes `demo`                          |
| Seiten                                    | Startseite, /minis („Meine Wochen“, ⋯), /einstellungen, Glocke                                           | die Einheiten oben                          |

Alle drei Logik-Module sind reine Funktionen ohne Zugriff auf `Date.now()`; `jetzt` bzw. `heute` kommen von außen. Bestehende Helfer (`naechsteDienstwoche`, `naechsterDienst`, `dientBei`, `gottesdiensteDerWoche`, `wocheOffen`) werden wiederverwendet statt nachgebaut.

## Nicht in P9e

Plan offline und Installierbarkeit (P9e2, #40); echte Push-Nachrichten, E-Mail und Kalender-Abo mit Token (Backend #38); Erinnerungen für Gruppenstunden; alles für die Leitung (P9f); Bildwelt (P9d).

## Tests

- `dran.spec.ts`: alle vier Zustände; Wechsel am Sonntag 0:00 und nach dem letzten Gottesdienst; abgemeldeter Gottesdienst zählt nicht; Vertretung in fremder Woche ist nächster Dienst ohne Hervorhebung; zwei Minis in derselben und in verschiedenen Wochen; Woche „für alle“.
- `erinnerung.spec.ts`: Fenster „eine Woche vorher“ (erster und letzter Tag, Tag davor und danach); „am Vortag“ (auch zwei Gottesdienste an einem Tag); beide Schalter einzeln aus; keine Namen im Text; stabile IDs.
- `ics.spec.ts`: Aufbau (`BEGIN:VCALENDAR` … `END:VCALENDAR`, CRLF), `TZID=Europe/Vienna`, Sommer- und Winterzeit, feste `UID`, Faltung langer Zeilen, Maskierung, `VALARM`, kein Vorname der Testkinder im Text, leere Liste ergibt keinen Knopf.
- Komponenten: `DienstKarte` in allen Zuständen und beiden Anreden; Einstellungen: Minis-Schalter nur mit eigenen Minis, Wirkung auf die Glocke.
- E2E (neu `minis-familie.e2e.ts`): Startseite zeigt die Karte, „Meine Wochen“ zeigt Karte und Knopf, Download liefert eine `.ics`-Datei mit mindestens einem `VEVENT`, Einstellungen schalten die Glocken-Meldung ab. Die E2E laufen mit dem echten Datum: Aussagen müssen an jedem Stichtag 13.10.–12.12.2026 gelten (Zustände daher nicht fest erwarten, sondern aus dem Plan ableiten oder zustandsunabhängig prüfen).
- Vor dem Push: Prettier, ESLint, svelte-check auf die geänderten Dateien und `src/lib/icons.spec.ts`.
- Sichtung in Brave (PC) und bei 390 px mit Playwright.
