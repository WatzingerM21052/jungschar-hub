# Rework P9f2a: Minis-Extras – Dienst-Börse, Proben und Mini-Stunden

**Stand:** 18. November 2026 · Branch `feat/rework-p9f2a-minis-extras` (aufgesetzt auf P9f1 #142, weil die Zählung `einsaetze` und die Vorschläge von dort kommen; damit liegen D4, D5, #141, P9f1 und P9f2a ungemergt übereinander) · Arbeitsordner `M:\FunProjects\JungscharHub\code\p6`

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
	anhang?: { name: string; typ: string; groesse: number };
	meldungen: { miniId: string; bestaetigt: boolean }[];
};
```

- Der Kalendertitel ist das Wort der Art („Hochzeit“, „Taufe“, „Begräbnis“, „Andacht“) oder bei „Sonstiges“ ein kurzer Titel der Leitung.
- **Eine Quelle für „bestätigt“:** `meldungen[].bestaetigt`. Der Termin bekommt kein `fuer` (das lesen Einteilung, Leitung-Verwalten und der Datenexport als „angemeldet bei einer Aktion“). Stattdessen gibt `kinderFuer` bei einem Termin mit `extra` die eigenen Kinder zurück, die bei diesem Extra-Dienst bestätigt sind. So sehen nur deren Familien den Dienst im Kalender und in der .ics-Datei; alle anderen sehen ihn nur in „Gesucht“, solange er offen ist.
- Abgesagt (`demo.abgesagt`) zählt nirgends: nicht in „Gesucht“, nicht in „Bitte erledigen“, nicht in der Gerechtigkeit.
- Der Extra-Dienst hat **kein** `gottesdienst`-Merkmal. Er gehört zu keiner Dienstwoche und taucht nicht in `gottesdiensteAus` auf.
- Anhang: dieselben Typen und dieselbe Grenze wie bei Papier-Erklärungen (`PAPIER_TYPEN`, 10 MB, `papierDateiFehler`). Im Zustand stehen nur Name, Typ und Größe. Die Datei selbst liegt in der Testversion als `URL.createObjectURL` in einer Map auf Modulebene (Schlüssel Termin-ID); beim Entfernen, Ersetzen oder Bereinigen `revokeObjectURL`. Nach einem Neuladen fehlt die Datei, dann steht „Anhang nicht mehr verfügbar“.
- **Löschregel beim Lesen:** Ab Beginn + 3 Tage liefern alle Lesefunktionen Notiz und Anhang nicht mehr (`extraBereinigt`), auch wenn der Zustand sie noch hat. Das echte Backend braucht dafür einen geplanten Lösch-Job (Prüfliste L14).
- Die neuen Zustandsfelder `minisExtras` und `minisProbenAntworten` werden wie `minisAnwesenheit` in P9f1 angelegt (Startdaten in `zustand.svelte.ts`, Zurücksetzen und Snapshot gleich).

### 1.2 Probe und Mini-Stunde

Ein Kalendertermin (Gruppe `minis`) mit dem neuen Merkmal `probe: 'probe' | 'ministunde'`. Ohne `fuer`: Alle Minis-Familien sehen ihn. Die Antworten liegen in `demo.minisProbenAntworten: { terminId; miniId; kommt: boolean }[]`.

### 1.3 Startdaten

- Kommend: eine Hochzeit in rund 10 Tagen (2 gesucht, Hannah bestätigt) und ein Begräbnis in rund 3 Tagen (2 gesucht, niemand gemeldet, Notiz ohne Namen „Bitte 13:45 in der Sakristei“). Vergangen: eine Taufe vor rund 3 Wochen mit zwei bestätigten Minis (zählt in der Gerechtigkeit, Notiz schon nicht mehr lesbar).
- **Keine offene Meldung in den Startdaten**, damit „Heute (2)“ und „Zwei Dinge warten auf euch.“ bleiben. Den Bestätigen-Weg zeigt die Demo, sobald jemand „Ich kann“ tippt.
- Eine Probe in rund 9 Tagen und eine Mini-Stunde in rund 16 Tagen, mit ein paar Antworten. Der Gruß „Probe für die Christmette …“ der Ausgabe bleibt reiner Text.
- Alle Daten sind relativ zu heute angelegt, wie in P9f1, damit Startseite und E2E nicht vom Datum abhängen.

## 2. Familien (`/minis`)

### 2.1 Reiter „Gesucht (n)“

- Nur das Label ändert sich; die interne Bereichs-ID bleibt `'vertretung'` (Knopf „Wer übernimmt?“ aus D3 und Verweise bleiben). Umgestellte Testerwartung: „Vertretung (1)“ → „Gesucht (n)“ in `minis.svelte.spec.ts`.
- n = offene Vertretungen + Extra-Dienste, die noch Minis suchen und bei denen eines der eigenen Kinder sich melden kann.
- Eine Liste, nach Beginn sortiert. Vertretungen bleiben, wie sie sind.
- **Karte Extra-Dienst:** Datumsmarke, das Wort der Art als Titel, darunter Uhrzeit · Ort, eine Statusmarke mit Icon und Wort („noch 2 von 3 gesucht“, „besetzt“), die Notiz und gegebenenfalls den Anhang (Knopf „Parte ansehen“ beim Begräbnis, sonst „Anhang ansehen“; öffnet die Datei in einem neuen Tab). Bild nach Designbild §9.2: Ein Extra-Dienst, der Minis sucht, ist dieselbe Lage wie „Vertretung gesucht“ (jemand braucht Hilfe) und trägt darum dieselbe Altarglocke (V6) wie die Vertretungs-Karte. Besetzte oder bestätigte Dienste tragen kein Bild.
- **„Ich kann“** je eigenem Kind (bei einem Kind ein Knopf, bei mehreren „Ich kann: Elias“ usw.). Danach: Marke „wartet auf Bestätigung“ und der leise Knopf „Zurückziehen“. Nach der Bestätigung: „Du bist dabei“ mit Häkchen.
- Wer sich melden darf: eigene Minis (`meineMiniIds`), auch „in Vorbereitung“. Nicht, wer im Zeitraum „kann nicht“ eingetragen hat (dann steht „Elias kann an dem Tag nicht“ statt des Knopfs). Bis zum Beginn.
- Besetzte Dienste ohne eigenes Kind verschwinden aus „Gesucht“.
- Leer: „Gerade wird niemand gesucht.“ mit der bestehenden Leer-Vignette.

### 2.2 „Meine Wochen“

- Bestätigte Extra-Dienste der eigenen Kinder stehen als eigene Zeile unter „Danach“ (zeitlich einsortiert), mit dem Wort der Art.
- Neuer Abschnitt **„Proben & Mini-Stunden“** (ohne Bild: kein Motiv zeigt diese Lage, Kalenderblatt bedeutet „nichts geplant“) (Etikett wie „Danach“), nur wenn es kommende gibt: je Termin Datumsmarke, Titel, Uhrzeit · Ort, und je Kind ein Paar Umschalt-Knöpfe „Kommt“ (Häkchen, grün) / „Kommt nicht“ (Kreuz, rot), `aria-pressed`. Noch nicht beantwortet: Marke „Bitte antworten“. Ändern geht bis zum Beginn.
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

Neuer Eintrag **L14** in `docs/datenschutz-pruefliste.md`: Extra-Dienste mit Notiz und Parte (Namen Dritter, z. B. Verstorbene), 3 Tage nach dem Dienst nicht mehr lesbar (Backend: geplanter Lösch-Job nötig); Proben-Antworten je Kind, sichtbar für Minis-Verantwortliche. Frage an den Referenten: Reichen 3 Tage, und ist die Parte als ohnehin öffentliches Dokument in Ordnung?

## 6. Gestaltung

Nach dem Designbild: Bühne, eine Kartenform, Farbe + Icon + Wort, 44-px-Ziele, keine `transform`-Effekte, Bausteine `Zeile`, `Datumsmarke`, `Knopf`, `InfoBox`, `Bestaetigung`. Die Statusmarken nutzen die bestehenden Farben („noch n von m gesucht“ rot wie die Vertretungs-Marke `MinisStatus gesucht`, „wartet auf Bestätigung“ gelb, bestätigt grün, abgesagt rot mit eigenem Ton). Kommt/Kommt nicht als Paar von Umschalt-Knöpfen wie die Kacheln in „Wer war da?“. Keine neue Bildwelt in diesem Paket, nur vorhandene Vignetten nach §9.2. Am Ende dieselbe Sichtung wie bei P9f1: Brave 1440 px, Playwright 390 und 1440 px, Bilder unter `.superpowers/sdd/2026-11-18-rework-p9f2a-minis-extras/`.

## 7. Aufbau im Code

- `lib/minis/extras.ts` (rein, getestet): Arten und Wörter (`EXTRA_ARTEN`, `EXTRA_BEI`/`extraBei`, `PROBE_WORT`), `darfExtraMelden`, `besetzt`, `gesuchtText`/`bestaetigtText`, `probenStand`/`probenStandText`, Löschregel `extraBereinigt(jetzt)`, Zählung für `einsaetze` (`extraZaehlliste`). Welche Extra-Dienste eine Familie sieht, entscheidet `gesuchtFuerMich` in `lib/demo/minisExtras.svelte.ts`.
- `lib/demo/minisExtras.svelte.ts`: Aktionen mit Rechteprüfung und `Umkehr`.
- Komponenten unter `lib/components/minis/extras/`: `ExtraKarte.svelte`, `ProbenTeil.svelte`, `ExtrasLeitung.svelte` (Abschnitt in „Heute“), `ExtraDialog.svelte`, `ProbeDialog.svelte`. Die beiden großen Seiten bekommen nur die Einbindung.
- Tests: Einheitstests für `extras.ts` und die Aktionen, Komponententests je Komponente, E2E `minis-extras.e2e.ts` (Leitung trägt ein → Familie meldet sich → Leitung bestätigt → Zählung; Probe beantworten).

## 8. Nachtrag 20.11. (User-Antworten F2, F5, F7)

Antworten in `.superpowers/sdd/2026-11-18-rework-p9f2a-minis-extras/fragen-morgen.md`, umgesetzt in Task 8.

### 8.1 Abgelehnt und besetzt (F5)

- `ExtraMeldung.abgelehnt?: true`: „Ablehnen“ entfernt die Meldung nicht mehr, sondern markiert sie. Rückgängig nimmt die Markierung wieder weg, solange der Dienst nicht besetzt, nicht abgesagt und nicht vorbei ist; sonst bleibt sie abgelehnt.
- Abgelehnte Meldungen sind weder „gemeldet“ noch bestätigt: Sie fehlen in „Bitte erledigen“, in „Gemeldet: …“ der Leitung und zählen nicht für „besetzt“. Weil die Meldung bleibt, kann sich das Kind nicht noch einmal melden; Zurückziehen geht nicht.
- Familie (`ExtraKarte`): „Diesmal nicht nötig, danke!“ als ruhige graue Marke (bei mehreren Kindern „Elias: diesmal nicht nötig, danke!“), kein Knopf.
- Besetzt: Der Reiter „Gesucht“ zeigt jeden nicht abgesagten kommenden Dienst, auch besetzte. Für eigene Kinder ohne Meldung steht dann statt eines Knopfs einmal „Alle Plätze sind vergeben – wer mag, darf trotzdem gern dabei sein.“ (leise, kein Bild). Ist ein eigenes Kind ohne Meldung an dem Tag verhindert, entfällt der Satz („kann an dem Tag nicht“ genügt). Die Zahl „Gesucht (n)“ zählt weiter nur Dienste, bei denen sich ein eigenes Kind melden kann.

### 8.2 Einteilung durch die Leitung (F7)

- „Gleich bestätigen“ beim Eintragen setzt `bestaetigt` und `eingeteilt` (Familie hat noch nicht reagiert).
- Je eingeteiltem Kind geht eine Glocken-Meldung an seine Familie (Eltern-Konten und eigenes Konto): ID `minis-extra:<Termin>:<Mini>`, Art `minis`, Pfad `/minis` (der Reiter „Gesucht“ hat keine eigene Adresse), Text ohne Namen (E-P9e-6, Sperrbildschirm): „Eingeteilt: Begräbnis am Sa., 4. Mai, 14:00 – passt das?“. Rückgängig beim Eintragen und Absagen entfernen die Meldungen (Rückgängig der Absage stellt sie nicht wieder her).
- Familie: grüne Marke „Eingeteilt von den Minis-Verantwortlichen“ mit „Passt“ (gefüllt) und „Geht nicht“ (leise). „Passt“: das Kind ist normal dabei, die Glocken-Meldung ist erledigt („Danke! Elias ist dabei.“). „Geht nicht“: Meldung weg, Platz wieder frei, die Leitung sieht „kann doch nicht“ („Abgesagt. Die Minis-Verantwortlichen bekommen Bescheid.“). Beides mit Rückgängig, nur eigenes Kind, vor Beginn, nicht abgesagt. „Geht nicht“ gibt es nur, solange das Kind eingeteilt ist; danach ist der Weg der Zeitraum „kann nicht“ (§8.3).

### 8.3 „Kann nicht“ trotz Bestätigung (F2)

- `ExtraDienst.abgesprungen?: string[]`: bestätigte Minis, die doch nicht können.
- Zeitraum eintragen auf `/minis`: Ist das Kind an einem der Tage bei einem kommenden, nicht abgesagten Extra-Dienst bestätigt (`bestaetigteExtrasIm`), zeigt der Dialog vorher „Elias ist am Sa., 4. Mai beim Begräbnis eingeteilt.“ (je Dienst eine Zeile; im eigenen Konto „Du bist …“) und „Trägst du trotzdem ein, wird der Platz wieder frei und die Minis-Verantwortlichen bekommen Bescheid.“ Kein zweiter Bestätigungsschritt.
- Eintragen (`zeitraumMitExtras`): Zeitraum wie bisher, dazu werden die Bestätigungen in diesen Diensten aufgehoben und das Kind in `abgesprungen` eingetragen. Eine gemeinsame Umkehr nimmt den Zeitraum zurück und stellt Bestätigung und Liste wieder her, wenn der Platz inzwischen nicht besetzt ist.

### 8.4 Leitung: „kann doch nicht“

- „Bitte erledigen“ bekommt die Sache `extraAbsprung` je Dienst und Mini aus `abgesprungen` (nur kommende, nicht abgesagte Dienste), nach Datum mit den anderen Sachen, zählt in „Bitte erledigen · n“ und im Reiter „Heute“ mit.
- Zeile: Datumsmarke, „Elias kann doch nicht“, „4. Mai · Begräbnis · 14:00 · Pfarrkirche“, Marke „Platz wieder frei“ (gelb), Knopf „Verstanden“: entfernt den Eintrag aus `abgesprungen` (nur Leitung), mit Rückgängig. Mehr Minis suchen geht wie bisher unter „Bearbeiten“.
- Die Erklärung bei „Bitte erledigen“ nennt jetzt auch die Extra-Dienste (M12): „Dazu kommen Meldungen für Extra-Dienste wie Hochzeiten oder Begräbnisse.“

### 8.5 Rückfragen und Rückmeldung (User-Wünsche 20.11.)

- Folgenreiche Schritte mit Rückfrage (vorhandener Dialog `Bestaetigung`, Muster der Vertretungs-Rückfragen, danach zusätzlich Rückgängig):
  - Zeitraum „kann nicht“ mit betroffenem Extra-Dienst: Nach „Eintragen“ fragt „Elias ist eingeteilt“ (im eigenen Konto „Du bist eingeteilt“) mit je Dienst „Sa., 4. Mai · Begräbnis · 14:00“ und „Trägst du trotzdem ein, wird der Platz wieder frei und die Minis-Verantwortlichen bekommen Bescheid.“; „Trotzdem eintragen“ / „Abbrechen“. Ohne betroffenen Dienst keine Rückfrage. Der Hinweis-Kasten im Formular aus §8.3 entfällt dafür.
  - „Geht nicht“: „Elias kann doch nicht?“ mit dem Dienst und „Der Platz wird wieder frei, die Minis-Verantwortlichen bekommen Bescheid.“; „Absagen“ / „Abbrechen“.
  - Extra-Dienst/Probe absagen (Leitung) hatte schon eine Rückfrage („Die Familien sehen ‚abgesagt‘.“).
- Ohne Rückfrage bleiben „Ich kann“, „Zurückziehen“, „Passt“, Bestätigen/Ablehnen von Extra-Meldungen (F6) und „Verstanden“. Sie bekommen den `ErfolgKnopf` („Kein Knopfdruck ohne Rückmeldung“): Nach dem Tipp wird der Knopf für etwa 1 s grün (`--erfolg`; bei Zurückziehen und Ablehnen ruhig grau), der Text blendet aus, der Haken zeichnet sich ein, erst dann wechselt die Karte. Größe bleibt, keine Skalierung; bei „weniger Bewegung“ ohne Übergang und kürzer; `aria-live` sagt „Gemeldet“ o. Ä. an. Die Toast-Meldung mit Rückgängig bleibt.

## 9. Nicht in P9f2a

Ferien, Abschied, Gewand (P9f2b). „Wer war da?“ für Extra-Dienste. Erinnerungen per Glocke für neue Extra-Dienste (später mit der Glocke zusammen). Sommer-Modus (abgelehnt).
