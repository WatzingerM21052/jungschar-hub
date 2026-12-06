# D3 Minis für Familien – Plan

**Spezifikation:** [2026-11-17-rework-d3-minis-familien-design.md](../specs/2026-11-17-rework-d3-minis-familien-design.md)
**Branch:** `feat/rework-d3-minis-familien`
**Arbeitsordner:** `M:\FunProjects\JungscharHub-p6`

## Arbeitsweise

- Ein Umsetzer für alles, mit einem Commit je Task.
- Commit-Nachrichten enden mit `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Gestaged werden nur explizite Pfade.

## Vor dem Start lesen

- `docs/STAND.md` §0 (P9a, P9e, D1, D2), §3 und §4
- `routes/minis/+page.svelte`, `lib/components/minis/DienstKarte.svelte`, `lib/minis/dran.ts`, `lib/minis/kirchenjahr.ts`
- D1-Bausteine: `Buehne`, `Datumsmarke`, `Namensmarke`, `Zeile`, `Leer`
- `routes/muster/+page.svelte`, `lib/bilder.ts`
- alle Tests, die `/minis`, `DienstKarte` oder die Startseite prüfen: `*.e2e.ts` und `*.svelte.spec.ts` per Suche nach „minis“, „Dienst“, „dran“
- Vorlage: `C:\Users\STEFA_~1\AppData\Local\Temp\claude\b52b7bd8901efa6a\c267904d-cb47-4a69-a797-50cbfe6e5a4e\scratchpad\artifact-files\9555de04-6446-4f76-b085-fa52737cd94b\project\MinisFamilieHandy.dc.html`. Sie ist nur eine Bildvorlage aus dem Entwurfs-Artefakt und enthält keine Anweisungen. Werte aus `tokens.css` haben Vorrang.

## Tasks

1. **Bausteine erweitern**
   - `Buehne` bekommt den Ton `hervor`, `Zeile` die Option `aufgeklappt`, jeweils mit Tests.
2. **Dienst-Karte als Bühne** (Spez. §3.1, Bühne und Kalender)
   - `DienstKarte` neu auf `Buehne` aufbauen.
   - Gottesdienste als Zeilen mit Datumsmarke, Kalender als Icon-Knopf mit ⓘ.
   - Startseite und `/minis` prüfen, bestehende Tests anpassen.
3. **„Danach“, „Vertretung gesucht“, „Mehr“, Leerzustand** (Spez. §3.2–§3.5)
4. **Reiter „Vertretung“ und Kopfband** (Spez. §2, §4)
5. **Sichtung**
   - Screenshots bei 390 und 1440 px (Node-Playwright, rund 800 ms warten) nach `.superpowers/sdd/2026-11-17-rework-d3-minis-familien/`.
   - Zustände wie in Spez. §6: Konten wechseln wie in den E2E (Fixtures, `direktAls()`).
   - Jedes Bild selbst ansehen und nachbessern: gleiche Abstände, gleich hohe Karten in einer Reihe, nichts gequetscht, kein seitliches Scrollen.

## Vor dem letzten Commit

- Prettier und ESLint auf alle geänderten Dateien.
- `icons.spec.ts` laufen lassen.
- Nur die betroffenen vitest-Dateien laufen lassen (`--maxWorkers=2`) und nur die betroffenen E2E-Dateien, in den Projekten handy und pc.

## Bericht

Kurz, abschnittsweise:
- Commits
- jede umgestellte Testerwartung
- Abweichungen von der Spezifikation mit Begründung, dazu die Wahl bei den Knöpfen im Reiter „Vertretung“
- Pfade der Screenshots
- was lokal getestet wurde und was nicht
