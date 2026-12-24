# 0009 – Passkeys

- **Status:** angenommen
- **Datum:** 2026-12-24
- **Entschieden von:** Projektleitung (Passkeys empfohlen, siehe 0004), Umsetzung im Projekt
- **Bezug:** Entscheidungen [0004](0004-anmeldung-und-externe-dienste.md), [0007](0007-einloggen.md) und [0008](0008-zweiter-faktor.md)

## Kontext

Passwort und Code sind sicher, aber umständlich. Ein Passkey geht schneller und lässt sich nicht auf einer gefälschten Seite eingeben.

## Entscheidung

- **Ein Passkey ersetzt Passwort und Code.** Das Gerät muss die Person jedes Mal selbst prüfen (Fingerabdruck, Gesicht, PIN oder Muster). Damit sind Besitz und Person nachgewiesen. Ohne diese Prüfung lehnt der Server ab.
- **Jedes Gerät und jeder Passwortmanager** ist erlaubt, auch ein Sicherheitsschlüssel oder das Handy für den PC. Gespeichert wird er immer so, dass man beim Einloggen keine E-Mail tippen muss.
- **SimpleWebAuthn** (MIT) prüft am Server und spricht im Browser mit dem Gerät. Erlaubt sind ES256 und RS256 (ältere PCs mit Windows Hello).
- **Der Server speichert nur** den öffentlichen Schlüssel, Kennung, Zähler, Name und Zeiten. Hersteller und Modell fragt er nicht ab.
- **Aufgaben tragen Ablauf und HMAC in sich** (5 Minuten, Schlüssel aus `PFEFFER`, an den Zweck und beim Anlegen an das Konto gebunden). Das Anfordern schreibt nichts in die Datenbank, sonst könnte jeder ihr Tageslimit aufbrauchen. Jede Aufgabe gilt einmal.
- **Anlegen und Löschen** brauchen eine frische Bestätigung: einen vorhandenen Passkey oder Passwort und, wenn eingeschaltet, den Code ([0012](0012-bestaetigen-und-passwort-vergessen.md)). Löschen loggt alle anderen Geräte aus.

## Folgen

- **Passkeys gelten nur für die Adresse, unter der sie angelegt wurden.** Bei einer eigenen Domain muss jeder dort einen neuen anlegen. Passwort und Code gelten weiter.
- Das Passwort bleibt der zweite Weg ins Konto, wenn ein Gerät fehlt.
- Wird das Testkonto mit dem Test-Code neu angelegt, sind seine Passkeys weg. Am Gerät bleiben sie stehen und werden abgelehnt.
- Vorschläge direkt im E-Mail-Feld gibt es nicht: Dafür müsste die App bei jedem Besuch der Seite beim Server anfragen, auch ohne Konto.
- Google und GitHub zum Verknüpfen kommen später, zuerst Einladungen und Rechte ([0010](0010-einladungen-und-rollen.md)).
