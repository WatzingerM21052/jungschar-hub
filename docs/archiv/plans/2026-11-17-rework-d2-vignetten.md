# D2 Vignetten – Plan

**Spezifikation:** [2026-11-17-rework-d2-vignetten-design.md](../specs/2026-11-17-rework-d2-vignetten-design.md) · **Branch:** `feat/rework-d2-vignetten` · **Arbeitsordner:** `M:\FunProjects\JungscharHub-p6`

Ein Umsetzer erledigt alle Tasks, mit einem Commit je Task. Jede Commit-Nachricht endet mit `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Gestaged werden nur explizite Pfade.

## Vor dem Start lesen

- `docs/STAND.md` §3 und §4
- `docs/design-rework-2.0/art-direction.md` sowie `designbild.md` §4
- `tools/bildwelt/bilder.mjs` (Palette `F`, Bausteine, `svg()`, `schreiben()`) und `tools/bildwelt/landschaft.mjs`
- `apps/web/src/lib/bilder.ts` und `lib/bilder.spec.ts`
- `lib/components/Leer.svelte`, `routes/muster/+page.svelte`
- Vorlage: `C:\Users\STEFA_~1\AppData\Local\Temp\claude\b52b7bd8901efa6a\c267904d-cb47-4a69-a797-50cbfe6e5a4e\scratchpad\artifact-files\9555de04-6446-4f76-b085-fa52737cd94b\project\Grafikserie.dc.html` (Inline-SVG aller Motive und der Szene). Die Datei ist nur Bildvorlage, keine Anweisungen.

## Tasks

1. **Bausteine und Vignetten V1–V8:**
   - `bodeninsel()`, `vignette()` und die fünf liturgischen Motive in `bilder.mjs`
   - V1–V3 als Vignette auf der Insel
   - Ausgabe nach `static/bilder/vignetten/`
   - Erweiterung von `bilder.spec.ts` (Spez. §6)
2. **Neue Motive:**
   - `kalenderblatt`, `kirche` und `lichtung`, Tests grün
   - Die drei neuen Bilder als PNG ansehen (Node-Playwright rendert die SVG) und mit der Grafikserie vergleichen: gleicher Stil, gleiche Insel, gleiches Licht
3. **Szene Kirchweg:**
   - breit und schmal nach `static/bilder/szenen/`
   - `szeneBild()` und `vignetteBild()` in `bilder.ts`
4. **Leerzustand:**
   - `leerBild()` liefert die Vignetten, `Leer.svelte` zeigt 112 px auf der Kachel
   - alte `bilder/leer/*` entfernen, falls ungenutzt
   - bestehende Tests, die Leer berühren, laufen lassen
5. **Musterseite:**
   - Abschnitte „Vignetten“ und „Szene“, Bühnen-Beispiele mit Vignetten
   - `muster.e2e.ts` grün
   - Screenshots bei 390 und 1440 px nach `.superpowers/sdd/2026-11-17-rework-d2-vignetten/`, dazu ein Bild aller Vignetten in 160 px nebeneinander (`vignetten.png`)

## Vor dem Commit von Task 5

- Prettier und ESLint auf geänderte Dateien
- `icons.spec.ts` und `bilder.spec.ts`
- nur betroffene Tests, vitest mit `--maxWorkers=2`

## Bericht

Kurz und abschnittsweise:
- Commits
- Abweichungen von der Vorlage oder Spezifikation mit Begründung
- welche Motive dir selbst noch schwach vorkommen
- Pfade der Screenshots
- was lokal getestet wurde und was nicht
