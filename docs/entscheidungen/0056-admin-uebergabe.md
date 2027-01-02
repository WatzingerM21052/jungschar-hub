# 0056: Admin-Übergabe am Server

Datum: 2.1.2027

## Entscheidung

- **Wozu:** Ist der Admin länger nicht erreichbar, kommt die Jungschar trotzdem weiter. Zwei Verantwortliche beantragen gemeinsam, dass jemand von den Verantwortlichen zusätzlich Admin wird.
- **Zu zweit:** Den Antrag stellt man in der Liste „Leitung“, die zweite Person bestätigt ihn innerhalb von 7 Tagen. Beide mit Passwort oder Passkey. Es gibt immer nur einen offenen Antrag.
- **14 Tage Widerspruch:** Die Admins sehen den Antrag in der App und bekommen an Tag 1, 7 und 13 eine Nachricht, ohne Namen. Jeder Admin kann ohne Passwort widersprechen. Ein Ursprungs-Admin kann auch gleich zustimmen.
- **Nach einem Widerspruch** können dieselben zwei 90 Tage lang keinen gemeinsamen Antrag stellen. Ein Admin kann das aufheben.
- **Umsetzen:** In der Nacht nach dem 14. Tag prüft der Server alles noch einmal. Nur wenn alle drei noch ihre Rolle haben und das Konto der neuen Person einen Passkey oder die Code-App hat, wird sie Admin. Sonst verfällt der Antrag.

## Folgen

- Verliert jemand der Beteiligten zwischendurch die Rolle, endet der Antrag sofort, auch wenn die Rolle zurückkommt. Das regeln Auslöser in der Datenbank, damit es für jeden Weg gilt.
- Der neue Admin ist kein Ursprungs-Admin und kann dem bisherigen nichts wegnehmen.
- Alle Schritte stehen als heikel im Protokoll.
- Die erlaubten Aktionen im Protokoll stehen nur noch im Code, nicht mehr zusätzlich in der Datenbank.
