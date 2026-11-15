# Plan P9b: Minis – neuer Plan, Minis pflegen, Vertretung von Hand, Druckansicht

**Spezifikation:** [2026-11-15-rework-p9b-minis-design.md](../specs/2026-11-15-rework-p9b-minis-design.md) · **Branch:** `feat/rework-p9b-minis` · **Worktree:** `M:\FunProjects\JungscharHub-p6`

Ein Umsetzer, ein Commit je Task, nur explizite Pfade stagen. Vor jedem Commit `npx prettier --check` und `npx eslint` auf die geänderten Dateien, sonst bricht die CI am Lint. `npm run check` läuft im Worktree nicht: Typen sorgfältig halten. Tests gezielt mit `npx vitest run <dateien> --maxWorkers=2`, E2E nur betroffene Dateien auf eigenem Port.

## Task 1: Zustand und Aktionen

- `lib/demo/zustand.svelte.ts`: `minisEntwurf` (Teams, Wochen, angepasste Wochen-IDs, Start, Anzahl) und `minisFamilien` (Hand-Verbindungen), Zurücksetzen anpassen.
- `lib/demo/minis.ts`: `minisAus` berücksichtigt Hand-Familien. Dazu eine Hilfe, die Entwurfswochen aus den Teams neu berechnet und dabei angepasste Wochen behält.
- `lib/demo/minisAktionen.svelte.ts` (oder `minisPlanAktionen.svelte.ts`), jeweils mit `darfPlanFuehren`:
  - `entwurfErstellen(ab, anzahl)`, `entwurfVerwerfen()`
  - `miniInTeamVerschieben(kindId, team)` (Geschwister gemeinsam)
  - `wocheAnpassen(wocheId, minis, alle)`
  - `planVeroeffentlichen()` (hängt an und legt eine Glocken-Meldung an)
  - `merkmalSetzen(kindId, 'obermini' | 'inVorbereitung', wert)` (Ausschluss beider)
  - `geschwisterVerbinden(a, b)`, `geschwisterLoesen(kindId)`
  - `vertretungEintragen(vertretungId, kindId)` (sofort bestätigt, nur wenn `uebernahmeMoeglich`)
  - Rückgabe jeweils `Umkehr`, wo sinnvoll.
- Tests: Positiv- und Negativfälle je Aktion. Veröffentlichte Wochen bleiben unverändert. Veröffentlichen hängt nur hinten an.
- **Commit:** „P9b Task 1: Entwurf, Merkmale, Hand-Familien und Vertretung eintragen mit Rollenprüfung“

## Task 2: Reiter „Neuer Plan“

- `routes/leitung/minis/+page.svelte` bekommt vier Reiter. „Neuer Plan“ als eigene Komponente unter `lib/components/minis/` nach Spez. §2: Kopf, Team-Karten mit Verschieben-Dialog, Wochenliste mit Hinweisen und Anpassen-Dialog, Knöpfe mit Bestätigungsdialogen.
- Komponenten-Test.
- **Commit:** „P9b Task 2: Neuer Plan mit Teams, Wochen-Ausnahmen und Veröffentlichen“

## Task 3: Reiter „Minis“ und Vertretung von Hand

- Komponente für den Reiter „Minis“ nach Spez. §3 (Merkmale, Geschwister verbinden/lösen, Zeiträume je Mini).
- Im Reiter „Vertretungen“: „Jemanden eintragen“ nach Spez. §4.
- Komponenten-Tests.
- **Commit:** „P9b Task 3: Minis pflegen und Vertretung von Hand eintragen“

## Task 4: Druckansicht, E2E, Screenshots

- Knopf „Drucken oder als PDF“ im Reiter „Plan“ auf `/minis` und `/leitung/minis`, dazu das Druck-CSS nach Spez. §5.
- E2E: Markus erstellt einen Entwurf, verschiebt einen Mini und veröffentlicht. Danach sieht Familie Berger die neuen Wochen. Betroffene bestehende E2E anpassen und gezielt laufen lassen.
- Screenshots bei 390 und 1920 px sowie ein PDF der Druckansicht in den Scratchpad-Ordner `bilder/p9b/`.
- **Commit:** „P9b Task 4: Druckansicht und E2E“
