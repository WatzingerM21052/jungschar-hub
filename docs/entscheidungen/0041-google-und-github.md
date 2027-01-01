# 0041: Einloggen mit Google und GitHub

Stand: 1.1.2027. Setzt um, was [0004](0004-anmeldung-und-externe-dienste.md) und [0007](0007-einloggen.md) offen ließen.

## Entscheidung

- **Der Anbieter ersetzt nur das Passwort.** Ein eingeschalteter zweiter Faktor bleibt nötig, Leitungsrechte gibt es wie bisher nur mit Code oder Passkey.
- **Verknüpft wird nur im eingeloggten Konto,** nach derselben Bestätigung wie beim Anlegen eines Passkeys. Ein Konto entsteht so nie, und nie entscheidet eine gleiche E-Mail-Adresse. Je Anbieter höchstens eine Verknüpfung, das Testkonto hat keine.
- **Lösen** geht jederzeit und loggt andere Geräte aus.
- **Gespeichert** ist nur die Kennnummer (`anbieter_konten`, Migration 0032). Google bekommt den Bereich `openid`, GitHub gar keinen. Der Zugriffsschlüssel wird gleich verworfen.
- **Kein fremdes Skript.** Die Zeichen liegen in der App, eine Verbindung gibt es erst nach dem Tippen.
- **Ablauf:** Authorization Code mit PKCE, `state` und bei Google `nonce`. Das steht verschlüsselt in einem eigenen Cookie (`SameSite=Lax`, 10 Minuten), nicht in der Datenbank. Beim Verknüpfen steht auch die Sitzung darin: Wer sich inzwischen ausgeloggt hat, verknüpft nichts mehr.

## Einrichten

Die Kennungen stehen in `apps/api/wrangler.toml`, die Geheimnisse setzt man mit `npx wrangler secret put GOOGLE_GEHEIMNIS` und `GITHUB_GEHEIMNIS`. Fehlt eines, zeigt die App diesen Anbieter nicht.

Rückadressen: `https://app.jungschar-hub.workers.dev/api/anbieter/google/zurueck` und `…/github/zurueck`. Bei einer neuen Adresse der App müssen sie bei beiden Anbietern dazu, bestehende Verknüpfungen bleiben.

## Grenzen

Mit den echten Anbietern geht es nur unter der echten Adresse. Die Tests stellen sie nach.
