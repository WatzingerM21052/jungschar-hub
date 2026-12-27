# 0023: Fundbüro für echte Konten

Stand: 27.12.2026. Baut auf 0010 (Rollen) und 0015 (dieselbe App) auf.

## Entscheidung

- **Sehen dürfen alle Konten,** eintragen, ändern, austragen und löschen jede Leitung in einer starken Sitzung: Admin, Verantwortliche, Gruppenleitungen und Minis-Verantwortliche. Es geht um Sachen, nicht um Kinderdaten.
- **„Das gehört uns!“ kann jedes Konto für sich antippen, auch wenn sich schon jemand gemeldet hat.** So kommt die richtige Familie noch zu Wort. Alle sehen, dass es eine Meldung gibt. Wer sich gemeldet hat und wann, bekommt nur die Leitung, sonst klappt die Übergabe nicht. Der Server schickt anderen Konten weder Namen noch Zahl.
- **Ausgetragen und gelöscht wird mit Rückgängig,** die Meldungen bleiben dabei erhalten. Gelöschtes verschwindet nach 30 Tagen ganz, Abgeholtes bleibt fürs Archiv. Mit einem Konto verschwinden auch seine Meldungen.
- **Bilder kommen aus den Vorlagen.** Eigene Fotos folgen mit den Dateien, die Vorlagen bleiben dann zur Wahl.
- Kommt nichts vom Server, sagt die Seite das. „Das Fundbüro ist leer“ steht nur da, wenn es stimmt.

## Folgen

- Eigene Tabellen (`fundstuecke`, `fund_meldungen`, Migration 0017), weil Inhalte wie Termine nur der Verwaltung offenstehen.
- Die Testversion verhält sich gleich: Auch dort können sich mehrere Familien melden.
- Das Archiv zeigt Abgeholtes aus dem echten Betrieb erst, wenn es selbst angeschlossen ist. Bis dahin legt der Block „Archiv“ auch fest, wie lange es bleibt.
