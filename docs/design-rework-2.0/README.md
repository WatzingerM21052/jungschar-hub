# Design Rework 2.0

Am 2. November 2026 vom Projektinitiator geliefert. Er hat das Rework zusammen mit ChatGPT erarbeitet. Es hat Vorrang vor den bisherigen Bereichs-Plänen der Design-Runde; B3 „Kompakt“ geht darin auf.

| Datei | Inhalt |
|---|---|
| [designbrief.md](designbrief.md) | **Verbindlicher Design- und UX-Brief.** Er enthält das Zielbild, Farben und Schrift, die Bildwelt, die Navigation (4 Punkte am Handy, Seitenleiste in drei Zuständen), die Seitenkonzepte, Erweiterungen (§17) und offene Punkte (§18). Im Auftrag heißt die Datei noch `Jungschar_Hub_Designbrief.md`. |
| [designbild.md](designbild.md) | **Designbild und Designplan (16.11., Entwurf):** Seitenschablone, Bausteine, Grafikserie mit Motivkatalog, Muster für Dialoge und lange Listen, Minis und Anwesenheit im Detail, alle Seiten, Pakete D1 bis D6 |
| [audit.md](audit.md) | **Phase 1 Audit** (Teil 1: Quellen, kein Backend; Rest im Abschnitt „Noch offen“) |
| [claude-auftrag.md](claude-auftrag.md) | Arbeitsauftrag in fünf Phasen: Audit, Designsystem und Shell, Seiten, Bildwelt mit Higgsfield, Qualitätssicherung. Außerdem stehen dort die unverhandelbaren Regeln. |

**Bestandsdokumente Teil A, B und C** (Ist-Stand vom 1.11., auf die Brief und Auftrag verweisen): Sie liegen nur lokal unter `.superpowers/brainstorm/design-bericht/` (`teil-a-system.md`, `teil-b-familie.md`, `teil-c-leitung.md`, Screenshots in `shots/`). Zusätzlich gibt es sie als privates Artifact „Design-Bericht Jungschar-Hub“ (https://claude.ai/artifact/MbZc4FPigF5UUSztvjEWvJ).

**Bisherige Bausteine, die weitergelten:** Sie stammen aus der Design-Runde, siehe [verlauf/design-runde.md](../verlauf/design-runde.md).
- B1: Tokens, Gruppenfarben, Radien, Schriftstufen, Knöpfe mit 44 px
- B2: `lib/wortschatz.ts` und das ⓘ in `Erklaerung.svelte`

**Bekannte Widersprüche zum bisherigen Stand** (beim Audit klären):
- **Minis:** Der digitale Plan teilt laut Brief §12.1 nur Dienstwochen ein, keine liturgischen Aufgaben. Die App zeigt heute Aufgaben wie Leuchter oder Weihrauch je Dienst.
- **Abmelden:** Das Profilmenü im Brief nennt „Abmelden“. B2 hat am 2.11. für das Konto „Ausloggen“ festgelegt, weil „abmelden“ bei den Aktionen gebraucht wird.
- **Navigation:** Die untere Leiste hat heute 5 Punkte, der Brief sieht 4 vor. „Mehr“ wird zu „Menü“, Aktionen und Minis kommen unter „Aktivitäten“.
