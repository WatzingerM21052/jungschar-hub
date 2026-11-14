# Rework 2.0, P9: Minis nach Dienstwochen – Entscheidungen der Fragerunde

**Stand:** 14. November 2026 · **Grundlage:** Brief §12, Entscheidung E5 (audit.md §9), Gesamt-Review [fable-review.md](../../design-rework-2.0/fable-review.md) Paket P9 und Frage F5. **Stand der Umsetzung:** Die reine Logik steht und ist getestet (`apps/web/src/lib/minis/dienstwochen.ts`, 19 Tests). **Die Oberfläche und der Umbau der Testdaten fehlen noch** (§4). Diese Datei hält die Antworten des Projektinitiators fest.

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

## 3. Restfragen, beantwortet am 14.11.2026

| Nr. | Frage | Entscheidung |
|---|---|---|
| E-P9-6 | Bis wann darf man „Ich kann nicht“ selbst melden? | **Bis zum Beginn des Gottesdienstes.** Bei weniger als 24 Stunden steht der Hinweis, zusätzlich direkt die Minis-Verantwortlichen zu verständigen. |
| E-P9-7 | Wer darf eine Vertretung übernehmen? | **Minis und Eltern wie heute** (Jugendliche und Mitglieder für sich, Eltern für ihre Mini-Kinder), **und die Minis-Verantwortlichen tragen von Hand jemanden ein**, wenn es mündlich oder am Telefon geklärt wurde. |
| E-P9-8 | Wie verteilt der Vorschlag, wenn die Gesamtzahl nicht aufgeht? | **Wochen zu 5, der Rest der Reihe nach als Sechste.** Geschwister bleiben zusammen, auch wenn eine Woche dadurch größer wird. |
| E-P9-9 | Zählt eine übernommene Vertretung für den nächsten Vorschlag? | **Nein, es zählen nur Dienstwochen.** Die Verantwortlichen gleichen von Hand aus. |

## 4. Der bisherige Papierplan (Foto des Projektinitiators, 14.11.2026)

Das Foto „Mini-Plan Oktober bis Dezember 2026“ wurde angesehen, hier beschrieben und danach gelöscht. **Es enthielt echte Namen; sie stehen bewusst nicht in dieser Datei.**

**Was der Plan zeigt:**

- Eine Tabelle über ein Quartal (13 Wochen, bis in den Jänner), links der Zeitraum „11.10. – 17.10.2026“, rechts die Namen. Die Wochen laufen von Sonntag bis Samstag, wie in E5.
- **Drei feste Teams, die sich reihum abwechseln:** je vier Minis und dahinter mit „+“ ein fünftes Kind. Jedes Team ist also jede dritte Woche dran.
- **„Minis in Vorbereitung“:** Das Kind hinter dem „+“ ist neu und läuft schon mit, „damit es sich mit dem Dienst vertraut machen kann“. Der Plan nennt die drei Neuen unter der Tabelle mit vollem Namen.
- **Feiertage stehen rot in der Woche,** mit eigenem Datum (Allerheiligen, Allerseelen, Maria Empfängnis): zusätzliche Gottesdienste, zu denen das Team der Woche kommt.
- **Eine Woche für alle:** Die Weihnachtswoche trägt statt Namen „Wir bitten ALLE Minis zu ministrieren“, darunter Heiliger Abend, Christtag und Stefanitag.
- Gleiche Vornamen werden mit dem Anfangsbuchstaben des Nachnamens unterschieden (wie `anzeigeNamen` in der App).

**Was daraus in die Umsetzung einfließt:**

- **Feste Teams je Plan und Minis in Vorbereitung** sind in der Logik umgesetzt (E-P9-10, E-P9-11).
- **Wochen für alle** gibt es jetzt im Modell (`Dienstwoche.alle`, im Vorschlag über `alleWochen`): keine Einteilung, kein Hinweis, zählt für niemanden als Einsatz.
- **Feiertage in der Woche** deckt E-P9-1 ab (Gottesdienste zur Woche); in der Ansicht sollen Feiertage wie am Papier hervorgehoben sein.
- **Ansicht „Alle Wochen“ als Tabelle** wie am Papier (Zeitraum links, Namen rechts), dazu druckbar bzw. als PDF für den Schaukasten.

**Dazu entschieden am 14.11.2026:**

| Nr. | Frage | Entscheidung |
|---|---|---|
| E-P9-10 | Feste Teams oder freie Verteilung? | **Feste Teams je Plan:** Ein Plan läuft zwei bis drei Monate, in dieser Zeit bleiben die Teams gleich und wechseln sich Woche für Woche ab. **Mit jedem neuen Plan werden die Teams neu gebildet**, gerecht nach den bisherigen Dienstwochen. So viele Teams, dass jedes mindestens 5 hat; der Rest kommt der Reihe nach als Sechste dazu (`teamsBilden`). |
| E-P9-11 | „Minis in Vorbereitung“? | **Eigenes Merkmal, nicht in den 5 enthalten.** Sie laufen zusätzlich mit, um die Einteilung kennenzulernen. Haben sie Geschwister bei den Minis, kommen sie in deren Team, sonst reihum in ein Team (`Mini.inVorbereitung`). |

## 5. Was noch fehlt

- **P9a Modell und Ansicht:** Testdaten auf Dienstwochen und Kind-IDs umstellen (`lib/demo/minis.ts`, `minisAktionen.svelte.ts`), Seite „Minis“ (Meine Dienstwochen mit „Ich kann nicht“ je Gottesdienst, Alle Wochen, Vertretung, Wann ich nicht kann), alle Aufrufer (Startseite, Aktivitäten, Leitungsraum, Glocke, Aufgaben) und die Minis-Tests. Bestätigungsdialoge an allen verbindlichen Stellen.
- **P9b Generator-Oberfläche:** Vorschlag ansehen, Hinweise je Woche, von Hand umstellen, veröffentlichen mit Rückfrage; Obermini-Merkmal und Geschwister-Verbindung pflegen; Vertretung von Hand eintragen.
