# Dokumentation: Wegweiser

Wo steht was? Für den Einstieg in eine neue Arbeitssitzung zuerst [STAND.md](STAND.md) lesen.

## Aktuell halten

| Dokument                                               | Wofür                                                                                                                                           | Wann aktualisieren                                                                                          |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| [STAND.md](STAND.md)                                   | **Projektstand & Übergabe:** wo weitermachen, was fertig ist, Technik, Stolperfallen, Wünsche des Projektinitiators                             | nach jedem gemergten Paket bzw. jeder Entscheidung                                                          |
| [datenschutz-pruefliste.md](datenschutz-pruefliste.md) | alle Fragen an den Datenschutzreferenten, gesammelt bis zur Prüfung ganz am Ende                                                                | bei jeder Funktion mit Datenschutz-, Kinderschutz- oder Rechtsfrage                                         |
| [konzept/konzept-v2.md](konzept/konzept-v2.md)         | **Gesamtkonzept:** Module, Rollen, Datenschutz, Kinderschutz, KI, Architektur, Roadmap                                                          | wenn sich eine grundlegende Entscheidung ändert (im selben PR)                                              |
| [entscheidungen/](entscheidungen/)                     | Entscheidungslog (offene Fragen E1–E11, getroffene Entscheidungen 0001 ff.)                                                                     | bei jeder grundlegenden Entscheidung eine eigene Datei                                                      |
| [design-rework-2.0/](design-rework-2.0/)               | **Design Rework 2.0** (ab 2.11.): verbindlicher Designbrief, Claude-Auftrag in 5 Phasen, README mit Bestandsquellen und bekannten Widersprüchen | Brief und Auftrag kommen vom Projektinitiator; Ergebnisse (Audit, Matrix, Pläne) als eigene Dateien daneben |

## Nachschlagen

| Ordner                                           | Inhalt                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [verlauf/](verlauf/)                             | Was in größeren Arbeitsschritten gebaut und entschieden wurde, ausgelagert aus STAND.md: [Design-Runde](verlauf/design-runde.md), [Gruppen und Kinder verwalten](verlauf/gruppen-kinder-verwalten.md) (Pakete 1–7c), [UX-Überarbeitung](verlauf/ux-ueberarbeitung.md), [Leitungsbereich #37](verlauf/leitungsbereich-37.md), [Rework 2.0 bis P9f2b](verlauf/rework-2.0-bis-p9f2b.md) |
| [superpowers/specs/](superpowers/specs/)         | Spezifikationen (gemeinsam entworfen, vor dem Bauen), Dateiname `JJJJ-MM-TT-<thema>-design.md`: UX-Überarbeitung, Gruppen und Kinder verwalten, Design-Runde D1, D2, B1, B2                                                                                                                                                                                                          |
| [superpowers/plans/](superpowers/plans/)         | Umsetzungspläne je Paket, mit Global Constraints und „Zustandsketten“ fürs Review. Alle bisherigen Pläne sind erledigt (Stand 2.11.); welcher Plan zu welchem PR gehört, steht im Verlauf.                                                                                                                                                                                           |
| [konzept/entwurf-v1.pdf](konzept/entwurf-v1.pdf) | ursprünglicher Entwurf (v1), zur Nachvollziehbarkeit                                                                                                                                                                                                                                                                                                                                 |
| [quellen/](quellen/)                             | Regeln zum Umgang mit Quellen (nur verlinken, nichts ablegen)                                                                                                                                                                                                                                                                                                                        |

## Nur lokal (nicht im Repo)

- `.superpowers/` (in `.gitignore`):
  - `sdd/<plan>/`: Arbeitsordner eines Plans in Ausführung (Fortschritt, Aufträge, Reviews, Vorher/Nachher-Screenshots). Nach dem Merge löschen.
  - `brainstorm/design-runde/`: Bestandsaufnahme vom 31.10. (Befunde, Screenshots).
  - `brainstorm/design-bericht/`: Bestandsdokumente Teil A–C vom 1.11. mit 76 Screenshots, Grundlage für das Rework 2.0.
- `docs/quellen/downloads/` (in `.gitignore`): lokale Kopien fremder Dokumente zum Lesen.
