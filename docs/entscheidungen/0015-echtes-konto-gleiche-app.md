# 0015: Das echte Konto ist dieselbe App

Stand: 25.12.2026. Ergänzt 0014 und ersetzt dort die eigene, reduzierte Ansicht für echte Konten.

## Entscheidung

- Echte Konten sehen denselben Rahmen, dasselbe Menü und dieselben Seiten wie das Testkonto. Es gibt keine Sonderansicht.
- Der Bereich beginnt leer: keine erfundenen Personen, Termine, Aktionen oder Protokolleinträge und keine Hinweise auf Testdaten. Spiele, Gruppenstunden, Spielgeschichten, Rituale, Rezepte und der Abzeichen-Katalog sind von Anfang an da.
- Admin und Verantwortliche sehen von Anfang an alle Bereiche. Speichert der Server auf einer Seite noch nicht alles, steht oben die Marke „Speichert noch nicht“. Sie fällt weg, sobald der Bereich angeschlossen ist.
- Alle anderen Konten sehen nur Seiten, die für sie fertig sind. Wer was sieht, steht nur in `apps/web/src/lib/echt/wege.ts`. Menü, Werkzeuge und Rahmen fragen dort nach, damit kein Knopf ins Leere führt.
- Termine und Inhalte ohne Personen liegen im Raum `betrieb` und gehen über `/api/inhalte`. Schreiben und lesen dürfen sie vorerst nur Admin und Verantwortliche in einer starken Sitzung.
- Aktionen (seit 26.12.2026) liegen ebenfalls dort, je mit ihrem Kalendertermin. Wer angemeldet ist, steht nie in einer Aktion oder einem Termin: Anmeldungen bekommen eine eigene Tabelle, bis dahin sind sie für echte Konten gesperrt. Lagerprogramm und Organisation speichert der Server noch nicht.
- Kinder, Gruppen und Notfallkarten bleiben auf ihren eigenen Wegen (0010, 0011) und kommen nie als JSON in die Inhalte.
- Kann die App die Daten nicht laden, zeigt sie das mit „Noch einmal“. Sie öffnet nie einen bearbeitbaren Stand, den sie nicht speichern kann.

## Folgen

- Eine neue Sammlung für echte Konten braucht einen Eintrag in `BETRIEB_SAMMLUNGEN` in Web und API. Ein Test vergleicht beide Listen.
- Ein Browser-Test öffnet jede Seite mit einem echten Konto und sucht nach erfundenen Namen und Texten der Testversion.
- Kennungen neuer Einträge haben einen Zufallsteil (`kennung.ts`), damit zwei Geräte nie dieselbe vergeben.
