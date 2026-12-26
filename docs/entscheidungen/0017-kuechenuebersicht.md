# 0017: Küchenübersicht mit Allergien

Stand: 26.12.2026. Baut auf 0011 (Notfallkarten) und 0016 (Anmeldungen) auf.

## Entscheidung

- **Zuerst nur Zahlen, für alle festen Plätze.** Jede Leitung in einer starken Sitzung sieht, wie viele Kinder vegetarisch oder vegan essen und welche der 14 Allergene wie oft vorkommen. Sonst kocht jemand für 30 Kinder und kennt nur die Angaben der eigenen Gruppe. Die Warteliste zählt nicht mit, ihre Größe steht dabei.
- **Namen erst auf Knopfdruck** und nur von Kindern, die man leitet (0011). Kinder anderer Gruppen stehen nur als Zahl da, mit der Bitte, deren Leitung zu fragen. Jede dafür geöffnete Notfallkarte steht vorher im Protokoll. Wer nichts Besonderes braucht, wird nicht genannt.
- **Eine Lücke ist nie „keine Allergie“.** Kinder ohne Notfallkarte, ohne gültige Einwilligung (Testversion) oder mit unlesbarer Karte zählen als „ohne Angaben“ und stehen zuoberst. Freitext aus Hinweis und Medikamenten geht nicht an die Küche, sie erfährt aber, dass es ihn gibt.
- **Alles oder nichts.** Der Server entschlüsselt je Anfrage höchstens 19 Karten, damit die Rechenzeit reicht. Die App zählt die Seiten zusammen und zeigt nur ein vollständiges Ergebnis. Fehlt eine Seite oder passt die Summe nicht, steht ein Fehler da.
- **Keine freie Wahl des Ausschnitts:** nur Seitennummern, und keine letzte Seite unter 10 Karten, wenn es mehrere gibt. Sonst ließen sich aus Zahlen die Angaben einzelner Kinder ausrechnen. Bei sehr wenigen Angemeldeten bleibt das trotzdem möglich, das nehmen wir für die Küche in Kauf.
- **Einwilligung:** Die Familie stimmt auf der Notfallkarte beiden Zwecken zu, Notfall und Essen bei Aktionen. Der Server nimmt nur diesen neuen Wert an. Karten mit der früheren Fassung gab es im Echtbetrieb keine.

## Folgen

- Testversion und echte Konten zeigen dieselbe Karte und denselben Dialog (`lib/components/kueche`), gerechnet wird in `lib/kueche.ts`. Auch die Testversion zählt die Warteliste nicht mehr mit.
- Gesundheitsdaten echter Kinder kommen nie in den Demo-Zustand. Die Namen verwirft die Seite beim Schließen des Dialogs.
- Der Essensplan im Lager arbeitet bis zum Anschluss der Lagerplanung nur mit den Testdaten.
- Offen für die Pfarre: ob ein Haken für beide Zwecke genügt (Prüfliste in [datenschutz.md](../datenschutz.md)).
