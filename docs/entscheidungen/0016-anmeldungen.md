# 0016: Anmeldungen zu Aktionen

Stand: 26.12.2026. Baut auf 0011 (Rechte je Kind) und 0015 (Aktionen im echten Betrieb) auf.

## Entscheidung

- Anmeldungen stehen in einer eigenen Tabelle, nie in der Aktion oder im Kalendertermin. Gespeichert wird nur: Aktion, Kind, wer angemeldet hat und wann.
- **Fester Platz oder Warteliste** wird nicht gespeichert, sondern aus der Reihenfolge und der Zahl der Plätze berechnet. Wird ein Platz frei, rückt von selbst jemand nach. Kinder, die nicht mehr dabei sind, belegen keinen Platz.
- **Anmelden** kann nur die Familie (0011), nur für aktive Kinder und nur bis einschließlich Anmeldeschluss (Datum in Österreich). Ohne gültigen Anmeldeschluss ist die Anmeldung zu.
- **Geschwister** (ergänzt 31.12.): Im selben Dialog lassen sich weitere eigene Kinder ankreuzen, vorausgewählt ist keines. Die App meldet sie der Reihe nach einzeln an, am Server ändert sich nichts. Klappt eines nicht, bleiben die übrigen angemeldet und nur der Rest ist noch offen.
- **Abmelden** kann die Familie bis zum Anmeldeschluss, die Leitung der Gruppe und die Verwaltung immer. Sonst ließe sich eine abgesagte Aktion nie löschen.
- **Lesen:** Bestätigte Konten sehen über `/api/aktionen` alle Aktionen, die Zahl der Angemeldeten und den Stand der eigenen Kinder. Namen bekommt nur die Leitung: die Gruppenleitung für ihre Gruppen, die Verwaltung für alle, beide nur in einer starken Sitzung.
- **Löschen:** Eine Aktion mit Anmeldungen und ihr Termin lassen sich nicht löschen. Das prüft auch der Server.
- An- und Abmelden steht im Protokoll, mit Kind und Aktion.
- **Keine Gesundheitsdaten** in der Anmeldung und in der Liste. Was die Küche wissen muss, regelt [0017](0017-kuechenuebersicht.md).

## Folgen

- Echte Kinder und Anmeldungen kommen in der App nie in den Demo-Zustand (`lib/echt/aktionen.svelte.ts`). Ob Testversion oder echtes Konto, unterscheidet für die Familie nur `lib/anmeldung.svelte.ts`.
- `/leitung/aktionen` zeigt echten Konten die Anmeldeliste mit Abmelden und Druck und die Küchenübersicht.
