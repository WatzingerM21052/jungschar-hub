# Plan P9a: Minis nach Dienstwochen – Modell und Ansicht

**Spezifikation:** [2026-11-14-rework-p9a-minis-design.md](../specs/2026-11-14-rework-p9a-minis-design.md) · **Branch:** `feat/rework-p9a-minis` · **Worktree:** `M:\FunProjects\JungscharHub-p6`

Ein Umsetzer, ein Commit je Task, nur explizite Pfade stagen. `npm run check` läuft im Worktree nicht; Typfehler fallen erst in der CI auf. Darum vor jedem Commit die geänderten Dateien sorgfältig lesen und gezielt testen: `npx vitest run <dateien> --maxWorkers=2` (RAM), E2E nur betroffene Dateien.

## Task 1: Daten und Zustand

- `lib/demo/termine.ts`: `KalenderTermin.gottesdienst?: true`, `feiertag?: true`; bestehende Pfarrgottesdienste markieren; Werktagsmessen, Allerseelen 2.11., Maria Empfängnis 8.12., Heiliger Abend/Christtag/Stefanitag, Gottesdienste bis Mitte Jänner ergänzen. Bestehende Kalender-Tests prüfen und bei Bedarf bewusst anpassen.
- `lib/demo/verwaltung.ts`: erfundene Mini-Kinder ergänzen (15 fixe, ≥3 Oberminis, ein Geschwisterpaar mit gemeinsamem Eltern-Konto, 2 in Vorbereitung). Keine Verwaltungs-Hinweise auslösen. Zähler-Tests (`verwaltung.spec.ts`, `protokollStart.spec.ts` u. a.) bewusst anpassen, mit Kommentar.
- `lib/demo/minis.ts` neu: Startmerkmale (`obermini`, `inVorbereitung` je Kind-ID), `minisAus(kinder, merkmale)` → `Mini[]` (Familie = erstes Eltern-Konto bzw. `selbst`-loses Kind ohne Familie), `gottesdiensteAus(termine)`, Start-Dienstwochen über `vorschlag()` (veröffentlicht, ab 11.10.2026, Weihnachtswoche `alle`), Start-Vertretungen und Start-Zeiträume. Alte Exporte entfernen.
- `lib/demo/zustand.svelte.ts`: `dienstwochen`, `vertretungen`, `zeitraeume`, `minisMerkmale` statt `dienstplan`, `tausch`, `zugesagt`; Zurücksetzen anpassen.
- `demoJetzt()` (Stichtag + Uhrzeit) an passender Stelle (`termine.ts` neben `demoStichtag`).
- `meineMinis()` liefert Kind-IDs (Aufrufer anpassen) oder neue `meineMiniIds()`; Vornamen nur noch zur Anzeige.
- Test `lib/demo/minis.spec.ts`: Invariante für jeden Stichtag 13.10.–12.12. (Spez. §2), Teams, Oberminis je Woche, Geschwister zusammen.
- **Commit:** „P9a Task 1: Minis als Kinder, Dienstwochen, Vertretungen und Zeiträume im Demo-Zustand“

## Task 2: Aktionen mit Rollenprüfung

- `lib/demo/minisAktionen.svelte.ts` neu nach Spez. §3.
- `lib/demo/minisAktionen.spec.ts`, `minisRolle.spec.ts`: Positiv- und Negativtests je Aktion (fremdes Kind, Eltern vs. Leitung, Leitung ohne Minis-Recht wie Katrin, vergangener Gottesdienst, bereits bestätigt, doppelte Meldung, Zeitraum erzeugt Ersatz-Meldungen und Umkehr entfernt sie).
- **Commit:** „P9a Task 2: Aktionen für Ich-kann-nicht, Vertretung und Zeiträume mit Rollenprüfung“

## Task 3: Aufrufer

- `lib/aufgaben.ts` (`dienstAufgaben` ohne Zusagen; `naechsterDienst` → nächster Gottesdienst der eigenen Dienstwoche), `lib/leitung.ts` (`freieDienste` → offene Vertretungen kommender Gottesdienste, `wartendeTausche` → wartende Vertretungen), `lib/demo/aufgabenJetzt.svelte.ts`, `lib/meldungen.ts`/`meldungenStart.ts`/`meldungenAktionen`, Startseite, `/aktivitaeten`, Leitungsraum, `organisation`, `navigation`, `icons`, `wortschatz` (Glossar neu: Dienstwoche, Team, Obermini, Minis in Vorbereitung, Vertretung).
- Texte: „Tausch“ → „Vertretung“, keine liturgischen Aufgaben.
- Alle zugehörigen Specs anpassen.
- **Commit:** „P9a Task 3: Startseite, Aktivitäten, Leitungsraum, Glocke und Aufgaben auf Dienstwochen“

## Task 4: Seite „Minis“

- `routes/minis/+page.svelte` nach Spez. §4: Reiter „Meine Wochen“ · „Plan“ · „Vertretung (n)“, Karte „Wann ich nicht kann“, Bestätigungsdialoge (`Bestaetigung.svelte`), 24-Stunden-Hinweis, Feiertage hervorgehoben, Tabelle am PC / Liste am Handy, 44-px-Ziele, keine transform-Hover.
- `routes/minis/minis.svelte.spec.ts` neu.
- **Commit:** „P9a Task 4: Seite Minis mit Dienstwochen, Plan, Vertretung und Zeiträumen“

## Task 5: Leitung und E2E

- `routes/leitung/minis/+page.svelte` nach Spez. §5 (Vertretungen bestätigen/ablehnen, Plan lesend mit Hinweis-Pillen).
- Komponenten-Test dazu; betroffene E2E (`glocke`, `leitung`, `startseite`, `bereiche`, `navigation`, `erklaeren` …) anpassen und gezielt laufen lassen.
- Am Ende: `rg "dienstplan|demo\.tausch|Tauschanfrage|Dienstrolle|dienstSchluessel|zugesagt|minisDerGruppe|miniBegriff|Leuchter|Weihrauch|Schiffchen" apps/web/src` → nur noch gewollte Treffer (z. B. Wortschatz-Key `minisDienstplan`, Begründungskommentare).
- **Commit:** „P9a Task 5: Leitung bestätigt Vertretungen, Plan lesend, E2E angepasst“
