# 0031: Als Elternteil ansehen

Stand: 30.12.2026.

## Was sie zeigt

- Die Leitung sieht die App wie Eltern einer Gruppe: Verwaltung jede Gruppe, Gruppenleitung nur ihre eigenen.
- **Ein Beispielkind, nie eine echte Familie.** So sieht über diesen Weg niemand private Daten.
- Man kann nur schauen. Gespeichert wird nichts, auch „Gelesen“ und Anmeldungen nicht.
- Es gibt sie nur in echten Konten. Die Testversion hat dafür „Ansicht wechseln“ mit Testfamilien.

## Bedienung

- Einstieg im Profilmenü, dazu „So sehen es Eltern“ bei Aktionen und verschickten Briefen.
- Ein gelber Streifen unter der Kopfleiste bleibt auf jeder Seite stehen, mit „Gruppe“ und „Beenden“. Danach geht es dort weiter, wo man war.
- „Konto & Sicherheit“ fehlt, weil das eigene Konto nicht zur Beispielfamilie gehört.

## Technik

- Jede Anfrage trägt die Kopfzeile `X-Elternansicht` mit der Gruppe. Der Server prüft zuerst das echte Konto und ob es die Gruppe leitet (`apps/api/src/elternansicht.ts`).
- Danach tritt ein Konto ohne Leitungsrechte an seine Stelle. Es und das Beispielkind stehen nur in der Abfrage (`WITH … UNION ALL`), nie in der Datenbank. So gelten dieselben Regeln wie für echte Eltern, ohne eigenen zweiten Satz.
- **Positivliste:** Offen sind nur die Wege, die Eltern zum Lesen brauchen. Neue Wege sind zu, bis sie dort stehen. Die Datenbank nimmt in der Ansicht nur `SELECT` an.
- Die App wechselt nur mit einem Neuladen und erst, wenn alles gespeichert ist. Sonst hielte der Abgleich den ausgetauschten Stand für Löschen. Gemerkt wird die Ansicht nur im Tab, auf den Login-Seiten endet sie.
- Alle Anfragen gehen durch `apiHolen` (`lib/testraum/verbindung.ts`), ein Test achtet darauf.

## Grenzen

- Was von einem echten Kind abhängt, bleibt leer: Abzeichen, Anmeldungen, Alben „Nur wer dabei war“.
- Fotos lädt der Browser ohne Kopfzeile, also mit dem echten Konto. Welche Alben und Fotos dastehen, entscheidet trotzdem die Liste der Ansicht.
