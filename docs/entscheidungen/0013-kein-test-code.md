# 0013 – Kein Test-Code mehr

- **Status:** angenommen
- **Datum:** 2026-12-25
- **Entschieden von:** Projektleitung, Umsetzung im Projekt
- **Bezug:** löst den Test-Code aus [0005](0005-testraum-am-server.md) und [0007](0007-einloggen.md) ab

## Kontext

Der Test-Code öffnete den Testraum, bevor es Konten gab. Er war zugleich ein Generalschlüssel: Wer ihn kannte, konnte das Testkonto ohne Passwort, Passkey und zweiten Faktor ersetzen und war damit Admin.

## Entscheidung

- **Zutritt gibt nur die Sitzung eines Kontos.** Den Weg zum Anlegen des Testkontos gibt es am Server nicht mehr, auch nicht hinter einem Schalter. Eine Kopfzeile `Authorization` wird nicht ausgewertet.
- **Die App löscht einen früher gemerkten Code** beim nächsten Start vom Gerät.
- **Tests und der eigene PC** legen das Testkonto direkt in ihrer lokalen Datenbank an (`apps/api/test/testkonto.ts`, `npm run testkonto:lokal` in `apps/api`).

## Folgen

- Verliert der einzige Admin Passwort und alle Passkeys, hilft nur noch ein Eingriff in die Datenbank mit dem Cloudflare-Zugang. Darum braucht der echte Betrieb zwei Admins ([0012](0012-bestaetigen-und-passwort-vergessen.md)).
- **Offen:** Der echte Betrieb bekommt einen eigenen, leeren Raum, getrennt vom Testraum. Wie dort der erste Admin entsteht, ist noch zu entscheiden. Bis dahin werden keine echten Personen eingeladen, denn neue Konten gehören zum Testraum.
