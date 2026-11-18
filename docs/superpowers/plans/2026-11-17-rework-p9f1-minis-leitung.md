# P9f1 Minis Leitung – Plan

**Spezifikation:** [2026-11-17-rework-p9f1-minis-leitung-design.md](../specs/2026-11-17-rework-p9f1-minis-leitung-design.md)
**Branch:** `feat/rework-p9f1-minis-leitung`, aufgesetzt auf D4 `feat/rework-d4-minis-leitung`, weil D4 noch nicht gemergt ist
**Arbeitsordner:** `M:\FunProjects\JungscharHub\code\p6` (bis 18.11. `M:\FunProjects\JungscharHub-p6`)

Ein Umsetzer erledigt alles, ein Commit je Task. Jede Commit-Nachricht endet mit `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Gestaged werden nur explizite Pfade.

## Vor dem Start lesen

- `docs/STAND.md` §0, §3 und §4
- `docs/datenschutz-pruefliste.md`, Abschnitt Minis
- `docs/design-rework-2.0/designbild.md` §5, §6.2 und §9
- Spezifikationen D4 (`2026-11-17-rework-d4-minis-leitung-design.md`), P9b und P9e
- `lib/minis/*`, besonders `dienstwochen.ts`, `leitung.ts` und `dran.ts`
- `lib/demo/minis.ts`, `lib/demo/minisPlanAktionen.svelte.ts`, den Zustand der Minis sowie die Konten und Rechte (wer darf für welches Kind handeln)
- `routes/leitung/minis/+page.svelte`, `routes/minis/+page.svelte` und `lib/components/minis/*`, darunter `MinisPflegen`, `NeuerPlan`, `DienstKarte`, `katalog/*` und den Eintragen-Dialog

## Tasks

1. **Logik:** `lib/minis/gerechtigkeit.ts` mit `einsaetze`, `vertretungsVorschlaege` und `darfAbhaken`. Dazu der Parameter `zaehlung` in `teamsBilden` und `vorschlag`, Tests.
2. **Zustand und Testdaten:** `MinisAnwesenheit` im Demo-Zustand mit Aktion zum Speichern. Demo-Daten so, dass es relativ zum echten Datum vergangene Gottesdienste gibt, teils erfasst. „Neuer Plan“ übergibt die Zählung.
3. **Dialog `WerWarDa`, Leitung:** Einstieg über „Bitte erledigen“ und den Reiter „Plan“, Tests.
4. **Obermini auf `/minis`:** Knopf in der DienstKarte, „Danke, eingetragen“, Tests.
5. **Gerechtigkeit in „Minis“ und Vorschläge im Eintragen-Dialog,** Tests.
6. **Suche „Wann ist … dran?“** im Reiter „Plan“, Tests.
7. **Prüfliste, E2E und Sichtung:**
   - neuer Eintrag in der Prüfliste
   - E2E nach Spezifikation §6, Projekte handy und pc
   - Screenshots bei 390 und 1440 px nach `.superpowers/sdd/2026-11-17-rework-p9f1-minis-leitung/`
   - jedes Bild ansehen und nachbessern

## Vor dem letzten Commit

- Prettier und ESLint auf alle geänderten Dateien
- `icons.spec.ts` und `bilder.spec.ts`
- betroffene vitest-Dateien (`--maxWorkers=2`), dazu `glocke.svelte.spec.ts` und die bestehenden Minis-Tests
- betroffene E2E, Projekte handy und pc

## Bericht

Kurz und abschnittsweise:
- Commits
- umgestellte Testerwartungen
- Abweichungen mit Begründung
- Datenschutz-Punkte
- Screenshots
- was getestet wurde und was nicht
