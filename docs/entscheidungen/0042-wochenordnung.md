# 0042: Gottesdienste aus der Wochenordnung

Stand: 1.1.2027. Baut auf [0020](0020-minis-dienstplan.md) auf.

## Entscheidung

- **Der Server reicht nur durch, gelesen wird am Gerät.** Er holt die öffentliche Seite der Pfarre (`WOCHENORDNUNG` in `wrangler.toml`) und die zwei neuesten PDFs. Den Text liest die App mit dem PDF-Leser, den sie für Rezepte schon hat. Im Gratis-Tarif hätte der Server dafür nur 10 ms.
- **Keine Namen.** Messintentionen und Leitung werden nie übernommen und kommen nicht an unseren Server zurück. Gespeichert sind nur Tag, Uhrzeit, Art und Ort.
- **Nichts ohne Haken.** Messen sind vorausgewählt, Rosenkranz, Anbetung und Musik nicht. Was schon im Kalender steht, ist als eingetragen zu sehen. Eine andere Uhrzeit verschiebt den bestehenden Gottesdienst, so bleiben Einteilung und Vertretungen daran hängen. Bei „Kein Gottesdienst“ weist die App nur hin.
- **Lieber nichts als etwas Falsches.** Passen Kopfzeile, Datum und Wochentag nicht zusammen, gilt das ganze Blatt als nicht erkannt. Dann lässt sich ein PDF von Hand wählen.
- **Ein neues Blatt** meldet sich im Minis-Plan unter „Demnächst“, einmal je Gerät. Einen nächtlichen Abruf gibt es nicht.
- **Nur, wer den Minis-Plan führt,** in starker Sitzung. Der Server holt nur Adressen, die gerade auf der Liste der Pfarre stehen, und merkt sich die Antworten eine Zeit lang, um deren Server zu schonen.
- **Minis-Verantwortliche ohne Kalender** speichern über einen eigenen Weg. Er legt nur Gottesdienste an oder ändert ihre Uhrzeit.

## Grenzen

- Der Leser kennt den Aufbau der Blätter vom Dezember 2026 und Jänner 2027. Ändert ihn die Pfarre stark, braucht `wochenordnung.ts` eine Anpassung.
- Die Tests verwenden erfundene Namen, ein echtes Blatt liegt nicht im Repository.
