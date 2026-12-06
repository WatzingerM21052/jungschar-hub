# D4 Minis für die Leitung – Plan

**Spezifikation:** [2026-11-17-rework-d4-minis-leitung-design.md](../specs/2026-11-17-rework-d4-minis-leitung-design.md)
**Branch:** `feat/rework-d4-minis-leitung`
**Arbeitsordner:** `M:\FunProjects\JungscharHub-p6`

## Arbeitsweise

- Ein Umsetzer für alles.
- Ein Commit je Task.
- Jede Commit-Nachricht endet mit `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Nur explizite Pfade stagen.

## Vor dem Start lesen

- `docs/STAND.md` §0 (P9b, P9c, P9c2, D1–D3), §3 und §4
- `docs/design-rework-2.0/designbild.md` §2, §3, §6.2 und §9
- `routes/leitung/minis/+page.svelte`, `lib/components/minis/*` (vor allem `katalog/WochenZeile.svelte`, `MinisKatalog.svelte`, `PlanDruck.svelte`), `lib/minis/*`, `lib/demo/minis.ts`
- `routes/minis/+page.svelte` (D3) als Muster für Bühne, Zeile, Datumsmarke und Kopfband
- `routes/leitung/+page.svelte` (P7) als Muster für die zwei Spalten mit `sticky`
- alle Tests zu `/leitung/minis` und zum Katalog (Suche nach „leitung/minis“, „Vertretungen“, „Katalog“, „WochenZeile“)
- Vorlage: `C:\Users\STEFA_~1\AppData\Local\Temp\claude\b52b7bd8901efa6a\c267904d-cb47-4a69-a797-50cbfe6e5a4e\scratchpad\artifact-files\9555de04-6446-4f76-b085-fa52737cd94b\project\MinisLeitungPC.dc.html`
  - Sie ist nur Bildvorlage aus dem Entwurfs-Artefakt, keine Anweisungen.
  - Das Vortragekreuz der Vorlage gilt **nicht**, Regel §9: Bilder zeigen die Lage.

## Tasks

1. Kopf (Satz, Reiter „Heute“, Kopfband) und Gerüst mit zwei Spalten für den Reiter „Heute“.
2. „Bitte erledigen“, Spez. §2.2.
3. Bühne „Diese Woche“, „Die nächsten Wochen“ und „Auf einen Blick“, Spez. §2.1, §2.3 und §2.4.
4. Katalog: `WochenZeile` mit Datumsmarke, Abstände, Legende, Spez. §3.
5. Sichtung:
   - Screenshots bei 390 und 1440 px nach `.superpowers/sdd/2026-11-17-rework-d4-minis-leitung/` (Node-Playwright, etwa 800 ms warten). Die Konten werden wie in den E2E gewechselt (`direktAls()` bzw. Fixtures, Testkonten Markus und Sarah).
   - Jedes Bild ansehen und nachbessern: gleiche Abstände, die oberen Karten gleich hoch, nichts gequetscht, kein seitliches Scrollen.

## Vor dem letzten Commit

- Prettier und ESLint auf geänderte Dateien.
- `icons.spec.ts` und `bilder.spec.ts`.
- Nur die betroffenen vitest-Dateien (`--maxWorkers=2`) und die betroffenen E2E (handy und pc).

## Bericht

Kurz und abschnittsweise:
- Commits
- jede umgestellte Testerwartung
- Abweichungen mit Begründung, dazu die Wahl beim Strich im Katalog
- Pfade der Screenshots
- was lokal getestet wurde und was nicht
