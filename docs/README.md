# Dokumentation: Wegweiser

**Was gilt gerade?** Immer zuerst [STAND.md](STAND.md) lesen. Das ist die eine Stelle für den aktuellen Stand, die nächsten Schritte und die Vorgaben des Projektinitiators. Alles unter [archiv/](archiv/) ist erledigt und dient nur zum Nachschlagen.

## Gilt jetzt (aktuell halten)

| Dokument                                               | Wofür                                                                                                                                                                             | Wann aktualisieren                                                  |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| [STAND.md](STAND.md)                                   | **Projektstand und Übergabe:** wo weitermachen, was fertig ist, Technik, Stolperfallen, nächste Schritte (auch das Sicherheits-Paket fürs Backend), Wünsche des Projektinitiators | im selben Commit wie jedes Paket bzw. jede Entscheidung             |
| [design-rework-2.0/](design-rework-2.0/)               | **Design-Vorgaben:** Designbrief, Designbild, Art Direction der Bildwelt                                                                                                          | wenn der Projektinitiator eine Design-Entscheidung trifft           |
| [konzept/konzept-v2.md](konzept/konzept-v2.md)         | **Gesamtkonzept:** Module, Rollen, Datenschutz, Kinderschutz, KI, Architektur, Roadmap                                                                                            | wenn sich eine grundlegende Entscheidung ändert                     |
| [entscheidungen/](entscheidungen/)                     | Entscheidungslog (offene Fragen E1–E11, getroffene Entscheidungen 0001 ff.)                                                                                                       | bei jeder grundlegenden Entscheidung eine eigene Datei              |
| [datenschutz-pruefliste.md](datenschutz-pruefliste.md) | alle Fragen an den Datenschutzreferenten, gesammelt bis zur Prüfung ganz am Ende                                                                                                  | bei jeder Funktion mit Datenschutz-, Kinderschutz- oder Rechtsfrage |
| [quellen/](quellen/)                                   | Regeln zum Umgang mit Quellen (nur verlinken, nichts ablegen)                                                                                                                     | selten                                                              |

## Archiv (erledigt, nur nachschlagen)

| Ordner                                                                     | Inhalt                                                                                                                                                                                                                                                                                                                                                                          |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [archiv/verlauf/](archiv/verlauf/)                                         | Was in größeren Arbeitsschritten gebaut und entschieden wurde: [Design-Runde](archiv/verlauf/design-runde.md), [Gruppen und Kinder verwalten](archiv/verlauf/gruppen-kinder-verwalten.md), [UX-Überarbeitung](archiv/verlauf/ux-ueberarbeitung.md), [Leitungsbereich #37](archiv/verlauf/leitungsbereich-37.md), [Rework 2.0 bis P9f2b](archiv/verlauf/rework-2.0-bis-p9f2b.md) |
| [archiv/specs/](archiv/specs/)                                             | Spezifikationen der umgesetzten Pakete (`JJJJ-MM-TT-<thema>-design.md`). Code-Kommentare wie „Spez. §2.1“ verweisen hierher.                                                                                                                                                                                                                                                    |
| [archiv/plans/](archiv/plans/)                                             | Umsetzungspläne der umgesetzten Pakete; welcher Plan zu welchem PR gehört, steht im Verlauf                                                                                                                                                                                                                                                                                     |
| [archiv/design-rework-2.0/](archiv/design-rework-2.0/)                     | Audit (Phase 1), Claude- und Fable-Auftrag, Fable-Review, Routen- und Rollenmatrix                                                                                                                                                                                                                                                                                              |
| [archiv/struktur-audit-2026-11-30.md](archiv/struktur-audit-2026-11-30.md) | Struktur-Audit vom 30.11. (Nr. 12 wird vor dem Echtbetrieb entschieden, siehe STAND)                                                                                                                                                                                                                                                                                            |
| [konzept/entwurf-v1.pdf](konzept/entwurf-v1.pdf)                           | ursprünglicher Entwurf (v1)                                                                                                                                                                                                                                                                                                                                                     |

## Regeln, damit es ordentlich bleibt

- **Keine neuen Einzeldokumente**, wenn ein Abschnitt in STAND.md reicht. Neue Dateien nur für Spezifikationen, Pläne und Entscheidungen.
- **Ist ein Paket fertig**, wandern seine Spezifikation und sein Plan nach `archiv/`, und STAND.md fasst das Ergebnis in wenigen Zeilen zusammen.
- **Was nicht mehr stimmt, wird korrigiert oder archiviert**, nicht daneben neu geschrieben.

## Nur lokal (nicht im Repo)

- `.superpowers/` (in `.gitignore`): Arbeitsordner laufender Pläne (`sdd/<plan>/`, nach dem Merge löschen) und Bestandsaufnahmen (`brainstorm/`).
- `docs/quellen/downloads/` (in `.gitignore`): lokale Kopien fremder Dokumente zum Lesen.
