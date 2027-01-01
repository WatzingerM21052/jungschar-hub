# 0018: Anwesenheit, Abzeichen und Abenteuer-Pass

Stand: 26.12.2026. Baut auf 0011 (Rechte je Kind) und 0015 (gleiche App) auf.

## Entscheidung

- **Eigene Tabellen, nie im Demo-Zustand.** Wer da war und wer welches Abzeichen hat, liegt am Server bei den Kindern und verschwindet mit ihnen. Termine und Abzeichen-Katalog bleiben Inhalte (0015).
- **Eintragen darf, wer die Gruppe leitet** (starke Sitzung), dazu Admin und Verantwortliche. Familien sehen die Abzeichen ihrer Kinder im Abenteuer-Pass, die Anwesenheit nicht.
- **„Niemand da“ ist nicht „noch offen“.** Dass eine Stunde eingetragen ist, wird eigens gespeichert. Eintragen geht nur für heutige und vergangene Stunden, die nicht abgesagt sind.
- **Ziel statt Umschalten.** Die App schickt „da“ oder „nicht da“ für eine Liste von Kindern, höchstens 150 je Anfrage. Der Server antwortet, bei wem sich etwas geändert hat, und „Rückgängig“ betrifft nur diese Kinder. Haken sieht man sofort, geschickt wird immer nur eine Anfrage. Klappt sie nicht, lädt die Ansicht den Stand neu und sagt es.
- **Protokoll:** Jedes Vergeben und Abnehmen eines Abzeichens steht mit Konto und Zeitpunkt darin. Einzelne Haken bei der Anwesenheit nicht, dort steht am Eintrag, wer ihn zuletzt gesetzt hat.
- **Nur Zahlen für den Leitungsraum.** Offene Stunden und die Anwesenheit der letzten vier Wochen kommen ohne Namen (`lib/demo/listenJetzt.svelte.ts`). Ist der Server nicht erreichbar, gilt nichts als „offen“.
- **Ein Termin nimmt seine Liste mit.** Der Server lehnt das Löschen ab, solange es eine Liste gibt. Die App sagt das im Dialog und löscht zuerst die Liste.

## Folgen

- Testversion und echte Konten verwenden dieselben Ansichten. Woher die Daten kommen, regelt `lib/gruppe/quelle.ts` mit einer Quelle für die Testdaten und einer für den Server.
- `/leitung/gruppe` ist auch für echte Konten die Gruppenseite, `/konto/gruppen` führt dorthin. Eine Gruppenleitung ohne Verwaltungsrolle erreicht sie über ihre Startseite, den Leitungsraum sieht sie noch nicht.
- Der Server zeigt nur das laufende Arbeitsjahr.
- Bekommt ein Termin mit Liste eine andere Gruppe, bleiben die Haken gespeichert, zu sehen sind nur Kinder der neuen Gruppe.
- Anwesenheit und Abzeichen bei Aktionen: [0038](0038-dabei-bei-aktionen.md). Jahreswechsel: [0039](0039-gruppenwechsel.md), Stammblatt: [0040](0040-stammblatt.md). Später: Einteilungen.
- Offen für die Pfarre: wie lange Anwesenheitslisten aufbewahrt werden (L2 in [datenschutz.md](../datenschutz.md)).
