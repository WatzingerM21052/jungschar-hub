# 0022: Lagerplanung für echte Konten

Stand: 26.12.2026. Baut auf 0015 (dieselbe App) und 0017 (Küchenübersicht) auf.

## Entscheidung

- **Programm und Organisation sind Inhalte wie Termine und Aktionen:** je Lager ein Datensatz für das Programm und einer für Essen, Einkauf, Packliste, To-dos, Dienste und Kassa. Lesen und ändern dürfen Admin und Verantwortliche in einer starken Sitzung. Gruppenleitungen sehen die Planung noch nicht.
- **Gleichzeitige Änderungen werden zusammengeführt,** Stelle für Stelle, verglichen mit der letzten gemeinsamen Fassung. Haben zwei dieselbe Stelle verschieden geändert, gilt die Fassung am Server, und die App sagt es. „Rückgängig“ nimmt nur die eigene Änderung zurück.
- **In der Kassa geht keine Buchung verloren.** Vergeben zwei Geräte dieselbe Belegnummer, bekommt die später gespeicherte eine neue, und die App nennt beide Nummern. Ein Storno zieht mit. Stornieren zwei denselben Beleg, gibt es nur ein Storno.
- **Keine Personendaten im Datensatz.** Von der Leitung steht dort nur die Kennung des Kontos, den Namen holt die App vom Server. Dienste der Kinder laufen über Kleingruppen ohne Namen.
- **Portionen und Allergien kommen aus der Küchenübersicht (0017),** nur als Zahlen und nie im Datensatz. Fehlen sie, steht eine Warnung da, nie „0 Kinder“ oder „keine Allergie“. Auch die gedruckte Einkaufsliste sagt dann, dass sie unvollständig ist.
- **Bestehende Lager** bekommen ihre Planung mit einem Knopf auf der Seite der Aktion, neue beim Anlegen.

## Folgen

- Ein Datensatz fasst am Server 64 000 Zeichen. Die App hört bei 60 000 auf und sagt es. Das reicht für mehrere hundert Belege.
- Die Regel „Buchungen werden storniert, nicht gelöscht“ hält die App ein. Der Server prüft sie nicht, weil nur Admin und Verantwortliche schreiben.
