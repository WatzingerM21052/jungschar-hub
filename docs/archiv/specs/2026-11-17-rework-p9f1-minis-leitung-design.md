# P9f1 Minis Leitung: Wer war da, Gerechtigkeit, Vorschläge, Suche – Spezifikation

**Stand:** 17. November 2026
**Baut auf:** D4 (#139, `/leitung/minis` mit Reiter „Heute“), P9a/P9b (Dienstwochen, Vertretungen, Teams)
**Vorrat:** Ideen aus dem Minis-Brainstorming vom 15.11. (STAND §0)

Entscheidungen des Projektinitiators vom 17.11.:

| ID | Thema | Entscheidung |
|---|---|---|
| E-P9f-1 | Zuschnitt | P9f wird geteilt. **P9f1:** Wer war da, Gerechtigkeit, Vertretungsvorschläge, Suche. **P9f2:** Dienst-Börse, Ferien, Abschied, Proben, Gewand. |
| E-P9f-2 | Wer hakt ab | **Leitung und Obermini**: die Minis-Verantwortlichen und der Obermini, der beim Gottesdienst eingeteilt ist. |

Alle Status zeigen Farbe, Icon und Wort zugleich, siehe Designbild §9 und die Bildregel „Bilder zeigen die Lage“. Bausteine kommen aus D1: `Zeile`, `Datumsmarke`, `Namensmarke`, `InfoBox`, `Bestaetigung`.

## 1. Wer war da?

### Daten

```ts
type MinisAnwesenheit = {
  gottesdienstId: string;
  dienstwocheId: string;
  /** Wer da war, auch wer nicht eingeteilt war, aber trotzdem gedient hat. */
  da: string[];
  erfasstVon: 'leitung' | 'obermini';
  erfasstAm: string; // ISO-Zeit
};
```

- Höchstens ein Datensatz je Gottesdienst. Erneutes Speichern ersetzt ihn.
- Der Datensatz liegt im Demo-Zustand der Minis, neben Plan und Vertretungen.
- Gelöscht wird er mit dem Archiv nach 12 Monaten (`ARCHIV_MONATE`). Umgesetzt wird das Löschen erst mit dem Backend, jetzt nur dokumentiert.

### Wann man abhaken kann

- Abhaken lässt sich jeder Gottesdienst einer **veröffentlichten** Woche.
- Das geht ab seinem Beginn. Für die Leitung gibt es kein Ende, solange der Gottesdienst im Archivzeitraum liegt.
- Der Obermini kann bis **7 Tage nach Beginn** abhaken (`ABHAKEN_TAGE = 7`).
- Wochen für alle (`alle: true`) lassen sich ebenfalls abhaken. Dann stehen alle Minis zur Wahl, keiner ist vorausgewählt.

### Leitung

- „Bitte erledigen“ im Reiter „Heute“ bekommt eine neue Art: **„Wer war da?“**.
  - Sie gilt für jeden Gottesdienst der letzten 7 Tage ohne Erfassung.
  - Die Zeile zeigt die Datumsmarke, den Titel „Wer war da?“ und darunter „So., 15. Nov. · 9:30 · Pfarrgottesdienst“.
  - Chip „noch offen“: Uhr-Icon, Ton wie „wartet auf Bestätigung“.
  - Gefüllter Knopf „Abhaken“.
  - Sortiert wird nach Datum wie die anderen Punkte. Die Zahl im Reiter zählt diese Punkte mit.
  - Ältere offene Gottesdienste erscheinen **nicht** mehr in „Bitte erledigen“. Damit stauen sich keine Pflichten an.
- Abhaken ist auch im Reiter „Plan“ möglich, für vergangene Gottesdienste in der aufgeklappten Woche:
  - noch nicht erfasst: Link „Wer war da?“
  - erfasst: „4 von 5 da“ mit Haken-Icon, Klick öffnet zum Korrigieren

### Obermini

- Abhaken darf ein Konto, das für einen Mini mit `obermini: true` handeln darf: Eltern oder das eigene Konto ab 14.
- Dieser Mini muss bei dem Gottesdienst laut `dientBei` dienen.
- Es muss innerhalb von 7 Tagen sein, und es darf noch **keine** Erfassung geben. Danach korrigiert nur die Leitung.
- Auf `/minis` steht nach Beginn des Gottesdienstes in der `DienstKarte` (bzw. im Zustand „läuft“ oder „vorbei“) zusätzlich der Knopf „Wer war da? Abhaken“. Nach dem Speichern steht dort „Danke, eingetragen“ mit Haken.
- Der Obermini sieht nur die Minis dieses einen Gottesdienstes. Die Gerechtigkeitszahlen sieht er nicht, frühere Erfassungen auch nicht.
- Andere Familien sehen von der Anwesenheit nichts.

### Dialog „Wer war da?“

Eine neue Komponente `minis/WerWarDa.svelte` in `Dialog`:

- **Titel:** „Wer war da? · So., 15. Nov.“.
- **Kacheln:** je Mini, der laut `dientBei` dient, als Schalter mit `aria-pressed`.
  - „da“: grüne Fläche, Haken, Wort
  - „nicht da“: neutral, Wort
  - Am Anfang ist niemand gewählt. Ausnahme: Eine bestehende Erfassung wird geladen.
  - Kein `transform`, mindestens 44 px. Gestaltet wie die Kacheln der Anwesenheit aus D5; Code von D5 wird nicht vorausgesetzt.
- **Knopf „Alle da“** (Umriss) wählt alle Eingeteilten.
- **„Jemand anderer war auch da“** klappt eine Liste der übrigen Minis auf (Suche ab 12). Wer gewählt wird, erscheint als zusätzliche Kachel.
- **Fuß:**
  - „Speichern“ (gefüllt) und „Abbrechen“
  - Speichern schreibt den Datensatz und meldet über `melden()` „Eingetragen: 4 von 5 da.“
  - Leere Auswahl ist erlaubt (niemand da). Davor kommt die Rückfrage „Wirklich niemand da?“.
- **Vorlesetext:** Kachel „Elias, da“ bzw. „Elias, nicht da“. Der Zähler „4 von 5 da“ steht in der Fußzeile, ist aber keine Live-Region.

## 2. Gerechtigkeit

### Zählung

- Reine Funktion `einsaetze(eingabe)` in `lib/minis/gerechtigkeit.ts`.
- Gezählt werden alle **vergangenen** Gottesdienste veröffentlichter Wochen der letzten 12 Monate. Je Mini zählen:
  - **da:** ein Einsatz, wenn erfasst und in `da` oder (nicht erfasst und laut `dientBei` eingeteilt)
  - **nicht da:** erfasst, eingeteilt laut `dientBei`, aber nicht in `da`
  - **erfasst:** wie viele der gezählten Gottesdienste erfasst sind (Zahl für die Anzeige)
- Wochen für alle zählen nur bei Erfassung.

### Teams

- `teamsBilden(alleMinis, bisher, zaehlung?)` bekommt einen optionalen dritten Parameter `zaehlung: ReadonlyMap<string, number>`.
- Ist er gesetzt, ersetzt er die Wochen-Zählung. Die Reihenfolge „zuletzt dran“ bleibt aus `bisher`.
- Ohne den Parameter bleibt alles wie bisher. Bestehende Tests bleiben so unverändert.
- `vorschlag()` reicht `zaehlung` durch, und „Neuer Plan“ übergibt die Zählung aus `einsaetze`.

### Anzeige im Reiter „Minis“ (`MinisPflegen`)

- Je fixem Mini eine Zeile mit Balken: „12 Dienste in 12 Monaten“.
  - Die Balkenlänge ist relativ zum Höchstwert, dazu eine feine Markierung für den Durchschnitt.
  - Wort und Icon:
    - **„seltener dran“** unter 75 % des Durchschnitts (Pfeil nach unten, Ton „auskunft“)
    - **„im Schnitt“** (Gleich-Zeichen als Icon, neutral)
    - **„öfter dran“** über 125 % (Pfeil nach oben, Ton „fehlt“/gelb)
  - Daneben in klein: „2× nicht da“, nur wenn größer 0.
- Für Minis in Vorbereitung gibt es keinen Balken, dort steht „in Vorbereitung“.
- Darüber eine Zeile mit ⓘ: „Gezählt werden die Gottesdienste der letzten 12 Monate. Wo abgehakt wurde, zählt, wer wirklich da war.“
- Sortierbar nach Name (Standard) und „seltener zuerst“, als zwei Pillen.

## 3. Vertretungsvorschläge

- Im bestehenden Dialog „Jemanden eintragen“ stehen oben bis zu **3 Vorschläge** unter der Überschrift „Vorschläge“.
- Gewählt wird so:
  1. nur wer laut `uebernahmeMoeglich` darf
  2. dann die wenigsten Einsätze
  3. dann, wer in der Woche davor und danach nicht eingeteilt ist
  4. dann der Name
- Je Vorschlag eine Begründung in klein: „seltener dran · 6 Dienste“ bzw. „im Schnitt · 9 Dienste“.
- Darunter wie bisher alle anderen.
- Reine Funktion `vertretungsVorschlaege(...)` in `gerechtigkeit.ts`, getestet.

## 4. Suche „Wann ist … dran?“

- Im Leitungs-Reiter „Plan“ über dem Katalog steht ein Feld „Wann ist … dran?“: Suchfeld mit Vorschlagsliste der Minis-Namen (`datalist` oder bestehende Auswahlkomponente, barrierefrei).
- Ist ein Mini gewählt:
  - Ergebniszeile: „Elias ist 4× dran: 22.–28. Nov., 13.–19. Dez., …“. Die Daten sind Sprunglinks zur Woche, Wochen für alle stehen mit „alle“ dabei.
  - Im Katalog werden seine Wochen hervorgehoben: Rand, Icon `user-check` und das Wort „Elias“ als Chip. Dazu zählen auch Wochen, in denen er per bestätigter Vertretung dient.
  - Knopf „Suche löschen“.
- Gezeigt werden nur aktuelle und künftige Ausgaben, wie im Katalog sichtbar. Für die Suche wird das Archiv nicht geöffnet.
- Diese Suche gibt es nur für die Leitung. Familien sehen ohnehin ihre eigenen Wochen.

## 5. Datenschutz

Neuer Eintrag in `docs/datenschutz-pruefliste.md` (Abschnitt Minis, nächste freie Nummer):

- **Zweck:** gerechte Verteilung der Dienste
- **Daten:** je Gottesdienst, wer da war
- **Sichtbar:**
  - für die Minis-Verantwortlichen
  - für den eingeteilten Obermini nur beim Abhaken seines Gottesdienstes, binnen 7 Tagen, ohne Zahlen
  - für Familien nicht
- **Löschung:** mit dem Archiv nach 12 Monaten (Backend). Die Zahl je Mini wird nicht über 12 Monate hinaus aufbewahrt.
- **Frage an den Referenten:** Ein Kind (Obermini) erfasst die Anwesenheit anderer Kinder. Ist das so in Ordnung, oder braucht es einen Hinweis in der Datenschutzinfo?

## 6. Tests

- `gerechtigkeit.spec.ts`:
  - Zählung mit und ohne Erfassung, Vertretungen, Wochen für alle, 12-Monats-Grenze, künftige Gottesdienste zählen nicht
  - Vorschläge in der richtigen Reihenfolge, verhinderte Minis ausgeschlossen
- `teamsBilden` mit `zaehlung`: ein neuer Test. Die bestehenden bleiben unverändert grün.
- Rechte-Funktion `darfAbhaken(konto, gottesdienst, …)`:
  - Leitung immer
  - Obermini nur, wenn eingeteilt, binnen 7 Tagen und noch nicht erfasst
  - fremder Obermini nein
  - Nicht-Obermini nein
- Komponenten:
  - WerWarDa: Kacheln, „Alle da“, Zusatz-Mini, Speichern, Rückfrage bei niemand
  - „Bitte erledigen“ mit „Wer war da?“
  - Balken im Reiter „Minis“ mit Wort
  - Vorschläge im Eintragen-Dialog
  - Suche hebt hervor und löscht
- E2E (echtes Datum, Stichtage 13.10. bis 12.12.):
  - Leitung hakt ab, die Zeile verschwindet.
  - Obermini-Familie hakt auf `/minis` ab und sieht „Danke, eingetragen“.
  - Suche in „Plan“.
  - **Testdaten:** Die Demo braucht passende vergangene Gottesdienste, die relativ zum echten Datum entstehen; prüfen, wie D3/P9e das löst.
- Sichtung bei 390 und 1440 px:
  - „Heute“ mit „Wer war da?“
  - Dialog
  - Reiter „Minis“ mit Balken
  - Eintragen-Dialog mit Vorschlägen
  - Plan mit Suche
  - `/minis` als Obermini-Familie

## 7. Nicht in P9f1

- Dienst-Börse, Ferien, Abschied, Proben, Gewand (P9f2)
- echte Speicherung und Löschung auf dem Server (Backend #38)
- Glocken-Meldungen für „Wer war da?“: keine neuen abgeleiteten Glocken-Meldungen, Lehre aus P9e
