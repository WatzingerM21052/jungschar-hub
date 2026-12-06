# D3 Minis für Familien – Spezifikation

**Stand:** 17. November 2026

**Grundlage:**
- [Designbild](../../design-rework-2.0/designbild.md) §3, §5 und §6.1, Entscheidungen §9
- Bausteine aus D1 (`Buehne`, `Datumsmarke`, `Namensmarke`, `Zeile`, `.stapel-*`)
- Vignetten und Szene aus D2

**Vorlage:** Fläche „Minis für Familien (Handy)“ der Entwurfsfläche <https://claude.ai/artifact/KSZ6JzshkSYPAZTRBd3vzW>

**Anlass:** Rückmeldung vom 16.11.: Die Minis-Seiten wirken leblos und vollgepackt.

D3 baut `/minis` für Familien und Kinder um, vor allem den Reiter „Meine Wochen“. Die Logik (`lib/minis/*`, `demo`) bleibt unverändert, ebenso alle Aktionen und ihre Rückfragen. Der Reiter „Plan“ (Katalog) bleibt, wie er ist; er wird in D4 angeglichen.

## 1. Bildeinsatz (Entscheidung §9.2, Projektinitiator 17.11.)

Bilder zeigen die Lage selbst; die Aussage steht zusätzlich immer in Farbe + Icon + Wort. Gleiche Lage = gleiches Bild.

| Stelle | Bild | Icon in der Überzeile |
|---|---|---|
| Bühne „Du bist dran“, davor | `kalender-dran` (Woche gelb markiert) | `calendar-clock` |
| Bühne „Du bist dran“, läuft | `kalender-dran` | `star` |
| Bühne „Geschafft“ | `kalender-erledigt` (Haken), `klein` | `circle-check` |
| Keine Dienstwoche (Leerzustand) | `kalender-leer` | – |
| Vertretung gesucht | Altarglocke (läutet) | – |
| Reiter „Vertretung“, nichts offen | `kalender-erledigt` | – |
| Kopfband der Seite (ab 600 px) | Szene Kirchweg | – |

Leuchter, Kirche (als Leerbild) und Gewand kommen auf `/minis` und der Startseite nicht mehr vor; die Dateien bleiben in der Serie. Weihrauchfass und Vortragekreuz kommen in D4 (Katalog bzw. Leitung).

## 2. Kopf

- `SeitenKopf` wie heute: Titel „Minis“, ein Satz, ⓘ mit Glossar.
- **Kopfband:** Ab 600 px steht über dem Seitenkopf die Szene Kirchweg (`szeneBild('kirchweg')`, `alt=""`) als Band. Es ist 160 px hoch, nutzt `object-fit: cover`, hat den Radius `--radius-gross` und keinen Text darüber.
  - Unter 600 px entfällt das Band. Am Handy trägt die Vignette der Bühne das Bild, so zählt oben „Eins zuerst“.
  - Das ist ebenfalls ein Vorschlag, den der Projektinitiator mit den Screenshots bestätigt.
- Reiter wie heute: Meine Wochen · Plan · Vertretung. Die Zahl offener Vertretungen steht im Reiter-Text.

## 3. Reiter „Meine Wochen“ (Designbild §6.1)

Die Reihenfolge ist fest. Zwischen den Abschnitten liegen 32 px (`.stapel-abschnitte`).

### 3.1 Bühne „Du bist dran“

`DienstKarte` wird neu auf `Buehne` aufgebaut. **Sie gilt damit auch auf der Startseite**, wo sie bisher als Karte steht. Schnittstelle und Zustände (`davor`, `laeuft`, `geschafft`, `keine`, Vertretung) bleiben, ebenso alle Texte aus `lib/minis/dran.ts`.

| Zustand | Überzeile | Titel | Text | Vignette |
|---|---|---|---|---|
| davor | „Du bist dran“ bzw. „Jonas ist dran“ (`dranTitel`) | Zeitraum lang („22.–28. November“) | „in 6 Tagen · mit Hannah und Jonas“ (Namen der übrigen Minis der Woche, falls vorhanden) | `kalender-dran` |
| läuft | wie davor, im Präsens („Diese Woche …“) | nächster Gottesdienst groß (`wannText`) | Titel · Ort | `kalender-dran` |
| geschafft | „Geschafft“ | wie heute (`dranTitel`) | nächste Dienstwoche | `kalender-erledigt`, `klein` |
| keine | – | – | – | Leerzustand mit `kalender-leer` (Seite), auf der Startseite wie heute nichts |

**Hervorhebung „läuft“:**
- Die Entscheidung E-P9e-1 (hervorgehobene Karte) gilt weiter.
- `Buehne` bekommt dafür einen Ton `hervor`: Fläche `--hinweis-flaeche`, 2 px Rand `--akzent`.
- Überzeile und Text sagen dasselbe. Das ist die einzige Erweiterung an `Buehne`, sie bekommt einen Test.

**„Mit wem“:**
- Steht in der Woche mehr als ein Mini, zeigt die Bühne darunter die Namensmarken (ohne Foto) der übrigen Minis dieser Woche.
- Gibt es dafür keine passenden Daten im Demo-Zustand, entfällt die Zeile. Es werden keine Daten erfunden.
- Kinder sehen dort nur Vornamen, wie heute im Plan.

**Gottesdienste der Woche** (bisher Snippet `woche` in `children`):
- Sie stehen als `Zeile` in einer weißen inneren Fläche (Radius 16), mit der Datumsmarke vorne.
- Der Ton der Marke richtet sich nach der Zeit des Kirchenjahrs am Tag des Gottesdienstes, als Text steht daneben „Titel · Uhrzeit · Ort“.
- Hinten steht je eigenem Mini „Ich kann nicht“ bzw. „Jonas kann nicht“ (Knopf **Umriss**) oder der Status (Icon und Wort) mit „Zurückziehen“.
- Bei mehreren Minis steht der Vorname bzw. die Namensmarke vor dem Knopf.
- Feiertage behalten ihr Zeichen ✦ bzw. ihre Kennzeichnung wie heute.

**Kalender:**
- Statt Knopf plus Erklärtext steht in der Knopfzeile der Bühne ein Icon-Knopf mit dem Namen „In meinen Kalender“ (Kalender-Icon, Umriss, 44 px).
- Direkt daneben folgt ein ⓘ (`Erklaerung`) mit dem bisherigen Satz („Der Kalender aktualisiert sich nicht von selbst …“).
- Der Knopf erscheint nur, wenn es eigene Dienste gibt, wie heute.

### 3.2 „Danach“

- Überzeile „Danach“, dann eine Karte mit **höchstens zwei** kommenden Wochen als `Zeile`:
  - vorne die Datumsmarke als Zeitraum mit dem Ton der leitenden Zeit (`leitendeZeit`)
  - Titel: Zeitraum lang, bei mehreren Minis mit Namen
  - Text: „2 Gottesdienste · in 4 Wochen“, bei Wochen für alle „Woche für alle“
- Die Zeile klappt auf (`aria-expanded`) und zeigt darunter die Gottesdienste dieser Woche wie in der Bühne, mit Knöpfen.
  - `Zeile` bekommt dafür die Option `aufgeklappt?: boolean`: Pfeil nach unten bzw. oben statt nach rechts, `aria-expanded` am Knopf.
  - Das ist die einzige Erweiterung an `Zeile`, sie bekommt einen Test.
- Gibt es mehr als zwei weitere Wochen, folgt als letzte Zeile „Alle weiteren Wochen (n)“, die ebenso aufklappt.

### 3.3 „Vertretung gesucht“

- Erscheint nur, wenn es offene Vertretungen gibt, die eines der eigenen Minis übernehmen darf (`darfIch`).
- Eine Karte mit der Altarglocke (64 px) und der **frühesten** offenen Vertretung: Datum und Uhrzeit, Titel, „Hannah kann nicht“.
- Darunter der **einzige gefüllte Knopf** der Ansicht: „Ich übernehme“ bzw. `uebernehmenText`, mit derselben Rückfrage wie im Reiter.
- Gibt es mehr, folgt die Zeile „Alle Vertretungen (n)“, sie wechselt in den Reiter „Vertretung“.
- Bei mehreren eigenen Minis führt der Knopf in den Reiter „Vertretung“, dort steht die Auswahl „Wer übernimmt?“.

### 3.4 „Mehr“

Überzeile „Mehr“, eine Karte mit zwei Zeilen, jede mit Icon-Kachel (Sand) vorne:

1. **„Wann ich nicht kann“** bzw. `zeitraumTitel`
   - Text: Anzahl der Zeiträume oder „Noch kein Zeitraum eingetragen“.
   - Klappt auf zum bisherigen Inhalt des Abschnitts: Erklärung kurz, Liste mit Löschen, Knopf „Zeitraum eintragen“ (Umriss).
   - Der Dialog zum Eintragen bleibt.
2. **„Vergangene Wochen“**
   - Text: „n Dienstwochen“.
   - Klappt auf zur bisherigen Liste ohne Knöpfe, die Wochen als Zeilen mit Datumsmarke.
   - Erscheint nur, wenn es vergangene Wochen gibt.

### 3.5 Keine Dienstwoche

`Leer` mit der Vignette `kalender-leer`: „Gerade keine Dienstwoche“ bzw. „Noch keine Dienstwoche“, ein Satz und als Aktion ein Link „Zum Plan“, der in den Reiter „Plan“ wechselt. Danach folgen „Vertretung gesucht“ und „Mehr“, wie oben.

## 4. Reiter „Vertretung“

- Die InfoBox bleibt (Ton `auskunft`).
- Je Gottesdienst eine Karte mit Datumsmarke, Titel und Uhrzeit. Darin je Abmeldung eine `Zeile`: „Hannah kann nicht“, hinten „Ich übernehme“.
  - Hier darf jeder Knopf gefüllt sein, denn es ist **die** Aktion dieser Ansicht. Bei mehr als einem gefüllten Knopf ist der Umriss die bessere Wahl. Der Umsetzer entscheidet nach Designbild Regel „Ein gefüllter Knopf je Ansicht“ und nennt die Wahl im Bericht.
- Ist nichts offen: `Leer` mit `kalender-erledigt`.
- „Deine Übernahmen“: als Zeilen mit Datumsmarke und Status hinten.

## 5. Unverändert

- Reiter „Plan“ (Katalog, Druck)
- alle Rückfragen (`Bestaetigung`), Texte der Aktionen, Glocken-Meldungen, `.ics`
- Anrede (du/ihr, Name des Kindes) über die vorhandenen Helfer

## 6. Tests

- Bestehende Komponententests und E2E zu `/minis`, zur Startseite und zur `DienstKarte` laufen grün.
- Wo eine Erwartung an der alten Struktur hängt (`details`/`summary` „Weitere Wochen“ und „Vergangen“, Kalender-Erklärtext sichtbar), wird sie auf die neue Struktur umgestellt. Der Inhalt der Prüfung bleibt erhalten, jede Umstellung kommt in den Bericht.
- Neue Tests:
  - `Buehne` Ton `hervor`
  - `Zeile` `aufgeklappt`
  - `/minis`: höchstens zwei Wochen unter „Danach“ plus „Alle weiteren Wochen“
  - „Vertretung gesucht“ nur mit eigener Möglichkeit
  - genau ein gefüllter Knopf in „Meine Wochen“, wenn eine Vertretung angezeigt wird
- E2E laufen mit dem echten Datum: für jeden Stichtag vom 13.10. bis 12.12. muss alles stimmen.
- Sichtung bei 390 und 1440 px mit vier Konten bzw. Zuständen: ein Kind mit laufender Woche, Eltern mit zwei Minis, Familie ohne Dienstwoche, die Startseite mit Dienst-Karte.

## 7. Nicht in D3

- Reiter „Plan“ und Katalog (D4)
- Leitungsseiten (D4)
- Fotos in Namensmarken (D5)
