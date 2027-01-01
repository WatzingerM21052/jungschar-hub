# 0036: Gruppenleitungen planen mit

Stand: 1.1.2027. Ergänzt 0015 (dieselbe App), 0022 (Lagerplanung) und 0035 (Rechte einschränken).

## Kalender

- Familien sehen im echten Konto die Termine ihrer Gruppen, der Pfarre, die Aktionen und die Elternabende, zu denen sie eingeladen sind. Der Server schickt nur diese Termine.
- Die ganze Leitung sieht alle Termine.

## Was Gruppenleitungen dürfen

| Bereich                                   | Ansehen | Ändern                              |
| ----------------------------------------- | ------- | ----------------------------------- |
| Termine                                   | alle    | eigene Gruppe, ab heute             |
| Spiele, Rezepte, Stunden und andere Ideen | alle    | alle                                |
| Materialkiste                             | alle    | eigene Gruppe und Pfarre            |
| Lager: Programm, Essen, Dienste, Listen   | alle    | ja, aber nicht anlegen oder löschen |
| Lager: Kassa                              | ja      | nein, nur die Verwaltung            |
| Elternbriefe, Elternabende, Protokoll     | nein    | nein                                |

- Ist das Recht „Termine und Infos“ weggenommen, bleiben nur die Ideen.
- Die Regeln stehen in `lib/echt/glInhalte.ts` und `api/src/inhalteRechte.ts`. Der Server prüft jede Änderung selbst, ein verbotener Datensatz hält die übrigen nicht auf.
- Für Dienste im Lager bekommt die Leitung die Namen des Teams, sonst nichts über andere Konten.
