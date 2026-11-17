# D4 Minis für die Leitung – Spezifikation

**Stand:** 17. November 2026 · **Grundlage:** [Designbild](../../design-rework-2.0/designbild.md) §3, §6.2, §9 (Regel: Bilder zeigen die Lage selbst), Bausteine D1, Bilder D2/D3 · **Vorlage:** Fläche „Minis-Dienstplan (PC)“ der Entwurfsfläche (Pfad im Plan)

D4 baut `/leitung/minis` um, vor allem den ersten Reiter. Er wird zur Übersicht „Heute“, die zuerst sagt, was zu tun ist. Logik, Rückfragen und Aktionen bleiben unverändert. „Neuer Plan“ und „Minis“ behalten ihren Inhalt. Der Katalog bekommt die Datumsmarken.

## 1. Kopf

- Der Titel bleibt wie heute. Neu ist der Satz unter dem Titel, der die Lage zusammenfasst und aus den vorhandenen Daten abgeleitet wird:
  - „Zwei Dinge warten auf euch.“ bzw. „Eine Sache wartet auf euch.“, wenn es offene Punkte gibt
  - „Alles erledigt.“, wenn es keine gibt
  - Dahinter steht, falls ein Plan veröffentlicht ist, „Der Plan reicht bis 6. Jänner.“ (Ende der letzten veröffentlichten Woche)
  - Die Zahlwörter „eine“, „zwei“ … „zwölf“ werden ausgeschrieben, darüber stehen Ziffern.
- Die Reiter sind **Heute · Plan · Neuer Plan · Minis**. „Vertretungen“ wird zu „Heute“. Die Zahl offener Punkte steht im Reiter-Text, wie heute bei „Vertretung (n)“.
- Ab 600 px steht wie auf `/minis` das Kopfband Kirchweg über dem Seitenkopf.

## 2. Reiter „Heute“ (Designbild §6.2)

- Ab 960 px Breite hat der Reiter zwei Spalten: links die Arbeit (zwei Drittel), rechts die Bühne und den Überblick (ein Drittel, `position: sticky` oben, wie im Leitungsraum P7).
- Am Handy steht alles in einer Spalte in dieser Reihenfolge: Bühne, Bitte erledigen, Die nächsten Wochen, Auf einen Blick.

### 2.1 Bühne „Diese Woche“ (rechts)

| Teil | Inhalt |
|---|---|
| Überzeile | Icon `calendar-clock` und „Diese Woche“ |
| Titel | der Zeitraum lang |
| Text | „2 Gottesdienste · 5 Minis“, bei einer Woche für alle „Woche für alle“ |
| Bild | `kalender-dran` |
| Darunter | Namensmarken der Minis dieser Woche, wie sie der Plan hat (Vertretungen eingerechnet, wie im Reiter Plan) |

- **Ohne veröffentlichten Plan für diese Woche:** Leerzustand mit `kalender-leer`, Text „Für diese Woche gibt es noch keinen Plan.“ und einer Aktion, die zu „Neuer Plan“ wechselt.

### 2.2 „Bitte erledigen“ (links)

- Überzeile „Bitte erledigen · n“. Darunter eine Karte, in der jede Sache eine Zeile ist.
- **Inhalt:** die bisherigen zwei Listen „Warten auf Bestätigung“ und „Noch ohne Vertretung“, nach Datum des Gottesdienstes sortiert.
- **Aufbau jeder Zeile:**
  - vorne die Datumsmarke mit dem Ton der Kirchenjahreszeit
  - Titel: „Hannah übernimmt für Elias“ bzw. „Hannah kann nicht“
  - Text: „13. Dez. · 9:30 · Titel des Gottesdienstes“
  - darunter der Status-Chip mit Icon und Wort: „wartet auf Bestätigung“ (gelb) bzw. „noch ohne Vertretung“ (rot)
  - hinten die Knöpfe wie heute: „Bestätigen“ und „Ablehnen“ bzw. „Jemanden eintragen“
- **Knöpfe:** Nur „Bestätigen“ ist gefüllt, alle anderen haben einen Umriss.
  - Stehen mehrere „Bestätigen“ untereinander, bleibt die Regel trotzdem so. Jede Zeile hat genau einen gefüllten Knopf, und es ist die erwartete Hauptaktion. Diese Ausnahme von „ein gefüllter Knopf je Ansicht“ wird im Code kommentiert.
- **Handy:** Am Handy stehen die Knöpfe unter dem Text. Der Grund: lange Status bei 390 px, wie in D3.
- **Feiertage** behalten ihre Kennzeichnung.
- **Leer:** Gibt es nichts zu tun, steht dort `Leer` mit `kalender-erledigt` und dem Text „Alles erledigt“ bzw. „Gerade wartet nichts auf euch.“

### 2.3 „Die nächsten Wochen“ (links)

- Überzeile „Die nächsten Wochen“. Darunter eine Karte mit den nächsten **drei** veröffentlichten Wochen ab der kommenden Woche. Diese Woche selbst steht schon in der Bühne.
- **Aufbau jeder Zeile:**
  - vorne die Datumsmarke als Zeitraum mit dem Ton der Zeit (`zeitDerWoche`)
  - Titel: der Zeitraum
  - Text: die Vornamen der eingeteilten Minis, mit Beistrichen. Das ist hier bewusst eine Zeile Text statt Namensmarken, damit die Zeile kompakt bleibt.
  - hinten der Status-Chip
- **Status-Chip:**
  - „vollständig“ (grün, Haken), wenn es in der Woche keine Abmeldung ohne Vertretung gibt
  - „1 Mini fehlt“ bzw. „n Minis fehlen“ (gelb), sonst
  - Gezählt werden nur Abmeldungen ohne Vertretung, keine neue Regel. Bei einer Woche für alle steht stattdessen „Woche für alle“ (neutral).
- **Klick:** Die Zeile klappt auf (`Zeile aufgeklappt`) und zeigt die Gottesdienste der Woche mit Datumsmarke und Namen.
- Darunter folgt der Link „Ganzen Plan ansehen“, der in den Reiter „Plan“ wechselt.
- **Ohne veröffentlichte Wochen:** Leerzustand `kalender-leer` mit dem Hinweis auf „Neuer Plan“.

### 2.4 „Auf einen Blick“ (rechts)

- Eine Karte mit drei Zahlen in Kacheln:
  - **Minis:** aktiv, ohne „in Vorbereitung“. Die Zahl derer in Vorbereitung steht klein darunter, falls es welche gibt.
  - **Teams:** Anzahl der Teams im aktuellen Plan.
  - **Wochen geplant:** veröffentlichte Wochen ab heute.
- Darunter der Knopf „Plan drucken“ (Umriss). Er öffnet die vorhandene Druckansicht der aktuellen Ausgabe, wie im Reiter „Plan“.

## 3. Katalog angleichen (Reiter „Plan“, auch auf `/minis`)

- `WochenZeile` zeigt vorne die Datumsmarke als Zeitraum mit dem Ton der Zeit, statt des bisherigen Datumstexts.
  - Der Strich links bleibt: Er zeigt geteilte Wochen, z. B. „Advent → Weihnachtszeit“.
  - Bleibt der Strich zusammen mit der Marke doppelt, darf er entfallen, solange geteilte Wochen weiter erkennbar bleiben (zwei Töne bzw. Zeitname als Text). Der Umsetzer entscheidet nach Bild und nennt die Wahl im Bericht.
- Abstände in Regal und Kompakt nach Designbild §2: 8 in der Zeile, 16 in der Karte, 24 zwischen Karten.
- Titelblätter, Motive und Legende bleiben. Ändert sich durch die Marke etwas an der Legende, wird sie angepasst.

## 4. Unverändert

- Die Reiter „Neuer Plan“ und „Minis“, inhaltlich und gestalterisch. Sie folgen in D6.
- Alle Dialoge (Eintragen, Titel und Gruß, Rückfragen), Glocken-Meldungen, Druckansicht und Rechte (`darfMinisFuehren`).

## 5. Tests

- Bestehende Komponententests und E2E zu `/leitung/minis`, zum Katalog (`/minis` und Leitung) und zur Druckansicht laufen grün.
- Wo Erwartungen an „Vertretungen“ bzw. den alten Überschriften hängen, werden sie auf „Heute“ und die neue Struktur umgestellt, ohne Prüfinhalt zu verlieren. Jede Umstellung steht im Bericht.
- Neue Tests:
  - Der Satz im Kopf (offen, erledigt, Plan-Ende)
  - Sortierung und Inhalt von „Bitte erledigen“
  - Der Status „vollständig“ bzw. „n Minis fehlen“
  - Die Bühne ohne Plan
  - Die Zahlen „Auf einen Blick“
  - `WochenZeile` mit Datumsmarke
- E2E laufen mit dem echten Datum. Für jeden Stichtag vom 13.10. bis 12.12. muss alles stimmen.
- **Sichtung** bei 390 und 1440 px:
  - Leitung mit offenen Punkten
  - Leitung ohne offene Punkte
  - Katalog Regal und Kompakt auf `/minis` und `/leitung/minis`
