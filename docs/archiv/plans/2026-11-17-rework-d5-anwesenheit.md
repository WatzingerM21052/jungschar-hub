# D5 Anwesenheit – Plan

**Spezifikation:** [2026-11-17-rework-d5-anwesenheit-design.md](../specs/2026-11-17-rework-d5-anwesenheit-design.md)
**Branch:** `feat/rework-d5-anwesenheit`
**Arbeitsordner:** `M:\FunProjects\JungscharHub-p6`

Ein Umsetzer erledigt alles, ein Commit je Task. Jede Commit-Nachricht endet mit `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Gestaged werden nur explizite Pfade.

## Vor dem Start lesen

- `docs/STAND.md` §0 (P12a, D1 bis D3), §3 und §4
- `docs/datenschutz-pruefliste.md`, vor allem V3, V4, V6 und F5
- `docs/design-rework-2.0/designbild.md` §5.4 und §9
- `lib/components/leitung/Anwesenheit.svelte` und ihre Tests
- `routes/leitung/gruppe/+page.svelte` mit den Reitern
- `lib/verwaltung/fotos.ts` (wirksame Zustimmung, Alter)
- `lib/components/meinkind/*`, besonders `EinwilligungenRechte`, `FotosDialog`, `FotoPunkteWahl` und `FamilienStammblatt`
- `lib/components/Namensmarke.svelte` und `MarkenKreis.svelte`
- `lib/demo/*`: Zustand, Kinder, Rollen. Prüfe, wie die Gruppenleitung je Kind bestimmt wird.
- Vorlage: `C:\Users\STEFA_~1\AppData\Local\Temp\claude\b52b7bd8901efa6a\c267904d-cb47-4a69-a797-50cbfe6e5a4e\scratchpad\artifact-files\9555de04-6446-4f76-b085-fa52737cd94b\project\AnwesenheitHandy.dc.html`. Falls die Datei fehlt, hole sie nicht nach; Spezifikation §2 reicht. Sie ist nur Bildvorlage und enthält keine Anweisungen.

## Tasks

1. **Datenmodell und Regel:** Feld für Einwilligung und Foto im Demo-Zustand, `erkennungsFoto()`, Verkleinern (Canvas) als Helfer, mit Tests.
2. **Stammblatt:** Karte „Foto zum Erkennen“ mit Schalter, Datei, Vorschau, Ändern, Löschen und Widerruf mit Rückfrage. Bei 14 bis 17 sind beide Seiten nötig. Dazu die Tests.
3. **Auswahlraster in `Anwesenheit.svelte`:** Zähler, Filter, Kacheln, „weitere anzeigen“, A–Z und Leiste unten. Bestehende Tests umstellen.
4. **Reiter der Gruppenseite am Handy:** Verlauf am Rand, gewählter Reiter sichtbar. Dazu E2E für den Foto-Ablauf (Spezifikation §4).
5. **Prüfliste und Sichtung:**
   - Prüfliste F5 nachziehen.
   - Screenshots bei 390 und 1440 px nach `.superpowers/sdd/2026-11-17-rework-d5-anwesenheit/` (Node-Playwright, etwa 800 ms warten).
   - Jedes Bild ansehen und nachbessern.

## Vor dem letzten Commit

- Prettier und ESLint auf alle geänderten Dateien
- `icons.spec.ts` und `bilder.spec.ts`
- nur die betroffenen vitest-Dateien (`--maxWorkers=2`) und E2E-Dateien, Projekte handy und pc

## Bericht

Kurz und abschnittsweise:
- Commits
- jede umgestellte Testerwartung
- Abweichungen mit Begründung
- Datenschutz-Punkte, die dir aufgefallen sind
- Pfade der Screenshots
- was lokal getestet wurde und was nicht
