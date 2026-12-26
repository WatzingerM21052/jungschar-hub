# 0016: Anmeldungen zu Aktionen

Stand: 26.12.2026. Baut auf 0011 (Rechte je Kind) und 0015 (Aktionen im echten Betrieb) auf.

## Entscheidung

- Anmeldungen stehen in einer eigenen Tabelle, nie in der Aktion oder im Kalendertermin. Gespeichert wird nur: Aktion, Kind, wer angemeldet hat und wann.
- **Fester Platz oder Warteliste** wird nicht gespeichert, sondern aus der Reihenfolge und der Zahl der Plätze berechnet. Wird ein Platz frei, rückt von selbst jemand nach. Kinder, die nicht mehr dabei sind, belegen keinen Platz.
- **Anmelden** kann nur die Familie (0011), nur für aktive Kinder und nur bis einschließlich Anmeldeschluss (Datum in Österreich). Ohne gültigen Anmeldeschluss ist die Anmeldung zu.
- **Abmelden** kann die Familie bis zum Anmeldeschluss, die Leitung der Gruppe und die Verwaltung immer. Sonst ließe sich eine abgesagte Aktion nie löschen.
- **Lesen:** Bestätigte Konten sehen über `/api/aktionen` alle Aktionen, die Zahl der Angemeldeten und den Stand der eigenen Kinder. Namen bekommt nur die Leitung: die Gruppenleitung für ihre Gruppen, die Verwaltung für alle, beide nur in einer starken Sitzung.
- **Löschen:** Eine Aktion mit Anmeldungen und ihr Termin lassen sich nicht löschen. Das prüft auch der Server.
- An- und Abmelden steht im Protokoll, mit Kind und Aktion.
- **Keine Gesundheitsdaten.** Die Anmeldeliste zeigt ausdrücklich, dass Allergien fehlen. Eine Lücke darf nie wie „keine Allergien“ aussehen. Die Küchenübersicht für echte Konten wird ein eigener Schritt.

## Folgen

- Echte Kinder und Anmeldungen kommen in der App nie in den Demo-Zustand (`lib/echt/aktionen.svelte.ts`). Ob Testversion oder echtes Konto, unterscheidet für die Familie nur `lib/anmeldung.svelte.ts`.
- `/leitung/aktionen` zeigt echten Konten nur, was der Server schon kann: die Anmeldeliste mit Abmelden. Küche und Druck kommen mit dem nächsten Schritt dazu, darum trägt die Seite keine Marke „Speichert noch nicht“.
