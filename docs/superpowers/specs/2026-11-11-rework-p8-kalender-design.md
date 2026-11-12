# Rework 2.0, P8: Kalender

**Stand:** 11. November 2026 · **Grundlage:** Brief §8 und §7; Gesamt-Review [fable-review.md](../../design-rework-2.0/fable-review.md) Befund B6 und Paket P8. Keine neuen fachlichen Entscheidungen, darum ohne Fragerunde.

## 1. Ziel

Der Kalender bleibt, was er ist (Liste als Standard, Monatsansicht gleichwertig, Filter, Kinder-Auswahl, Abo-Hinweis). Er wird kompakter und führt besser:

1. **Terminzeile kompakt:** rund 60 px statt 110 px am Handy. Zeit links, Titel, darunter in einer Zeile Ort, Hinweis und die Marke (Kind und Gruppe). Die Zeile bleibt eine eigene Fläche mit dem Farbrand der Gruppe und wird überall verwendet (Kalender, Planen, Leitungsraum, Info-Seite für Eltern).
2. **Tage besser erkennbar:** „Heute“ und „Morgen“ stehen vor dem Datum. Am Handy klebt die Tagesüberschrift beim Scrollen unter der Kopfleiste.
3. **Monatsansicht beginnt im aktuellen Monat**, heute ist vorgewählt. Bisher begann sie fest im Oktober 2026, ohne gewählten Tag. Ein Knopf „Heute“ springt zurück.
4. **Monat und Tag nebeneinander** ab 1200 px, darunter untereinander.
5. **Höchstens vier Punkte je Tag**, danach „+2“.

## 2. Was gleich bleibt

- Welche Termine ein Konto sieht (`termineFuer`), der Filter der Leitung, „Meine Kinder“ bei der GL mit Eltern-Konto, die Kinder-Auswahl der Eltern.
- Gruppenfarben und ihre Erklärung („Farben ⓘ“), die Legende unter dem Monat.
- Abgesagte Termine bleiben sichtbar: durchgestrichen und mit der Marke „Abgesagt“, jetzt neben dem Titel statt in einer eigenen Zeile.
- Aktions-Termine verlinken zur Aktion.
- Der Abo-Hinweis (Testversion).
- Klassen `li.zeile`, `.gruppe-<id>`, `.marke` (Tests und andere Seiten hängen daran).

## 3. Terminzeile

| Breite | Aufbau |
|---|---|
| unter 640 px | Zwei Spalten: Zeit (52 px, Beginn fett, Ende klein darunter) und Inhalt. Inhalt: Zeile 1 Titel und ggf. „Abgesagt“; Zeile 2 Ort · Hinweis und dahinter die Marke, bricht bei Platzmangel um. |
| ab 640 px | Drei Spalten: Zeit, Inhalt (Titel, darunter Ort · Hinweis), rechts die Marke. |

Innenabstand `--abstand-2` oben und unten, `--abstand-3` seitlich. Ohne Ort und Hinweis entfällt die zweite Textzeile.

## 4. Kalenderseite

- **Tagesüberschrift:** `tagName(tag, heute)` liefert „Heute“, „Morgen“ oder nichts; angezeigt als „Heute · Mittwoch, 11. November“. Am Handy `position: sticky` unter der Kopfleiste (56 px plus sichere Zone) auf `--hintergrund`.
- **Monat:** Startmonat aus dem Stichtag (`demoStichtag`). Beim Wechsel in die Monatsansicht ist heute gewählt, wenn der gezeigte Monat der aktuelle ist. Blättern wählt keinen Tag ab, sondern lässt die Auswahl leer („Tippe auf einen Tag …“). „Heute“ erscheint, sobald ein anderer Monat gezeigt wird.
- **Punkte:** die ersten vier Termine als Punkt, der Rest als „+n“ (nur sichtbar, die Anzahl steht ohnehin im `aria-label`).
- **Ab 1200 px:** Raster links (höchstens 560 px), Termine des Tags rechts daneben.

## 5. Tests

- **Unit** (`kalender.spec.ts`): `tagName` (heute, morgen, sonst leer, Monats- und Jahreswechsel), `monatVon`.
- **Komponente:** Terminzeile (Marke steht in der Zeile, „Abgesagt“ neben dem Titel, ohne Ort keine leere Zeile, Farbrand bleibt); Kalenderseite (Monat beginnt im Monat des Stichtags, heute gewählt, „Heute“ nur in anderen Monaten, höchstens vier Punkte).
- **E2E:** bestehender Kalendertest ohne festen Oktober; Tagesüberschrift „Heute“ bzw. erster Tag; 390 px ohne seitliches Scrollen (besteht).

## 6. Regeln

Wie in allen Paketen: Deutsch, Klickziele 44 px, kein `transform` bei Hover oder Active, Icons nur aus `lib/icons.ts`, Testdaten relativ zum Stichtag, „wird protokolliert“ nirgends. `routes/leitung/+page.svelte` wird nicht angefasst (P7); die kompaktere Zeile wirkt dort von selbst.
