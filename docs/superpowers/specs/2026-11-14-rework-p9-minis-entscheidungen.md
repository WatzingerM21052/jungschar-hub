# Rework 2.0, P9: Minis nach Dienstwochen – Entscheidungen der Fragerunde

**Stand:** 14. November 2026 · **Grundlage:** Brief §12, Entscheidung E5 (audit.md §9), Gesamt-Review [fable-review.md](../../design-rework-2.0/fable-review.md) Paket P9 und Frage F5. **Noch kein Code.** Diese Datei hält die Antworten des Projektinitiators fest; die Spezifikation für P9a (Modell und Ansicht) und P9b (Generator) baut darauf auf.

## 1. Entscheidungen (13./14.11.2026)

| Nr. | Frage | Entscheidung |
|---|---|---|
| E-P9-1 | Stehen bei einer Dienstwoche die Gottesdienste? | **Ja, als Liste zur Woche:** Unter jeder Dienstwoche stehen die Gottesdienste dieser Woche mit Tag und Uhrzeit (aus dem Kalender), ohne liturgische Aufgaben. |
| E-P9-2 | Wie läuft ein Tausch? | **Wie bisher mit Bestätigung, aber je Gottesdienst:** Eingeteilt wird für die ganze Woche. „Ich kann nicht“ meldet man **für einzelne Gottesdienste der Woche** (an einem Tag kann man, am anderen nicht). Das steht unter „Noch ohne Vertretung“; ein anderer Mini übernimmt diesen Gottesdienst, dann „Warten auf Bestätigung“, bis die Minis-Verantwortlichen bestätigen. Erst dann ändert sich der Plan. Kein Wochentausch gegen eigene Woche, keine Übernahme ohne Bestätigung. |
| E-P9-3 | Woher weiß die App, wer Obermini ist und wer Geschwister sind? | **Merkmal und Familienkonto:** „Obermini“ ist ein Merkmal, das die Minis-Verantwortlichen setzen und entfernen. Geschwister erkennt die App am gemeinsamen Familienkonto; Minis ohne Konto verbindet die Leitung von Hand. |
| E-P9-4 | Was gilt, wenn sich die Regeln nicht alle erfüllen lassen? | **Hinweis, die Leitung entscheidet:** Der Vorschlag markiert die Woche klar („kein Obermini“, „nur 4 Minis“ …), die Minis-Verantwortlichen stellen von Hand um oder veröffentlichen trotzdem. Geschwister werden nie stillschweigend getrennt. **Zahlen:** je Woche **mindestens 5** Minis, mehr, wenn es die Gesamtzahl zulässt, gleichmäßig verteilt. **Oberminis sind in den 5 enthalten**, je Woche mindestens einer, bestenfalls ein bis zwei; gibt es mehr Oberminis, dürfen es mehr sein, ebenfalls gleichmäßig verteilt. |
| E-P9-5 | Wie erfährt der Generator von Verhinderungen? | **Familien tragen Zeiträume ein, jederzeit:** Minis bzw. Eltern tragen Zeiträume ein, in denen sie nicht können (von–bis, ohne Grund); die Minis-Verantwortlichen können das für jeden Mini ebenfalls. Der Generator teilt in diesen Wochen nicht ein. **Trifft ein neuer Zeitraum einen schon veröffentlichten Dienst, entsteht automatisch die Meldung „braucht Ersatz“** für die betroffenen Gottesdienste (wie „Ich kann nicht“). |

**Zusatz des Projektinitiators:** Alles soll professionell wirken: gutes Design, klare Struktur, Dialoge und Bestätigungsdialoge an den richtigen Stellen.

## 2. Was daraus für die Umsetzung folgt

- **Modell (P9a):** `Dienstwoche { id, beginn (Sonntag, ISO), minis: Kind-IDs, veroeffentlicht }`. Die Gottesdienste einer Woche kommen aus den Kalenderterminen (Sonntag bis Samstag). **Kind-IDs statt Vornamen** (Restrisiko aus P0, audit.md §3.1).
- **Vertretung je Gottesdienst:** `Vertretung { dienstwocheId, terminId, von, uebernimmt?, bestaetigt }` ersetzt die heutige `Tauschanfrage` mit Dienstrolle. Die Rollenprüfungen aus P0/P0b bleiben und bekommen Negativtests für das neue Modell.
- **Seite „Minis“:** „Meine Dienstwochen“ (mit den Gottesdiensten und „Ich kann nicht“ je Gottesdienst), „Alle Wochen“ (alle veröffentlichten bleiben sichtbar), „Vertretung“ mit „Noch ohne Vertretung“ und „Warten auf Bestätigung“, dazu „Wann ich nicht kann“ (Zeiträume).
- **Leitung (P9b):** Vorschlag für rund 13 Wochen nach E-P9-4 mit Hinweisen je Woche, von Hand umstellen, veröffentlichen mit Bestätigungsdialog. Veröffentlichte Wochen werden nie still verändert; Ergänzungen am Ende sind nachvollziehbar (Brief §12.2).
- **Betroffene Stellen:** `lib/demo/minis.ts`, `lib/demo/minisAktionen.svelte.ts`, `lib/aufgaben.ts` (`dienstAufgaben`, `naechsterDienst`), `lib/meldungen.ts`-Aufrufer, `routes/minis`, `routes/leitung/minis`, `routes/aktivitaeten`, Startseite (Karte „Nächstes Erlebnis“, Kachel Minis), Leitungsraum (freie Dienste, wartende Tausche), `lib/wortschatz.ts`, alle Minis-Tests.

## 3. Noch offen (vor P9b klären)

- Wie lange vor einem Gottesdienst darf man „Ich kann nicht“ noch melden, und was passiert danach (nur noch direkt bei der Leitung)?
- Dürfen Minis eine Vertretung selbst übernehmen, oder bei Kindern nur die Eltern (heute: beide)?
- Was heißt „gleichmäßig“ genau, wenn die Gesamtzahl nicht aufgeht (z. B. 23 Minis auf Wochen zu 5 und 6)? Vorschlag: Wochen zu 5, die übrigen der Reihe nach als sechste Person.
- Zählt eine übernommene Vertretung für die Fairness des nächsten Vorschlags?
