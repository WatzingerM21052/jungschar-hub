# 0051: Lagermodus ohne Internet

Datum: 2.1.2027

## Entscheidung

- Auf der Seite einer Aktion gibt es „Offline mitnehmen“. Dann liegen Zeit, Ort, Ablauf und Mitbringen am Gerät, für die Leitung auch das Lagerprogramm mit Material und Plan B.
- Ohne Netz zeigt die App diese Aktionen statt nur „Deine Daten sind gerade nicht da“. Bei jedem Besuch mit Netz wird der Stand aufgefrischt.
- **Nie am Gerät:** Namen, Anmeldungen, Telefonnummern, Küche und Notfallkarten. Wer sie am Lager braucht, druckt sie vorher.
- Es liegt im `localStorage` und verschwindet beim Ausloggen und am Tag nach der Aktion.

## Nicht dabei

- Ändern ohne Netz. Zwei Geräte müssten sich danach einigen, wessen Stand gilt.
- Notfallkarten am Gerät. Das wäre nur mit eigener Verschlüsselung und dem Datenschutzreferat zu klären.
