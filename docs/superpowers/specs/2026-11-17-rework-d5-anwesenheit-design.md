# D5 Anwesenheit – Spezifikation

**Stand:** 17. November 2026

**Grundlage:**
- [Designbild](../../design-rework-2.0/designbild.md) §5.4 und §9.3 (Foto, wenn erlaubt)
- Bausteine aus D1 (`Namensmarke` mit `foto`, `Zeile`, `Leer`)
- Entscheidung des Projektinitiators vom 17.11.: **neue, eigene Einwilligung „Foto zum Erkennen“**

**Vorlage:** Fläche „Anwesenheit (Handy)“ der Entwurfsfläche (Pfad im Plan)

D5 ersetzt die Kinderliste beim Abhaken der Anwesenheit (`lib/components/leitung/Anwesenheit.svelte`, Einsatz in `/leitung/gruppe` und bei Aktionen) durch das Auswahlraster. Dazu kommt die neue Einwilligung samt Foto im Stammblatt. Die Reiter der Gruppenseite bekommen am Handy einen sichtbaren Hinweis, dass man wischen kann.

## 1. Einwilligung „Foto zum Erkennen“

**Zweck:** Ein Foto des Kindes, nur damit die Gruppenleitung es beim Abhaken erkennt. Es ist keine Veröffentlichung und hat nichts mit den Foto-Punkten F1–F7 zu tun.

- **Wo:** im Stammblatt der Familie (`FamilienStammblatt`, Abschnitt „Einwilligungen und Rechte“), als eigene Karte unter den Foto-Punkten:
  - Titel: „Foto zum Erkennen“
  - Satz: „Ein Foto, damit die Gruppenleitung {Vorname} beim Abhaken erkennt. Nur die Gruppenleitung sieht es, nur in der App. Ihr könnt es jederzeit löschen.“
- **Ablauf:**
  1. Schalter für die Einwilligung (aus als Standard).
  2. Erst danach lässt sich ein Foto wählen (`<input type="file" accept="image/*">`).
  3. Das Foto wird im Browser **verkleinert und quadratisch zugeschnitten** (höchstens 256 × 256, JPEG, Canvas) und im Demo-Zustand gespeichert. Metadaten (EXIF) fallen dabei weg.
  4. Danach sieht man eine Vorschau mit „Foto ändern“ und „Foto löschen“.
- **Widerruf:** Wird der Schalter ausgeschaltet, wird das Foto **sofort gelöscht**, nach einer Rückfrage (`Bestaetigung`: „Einwilligung zurückziehen? Das Foto wird gelöscht.“).
- **Wer entscheidet:** wie bei den übrigen Foto-Einwilligungen (`lib/verwaltung/fotos.ts`, Prüfliste V3 und V4).
  - Unter 14 entscheiden die Eltern.
  - Von 14 bis 17 braucht es die Zustimmung des Jugendlichen **und** eines Elternteils. Es gilt nur, was beide eingeschaltet haben; jede Seite kann allein widerrufen.
  - Ab 18 entscheidet das Mitglied allein.
  - Die vorhandenen Helfer werden wiederverwendet bzw. analog gebaut, nicht neu erfunden.
- **Sichtbar** ist das Foto nur, wenn die wirksame Einwilligung gilt **und** ein Foto da ist, und nur für:
  - die Familie selbst (Vorschau im Stammblatt)
  - die Gruppenleitung der Gruppe des Kindes, beim Abhaken und in der Kinderliste der Gruppe

  **Nicht** sichtbar ist es in der Galerie, bei den Minis, für andere Familien, in Druckansichten oder in der Verwaltung. Eine reine Funktion `erkennungsFoto(kind, betrachter)` entscheidet das zentral und ist getestet.
- **Papier-Weg:** Wie bei den anderen Einwilligungen kann die Leitung „liegt auf Papier vor“ vermerken, nur wenn es das Muster bei den Foto-Punkten schon gibt. Hochladen darf die Leitung das Foto **nicht**; das Foto kommt nur von der Familie.
- **Prüfliste:** Punkt „F5 Foto in der Anwesenheitsliste“ in `docs/datenschutz-pruefliste.md` wird auf den umgesetzten Stand gebracht: eigene Einwilligung, Wer entscheidet, Speicherung verkleinert, Löschen beim Widerruf. Die Frage an den Referenten bleibt stehen, dazu die Speicherdauer (bis Widerruf oder Austritt).

## 2. Auswahlraster (Designbild §5.4)

`Anwesenheit.svelte` bleibt die Komponente. Logik und Speichern bleiben gleich: Antippen speichert sofort, `alleAnwesend`/`alleAbwesend` mit Rückgängig wie bisher. Es gibt **keinen** Knopf „Speichern“, weil sofort gespeichert wird.

| Teil | Festlegung |
|---|---|
| **Zähler oben** | „5 von 32 da“ mit Balken (`Fortschritt` oder gleichwertig). Daneben zwei Knöpfe: „Alle da“ (Umriss) und „Zurücksetzen“ (Text). Sie entsprechen dem heutigen „Alle auswählen“ bzw. „Alle abwählen“ und behalten Rückgängig und Trefferlogik bei aktiver Suche. |
| **Suche und Filter** | Suchfeld wie heute ab 12 Kindern. Darunter drei Pillen mit Zahl: Alle, Da, Nicht da (`FilterChips` o. ä.), immer sichtbar ab 6 Kindern. |
| **Kacheln statt Zeilen** | Drei Spalten am Handy, ab 600 px Containerbreite sechs, ab 960 px acht. |
| **Inhalt einer Kachel** | `Namensmarke` (40 px) mit Foto, wenn `erkennungsFoto` eines liefert, sonst Anfangsbuchstabe. Darunter der Vorname (bei gleichen Vornamen die Unterscheidung aus `anzeigeNamen`) und der Status als Wort: „da“ bzw. „nicht da“. |
| **Kachel als Schalter** | `button` mit `aria-pressed`. Zustand „da“: grüne Fläche (`--erfolg-flaeche`), Rand und Haken-Icon. Farbe, Zeichen und Wort sagen dasselbe. Mindestens 44 px hoch, kein `transform`. |
| **Allergie-Marke** | Steht heute eine bei einem Kind in der Liste (P10, #109), bleibt sie in der Kachel sichtbar, als kleines Icon mit Namen für Vorleser. |
| **Zwölf auf einmal** | Darunter „12 weitere anzeigen (noch 20)“. Bei Suche oder aktivem Filter sieht man alle Treffer. |
| **Buchstabenleiste** | Ab 40 Kindern A–Z über dem Raster. Ein Tipp springt zum ersten Kind mit dem Buchstaben und zeigt bei Bedarf alle an. Buchstaben ohne Kind sind deaktiviert. |
| **Leiste unten** | Bleibt beim Scrollen stehen (`position: sticky; bottom`, über der Handy-Navigation): „5 da · 27 nicht da“ und der Stand „Gespeichert“ mit Haken. Sie ist **keine** Live-Region, die Rückmeldung läuft wie bisher über `melden()`. |
| **Leer** | Kinderlose Gruppe bzw. kein Termin: `Leer` wie heute, Bild nach §9-Regel (z. B. `kalender-leer` bei keinem Termin). |

- Die Terminauswahl oben (welche Gruppenstunde) bleibt, wie sie ist.
- Gesperrte Rechte (`NichtFreigeschaltet`) bleiben, wie sie sind.
- Bei Aktionen gilt dasselbe Raster. Die Kinder kommen aus der Aktion, Fotos nur für Kinder der eigenen Gruppe (die Funktion entscheidet).

## 3. Reiter der Gruppenseite am Handy

- Offener Vorschlag aus der Sichtung: Die Reiter von `/leitung/gruppe` laufen am Handy aus dem Bild, „Aufnehmen“ sieht man erst nach dem Wischen.
- Lösung: Die Reiter bleiben eine waagrecht scrollbare Pillenreihe, bekommen aber einen **Verlauf am Rand** (Maske), solange es rechts bzw. links mehr gibt. Der gewählte Reiter wird beim Laden in den sichtbaren Bereich gescrollt.
- Kein Pfeil-Knopf, keine zweite Zeile.

## 4. Tests

- `erkennungsFoto`:
  - alle Altersstufen und Seiten (Eltern, Jugendliche, beide)
  - Widerruf
  - Betrachter: eigene Gruppenleitung, fremde Leitung, andere Familie, Minis-Verantwortliche
- Stammblatt:
  - Schalter aus → kein Datei-Feld
  - Foto wählen → Vorschau
  - Widerruf mit Rückfrage löscht
  - 14–17 nur mit beiden
- Verkleinern als reine Funktion, soweit testbar (Maße).
- Raster:
  - Zähler
  - Filter-Pillen mit Zahlen
  - 12 + „weitere anzeigen“
  - Suche zeigt alle Treffer
  - Kachel `aria-pressed` wechselt und speichert
  - „Alle da“ und „Zurücksetzen“ mit Rückgängig
  - A–Z ab 40 Kindern (Testdaten im Test selbst anlegen)
  - Foto nur bei wirksamer Einwilligung
- Bestehende Tests zu Anwesenheit (P12a), Gruppe und Stammblatt laufen grün. Erwartungen an die alte Liste werden umgestellt, ohne Prüfinhalt zu verlieren; jede Umstellung steht im Bericht.
- E2E mit dem echten Datum.
- Ein E2E-Ablauf: Eltern laden ein Foto hoch (Testbild, im Test erzeugt), die Leitung sieht es beim Abhaken, die Eltern widerrufen, die Leitung sieht den Anfangsbuchstaben.
- Sichtung bei 390 und 1440 px:
  - Gruppe mit vielen Kindern
  - mit Foto
  - Filter „Nicht da“
  - Reiter am Handy
  - Stammblatt-Karte „Foto zum Erkennen“

## 5. Nicht in D5

- Kein echtes Speichern auf einem Server (Backend #38). Fotos leben im Demo-Zustand wie alle Daten.
- Keine Gesichtserkennung, keine Fotos aus der Galerie übernehmen.
