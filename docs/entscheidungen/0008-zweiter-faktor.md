# 0008 – Zweiter Faktor: Code-App und Notfallcodes

- **Status:** angenommen
- **Datum:** 2026-12-24
- **Entschieden von:** Projektleitung (Pflicht für die Leitung, siehe 0004), Umsetzung im Projekt
- **Bezug:** Entscheidungen [0004](0004-anmeldung-und-externe-dienste.md) und [0007](0007-einloggen.md)

## Kontext

Die Leitung sieht später Gesundheits- und Notfalldaten. Ein gestohlenes Passwort allein darf dafür nicht reichen.

## Entscheidung

- **Code-App nach RFC 6238** (SHA-1, 6 Stellen, 30 Sekunden), weil das alle Apps können. Der Code davor und danach gilt auch, jeder aber nur einmal.
- **Das Geheimnis der Code-App ist verschlüsselt** (AES-GCM, an den Zugang gebunden). Der Schlüssel wird aus `PFEFFER` abgeleitet und steht nicht in der Datenbank.
- **Der QR-Code entsteht am Gerät** (`qr`, MIT, ohne weitere Pakete). Das Geheimnis geht an keinen fremden Dienst.
- **Zehn Notfallcodes**, je 60 Bit Zufall, gespeichert nur als HMAC. Jeder gilt einmal. Zu sehen sind sie nur beim Erstellen.
- **Zwischen Passwort und Code gibt es keine Sitzung**, sondern einen eigenen Schritt mit eigenem Cookie (`__Host-halb`, 10 Minuten) und eigener Tabelle.
- **Bremse je Konto von überall:** 5 Codes, dann 30 Sekunden bis höchstens 15 Minuten. Das richtige Passwort setzt sie nicht zurück. Notfallcodes zählen getrennt. Eine dauerhafte Sperre gibt es nicht.
- **Einrichten** braucht das Passwort und gilt erst nach einem richtigen Code. Andere Geräte werden dabei ausgeloggt. **Ausschalten und neue Notfallcodes** brauchen Passwort und Code.

## Folgen

- **Noch freiwillig:** Der Server kennt noch keine Rollen. Pflicht für die Leitung wird der zweite Faktor mit den Rechten am Server.
- **Der Test-Code umgeht den zweiten Faktor** (Zutritt zum Testraum und neues Testkonto). Für erfundene Daten ist das der Rückweg, **vor echten Daten muss er weg**.
- Geht `PFEFFER` verloren, gelten auch Code-App und Notfallcodes nicht mehr.
- Als Nächstes: Passkeys, danach Google und GitHub zum Verknüpfen.
