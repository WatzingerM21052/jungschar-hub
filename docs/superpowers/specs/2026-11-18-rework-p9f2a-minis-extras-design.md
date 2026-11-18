# Rework P9f2a: Minis-Extras – Dienst-Börse, Proben und Mini-Stunden

**Stand:** 18. November 2026 · Branch `feat/rework-p9f2a-minis-extras` (aufgesetzt auf P9f1, #142) · Arbeitsordner `M:\FunProjects\JungscharHub\code\p6`

P9f wurde geteilt (E-P9f-1 in der P9f1-Spezifikation). P9f2 wird nochmals geteilt: **P9f2a** (dieses Dokument) bringt die Termine außerhalb der Dienstwochen, **P9f2b** bringt Ferien, Abschied und Gewand.

## Entscheidungen

| Nr. | Thema | Entscheidung |
|---|---|---|
| E-P9f2-1 | Zuschnitt | Zwei Pakete: P9f2a Dienst-Börse + Proben/Mini-Stunden, P9f2b Ferien, Abschied, Gewand (Projektinitiator 18.11.). |
| E-P9f2-2 | Texte bei Extra-Diensten | Die Familien sehen Art, Zeit und Ort. Die Leitung kann eine Notiz schreiben (darin darf auch ein Name stehen) und eine Parte (PDF oder Bild) anhängen (Projektinitiator 18.11.). |
| E-P9f2-3 | Parte und Notiz löschen | Notiz und Anhang werden 3 Tage nach dem Dienst automatisch entfernt. Art, Zeit und Wer-hat-gedient bleiben für die Zählung. |
| E-P9f2-4 | Proben | Mit Zu- und Absage je Kind („Kommt“ / „Kommt nicht“) (Projektinitiator 18.11.). |
| E-P9f2-5 | Ort bei den Familien | Der Reiter „Vertretung“ auf `/minis` heißt jetzt „Gesucht“ und zeigt Vertretungen und Extra-Dienste in einer Liste. Proben stehen in „Meine Wochen“. Kein neuer Reiter (Navigation schlank). |
| E-P9f2-6 | Ort bei der Leitung | Kein neuer Reiter. Im Reiter „Heute“ kommt ein Abschnitt „Extra-Dienste & Proben“ dazu, „Bitte erledigen“ nimmt die Meldungen zum Bestätigen auf. |
| E-P9f2-7 | Bestätigung | Die Leitung bestätigt jede Meldung einzeln. Ist die gesuchte Zahl bestätigt, steht der Dienst bei den Familien als „besetzt“ und nimmt keine Meldungen mehr an. |
| E-P9f2-8 | Gerechtigkeit | Ein bestätigter Extra-Dienst, dessen Beginn vorbei ist, zählt als ein Dienst. Kein eigenes „Wer war da?“ für Extra-Dienste (YAGNI). |

## 1. Daten

### 1.1 Extra-Dienst

Ein Extra-Dienst ist ein Kalendertermin (`KalenderTermin`, Gruppe `minis`) mit dem neuen Merkmal `extra`. Dazu kommt ein Eintrag in `demo.minisExtras`:

```ts
type ExtraArt = 'hochzeit' | 'taufe' | 'begraebnis' | 'andacht' | 'sonstiges';
type ExtraDienst = {
	terminId: string;
	art: ExtraArt;
	gesucht: number;          // 1–8
	notiz?: string;           // höchstens 300 Zeichen, wird nach E-P9f2-3 entfernt
	anhang?: { name: string; typ: string; groesse: number; url?: string }; // url nur im Tab
	meldungen: { miniId: string; bestaetigt: boolean }[];
};
```

- Der Kalendertitel ist das Wort der Art („Hochzeit“, „Taufe“, „Begräbnis“, „Andacht“) oder bei „Sonstiges“ ein kurzer Titel der Leitung.
- `fuer` des Termins enthält nur die bestätigten Minis. So sehen nur deren Familien den Dienst im Kalender und in der .ics-Datei (`kinderFuer`), alle anderen sehen ihn nur in „Gesucht“, solange er offen ist.
- Der Extra-Dienst hat **kein** `gottesdienst`-Merkmal. Er gehört zu keiner Dienstwoche und taucht nicht in `gottesdiensteAus` auf.
- Anhang: dieselben Typen und dieselbe Grenze wie bei Papier-Erklärungen (`PAPIER_TYPEN`, 10 MB, `papierDateiFehler`). In der Testversion liegt die Datei nur als `URL.createObjectURL` im Tab, gespeichert werden Name, Typ und Größe.

### 1.2 Probe und Mini-Stunde

Ein Kalendertermin (Gruppe `minis`) mit dem neuen Merkmal `probe: 'probe' | 'ministunde'`. Ohne `fuer`: Alle Minis-Familien sehen ihn. Die Antworten liegen in `demo.minisProbenAntworten: { terminId; miniId; kommt: boolean }[]`.

### 1.3 Startdaten

- Zwei Extra-Dienste: eine Hochzeit in rund 10 Tagen (2 gesucht, Elias gemeldet, noch nicht bestätigt) und ein Begräbnis in rund 3 Tagen (2 gesucht, eine bestätigt, Notiz ohne Namen „Bitte 13:45 in der Sakristei“). Dazu eine Taufe vor rund 3 Wochen mit zwei bestätigten Minis (zählt in der Gerechtigkeit, Notiz und Anhang schon entfernt).
- Eine Probe (die Christmetten-Probe aus dem Gruß der Ausgabe, Sa., 19. Dez., 10 Uhr) und eine Mini-Stunde in rund 2 Wochen, mit ein paar Antworten.
- Alle Daten sind relativ zu heute angelegt, wie in P9f1.

## 2. Familien (`/minis`)

### 2.1 Reiter „Gesucht (n)“

- n = offene Vertretungen + Extra-Dienste, die noch Minis suchen und bei denen eines der eigenen Kinder sich melden kann.
- Eine Liste, nach Beginn sortiert. Vertretungen bleiben, wie sie sind.
- **Karte Extra-Dienst:** Datumsmarke, das Wort der Art als Titel, darunter Uhrzeit · Ort, eine Statusmarke mit Icon und Wort („noch 2 von 3 gesucht“, „besetzt“), die Notiz und gegebenenfalls „Parte ansehen“ (öffnet die Datei in einem neuen Tab). Eine Vignette je Art ist nicht nötig; die Glocke aus „Vertretung gesucht“ steht über der Liste.
- **„Ich kann“** je eigenem Kind (bei einem Kind ein Knopf, bei mehreren „Ich kann: Elias“ usw.). Danach: Marke „wartet auf Bestätigung“ und der leise Knopf „Zurückziehen“. Nach der Bestätigung: „Du bist dabei“ mit Häkchen.
- Wer sich melden darf: eigene Minis (`meineMiniIds`), auch „in Vorbereitung“. Nicht, wer im Zeitraum „kann nicht“ eingetragen hat (dann steht „Elias kann an dem Tag nicht“ statt des Knopfs). Bis zum Beginn.
- Besetzte Dienste ohne eigenes Kind verschwinden aus „Gesucht“.
- Leer: „Gerade wird niemand gesucht.“ mit der bestehenden Leer-Vignette.

### 2.2 „Meine Wochen“

- Bestätigte Extra-Dienste der eigenen Kinder stehen als eigene Zeile unter „Danach“ (zeitlich einsortiert), mit dem Wort der Art.
- Neuer Abschnitt **„Proben & Mini-Stunden“** (Etikett wie „Danach“), nur wenn es kommende gibt: je Termin Datumsmarke, Titel, Uhrzeit · Ort, und je Kind ein Paar Umschalt-Knöpfe „Kommt“ (Häkchen, grün) / „Kommt nicht“ (Kreuz, rot), `aria-pressed`. Noch nicht beantwortet: Marke „Bitte antworten“. Ändern geht bis zum Beginn.
- In der .ics-Datei: Proben und bestätigte Extra-Dienste kommen mit (über die bestehende Termin-Sicht).

## 3. Leitung (`/leitung/minis`, Reiter „Heute“)

### 3.1 Bitte erledigen

Neue Art `extraMeldung`: „Elias kann bei der Hochzeit“ · Datum · Uhrzeit, Marke „wartet auf Bestätigung“, Knöpfe „Bestätigen“ / „Ablehnen“. Gezählt im Satz „Vier Dinge warten auf euch.“ Ein Ablehnen entfernt die Meldung (die Familie sieht wieder „Ich kann“).

### 3.2 Abschnitt „Extra-Dienste & Proben“

- Zwei Knöpfe: „Extra-Dienst eintragen“ und „Probe ansetzen“.
- Liste der kommenden Termine: Datumsmarke, Titel, Uhrzeit · Ort, eine Marke mit dem Stand:
  - Extra-Dienst: „2 von 3 bestätigt“ (grün, wenn voll), darunter die Namen der Bestätigten und Gemeldeten.
  - Probe: „6 kommen · 2 nicht · 9 offen“. Aufklappbar mit den Namen nach Gruppe.
- Je Termin ein ⋯-Menü: „Bearbeiten“, „Absagen“ (Bestätigung mit Bestaetigung-Dialog; die Familien sehen „abgesagt“ bis zum Termin).
- Leer: „Keine Extra-Dienste oder Proben geplant.“

### 3.3 Dialoge

- **Extra-Dienst eintragen:** Art (Radio mit den fünf Arten, bei „Sonstiges“ ein Titelfeld), Datum, Uhrzeit, Ort (vorbelegt „Pfarrkirche“), „Wie viele Minis?“ (1–8, Standard 2), Notiz (optional, mit Hinweis „Wird 3 Tage nach dem Dienst gelöscht“), Parte anhängen (optional). Optional direkt eintragen: Mehrfachauswahl „Gleich bestätigen“ mit den Vorschlägen aus der Gerechtigkeit (seltenere zuerst), wie im Eintragen-Dialog.
- **Probe ansetzen:** Art (Probe / Mini-Stunde), Titel (vorbelegt), Datum, Uhrzeit, Ende (optional), Ort.
- Fehler: Pflichtfelder wie in den bestehenden Dialogen (Feld mit Fehlertext), Datum in der Vergangenheit ist nicht möglich.

### 3.4 Gerechtigkeit

`einsaetze` bekommt die Extra-Dienste: Für jeden bestätigten Mini eines vergangenen Extra-Dienstes ab der Archivgrenze `da + 1`. Damit zählen sie im Reiter „Minis“, bei den Vorschlägen und bei „Neuer Plan“.

## 4. Rechte

- Eintragen, Bearbeiten, Absagen, Bestätigen, Ablehnen: nur `darfPlanFuehren()`.
- Melden, Zurückziehen, Probe beantworten: nur für eigene Minis (`istMeinMini`), nie in der Leitungsansicht.
- Familien sehen bei Extra-Diensten nur Zahlen („noch 2 von 3 gesucht“), keine Namen anderer Kinder. Bei Proben sehen sie nur die eigenen Antworten.
- Jede Aktion gibt eine `Umkehr` für „Rückgängig“ zurück (wie bisher).

## 5. Datenschutz

Neuer Eintrag **L14** in `docs/datenschutz-pruefliste.md`: Extra-Dienste mit Notiz und Parte (Namen Dritter, z. B. Verstorbene), automatisch 3 Tage nach dem Dienst gelöscht; Proben-Antworten je Kind, sichtbar für Minis-Verantwortliche. Frage an den Referenten: Reichen 3 Tage, und ist die Parte als ohnehin öffentliches Dokument in Ordnung?

## 6. Gestaltung

Nach dem Designbild: Bühne, eine Kartenform, Farbe + Icon + Wort, 44-px-Ziele, keine `transform`-Effekte, Bausteine `Zeile`, `Datumsmarke`, `Knopf`, `InfoBox`, `Bestaetigung`. Die Statusmarken nutzen die bestehenden Farben (offen gelb, bestätigt grün, abgesagt rot). Kommt/Kommt nicht als Paar von Umschalt-Knöpfen wie die Kacheln in „Wer war da?“. Keine Bildwelt-Arbeit in diesem Paket.

## 7. Aufbau im Code

- `lib/minis/extras.ts` (rein, getestet): Arten und Wörter, `offeneExtras`, `darfExtraMelden`, `besetzt`, `extraStand`, `probenStand`, Löschregel `extraBereinigt(jetzt)`, Zählung für `einsaetze`.
- `lib/demo/minisExtras.svelte.ts`: Aktionen mit Rechteprüfung und `Umkehr`.
- Komponenten unter `lib/components/minis/extras/`: `ExtraKarte.svelte`, `ProbeZeile.svelte`, `ExtrasLeitung.svelte` (Abschnitt in „Heute“), `ExtraDialog.svelte`, `ProbeDialog.svelte`. Die beiden großen Seiten bekommen nur die Einbindung.
- Tests: Einheitstests für `extras.ts` und die Aktionen, Komponententests je Komponente, E2E `minis-extras.e2e.ts` (Leitung trägt ein → Familie meldet sich → Leitung bestätigt → Zählung; Probe beantworten).

## 8. Nicht in P9f2a

Ferien, Abschied, Gewand (P9f2b). „Wer war da?“ für Extra-Dienste. Erinnerungen per Glocke für neue Extra-Dienste (später mit der Glocke zusammen). Sommer-Modus (abgelehnt).
