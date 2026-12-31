# 0033: Aktionstag, „Neu in der App“, Schnellzugriffe

Stand: 31.12.2026.

## Karte „Heute“

- Steht vom ersten bis zum letzten Tag einer Aktion ganz oben auf ihrer Seite und verschwindet mit dem Ende von selbst. Keine eigene Seite, nichts zu pflegen.
- Sie rechnet alles aus Beginn, Ende und Ablauf. „Seit … / Danach um …“ gibt es nur, wenn die Aktion einen Tag dauert und **jeder** Punkt im Ablauf eine Uhrzeit in der richtigen Reihenfolge hat. Sonst zeigt sie Ort und Zeiten, statt zu raten.
- Familien sehen vor dem Beginn, was mitkommt. Die Leitung kommt zur Anmeldeliste und zu den Notfallkarten.
- **Notfalldaten stehen nie auf der Karte.** Man öffnet sie wie sonst einzeln, und das steht im Protokoll.

## „Neu in der App“

- Feste Liste in `lib/neuInDerApp.ts`. Wer etwas Spürbares ausliefert, trägt es dort mit Datum ein (`fuer`: alle, Familien oder Leitung). Ohne neuen Eintrag bleibt es still, nach einem Jahr fällt ein Eintrag weg.
- Nach dem Update kommt einmal ein kleiner Hinweis, nie ein Dialog von selbst. Die Liste bleibt unter Einstellungen → App und Gerät.
- Beim ersten Start am Gerät gilt alles als gesehen.
- Nicht „Neuigkeiten“ nennen, so heißen die Infos der Leitung.

## Schnellzugriffe

- Freiwillig, am Anfang aus, höchstens vier, nur an diesem Gerät gespeichert.
- Im Leitungsraum ersetzen sie die vier festen Werkzeuge, bei Familien kommt eine Reihe auf die Startseite.
- Gespeichert sind nur Kennungen. Bei jedem Anzeigen gelten die aktuellen Rechte: Was man nicht öffnen darf, fällt weg, und bleibt nichts übrig, gilt der Standard.
