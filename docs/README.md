# Dokumentation

Jedes Thema hat genau ein Dokument. Was erledigt ist, liegt im [Archiv](archiv/) und dient nur zum Nachschlagen.

## Aktuell

| Dokument                                       | Thema                                                                                                                             | Aktualisieren                                                       |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| [STAND.md](STAND.md)                           | Projektstand: zuletzt erledigt, nächste Schritte, offene Fragen, gesammelte Vorhaben                                              | mit jedem Paket                                                     |
| [funktionen.md](funktionen.md)                 | Was die App kann, Seite für Seite, und die Regeln quer durch die App                                                              | wenn sich eine Seite oder Regel ändert                              |
| [entwicklung.md](entwicklung.md)               | Technik, Befehle, Arbeitsweise, Stolperfallen, bekannt unzuverlässige Tests                                                       | wenn sich Werkzeuge oder Abläufe ändern                             |
| [backend.md](backend.md)                       | Plan für das Backend: Speicher, erste API, Sicherheits-Paket, Wochenordnung                                                       | wenn das Backend weiterkommt                                        |
| [datenschutz.md](datenschutz.md)               | Dienstleister und Datenflüsse, Speicherung im Browser, Aufbau der Datenschutzinformation, Prüfliste für den Datenschutzreferenten | bei jeder Funktion mit Datenschutz-, Kinderschutz- oder Rechtsfrage |
| [vorgaben.md](vorgaben.md)                     | Grundsätze der Projektleitung für Gestaltung, Bedienung und Vorgehen                                                              | wenn die Projektleitung etwas festlegt                              |
| [design/](design/README.md)                    | Designbrief, Designbild, Art Direction der Bildwelt                                                                               | bei Design-Entscheidungen                                           |
| [konzept/konzept-v2.md](konzept/konzept-v2.md) | Gesamtkonzept: Module, Rollen, Datenschutz, Kinderschutz, KI, Architektur, Roadmap                                                | bei grundlegenden Änderungen                                        |
| [entscheidungen/](entscheidungen/README.md)    | Entscheidungslog (offene Fragen E1–E11, getroffene Entscheidungen 0001 ff.)                                                       | je Entscheidung eine Datei                                          |
| [quellen/](quellen/README.md)                  | Umgang mit Quellen und Lizenzen fremder Inhalte                                                                                   | selten                                                              |

Für Mitwirkende gelten außerdem [CONTRIBUTING.md](../CONTRIBUTING.md) und [SECURITY.md](../SECURITY.md) im Hauptverzeichnis.

## Archiv

| Ordner                                                                     | Inhalt                                                                                                                      |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| [archiv/verlauf/](archiv/verlauf/)                                         | Was in größeren Arbeitsschritten gebaut und entschieden wurde                                                               |
| [archiv/specs/](archiv/specs/)                                             | Spezifikationen der umgesetzten Pakete (`JJJJ-MM-TT-<thema>-design.md`); Code-Kommentare wie „Spez. §2.1“ verweisen hierher |
| [archiv/design-rework-2.0/](archiv/design-rework-2.0/)                     | Audit und Routen- und Rollenmatrix aus Phase 1 des Design Reworks                                                           |
| [archiv/struktur-audit-2026-11-30.md](archiv/struktur-audit-2026-11-30.md) | Struktur-Audit vom 30.11.                                                                                                   |
| [konzept/entwurf-v1.pdf](konzept/entwurf-v1.pdf)                           | ursprünglicher Entwurf (v1)                                                                                                 |

## Regeln

- **Kein neues Dokument, wenn ein Abschnitt reicht.** Neue Dateien nur für Spezifikationen und Entscheidungen.
- **Jede Information steht an einer Stelle.** Andere Dokumente verlinken dorthin, statt sie zu wiederholen.
- **Ist ein Paket fertig**, wandert seine Spezifikation nach `archiv/specs/`, und STAND.md fasst das Ergebnis in wenigen Zeilen zusammen.
- **Was nicht mehr stimmt, wird korrigiert oder archiviert**, nicht daneben neu geschrieben.
- Fremde Dokumente werden nur verlinkt; lokale Kopien liegen in `docs/quellen/downloads/` (in `.gitignore`).
