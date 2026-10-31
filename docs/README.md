# Dokumentation: Wegweiser

Wo steht was? Für den Einstieg in eine neue Arbeitssitzung zuerst [STAND.md](STAND.md) lesen.

## Aktuell halten

| Dokument | Wofür | Wann aktualisieren |
|---|---|---|
| [STAND.md](STAND.md) | **Projektstand & Übergabe:** wo weitermachen, was fertig ist, Technik, Stolperfallen, Wünsche des Projektinitiators | nach jedem gemergten Paket bzw. jeder Entscheidung |
| [datenschutz-pruefliste.md](datenschutz-pruefliste.md) | alle Fragen an den Datenschutzreferenten, gesammelt bis zur Prüfung ganz am Ende | bei jeder Funktion mit Datenschutz-, Kinderschutz- oder Rechtsfrage |
| [konzept/konzept-v2.md](konzept/konzept-v2.md) | **Gesamtkonzept:** Module, Rollen, Datenschutz, Kinderschutz, KI, Architektur, Roadmap | wenn sich eine grundlegende Entscheidung ändert (im selben PR) |
| [entscheidungen/](entscheidungen/) | Entscheidungslog (offene Fragen E1–E11, getroffene Entscheidungen 0001 ff.) | bei jeder grundlegenden Entscheidung eine eigene Datei |

## Nachschlagen

| Ordner | Inhalt |
|---|---|
| [verlauf/](verlauf/) | Was in größeren Arbeitsschritten gebaut und entschieden wurde, ausgelagert aus STAND.md: [Design-Runde](verlauf/design-runde.md), [Gruppen und Kinder verwalten](verlauf/gruppen-kinder-verwalten.md) (Pakete 1–7c), [UX-Überarbeitung](verlauf/ux-ueberarbeitung.md), [Leitungsbereich #37](verlauf/leitungsbereich-37.md) |
| [superpowers/specs/](superpowers/specs/) | Spezifikationen (gemeinsam entworfen, vor dem Bauen): [UX-Überarbeitung](superpowers/specs/2026-10-14-ux-ueberarbeitung-design.md), [Gruppen und Kinder verwalten](superpowers/specs/2026-10-17-gruppen-und-kinder-verwalten-design.md) |
| [superpowers/plans/](superpowers/plans/) | Umsetzungspläne je Paket, mit Global Constraints und „Zustandsketten“ fürs Review. Alle bisherigen Pläne sind erledigt. |
| [konzept/entwurf-v1.pdf](konzept/entwurf-v1.pdf) | ursprünglicher Entwurf (v1), zur Nachvollziehbarkeit |
| [quellen/](quellen/) | Regeln zum Umgang mit Quellen (nur verlinken, nichts ablegen) |

## Nur lokal (nicht im Repo)

- `.superpowers/` (in `.gitignore`): Arbeitsordner für Pläne in Ausführung (`sdd/…`: Fortschritt, Aufträge, Reviews, Screenshots) und Design-Entwürfe (`brainstorm/…`).
- `docs/quellen/downloads/` (in `.gitignore`): lokale Kopien fremder Dokumente zum Lesen.
