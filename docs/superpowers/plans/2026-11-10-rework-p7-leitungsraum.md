# Rework P7 – Leitungsraum: Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Der Leitungsraum wird ein dichtes Dashboard: links die Aufgaben-Karte (Zahl + Pillen) neben „Als Nächstes“ und darunter die Bereichskacheln, rechts die klebende Woche. Am Handy ist alles einspaltig.

**Architecture:** Die neue Komponente `AufgabenKarte.svelte` (reine Darstellung, Props) und optional `AlsNaechstes.svelte`. Die Route `routes/leitung/+page.svelte` ordnet in einem CSS-Grid an. `lib/leitung.ts` bekommt `kurz`. Keine Logikänderung in `aufgabenJetzt`.

**Tech Stack:** SvelteKit 2, Svelte 5 (Runen), TypeScript, vitest (Node und Browser), Playwright.

**Spezifikation (verbindlich):** `docs/superpowers/specs/2026-11-10-rework-p7-leitungsraum-design.md`

## Global Constraints

- Nicht anfassen: `routes/+page.svelte`, `lib/demo/aufgabenJetzt.svelte.ts`, `BottomSheet`, `Landschaft` und `neuigkeiten` (P6 läuft parallel bei Fable), andere `/leitung/*`-Seiten.
- Texte auf Deutsch: „Bitte erledigen“, „offen“, „dringend“, „+ {n} weitere“, „Alles erledigt“, „Als Nächstes“, „Diese Woche nichts geplant“, „Meine Kinder“, „{Vornamen} · {n} offen“ bzw. „· alles erledigt“.
- Klickziele mindestens 44 px, kein `transform` bei Hover/Active, Status nie nur über Farbe, Icons aus `lib/icons.ts`.
- Breakpoint 960 px wie die Shell. Keine starren Spaltenzahlen, die bei Zwischengrößen brechen.
- Tests: `npx vitest --run --maxWorkers=2`, Playwright nur einzeln (`leitung.e2e.ts`, `doppelrolle`-Specs, `glocke.e2e.ts`, `bereiche.e2e.ts`). Port 4173 belegt → eigene Config auf 4174, danach löschen.
- Commits je Task, nur explizite Pfade. Die Nachricht endet mit:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_014ESq5572wQtSHGhMWRuBPA`

---

### Task 1: `kurz` an den Leitungsaufgaben

**Files:** Modify `apps/web/src/lib/leitung.ts` (Typ `Aufgabe` Z. ~67, `aufgaben()` Z. ~92); Test `apps/web/src/lib/leitung.spec.ts`

**Produces:** `export type Aufgabe = { id: string; text: string; kurz?: string; pfad: string; dringend?: boolean };`

- [ ] Failing Tests: für jede Aufgaben-ID aus `aufgaben()` ein erwartetes `kurz`, nicht leer und höchstens 28 Zeichen. Die bestehenden `toEqual`-Erwartungen ergänzen (`kurz` mit aufnehmen oder `toMatchObject` nutzen).
- [ ] Rot sehen, umsetzen, grün. Dazu `npx vitest --run --maxWorkers=2 src/lib src/routes` (Glocke und Meldungen unverändert grün, `text` unverändert).
- [ ] Commit `feat(leitung): Kurztexte für Aufgaben-Pillen (Rework P7)`.

### Task 2: `AufgabenKarte` und „Als Nächstes“

**Files:** Create `apps/web/src/lib/components/leitung/AufgabenKarte.svelte`, `.../AlsNaechstes.svelte`, `.../aufgaben-karte.svelte.spec.ts`

**Interfaces:**
- `AufgabenKarte` Props: `{ aufgaben: Aufgabe[] }` (dringende zuerst sortiert die Karte selbst, stabil). Höchstens 6 Pillen, danach ein Knopf „+ n weitere“ (`aria-expanded`, `aria-controls`).
- `AlsNaechstes` Props: `{ termin: KalenderTermin | undefined }`, Link auf `/kalender`.

- [ ] Failing Komponententests laut Spezifikation §5.
- [ ] Rot sehen, umsetzen (Layout der Karte: Zahl-Block links, Pillen-Bereich rechts mit `flex-wrap`; unter ca. 420 px Kartenbreite steht die Zahl oben, per Container Query oder Flex-Wrap).
- [ ] Grün, `npm run check`, `npm run lint`.
- [ ] Commit `feat(leitung): Aufgaben-Karte mit Pillen und Als Nächstes (Rework P7)`.

### Task 3: Route umbauen

**Files:** Modify `apps/web/src/routes/leitung/+page.svelte` (Abschnitte ab Z. ~185: Bitte erledigen, Meine Kinder, Deine Bereiche, Woche; Styles). Tests: `routes/leitung/doppelrolle.svelte.spec.ts`, `routes/leitung.e2e.ts` (bzw. wo die Leitungsraum-E2E liegen, `grep -rln "Bitte erledigen" src`).

- Grid: `.raum { display: grid; grid-template-columns: minmax(0, 3fr) minmax(280px, 2fr); gap; align-items: start }` ab 960 px und ausreichender Breite, sonst eine Spalte. Woche: `position: sticky; top: calc(Kopfleistenhöhe + Abstand); max-height: calc(100dvh − …); overflow-y: auto`.
- Kachel „Meine Kinder“ in `bereiche` einreihen (nur mit `mitKindern`), Zeile aus Vornamen (`kinderDesKontos()` o. ä., wie bisher im Abschnitt genutzt) und `kinderAufgaben.length`.
- Alte Abschnitte „Meine Kinder“ (Liste und „Alle Infos…“) und die breite Aufgabenliste entfernen.

- [ ] Bestehende Tests anpassen bzw. ergänzen (Kachel bei Katrin, nicht bei Sarah; Pillen statt Liste; 390 px `scrollWidth`; PC zwei Spalten: die Woche steht rechts neben den Aufgaben, Prüfung über `boundingBox`).
- [ ] Umsetzen, `npx vitest --run --maxWorkers=2`, `npm run check`, `npm run lint`. Playwright einzeln: leitung, doppelrolle-E2E (falls vorhanden), glocke, bereiche.
- [ ] Commit `feat(leitung): Leitungsraum als Dashboard mit zwei Spalten (Rework P7)`.

## Nach den Tasks (Controller)

Review mit Zustands- und Layout-Prüfung, Sichtung in Brave und bei 390 px, `docs/STAND.md`, PR, CI, Merge.
