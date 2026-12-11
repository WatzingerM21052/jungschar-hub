# Sicherheitsrichtlinie

## Unterstützte Versionen

Sicherheitskorrekturen werden ausschließlich für den aktuellen Stand des Branches `main` bereitgestellt. Er entspricht der ausgelieferten Version.

| Version                       | Unterstützt |
| ----------------------------- | ----------- |
| `main` (aktuell ausgeliefert) | ja          |
| ältere Stände                 | nein        |

## Sicherheitslücke melden

Bitte melde Sicherheitslücken **nicht** über öffentliche Issues, Pull Requests oder Diskussionen.

Nutze stattdessen die vertrauliche Meldefunktion von GitHub: Reiter **Security**, dann **Report a vulnerability**. Ist sie nicht verfügbar, nimm bitte über das GitHub-Profil des Maintainers Kontakt auf und bitte um einen vertraulichen Kanal, ohne Details zu nennen.

Hilfreich sind:

- betroffener Bereich (Seite, Endpunkt, Komponente) und Version bzw. Commit,
- Schritte zum Nachstellen oder ein Proof of Concept,
- Einschätzung der Auswirkung, insbesondere welche Daten betroffen sein könnten.

### Ablauf

| Schritt             | Zeitrahmen                                                                    |
| ------------------- | ----------------------------------------------------------------------------- |
| Eingangsbestätigung | innerhalb von 3 Werktagen                                                     |
| erste Einschätzung  | innerhalb von 10 Werktagen                                                    |
| Behebung            | je nach Schwere so bald wie möglich; du wirst über den Fortschritt informiert |

Bitte gib uns Zeit, das Problem zu beheben, bevor du es öffentlich machst. Auf Wunsch nennen wir dich nach der Behebung als Finder*in.

### Geltungsbereich

Im Geltungsbereich sind der Code dieses Repositorys und die ausgelieferte Testversion. Nicht im Geltungsbereich sind Denial-of-Service-Angriffe, Social Engineering, Angriffe auf die Infrastruktur von GitHub oder Cloudflare sowie automatisierte Massenscans ohne konkreten Befund.

Bitte greife bei der Suche nicht auf fremde Daten zu, verändere oder lösche keine Daten und beeinträchtige den Betrieb nicht.

## Versehentlich veröffentlichte Daten oder Zugangsdaten

1. Nicht durch einen weiteren Commit „entfernen“: Die Daten bleiben in der Git-Historie.
2. Die Maintainer sofort vertraulich informieren. Betroffene Zugangsdaten werden umgehend widerrufen bzw. rotiert.
3. Die Historie wird bereinigt und geprüft, ob ein Datenschutz-Vorfall vorliegt.

## Datenschutz-Vorfälle im Betrieb

Sobald der Hub echte Daten verarbeitet, gilt der Prozess aus dem Konzept (Kap. 6.8):

1. Die Datenschutzzuständigen der Pfarre werden sofort informiert.
2. Der Vorfall wird eingedämmt (Konten sperren, Sitzungen widerrufen, Schlüssel rotieren).
3. Die Meldung einer Datenschutzverletzung geht an das diözesane Datenschutzreferat der Diözese Linz. Für eine Meldung an die Aufsichtsbehörde gilt eine Frist von 72 Stunden ab Kenntnis.
4. Vorfall und Maßnahmen werden dokumentiert.

Auch ein verlorenes Gerät mit Offline-Daten (z. B. das Lager-Handy) ist ein Vorfall.
