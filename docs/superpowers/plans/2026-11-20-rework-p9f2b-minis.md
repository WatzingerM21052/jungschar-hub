# P9f2b Minis: Gewand, Ferien, Abschied, Verlauf – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Zuerst die beiden Minis-Seiten neu aufteilen (Block 0: schmaler Kopf, zwei Spalten, Zeitleiste „Demnächst“, „Bitte antworten“, „Meine Minis“ mit Dialogen, feste Dialog-Größen). Dann den Minis-Bereich um vier Dinge erweitern:
- Gewandgröße je Mini mit der Meldung „wird zu klein“ und die Karte „Vor dem Dienst“.
- OÖ-Schulferien im Plan, eine Ferien-Abfrage an die Familien und eine gerechte Team-Reihenfolge in den Ferien.
- Den Abschied eines Minis: melden, bestätigen, mit Folgen und Dankesblatt.
- Einen Verlauf je Mini mit Filter, Suche und Druck. Dabei geht nichts Wichtiges verloren.

**Architecture:** Wie in P9f1 und P9f2a:
- **Reine Regeln** liegen in `apps/web/src/lib/minis/*.ts`, ohne Zustand. `jetzt` und `heute` kommen dort immer von außen.
- **Aktionen der Testversion** liegen in `apps/web/src/lib/demo/*.svelte.ts`. Jede Aktion prüft selbst die Rechte (Leitung: `darfPlanFuehren`, Familie: `istMeinMini`) und gibt bei Erfolg eine `Umkehr` für „Rückgängig“ zurück, sonst `null`.
- **Oberfläche:** Kleine Komponenten unter `apps/web/src/lib/components/minis/`. Die beiden großen Seiten `/minis` und `/leitung/minis` bekommen nur die Einbindung.
- **Daten:** Gewand und Abschied sind Merkmale je Kind (`MiniMerkmale`). Die Geschichte steht in eigenen, nie gelöschten Listen im Demo-Zustand. Der Verlauf leitet alles aus vorhandenen Daten ab und speichert nichts doppelt.

**Tech Stack:** SvelteKit (statisch vorgerendert, `prerender = true`), Svelte 5 Runes, TypeScript, vitest (Einheitstests und Browser-Komponententests mit vitest-browser-svelte), Playwright (Projekte `handy` und `pc`).

**Spezifikation (verbindlich):** `docs/superpowers/specs/2026-11-20-rework-p9f2b-minis-design.md`

## Global Constraints

- Arbeitsordner `M:\FunProjects\JungscharHub\code\p6`, Branch `feat/rework-p9f2b-minis` (aufgesetzt auf P9f2a #143). Den Branch nicht wechseln. Alle Befehle laufen in `apps/web`, außer `git`.
- **Git:**
  - Nur explizite Pfade stagen (nie Ordner, nie `git add -A`/`.`), vor dem Push `git show --stat`.
  - Push und Fetch mit `git -c http.sslBackend=schannel …`.
  - Jeder Commit endet mit den zwei Zeilen
    ```
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
    Claude-Session: https://claude.ai/code/session_014ESq57c6iiETuz7E1yfHMW
    ```
- **Vor jedem Commit:**
  - `npx prettier --write <Dateien>` und `npx eslint <Dateien>` auf die geänderten Dateien.
  - `npm run check` muss mit 0 Fehlern durchlaufen.
- **Tests:**
  - vitest immer mit `--maxWorkers=2`, z. B. `npx vitest run --maxWorkers=2 src/lib/minis/ferien.spec.ts`.
  - Testläufe nacheinander, nie zwei vitest- oder Playwright-Läufe gleichzeitig.
  - Playwright: `npx playwright test <Datei>` (beide Projekte `handy` und `pc`).
- **`icons.spec.ts`:** Die Zeichen → › ‹ ← ✓ ⋯ × ✕ und Emoji dürfen in `.svelte`-Dateien nicht als sichtbarer Text stehen. Dafür gibt es die `Icon`-Komponente (`check`, `ellipsis`, `x`, `chevron-right`).
- **Designbild:**
  - Status immer als Farbe + Icon + Wort (`MinisStatus`), Ziele mindestens 44 px.
  - **Keine `transform`-Effekte** (auch nicht bei `:hover`/`:active`) und keine hüpfenden Knöpfe.
  - Bausteine: `Knopf` (haupt/neben/leise/gefahr), `ErfolgKnopf`, `Zeile`, `Datumsmarke`, `InfoBox`, `Bestaetigung`, `MehrMenue`, `FilterChips`, `MinisStatus`, `Erklaerung` (ⓘ).
  - Bilder nur nach Designbild §9.2.
- **Rückmeldung bei jedem Knopf** (User 20.11.):
  - Folgenreiche Schritte (Abschied bestätigen, Verabschieden, „Kommt zurück“, „Doch nicht“, Ferien entfernen/zurücksetzen, Abfrage starten/beenden) laufen über einen Rückfrage-Dialog (`Bestaetigung`). „Abbrechen“ ändert nichts.
  - Alles Leichte läuft über `ErfolgKnopf` mit `ansage` (Pflicht) und `pruefen` (die passende `darf…`-Funktion).
  - Dazu kommt immer die Meldung `melden(text, { rueckgaengig })` aus `#lib/meldung.svelte.ts`.
- **Glocke** (`melden` aus `zustand.svelte.ts`, im Code als `glockeMelden` importiert):
  - Die Texte nennen nie einen Namen (E-P9e-6).
  - Wie die bestehenden Glocken und Infos: Familien in ihr-Form („ihr“, „euch“), weil ein Text an alle Konten der Familie geht.
- **Personen:** Nur die erfundenen Demo-Vornamen, nie echte Namen. Personen stehen in Logik und Zustand immer mit ihrer ID.
- **Nichts Wichtiges geht verloren** (Prüfliste L15): Minis-Daten werden nicht gelöscht. Ausnahme bleiben Notiz und Anhang der Extra-Dienste (`extraBereinigt`, P9f2a).
  - Zurückgezogene Familien-Meldungen (Gewand, Abschied vor der Bestätigung) dürfen entfallen; sie sind keine Geschichte.
- **Zeitstempel:** Neue Zeitstempel im Zustand (`am`, `gemeldetAm` …) sind lokale Zeit `JJJJ-MM-TTTHH:MM` aus `jetztLokal()`, Tage sind `JJJJ-MM-TT`. Nur Glocken-Meldungen haben ISO-Zeit (macht `melden` selbst).
- **Svelte kürzt Leerraum an Blockrändern:** Trenner als Ausdruck (`{TRENNER}` mit `const TRENNER = ' · '`).
- **Startzahlen bleiben gleich:** Mit den Startdaten gibt es keine offene Gewand-Meldung, keinen offenen Abschied und keine offene Ferien-Abfrage. „Heute (2)“ und „Zwei Dinge warten auf euch.“ bleiben, ebenso „Gesucht (n)“ auf `/minis`.
- **Neue Seiten mit Parameter:** `+page.ts` mit `entries` aus `startKinder` und `load` wie in `src/routes/mehr/kinder/[kind]/+page.ts`. Ob man das Kind sehen darf, prüft die Seite selbst.
- **Demo-Zustand im E2E:** Er lebt nur im Tab. In E2E-Tests mit mehreren Rollen nie neu laden (`page.goto`) zwischen den Schritten. Gewechselt wird mit `kontoWechseln` und Navigation, Muster `alsMarkusZumPlan` in `src/routes/minis-extras.e2e.ts`.

## Dateien

| Datei | Aufgabe | Task |
|---|---|---|
| `src/lib/minis/gewand.ts` (neu) + `.spec.ts` | Größen, Texte, Gewand-Meldung | 1 |
| `src/lib/minis/vordienst.ts` (neu) + `.spec.ts` | Karte „Vor dem Dienst“: welche Woche, Text, Oberminis | 1 |
| `src/lib/demo/minis.ts` | `MiniMerkmale` (`gewand`, `ausgeschieden`), Startgrößen, `minisAus` mit `heute`, `MiniZeitraum.ausAbfrage` | 1, 6, 9 |
| `src/lib/demo/minisPlanAktionen.svelte.ts` (+ `.spec.ts`) | `Merkmal` eingeengt, `merkmaleSchreiben` behält Daten; Ferien im Vorschlag; Merkmal-Verlauf | 1, 6, 13 |
| `src/lib/demo/zustand.svelte.ts` | neue Felder (siehe Interface-Index) | 2, 6, 10, 13 |
| `src/lib/demo/minisGewand.svelte.ts` (neu) + `minisGewand.spec.ts` | Gewand- und „Vor dem Dienst“-Aktionen | 2 |
| `src/lib/minis/leitung.ts` (+ `leitung.spec.ts`) | „Bitte erledigen“: Arten `gewand`, `abschied`, `erledigenStart` | 2, 10 |
| Block 0 (Details je Task) | `Bestaetigung` (Größen), `Stepper`, `Ablagefeld`, `icons.ts`, `MinisKopf`, `ErledigenZeile`, `Namensmarke` (Stern), `lib/minis/demnaechst.ts` + `symbole.ts` + `antworten.ts`, `Demnaechst`, `DemnaechstDialog`, `ExtraDialog`/`ProbeDialog` (Umbau), `BitteAntworten`, `GesuchtHinweis`, `DienstKarte` (kompakt), `ZeitraeumeDialog`, `VergangeneDialog`, `src/routes/minis-dialoge.e2e.ts`; gelöscht: `ExtrasLeitung`, `ProbenTeil` | T0a–T0h |
| `src/lib/components/minis/MeineMinis.svelte` (neu in T0g) | `/minis`: „Meine Minis“ mit Chips und ⋯; später Gewand, Abschied, Verlauf | T0g, 3, 11, 14 |
| `src/lib/components/minis/GewandDialog.svelte` (neu) | Familie: Gewand ansehen und „wird zu klein“ | 3 |
| `src/lib/components/minis/VorDemDienst.svelte` (neu) | Karte „Vor dem Dienst“ (auch als Vorschau) | 3 |
| `src/lib/components/minis/VorDienstEinstellung.svelte` (neu) | Leitung: Text der Karte bearbeiten | 4 |
| `src/lib/components/minis/p9f2b.svelte.spec.ts` (neu) | Komponententests aller neuen Komponenten | 3, 4, 7, 8, 11, 12, 14 |
| `src/lib/components/minis/MinisPflegen.svelte` (+ `minis-pflegen.svelte.spec.ts`) | Gewand, Einstellungen, Verabschieden, Ehemalige, Verlauf-Link | 4, 11, 14 |
| `src/lib/minis/ferien.ts` (neu) + `.spec.ts` | Ferientabelle OÖ, Ferienwochen, Abfrage-Regeln, `ferienBisher` | 5 |
| `src/lib/minis/dienstwochen.ts` (+ `.spec.ts`) | `teamReihenfolge`, `ferienLast`, `ferienHinweise`, `vorschlag` mit Ferien | 5 |
| `src/lib/demo/minisFerien.svelte.ts` (neu) + `minisFerien.spec.ts` | Ferien pflegen, Abfrage, Antworten, Erinnern | 6 |
| `src/lib/demo/minisAktionen.svelte.ts` (+ `.spec.ts`) | `zeitraumEintragen(…, ausAbfrage?)`, `istMeinMini` nur aktiv, `alleMinisMitEhemaligen`, `planZeitraeume` | 6, 9 |
| `src/lib/demo/minisExtras.svelte.ts` (+ `.spec.ts`) | `zeitraumMitExtras(…, ausAbfrage?)`, `extrasNachAbschied` | 6, 10 |
| `src/lib/components/minis/FerienPflege.svelte` (neu), `FerienAbfrageLeitung.svelte` (neu) | Leitung: Ferien und Abfrage im Reiter „Neuer Plan“ | 7 |
| `src/lib/components/minis/NeuerPlan.svelte` (+ `neuer-plan.svelte.spec.ts`) | Marke „Ferien“, Team-Hinweis, Einbindung | 7 |
| `src/lib/components/minis/FerienAbfrageDialog.svelte` (neu) | Familie: „Seid ihr in den Ferien weg?“ aus „Bitte antworten“ | 8 |
| `src/lib/minis/abschied.ts` (neu) + `.spec.ts` | Abschied: Regeln, Folgen, Texte, Dank-Zeitraum | 9 |
| `src/lib/minis/gerechtigkeit.ts` (+ `.spec.ts`) | `einsaetze` mit `seit` | 9 |
| `src/lib/demo/minisAbschied.svelte.ts` (neu) + `minisAbschied.spec.ts` | Abschied-Aktionen und Dankesblatt-Daten | 10 |
| `src/lib/demo/minisAnwesenheit.svelte.ts` | `einsaetzeAlle`, `meineMiniZahlen` (T0g), `planZeitraeume` statt `demo.zeitraeume` (10) | T0g, 10 |
| `src/lib/components/minis/AbschiedDialog.svelte` (neu) | Familie: „Hört auf“; Leitung: „Verabschieden“ | 11 |
| `src/lib/components/minis/DankesBlatt.svelte` (neu), `src/routes/minis/danke/[kind]/+page.svelte`, `+page.ts` (neu) | Dankesblatt, A4-Druck | 12 |
| `src/lib/minis/status.ts` (neu) | `StatusTon` als gemeinsamer Typ | 13 |
| `src/lib/minis/verlauf.ts` (neu) + `.spec.ts` | Verlauf je Mini, Zusammenfassung, Filter, Schuljahr | 13 |
| `src/lib/minis/verlauf.testdaten.ts` (neu) | gemeinsame Testdaten für Verlauf-Spec und Komponententest | 14 |
| `src/lib/demo/minisVerlauf.svelte.ts` (neu) + `minisVerlauf.spec.ts` | Verlauf aus dem Zustand, Rechte | 13 |
| `src/lib/components/minis/MiniVerlauf.svelte` (neu) | Verlauf-Ansicht mit Filter, Suche, Druck | 14 |
| `src/routes/minis/verlauf/[kind]/…`, `src/routes/leitung/minis/verlauf/[kind]/…` (neu) | Verlauf-Seiten Familie und Leitung | 14 |
| `src/routes/minis/+page.svelte` (+ `minis.svelte.spec.ts`) | Einbindung Familie | 3, 8, 11, 14 |
| `src/routes/leitung/minis/+page.svelte` (+ `leitung-minis.svelte.spec.ts`) | Einbindung Leitung | 4, 7, 11 |
| `src/routes/minis-p9f2b.e2e.ts` (neu) | E2E Gewand, Ferien, Abschied, Verlauf | 4, 8, 12, 14 |
| `docs/datenschutz-pruefliste.md`, `docs/STAND.md` | L15 ergänzen, Stand | 15, 16 |

Pfade in den Tasks sind relativ zu `apps/web/`, außer bei `docs/…`.

## Interface-Index

Alle neuen bzw. geänderten Exporte mit ihren TypeScript-Typen. Die Tasks verwenden genau diese Namen. Bei Abweichungen gilt dieser Index, die Abweichung muss im Commit-Text stehen.

```ts
// lib/minis/gewand.ts (Task 1)
export const GEWAND_MIN = 100;
export const GEWAND_MAX = 180;
export const GEWAND_SCHRITT = 5;
export const GEWAND_GROESSEN: readonly number[]; // 100, 105, … 180
export const GEWAND_MESSHINWEIS = 'Gemessen wird vom Hals bis knapp über den Knöchel.';
export function istGewandGroesse(n: number): boolean;
export function gewandText(g: number | undefined): string; // '140' | 'nicht bekannt'
export type GewandAenderung = { miniId: string; am: string; groesse: number };
export type GewandErgebnis = { ergebnis: 'neu'; groesse: number } | { ergebnis: 'passt' };
export type GewandMeldung = {
	id: string; miniId: string; am: string;
	/** Größe zur Zeit der Meldung. */ groesse?: number;
	erledigt?: { am: string } & GewandErgebnis;
};
export const gewandOffen: (m: GewandMeldung) => boolean;
export function gewandMeldungTitel(name: string, groesse: number | undefined): string;
export function gewandGlockeText(e: GewandErgebnis): string;

// lib/minis/vordienst.ts (Task 1)
export const VOR_DIENST_MAX = 300;
export const VOR_DIENST_STANDARD: string;
export type VorDienst = { woche: Dienstwoche; minis: string[] };
export function vorDemDienst(e: { wochen: readonly Dienstwoche[]; vertretungen: readonly Vertretung[]; miniIds: readonly string[]; heute: string }): VorDienst | undefined;
export function vorDienstText(text: string | null | undefined): string;
export function vorDienstFehler(text: string): string | null;
export function oberminisDerWoche(w: Pick<Dienstwoche, 'minis' | 'alle'>, minis: readonly Pick<Mini, 'id' | 'obermini'>[]): string[];

// lib/demo/minis.ts (Task 1, 6, 9)
export type MiniMerkmale = { obermini?: true; inVorbereitung?: true; gewand?: number; ausgeschieden?: Ausgeschieden };
export type MiniZeitraum = Zeitraum & { id: string; ausAbfrage?: string };
export function minisAus(kinder, merkmale, hand?, heute?: string): Mini[]; // mit heute: ohne Ausgeschiedene (am <= heute)

// lib/demo/minisPlanAktionen.svelte.ts (Task 1, 6, 13)
export type Merkmal = 'obermini' | 'inVorbereitung';
export function merkmaleSchreiben(kindId: string, m: MiniMerkmale): void; // behält jedes nicht leere Merkmal
export function entwurfFerienHinweise(): FerienHinweis[];
export function istFerienwocheJetzt(beginn: string): boolean;
export function ferienBisherJetzt(): Map<string, number>; // Ferienwochen je Mini, veröffentlichte Wochen der letzten 12 Monate
// (minisFerien.svelte.ts importiert minisPlanAktionen, nicht umgekehrt: keine Ring-Importe)

// Block 0: Exporte stehen je Task T0a–T0h unter „Interfaces“ (Bestaetigung-Props, Stepper, Ablagefeld, MinisKopf, ErledigenZeile,
// demnaechst.ts, symbole.ts, antworten.ts, teamNummern, MeineMinis, MiniChip, MiniZahlen, meineMiniZahlen).

// lib/demo/minisAnwesenheit.svelte.ts (T0g, aus Task 10 vorgezogen)
export function einsaetzeAlle(): Map<string, Einsatz>; // wie einsaetzeJetzt, aber seit '0000-01-01'

// lib/demo/zustand.svelte.ts – neue Felder in startzustand()
minisGewandVerlauf: GewandAenderung[];      // Task 2, startet leer
minisGewandMeldungen: GewandMeldung[];      // Task 2, startet leer
minisVorDienstText: string | null;          // Task 2, null = Standard
minisFerien: Ferien[];                      // Task 6, Kopie von OOE_FERIEN
minisFerienAbfragen: FerienAbfrage[];       // Task 6, startet leer
minisAbschiede: Abschied[];                 // Task 10, startet leer
minisMerkmalVerlauf: MerkmalAenderung[];    // Task 13, startet leer

// lib/demo/minisGewand.svelte.ts (Task 2)
export function gewandVon(kindId: string): number | undefined;               // eigenes Kind oder Leitung
export function gewandSetzen(kindId: string, groesse: number | null): Umkehr | null; // Leitung
export function offeneGewandMeldung(kindId: string): GewandMeldung | undefined; // eigenes Kind oder Leitung
export function darfGewandMelden(kindId: string): boolean;
export function gewandMelden(kindId: string): Umkehr | null;                 // Familie
export function darfGewandZurueckziehen(kindId: string): boolean;
export function gewandZurueckziehen(kindId: string): Umkehr | null;          // Familie
export function offeneGewandMeldungen(): GewandMeldung[];                    // Leitung
export function gewandErledigen(meldungId: string, e: GewandErgebnis): Umkehr | null; // Leitung
export function vorDienstTextSetzen(text: string | null): Umkehr | null;     // Leitung
export type VorDienstSicht = { text: string; woche: Dienstwoche; kinder: { id: string; gewand?: number }[]; oberminis: string[] };
export function vorDienstJetzt(): VorDienstSicht | undefined;                // Familie

// lib/minis/leitung.ts (Task 2, 10)
export type GewandZuErledigen = { meldungId: string; miniId: string; am: string; groesse?: number };
export type AbschiedZuErledigen = { abschiedId: string; miniId: string; am: string; ab: string; grund?: string; nachfragen: boolean };
export type Erledigen = … | ({ art: 'gewand' } & GewandZuErledigen) | ({ art: 'abschied' } & AbschiedZuErledigen);
export function erledigenStart(e: Erledigen): string; // Gottesdienst-Beginn bzw. `am`
export function bitteErledigen(wartend, ohne, gottesdienste, werWarDa = [], extras = [], absprung = [],
	gewand: readonly GewandZuErledigen[] = [], abschied: readonly AbschiedZuErledigen[] = []): Erledigen[];

// lib/minis/ferien.ts (Task 5)
export type Ferien = { id: string; name: string; von: string; bis: string };
export const OOE_FERIEN: readonly Ferien[];
export const FERIEN_TAGE_MIN = 4;
export const FERIEN_NAME_MAX = 40;
export function ferienTage(ferien: readonly Ferien[], beginn: string): number;
export function istFerienwoche(ferien: readonly Ferien[], beginn: string): boolean;
export type FerienWoche = { beginn: string; ferienId: string; name: string; nummer: number };
export function ferienWochen(ferien: readonly Ferien[], von: string, bis: string): FerienWoche[];
export function ferienWocheText(w: FerienWoche): string;
export function ferienFehler(e: { name: string; von: string; bis: string }): string | null;
export type FerienAntwort = { familie: string; miniId: string; wochen: string[]; am: string };
export type FerienAbfrage = { id: string; wochen: string[]; frist: string; gestartet: string;
	antworten: FerienAntwort[]; nirgends: string[]; beendet?: string; erinnert?: string };
export function abfrageOffen(a: FerienAbfrage, heute: string): boolean;
export function fristVorschlag(heute: string, ersterSonntag: string): string | undefined;
export function fristFehler(frist: string, heute: string, ersterSonntag: string): string | null;
export function abfrageStand(a: FerienAbfrage, familien: readonly string[]): { geantwortet: string[]; offen: string[] };
export function abfrageStandText(geantwortet: number, gesamt: number): string;
export function darfErinnern(a: FerienAbfrage, heute: string): boolean;
export function ferienBisher(wochen: readonly Dienstwoche[], ferien: readonly Ferien[], von: string, bis: string): Map<string, number>;
export const tagPunkt: (tag: string) => string; // '2026-11-27' → '27.11.'

// lib/minis/dienstwochen.ts (Task 5)
export function teamReihenfolge(e: { teams: readonly (readonly string[])[]; wochen: readonly string[];
	ferienWochen: ReadonlySet<string>; ferienBisher?: ReadonlyMap<string, number> }): number[];
export function ferienLast(teamJeWoche: Readonly<Record<string, number>>,
	wochen: readonly Pick<Dienstwoche, 'id' | 'beginn' | 'alle'>[], ferienWochen: ReadonlySet<string>, teams: number): number[];
export type FerienHinweis = { team: number; ferien: number; von: number };
export function ferienHinweise(last: readonly number[]): FerienHinweis[];
export function ferienHinweisText(h: FerienHinweis): string; // 'Team 2 hat 3 von 4 Ferienwochen'
// vorschlag(eingabe) bekommt ferienWochen?: ReadonlySet<string>, ferienBisher?: ReadonlyMap<string, number>

// lib/demo/minisFerien.svelte.ts (Task 6)
export function ferienJetzt(): Ferien[];
export type FerienEingabe = { name: string; von: string; bis: string };
export function ferienErgaenzen(e: FerienEingabe): { id: string; umkehr: Umkehr } | null;
export function ferienAendern(id: string, e: FerienEingabe): Umkehr | null;
export function ferienEntfernen(id: string): Umkehr | null;
export function ferienZuruecksetzen(): Umkehr | null;
export function planZeitraum(anzahl?: number): { von: string; bis: string };
export function ferienwochenImPlan(anzahl?: number): FerienWoche[];
export function offeneAbfrage(): FerienAbfrage | undefined;
export function abfrageWochen(a: FerienAbfrage): FerienWoche[];
export function abfrageStarten(frist: string, anzahl?: number): Umkehr | null;
export function abfrageBeenden(): Umkehr | null;
export function darfAbfrageErinnern(): boolean;
export function abfrageErinnern(): boolean;
export type AbfrageStand = { geantwortet: number; gesamt: number; offen: { familie: string; namen: string[] }[] };
export function abfrageStandJetzt(): AbfrageStand | undefined;
export type MeineFerienAbfrage = { abfrage: FerienAbfrage; wochen: FerienWoche[];
	kinder: { miniId: string; wochen: string[] }[]; nirgends: boolean };
export function meineFerienAbfrage(): MeineFerienAbfrage | undefined;
export function darfFerienAntworten(miniId: string): boolean;
export function ferienAntworten(miniId: string, wochen: readonly string[]): Umkehr | null;
export function darfNirgendsWeg(): boolean;
export function nirgendsWeg(): Umkehr | null;

// lib/demo/minisAktionen.svelte.ts (Task 6, 9)
export function zeitraumEintragen(kindId: string, von: string, bis: string, ausAbfrage?: string): Umkehr | null;
export const alleMinis: () => Mini[];               // ab Task 9 nur aktive (heute)
export const alleMinisMitEhemaligen: () => Mini[];  // Task 9, für Namen, Verlauf, Ehemalige
export const istMeinMini: (kindId: string | undefined) => boolean; // ab Task 9 nur aktive
export const istMeinKind: (kindId: string | undefined) => boolean; // Task 9, eigenes Kind, auch ehemalig
export function planZeitraeume(): Zeitraum[];       // Task 10, Zeiträume + Abschiede ab `am`

// lib/demo/minisExtras.svelte.ts (Task 6, 10)
export function zeitraumMitExtras(kindId: string, von: string, bis: string, ausAbfrage?: string): Umkehr | null;
export function extrasNachAbschied(miniId: string, ab: string): Umkehr; // nur aus minisAbschied gerufen

// lib/minis/abschied.ts (Task 9)
export const ABSCHIED_GRUND_MAX = 200;
export type Ausgeschieden = { am: string; gemeldetVon: 'familie' | 'leitung' };
export type AbschiedStand = 'offen' | 'nachfragen' | 'bestaetigt' | 'doch-nicht';
export type Abschied = { id: string; miniId: string; ab: string; grund?: string; von: 'familie' | 'leitung';
	gemeldetAm: string; stand: AbschiedStand; nachgefragtAm?: string; entschiedenAm?: string; zurueckAm?: string };
export function istAusgeschieden(m: { ausgeschieden?: Ausgeschieden } | undefined, heute: string): boolean;
export function abschiedFehler(e: { ab: string; grund?: string }, heute: string): string | null;
export type AbschiedFolgen = { wochen: string[]; abmeldungen: string[]; uebernahmen: string[];
	extrasOffen: string[]; extrasFix: string[] };
export function abschiedFolgen(e: { miniId: string; ab: string; wochen: readonly Dienstwoche[];
	gottesdienste: readonly Gottesdienst[]; vertretungen: readonly Vertretung[];
	extras: readonly ExtraDienst[]; extraTermine: readonly ExtraTermin[] }): AbschiedFolgen;
export function abschiedFolgenText(name: string, f: AbschiedFolgen): string;
export function abschiedTitel(name: string, ab: string, nachfragen: boolean): string;
export function abschiedsZeitraeume(merkmale: Readonly<Record<string, MiniMerkmale>>): Zeitraum[];
export function monatJahr(tag: string): string; // 'September 2022'
export function tagMonat(tag: string): string; // '2026-03-01' → '1. März' (auch für verlauf.ts)
export function dankZeitraum(e: { erster?: string; ab: string }): string;

// lib/minis/gerechtigkeit.ts (T0g, aus Task 9 vorgezogen)
// einsaetze(e) bekommt seit?: string (ISO-Tag; ersetzt die Archivgrenze, '0000-01-01' = alles)

// lib/demo/minisAbschied.svelte.ts (Task 10)
export type AbschiedSicht = Omit<Abschied, 'grund'>;
export function meinAbschied(kindId: string): AbschiedSicht | undefined;   // Familie, ohne Grund
export function darfAbschiedMelden(kindId: string): boolean;
export function abschiedMelden(kindId: string, e: { ab: string; grund?: string }): Umkehr | null;
export function darfAbschiedZurueckziehen(kindId: string): boolean;
export function abschiedZurueckziehen(kindId: string): Umkehr | null;
export function offeneAbschiede(): Abschied[];                             // Leitung, offen + nachfragen
export function abschiedFolgenJetzt(kindId: string, ab: string): AbschiedFolgen | null; // Leitung
export function abschiedBestaetigen(abschiedId: string): Umkehr | null;
export function abschiedNachfragen(abschiedId: string): Umkehr | null;
export function abschiedDochNicht(abschiedId: string): Umkehr | null;
export function verabschieden(kindId: string, ab: string): Umkehr | null;
export function kommtZurueck(kindId: string): Umkehr | null;
export function ehemalige(): Mini[];                                       // Leitung
export function istEhemalig(kindId: string): boolean;
export function hoertAuf(kindId: string): string | undefined;              // bestätigt, Tag kommt noch
export type DankesblattDaten = { name: string; zeitraum: string; dienste: number };
export function dankesblattDaten(kindId: string): DankesblattDaten | null; // eigenes Kind oder Leitung

// lib/minis/status.ts (Task 13)
export type StatusTon = 'wartet' | 'gesucht' | 'fehlt' | 'gut' | 'alle' | 'abgesagt';

// lib/minis/verlauf.ts (Task 13)
export type VerlaufArt = 'dienstwoche' | 'vertretung' | 'extra' | 'probe' | 'meilenstein';
export const VERLAUF_ARTEN: readonly { id: VerlaufArt; wort: string }[];
export type MerkmalAenderung = { miniId: string; am: string; art: 'obermini' | 'inVorbereitung'; wert: boolean };
export type VerlaufTeil = { titel: string; status: string; ton: StatusTon };
export type VerlaufEintrag = { id: string; art: VerlaufArt; am: string; titel: string; ort?: string;
	status: string; ton: StatusTon; schuljahr: string; teile?: VerlaufTeil[] };
export type VerlaufDaten = { jetzt: string; wochen: readonly Dienstwoche[]; gottesdienste: readonly PlanGottesdienst[];
	vertretungen: readonly Vertretung[]; anwesenheiten: readonly MinisAnwesenheit[];
	extras: readonly ExtraDienst[]; extraTermine: readonly ExtraTermin[]; abgesagt: readonly string[];
	proben: readonly { id: string; start: string; titel: string; ort: string; art: ProbeArt }[];
	probenAntworten: readonly ProbenAntwort[]; gewandVerlauf: readonly GewandAenderung[];
	merkmalVerlauf: readonly MerkmalAenderung[]; abschiede: readonly Abschied[] };
export function schuljahrVon(tag: string): string; // '2026-09-01' → '2026/27'
export function verlauf(miniId: string, d: VerlaufDaten): VerlaufEintrag[];
export type VerlaufSumme = { seit?: string; dienste: number; extras: number };
export function verlaufSumme(miniId: string, d: VerlaufDaten): VerlaufSumme;
export function verlaufSummeText(s: VerlaufSumme): string;
export type VerlaufFilter = { arten: readonly VerlaufArt[]; schuljahr: string | null; suche: string };
export function verlaufFiltern(e: readonly VerlaufEintrag[], f: VerlaufFilter): VerlaufEintrag[];
export function schuljahre(e: readonly VerlaufEintrag[]): string[];

// lib/demo/minisVerlauf.svelte.ts (Task 13)
export function darfVerlaufSehen(kindId: string): boolean; // Leitung oder eigenes Kind (auch ehemalig)
export function verlaufJetzt(kindId: string): { name: string; eintraege: VerlaufEintrag[]; summe: VerlaufSumme; ehemalig: boolean } | null;
```

## Entscheidungen des Users (20.11., nach dem ersten Plan)

- **Ferien-Gerechtigkeit bricht den strikten Wechsel nicht:** Es wird nur das Startteam gewählt (Drehungen), bei Gleichstand gilt die bisherige Reihenfolge; ungleiche Last zeigt der Hinweis „Team n hat x von y Ferienwochen“ (Task 5).
- **Glocke beim bestätigten Abschied** an die Familie, ohne Namen: „Der Abschied ist bestätigt. Danke fürs Ministrieren!“ (Task 10).
- **Bestätigte Vertretungen bleiben als Status**, nichts wird gelöscht (Task 15).
- **Block 0** kommt vor Block 1 (Spez. §0b); die Blöcke 1–4 bauen ihre Teile in die neue Struktur ein.

## Blöcke und Reviews

Ein Review je Block, keine Re-Reviews je Fix-Runde (Regel „Reviews bündeln“). Am Ende das Gesamt-Review.

- **Block 0 – Seiten neu aufteilen und Dialoge:** Task T0a–T0h
- **Block 1 – Gewand und „Vor dem Dienst“:** Task 1–4
- **Block 2 – Ferien:** Task 5–8
- **Block 3 – Abschied:** Task 9–12
- **Block 4 – Verlauf:** Task 13–15
- **Abschluss:** Task 16 (Gesamtprüfung, Sichtung, Doku, PR), danach das Gesamt-Review

---

## Block 0 – Minis-Seiten neu aufteilen und Dialoge (Spez. §0b)

Grundlage sind die freigegebenen Entwürfe in `docs/superpowers/specs/2026-11-20-p9f2b-entwuerfe/`: `leitung-heute-v2.html`, `familie-v1.html` und `dialog-v1.html`. Vor jedem Task im Browser öffnen.
- Die Emojis dort sind Platzhalter für Icons aus `src/lib/icons.ts`.
- Farben und Abstände der Entwürfe sind Richtwerte. Im Code gelten die Tokens (`var(--…)`) aus `app.css` mit Hell und Dunkel.
- Neue Farben kommen als Tokens mit Dunkel-Wert dazu, nie als feste Hex-Werte in Komponenten.

Für alle Tasks dieses Blocks gilt:
- **Mobile first:** Zuerst die eine Spalte, ab 1024 px Inhaltsbreite (Container-Query auf den Seitenrahmen, nicht Viewport) zwei Spalten im Verhältnis `minmax(0, 1.35fr) minmax(0, 1fr)`.
- **Kein seitliches Scrollen** bei 390 px.
- **Keine `transform`-Effekte.**
- **Bildschirmleser:** Jede Liste hat einen Namen, jedes Icon ist `aria-hidden` oder hat Text. Obermini-Stern: `<Icon name="star" />` plus `<span class="nur-sr">Obermini</span>`; die Klasse `nur-sr` gibt es schon, sonst die vorhandene Hilfsklasse suchen.
- **Startzahlen bleiben:** „Heute (2)“, „Zwei Dinge warten auf euch.“, „Gesucht (n)“.

**Bestehende Tests, die der Umbau bricht** (je Task genannt, dort anpassen, nicht löschen, ohne Ersatz):

| Test | Alter Bezug | Neu | Task |
|---|---|---|---|
| `routes/leitung/minis/leitung-minis.svelte.spec.ts` | Region „Auf einen Blick“, Kacheln Minis/Teams/Wochen geplant | Fakten-Chips im Kopf (`list` „Auf einen Blick“ → `list` „Zahlen“) | T0b |
| `routes/leitung/minis/leitung-minis.svelte.spec.ts` | Knopf „Plan drucken“ in „Auf einen Blick“ | Icon-Knopf „Plan drucken“ im Kopf (gleicher Name) | T0b |
| `routes/leitung/minis/leitung-minis.svelte.spec.ts` | Region „Die nächsten Wochen“, aufklappende Wochenzeilen | Region „Demnächst“, Klick öffnet Dialog | T0d |
| `routes/leitung/minis/leitung-minis.svelte.spec.ts`, `routes/minis-extras.e2e.ts` (Z. 36, 61, 126) | Region „Extra-Dienste & Proben“, Knöpfe „Extra-Dienst eintragen“/„Probe ansetzen“ | Region „Demnächst“, Menü „Neu“ mit denselben Einträgen | T0d |
| `lib/components/minis/extras/extras.svelte.spec.ts` (Teil `ExtrasLeitung`) | Komponente `ExtrasLeitung` | Tests auf `Demnaechst`/`DemnaechstDialog` übertragen | T0d |
| `lib/components/minis/extras/extras.svelte.spec.ts` (Teil `ExtraDialog`, `ProbeDialog`) | Datei-Knopf des Browsers, Zahlenfeld „Wie viele Minis?“ | Ablagefeld „Parte oder Anhang“, Stepper (Label bleibt) | T0e |
| `routes/minis/minis.svelte.spec.ts` | Region „Vertretung gesucht“ mit Knopf „Übernehmen“ | „Gesucht“-Hinweis mit „Ansehen“ → Reiter „Gesucht“ | T0f |
| `routes/minis/minis.svelte.spec.ts`, `lib/components/minis/extras/extras.svelte.spec.ts` (Teil `ProbenTeil`) | Region „Proben & Mini-Stunden“ | Region „Bitte antworten“ bzw. „Danach“ | T0f |
| `routes/minis/minis.svelte.spec.ts` | Region „Danach“ (Aufbau) | kompakte Liste mit Chips, Link „Ganzer Plan“ | T0f |
| `routes/minis/minis.svelte.spec.ts`, `routes/bereiche.e2e.ts` (Z. 43), `routes/minis-extras.e2e.ts` | Region „Mehr“, Zeilen „Wann ich nicht kann“ / „Vergangene Wochen“ | Region „Meine Minis“, Chips öffnen Dialoge | T0g |
| `lib/components/zeile.svelte.spec.ts`, `routes/muster/+page.svelte` | Beispieltexte „Wann ich nicht kann“, „Vergangene Wochen“ | bleiben (nur Musterseite), nicht ändern | – |
| `lib/components/leer-bestaetigung-infobox.svelte.spec.ts` | `Bestaetigung` 480 px | Größen klein/mittel/groß, Schließen-Knopf | T0a |

Jeder Task sucht vor dem Ändern mit `grep -rn "<alter Text>" src` nach weiteren Stellen. Die Liste oben ist der Stand vom 20.11. (`fotos.e2e.ts`/`papier.e2e.ts` meinen ein anderes „Auf einen Blick“ unter `/leitung/gruppe` und bleiben).

### Task T0a: Dialog-Größen, Dialog-Kopf, neue Icons, Stepper und Ablagefeld

**Files:**
- Modify:
  - `src/lib/components/Bestaetigung.svelte`, `src/lib/components/leer-bestaetigung-infobox.svelte.spec.ts`
  - `src/lib/icons.ts` und `docs/quellen/README.md` (Lizenzhinweis, falls dort je Icon gelistet)
- Create: `src/lib/components/Stepper.svelte`, `src/lib/components/Ablagefeld.svelte`, `src/lib/components/stepper-ablagefeld.svelte.spec.ts`

**Interfaces:**
- Produces:
  ```ts
  // Bestaetigung.svelte – neue, optionale Props (alles Bisherige bleibt)
  groesse?: 'klein' | 'mittel' | 'gross';  // Standard 'klein'; bis 440 / 640 / 880 px
  icon?: IconName;                         // Kachel links vom Titel
  erklaerung?: string;                     // ein Satz unter dem Titel
  // Immer: Schließen-Knopf oben rechts (aria-label „Schließen“, wirkt wie „Abbrechen“).
  // Globale Klasse für den Inhalt: <div class="dialog-spalten">…</div> → ab 760 px Dialogbreite zwei Spalten.
  // Stepper.svelte
  <Stepper bind:wert={number} min={number} max={number} bezeichnung={string} id?={string} />
  // Ablagefeld.svelte
  <Ablagefeld bezeichnung={string} hinweis={string} accept={string} bind:datei={File | null}
  	vorhanden?={string} onentfernen?={() => void} fehler?={string} />
  // icons.ts – neue Namen (Lucide, gleiche Fassung wie die vorhandenen):
  'church' | 'gem' | 'droplet' | 'flame' | 'hand-heart' | 'plus' | 'minus' | 'printer' | 'paperclip' | 'shirt' | 'history' | 'calendar-x'
  ```

- [ ] **Step 1: Failing tests** in `leer-bestaetigung-infobox.svelte.spec.ts`:
  - Ohne `groesse`: Der `dialog` hat `data-groesse="klein"`, die berechnete Breite bei 1440 px ist höchstens 440 px.
  - `groesse="mittel"` höchstens 640 px, `groesse="gross"` höchstens 880 px.
  - Mit `icon="church"` und `erklaerung="Die Familien sehen ihn im Reiter „Gesucht“."` stehen Icon-Kachel (`aria-hidden`) und der Satz unter dem `h2`. Der Satz ist über `aria-describedby` mit dem Dialog verbunden.
  - Der Knopf „Schließen“ schließt den Dialog, `onbestaetigen` wird nicht gerufen.
  - Bei `groesse="gross"` und Inhalt `<div class="dialog-spalten"><section>A</section><section>B</section></div>` stehen A und B bei 1440 px nebeneinander (gleiches `top`), bei 390 px untereinander.
  - Am Handy (390 px) bleibt das Blatt unten mit fester Knopfleiste: Die Knöpfe sind sichtbar, obwohl der Inhalt 2000 px hoch ist (bestehender Test erweitern).
- [ ] **Step 2: Failing tests** `stepper-ablagefeld.svelte.spec.ts`:
  - **Stepper** mit `bezeichnung="Wie viele Minis?"`, `min=1`, `max=10`, Wert 2:
    - `getByLabelText('Wie viele Minis?')` ist ein `input type="number"` mit Wert 2.
    - „Mehr: Wie viele Minis?“ erhöht auf 3, „Weniger: Wie viele Minis?“ senkt; bei `min` ist „Weniger“ `disabled`, bei `max` „Mehr“.
    - Eintippen von 12 wird beim Verlassen auf 10 begrenzt.
  - **Ablagefeld** mit `bezeichnung="Parte oder Anhang"`, `accept="application/pdf,image/*"`:
    - Zeigt „Datei hierher ziehen oder auswählen“ und den Hinweis.
    - Über `input type="file"` (versteckt, Label „auswählen“) gewählt: Name der Datei und Knopf „Entfernen: {name}“ erscheinen, `datei` ist gesetzt.
    - Ein `drop`-Ereignis mit einer Datei setzt `datei` ebenso. Während `dragover` trägt das Feld `data-ziehen`.
    - „Entfernen“ setzt `datei` auf `null` und ruft `onentfernen`.
    - Mit `vorhanden="parte.pdf"` steht der Name schon da, mit „Entfernen“.
    - `fehler` erscheint mit `role="alert"`.
- [ ] **Step 3:** `npx vitest run --maxWorkers=2 src/lib/components/leer-bestaetigung-infobox.svelte.spec.ts src/lib/components/stepper-ablagefeld.svelte.spec.ts` → FAIL.
- [ ] **Step 4: `Bestaetigung.svelte`.**
  - `data-groesse={groesse}` am `<dialog>`; die Breite über eine Variable: `width: min(var(--dialog-breite), calc(100vw - 32px))` mit `[data-groesse='klein'] { --dialog-breite: 440px }`, `mittel` 640px, `gross` 880px.
  - Der Kommentar oben bekommt den Absatz „P9f2b §0b.4: drei Größen …“. Die 480 px von D1 werden zu 440 px (klein).
  - Kopf: `.kopf` mit optionaler Icon-Kachel (36 px, `var(--flaeche-akzent-leise)` o. ä. vorhandenes Token), `h2` (Serif wie bisher), `erklaerung` als `<p id="{titelId}-text">`, rechts der Schließen-Knopf (`Icon name="x"`, 44 px Ziel, `aria-label="Schließen"`). Das Handy-Griffband bleibt.
  - `.text` bekommt `container-type: inline-size`. Dazu global: `:global(.dialog-spalten) { display: grid; gap: var(--abstand-5); } @container (min-width: 760px) { :global(.dialog-spalten) { grid-template-columns: 1fr 1fr; } }`.
  - DOM-Reihenfolge der Knöpfe bleibt (bestehende Tests). Kein `transform` in den Übergängen (nur `opacity`, die vorhandene Animation prüfen und, falls sie `translate` nutzt, auf `opacity` umstellen).
- [ ] **Step 5: Icons.** Die zwölf Formen aus `lucide-static` 1.70.0 als statische Daten übernehmen, gleiche Schreibweise wie die vorhandenen (`IconTeil`). Den Lizenzhinweis prüfen; ist er pauschal für Lucide, reicht das. `icons.spec.ts` laufen lassen.
- [ ] **Step 6: `Stepper.svelte` und `Ablagefeld.svelte`.**
  - Stepper: `<div class="stepper">` mit Knopf `minus`, `input type="number" inputmode="numeric"` (Label von außen über `id` oder eigenes `label` mit `bezeichnung`), Knopf `plus`. Knöpfe 44 px, Rand und Fläche aus Tokens.
  - Ablagefeld: `label` mit gestricheltem Rand, darin das versteckte `input type="file"` (`class="nur-sr"`, nicht `display: none`, damit Tastatur und Bildschirmleser es erreichen), Text mit dem unterstrichenen Wort „auswählen“, Hinweis klein. `dragover`/`dragleave`/`drop` mit `preventDefault`. Nach der Wahl: Zeile mit `Icon paperclip`, Name, Knopf „Entfernen“.
- [ ] **Step 7:** Tests → PASS. Dazu `npx vitest run --maxWorkers=2 src/lib/components src/lib/icons.spec.ts` → grün (alle anderen Dialoge laufen weiter mit `klein`).
- [ ] **Step 8: Commit** → „P9f2b Task T0a: Dialog-Größen und Dialog-Kopf, Stepper, Ablagefeld, neue Icons“.

### Task T0b: Gemeinsamer Kopf für beide Minis-Seiten

**Files:**
- Create: `src/lib/components/minis/MinisKopf.svelte`
- Modify:
  - `src/routes/leitung/minis/+page.svelte`, `src/routes/leitung/minis/leitung-minis.svelte.spec.ts`
  - `src/routes/minis/+page.svelte`, `src/routes/minis/minis.svelte.spec.ts`
  - `src/lib/components/minis/p9f2b.svelte.spec.ts` (neu angelegt, wird in den folgenden Tasks erweitert)

**Interfaces:**
- Consumes: `szeneBild` (`#lib/bilder.ts`), `SeitenKopf` (Aufbau als Vorbild), `Umschalter`.
- Produces:
  ```ts
  export type Fakt = { zahl: number | string; wort: string; zusatz?: string };
  <MinisKopf titel={string} untertitel?={string} fakten?={Fakt[]} info?={Snippet} aktionen?={Snippet} />
  ```

- [ ] **Step 1: Failing tests:**
  - `p9f2b.svelte.spec.ts`, `MinisKopf`:
    - genau eine `h1` mit dem Titel, darunter der Untertitel;
    - `fakten` als `list` „Zahlen“ mit `listitem`s „15 Minis +2 neu“, „3 Teams“, „8 Wochen geplant“;
    - das Band-Bild hat `alt=""` und eine Höhe zwischen 90 und 110 px (bei 1440 px), am Handy höchstens 110 px;
    - `aktionen` stehen rechts in derselben Zeile wie die Fakten (pc), am Handy darunter.
  - `leitung-minis.svelte.spec.ts`: die Tests zu „Auf einen Blick“ auf die Liste „Zahlen“ umstellen (gleiche Zahlen, „+ 2 in Vorbereitung“ wird „+2 neu“); „Plan drucken“ bleibt ein Knopf mit diesem Namen.
  - `minis.svelte.spec.ts`: die Seite hat genau eine `h1` „Minis“, kein `img.kopfband` mehr.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: `MinisKopf.svelte`.**
  - `header class="minis-kopf"`: Band mit `img` (`szeneBild('kirchweg')`, `object-fit: cover`, `object-position: right bottom`, Höhe `clamp(90px, 12vw, 110px)`), darüber der Text links (Titel Serif, Untertitel), Fakten-Chips und `aktionen` rechts.
  - Ein Schleier aus Tokens sorgt für Kontrast (Text ≥ 4,5:1) in Hell und Dunkel; die Bildwelt-Regeln (Designbild §9.2) für Szenen gelten weiter, `bilder.spec.ts` prüfen.
  - Fakten: `ul aria-label="Zahlen"`, je Chip `<li><b>{zahl}</b> {wort}{#if zusatz} <span class="zusatz">{zusatz}</span>{/if}</li>`.
- [ ] **Step 4: Einbau.**
  - Leitung: `img.kopfband` und `SeitenKopf` durch `MinisKopf` ersetzen. `untertitel={darf ? satz : …}` wie bisher. `fakten` aus `fixeAnzahl`, `inVorbereitung.size` („+{n} neu“), `teamAnzahl`, `geplant`. `aktionen`: `Knopf`-Icon-Variante mit `printer`, `aria-label="Plan drucken"`, nur wenn `druck`. Die Karte „Auf einen Blick“ entfällt samt Styles.
  - Familie: wie Leitung, ohne Fakten; `info` trägt die vorhandene `Erklaerung begriff="minis"`. Der Untertitel bleibt hier noch „Dienstwochen, Plan und wo Minis gebraucht werden.“ und wird in T0f zum Lagesatz.
  - Der `Umschalter` bleibt unter dem Kopf, unverändert.
  - Alle Reiter beider Seiten zeigen denselben Kopf.
- [ ] **Step 5:** `npx vitest run --maxWorkers=2 src/lib/components/minis src/routes/minis src/routes/leitung/minis src/lib/bilder.spec.ts` → PASS.
- [ ] **Step 6: Commit** → „P9f2b Task T0b: schmaler gemeinsamer Kopf mit Fakten-Chips für beide Minis-Seiten“.

### Task T0c: Leitung „Heute“ – zwei Spalten, „Bitte erledigen“ kompakt, „Diese Woche“

**Files:**
- Create: `src/lib/components/minis/ErledigenZeile.svelte`
- Modify:
  - `src/routes/leitung/minis/+page.svelte`, `leitung-minis.svelte.spec.ts`
  - `src/lib/components/Namensmarke.svelte`, `src/lib/components/namensmarke.svelte.spec.ts`
  - `src/lib/components/minis/p9f2b.svelte.spec.ts`

**Interfaces:**
- Produces:
  ```ts
  <ErledigenZeile datum={string} titel={string} meta={string} status?={{ ton: StatusTon; text: string }}
  	gedaempft?={boolean} knoepfe={Snippet} zusatz?={Snippet} />   // ein <li>
  // Namensmarke: neue Prop obermini?: boolean → Stern + „Obermini“ für Bildschirmleser
  ```
  Ab Task 4 (Gewand) und Task 11 (Abschied) nutzen die neuen Arten in „Bitte erledigen“ diese Zeile.

- [ ] **Step 1: Failing tests:**
  - `ErledigenZeile`: `listitem` mit Datumsmarke (40 px), Titel und Status-Chip in einer Zeile (gleiches `top` bei 1440 px), Meta darunter, Knöpfe rechts; bei 390 px stehen die Knöpfe unter dem Text (größeres `top` als die Meta). `gedaempft` setzt die Klasse.
  - `Namensmarke obermini`: sichtbarer Stern (`aria-hidden`), zugänglicher Name „Katharina, Obermini“ (bzw. Text „Obermini“ im Element).
  - `leitung-minis.svelte.spec.ts`:
    - Mit mehr als 3 Sachen (Testdaten wie die vorhandenen P9f2a-Fälle) zeigt „Bitte erledigen · n“ drei Zeilen und den Knopf „+ {n-3} weitere“ (`aria-expanded="false"`); Klick zeigt alle.
    - „Diese Woche“ zeigt Zeitraum, Team (wenn bekannt) und die Namensmarken, Oberminis mit Stern.
    - Ab 1024 px stehen „Bitte erledigen“ (links) und „Diese Woche“ (rechts) nebeneinander.
    - Alle vorhandenen Tests zu Bestätigen/Ablehnen/Eintragen/Abhaken bleiben grün (Knopfnamen unverändert).
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Team-Nummer der Woche.** Veröffentlichte Wochen speichern kein Team. Neu in `lib/minis/dienstwochen.ts`: `teamNummern(wochen: readonly Dienstwoche[]): Map<string, number>`. Innerhalb einer Ausgabe bekommen Wochen mit gleicher (sortierter) `minis`-Menge dieselbe Nummer, in der Reihenfolge des ersten Auftretens, ab 1. Wochen für alle bekommen keine Nummer. Annahme: Eine von Hand veränderte Woche bekommt dadurch eine eigene, höhere Nummer; das ist hinnehmbar und steht im Commit-Text. Test in `dienstwochen.spec.ts` (drei Wochen A, B, A → 1, 2, 1; eine Woche für alle → ohne). In den Interface-Index nachtragen.
- [ ] **Step 4: Umbau.**
  - `ErledigenZeile` bauen und die vorhandenen Arten (`werWarDa`, `wartet`, `ohne`, `extra`, `extraAbsprung`) darauf umstellen. Knöpfe und `aria-label`s bleiben wörtlich.
  - Nach 3 Zeilen `Zeile`-artiger Knopf „+ n weitere“ zum Aufklappen (lokaler Zustand, Fokus bleibt auf dem Knopf).
  - Rechts „Diese Woche · Team n“ als kompakte Karte (Buehne bleibt mit `bildGroesse="klein"` oder ohne Bild – im Entwurf ohne Bild; Designbild §9.2 prüfen und das Bild weglassen, wenn es den Platz sprengt): Zeitraum (Serif), Namensmarken mit `obermini`.
  - Raster `.heute`: eine Spalte, ab 1024 px Inhaltsbreite zwei. Am Handy Reihenfolge: Bitte erledigen, Diese Woche, Demnächst (T0d).
- [ ] **Step 5:** `npx vitest run --maxWorkers=2 src/lib/components src/routes/leitung/minis src/lib/minis/dienstwochen.spec.ts` → PASS.
- [ ] **Step 6: Commit** → „P9f2b Task T0c: Leitung „Heute“ zweispaltig, „Bitte erledigen“ kompakt, „Diese Woche“ mit Obermini-Stern“.

### Task T0d: Leitung „Demnächst“ – Zeitleiste, Detail-Dialoge, „+ Neu“ (ersetzt „Die nächsten Wochen“ und `ExtrasLeitung`)

**Files:**
- Create:
  - `src/lib/minis/demnaechst.ts`, `src/lib/minis/demnaechst.spec.ts`
  - `src/lib/minis/symbole.ts` (Icon je Art)
  - `src/lib/components/minis/Demnaechst.svelte`, `src/lib/components/minis/DemnaechstDialog.svelte`
- Modify:
  - `src/routes/leitung/minis/+page.svelte`, `leitung-minis.svelte.spec.ts`
  - `src/lib/components/MehrMenue.svelte` (sichtbarer Text und Icon für den Menüknopf)
  - `src/lib/components/minis/extras/extras.svelte.spec.ts`, `src/routes/minis-extras.e2e.ts`
- Delete: `src/lib/components/minis/extras/ExtrasLeitung.svelte` (erst wenn alle Tests übertragen sind)

**Interfaces:**
- Consumes: `extrasKommend`, `probenKommend`, `probenStandFuer`, `extraVon` (minisExtras); `bestaetigte`, `gemeldete`, `bestaetigtText`, `probenStandText`, `PROBE_WORT` (extras.ts); `eingeteiltBei`; `wochenHinweise`; `teamNummern` (T0c); `wochenBeginn`, `wochenEnde`, `tagPlus`.
- Produces:
  ```ts
  // lib/minis/symbole.ts
  export const GOTTESDIENST_ICON: IconName;                 // 'church'
  export const EXTRA_ICON: Record<ExtraArt, IconName>;      // hochzeit 'gem', taufe 'droplet', begraebnis 'flame', andacht 'hand-heart', sonstiges 'sparkles'
  export const PROBE_ICON: Record<ProbeArt, IconName>;      // probe 'users', ministunde 'smile'
  // lib/minis/demnaechst.ts
  export const DEMNAECHST_TAGE = 21;
  export type DemnaechstEintrag = { id: string; start: string; titel: string; icon: IconName;
  	stand: string; ton: StatusTon; abgesagt: boolean }
  	& ({ art: 'gottesdienst'; wocheId: string } | { art: 'extra'; terminId: string } | { art: 'probe'; terminId: string });
  export type DemnaechstGruppe = { beginn: string; titel: string; eintraege: DemnaechstEintrag[] };
  export function demnaechst(e: { heute: string; tage?: number; wochen: readonly Dienstwoche[];
  	gottesdienste: readonly PlanGottesdienst[]; vertretungen: readonly Vertretung[]; teams: ReadonlyMap<string, number>;
  	extras: readonly { extra: ExtraDienst; termin: ExtraTermin; abgesagt: boolean }[];
  	proben: readonly { termin: ExtraTermin; art: ProbeArt; abgesagt: boolean; kommen: number }[] }): DemnaechstGruppe[];
  export function gruppenTitel(beginn: string, team?: number, alle?: boolean): string; // 'Woche 22.–28. Nov · Team 1'
  // MehrMenue: neue optionale Props text?: string, icon?: IconName (sonst ⋯ wie bisher)
  <Demnaechst gruppen={DemnaechstGruppe[]} onoeffnen={(e: DemnaechstEintrag) => void}
  	oneintragen={() => void} onansetzen={() => void} onganzerPlan={() => void} />
  <DemnaechstDialog bind:offen eintrag={DemnaechstEintrag | undefined} woche?={Snippet<[string]>}
  	extra?={ExtraSicht} probe?={ProbeSicht} name={(id: string) => string} stand={(terminId: string) => Stand | undefined}
  	onbearbeiten={(terminId: string) => void} onabsagen={(terminId: string) => void} onzuruecknehmen={(terminId: string) => void} />
  ```

- [ ] **Step 1: Failing tests** `src/lib/minis/demnaechst.spec.ts` (erfundene Daten, `heute` = 2026-11-20, Freitag):

```ts
import { describe, expect, it } from 'vitest';
import { demnaechst, gruppenTitel } from './demnaechst';

const w = (id: string, beginn: string, minis: string[], alle = false) => ({ id, beginn, minis, veroeffentlicht: true, ...(alle ? { alle } : {}) });
const basis = {
	heute: '2026-11-20',
	wochen: [w('dw-a', '2026-11-15', ['a', 'b']), w('dw-b', '2026-11-22', ['a', 'b', 'c', 'd', 'e', 'f']), w('dw-c', '2026-11-29', [], true)],
	gottesdienste: [
		{ id: 'g-0', start: '2026-11-19T09:30', titel: 'Gestern', ort: 'Pfarrkirche' },
		{ id: 'g-1', start: '2026-11-22T09:30', titel: 'Christkönig', ort: 'Pfarrkirche' },
		{ id: 'g-2', start: '2026-11-29T09:30', titel: '1. Advent', ort: 'Pfarrkirche' },
		{ id: 'g-9', start: '2026-12-20T09:30', titel: 'Zu weit', ort: 'Pfarrkirche' }
	],
	vertretungen: [],
	teams: new Map([['dw-b', 1]]),
	extras: [
		{ extra: { terminId: 'x-1', art: 'begraebnis' as const, gesucht: 2, meldungen: [] }, termin: { id: 'x-1', start: '2026-11-23T14:00', titel: 'Begräbnis', ort: 'Friedhof' }, abgesagt: false },
		{ extra: { terminId: 'x-2', art: 'hochzeit' as const, gesucht: 2, meldungen: [{ miniId: 'a', bestaetigt: true }, { miniId: 'b', bestaetigt: true }] }, termin: { id: 'x-2', start: '2026-11-30T11:00', titel: 'Hochzeit', ort: 'Kirche' }, abgesagt: true }
	],
	proben: [{ termin: { id: 'p-1', start: '2026-11-29T10:00', titel: 'Minis-Probe', ort: 'Pfarrsaal' }, art: 'probe' as const, abgesagt: false, kommen: 2 }]
};

describe('Demnächst (P9f2b §0b.2)', () => {
	it('drei Wochen ab heute, nach Dienstwoche gruppiert, nach Beginn sortiert', () => {
		const g = demnaechst(basis);
		expect(g.map((x) => x.titel)).toEqual(['Woche 22.–28. Nov · Team 1', 'Woche 29. Nov–5. Dez · für alle']);
		expect(g[0].eintraege.map((e) => e.id)).toEqual(['g-1', 'x-1']);
		expect(g[1].eintraege.map((e) => e.id)).toEqual(['g-2', 'p-1', 'x-2']);
	});
	it('Stand je Art', () => {
		const [a, b] = demnaechst(basis);
		expect(a.eintraege[0]).toMatchObject({ art: 'gottesdienst', icon: 'church', stand: '6 Minis', ton: 'gut' });
		expect(a.eintraege[1]).toMatchObject({ art: 'extra', icon: 'flame', stand: '0 von 2', ton: 'gesucht' });
		expect(b.eintraege[0]).toMatchObject({ stand: 'alle', ton: 'alle' });
		expect(b.eintraege[1]).toMatchObject({ art: 'probe', icon: 'users', stand: '2 kommen', ton: 'gut' });
		expect(b.eintraege[2]).toMatchObject({ stand: 'abgesagt', ton: 'abgesagt', abgesagt: true });
	});
	it('zu wenige Minis als Hinweis; Woche ohne Termine fehlt', () => {
		const wenig = { ...basis, wochen: [w('dw-b', '2026-11-22', ['a', 'b'])], extras: [], proben: [] };
		expect(demnaechst(wenig)[0].eintraege[0]).toMatchObject({ stand: 'nur 2 Minis', ton: 'gesucht' });
		expect(demnaechst({ ...basis, gottesdienste: [], extras: [], proben: [] })).toEqual([]);
	});
	it('Titel ohne Team, über den Monat', () => {
		expect(gruppenTitel('2026-11-29')).toBe('Woche 29. Nov–5. Dez');
		expect(gruppenTitel('2026-11-22', 3)).toBe('Woche 22.–28. Nov · Team 3');
	});
});
```

  Regeln, die der Test festhält:
  - Fenster: Termine mit Tag in `[heute, heute + tage)`, `tage` Standard 21; Vergangenes fehlt.
  - Gruppe = Woche (`wochenBeginn`) des Termins; die Gruppe steht nur da, wenn sie Termine hat. Titel mit Team aus `teams` bzw. „für alle“ bei `alle`; ohne veröffentlichte Woche nur der Zeitraum.
  - Gottesdienst: nur in veröffentlichten Wochen; `stand` = „{n} Minis“ aus `eingeteiltBei`, `ton` `gut`; unter `MINDESTENS_JE_WOCHE` „nur {n} Minis“ mit `gesucht`; Woche für alle „alle“/`alle`.
  - Extra: „{bestätigt} von {gesucht}“, `gesucht` solange nicht voll, sonst `gut`. Abgesagt → „abgesagt“/`abgesagt`.
  - Probe: „{kommen} kommen“ bzw. „1 kommt“, `gut`; abgesagt wie oben.
  - Bei gleichem Beginn: Gottesdienst vor Probe vor Extra, dann nach `id`.
  - Monatsnamen kurz wie im Entwurf („Nov“, „Dez“, „Jän“), eigener kleiner Helfer oder vorhandener (`tagKurz` in `leitung.ts` prüfen).
- [ ] **Step 2: Failing Komponententests:**
  - `Demnaechst`: Region „Demnächst“ mit Gruppenköpfen als Überschriften (`h3`) und je Eintrag einem Knopf (ganze Zeile, 44 px), zugänglicher Name „{Titel} · {Uhrzeit}, {stand}“. Klick ruft `onoeffnen(eintrag)`. Menü „Neu“ (Knopf mit `plus` und Text „Neu“) mit „Extra-Dienst eintragen“ und „Probe oder Mini-Stunde ansetzen“. Link-Knopf „Ganzen Plan ansehen“ ruft `onganzerPlan`. Ohne Gruppen: `Leer` „In den nächsten drei Wochen steht nichts an.“ und das Menü bleibt.
  - `DemnaechstDialog` (`groesse="mittel"`):
    - Gottesdienst: Titel „{Titel}“, Erklärung mit Tag und Uhrzeit, darin das `woche`-Snippet (die bisherige aufgeklappte Wochenansicht).
    - Extra: Stand-Chip, „Bestätigt: …“, „Gemeldet: …“ (Namen über `name`), Knöpfe „Bearbeiten“ und „Absagen“; abgesagt nur „Absage zurücknehmen“.
    - Probe: „Wer kommt?“ mit den Gruppen „Kommen“, „Kommen nicht“, „Noch offen“ (aus `stand`), Knöpfe „Bearbeiten“ und „Absagen“.
  - `extras.svelte.spec.ts`: Die `ExtrasLeitung`-Tests (Stand-Texte, Namen, Mehr-Menü-Einträge) auf `DemnaechstDialog` übertragen; Erwartungen inhaltlich gleich, nur der Ort ändert sich.
  - `leitung-minis.svelte.spec.ts`: Region „Demnächst“ statt „Die nächsten Wochen“ und „Extra-Dienste & Proben“; „Extra-Dienst eintragen“ über Menü „Neu“ öffnet den `ExtraDialog` (Titel unverändert). Eintrag einer Woche öffnet den Dialog mit der Wochenansicht (vorhandene Tests zum Aufklappen dorthin umziehen).
  - `minis-extras.e2e.ts` (Z. 36, 61, 126): `region 'Extra-Dienste & Proben'` → `region 'Demnächst'`, Knöpfe über das Menü „Neu“; Absagen/Bearbeiten über den Detail-Dialog.
- [ ] **Step 3:** FAIL.
- [ ] **Step 4: Umsetzung.**
  - `symbole.ts`, `demnaechst.ts` wie oben.
  - `MehrMenue`: `text`/`icon` optional; ohne bleibt das Verhalten exakt gleich (bestehende Tests).
  - `Demnaechst.svelte`: Karte mit Kopf „Demnächst“ (`ueberzeile`) und Menü rechts; je Gruppe ein grauer Kopf; Zeilen `30px | Titel · Uhrzeit | Chip` wie im Entwurf, Icon vor dem Titel, Chip über `MinisStatus`.
  - `DemnaechstDialog.svelte` auf `Bestaetigung groesse="mittel"` mit `bestaetigenText="Fertig"` (schließt nur); die Aktionen („Bearbeiten“, „Absagen“ …) stehen im `fuss`-Snippet. Den Typ `Stand` aus `ExtrasLeitung` als `ProbenStand` nach `lib/minis/extras.ts` verschieben.
  - Seite: „Die nächsten Wochen“ und `<ExtrasLeitung …>` entfernen; die bisherige aufgeklappte Wochenansicht als Snippet `woche(wocheId)` behalten und an den Dialog geben. Die Handler (`extraOeffnen`, `probeOeffnen`, Absagen …) bleiben und werden aus Menü und Dialog gerufen.
  - `ExtrasLeitung.svelte` löschen, wenn nichts mehr darauf verweist (`grep -rn ExtrasLeitung src`).
- [ ] **Step 5:** `npx vitest run --maxWorkers=2 src/lib/minis src/lib/components src/routes/leitung/minis` → PASS; `npx playwright test src/routes/minis-extras.e2e.ts` → grün.
- [ ] **Step 6: Commit** → „P9f2b Task T0d: Leitung „Demnächst“ als Zeitleiste mit Detail-Dialogen und Menü „Neu“, ersetzt „Die nächsten Wochen“ und ExtrasLeitung“.

### Task T0e: Dialoge „Extra-Dienst eintragen/bearbeiten“ (groß) und „Probe ansetzen“ (mittel) neu

**Files:**
- Modify: `src/lib/components/minis/extras/ExtraDialog.svelte`, `src/lib/components/minis/extras/ProbeDialog.svelte`, `src/lib/components/minis/extras/extras.svelte.spec.ts`

**Interfaces:**
- Consumes: `Bestaetigung` mit `groesse`/`icon`/`erklaerung`, `Stepper`, `Ablagefeld` (T0a); `EXTRA_ICON`, `PROBE_ICON` (T0d); `vorschlagGrund` (`gerechtigkeit.ts`).
- Produces: keine neuen Exporte; Props der beiden Dialoge bleiben gleich.

- [ ] **Step 1: Failing tests** (`extras.svelte.spec.ts`):
  - `ExtraDialog`: `dialog[data-groesse="gross"]`, Icon-Kachel, Erklärung „Die Familien sehen ihn im Reiter „Gesucht“ und können sich melden.“.
  - Arten als `radiogroup` „Art“ mit fünf `radio`s (Namen unverändert „Hochzeit“ … „Sonstiges“), bei 1440 px in einer Reihe (gleiches `top`), bei 390 px 3 + 2.
  - „Datum“ und „Uhrzeit“ nebeneinander (gleiches `top`) auch bei 390 px.
  - „Wie viele Minis?“ ist ein Stepper (Knöpfe „Mehr: …“/„Weniger: …“).
  - Notiz mit Zähler „{n} / 300“ und dem Hinweis „Wird 3 Tage nach dem Dienst gelöscht“.
  - Rechts „Gleich bestätigen · höchstens {gesucht}“: bis zu 5 Vorschläge ohne inneren Scrollbalken (`scrollHeight <= clientHeight` der Liste), je Vorschlag Chip „seltener“/„im Schnitt“ aus `vorschlagGrund`.
  - „Parte oder Anhang“ als Ablagefeld; Speichern übergibt die Datei wie bisher (`anhang: { datei }` bzw. `{ behalten: true }`).
  - Bei 1440 px stehen „Was und wann“ und „Gleich bestätigen“ nebeneinander, bei 390 px untereinander; kein seitlicher Überstand (`scrollWidth <= clientWidth` am Dialog).
  - `ProbeDialog`: `groesse="mittel"`, Art als zwei Kacheln (Probe, Mini-Stunde) mit Icon, Datum + Uhrzeit nebeneinander, gleiche Feld-Labels wie bisher.
  - Alle bestehenden Tests zu Prüfung, Fehlertexten, Speichern und „Gleich bestätigen“ bleiben grün; nur Selektoren für den Datei-Knopf und das Zahlenfeld anpassen.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Umbau.** Aufbau wie `dialog-v1.html`: `<div class="dialog-spalten"><section aria-labelledby="…">Was und wann</section><section>Gleich bestätigen, Parte oder Anhang</section></div>`. Überschriften der Spalten als kleine `h3` (`ueberzeile`-Stil). Kacheln: `label` mit verstecktem `radio` (`nur-sr`), Icon, Wort; ausgewählt mit Akzentrand (`:has(:checked)`), Fokusring sichtbar (`:has(:focus-visible)`). Kein `transform`.
- [ ] **Step 4:** `npx vitest run --maxWorkers=2 src/lib/components/minis/extras src/routes/leitung/minis` → PASS; `npx playwright test src/routes/minis-extras.e2e.ts` → grün.
- [ ] **Step 5: Commit** → „P9f2b Task T0e: Extra-Dienst-Dialog groß und zweispaltig, Probe-Dialog mittel, Arten-Kacheln, Stepper, Ablagefeld“.

### Task T0f: Familie „Meine Wochen“ – Bitte antworten, Nächste Dienstwoche, Danach, Gesucht-Hinweis

**Files:**
- Create:
  - `src/lib/minis/antworten.ts`, `src/lib/minis/antworten.spec.ts`
  - `src/lib/components/minis/BitteAntworten.svelte`, `src/lib/components/minis/GesuchtHinweis.svelte`
- Modify:
  - `src/routes/minis/+page.svelte`, `src/routes/minis/minis.svelte.spec.ts`
  - `src/lib/components/minis/DienstKarte.svelte`, `dienst-karte.svelte.spec.ts`
  - `src/lib/components/minis/extras/extras.svelte.spec.ts` (Teil `ProbenTeil`)
  - `src/lib/components/minis/p9f2b.svelte.spec.ts`
- Delete: `src/lib/components/minis/extras/ProbenTeil.svelte`, wenn nichts mehr darauf verweist

**Interfaces:**
- Consumes: `probenKommend`, `probeAntwort`, `probeBeantworten`, `gesuchtFuerMich`, `extraPasst`, `extraGehtNicht`, `darfPassen` (minisExtras); `offene` Vertretungen der Seite; `PROBE_ICON`, `EXTRA_ICON` (T0d).
- Produces:
  ```ts
  // lib/minis/antworten.ts
  export type AntwortSache =
  	| { art: 'probe'; id: string; terminId: string; miniId: string; start: string; titel: string; ort: string; probeArt: ProbeArt }
  	| { art: 'einteilung'; id: string; terminId: string; miniId: string; start: string; titel: string; ort: string; extraArt: ExtraArt };
  // Block 2 (Task 8) ergänzt | { art: 'ferien'; id: string; abfrageId: string; start: string /* Frist */ }
  export function bitteAntworten(e: { minis: readonly string[];
  	proben: readonly { termin: ExtraTermin; art: ProbeArt; abgesagt: boolean }[]; antworten: readonly ProbenAntwort[];
  	extras: readonly { extra: ExtraDienst; termin: ExtraTermin; abgesagt: boolean }[] }): AntwortSache[];
  export function familienSatz(e: { dran?: { name?: string; tage: number }; antworten: number; fuerKind: boolean }): string;
  // 'Jonas ist in 2 Tagen dran · 2 Sachen brauchen eine Antwort' | 'Du bist morgen dran' | 'Gerade ist nichts zu tun.'
  <BitteAntworten sachen={AntwortSache[]} name={(id: string) => string} mitNamen={boolean} zeile={Snippet<[AntwortSache]>} />
  <GesuchtHinweis anzahl={number} kurz={string[]} onansehen={() => void} />
  // DienstKarte: neue Props kompakt?: boolean, zusatz?: Snippet (Platz für „Vor dem Dienst“, Block 1), weitere?: Snippet
  ```

- [ ] **Step 1: Failing tests** `antworten.spec.ts`:
  - Proben ohne Antwort eines eigenen Kindes erscheinen je Kind (zwei Kinder → zwei Sachen), beantwortete und abgesagte nicht, fremde Kinder nicht.
  - Extra-Meldungen mit `eingeteilt: true` eines eigenen Kindes (noch ohne „Passt“) erscheinen als `einteilung`, sonst nicht.
  - Sortiert nach `start`, dann `miniId`; `id` ist stabil (`probe-{terminId}-{miniId}`, `einteilung-{terminId}-{miniId}`).
  - `familienSatz`: „Jonas ist in 2 Tagen dran · 2 Sachen brauchen eine Antwort“, „Du bist morgen dran · 1 Sache braucht eine Antwort“, „Du bist heute dran“, ohne Dienst und ohne Antworten „Gerade ist nichts zu tun.“, nur Antworten „2 Sachen brauchen eine Antwort“. Mit der Zählweise, die die Seite heute für „in 2 Tagen“ nutzt (vorhandenen Helfer der `DienstKarte` suchen und wiederverwenden).
- [ ] **Step 2: Failing Komponenten- und Seitentests:**
  - `BitteAntworten`: Region „Bitte antworten“ mit Zahl („Bitte antworten · 2“), je Sache eine `ErledigenZeile`-artige Zeile (Datumsmarke, Titel mit Name bei `mitNamen`, Ort und Uhrzeit); leer → nichts gerendert.
  - Seite (`minis.svelte.spec.ts`), Rolle Familie mit Probe ohne Antwort: In „Bitte antworten“ stehen „Kommt“/„Kommt nicht“ (`ErfolgKnopf`, Namen wie bisher im `ProbenTeil`); nach „Kommt“ verschwindet die Zeile und die Probe steht in „Danach“ mit Chip „kommt“. Einteilung mit „Passt“/„Geht nicht“ (Geht nicht → vorhandener Dialog).
  - „Nächste Dienstwoche“: `DienstKarte kompakt` mit Zeitraum, „in n Tagen“, Team (aus `teamNummern`), Gottesdiensten mit „{Name} kann nicht“, Knopf „In meinen Kalender“. Mehrere Kinder: das zuerst eingeteilte, darunter `Zeile` „Weitere Kinder (n)“ zum Aufklappen.
  - „Danach“: eine Zeile je Termin mit Chip „in 3 Wo.“ bzw. „alle“, Link-Knopf „Ganzer Plan“ (wechselt zum Reiter „Plan“). Bisherige Tests zu „Alle weiteren Wochen“ anpassen, wenn sich die Zeilen ändern.
  - „Gesucht“-Hinweis: „3× werden Minis gesucht“, Kurzliste „Begräbnis, Hochzeit, eine Vertretung“, Knopf „Ansehen“ → Reiter „Gesucht“; ohne Gesuchtes kein Hinweis. Die Tests zur Region „Vertretung gesucht“ (Übernehmen direkt auf „Meine Wochen“) wandern in den Reiter „Gesucht“ (dort gibt es den Knopf schon).
  - Region „Proben & Mini-Stunden“ gibt es nicht mehr; die `ProbenTeil`-Tests in `extras.svelte.spec.ts` auf `BitteAntworten` übertragen.
  - Untertitel der Seite = `familienSatz`.
  - Raster: am Handy Reihenfolge Bitte antworten, Nächste Dienstwoche, Meine Minis (T0g), Danach, Gesucht-Hinweis; ab 1024 px links die ersten beiden, rechts der Rest.
- [ ] **Step 3:** FAIL.
- [ ] **Step 4: Umsetzung** wie `familie-v1.html`. `DienstKarte` bekommt `kompakt` (kleinerer Titel, kein großes Bild, Gottesdienste als weiße Unterzeilen) und das Snippet `zusatz` unter den Gottesdiensten; ohne `kompakt` bleibt sie für die Startseite unverändert (`dienst-karte.svelte.spec.ts` bleibt grün). Die Startseite nicht anfassen.
- [ ] **Step 5:** `npx vitest run --maxWorkers=2 src/lib/minis src/lib/components/minis src/routes/minis` → PASS; `npx playwright test src/routes/minis-extras.e2e.ts src/routes/bereiche.e2e.ts` → grün (Stellen mit „Vertretung gesucht“/Proben anpassen).
- [ ] **Step 6: Commit** → „P9f2b Task T0f: Familie „Meine Wochen“ – Bitte antworten, kompakte nächste Dienstwoche, Danach, Gesucht-Hinweis“.

### Task T0g: Familie „Meine Minis“ mit Chips und Dialogen (ersetzt „Mehr“)

**Files:**
- Create:
  - `src/lib/components/minis/MeineMinis.svelte`
  - `src/lib/components/minis/ZeitraeumeDialog.svelte`, `src/lib/components/minis/VergangeneDialog.svelte`
- Modify:
  - `src/routes/minis/+page.svelte`, `src/routes/minis/minis.svelte.spec.ts`, `src/routes/bereiche.e2e.ts`, `src/routes/minis-extras.e2e.ts`
  - `src/lib/minis/gerechtigkeit.ts` (`einsaetze` mit `seit`) und `.spec.ts`
  - `src/lib/demo/minisAnwesenheit.svelte.ts` (`einsaetzeAlle`, `meineMiniZahlen`)
  - `src/lib/components/minis/p9f2b.svelte.spec.ts`

**Interfaces:**
- Consumes: `MehrMenue`, `Bestaetigung groesse="mittel"`, `Namensmarke`, `teamNummern`; die vorhandenen Zeitraum-Funktionen der Seite (`zeitraumOeffnen`, `zeitraumLoeschenFragen`, `meineZeitraeume`, `vergangene`).
- Produces:
  ```ts
  // gerechtigkeit.ts: einsaetze(e) bekommt seit?: string (vorgezogen aus Task 9)
  // minisAnwesenheit.svelte.ts
  export function einsaetzeAlle(): Map<string, Einsatz>;        // ohne Rechte-Prüfung, seit '0000-01-01' (vorgezogen aus Task 10)
  export type MiniZahlen = { team?: number; seit?: string; dienste: number };
  export function meineMiniZahlen(kindId: string): MiniZahlen | undefined; // nur istMeinMini (ab Task 9: istMeinKind)
  // MeineMinis.svelte
  export type MeinMini = { id: string; name: string; zahlen?: MiniZahlen; kannNicht: number };
  export type MiniChip = { id: string; icon: IconName; text: string; label: string; onclick: () => void };
  <MeineMinis minis={MeinMini[]} fuerKind={boolean}
  	chips={(m: MeinMini) => MiniChip[]}  menue={(m: MeinMini) => MehrEintrag[]} status?={Snippet<[MeinMini]>} />
  <ZeitraeumeDialog bind:offen name={string} zeitraeume={MiniZeitraum[]} erklaerung={string}
  	oneintragen={() => void} onloeschen={(id: string) => void} />
  <VergangeneDialog bind:offen name={string} wochen={…wie die bisherige Liste…} />
  ```
  Spätere Tasks hängen an `chips`, `menue` und `status` an (Task 3 Gewand, Task 11 Abschied, Task 14 Verlauf).

- [ ] **Step 1: Failing tests:**
  - `gerechtigkeit.spec.ts`: Ein Gottesdienst vor 14 Monaten zählt ohne `seit` nicht, mit `seit: '0000-01-01'` schon (Test aus Task 9 hierher vorgezogen).
  - `MeineMinis` (`p9f2b.svelte.spec.ts`): Region „Meine Minis“, je Kind eine Zeile mit Avatar (`Namensmarke`), Name, „Team 1 · seit Sept. 2023 · 24 Dienste“ (fehlende Teile weglassen), `MehrMenue` „Weitere Aktionen: {Name}“, darunter die Chips als Knöpfe mit Icon und Text; `label` ist der zugängliche Name.
  - Seite (`minis.svelte.spec.ts`):
    - Chip „{n}× kann nicht“ bzw. „Kann nicht eintragen“ (ohne Zeitraum), `aria-label` „Wann {Name} nicht kann“ (bei Jugendlichen „Wann ich nicht kann“), öffnet `ZeitraeumeDialog` (mittel) mit der bisherigen Liste, „Zeitraum eintragen“ und Löschen (Rückfrage wie bisher).
    - Chip „Vergangene Wochen“ öffnet `VergangeneDialog` (mittel) mit der bisherigen Liste (bis Block 4 ihn durch „Verlauf“ ersetzt).
    - ⋯-Menü: „Kann nicht eintragen“ öffnet direkt den bisherigen Dialog „Zeitraum eintragen“.
    - Region „Mehr“ gibt es nicht mehr. Die bisherigen Tests zu „Wann ich nicht kann“ und „Vergangene Wochen“ wandern in die Dialoge (gleiche Texte und Meldungen).
  - `bereiche.e2e.ts` (Z. 43): `region 'Mehr'` → `region 'Meine Minis'`; `minis-extras.e2e.ts`: Zeitraum-Schritte über den Chip.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Umsetzung.**
  - `einsaetze` mit `seit` (`const grenze = e.seit ?? archivGrenze(tagVon(e.jetzt))`); `einsaetzeAlle` wie `einsaetzeJetzt`, ohne `darfPlanFuehren`, mit `seit: '0000-01-01'`, mit Kommentar „Rechte prüft der Aufrufer“.
  - `meineMiniZahlen(id)`: nur eigenes Kind; `dienste` aus `einsaetzeAlle()`, `seit` = Beginn der ersten veröffentlichten Woche mit dem Kind, `team` aus `teamNummern` für die nächste eigene Woche.
  - Monatskürzel „Sept. 2023“: vorhandenen Kurzmonats-Helfer nehmen (`MONATE` in `leitung.ts` hat „Jän.“, „Feb.“ …); fehlt „Sept.“, dort ergänzen, wenn kein Test bricht, sonst eigener Helfer.
  - Die Inhalte des bisherigen Abschnitts „Mehr“ in die beiden Dialoge verschieben; Zustand (`zeitraumAuf` usw.) durch `offen`-Zustände ersetzen.
- [ ] **Step 4:** `npx vitest run --maxWorkers=2 src/lib src/routes/minis` → PASS; `npx playwright test src/routes/bereiche.e2e.ts src/routes/minis-extras.e2e.ts` → grün.
- [ ] **Step 5: Commit** → „P9f2b Task T0g: Familie „Meine Minis“ mit Chips und Dialogen statt „Mehr“, einsaetze ohne Zeitgrenze“.

### Task T0h: Alle Minis-Dialoge einer Größe zuordnen, E2E ohne Überstand

**Files:**
- Modify: alle Stellen mit `<Bestaetigung` unter `src/routes/minis`, `src/routes/leitung/minis`, `src/lib/components/minis` (Stand 20.11.: `MinisPflegen` 2, `NeuerPlan` 4, `WerWarDa` 1, `ExtraDialog`, `ProbeDialog`, `DemnaechstDialog`, Leitungsseite 3, Familienseite 2 plus die neuen aus T0g)
- Create: `src/routes/minis-dialoge.e2e.ts`

**Interfaces:**
- Produces: `src/routes/minis-dialoge.e2e.ts` mit dem Helfer `ohneUeberstand(page: Page): Promise<void>` (exportiert ist er nicht; spätere Blöcke ergänzen die Liste der Dialoge in dieser Datei).

- [ ] **Step 1: Zuordnung** (im Commit-Text als Tabelle):
  - **klein:** Rückfragen und Bestätigungen – Vertretung bestätigen/ablehnen, „Ich kann nicht“, Übernehmen, Zeitraum löschen, Absagen, Absage zurücknehmen, „Geht nicht“, Entwurf verwerfen, Veröffentlichen-Rückfrage, Zurücksetzen.
  - **mittel:** kurze Formulare und Listen – Jemanden eintragen, Wer war da?, Zeitraum eintragen, `ZeitraeumeDialog`, `VergangeneDialog`, `DemnaechstDialog`, Probe ansetzen, Merkmale/Familien in `MinisPflegen`, Ausgabe beschriften.
  - **groß:** lange Formulare – Extra-Dienst eintragen/bearbeiten.
  - Später (eigene Tasks setzen die Größe selbst): Gewand (mittel, Task 3/4), Ferien ergänzen/bearbeiten (mittel), Ferien-Abfrage starten (groß, Task 7), Ferien-Antwort (mittel, Task 8), Abschied melden/verabschieden (mittel), Abschied bestätigen/Doch nicht/Kommt zurück (klein, Task 11).
  - Wo ein Dialog `icon`/`erklaerung` sinnvoll hat (Formulare), setzen; Rückfragen bleiben ohne Icon.
- [ ] **Step 2: E2E** `minis-dialoge.e2e.ts`, je Projekt (`handy` 390 px, `pc` 1440 px):

```ts
async function ohneUeberstand(page: Page) {
	const dialog = page.locator('dialog[open]');
	await expect(dialog).toBeVisible();
	const fehler = await dialog.evaluate((d) => {
		const rand = d.getBoundingClientRect();
		const zuBreit = [d, ...d.querySelectorAll('*')].filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible');
		const draussen = [...d.querySelectorAll('*')].filter((el) => {
			const r = el.getBoundingClientRect();
			return r.width > 0 && (r.right > rand.right + 1 || r.left < rand.left - 1);
		});
		return [...zuBreit, ...draussen].map((el) => el.outerHTML.slice(0, 80));
	});
	expect(fehler).toEqual([]);
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}
```

  - Tests: „Leitung: alle Dialoge auf Heute, Plan, Neuer Plan, Minis“ und „Familie: alle Dialoge auf Meine Wochen, Plan, Gesucht“. Je Dialog: öffnen (über die echte Oberfläche), `ohneUeberstand`, mit „Abbrechen“ oder „Schließen“ schließen, prüfen, dass sich nichts geändert hat (z. B. Zahl in „Heute (n)“ gleich).
  - Dialoge, die einen bestimmten Zustand brauchen (z. B. „Jemanden eintragen“ braucht eine Vertretung ohne Ersatz), über die Oberfläche herstellen wie in `minis-extras.e2e.ts`; nie neu laden zwischen Rollen.
  - Für Elemente, die absichtlich verdeckt überlaufen (z. B. Text mit `text-overflow: ellipsis`), gilt die `overflowX`-Ausnahme im Helfer; mehr Ausnahmen nur mit Kommentar.
- [ ] **Step 3:** `npx playwright test src/routes/minis-dialoge.e2e.ts` → grün (handy, pc). Gefundenes Überstehen beheben (meist `min-width: 0` in Rastern, lange Wörter `overflow-wrap: anywhere`).
- [ ] **Step 4:** `npx vitest run --maxWorkers=2 src/lib/components src/routes/minis src/routes/leitung/minis` → grün.
- [ ] **Step 5: Commit** → „P9f2b Task T0h: alle Minis-Dialoge mit fester Größe, E2E ohne seitlichen Überstand“.

**Block-Review 0** (Task T0a–T0h):
- Entspricht der Aufbau den drei Entwürfen (Reihenfolge am Handy, zwei Spalten ab 1024 px)?
- Alte Abschnitte („Die nächsten Wochen“, „Extra-Dienste & Proben“, „Auf einen Blick“, „Vertretung gesucht“, „Proben & Mini-Stunden“, „Mehr“) vollständig ersetzt, Tests umgezogen statt gelöscht?
- Startzahlen unverändert, Knopfnamen und Meldungen der vorhandenen Aktionen unverändert?
- Dialoge: Größe je Dialog, Schließen-Knopf, „Abbrechen“ ändert nichts, kein Überstand bei 390/1440 px?
- Hell/Dunkel nur über Tokens, kein `transform`, Bildschirmleser (Obermini-Stern, Listen mit Namen, Chips mit `aria-label`).
- `ExtrasLeitung` und `ProbenTeil` gelöscht ohne tote Verweise.

---

## Block 1 – Gewand und „Vor dem Dienst“ (Spez. §1)

### Task 1: Reine Logik Gewand und „Vor dem Dienst“, Merkmale

**Files:**
- Create: `src/lib/minis/gewand.ts`, `src/lib/minis/gewand.spec.ts`, `src/lib/minis/vordienst.ts`, `src/lib/minis/vordienst.spec.ts`
- Modify: `src/lib/demo/minis.ts` (`MiniMerkmale`, `startMinisMerkmale`), `src/lib/demo/minisPlanAktionen.svelte.ts` (`Merkmal`, `merkmaleSchreiben`), `src/lib/demo/minisPlanAktionen.spec.ts`

**Interfaces:**
- Consumes: `Dienstwoche`, `Vertretung`, `Mini`, `tagPlus`, `wochenEnde` (`dienstwochen.ts`).
- Produces: alles aus `gewand.ts` und `vordienst.ts` laut Interface-Index. `MiniMerkmale` bekommt `gewand?: number`. `ausgeschieden` folgt in Task 9, damit dieser Task ohne `abschied.ts` auskommt. `Merkmal = 'obermini' | 'inVorbereitung'`, `merkmaleSchreiben` wird exportiert.

- [ ] **Step 1: Failing tests** `src/lib/minis/gewand.spec.ts`

```ts
import { describe, expect, it } from 'vitest';
import {
	GEWAND_GROESSEN,
	gewandGlockeText,
	gewandMeldungTitel,
	gewandOffen,
	gewandText,
	istGewandGroesse
} from './gewand';

describe('Gewandgröße (P9f2b §1.1)', () => {
	it('100 bis 180 in 5er-Schritten', () => {
		expect(GEWAND_GROESSEN[0]).toBe(100);
		expect(GEWAND_GROESSEN.at(-1)).toBe(180);
		expect(GEWAND_GROESSEN).toHaveLength(17);
		expect(istGewandGroesse(140)).toBe(true);
		expect(istGewandGroesse(142)).toBe(false);
		expect(istGewandGroesse(95)).toBe(false);
		expect(istGewandGroesse(185)).toBe(false);
		expect(istGewandGroesse(Number.NaN)).toBe(false);
	});
	it('Text: Zahl oder „nicht bekannt“', () => {
		expect(gewandText(140)).toBe('140');
		expect(gewandText(undefined)).toBe('nicht bekannt');
	});
	it('Meldung offen bis erledigt; Titel für die Leitung, Glocke ohne Namen', () => {
		const m = { id: 'gw1', miniId: 'k-elias', am: '2026-11-20T10:00', groesse: 140 };
		expect(gewandOffen(m)).toBe(true);
		expect(gewandOffen({ ...m, erledigt: { am: '2026-11-21T09:00', ergebnis: 'passt' } })).toBe(false);
		expect(gewandMeldungTitel('Elias', 140)).toBe('Elias: Gewand wird zu klein (jetzt 140)');
		expect(gewandMeldungTitel('Elias', undefined)).toBe(
			'Elias: Gewand wird zu klein (Größe nicht bekannt)'
		);
		expect(gewandGlockeText({ ergebnis: 'neu', groesse: 145 })).toBe('Gewandgröße aktualisiert: 145');
		expect(gewandGlockeText({ ergebnis: 'passt' })).toBe(
			'Das Gewand passt laut Minis-Verantwortlichen noch.'
		);
	});
});
```

- [ ] **Step 2: Failing tests** `src/lib/minis/vordienst.spec.ts`. Die Tage sind geprüft: 15.11., 22.11., 29.11., 6.12., 13.12. und 20.12.2026 sind Sonntage.

```ts
import { describe, expect, it } from 'vitest';
import type { Dienstwoche } from './dienstwochen';
import {
	oberminisDerWoche,
	VOR_DIENST_MAX,
	VOR_DIENST_STANDARD,
	vorDemDienst,
	vorDienstFehler,
	vorDienstText
} from './vordienst';

const w = (beginn: string, minis: string[], mehr: Partial<Dienstwoche> = {}): Dienstwoche => ({
	id: `dw-${beginn}`,
	beginn,
	minis,
	veroeffentlicht: true,
	...mehr
});
const wochen = [
	w('2026-11-22', ['k-elias', 'k-hannah']),
	w('2026-11-29', ['k-jonas']),
	w('2026-12-06', ['k-elias'])
];

describe('Karte „Vor dem Dienst“ (P9f2b §1.2)', () => {
	it('sichtbar ab dem Sonntag vor der Dienstwoche bis zu ihrem Samstag', () => {
		const e = { wochen, vertretungen: [], miniIds: ['k-elias'] };
		expect(vorDemDienst({ ...e, heute: '2026-11-14' })).toBeUndefined();
		expect(vorDemDienst({ ...e, heute: '2026-11-15' })?.woche.beginn).toBe('2026-11-22');
		expect(vorDemDienst({ ...e, heute: '2026-11-28' })?.woche.beginn).toBe('2026-11-22');
		expect(vorDemDienst({ ...e, heute: '2026-11-29' })?.woche.beginn).toBe('2026-12-06');
		expect(vorDemDienst({ ...e, heute: '2026-12-13' })).toBeUndefined();
	});
	it('nur eigene Kinder der Woche; Woche für alle: alle eigenen; Entwurf zählt nicht', () => {
		expect(
			vorDemDienst({ wochen, vertretungen: [], miniIds: ['k-elias', 'k-mia'], heute: '2026-11-20' })
				?.minis
		).toEqual(['k-elias']);
		expect(
			vorDemDienst({
				wochen: [w('2026-12-20', [], { alle: true })],
				vertretungen: [],
				miniIds: ['k-elias', 'k-mia'],
				heute: '2026-12-14'
			})?.minis
		).toEqual(['k-elias', 'k-mia']);
		expect(
			vorDemDienst({
				wochen: [w('2026-11-22', ['k-elias'], { veroeffentlicht: false })],
				vertretungen: [],
				miniIds: ['k-elias'],
				heute: '2026-11-20'
			})
		).toBeUndefined();
	});
	it('bestätigte Vertretung zählt als eigene Woche, die früheste gewinnt', () => {
		const v = [
			{
				id: 'v1',
				dienstwocheId: 'dw-2026-11-29',
				gottesdienstId: 'g1',
				von: 'k-jonas',
				uebernimmt: 'k-elias',
				bestaetigt: true
			}
		];
		const r = vorDemDienst({ wochen, vertretungen: v, miniIds: ['k-elias'], heute: '2026-11-29' });
		expect(r?.woche.beginn).toBe('2026-11-29');
		expect(r?.minis).toEqual(['k-elias']);
		expect(
			vorDemDienst({
				wochen,
				vertretungen: [{ ...v[0], bestaetigt: false }],
				miniIds: ['k-elias'],
				heute: '2026-11-29'
			})?.woche.beginn
		).toBe('2026-12-06');
	});
	it('Text: Standard ohne eigenen Text, höchstens 300 Zeichen', () => {
		expect(vorDienstText(null)).toBe(VOR_DIENST_STANDARD);
		expect(vorDienstText('   ')).toBe(VOR_DIENST_STANDARD);
		expect(vorDienstText(' Bitte pünktlich. ')).toBe('Bitte pünktlich.');
		expect(vorDienstFehler('x'.repeat(VOR_DIENST_MAX))).toBeNull();
		expect(vorDienstFehler('x'.repeat(VOR_DIENST_MAX + 1))).toBe('Höchstens 300 Zeichen.');
	});
	it('Oberminis der Woche: nur eingeteilte; Woche für alle: keine', () => {
		const minis = [
			{ id: 'k-elias', obermini: true },
			{ id: 'k-hannah', obermini: true },
			{ id: 'k-jonas', obermini: false }
		];
		expect(oberminisDerWoche({ minis: ['k-jonas', 'k-hannah'] }, minis)).toEqual(['k-hannah']);
		expect(oberminisDerWoche({ minis: [], alle: true }, minis)).toEqual([]);
	});
});
```

- [ ] **Step 3:** `npx vitest run --maxWorkers=2 src/lib/minis/gewand.spec.ts src/lib/minis/vordienst.spec.ts` → FAIL (Module fehlen).

- [ ] **Step 4: Implementierung** `src/lib/minis/gewand.ts`

```ts
/**
 * Gewandgröße der Minis (Rework P9f2b, Spez. §1.1): reine Regeln ohne
 * Zustand. Die Größe ist die Länge in cm, 100 bis 180 in 5er-Schritten. Die
 * Glocken-Texte nennen nie einen Namen (E-P9e-6).
 */
export const GEWAND_MIN = 100;
export const GEWAND_MAX = 180;
export const GEWAND_SCHRITT = 5;
export const GEWAND_GROESSEN: readonly number[] = Array.from(
	{ length: (GEWAND_MAX - GEWAND_MIN) / GEWAND_SCHRITT + 1 },
	(_, i) => GEWAND_MIN + i * GEWAND_SCHRITT
);
export const GEWAND_MESSHINWEIS = 'Gemessen wird vom Hals bis knapp über den Knöchel.';

export const istGewandGroesse = (n: number): boolean =>
	Number.isInteger(n) && GEWAND_GROESSEN.includes(n);

export const gewandText = (g: number | undefined): string =>
	g === undefined ? 'nicht bekannt' : String(g);

/** Eine Größenänderung mit Datum (für den Verlauf, Spez. §1.1/§4). */
export type GewandAenderung = { miniId: string; am: string; groesse: number };

export type GewandErgebnis = { ergebnis: 'neu'; groesse: number } | { ergebnis: 'passt' };

/** „Gewand wird zu klein“ von der Familie; bleibt nach dem Erledigen gespeichert. */
export type GewandMeldung = {
	id: string;
	miniId: string;
	am: string;
	/** Größe zur Zeit der Meldung. */
	groesse?: number;
	erledigt?: { am: string } & GewandErgebnis;
};

export const gewandOffen = (m: GewandMeldung): boolean => !m.erledigt;

export const gewandMeldungTitel = (name: string, groesse: number | undefined): string =>
	`${name}: Gewand wird zu klein (${groesse === undefined ? 'Größe nicht bekannt' : `jetzt ${groesse}`})`;

export const gewandGlockeText = (e: GewandErgebnis): string =>
	e.ergebnis === 'neu'
		? `Gewandgröße aktualisiert: ${e.groesse}`
		: 'Das Gewand passt laut Minis-Verantwortlichen noch.';
```

- [ ] **Step 5: Implementierung** `src/lib/minis/vordienst.ts`

```ts
/**
 * Karte „Vor dem Dienst“ (Rework P9f2b, Spez. §1.2): reine Regeln. Sichtbar ab
 * dem Sonntag vor Beginn einer eigenen Dienstwoche bis zu deren Samstag.
 * Eigene Woche: eingeteilt, Woche für alle oder per bestätigter Vertretung
 * (wie `wannDran` in `leitung.ts`). Nur veröffentlichte Wochen.
 */
import { tagPlus, wochenEnde, type Dienstwoche, type Mini, type Vertretung } from './dienstwochen';

export const VOR_DIENST_MAX = 300;
export const VOR_DIENST_STANDARD =
	'Bitte 15 Minuten vor Beginn in der Sakristei sein. Gewand anziehen, Hände waschen, kurz besprechen, wer was macht.';

export type VorDienst = { woche: Dienstwoche; minis: string[] };

export function vorDemDienst(e: {
	wochen: readonly Dienstwoche[];
	vertretungen: readonly Vertretung[];
	miniIds: readonly string[];
	heute: string;
}): VorDienst | undefined {
	const eigene = (w: Dienstwoche): string[] =>
		w.alle
			? [...e.miniIds]
			: e.miniIds.filter(
					(id) =>
						w.minis.includes(id) ||
						e.vertretungen.some(
							(v) => v.dienstwocheId === w.id && v.bestaetigt && v.uebernimmt === id
						)
				);
	const treffer = e.wochen
		.filter((w) => w.veroeffentlicht)
		.filter((w) => tagPlus(w.beginn, -7) <= e.heute && e.heute <= wochenEnde(w.beginn))
		.sort((a, b) => a.beginn.localeCompare(b.beginn))
		.map((w) => ({ woche: w, minis: eigene(w) }))
		.find((x) => x.minis.length > 0);
	return treffer;
}

export const vorDienstText = (text: string | null | undefined): string =>
	text?.trim() || VOR_DIENST_STANDARD;

export const vorDienstFehler = (text: string): string | null =>
	text.trim().length > VOR_DIENST_MAX ? `Höchstens ${VOR_DIENST_MAX} Zeichen.` : null;

/** Oberminis des Teams der Woche; in Wochen für alle gibt es kein Team. */
export const oberminisDerWoche = (
	w: Pick<Dienstwoche, 'minis' | 'alle'>,
	minis: readonly Pick<Mini, 'id' | 'obermini'>[]
): string[] => (w.alle ? [] : w.minis.filter((id) => minis.some((m) => m.id === id && m.obermini)));
```

- [ ] **Step 6:** Tests von Step 3 → PASS.

- [ ] **Step 7: Merkmale.**
  - `MiniMerkmale` in `src/lib/demo/minis.ts` auf `{ obermini?: true; inVorbereitung?: true; /** P9f2b: Gewandlänge in cm (100–180, 5er-Schritte). */ gewand?: number }` erweitern.
  - In `startMinisMerkmale` Startgrößen ergänzen: Elias 140, Hannah 135, Katharina 150, Jonas 130. Andere Kinder bleiben ohne Größe, damit „nicht bekannt“ in der Demo vorkommt.
  - Mit `grep -rn "startMinisMerkmale\|minisMerkmale" src --include=*.spec.ts` prüfen, ob ein Test die Merkmale als Ganzes vergleicht. Wenn ja, die Erwartung um `gewand` ergänzen und die Stelle im Commit nennen.
  - In `minisPlanAktionen.svelte.ts`:
    - `export type Merkmal = 'obermini' | 'inVorbereitung';` statt `keyof MiniMerkmale`. Sonst bricht `merkmalText: Record<Merkmal, string>` in `MinisPflegen.svelte`.
    - `merkmaleSchreiben` exportieren und so ändern, dass es jedes nicht leere Merkmal behält:

```ts
/** Merkmale eines Minis schreiben; ganz leere Einträge fallen weg (P9f2b: Gewand, Abschied bleiben). */
export function merkmaleSchreiben(kindId: string, m: MiniMerkmale): void {
	const alle = { ...demo.minisMerkmale };
	const gesetzt = Object.values(m).some((x) => x !== undefined);
	if (gesetzt) alle[kindId] = { ...m };
	else delete alle[kindId];
	demo.minisMerkmale = alle;
}
```

- [ ] **Step 8: Test** in `minisPlanAktionen.spec.ts` (Rolle wie die vorhandenen Tests der Datei setzen):

```ts
it('P9f2b: Obermini aus lässt die Gewandgröße stehen', () => {
	alsLeitung(); // Helfer der Datei bzw. wie dort demo.rolle/ichId setzen
	demo.minisMerkmale = { ...demo.minisMerkmale, 'k-elias': { obermini: true, gewand: 140 } };
	const umkehr = merkmalSetzen('k-elias', 'obermini', false);
	expect(umkehr).not.toBeNull();
	expect(demo.minisMerkmale['k-elias']).toEqual({ gewand: 140 });
	umkehr!();
	expect(demo.minisMerkmale['k-elias']).toEqual({ obermini: true, gewand: 140 });
});
```

- [ ] **Step 9:** `npx vitest run --maxWorkers=2 src/lib/minis src/lib/demo/minisPlanAktionen.spec.ts src/lib/demo/minis.spec.ts` → PASS, `npm run check` → 0 Fehler.
- [ ] **Step 10: Commit** mit expliziten Pfaden → „P9f2b Task 1: Gewandgröße und Karte „Vor dem Dienst“ als reine Logik, Merkmale behalten Gewand“.

### Task 2: Zustand und Aktionen für Gewand und „Vor dem Dienst“, „Bitte erledigen“-Art `gewand`

**Files:**
- Create: `src/lib/demo/minisGewand.svelte.ts`, `src/lib/demo/minisGewand.spec.ts`
- Modify: `src/lib/demo/zustand.svelte.ts` (Felder), `src/lib/minis/leitung.ts`, `src/lib/minis/leitung.spec.ts`

**Interfaces:**
- Consumes:
  - aus Task 1: alles.
  - bestehend: `demo`, `neueId`, `Umkehr`, `melden as glockeMelden`, `meldungenEntfernen`, `kennungenFuerKind` (`zustand.svelte.ts`); `alleMinis`, `darfPlanFuehren`, `istMeinMini`, `jetztLokal` (`minisAktionen.svelte.ts`); `meineMiniIds` (`familie.svelte.ts`); `merkmaleSchreiben` (Task 1).
- Produces: `minisGewand.svelte.ts` laut Interface-Index. In `leitung.ts` kommen `GewandZuErledigen`, die Art `gewand` und `erledigenStart` dazu, und `bitteErledigen` bekommt den 7. Parameter.

- [ ] **Step 1: Felder** in `startzustand()` neben `minisMerkmale`:

```ts
		/** P9f2b: Größenänderungen des Gewands mit Datum (Verlauf). Nie gelöscht. */
		minisGewandVerlauf: [] as GewandAenderung[],
		/** P9f2b: „Gewand wird zu klein“; erledigte bleiben stehen. */
		minisGewandMeldungen: [] as GewandMeldung[],
		/** P9f2b: Text der Karte „Vor dem Dienst“; null = Standardtext. */
		minisVorDienstText: null as string | null,
```

- [ ] **Step 2: Failing tests** `src/lib/minis/leitung.spec.ts` (neues `describe` am Ende):

```ts
describe('P9f2b: Gewand in „Bitte erledigen“', () => {
	const g = { id: 'g1', start: '2026-11-22T09:30', titel: 'Sonntagsmesse', ort: 'Pfarrkirche' };
	const v = { id: 'v1', dienstwocheId: 'dw', gottesdienstId: 'g1', von: 'k-a', uebernimmt: 'k-b', bestaetigt: false };
	it('nach dem Tag der Meldung einsortiert, mit Schlüssel und Beginn', () => {
		const liste = bitteErledigen([v], [], [g], [], [], [], [
			{ meldungId: 'gw1', miniId: 'k-elias', am: '2026-11-20T10:00', groesse: 140 }
		]);
		expect(liste.map((e) => e.art)).toEqual(['gewand', 'wartet']);
		expect(erledigenSchluessel(liste[0])).toBe('gewand-gw1');
		expect(erledigenStart(liste[0])).toBe('2026-11-20T10:00');
		expect(erledigenStart(liste[1])).toBe('2026-11-22T09:30');
	});
});
```

- [ ] **Step 3: Failing tests** `src/lib/demo/minisGewand.spec.ts`. Rollen-Helfer wie in `minisExtras.spec.ts` (`alsElias`: `rolle`/`hauptrolle` `'jugend'`, `kontoId` `'k-elias'`; `alsLeitung`: `'leitung'`, `ichId` `'p-markus'`), `beforeEach(() => demoZuruecksetzen())`.

```ts
describe('P9f2b Gewand', () => {
	it('Leitung setzt die Größe, Verlauf mit Datum, Umkehr; ungültig oder als Familie: null', () => {
		alsLeitung();
		expect(gewandSetzen('k-elias', 142)).toBeNull();
		const u = gewandSetzen('k-elias', 145);
		expect(u).not.toBeNull();
		expect(demo.minisMerkmale['k-elias'].gewand).toBe(145);
		expect(demo.minisGewandVerlauf.at(-1)).toMatchObject({ miniId: 'k-elias', groesse: 145 });
		u!();
		expect(demo.minisMerkmale['k-elias'].gewand).toBe(140);
		expect(demo.minisGewandVerlauf).toHaveLength(0);
		expect(gewandSetzen('k-elias', null)).not.toBeNull();
		expect(demo.minisMerkmale['k-elias'].gewand).toBeUndefined();
		expect(demo.minisMerkmale['k-elias'].obermini).toBe(true);
		alsElias();
		expect(gewandSetzen('k-elias', 150)).toBeNull();
	});
	it('Familie meldet einmal, zieht zurück, Umkehr; fremdes Kind: null', () => {
		alsElias();
		expect(darfGewandMelden('k-elias')).toBe(true);
		const u = gewandMelden('k-elias');
		expect(u).not.toBeNull();
		expect(offeneGewandMeldung('k-elias')).toMatchObject({ miniId: 'k-elias', groesse: 140 });
		expect(darfGewandMelden('k-elias')).toBe(false);
		expect(gewandMelden('k-elias')).toBeNull();
		expect(gewandMelden('k-hannah')).toBeNull();
		const z = gewandZurueckziehen('k-elias');
		expect(z).not.toBeNull();
		expect(offeneGewandMeldung('k-elias')).toBeUndefined();
		z!();
		expect(offeneGewandMeldung('k-elias')).toBeDefined();
	});
	it('Leitung erledigt mit neuer Größe: Merkmal, Glocke ohne Namen an die Familie, Umkehr', () => {
		alsElias();
		gewandMelden('k-elias');
		alsLeitung();
		const [m] = offeneGewandMeldungen();
		const u = gewandErledigen(m.id, { ergebnis: 'neu', groesse: 145 });
		expect(u).not.toBeNull();
		expect(demo.minisMerkmale['k-elias'].gewand).toBe(145);
		expect(offeneGewandMeldungen()).toHaveLength(0);
		expect(demo.minisGewandMeldungen[0].erledigt).toMatchObject({ ergebnis: 'neu', groesse: 145 });
		const glocke = demo.meldungen.find((x) => x.id === `minis-gewand:${m.id}`);
		expect(glocke?.text).toBe('Gewandgröße aktualisiert: 145');
		expect(glocke?.text).not.toContain('Elias');
		expect(glocke?.an).toEqual(kennungenFuerKind('k-elias'));
		u!();
		expect(offeneGewandMeldungen()).toHaveLength(1);
		expect(demo.minisMerkmale['k-elias'].gewand).toBe(140);
		expect(demo.meldungen.some((x) => x.id === `minis-gewand:${m.id}`)).toBe(false);
	});
	it('„Passt noch“: Größe bleibt, Glocke „passt noch“; als Familie nicht erledigen', () => {
		alsElias();
		gewandMelden('k-elias');
		const id = demo.minisGewandMeldungen[0].id;
		expect(gewandErledigen(id, { ergebnis: 'passt' })).toBeNull();
		alsLeitung();
		expect(gewandErledigen(id, { ergebnis: 'passt' })).not.toBeNull();
		expect(demo.minisMerkmale['k-elias'].gewand).toBe(140);
		expect(demo.meldungen.find((x) => x.id === `minis-gewand:${id}`)?.text).toBe(
			'Das Gewand passt laut Minis-Verantwortlichen noch.'
		);
	});
	it('Text „Vor dem Dienst“: Leitung setzt, Standard wieder mit null, Familie nicht, zu lang nicht', () => {
		alsLeitung();
		expect(vorDienstTextSetzen('x'.repeat(301))).toBeNull();
		const u = vorDienstTextSetzen('Bitte pünktlich.');
		expect(demo.minisVorDienstText).toBe('Bitte pünktlich.');
		u!();
		expect(demo.minisVorDienstText).toBeNull();
		vorDienstTextSetzen('Bitte pünktlich.');
		expect(vorDienstTextSetzen(null)).not.toBeNull();
		expect(demo.minisVorDienstText).toBeNull();
		alsElias();
		expect(vorDienstTextSetzen('Hallo')).toBeNull();
	});
	it('vorDienstJetzt: eigene Woche ab dem Sonntag davor, Gewand je Kind, Oberminis des Teams', () => {
		const heute = jetztLokal().slice(0, 10);
		const beginn = tagPlus(wochenBeginn(heute), 7);
		demo.dienstwochen = [
			{ id: 'dw-test', beginn, minis: ['k-elias', 'k-hannah', 'k-jonas'], veroeffentlicht: true }
		];
		alsElias();
		expect(vorDienstJetzt()).toEqual({
			text: VOR_DIENST_STANDARD,
			woche: expect.objectContaining({ id: 'dw-test' }),
			kinder: [{ id: 'k-elias', gewand: 140 }],
			oberminis: ['k-elias', 'k-hannah']
		});
		alsLeitung();
		expect(vorDienstJetzt()).toBeUndefined();
	});
});
```

- [ ] **Step 4:** `npx vitest run --maxWorkers=2 src/lib/demo/minisGewand.spec.ts src/lib/minis/leitung.spec.ts` → FAIL.

- [ ] **Step 5: `leitung.ts`.**

```ts
/** P9f2b (Spez. §1.1): eine offene Meldung „Gewand wird zu klein“. */
export type GewandZuErledigen = { meldungId: string; miniId: string; am: string; groesse?: number };

export type Erledigen =
	| { art: 'wartet' | 'ohne'; vertretung: Vertretung; gottesdienst: PlanGottesdienst }
	| { art: 'werWarDa'; woche: Dienstwoche; gottesdienst: PlanGottesdienst }
	| ({ art: 'extra' } & ExtraZuErledigen)
	| ({ art: 'extraAbsprung' } & ExtraZuErledigen)
	| ({ art: 'gewand' } & GewandZuErledigen);

// RANG um gewand: 3 ergänzen (nach allem, was am selben Zeitpunkt wartet).

/** Wonach „Bitte erledigen“ sortiert: Beginn des Gottesdienstes bzw. Zeitpunkt der Meldung. */
export const erledigenStart = (e: Erledigen): string =>
	'gottesdienst' in e ? e.gottesdienst.start : e.am;
```

  - In `erledigenSchluessel` für `gewand` `gewand-${e.meldungId}` liefern.
  - `bitteErledigen` bekommt `gewand: readonly GewandZuErledigen[] = []` als 7. Parameter. Es hängt `gewand.map((e) => ({ art: 'gewand', ...e }))` an und sortiert mit `erledigenStart(a).localeCompare(erledigenStart(b)) || RANG[a.art] - RANG[b.art]`.
  - Bestehende Aufrufer bleiben unverändert.
  - Den Kopfkommentar um „P9f2b: Gewand-Meldungen“ ergänzen.

- [ ] **Step 6: `minisGewand.svelte.ts`.** Kopfkommentar mit den Rechten je Aktion wie in `minisAktionen.svelte.ts`. Kernstücke:

```ts
const aktiv = (id: string) => alleMinis().some((m) => m.id === id);
const offen = (id: string) => demo.minisGewandMeldungen.find((m) => m.miniId === id && gewandOffen(m));
const glockeId = (meldungId: string) => `minis-gewand:${meldungId}`;

export function gewandVon(kindId: string): number | undefined {
	if (!istMeinMini(kindId) && !darfPlanFuehren()) return undefined;
	return demo.minisMerkmale[kindId]?.gewand;
}

/** Leitung: Größe setzen (null = nicht bekannt). Neue Größen kommen mit Datum in den Verlauf. */
export function gewandSetzen(kindId: string, groesse: number | null): Umkehr | null {
	if (!darfPlanFuehren() || !aktiv(kindId)) return null;
	if (groesse !== null && !istGewandGroesse(groesse)) return null;
	const alt: MiniMerkmale = { ...(demo.minisMerkmale[kindId] ?? {}) };
	if ((alt.gewand ?? null) === groesse) return null;
	const neu: MiniMerkmale = { ...alt };
	if (groesse === null) delete neu.gewand;
	else neu.gewand = groesse;
	merkmaleSchreiben(kindId, neu);
	const eintrag = groesse === null ? null : { miniId: kindId, am: jetztLokal(), groesse };
	if (eintrag) demo.minisGewandVerlauf.push(eintrag);
	const nachher = JSON.stringify(demo.minisMerkmale[kindId] ?? {});
	return () => {
		if (JSON.stringify(demo.minisMerkmale[kindId] ?? {}) !== nachher) return;
		merkmaleSchreiben(kindId, alt);
		if (!eintrag) return;
		// $state-Proxys: nicht über die Objekt-Identität suchen, sondern über die Felder.
		const i = demo.minisGewandVerlauf.findLastIndex(
			(x) => x.miniId === eintrag.miniId && x.am === eintrag.am && x.groesse === eintrag.groesse
		);
		if (i >= 0) demo.minisGewandVerlauf.splice(i, 1);
	};
}

export const darfGewandMelden = (kindId: string) => istMeinMini(kindId) && !offen(kindId);

export function gewandMelden(kindId: string): Umkehr | null {
	if (!darfGewandMelden(kindId)) return null;
	const id = neueId('gw');
	const groesse = demo.minisMerkmale[kindId]?.gewand;
	demo.minisGewandMeldungen.push({
		id,
		miniId: kindId,
		am: jetztLokal(),
		...(groesse !== undefined ? { groesse } : {})
	});
	return () => {
		const m = demo.minisGewandMeldungen.find((x) => x.id === id);
		if (m && gewandOffen(m)) demo.minisGewandMeldungen = demo.minisGewandMeldungen.filter((x) => x.id !== id);
	};
}
```

  - `offeneGewandMeldung(kindId)`: `istMeinMini(kindId) || darfPlanFuehren()`, dann `offen(kindId)`.
  - `darfGewandZurueckziehen(kindId)`: `istMeinMini(kindId) && !!offen(kindId)`.
  - `gewandZurueckziehen`: Snapshot (`$state.snapshot`) der offenen Meldung entfernen. Die Umkehr fügt sie wieder ein, wenn es inzwischen keine andere offene Meldung des Kindes gibt.
  - `offeneGewandMeldungen()`: nur `darfPlanFuehren()`; offene Meldungen aktiver Minis, nach `am` sortiert.
  - `gewandErledigen(meldungId, e)`:
    - Nur `darfPlanFuehren()`, Meldung offen.
    - Bei `ergebnis: 'neu'` muss `istGewandGroesse(e.groesse)` gelten. Dann `const groesseZurueck = gewandSetzen(m.miniId, e.groesse)`; das ist `null`, wenn die Größe schon so ist, das ist erlaubt.
    - `m.erledigt = { am: jetztLokal(), ...e }`.
    - `glockeMelden({ id: glockeId(m.id), art: 'minis', text: gewandGlockeText(e), pfad: '/minis', an: kennungenFuerKind(m.miniId) })`.
    - Die Umkehr macht `delete m.erledigt`, ruft `groesseZurueck?.()` auf und `meldungenEntfernen(glockeId(m.id))`.
  - `vorDienstTextSetzen(text)`:
    - Nur `darfPlanFuehren()`.
    - `const t = text?.trim() || null`. Hat `t` mehr als `VOR_DIENST_MAX` Zeichen → `null`.
    - `t === VOR_DIENST_STANDARD` gilt als `null`. Unverändert → `null`.
    - Schreiben, die Umkehr stellt den alten Wert her, solange der Text seither gleich ist.
  - `vorDienstJetzt()`:
    - Nur `demo.rolle !== 'leitung'`.
    - Bleibt wahr in Task 9: `vorDemDienst({ wochen: demo.dienstwochen, vertretungen: demo.vertretungen, miniIds: meineMiniIds().filter(aktiv), heute: jetztLokal().slice(0, 10) })`.
    - Ergebnis `{ text: vorDienstText(demo.minisVorDienstText), woche, kinder: minis.map((id) => ({ id, ...(g !== undefined ? { gewand: g } : {}) })), oberminis: oberminisDerWoche(woche, alleMinis()) }`. `kinder` hat keine `gewand`-Eigenschaft, wenn keine Größe bekannt ist.

- [ ] **Step 7:** Tests von Step 4 → PASS. Danach `npx vitest run --maxWorkers=2 src/lib/demo src/lib/minis` → grün.
- [ ] **Step 8: Commit** → „P9f2b Task 2: Zustand und Aktionen für Gewand und „Vor dem Dienst“, Gewand in „Bitte erledigen““.

### Task 3: Familie – Gewand-Chip in „Meine Minis“, Karte „Vor dem Dienst“ in „Nächste Dienstwoche“

Seit Block 0 gibt es „Meine Minis“ (T0g, mit `chips`/`menue`/`status`) und die kompakte „Nächste Dienstwoche“ (T0f, `DienstKarte kompakt` mit Snippet `zusatz`). Dieser Task hängt sich dort ein und baut keinen eigenen Abschnitt.

**Files:**
- Create: `src/lib/components/minis/VorDemDienst.svelte`, `src/lib/components/minis/GewandDialog.svelte`
- Modify: `src/routes/minis/+page.svelte`, `src/routes/minis/minis.svelte.spec.ts`, `src/lib/components/minis/p9f2b.svelte.spec.ts`

**Interfaces:**
- Consumes: `vorDienstJetzt`, `gewandVon`, `offeneGewandMeldung`, `darfGewandMelden`, `gewandMelden`, `darfGewandZurueckziehen`, `gewandZurueckziehen` (Task 2); `gewandText`, `GEWAND_MESSHINWEIS` (Task 1); `und` (`lib/minis/dran.ts`); `wochenZeitraumLang` (`lib/demo/minis.ts`); `MeineMinis` mit `chips` (T0g); `DienstKarte` mit `zusatz` (T0f); `Bestaetigung groesse="mittel"` (T0a).
- Produces:
  ```ts
  <VorDemDienst text={string} zeitraum={string} kinder={{ name: string; gewand?: number }[]}
  	oberminis={string[]} fuerKind={boolean} vorschau?={boolean} />
  <GewandDialog bind:offen name={string} fuerKind={boolean} gewand={number | undefined} gemeldet={boolean}
  	darfMelden={boolean} darfZurueckziehen={boolean} onmelden={() => void} onzurueck={() => void} />
  ```

- [ ] **Step 1: Failing Komponententests** in `p9f2b.svelte.spec.ts` (`render` aus `vitest-browser-svelte`, `page` aus `@vitest/browser/context`, Aufbau wie `extras/extras.svelte.spec.ts`):

```ts
describe('VorDemDienst (P9f2b §1.2)', () => {
	const basis = { text: VOR_DIENST_STANDARD, zeitraum: '22.–28. November', fuerKind: false };
	it('Text, Gewand und Obermini', async () => {
		render(VorDemDienst, { ...basis, kinder: [{ name: 'Elias', gewand: 140 }], oberminis: ['Hannah'] });
		await expect.element(page.getByRole('heading', { name: 'Vor dem Dienst' })).toBeVisible();
		await expect.element(page.getByText(VOR_DIENST_STANDARD)).toBeVisible();
		await expect.element(page.getByText('Gewand: 140')).toBeVisible();
		await expect.element(page.getByText('Obermini: Hannah')).toBeVisible();
	});
	it('ohne Größe, zwei Oberminis mit „und“, keiner: Zeile fehlt', async () => {
		const { unmount } = render(VorDemDienst, {
			...basis,
			kinder: [{ name: 'Elias' }],
			oberminis: ['Hannah', 'Katharina']
		});
		await expect.element(page.getByText('Gewandgröße noch nicht eingetragen')).toBeVisible();
		await expect.element(page.getByText('Obermini: Hannah und Katharina')).toBeVisible();
		unmount();
		render(VorDemDienst, { ...basis, kinder: [{ name: 'Elias', gewand: 140 }], oberminis: [] });
		await expect.element(page.getByText(/^Obermini/)).not.toBeInTheDocument();
	});
	it('Eltern mit zwei Kindern: je Kind mit Namen', async () => {
		render(VorDemDienst, {
			...basis,
			fuerKind: true,
			kinder: [{ name: 'Jonas', gewand: 130 }, { name: 'Mia' }],
			oberminis: []
		});
		await expect.element(page.getByText('Jonas · Gewand: 130')).toBeVisible();
		await expect.element(page.getByText('Mia · Gewandgröße noch nicht eingetragen')).toBeVisible();
	});
});

describe('GewandDialog (P9f2b §1.1)', () => {
	const basis = { offen: true, name: 'Elias', fuerKind: false, gewand: 140, onzurueck: () => {} };
	it('mittel, Größe, Messhinweis, „Gewand wird zu klein“ ruft onmelden', async () => {
		const onmelden = vi.fn();
		render(GewandDialog, { ...basis, gemeldet: false, darfMelden: true, darfZurueckziehen: false, onmelden });
		await expect.element(page.getByRole('dialog', { name: 'Dein Gewand' })).toHaveAttribute('data-groesse', 'mittel');
		await expect.element(page.getByText('Gewand: 140')).toBeVisible();
		await expect.element(page.getByText(GEWAND_MESSHINWEIS)).toBeVisible();
		await page.getByRole('button', { name: /^Gewand wird zu klein/ }).click();
		expect(onmelden).toHaveBeenCalled();
	});
	it('gemeldet: Status und „Zurückziehen“; Eltern: Titel mit Namen', async () => {
		const onzurueck = vi.fn();
		render(GewandDialog, { ...basis, fuerKind: true, gemeldet: true, darfMelden: false, darfZurueckziehen: true, onmelden: () => {}, onzurueck });
		await expect.element(page.getByRole('dialog', { name: 'Gewand von Elias' })).toBeVisible();
		await expect.element(page.getByText('Gewand zu klein gemeldet')).toBeVisible();
		await page.getByRole('button', { name: /^Zurückziehen/ }).click();
		expect(onzurueck).toHaveBeenCalled();
	});
});
```

- [ ] **Step 2:** `npx vitest run --maxWorkers=2 src/lib/components/minis/p9f2b.svelte.spec.ts` → FAIL.

- [ ] **Step 3: `VorDemDienst.svelte`** – Einschub in der Dienstkarte wie `.vor` in `familie-v1.html`:
  - `section class="vor-dienst"` mit `aria-labelledby` auf ein `h3` „Vor dem Dienst“ (in der Karte ist `h3` die richtige Ebene).
  - Darunter `.leise` mit `zeitraum` (nur bei `vorschau`; in der Dienstkarte steht der Zeitraum schon), dann `<p>{text}</p>`.
  - Eine Liste mit den Zeilen:
    - je Kind „Gewand: 140“ bzw. „Gewandgröße noch nicht eingetragen“; bei `fuerKind` mit dem Namen davor über `{TRENNER}`;
    - danach `Obermini: {und(oberminis)}` nur bei `oberminis.length`.
  - Icons: `star` vor der Obermini-Zeile, `shirt` vor der Gewand-Zeile.
  - Hinweis-Fläche aus Tokens (Hell/Dunkel), kein `transform`.
  - `vorschau` setzt `aria-label="Vorschau: Vor dem Dienst"` auf die Section und einen gestrichelten Rand.
- [ ] **Step 4: `GewandDialog.svelte`** auf `Bestaetigung groesse="mittel" icon="shirt"`:
  - Titel „Dein Gewand“ bzw. bei `fuerKind` „Gewand von {name}“; `erklaerung` = `GEWAND_MESSHINWEIS`.
  - Inhalt: „Gewand: {gewandText(gewand)}“ groß.
  - Nicht gemeldet: `ErfolgKnopf variante="leise"` „Gewand wird zu klein“ mit `ansage="Gemeldet"`, `pruefen={() => darfMelden}`, `onaktion={onmelden}`.
  - Gemeldet: `MinisStatus ton="wartet" text="Gewand zu klein gemeldet"` und `ErfolgKnopf ton="neutral" variante="leise"` „Zurückziehen“ mit `ansage="Zurückgezogen"`, `pruefen={() => darfZurueckziehen}`.
  - `bestaetigenText="Fertig"`, `onbestaetigen` schließt nur. Muster für `onlaeuft`/`gesperrt`: `ExtraKarte.svelte`.
- [ ] **Step 5: Seite** `routes/minis/+page.svelte`:
  - `const vorDienst = $derived(vorDienstJetzt())`.
  - In der „Nächsten Dienstwoche“ (T0f) im Snippet `zusatz`, nur wenn `vorDienst` und die Karte dieselbe Woche zeigt: `<VorDemDienst text={vorDienst.text} zeitraum={wochenZeitraumLang(vorDienst.woche.beginn)} kinder={vorDienst.kinder.map((k) => ({ name: name(k.id), gewand: k.gewand }))} oberminis={vorDienst.oberminis.map(name)} {fuerKind} />`. Nicht auf der Startseite.
  - In `chips(m)` von `MeineMinis` vorne: `{ id: 'gewand', icon: 'shirt', text: offeneGewandMeldung(m.id) ? 'Gewand · gemeldet' : gewandVon(m.id) ? `Gewand ${gewandVon(m.id)}` : 'Gewand ?', label: fuerKind ? `Gewand von ${m.name}` : 'Mein Gewand', onclick: () => gewandOeffnen(m.id) }`.
  - Handler im Dialog:
    - `const u = gewandMelden(id); melden(u ? 'Gemeldet. Die Minis-Verantwortlichen schauen sich das an.' : 'Das war nicht möglich.', u ? { rueckgaengig: u } : undefined)`;
    - Zurückziehen analog mit „Zurückgezogen.“.
- [ ] **Step 6: Seitentest** in `minis.svelte.spec.ts`. Rolle Elias, wie die bestehenden Tests der Datei es setzen.
  - In der Region „Meine Minis“ steht der Chip „Gewand 140“ (Name „Mein Gewand“); Klick öffnet „Dein Gewand“.
  - „Gewand wird zu klein“: Meldung „Gemeldet. Die Minis-Verantwortlichen schauen sich das an.“ mit „Rückgängig“; nach dem Schließen zeigt der Chip „Gewand · gemeldet“.
  - Mit einer Testwoche nächsten Sonntag (wie in Task 2, Step 3) steht in der Region „Nächste Dienstwoche“ „Vor dem Dienst“ mit dem Standardtext und „Obermini: Elias und Hannah“.
  - Ohne solche Woche keine Karte.
  - `npx vitest run --maxWorkers=2 src/routes/minis` muss weiter grün sein (Startzahlen unverändert).
- [ ] **Step 7:** `npx vitest run --maxWorkers=2 src/lib/components/minis src/routes/minis` → PASS. Den `GewandDialog` in `src/routes/minis-dialoge.e2e.ts` (T0h) aufnehmen.
- [ ] **Step 8: Commit** → „P9f2b Task 3: Familie – Gewand-Chip mit Dialog und Karte „Vor dem Dienst“ in der nächsten Dienstwoche“.

### Task 4: Leitung – Gewand in der Mini-Liste und in „Bitte erledigen“, Einstellung „Vor dem Dienst“, E2E Gewand

**Files:**
- Create: `src/lib/components/minis/VorDienstEinstellung.svelte`, `src/routes/minis-p9f2b.e2e.ts`
- Modify: `src/lib/components/minis/MinisPflegen.svelte`, `src/lib/components/minis/minis-pflegen.svelte.spec.ts`, `src/routes/leitung/minis/+page.svelte`, `src/routes/leitung/minis/leitung-minis.svelte.spec.ts`, `src/lib/components/minis/p9f2b.svelte.spec.ts`

**Interfaces:**
- Consumes: `gewandSetzen`, `offeneGewandMeldungen`, `gewandErledigen`, `vorDienstTextSetzen` (Task 2); `GEWAND_GROESSEN`, `gewandText`, `gewandMeldungTitel` (Task 1); `VOR_DIENST_MAX`, `VOR_DIENST_STANDARD`, `vorDienstText`, `vorDienstFehler` (Task 1); `VorDemDienst` (Task 3); `bitteErledigen`, `erledigenStart` (Task 2).
- Produces: `<VorDienstEinstellung text={string | null} onspeichern={(t: string | null) => boolean} />`.

- [ ] **Step 1: Failing tests:**
  - `p9f2b.svelte.spec.ts`, VorDienstEinstellung:
    - Das Textfeld „Text der Karte“ ist mit dem Standardtext vorbelegt, der Zähler zeigt „…/300“.
    - Die Vorschau (Region „Vorschau: Vor dem Dienst“) zeigt den Text und die Beispielzeilen „Gewand: 140“ und „Obermini: Hannah“.
    - Tippen ändert die Vorschau sofort.
    - „Speichern“ ruft `onspeichern('Neuer Text')`.
    - Mit mehr als 300 Zeichen erscheint der Fehler „Höchstens 300 Zeichen.“, und `onspeichern` wird nicht gerufen.
    - „Auf Standard zurücksetzen“ öffnet den Dialog „Text zurücksetzen?“. „Abbrechen“ ruft nichts, „Zurücksetzen“ ruft `onspeichern(null)`.
  - `minis-pflegen.svelte.spec.ts`, als Leitung:
    - Die Zeile von Elias zeigt „Gewand: 140“.
    - ⋯ → „Gewandgröße ändern“ öffnet den Dialog „Gewandgröße von Elias“ mit der Auswahl „Größe“ (Optionen „nicht bekannt“, 100 … 180).
    - Nach der Wahl 145 und „Speichern“ erscheint die Meldung „Gewandgröße von Elias: 145.“ mit „Rückgängig“, und die Zeile zeigt „Gewand: 145“.
    - „Abbrechen“ ändert nichts.
    - Bei unveränderter Auswahl zeigt „Speichern“ keinen Haken (`pruefen` false), und `demo.minisGewandVerlauf` bleibt leer.
  - `leitung-minis.svelte.spec.ts`:
    - Als Elias `gewandMelden('k-elias')` aufrufen (Rollenwechsel wie in den bestehenden P9f2a-Tests der Datei), dann als Leitung rendern.
    - Der Reiter heißt `Heute (3)`, unter „Bitte erledigen“ steht „Elias: Gewand wird zu klein (jetzt 140)“.
    - Auswahl „Neue Größe“ 145, dann „Erledigt“: Meldung „Gewandgröße auf 145 gesetzt. Die Familie bekommt Bescheid.“, danach `Heute (2)`.
    - Zweiter Fall „Passt noch“: Meldung „Erledigt. Die Familie bekommt Bescheid.“.
    - Ohne Meldung bleibt es bei `Heute (2)` und „Zwei Dinge warten auf euch.“.
- [ ] **Step 2:** FAIL bestätigen.
- [ ] **Step 3: `MinisPflegen.svelte`.**
  - In `.wer` unter den Marken die Zeile `.leise` „Gewand: {gewandText(demo.minisMerkmale[m.id]?.gewand)}“.
  - `eintraege(m)` um `{ text: 'Gewandgröße ändern', aktion: () => gewandOeffnen(m) }` ergänzen.
  - Der Dialog ist eine `Bestaetigung groesse="mittel" icon="shirt"` mit `titel="Gewandgröße von {name}"` und dem `fuss`-Snippet. Das Snippet enthält einen `ErfolgKnopf variante="haupt"` „Speichern“ mit `ansage="Gespeichert"` und `pruefen={() => auswahl !== aktuell}`. Seine `onaktion` ruft `gewandSetzen`, schließt den Dialog und meldet „Gewandgröße von {name}: {gewandText}.“ mit Rückgängig. Dazu kommt `Knopf variante="leise"` „Abbrechen“.
  - Im Dialog `<label class="feld"><span>Größe</span><select>`. Den Wert `''` mit dem Text „nicht bekannt“ als `null` behandeln, die Zahl mit `Number(...)`.
  - `bind:value` mit Zahlen in Strings halten, damit es keinen `@bind`-Kulturbug gibt.
- [ ] **Step 4: `VorDienstEinstellung.svelte`** am Ende von `MinisPflegen.svelte` einbinden, unter einem neuen `h2` „Einstellungen“ (gleiche Klasse wie die anderen Überschriften dort):
  - `textarea` (`maxlength` nicht setzen, damit der Fehler erscheinen kann) mit Zähler `{laenge}/{VOR_DIENST_MAX}`.
  - Die Vorschau ist `VorDemDienst` mit `vorschau`, `zeitraum="Beispielwoche"`, `kinder={[{ name: 'Elias', gewand: 140 }]}`, `oberminis={['Hannah']}` und `text={vorDienstText(eingabe)}`.
  - `ErfolgKnopf` „Speichern“ mit `ansage="Gespeichert"` und `pruefen={() => !fehler && geaendert}`.
  - `Knopf variante="leise"` „Auf Standard zurücksetzen“ führt in eine `Bestaetigung` mit Titel „Text zurücksetzen?“, Text „Dann gilt wieder der Standardtext.“ und Knopf „Zurücksetzen“.
  - Die Einbindung meldet „Gespeichert.“ bzw. „Standardtext gilt wieder.“ mit Rückgängig aus `vorDienstTextSetzen`.
- [ ] **Step 5: „Bitte erledigen“** in `routes/leitung/minis/+page.svelte`:
  - `const gewandSachen = $derived(offeneGewandMeldungen().map((m) => ({ meldungId: m.id, miniId: m.miniId, am: m.am, ...(m.groesse !== undefined ? { groesse: m.groesse } : {}) })))` als 7. Argument an `bitteErledigen`.
  - Die Zeile der Art `gewand` als `ErledigenZeile` (T0c):
    - `Datumsmarke` mit dem Tag von `am`, Titel `gewandMeldungTitel(name(miniId), groesse)`, Text „gemeldet am {formatTag(am)}“.
    - `MinisStatus ton="wartet" text="wartet"`.
    - `select` „Neue Größe“ (`aria-label` mit Namen) mit `GEWAND_GROESSEN`, vorgewählt die nächste Größe über der jetzigen.
    - `ErfolgKnopf variante="haupt"` „Erledigt“ mit `ansage="Erledigt"` und `pruefen={() => istGewandGroesse(neueGroesse)}`.
    - `ErfolgKnopf` „Passt noch“ mit `ansage="Erledigt"`.
    - Meldungen wie in Step 1, mit `rueckgaengig`.
  - Für `gewand` nicht `e.gottesdienst` lesen. Wo die Seite über `erledigen` iteriert und `e.gottesdienst.start` nutzt, `erledigenStart(e)` verwenden.
  - `npm run check` zeigt jede Stelle, die noch auf `gottesdienst` zugreift.
- [ ] **Step 6: E2E** `src/routes/minis-p9f2b.e2e.ts` anlegen.
  - Kopf und Helfer wie `minis-extras.e2e.ts`: `alsMarkusZumPlan` übernehmen; zurück zur Familie mit `kontoWechseln(page, /Mitglied ab 18/)` und `ueberAktivitaeten(page, 'Minis')`.
  - Test „Gewand wird zu klein → Leitung erledigt (P9f2b)“:
    1. `direktAls(page, 'mitglied', '/minis')`.
    2. In der Region „Meine Minis“ den Chip „Mein Gewand“ öffnen, „Gewand wird zu klein“ klicken. Es erscheinen „Gewand zu klein gemeldet“ und eine Meldung mit „Gemeldet.“; „Fertig“ schließt, der Chip zeigt „Gewand · gemeldet“.
    3. `alsMarkusZumPlan`. Unter „Bitte erledigen“ steht „Elias: Gewand wird zu klein (jetzt 140)“.
    4. „Neue Größe“ 145 wählen, dann „Erledigt“. Danach ist die Zeile weg.
    5. Im Reiter „Minis“ zeigt Elias „Gewand: 145“.
  - Ausführen: `npx playwright test src/routes/minis-p9f2b.e2e.ts` (handy und pc) → grün.
- [ ] **Step 7:** `npx vitest run --maxWorkers=2 src/lib/components/minis src/routes/leitung/minis src/lib/minis` → PASS.
- [ ] **Step 8: Commit** → „P9f2b Task 4: Leitung – Gewand pflegen und erledigen, Einstellung „Vor dem Dienst“, E2E Gewand“.

**Block-Review 1** (Task 1–4):
- Rechte je Aktion, Umkehr.
- `merkmaleSchreiben` verliert nichts.
- Glocke ohne Namen, Erfolgs-Knopf und Dialog-Regel.
- Startzahlen unverändert.
- Layout von Karte und Liste am Handy (390 px) und PC.

---

## Block 2 – Ferien (Spez. §2)

### Task 5: Ferientabelle, Ferienwochen, Abfrage-Regeln und gerechte Team-Reihenfolge (reine Logik)

**Files:**
- Create: `src/lib/minis/ferien.ts`, `src/lib/minis/ferien.spec.ts`
- Modify: `src/lib/minis/dienstwochen.ts` (`teamReihenfolge`, `ferienLast`, `ferienHinweise`, `ferienHinweisText`, `vorschlag`), `src/lib/minis/dienstwochen.spec.ts`

**Interfaces:**
- Consumes: `tagPlus`, `wochenBeginn`, `wochenEnde`, `Dienstwoche` (`dienstwochen.ts`).
- Produces: alles aus `ferien.ts` und die Ergänzungen in `dienstwochen.ts` laut Interface-Index. `teamsBilden` bleibt unverändert. `vorschlag` gibt `teams` in der neuen Reihenfolge zurück. So stimmt `teamJeWoche` in `entwurfErstellen` (`dran++ % teams.length`) ohne weitere Änderung.

- [ ] **Step 1: OÖ-Ferientermine aus offizieller Quelle holen.** Nicht raten und nicht aus dem Gedächtnis eintragen.
  - Mit der Websuche die Schulferien Oberösterreich für die Schuljahre **2025/26, 2026/27 und 2027/28** holen. 2025/26 wird gebraucht, damit `ferienBisher` die Sommerferien 2026 kennt; die Spez. verlangt „mindestens 2026/27 und 2027/28“. *Umgesetzt: 2027/28 war am 21.11.2026 noch nicht veröffentlicht und fehlt (Warnhinweis auf der Karte „Ferien“).*
  - Quellen in dieser Reihenfolge:
    1. Bundesministerium für Bildung, Seite „Schulferien“ (`bmb.gv.at`);
    2. Bildungsdirektion Oberösterreich (`bildung-ooe.gv.at`).
  - Eingetragen werden Herbstferien, Weihnachtsferien, Semesterferien, Osterferien, Pfingstferien und Sommerferien. `von` ist der erste, `bis` der letzte schulfreie Tag laut Quelle, beide einschließlich.
  - Schulautonome Tage nicht eintragen; die ergänzt die Leitung.
  - IDs nach dem Muster `ooe-2026-27-weihnachten`.
  - Über `OOE_FERIEN` steht ein Kommentar mit den genauen URLs, dem Abrufdatum (`Abgerufen am …`) und dem Hinweis, dass die Leitung die Werte in der App ändern kann.
  - Weichen die beiden Quellen voneinander ab, gilt das Ministerium. Die Abweichung kommt in den Kommentar und in den Bericht.
  - Findet sich ein Schuljahr nicht offiziell, wird es weggelassen und im Bericht genannt. Nichts erfinden.

- [ ] **Step 2: Failing tests** `src/lib/minis/ferien.spec.ts`. Geprüft wird mit eigenen Test-Ferien, nicht mit den echten Daten. Die Wochentage sind geprüft: 20.12. und 27.12.2026 sowie 3.1. und 14.2.2027 sind Sonntage.

```ts
import { describe, expect, it } from 'vitest';
import type { Dienstwoche } from './dienstwochen';
import {
	abfrageOffen,
	abfrageStand,
	abfrageStandText,
	darfErinnern,
	ferienBisher,
	ferienFehler,
	ferienTage,
	ferienWocheText,
	ferienWochen,
	fristFehler,
	fristVorschlag,
	istFerienwoche,
	OOE_FERIEN,
	tagPunkt,
	type Ferien,
	type FerienAbfrage
} from './ferien';

const W: Ferien = { id: 'w', name: 'Weihnachtsferien', von: '2026-12-24', bis: '2027-01-06' };
const S: Ferien = { id: 's', name: 'Semesterferien', von: '2027-02-15', bis: '2027-02-20' };

describe('Ferienwochen (P9f2b §2.1)', () => {
	it('Grenze 3/4 Tage und Jahreswechsel', () => {
		expect(ferienTage([W], '2026-12-20')).toBe(3); // 24.–26.12.
		expect(istFerienwoche([W], '2026-12-20')).toBe(false);
		expect(ferienTage([W], '2026-12-27')).toBe(7);
		expect(ferienTage([W], '2027-01-03')).toBe(4); // 3.–6.1.
		expect(istFerienwoche([W], '2027-01-03')).toBe(true);
		expect(istFerienwoche([{ ...S, von: '2027-02-17' }], '2027-02-14')).toBe(true); // Mi–Sa
		expect(istFerienwoche([{ ...S, von: '2027-02-18' }], '2027-02-14')).toBe(false); // Do–Sa
	});
	it('überlappende Zeiträume zählen jeden Tag einmal', () => {
		const autonom: Ferien = { id: 'x', name: 'Schulautonom', von: '2027-02-19', bis: '2027-02-20' };
		expect(ferienTage([{ ...S, von: '2027-02-18' }, autonom], '2027-02-14')).toBe(3);
	});
	it('Ferienwochen im Zeitraum, Nummer ab Ferienbeginn, Text', () => {
		const r = ferienWochen([W, S], '2026-12-13', '2027-02-28');
		expect(r.map((w) => w.beginn)).toEqual(['2026-12-27', '2027-01-03', '2027-02-14']);
		expect(r.map((w) => w.nummer)).toEqual([1, 2, 1]);
		expect(r[0]).toMatchObject({ ferienId: 'w', name: 'Weihnachtsferien' });
		expect(ferienWocheText(r[1])).toBe('Weihnachtsferien · 2. Woche (3.1.–9.1.)');
		expect(ferienWochen([W], '2027-01-03', '2027-01-31').map((w) => w.nummer)).toEqual([2]);
		expect(
			ferienWocheText({ beginn: '2027-01-03', ferienId: '', name: 'Ferien', nummer: 0 })
		).toBe('Ferien (3.1.–9.1.)');
		expect(tagPunkt('2026-11-27')).toBe('27.11.');
	});
	it('Eingabe der Leitung prüfen', () => {
		expect(ferienFehler({ name: ' ', von: '2027-02-15', bis: '2027-02-20' })).toBe('Bitte einen Namen eingeben.');
		expect(ferienFehler({ name: 'x'.repeat(41), von: '2027-02-15', bis: '2027-02-20' })).toBe('Höchstens 40 Zeichen.');
		expect(ferienFehler({ name: 'Autonom', von: '', bis: '2027-02-20' })).toBe('Bitte Beginn und Ende wählen.');
		expect(ferienFehler({ name: 'Autonom', von: '2027-02-21', bis: '2027-02-20' })).toBe('Das Ende liegt vor dem Beginn.');
		expect(ferienFehler({ name: 'Autonom', von: '2027-02-20', bis: '2027-02-20' })).toBeNull();
	});
	it('die hinterlegte Tabelle ist gültig (ohne die Daten selbst zu prüfen)', () => {
		const ids = OOE_FERIEN.map((f) => f.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const f of OOE_FERIEN) expect(ferienFehler(f)).toBeNull();
		expect(OOE_FERIEN.some((f) => f.name === 'Sommerferien' && f.von.startsWith('2027'))).toBe(true);
		expect(OOE_FERIEN.some((f) => f.name === 'Sommerferien' && f.von.startsWith('2028'))).toBe(true);
	});
});

describe('Ferien-Abfrage (P9f2b §2.2)', () => {
	const a = (mehr: Partial<FerienAbfrage> = {}): FerienAbfrage => ({
		id: 'fa1',
		wochen: ['2027-02-14'],
		frist: '2026-11-27',
		gestartet: '2026-11-20T10:00',
		antworten: [],
		nirgends: [],
		...mehr
	});
	it('Frist: Vorschlag heute + 7, mindestens morgen, vor dem ersten Plan-Sonntag', () => {
		expect(fristVorschlag('2026-11-20', '2027-01-10')).toBe('2026-11-27');
		expect(fristVorschlag('2026-11-20', '2026-11-24')).toBe('2026-11-23');
		expect(fristVorschlag('2026-11-20', '2026-11-21')).toBeUndefined();
		expect(fristFehler('', '2026-11-20', '2027-01-10')).toBe('Bitte ein Datum wählen.');
		expect(fristFehler('2026-11-20', '2026-11-20', '2027-01-10')).toBe('Die Frist muss frühestens morgen sein.');
		expect(fristFehler('2027-01-10', '2026-11-20', '2027-01-10')).toBe(
			'Die Frist muss vor dem ersten Plan-Sonntag liegen.'
		);
		expect(fristFehler('2026-11-27', '2026-11-20', '2027-01-10')).toBeNull();
	});
	it('offen bis einschließlich Frist, nicht nach „beenden“', () => {
		expect(abfrageOffen(a(), '2026-11-27')).toBe(true);
		expect(abfrageOffen(a(), '2026-11-28')).toBe(false);
		expect(abfrageOffen(a({ beendet: '2026-11-21T08:00' }), '2026-11-21')).toBe(false);
	});
	it('Stand je Familie, Text, Erinnern höchstens einmal am Tag', () => {
		const x = a({
			antworten: [
				{ familie: 'f1', miniId: 'k-a', wochen: [], am: '2026-11-21T10:00' },
				{ familie: 'fremd', miniId: 'k-z', wochen: [], am: '2026-11-21T10:00' }
			],
			nirgends: ['f2']
		});
		expect(abfrageStand(x, ['f1', 'f2', 'f3'])).toEqual({ geantwortet: ['f1', 'f2'], offen: ['f3'] });
		expect(abfrageStandText(8, 12)).toBe('8 von 12 Familien haben geantwortet');
		expect(abfrageStandText(1, 12)).toBe('1 von 12 Familien hat geantwortet');
		expect(abfrageStandText(1, 1)).toBe('1 von 1 Familie hat geantwortet');
		expect(darfErinnern(x, '2026-11-21')).toBe(true);
		expect(darfErinnern({ ...x, erinnert: '2026-11-21' }, '2026-11-21')).toBe(false);
		expect(darfErinnern(x, '2026-11-28')).toBe(false); // Frist vorbei
	});
	it('Ferienwochen bisher: veröffentlichte Wochen im Zeitraum, ohne Wochen für alle', () => {
		const w = (beginn: string, minis: string[], mehr: Partial<Dienstwoche> = {}): Dienstwoche => ({
			id: `dw-${beginn}`, beginn, minis, veroeffentlicht: true, ...mehr
		});
		const wochen = [
			w('2026-12-27', ['k-a', 'k-b']),
			w('2027-01-03', ['k-a'], { veroeffentlicht: false }),
			w('2027-01-10', ['k-b']),
			w('2027-02-14', [], { alle: true }),
			w('2025-12-28', ['k-b'])
		];
		const z = ferienBisher(wochen, [W, S], '2026-01-01', '2027-03-01');
		expect(z.get('k-a')).toBe(1);
		expect(z.get('k-b')).toBe(1);
	});
});
```

- [ ] **Step 3: Failing tests** in `dienstwochen.spec.ts` (neues `describe`):

```ts
describe('P9f2b: gerechte Reihenfolge in den Ferien', () => {
	const teams = [['a'], ['b'], ['c']];
	const wochen = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8'];
	it('ohne Ferienwochen und mit nur einem Team bleibt die Reihenfolge', () => {
		expect(teamReihenfolge({ teams, wochen, ferienWochen: new Set() })).toEqual([0, 1, 2]);
		expect(teamReihenfolge({ teams: [['a']], wochen, ferienWochen: new Set(['w2']) })).toEqual([0]);
	});
	it('nur eine Ferienwoche: das Team mit den wenigsten bisherigen Ferienwochen ist dran', () => {
		const bisher = new Map([['a', 2], ['b', 2], ['c', 0]]);
		// nur Drehungen: c (Index 2) kommt auf Platz 1 → Startteam b
		expect(teamReihenfolge({ teams, wochen, ferienWochen: new Set(['w2']), ferienBisher: bisher })).toEqual([1, 2, 0]);
	});
	it('Gleichstand: die bisherige Reihenfolge', () => {
		const bisher = new Map([['a', 1], ['b', 1], ['c', 1]]);
		expect(teamReihenfolge({ teams, wochen, ferienWochen: new Set(['w2']), ferienBisher: bisher })).toEqual([0, 1, 2]);
	});
	it('Sommerferien am Ende: wer bisher mehr hatte, bekommt die kleinere Last', () => {
		// Wochen 4–8 liegen auf den Plätzen 0, 1, 2, 0, 1 → Last 2, 2, 1.
		const bisher = new Map([['a', 3], ['b', 0], ['c', 0]]);
		const sommer = new Set(['w4', 'w5', 'w6', 'w7', 'w8']);
		expect(teamReihenfolge({ teams, wochen, ferienWochen: sommer, ferienBisher: bisher })).toEqual([1, 2, 0]);
	});
	it('5 Teams: nur Drehungen, der Wechsel bleibt', () => {
		const fuenf = [['a'], ['b'], ['c'], ['d'], ['e']];
		const bisher = new Map([['a', 5], ['b', 0], ['c', 5], ['d', 0], ['e', 5]]);
		const r = teamReihenfolge({
			teams: fuenf,
			wochen: ['w1', 'w2', 'w3', 'w4', 'w5'],
			ferienWochen: new Set(['w1', 'w3']),
			ferienBisher: bisher
		});
		expect(r).toEqual([1, 2, 3, 4, 0]); // ein Tausch wie [1, 0, 3, 2, 4] bräche den Wechsel und ist ausgeschlossen
	});
	it('Last je Team im Entwurf, Wochen für alle zählen nicht, Hinweis über dem fairen Anteil', () => {
		const w = [
			{ id: 'dw-1', beginn: '2027-02-07' },
			{ id: 'dw-2', beginn: '2027-02-14' },
			{ id: 'dw-3', beginn: '2027-02-21', alle: true },
			{ id: 'dw-4', beginn: '2027-02-28' }
		];
		const ferien = new Set(['2027-02-14', '2027-02-21', '2027-02-28']);
		const last = ferienLast({ 'dw-1': 0, 'dw-2': 1, 'dw-4': 1 }, w, ferien, 2);
		expect(last).toEqual([0, 2]);
		expect(ferienHinweise(last)).toEqual([{ team: 1, ferien: 2, von: 2 }]);
		expect(ferienHinweise([2, 2])).toEqual([]);
		expect(ferienHinweise([3, 1])).toEqual([{ team: 0, ferien: 3, von: 4 }]);
		expect(ferienHinweisText({ team: 1, ferien: 3, von: 4 })).toBe('Team 2 hat 3 von 4 Ferienwochen');
	});
	it('vorschlag ordnet die Teams nach den Ferien; eine Woche für alle zählt nicht', () => {
		const minis = Array.from({ length: 10 }, (_, i) => ({ id: `m${i}`, name: `M${i}`, obermini: false }));
		const ohne = vorschlag({ minis, ab: '2027-02-07', wochen: 4 });
		const [t0, t1] = ohne.teams;
		const bisher = new Map(t1.map((id) => [id, 3]));
		const ferien = new Set(['2027-02-14']); // Woche 2: ohne Ferien wäre Team 2 dran
		const mit = vorschlag({ minis, ab: '2027-02-07', wochen: 4, ferienWochen: ferien, ferienBisher: bisher });
		expect(mit.teams).toEqual([t1, t0]);
		expect(mit.wochen[1].minis).toEqual(t0);
		const alle = vorschlag({
			minis, ab: '2027-02-07', wochen: 4, alleWochen: ['2027-02-14'], ferienWochen: ferien, ferienBisher: bisher
		});
		expect(alle.teams).toEqual([t0, t1]);
	});
});
```

- [ ] **Step 4:** `npx vitest run --maxWorkers=2 src/lib/minis/ferien.spec.ts src/lib/minis/dienstwochen.spec.ts` → FAIL.

- [ ] **Step 5: Implementierung** `src/lib/minis/ferien.ts`. Kopf: Zweck, Regel „mindestens 4 von 7 Tagen“ und Quelle.

```ts
import { tagPlus, wochenBeginn, wochenEnde, type Dienstwoche } from './dienstwochen';

export type Ferien = { id: string; name: string; von: string; bis: string };

/* Quelle: … (URL), Bildungsdirektion OÖ: … (URL). Abgerufen am … . Die Leitung kann die
 * Zeiträume in der App ändern, ergänzen (schulautonome Tage) oder entfernen (P9f2b §2.1). */
export const OOE_FERIEN: readonly Ferien[] = [
	/* aus Step 1, nach `von` sortiert */
];

export const FERIEN_TAGE_MIN = 4;
export const FERIEN_NAME_MAX = 40;

const inFerien = (ferien: readonly Ferien[], tag: string) =>
	ferien.some((f) => f.von <= tag && tag <= f.bis);

/** Wie viele der 7 Tage (So–Sa) ab `beginn` in Ferien liegen; jeder Tag zählt einmal. */
export function ferienTage(ferien: readonly Ferien[], beginn: string): number {
	let n = 0;
	for (let i = 0; i < 7; i++) if (inFerien(ferien, tagPlus(beginn, i))) n++;
	return n;
}
export const istFerienwoche = (ferien: readonly Ferien[], beginn: string): boolean =>
	ferienTage(ferien, beginn) >= FERIEN_TAGE_MIN;

export type FerienWoche = { beginn: string; ferienId: string; name: string; nummer: number };

/** Die Ferien mit den meisten Tagen in der Woche (bei Gleichstand die früheren). */
function zuordnung(ferien: readonly Ferien[], beginn: string): Ferien | undefined {
	if (!istFerienwoche(ferien, beginn)) return undefined;
	const tage = (f: Ferien) => ferienTage([f], beginn);
	return [...ferien]
		.filter((f) => tage(f) > 0)
		.sort((a, b) => tage(b) - tage(a) || a.von.localeCompare(b.von))[0];
}

/** Ferienwochen mit Beginn in [Woche von `von`, `bis`]; die Nummer zählt ab Ferienbeginn. */
export function ferienWochen(ferien: readonly Ferien[], von: string, bis: string): FerienWoche[] {
	const liste: FerienWoche[] = [];
	for (let b = wochenBeginn(von); b <= bis; b = tagPlus(b, 7)) {
		const f = zuordnung(ferien, b);
		if (!f) continue;
		let nummer = 0;
		for (let x = wochenBeginn(f.von); x <= b; x = tagPlus(x, 7))
			if (zuordnung(ferien, x)?.id === f.id) nummer++;
		liste.push({ beginn: b, ferienId: f.id, name: f.name, nummer });
	}
	return liste;
}

export const tagPunkt = (tag: string): string =>
	`${Number(tag.slice(8, 10))}.${Number(tag.slice(5, 7))}.`;

export const ferienWocheText = (w: FerienWoche): string => {
	const zeit = `(${tagPunkt(w.beginn)}–${tagPunkt(wochenEnde(w.beginn))})`;
	return w.nummer > 0 ? `${w.name} · ${w.nummer}. Woche ${zeit}` : `${w.name} ${zeit}`;
};
```

  Die übrigen Funktionen:
  - `ferienFehler`: Prüfreihenfolge Name leer, Name zu lang, Datum fehlt (`!/^\d{4}-\d{2}-\d{2}$/`), `bis < von`. Texte wie im Test.
  - `abfrageOffen = (a, heute) => !a.beendet && heute <= a.frist`.
  - `fristVorschlag(heute, erster)`: `const spaetestens = tagPlus(erster, -1); const morgen = tagPlus(heute, 1); if (spaetestens < morgen) return undefined; const v = tagPlus(heute, 7); return v > spaetestens ? spaetestens : v;`.
  - `fristFehler`: leer → „Bitte ein Datum wählen.“, `< morgen` → „Die Frist muss frühestens morgen sein.“, `>= erster` → „Die Frist muss vor dem ersten Plan-Sonntag liegen.“.
  - `abfrageStand(a, familien)`: `geantwortet = familien.filter((f) => a.nirgends.includes(f) || a.antworten.some((x) => x.familie === f))`, `offen` ist der Rest. Familien außerhalb der Liste zählen nicht.
  - `abfrageStandText(g, n)`: `${g} von ${n} ${n === 1 ? 'Familie' : 'Familien'} ${g === 1 ? 'hat' : 'haben'} geantwortet`.
  - `darfErinnern = (a, heute) => abfrageOffen(a, heute) && a.erinnert !== heute`.
  - `ferienBisher(wochen, ferien, von, bis)`: veröffentlicht, nicht `alle`, `von <= beginn < bis`, `istFerienwoche`. Dann für jede ID in `w.minis` +1.

- [ ] **Step 6: Implementierung** in `dienstwochen.ts`, unter `vorschlag`:

```ts
/**
 * Welches Team in welcher Reihenfolge dran ist (P9f2b §2.3): `r[k]` ist der
 * Index (in `teams`) des Teams auf Platz k; danach geht es im Wechsel weiter.
 * `wochen` sind die Wochenbeginne des Plans ohne Wochen für alle. Der strikte
 * Wechsel bleibt (User 20.11.): Gesucht wird nur unter den Drehungen, also
 * welches Team anfängt:
 * (1) kleinste Spanne der Ferienwochen je Team, (2) bei Gleichstand weniger
 * Ferienwochen für Teams mit mehr `ferienBisher` (Durchschnitt der
 * Mitglieder), (3) sonst die bisherige Reihenfolge (nur echte Verbesserung
 * ersetzt sie). Hinweis: Weil die Teams strikt im Wechsel dran sind, ist
 * die Spanne (1) für alle Reihenfolgen gleich; sie steht hier, damit die
 * Regel vollständig bleibt, falls sich der Wechsel einmal ändert.
 */
export function teamReihenfolge(e: {
	teams: readonly (readonly string[])[];
	wochen: readonly string[];
	ferienWochen: ReadonlySet<string>;
	ferienBisher?: ReadonlyMap<string, number>;
}): number[] {
	const n = e.teams.length;
	const gleich = Array.from({ length: n }, (_, i) => i);
	const ferien = e.wochen.map((b) => e.ferienWochen.has(b));
	if (n < 2 || !ferien.some(Boolean)) return gleich;
	const kandidaten = gleich.map((_, d) => gleich.map((i) => (i + d) % n));
	const schnitt = e.teams.map((t) =>
		t.length ? t.reduce((s, id) => s + (e.ferienBisher?.get(id) ?? 0), 0) / t.length : 0
	);
	const bewerten = (p: number[]) => {
		const last: number[] = new Array(n).fill(0);
		ferien.forEach((ja, i) => {
			if (ja) last[p[i % n]]++;
		});
		return {
			spanne: Math.max(...last) - Math.min(...last),
			gewicht: last.reduce((s, l, t) => s + l * schnitt[t], 0)
		};
	};
	let beste = gleich;
	let wert = bewerten(gleich);
	for (const p of kandidaten) {
		const w = bewerten(p);
		if (w.spanne < wert.spanne || (w.spanne === wert.spanne && w.gewicht < wert.gewicht - 1e-9)) {
			beste = p;
			wert = w;
		}
	}
	return beste;
}

/** Ferienwochen je Team im Entwurf (Index = Team); Wochen für alle zählen nicht. */
export function ferienLast(
	teamJeWoche: Readonly<Record<string, number>>,
	wochen: readonly Pick<Dienstwoche, 'id' | 'beginn' | 'alle'>[],
	ferienWochen: ReadonlySet<string>,
	teams: number
): number[] {
	const last: number[] = new Array(Math.max(0, teams)).fill(0);
	for (const w of wochen) {
		const t = teamJeWoche[w.id];
		if (w.alle || t === undefined || !ferienWochen.has(w.beginn) || t >= last.length) continue;
		last[t]++;
	}
	return last;
}

export type FerienHinweis = { team: number; ferien: number; von: number };

/** Weiches Kriterium (§2.3): mehr als ceil(Ferienwochen / Teams) → Hinweis. */
export function ferienHinweise(last: readonly number[]): FerienHinweis[] {
	const von = last.reduce((s, x) => s + x, 0);
	if (!last.length || !von) return [];
	const fair = Math.ceil(von / last.length);
	return last.flatMap((ferien, team) => (ferien > fair ? [{ team, ferien, von }] : []));
}

export const ferienHinweisText = (h: FerienHinweis): string =>
	`Team ${h.team + 1} hat ${h.ferien} von ${h.von} Ferienwochen`;
```

  In `vorschlag`:
  - Die Eingabe um `ferienWochen?: ReadonlySet<string>` und `ferienBisher?: ReadonlyMap<string, number>` ergänzen.
  - Nach `const teams = teamsBilden(...)` die Wochenbeginne ohne Wochen für alle bestimmen: `Array.from({ length: wochen }, (_, n) => tagPlus(start, 7 * n)).filter((b) => !fuerAlle.has(b))`.
  - Dann `const reihe = teamReihenfolge({ teams, wochen: beginne, ferienWochen: eingabe.ferienWochen ?? new Set(), ferienBisher: eingabe.ferienBisher })` und `const geordnet = reihe.map((i) => teams[i])`.
  - Die Schleife und der Rückgabewert verwenden danach `geordnet`.
  - Den Kommentar über `vorschlag` um P9f2b ergänzen.

- [ ] **Step 7:** Tests von Step 4 → PASS, danach `npx vitest run --maxWorkers=2 src/lib/minis` → grün.
- [ ] **Step 8: Commit** → „P9f2b Task 5: OÖ-Ferien, Ferienwochen, Abfrage-Regeln und gerechte Team-Reihenfolge“. Im Commit-Text stehen die Quelle und das Abrufdatum.

### Task 6: Zustand und Aktionen für Ferien und Abfrage, Ferien im Vorschlag

**Files:**
- Create: `src/lib/demo/minisFerien.svelte.ts`, `src/lib/demo/minisFerien.spec.ts`
- Modify:
  - `src/lib/demo/zustand.svelte.ts` (Felder)
  - `src/lib/demo/minis.ts` (`MiniZeitraum.ausAbfrage`)
  - `src/lib/demo/minisAktionen.svelte.ts` (`zeitraumEintragen`), `src/lib/demo/minisExtras.svelte.ts` (`zeitraumMitExtras`)
  - `src/lib/demo/minisPlanAktionen.svelte.ts` (`entwurfErstellen`, `entwurfFerienHinweise`, `istFerienwocheJetzt`, `ferienBisherJetzt`)
  - `src/lib/demo/minisPlanAktionen.spec.ts`

**Interfaces:**
- Consumes:
  - aus Task 5: alles.
  - bestehend: `fruehesterStart`, `WOCHEN_MAX` (`minisPlanAktionen`); `alleMinis`, `darfPlanFuehren`, `istMeinMini`, `jetztLokal` (`minisAktionen`); `meineMiniIds`; `demo`, `neueId`, `melden as glockeMelden`, `meldungenEntfernen`, `kennungenFuerKind`; `archivGrenze` (`lib/minis/katalog.ts`).
- Produces: `minisFerien.svelte.ts` laut Interface-Index; `entwurfFerienHinweise`, `istFerienwocheJetzt`, `ferienBisherJetzt`. `zeitraumEintragen` und `zeitraumMitExtras` bekommen den optionalen 4. Parameter `ausAbfrage`.

- [ ] **Step 1: Felder und Typen.**
  - `MiniZeitraum = Zeitraum & { id: string; /** P9f2b: aus dieser Ferien-Abfrage entstanden. */ ausAbfrage?: string }`.
  - In `startzustand()`:

```ts
		/** P9f2b: Schulferien der Pfarre (Start: OÖ-Tabelle), von der Leitung änderbar. */
		minisFerien: structuredClone(OOE_FERIEN) as Ferien[],
		/** P9f2b: Ferien-Abfragen an die Familien; beendete bleiben stehen. */
		minisFerienAbfragen: [] as FerienAbfrage[],
```

  - `zeitraumEintragen(kindId, von, bis, ausAbfrage?: string)` schreibt `...(ausAbfrage ? { ausAbfrage } : {})` in den neuen Zeitraum.
  - `zeitraumMitExtras(kindId, von, bis, ausAbfrage?)` reicht den Wert durch.

- [ ] **Step 2: Failing tests** `src/lib/demo/minisFerien.spec.ts`:
  - Helfer wie in `minisExtras.spec.ts`, dazu `alsBerger` (`'eltern'`, `kontoId` `'k-familie-berger'`).
  - Test-Ferien relativ zum Plan: `const { von } = planZeitraum(); const b = tagPlus(von, 7); demo.minisFerien = [{ id: 't', name: 'Testferien', von: b, bis: tagPlus(b, 6) }];`. Damit ist genau die 2. Planwoche eine Ferienwoche.

```ts
describe('P9f2b Ferien pflegen', () => {
	it('Start: OÖ-Tabelle; Leitung ergänzt, ändert, entfernt, setzt zurück, alles mit Umkehr', () => {
		expect(ferienJetzt()).toEqual([...OOE_FERIEN].sort((a, b) => a.von.localeCompare(b.von)));
		alsLeitung();
		const neu = ferienErgaenzen({ name: 'Schulautonom', von: '2027-05-07', bis: '2027-05-07' });
		expect(neu).not.toBeNull();
		expect(ferienAendern(neu!.id, { name: 'Autonom', von: '2027-05-08', bis: '2027-05-07' })).toBeNull();
		const u = ferienAendern(neu!.id, { name: 'Autonom', von: '2027-05-07', bis: '2027-05-08' });
		expect(demo.minisFerien.find((f) => f.id === neu!.id)?.name).toBe('Autonom');
		u!();
		expect(demo.minisFerien.find((f) => f.id === neu!.id)?.name).toBe('Schulautonom');
		const weg = ferienEntfernen(neu!.id);
		expect(demo.minisFerien.some((f) => f.id === neu!.id)).toBe(false);
		weg!();
		expect(demo.minisFerien.some((f) => f.id === neu!.id)).toBe(true);
		const zurueck = ferienZuruecksetzen();
		expect(demo.minisFerien).toEqual(OOE_FERIEN);
		zurueck!();
		expect(demo.minisFerien.some((f) => f.id === neu!.id)).toBe(true);
		expect(ferienZuruecksetzen()).not.toBeNull();
		expect(ferienZuruecksetzen()).toBeNull(); // schon die hinterlegten Werte
		alsElias();
		expect(ferienErgaenzen({ name: 'X', von: '2027-05-07', bis: '2027-05-07' })).toBeNull();
	});
});

describe('P9f2b Ferien-Abfrage', () => {
	it('Leitung startet: Wochen, Frist, Glocke ohne Namen an die Minis-Familien; nur eine offen', () => {
		const { von } = planZeitraum();
		const b = tagPlus(von, 7);
		demo.minisFerien = [{ id: 't', name: 'Testferien', von: b, bis: tagPlus(b, 6) }];
		const heute = jetztLokal().slice(0, 10);
		const frist = fristVorschlag(heute, von)!;
		alsLeitung();
		expect(ferienwochenImPlan().map((w) => w.beginn)).toEqual([b]);
		const u = abfrageStarten(frist);
		expect(u).not.toBeNull();
		const a = offeneAbfrage()!;
		expect(a.wochen).toEqual([b]);
		const glocke = demo.meldungen.find((m) => m.id === `minis-ferien:${a.id}`)!;
		expect(glocke.text).toBe(`Bitte bis ${tagPunkt(frist)} sagen, in welchen Ferienwochen ihr weg seid.`);
		expect(glocke.pfad).toBe('/minis#ferien');
		expect(glocke.an).toEqual(expect.arrayContaining(kennungenFuerKind('k-elias')));
		expect(abfrageStarten(frist)).toBeNull();
		u!();
		expect(offeneAbfrage()).toBeUndefined();
		expect(demo.meldungen.some((m) => m.id === `minis-ferien:${a.id}`)).toBe(false);
		alsElias();
		expect(abfrageStarten(frist)).toBeNull();
	});
	it('ohne Ferienwochen im Plan oder mit falscher Frist: keine Abfrage', () => {
		demo.minisFerien = [];
		alsLeitung();
		expect(abfrageStarten(tagPlus(jetztLokal().slice(0, 10), 7))).toBeNull();
	});
	it('Familie antwortet je Kind: Zeiträume „kann nicht“ mit Markierung, ändern ersetzt, Umkehr', () => {
		/* Abfrage wie oben starten, dann: */
		alsElias();
		const meine = meineFerienAbfrage()!;
		expect(meine.wochen.map((w) => w.beginn)).toEqual([b]);
		expect(meine.kinder).toEqual([{ miniId: 'k-elias', wochen: [] }]);
		const u = ferienAntworten('k-elias', [b]);
		expect(u).not.toBeNull();
		expect(demo.zeitraeume.filter((z) => z.ausAbfrage === a.id)).toEqual([
			expect.objectContaining({ miniId: 'k-elias', von: b, bis: tagPlus(b, 6) })
		]);
		expect(ferienAntworten('k-elias', [])).not.toBeNull();
		expect(demo.zeitraeume.some((z) => z.ausAbfrage === a.id)).toBe(false);
		expect(meineFerienAbfrage()!.kinder[0].wochen).toEqual([]);
		expect(ferienAntworten('k-elias', ['2099-01-04'])).toBeNull(); // keine Woche der Abfrage
		expect(ferienAntworten('k-hannah', [b])).toBeNull(); // fremdes Kind
	});
	it('„Wir sind nirgends weg“ und Stand für die Leitung, Erinnern einmal am Tag', () => {
		/* Abfrage starten, Elias antwortet [b], Berger sagt nirgends weg: */
		alsBerger();
		expect(nirgendsWeg()).not.toBeNull();
		alsLeitung();
		const stand = abfrageStandJetzt()!;
		expect(stand.geantwortet).toBe(2);
		expect(stand.offen.some((f) => f.namen.includes('Elias'))).toBe(false);
		expect(stand.offen.some((f) => f.familie === 'k-familie-berger')).toBe(false);
		expect(stand.gesamt).toBe(new Set(alleMinis().map((m) => m.familie ?? m.id)).size);
		expect(abfrageErinnern()).toBe(true);
		expect(abfrageErinnern()).toBe(false);
		expect(demo.meldungen.some((m) => m.id.startsWith(`minis-ferien:${a.id}:erinnerung:`))).toBe(true);
	});
	it('nach Frist oder „beenden“: keine Karte, keine Antwort, Zeiträume bleiben', () => {
		/* Abfrage starten, Elias antwortet [b], als Leitung abfrageBeenden(): */
		alsElias();
		expect(meineFerienAbfrage()).toBeUndefined();
		expect(ferienAntworten('k-elias', [])).toBeNull();
		expect(demo.zeitraeume.some((z) => z.ausAbfrage === a.id)).toBe(true);
	});
	it('der Vorschlag berücksichtigt die Antwort: Elias fehlt in der Ferienwoche', () => {
		/* Abfrage starten, Elias antwortet [b]: */
		alsLeitung();
		entwurfErstellen(planZeitraum().von);
		const w = demo.minisEntwurf!.wochen.find((x) => x.beginn === b)!;
		expect(w.minis).not.toContain('k-elias');
		expect(istFerienwocheJetzt(b)).toBe(true);
	});
});
```

  Die Kommentare `/* … */` stehen für einen gemeinsamen Helfer `abfrageMitTestferien()` im Spec. Er gibt `{ a, b }` zurück. Die Kommentare sind die genauen Schritte.

- [ ] **Step 3:** `npx vitest run --maxWorkers=2 src/lib/demo/minisFerien.spec.ts` → FAIL.

- [ ] **Step 4: `minisPlanAktionen.svelte.ts`.**

```ts
/** P9f2b: Ferienwochen je Mini in veröffentlichten Wochen der letzten 12 Monate. */
export function ferienBisherJetzt(): Map<string, number> {
	const heute = jetztLokal().slice(0, 10);
	return ferienBisher(veroeffentlichte(), demo.minisFerien, archivGrenze(heute), heute);
}
export const istFerienwocheJetzt = (beginn: string): boolean => istFerienwoche(demo.minisFerien, beginn);

/** Team-Hinweise im Entwurf (§2.3): wer mehr als den fairen Anteil an Ferienwochen hat. */
export function entwurfFerienHinweise(): FerienHinweis[] {
	const e = demo.minisEntwurf;
	if (!e) return [];
	const ferien = new Set(e.wochen.filter((w) => istFerienwocheJetzt(w.beginn)).map((w) => w.beginn));
	return ferienHinweise(ferienLast(e.teamJeWoche, e.wochen, ferien, e.teams.length));
}
```

  In `entwurfErstellen` an `vorschlag` zusätzlich übergeben:
  - `ferienWochen: new Set(ferienWochen(demo.minisFerien, start, tagPlus(start, 7 * anzahl - 1)).map((w) => w.beginn))`
  - `ferienBisher: ferienBisherJetzt()`

  Test in `minisPlanAktionen.spec.ts`: Ohne Ferien gibt `entwurfFerienHinweise()` `[]` zurück. Mit Test-Ferien über drei Planwochen hintereinander und zwei Teams entsteht kein Hinweis, weil sich die Last 2/1 im Wechsel verteilt.

- [ ] **Step 5: `minisFerien.svelte.ts`.** Kopf-Kommentar mit Rechten. Kernstücke:

```ts
const heute = () => jetztLokal().slice(0, 10);
const familieVon = (id: string) => {
	const m = alleMinis().find((x) => x.id === id);
	return m ? (m.familie ?? m.id) : undefined;
};
const meineAktiven = () => meineMiniIds().filter((id) => istMeinMini(id));

export function planZeitraum(anzahl: number = WOCHEN_MAX): { von: string; bis: string } {
	const e = demo.minisEntwurf;
	if (e && e.wochen.length) {
		const beginne = e.wochen.map((w) => w.beginn).sort();
		return { von: beginne[0], bis: wochenEnde(beginne.at(-1)!) };
	}
	const von = fruehesterStart();
	return { von, bis: tagPlus(von, 7 * anzahl - 1) };
}
export const ferienwochenImPlan = (anzahl?: number): FerienWoche[] => {
	const z = planZeitraum(anzahl);
	return ferienWochen(demo.minisFerien, z.von, z.bis);
};
export const offeneAbfrage = () => demo.minisFerienAbfragen.find((a) => abfrageOffen(a, heute()));
export const abfrageWochen = (a: FerienAbfrage): FerienWoche[] =>
	a.wochen.map(
		(b) => ferienWochen(demo.minisFerien, b, b)[0] ?? { beginn: b, ferienId: '', name: 'Ferien', nummer: 0 }
	);

export function abfrageStarten(frist: string, anzahl?: number): Umkehr | null {
	if (!darfPlanFuehren() || offeneAbfrage()) return null;
	const wochen = ferienwochenImPlan(anzahl).map((w) => w.beginn);
	if (!wochen.length || fristFehler(frist, heute(), planZeitraum(anzahl).von)) return null;
	const id = neueId('fa');
	demo.minisFerienAbfragen.push({ id, wochen, frist, gestartet: jetztLokal(), antworten: [], nirgends: [] });
	glockeMelden({
		id: `minis-ferien:${id}`,
		art: 'minis',
		text: `Bitte bis ${tagPunkt(frist)} sagen, in welchen Ferienwochen ihr weg seid.`,
		pfad: '/minis#ferien',
		an: alleMinis().flatMap((m) => kennungenFuerKind(m.id))
	});
	// Zurück nur, solange noch niemand geantwortet hat.
	return () => {
		const a = demo.minisFerienAbfragen.find((x) => x.id === id);
		if (!a || a.antworten.length || a.nirgends.length) return;
		demo.minisFerienAbfragen = demo.minisFerienAbfragen.filter((x) => x.id !== id);
		meldungenEntfernen(`minis-ferien:${id}`);
	};
}
```

  Die übrigen Funktionen:
  - `ferienJetzt`: Kopie von `demo.minisFerien`, nach `von` sortiert.
  - **Ferien pflegen**, nur `darfPlanFuehren()`, Eingaben über `ferienFehler`, Name getrimmt:
    - `ferienErgaenzen`: ID mit `neueId('ferien')`.
    - `ferienAendern`: Die Umkehr greift nur, solange die Ferien seither unverändert sind (JSON-Vergleich).
    - `ferienEntfernen`: entfernt per Index, die Umkehr setzt sie an derselben Stelle wieder ein.
    - `ferienZuruecksetzen`: gibt `null` zurück, wenn `JSON.stringify(demo.minisFerien) === JSON.stringify(OOE_FERIEN)`. Sonst den Snapshot merken, `structuredClone(OOE_FERIEN)` setzen, Umkehr.
  - `abfrageBeenden`: nur Leitung, nur bei offener Abfrage.
    - Setzt `beendet = jetztLokal()` und ruft `meldungenEntfernen(`minis-ferien:${id}`)`; das nimmt auch die Erinnerungen weg.
    - Die Umkehr löscht `beendet` wieder, die Glocke bleibt weg.
  - `darfAbfrageErinnern`: Leitung, offene Abfrage, `darfErinnern` und mindestens eine offene Familie.
  - `abfrageErinnern`:
    - Setzt `a.erinnert = heute()`.
    - Glocke mit ID `minis-ferien:${a.id}:erinnerung:${heute()}`, gleichem Text und `an`: Kennungen der Kinder der offenen Familien.
    - Gibt `true` zurück.
  - `abfrageStandJetzt`: nur Leitung, offene Abfrage.
    - `familien` = `alleMinis()` gruppiert nach `m.familie ?? m.id`.
    - Ergebnis `{ geantwortet, gesamt, offen: offen.map((f) => ({ familie: f, namen: Namen der Minis dieser Familie })) }`.
  - `meineFerienAbfrage`: nur `demo.rolle !== 'leitung'`, `meineAktiven()` nicht leer, offene Abfrage.
    - `kinder` je eigenem aktiven Kind mit den Wochen seiner Antwort (sonst `[]`).
    - `nirgends`: alle eigenen Familien stehen in `a.nirgends`.
  - `darfFerienAntworten(miniId) = istMeinMini(miniId) && !!offeneAbfrage()`.
  - `ferienAntworten(miniId, wochen)`:
    1. Prüfen: `darfFerienAntworten`, jede Woche in `a.wochen`; Wochen ohne Doppelte, sortiert.
    2. Snapshots anlegen: die alten Zeiträume des Kindes mit `ausAbfrage === a.id`, die alte Antwort und `a.nirgends`.
    3. Die alten Zeiträume aus `demo.zeitraeume` entfernen.
    4. Je Woche `zeitraumMitExtras(miniId, b, wochenEnde(b), a.id)` aufrufen und die Umkehren sammeln. Liefert einer `null`, alles bis dahin zurücknehmen und `null` zurückgeben.
    5. Die Antwort `{ familie, miniId, wochen, am: jetztLokal() }` ersetzen und die Familie aus `nirgends` nehmen.
    6. Die Umkehr ruft die gesammelten Umkehren rückwärts auf und stellt die Snapshots wieder her.
  - `darfNirgendsWeg`: `meineAktiven().length > 0 && !!offeneAbfrage()`.
  - `nirgendsWeg`: Für alle eigenen aktiven Kinder die Zeiträume dieser Abfrage und ihre Antworten entfernen, dann die eigenen Familien in `nirgends`. Umkehr mit Snapshots.

- [ ] **Step 6:** Tests von Step 3 → PASS. Danach `npx vitest run --maxWorkers=2 src/lib/demo src/lib/minis` → grün.
- [ ] **Step 7: Commit** → „P9f2b Task 6: Ferien pflegen, Ferien-Abfrage mit Antworten als Zeiträume, Ferien im Vorschlag“.

### Task 7: Leitung – Ferien und Abfrage im Reiter „Neuer Plan“, Marke „Ferien“, Team-Hinweis

**Files:**
- Create: `src/lib/components/minis/FerienPflege.svelte`, `src/lib/components/minis/FerienAbfrageLeitung.svelte`
- Modify:
  - `src/lib/components/minis/NeuerPlan.svelte`, `src/lib/components/minis/neuer-plan.svelte.spec.ts`
  - `src/lib/components/minis/katalog/MinisKatalog.svelte`, `src/lib/components/minis/katalog/WochenZeile.svelte`
  - `src/routes/leitung/minis/+page.svelte`, `src/lib/components/minis/p9f2b.svelte.spec.ts`

**Interfaces:**
- Consumes: alles aus `minisFerien.svelte.ts` (Task 6); `entwurfFerienHinweise`, `istFerienwocheJetzt` (Task 6); `ferienWocheText`, `fristVorschlag`, `fristFehler`, `abfrageStandText`, `ferienFehler`, `tagPunkt` (Task 5); `ferienHinweisText` (Task 5).
- Produces:
  ```ts
  <FerienPflege ferien={Ferien[]} von={string} bis={string}
  	onergaenzen={(e: FerienEingabe) => boolean} onaendern={(id: string, e: FerienEingabe) => boolean}
  	onentfernen={(id: string) => void} onzuruecksetzen={() => void} />
  <FerienAbfrageLeitung wochen={FerienWoche[]} erster={string} heute={string}
  	abfrage={FerienAbfrage | undefined} stand={AbfrageStand | undefined} darfErinnern={boolean}
  	onstarten={(frist: string) => boolean} onbeenden={() => void} onerinnern={() => void} />
  // MinisKatalog: neue optionale Prop ferienwoche?: (beginn: string) => boolean
  // WochenZeile:  neue optionale Prop ferien?: boolean
  ```

- [ ] **Step 1: Failing Komponententests** (`p9f2b.svelte.spec.ts`):
  - **FerienPflege**, mit zwei Test-Ferien, eine im Zeitraum und eine außerhalb:
    - Die Liste zeigt „Weihnachtsferien“ mit „24.12.–6.1.“, die zweite erst nach „Alle Ferien zeigen“ (`aria-expanded`).
    - „Ferien ergänzen“ öffnet den Dialog „Ferien ergänzen“ mit „Name“, „Erster Tag“, „Letzter Tag“.
    - Leer speichern zeigt „Bitte einen Namen eingeben.“, gültig ruft `onergaenzen`.
    - ⋯ der Zeile hat „Bearbeiten“ (Dialog „Ferien bearbeiten“, vorbelegt) und „Entfernen“.
    - „Entfernen“ öffnet „Ferien entfernen?“ mit dem Text „„Weihnachtsferien“ (24.12.–6.1.) zählt dann nicht mehr als Ferien.“. „Abbrechen“ ruft nichts, „Entfernen“ ruft `onentfernen('w')`.
    - „Auf hinterlegte Ferien zurücksetzen“ führt in den Dialog „Ferien zurücksetzen?“ und ruft danach `onzuruecksetzen`.
  - **FerienAbfrageLeitung**:
    - Ohne Abfrage mit 2 Wochen steht „Im nächsten Plan liegen 2 Ferienwochen.“ da, dazu der Knopf „Familien nach Ferien fragen“.
    - Der Dialog „Familien nach Ferien fragen“ listet beide `ferienWocheText` und hat das Feld „Antwort bis“, vorbelegt mit `fristVorschlag`.
    - Ein Datum gleich `erster` zeigt den Fehler „Die Frist muss vor dem ersten Plan-Sonntag liegen.“.
    - „Fragen“ ruft `onstarten(frist)`, „Abbrechen“ ruft nichts.
    - Ohne Wochen wird nichts gerendert.
    - Mit offener Abfrage und Stand `{ geantwortet: 8, gesamt: 12, offen: [{ familie: 'f', namen: ['Jonas', 'Mia'] }] }` erscheinen „Ferien-Abfrage läuft bis 27.11.“, „8 von 12 Familien haben geantwortet“ und „Noch offen: Jonas und Mia“.
    - `ErfolgKnopf` „Erinnern“ ruft `onerinnern`. Ist `darfErinnern` false, steht statt des Knopfs „Heute schon erinnert.“.
    - „Abfrage beenden“ führt in den Dialog „Abfrage beenden?“ und ruft danach `onbeenden`.
  - **NeuerPlan** (`neuer-plan.svelte.spec.ts`), Leitung, Test-Ferien auf der 2. Planwoche:
    - Nach „Vorschlag erstellen“ trägt genau diese Woche die Marke „Ferien“.
    - Der Abschnitt „Ferien“ ist sichtbar.
    - Mit `entwurfFerienHinweise` ≠ [] (Ferien auf Woche 2, 4 und 6 bei zwei Teams → Team 2 hat 3 von 3) steht „Team 2 hat 3 von 3 Ferienwochen“ unter „Teams“.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Umsetzung.**
  - **`FerienPflege`:**
    - `section` „Ferien“ mit `h2 class="abschnitt"` (Klasse aus `NeuerPlan`).
    - Text „Ferienwochen sind Wochen mit mindestens 4 Ferientagen. Die Zeiträume gelten für die ganze Pfarre.“
    - Liste der Ferien, die `[von, bis]` berühren. Darunter `Zeile` „Alle Ferien zeigen (n)“ zum Aufklappen.
    - Je Ferien: Name, `tagPunkt(von)–tagPunkt(bis)` (bei einem Tag nur ein Datum), `MehrMenue` mit „Bearbeiten“ und „Entfernen“.
    - Dialoge mit `Bestaetigung`:
      - Eingabe (`groesse="mittel"`, `icon="calendar-days"`): Titel „Ferien ergänzen“ bzw. „Ferien bearbeiten“, `bestaetigenText="Speichern"`, `pruefen` mit `ferienFehler`, Fehler mit `role="alert"`.
      - Entfernen: `gefaehrlich`, Knopf „Entfernen“.
      - Zurücksetzen: Titel „Ferien zurücksetzen?“, Text „Eigene Änderungen gehen verloren, es gelten wieder die hinterlegten OÖ-Schulferien.“, Knopf „Zurücksetzen“.
  - **`FerienAbfrageLeitung`:**
    - InfoBox mit Anzahl und Knopf, Dialog wie im Test (`groesse="gross"`, `icon="calendar-days"`; links die Wochen, rechts Frist und Hinweis, über `dialog-spalten`).
    - `input type="date"` mit `min` morgen und `max` = Tag vor `erster`.
    - Laufende Abfrage als `karte` mit `MinisStatus ton="wartet"` und dem Stand-Text.
    - „Noch offen: …“ über `und` aus `dran.ts`; die Familien werden mit „; “ getrennt.
    - „Erinnern“ als `ErfolgKnopf` mit `ansage="Erinnert"` und `pruefen={() => darfErinnern}`.
    - `Knopf variante="leise"` „Abfrage beenden“ → `Bestaetigung` mit dem Text „Die Familien können dann nicht mehr antworten. Ihre Antworten bleiben als Zeiträume stehen.“, Knopf „Beenden“.
  - **`NeuerPlan.svelte`:**
    - Oberhalb von „Teams“ (mit und ohne Entwurf) einen Abschnitt mit `FerienPflege` und `FerienAbfrageLeitung` einbauen, mit `von`/`bis` aus `planZeitraum(anzahl)` (`anzahl` ist der Zustand der Komponente).
    - Handler mit `melden`, jeweils mit Rückgängig, wo es eine `Umkehr` gibt:
      - „Ferien ergänzt.“ / „Ferien gespeichert.“ / „Ferien entfernt.“ / „Hinterlegte Ferien gelten wieder.“
      - „Die Familien sind gefragt.“ / „Erinnert.“ / „Abfrage beendet.“
    - In der Wochen-Liste neben `team-marke`: `{#if istFerienwocheJetzt(w.beginn)}<span class="ferien-marke"><Icon name="calendar-days" groesse="0.9em" /> Ferien</span>{/if}`, Farbe über Tokens.
    - Unter „Teams“ je `entwurfFerienHinweise()` eine `pille` mit `triangle-alert` und `ferienHinweisText(h)`, im Stil der Wochen-Hinweise.
  - **Katalog:** `WochenZeile` zeigt bei `ferien` dieselbe kleine Marke. `MinisKatalog` reicht `ferienwoche?.(woche.beginn)` durch. Nur `routes/leitung/minis/+page.svelte` übergibt `ferienwoche={istFerienwocheJetzt}` (Reiter „Plan“), die Familienseite nicht.
- [ ] **Step 4:** `npx vitest run --maxWorkers=2 src/lib/components/minis src/routes/leitung/minis` → PASS.
- [ ] **Step 5: Commit** → „P9f2b Task 7: Leitung – Ferien pflegen, Familien nach Ferien fragen, Marke „Ferien“ und Team-Hinweis“.

### Task 8: Familie – Ferien-Abfrage in „Bitte antworten“ mit Dialog, E2E Ferien

**Files:**
- Create: `src/lib/components/minis/FerienAbfrageDialog.svelte`
- Modify: `src/lib/minis/antworten.ts` und `.spec.ts` (Art `ferien`), `src/routes/minis/+page.svelte`, `src/routes/minis/minis.svelte.spec.ts`, `src/lib/components/minis/p9f2b.svelte.spec.ts`, `src/routes/minis-p9f2b.e2e.ts`

**Interfaces:**
- Consumes: `meineFerienAbfrage`, `darfFerienAntworten`, `ferienAntworten`, `darfNirgendsWeg`, `nirgendsWeg` (Task 6); `ferienWocheText`, `tagPunkt` (Task 5).
- Produces: `AntwortSache` bekommt `| { art: 'ferien'; id: 'ferien'; abfrageId: string; start: string }` (`start` = Frist, `bitteAntworten` bekommt `ferien?: { abfrageId: string; frist: string; beantwortet: boolean }`); `<FerienAbfrageDialog bind:offen abfrage={MeineFerienAbfrage} name={(id: string) => string} fuerKind={boolean} darf={(miniId: string) => boolean} darfNirgends={boolean} onspeichern={(miniId: string, wochen: string[]) => void} onnirgends={() => void} />`

- [ ] **Step 1: Failing tests:**
  - `antworten.spec.ts`: Mit offener, noch unbeantworteter Abfrage steht `{ art: 'ferien', id: 'ferien', start: frist }` nach Datum einsortiert in der Liste; beantwortet (oder „nirgends weg“) fehlt sie.
  - `p9f2b.svelte.spec.ts` (`FerienAbfrageDialog`, `groesse="mittel"`, `icon="calendar-days"`):
    - Eltern mit zwei Kindern: Titel „Seid ihr in den Ferien weg?“, Erklärung „Bitte bis 27.11. ankreuzen. …“.
    - Je Kind eine Gruppe (`fieldset`, `legend` Name) mit Checkboxen je `ferienWocheText`.
    - Häkchen setzen und „Speichern“ (`ErfolgKnopf`, `aria-label` „Speichern für Jonas“) rufen `onspeichern('k-jonas', ['2027-02-14'])`.
    - Vorhandene Antworten sind vorbelegt.
    - „Wir sind nirgends weg“ ruft `onnirgends`. Bei `nirgends: true` steht `MinisStatus` „Danke! Ihr seid nirgends weg.“.
    - Jugendliche (`fuerKind` false): Titel „Bist du in den Ferien weg?“, keine `legend`, Knopf „Ich bin nirgends weg“.
    - „Abbrechen“ ändert nichts.
  - `minis.svelte.spec.ts`:
    - Als Leitung eine Abfrage mit Test-Ferien starten, Rolle Elias, Seite rendern.
    - In „Bitte antworten“ steht die Zeile „Ferienwochen angeben“ (ID `ferien`) mit Frist „bis 27.11.“ und Knopf „Antworten“, der den Dialog öffnet.
    - Häkchen, dann „Speichern“: Meldung „Gespeichert. Danke!“ mit „Rückgängig“.
    - Der Chip „{n}× kann nicht“ in „Meine Minis“ zählt einen Zeitraum mehr.
    - Ohne Abfrage gibt es keine Zeile.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: `FerienAbfrageDialog.svelte`** auf `Bestaetigung groesse="mittel"`, `bestaetigenText="Fertig"` (die Aktionen sind `ErfolgKnopf`e im Inhalt):
  - Erklärung: „Bitte bis {tagPunkt(frist)} ankreuzen. Wer weg ist, wird in diesen Wochen nicht eingeteilt.“
  - Je Kind lokale Auswahl (`$state`, aus `abfrage.kinder` vorbelegt), Checkboxen mit 44-px-Zeilen.
  - `ErfolgKnopf variante="haupt"` „Speichern“ mit `ansage="Gespeichert"` und `pruefen={() => darf(miniId)}`.
  - Unten `ErfolgKnopf variante="leise"` „Wir sind nirgends weg“ / „Ich bin nirgends weg“ mit `ansage="Danke"` und `pruefen={() => darfNirgends}`.
- [ ] **Step 4: Seite:**
  - `const ferienAbfrage = $derived(meineFerienAbfrage())`.
  - `bitteAntworten` (T0f) bekommt die Abfrage mit; die Zeile `ferien` rendert die Seite im `zeile`-Snippet von `BitteAntworten` (Icon `calendar-days`, Titel „Ferienwochen angeben“, Meta „bis {tagPunkt(frist)}“, Knopf „Antworten“).
  - Der Untertitel (`familienSatz`) zählt die Abfrage als Sache mit.
  - Handler:
    - `const u = ferienAntworten(id, wochen); melden(u ? 'Gespeichert. Danke!' : 'Das war nicht möglich.', u ? { rueckgaengig: u } : undefined)`;
    - nirgends: „Danke für die Antwort.“.
  - Die Glocke führt mit `/minis#ferien` auf die Seite. Im Bereich „meine“ springt der Browser zur Zeile mit der ID `ferien`. Prüfen, dass `afterNavigate` (Parameter `bereich`) den Sprung nicht stört.
- [ ] **Step 5: E2E** in `minis-p9f2b.e2e.ts`, Test „Ferien-Abfrage: Leitung fragt, Familie antwortet, Vorschlag berücksichtigt (P9f2b)“.
  - **Vorab prüfen:** Liegen mit den echten Daten Ferienwochen in `planZeitraum()` am Teststichtag? `demoStichtag` setzt nach dem 12.12. auf den 13.10. zurück, der früheste Start ist dann um den 10.1.2027, 13 Wochen lang. Darin sollten die Semesterferien 2027 liegen.
  - Falls nicht, legt der Test zuerst über „Ferien ergänzen“ eigene Ferien an. Das Datum liest er aus dem Kopf von „Neuer Plan“ (erste Woche + 7 Tage) und schreibt es in die Felder.
  - Ablauf:
    1. `direktAls(page, 'minis', '/leitung/minis')`, Reiter „Neuer Plan“, „Familien nach Ferien fragen“, dann „Fragen“ mit der vorgeschlagenen Frist. Meldung „Die Familien sind gefragt.“.
    2. `kontoWechseln(page, /Mitglied ab 18/)`, `ueberAktivitaeten(page, 'Minis')`. In „Bitte antworten“ „Antworten“, der Dialog „Bist du in den Ferien weg?“ öffnet. Erste Checkbox anhaken, „Speichern“, dann „Gespeichert. Danke!“, „Fertig“. Die Zeile ist aus „Bitte antworten“ verschwunden.
    3. `alsMarkusZumPlan`, Reiter „Neuer Plan“: „1 von … Familien hat geantwortet“.
    4. „Vorschlag erstellen“: Mindestens eine Woche trägt die Marke „Ferien“.
    5. Reiter „Minis“: Die Zeile von Elias zeigt „1 Zeitraum „kann nicht““. Dass `vorschlag` verhinderte Minis auslässt, prüfen die Einheitstests (Task 6).
  - Ausführen: `npx playwright test src/routes/minis-p9f2b.e2e.ts` → grün (handy, pc).
- [ ] **Step 6:** `npx vitest run --maxWorkers=2 src/lib/minis src/lib/components/minis src/routes/minis` → PASS. Die Ferien-Dialoge (Task 7 und 8) in `src/routes/minis-dialoge.e2e.ts` aufnehmen.
- [ ] **Step 7: Commit** → „P9f2b Task 8: Familie – Ferien-Abfrage in „Bitte antworten“ beantworten, E2E Ferien“.

**Block-Review 2** (Task 5–8):
- Ferientabelle: Quelle und Datum im Kommentar, nichts geraten.
- 3/4-Grenze und Jahreswechsel.
- Reihenfolge-Regel: (1)–(3), nur Drehungen (Startteam), der strikte Wechsel bleibt; die Spanne ist im Wechsel unveränderlich, siehe Kommentar.
- `teamJeWoche` stimmt nach dem Umordnen.
- Antworten nur als markierte Zeiträume; Ändern ersetzt nur diese.
- Familie gleich `familie ?? id`.
- Glocke ohne Namen, Erinnern einmal am Tag.
- Dialoge: „Abbrechen“ ändert nichts; Größe gesetzt und in `minis-dialoge.e2e.ts` aufgenommen.

---

## Block 3 – Abschied (Spez. §3)

### Task 9: Reine Regeln Abschied, aktive Minis

**Files:**
- Create: `src/lib/minis/abschied.ts`, `src/lib/minis/abschied.spec.ts`
- Modify:
  - `src/lib/demo/minis.ts` (`MiniMerkmale.ausgeschieden`, `minisAus` mit `heute`) und `src/lib/demo/minis.spec.ts`
  - `src/lib/demo/minisAktionen.svelte.ts` (`alleMinis`, `alleMinisMitEhemaligen`, `istMeinMini`, `istMeinKind`) und `.spec.ts`
  - Aufrufer von `alleMinis` für Namen (Liste in Step 6)

**Interfaces:**
- Consumes: `Dienstwoche`, `Gottesdienst`, `Vertretung`, `Zeitraum`, `tagPlus` (`dienstwochen.ts`); `ExtraDienst`, `ExtraTermin`, `meldungOffen` (`extras.ts`); `MiniMerkmale` (`demo/minis.ts`).
- Produces: alles aus `abschied.ts` laut Interface-Index. Dazu:
  - `minisAus(kinder, merkmale, hand?, heute?)`;
  - `alleMinis` nur aktive, `alleMinisMitEhemaligen`;
  - `istMeinMini` nur aktive, `istMeinKind` auch ehemalige;

- [ ] **Step 1: Failing tests** `src/lib/minis/abschied.spec.ts`. Die Daten sind erfunden; 1.3.2026 ist ein Sonntag.

```ts
import { describe, expect, it } from 'vitest';
import type { Dienstwoche, Gottesdienst, Vertretung } from './dienstwochen';
import type { ExtraDienst, ExtraTermin } from './extras';
import {
	abschiedFehler,
	abschiedFolgen,
	abschiedFolgenText,
	abschiedsZeitraeume,
	abschiedTitel,
	dankZeitraum,
	istAusgeschieden,
	monatJahr
} from './abschied';

const woche = (id: string, beginn: string, minis: string[], veroeffentlicht = true): Dienstwoche => ({
	id, beginn, minis, veroeffentlicht
});
const wochen = [
	woche('dw-1', '2026-02-22', ['k-elias', 'k-mia']),
	woche('dw-2', '2026-03-01', ['k-elias', 'k-mia']),
	woche('dw-3', '2026-03-08', ['k-mia']),
	woche('dw-4', '2026-03-15', ['k-elias']),
	woche('dw-5', '2026-03-22', ['k-elias'], false) // Entwurf zählt nicht
];
const gottesdienste: Gottesdienst[] = [
	{ id: 'g-1', start: '2026-02-22T09:30', titel: 'Sonntagsmesse' },
	{ id: 'g-2', start: '2026-03-01T09:30', titel: 'Sonntagsmesse' },
	{ id: 'g-3', start: '2026-03-08T09:30', titel: 'Sonntagsmesse' },
	{ id: 'g-4', start: '2026-03-15T09:30', titel: 'Sonntagsmesse' }
];
const vertretungen: Vertretung[] = [
	{ id: 'v-1', dienstwocheId: 'dw-2', gottesdienstId: 'g-2', von: 'k-elias', bestaetigt: false },
	{ id: 'v-2', dienstwocheId: 'dw-3', gottesdienstId: 'g-3', von: 'k-mia', uebernimmt: 'k-elias', bestaetigt: false },
	{ id: 'v-3', dienstwocheId: 'dw-3', gottesdienstId: 'g-3', von: 'k-mia', uebernimmt: 'k-elias', bestaetigt: true },
	{ id: 'v-4', dienstwocheId: 'dw-1', gottesdienstId: 'g-1', von: 'k-mia', uebernimmt: 'k-elias', bestaetigt: true },
	// bestätigte Abmeldung mit Ersatz: bleibt, sonst verlöre Mia ihre Einteilung
	{ id: 'v-5', dienstwocheId: 'dw-2', gottesdienstId: 'g-2', von: 'k-elias', uebernimmt: 'k-mia', bestaetigt: true }
];
const extraTermine: ExtraTermin[] = [
	{ id: 'x-1', start: '2026-03-05T17:00', titel: 'Ratschen', ort: 'Kirche' },
	{ id: 'x-2', start: '2026-03-06T17:00', titel: 'Begräbnis', ort: 'Friedhof' },
	{ id: 'x-3', start: '2026-02-20T17:00', titel: 'Hochzeit', ort: 'Kirche' }
];
const extras: ExtraDienst[] = [
	{ terminId: 'x-1', art: 'sonstiges', gesucht: 4, meldungen: [{ miniId: 'k-elias', bestaetigt: false }] },
	{ terminId: 'x-2', art: 'begraebnis', gesucht: 2, meldungen: [{ miniId: 'k-elias', bestaetigt: true }] },
	{ terminId: 'x-3', art: 'hochzeit', gesucht: 2, meldungen: [{ miniId: 'k-elias', bestaetigt: false }] }
];

describe('Abschied (P9f2b §3)', () => {
	it('ausgeschieden erst ab dem Tag', () => {
		const m = { ausgeschieden: { am: '2026-03-01', gemeldetVon: 'familie' as const } };
		expect(istAusgeschieden(m, '2026-02-28')).toBe(false);
		expect(istAusgeschieden(m, '2026-03-01')).toBe(true);
		expect(istAusgeschieden({}, '2026-03-01')).toBe(false);
		expect(istAusgeschieden(undefined, '2026-03-01')).toBe(false);
	});
	it('Eingabe: Datum nicht in der Vergangenheit, Grund höchstens 200 Zeichen', () => {
		expect(abschiedFehler({ ab: '' }, '2026-02-20')).toBe('Bitte ein Datum wählen.');
		expect(abschiedFehler({ ab: '2026-02-19' }, '2026-02-20')).toBe(
			'Das Datum darf nicht in der Vergangenheit liegen.'
		);
		expect(abschiedFehler({ ab: '2026-02-20', grund: 'x'.repeat(201) }, '2026-02-20')).toBe(
			'Höchstens 200 Zeichen.'
		);
		expect(abschiedFehler({ ab: '2026-02-20', grund: 'x'.repeat(200) }, '2026-02-20')).toBeNull();
	});
	it('Folgen ab dem 1. März', () => {
		const f = abschiedFolgen({
			miniId: 'k-elias', ab: '2026-03-01', wochen, gottesdienste, vertretungen, extras, extraTermine
		});
		expect(f.wochen).toEqual(['dw-2', 'dw-4']); // nicht dw-1 (davor), nicht dw-5 (Entwurf)
		expect(f.abmeldungen).toEqual(['v-1']); // nicht v-5 (bestätigt)
		expect(f.uebernahmen).toEqual(['v-2', 'v-3']); // nicht v-4 (vor dem 1. März)
		expect(f.extrasOffen).toEqual(['x-1']); // nicht x-3 (davor)
		expect(f.extrasFix).toEqual(['x-2']);
	});
	it('Folgen-Text ohne Geschlecht, Einzahl und Mehrzahl', () => {
		const leer = { wochen: [], abmeldungen: [], uebernahmen: [], extrasOffen: [], extrasFix: [] };
		expect(abschiedFolgenText('Elias', { ...leer, wochen: ['a', 'b'], extrasOffen: ['x'] })).toBe(
			'Elias ist noch in 2 Dienstwochen eingeteilt und wird dort herausgenommen. Offene Meldungen für Extra-Dienste fallen weg.'
		);
		expect(abschiedFolgenText('Elias', { ...leer, wochen: ['a'] })).toBe(
			'Elias ist noch in 1 Dienstwoche eingeteilt und wird dort herausgenommen.'
		);
		expect(abschiedFolgenText('Elias', leer)).toBe('Elias ist in keiner Dienstwoche mehr eingeteilt.');
		expect(abschiedFolgenText('Elias', { ...leer, uebernahmen: ['v'], extrasFix: ['x', 'y'] })).toBe(
			'Elias ist in keiner Dienstwoche mehr eingeteilt. 1 übernommene Vertretung ist wieder offen. Für 2 bestätigte Extra-Dienste wird Ersatz gesucht.'
		);
		expect(abschiedFolgenText('Elias', { ...leer, uebernahmen: ['v', 'w'], extrasFix: ['x'] })).toBe(
			'Elias ist in keiner Dienstwoche mehr eingeteilt. 2 übernommene Vertretungen sind wieder offen. Für 1 bestätigten Extra-Dienst wird Ersatz gesucht.'
		);
	});
	it('Titel in „Bitte erledigen“', () => {
		expect(abschiedTitel('Elias', '2026-03-01', false)).toBe('Elias hört auf (ab 1. März)');
		expect(abschiedTitel('Elias', '2026-01-06', true)).toBe('Nachfragen · Elias hört auf (ab 6. Jänner)');
	});
	it('Zeiträume ab dem Abschied sperren neue Pläne', () => {
		expect(
			abschiedsZeitraeume({
				'k-elias': { ausgeschieden: { am: '2026-03-01', gemeldetVon: 'leitung' } },
				'k-mia': { obermini: true }
			})
		).toEqual([{ miniId: 'k-elias', von: '2026-03-01', bis: '9999-12-31' }]);
	});
	it('Dank-Zeitraum: erster Dienst bis Monat vor dem Abschiedstag', () => {
		expect(monatJahr('2022-09-18')).toBe('September 2022');
		expect(dankZeitraum({ erster: '2022-09-18', ab: '2026-03-01' })).toBe('September 2022 – Februar 2026');
		expect(dankZeitraum({ erster: '2026-02-01', ab: '2026-02-20' })).toBe('Februar 2026');
		expect(dankZeitraum({ ab: '2026-03-01' })).toBe('Februar 2026');
	});
});
```

- [ ] **Step 2: Failing tests** in den bestehenden Specs:
  - `minis.spec.ts`:
    - `minisAus(kinder, { 'k-a': { ausgeschieden: { am: '2026-03-01', gemeldetVon: 'familie' } } }, {}, '2026-03-01')` enthält `k-a` nicht.
    - Mit `heute` `'2026-02-28'` und ohne `heute` ist `k-a` enthalten.
  - `minisAktionen.spec.ts`:
    - Nach `demo.minisMerkmale['k-elias'] = { ausgeschieden: { am: <heute>, gemeldetVon: 'leitung' } }` fehlt Elias in `alleMinis()`, steht aber in `alleMinisMitEhemaligen()`.
    - Als Elias: `istMeinMini('k-elias')` ist false, `istMeinKind('k-elias')` ist true.
    - Mit `am` = morgen ist `istMeinMini` noch true.
  - (`einsaetze` mit `seit` ist schon in T0g gebaut und getestet.)
- [ ] **Step 3:** `npx vitest run --maxWorkers=2 src/lib/minis/abschied.spec.ts src/lib/demo/minis.spec.ts src/lib/demo/minisAktionen.spec.ts` → FAIL.

- [ ] **Step 4: Implementierung** `src/lib/minis/abschied.ts`:

```ts
import { tagPlus, type Dienstwoche, type Gottesdienst, type Vertretung, type Zeitraum } from './dienstwochen';
import { meldungOffen, type ExtraDienst, type ExtraTermin } from './extras';

/* Abschied eines Minis (P9f2b §3): Regeln ohne Zustand. Das Kind bleibt in
 * der Gruppe `minis`, nur das Merkmal `ausgeschieden` kommt dazu. */

export const ABSCHIED_GRUND_MAX = 200;
export type Ausgeschieden = { am: string; gemeldetVon: 'familie' | 'leitung' };
export type AbschiedStand = 'offen' | 'nachfragen' | 'bestaetigt' | 'doch-nicht';
export type Abschied = {
	id: string;
	miniId: string;
	/** Erster Tag ohne Dienst. */
	ab: string;
	/** Nur die Leitung sieht ihn. */
	grund?: string;
	von: 'familie' | 'leitung';
	gemeldetAm: string;
	stand: AbschiedStand;
	nachgefragtAm?: string;
	entschiedenAm?: string;
	/** „Kommt zurück“: Das Merkmal ist weg, der Abschied bleibt als Geschichte. */
	zurueckAm?: string;
};

const MONATE = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August',
	'September', 'Oktober', 'November', 'Dezember'];
const tagVon = (iso: string) => iso.slice(0, 10);

export const istAusgeschieden = (m: { ausgeschieden?: Ausgeschieden } | undefined, heute: string) =>
	!!m?.ausgeschieden && m.ausgeschieden.am <= heute;

export function abschiedFehler(e: { ab: string; grund?: string }, heute: string): string | null {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(e.ab)) return 'Bitte ein Datum wählen.';
	if (e.ab < heute) return 'Das Datum darf nicht in der Vergangenheit liegen.';
	if ((e.grund ?? '').trim().length > ABSCHIED_GRUND_MAX) return 'Höchstens 200 Zeichen.';
	return null;
}

export type AbschiedFolgen = {
	wochen: string[]; abmeldungen: string[]; uebernahmen: string[]; extrasOffen: string[]; extrasFix: string[];
};

export function abschiedFolgen(e: {
	miniId: string; ab: string; wochen: readonly Dienstwoche[]; gottesdienste: readonly Gottesdienst[];
	vertretungen: readonly Vertretung[]; extras: readonly ExtraDienst[]; extraTermine: readonly ExtraTermin[];
}): AbschiedFolgen {
	const betroffen = e.wochen.filter((w) => w.veroeffentlicht && w.beginn >= e.ab);
	const wochen = betroffen.filter((w) => w.minis.includes(e.miniId)).map((w) => w.id);
	const ids = new Set(wochen);
	const tag = (gottesdienstId: string) =>
		tagVon(e.gottesdienste.find((g) => g.id === gottesdienstId)?.start ?? '');
	const abmeldungen = e.vertretungen
		.filter((v) => v.von === e.miniId && !v.bestaetigt && ids.has(v.dienstwocheId))
		.map((v) => v.id);
	const uebernahmen = e.vertretungen
		.filter((v) => v.uebernimmt === e.miniId && tag(v.gottesdienstId) >= e.ab)
		.map((v) => v.id);
	const ab = (terminId: string) =>
		tagVon(e.extraTermine.find((t) => t.id === terminId)?.start ?? '') >= e.ab;
	const mit = (fix: boolean) =>
		e.extras
			.filter((x) => ab(x.terminId))
			.filter((x) =>
				x.meldungen.some((m) => m.miniId === e.miniId && (fix ? m.bestaetigt : meldungOffen(m)))
			)
			.map((x) => x.terminId);
	return { wochen, abmeldungen, uebernahmen, extrasOffen: mit(false), extrasFix: mit(true) };
}
```

  Die übrigen Funktionen:
  - `abschiedFolgenText` setzt die Sätze in der Reihenfolge des Tests zusammen, getrennt mit einem Leerzeichen:
    - Wochen: „{name} ist noch in {n} Dienstwoche(n) eingeteilt und wird dort herausgenommen.“ bzw. „{name} ist in keiner Dienstwoche mehr eingeteilt.“
    - Übernahmen: „{n} übernommene Vertretung ist wieder offen.“ / „… Vertretungen sind wieder offen.“
    - Offene Extras: „Offene Meldungen für Extra-Dienste fallen weg.“
    - Feste Extras: „Für {n} bestätigten Extra-Dienst wird Ersatz gesucht.“ / „Für {n} bestätigte Extra-Dienste wird Ersatz gesucht.“
    - Abmeldungen nennt der Text nicht; sie gehören zu den Wochen. Nur **unbestätigte** Abmeldungen fallen weg. Bestätigte bleiben, weil an ihnen die Einteilung des Ersatz-Minis hängt.
    - Der Text ist geschlechtsneutral („Offene Meldungen“ statt „Seine offenen Meldungen“ der Spez.).
  - `abschiedTitel(name, ab, nachfragen)`: `${nachfragen ? 'Nachfragen · ' : ''}${name} hört auf (ab ${Number(ab.slice(8, 10))}. ${MONATE[Number(ab.slice(5, 7)) - 1]})`.
  - `abschiedsZeitraeume(merkmale)`: je `ausgeschieden` ein `{ miniId, von: am, bis: '9999-12-31' }`.
  - `monatJahr(tag)`: `${MONATE[m - 1]} ${jahr}`.
  - `tagMonat(tag)`: `${Number(tag.slice(8, 10))}. ${MONATE[Number(tag.slice(5, 7)) - 1]}`; `abschiedTitel` nutzt es.
  - `dankZeitraum({ erster, ab })`:
    - `const ende = monatJahr(tagPlus(ab, -1))`.
    - Ohne `erster`, oder wenn `monatJahr(erster) === ende`: nur `ende`.
    - Sonst `${monatJahr(erster)} – ${ende}`.

- [ ] **Step 5: `minisAus`.**
  - `minisAus(kinder, merkmale, hand = {}, heute?: string)`:
    - `heute` filtert `!heute || !istAusgeschieden(merkmale[k.id], heute)`.
    - Die Namen (`anzeigeNamen`) und Familien bleiben über **alle** Minis berechnet, damit Namen gleich bleiben, wenn jemand aufhört. Gefiltert wird erst am Ende.
  - `MiniMerkmale` bekommt `ausgeschieden?: Ausgeschieden`.
  - `meineMiniZahlen` (T0g) und `MeineMinis` auf `istMeinKind` umstellen, damit Ehemalige in „Meine Minis“ bleiben.

- [ ] **Step 6: Aktive Minis in den Aktionen.**
  - Neu in `minisAktionen.svelte.ts`:

```ts
const heute = () => jetztLokal().slice(0, 10);
/** Aktive Minis (P9f2b §3.3): ohne Ausgeschiedene ab ihrem Tag. */
export const alleMinis = () => minisAus(demo.kinder, demo.minisMerkmale, demo.minisFamilien, heute());
/** Alle Minis mit Ehemaligen: für Namen, Verlauf, Ehemalige, Dankesblatt. */
export const alleMinisMitEhemaligen = () => minisAus(demo.kinder, demo.minisMerkmale, demo.minisFamilien);
/** Eigenes aktives Mini-Kind: alle Aktionen (melden, antworten, Zeiträume). */
export const istMeinMini = (kindId: string | undefined) =>
	istMeinKind(kindId) && !istAusgeschieden(demo.minisMerkmale[kindId!], heute());
/** Eigenes Mini-Kind, auch ehemalig: nur Ansehen (Verlauf, Dankesblatt, Status). */
export const istMeinKind = (kindId: string | undefined) =>
	!!kindId && demo.rolle !== 'leitung' && meineMiniIds().includes(kindId);
```

  - Die Aufrufer von `alleMinis()` durchgehen (`grep -rn "alleMinis()" src --include=*.ts --include=*.svelte`, ohne Specs).
    - Nur für **Namen** gebrauchte Aufrufe auf `alleMinisMitEhemaligen()` umstellen: Namenskarten, Plan-Anzeige, Vertretungs- und Extra-Listen, „Bitte erledigen“, Druckansicht.
    - Für **Auswahl und Zählung** bleibt `alleMinis()`: `teamsBilden`/`vorschlag`, `vertretungsVorschlaege`, `extraVorschlaege`, Proben-Stand, Ferien-Familien, Obermini-Prüfung im Entwurf.
    - Jede Stelle bekommt im Commit-Text eine Zeile (Datei: Namen/Auswahl).
    - `MinisPflegen` zeigt `alleMinis()` (aktive). Die Ehemaligen folgen in Task 11.
- [ ] **Step 7:** Tests von Step 3 → PASS, danach `npx vitest run --maxWorkers=2 src/lib` → grün (Startzahlen unverändert, weil niemand ausgeschieden ist).
- [ ] **Step 8: Commit** → „P9f2b Task 9: Abschied-Regeln, aktive Minis“.

### Task 10: Abschied-Aktionen, Folgen mit Umkehr, „Bitte erledigen“-Art `abschied`

**Files:**
- Create: `src/lib/demo/minisAbschied.svelte.ts`, `src/lib/demo/minisAbschied.spec.ts`
- Modify:
  - `src/lib/demo/zustand.svelte.ts` (`minisAbschiede`)
  - `src/lib/demo/minisExtras.svelte.ts` (`extrasNachAbschied`)
  - `src/lib/demo/minisAktionen.svelte.ts` (`planZeitraeume`)
  - `src/lib/demo/minisAnwesenheit.svelte.ts` (nur `planZeitraeume` statt `demo.zeitraeume`; `einsaetzeAlle` gibt es seit T0g)
  - die Stellen mit `demo.zeitraeume` für Verfügbarkeit (Step 4)
  - `src/lib/minis/leitung.ts` und `leitung.spec.ts` (Art `abschied`)

**Interfaces:**
- Consumes: alles aus `abschied.ts` (Task 9); `alleMinisMitEhemaligen`, `istMeinMini`, `istMeinKind`, `darfPlanFuehren`, `jetztLokal` (Task 9 bzw. bestehend); `merkmaleSchreiben` (Task 1); `bestaetigungAufheben` (minisExtras, intern); `alleGottesdienste`; `glockeMelden`, `kennungenFuerKind`, `meldungenEntfernen`, `neueId`.
- Produces: `minisAbschied.svelte.ts` laut Interface-Index; `extrasNachAbschied`, `planZeitraeume`, `AbschiedZuErledigen`, Art `abschied` in `Erledigen` und der 8. Parameter von `bitteErledigen`.

- [ ] **Step 1: Failing tests** `src/lib/demo/minisAbschied.spec.ts`:
  - Helfer wie in `minisExtras.spec.ts`.
  - `const heute = () => jetztLokal().slice(0, 10)`.
  - Eine veröffentlichte Woche nach heute, in der Elias steht: `const w = demo.dienstwochen.find((x) => x.veroeffentlicht && x.beginn > heute() && x.minis.includes('k-elias'))!`. Gibt es sie in den Startdaten nicht, legt der Helfer `elias in Woche` sie an.

```ts
describe('P9f2b Abschied – Familie', () => {
	it('melden: Stand offen, Grund nur für die Leitung, Zurückziehen mit Umkehr', () => {
		alsElias();
		expect(darfAbschiedMelden('k-elias')).toBe(true);
		expect(abschiedMelden('k-elias', { ab: tagPlus(heute(), -1) })).toBeNull(); // Vergangenheit
		const u = abschiedMelden('k-elias', { ab: w.beginn, grund: ' Zu viel Schule ' });
		expect(u).not.toBeNull();
		expect(meinAbschied('k-elias')).toMatchObject({ stand: 'offen', ab: w.beginn, von: 'familie' });
		expect(meinAbschied('k-elias')).not.toHaveProperty('grund');
		expect(darfAbschiedMelden('k-elias')).toBe(false); // schon gemeldet
		expect(abschiedMelden('k-hannah', { ab: w.beginn })).toBeNull(); // fremdes Kind
		const z = abschiedZurueckziehen('k-elias');
		expect(demo.minisAbschiede).toEqual([]); // zurückgezogen: keine Geschichte
		z!();
		expect(meinAbschied('k-elias')?.stand).toBe('offen');
		u!();
		expect(demo.minisAbschiede).toEqual([]);
	});
});

describe('P9f2b Abschied – Leitung', () => {
	it('offen mit Grund, Folgen, Bestätigen nimmt Elias heraus, Umkehr stellt alles her', () => {
		alsElias();
		abschiedMelden('k-elias', { ab: w.beginn, grund: 'Zu viel Schule' });
		alsLeitung();
		const [a] = offeneAbschiede();
		expect(a).toMatchObject({ miniId: 'k-elias', grund: 'Zu viel Schule', stand: 'offen' });
		const f = abschiedFolgenJetzt('k-elias', w.beginn)!;
		expect(f.wochen).toContain(w.id);
		const vorher = JSON.parse(JSON.stringify(demo.dienstwochen)); // Spec ist .ts, keine Runen
		const u = abschiedBestaetigen(a.id);
		expect(u).not.toBeNull();
		expect(demo.dienstwochen.find((x) => x.id === w.id)!.minis).not.toContain('k-elias');
		expect(demo.minisMerkmale['k-elias'].ausgeschieden).toEqual({ am: w.beginn, gemeldetVon: 'familie' });
		expect(demo.minisMerkmale['k-elias'].obermini).toBe(true); // andere Merkmale bleiben
		expect(offeneAbschiede()).toEqual([]);
		expect(planZeitraeume()).toContainEqual(
			expect.objectContaining({ miniId: 'k-elias', von: w.beginn, bis: '9999-12-31' })
		);
		u!();
		expect(JSON.parse(JSON.stringify(demo.dienstwochen))).toEqual(vorher);
		expect(demo.minisMerkmale['k-elias'].ausgeschieden).toBeUndefined();
		expect(offeneAbschiede()).toHaveLength(1);
	});
	it('Folgen: offene Extra-Meldung fällt weg, bestätigter Extra-Dienst wird abgesprungen, Übernahme wieder offen', () => {
		// Eingabe-Felder von extraEintragen vor dem Schreiben mit ExtraEingabe abgleichen.
		alsLeitung();
		const tag = tagPlus(w.beginn, 3);
		const offen = extraEintragen({ art: 'sonstiges', titel: 'Ratschen', start: `${tag}T17:00`, ort: 'Kirche', gesucht: 4 })!;
		const fix = extraEintragen({ art: 'andacht', start: `${tag}T19:00`, ort: 'Kapelle', gesucht: 2 })!;
		alsElias();
		extraMelden(offen.id, 'k-elias');
		extraMelden(fix.id, 'k-elias');
		alsLeitung();
		extraBestaetigen(fix.id, 'k-elias');
		const g = alleGottesdienste().find(
			(x) => x.start.slice(0, 10) >= w.beginn && x.start.slice(0, 10) <= wochenEnde(w.beginn)
		)!;
		demo.vertretungen.push({
			id: 'v-test', dienstwocheId: w.id, gottesdienstId: g.id, von: 'k-mia', uebernimmt: 'k-elias', bestaetigt: false
		});
		const stand = () => JSON.parse(JSON.stringify({ x: demo.minisExtras, v: demo.vertretungen }));
		const vorher = stand();
		const u = verabschieden('k-elias', w.beginn)!;
		const x = (id: string) => demo.minisExtras.find((y) => y.terminId === id)!;
		expect(x(offen.id).meldungen.some((m) => m.miniId === 'k-elias')).toBe(false);
		expect(x(fix.id).meldungen.some((m) => m.miniId === 'k-elias')).toBe(false);
		expect(x(fix.id).abgesprungen).toContain('k-elias');
		const vt = demo.vertretungen.find((y) => y.id === 'v-test')!;
		expect(vt.bestaetigt).toBe(false);
		expect(vt.uebernimmt).toBeUndefined();
		u();
		expect(stand()).toEqual(vorher);
	});
	it('Nachfragen: bleibt in der Liste, gedämpft; „Doch nicht“ schickt der Familie eine Glocke ohne Namen', () => {
		alsElias();
		abschiedMelden('k-elias', { ab: w.beginn });
		alsLeitung();
		const [a] = offeneAbschiede();
		expect(abschiedNachfragen(a.id)).not.toBeNull();
		expect(offeneAbschiede()[0]).toMatchObject({ stand: 'nachfragen' });
		expect(abschiedNachfragen(a.id)).toBeNull(); // schon nachgefragt
		const u = abschiedDochNicht(a.id);
		expect(offeneAbschiede()).toEqual([]);
		const glocke = demo.meldungen.find((m) => m.id === `minis-abschied:${a.id}:dochnicht`)!;
		expect(glocke.text).toBe('Der gemeldete Abschied bei den Minis gilt nicht. Die Minis-Verantwortlichen melden sich bei euch.');
		expect(glocke.text).not.toContain('Elias');
		expect(glocke.an).toEqual(kennungenFuerKind('k-elias'));
		alsElias();
		expect(meinAbschied('k-elias')).toBeUndefined(); // „doch nicht“ zeigt nichts mehr
		expect(darfAbschiedMelden('k-elias')).toBe(true);
		alsLeitung();
		u!();
		expect(demo.meldungen.some((m) => m.id === `minis-abschied:${a.id}:dochnicht`)).toBe(false);
		expect(offeneAbschiede()[0].stand).toBe('nachfragen');
	});
	it('Verabschieden durch die Leitung, Ehemalige, Kommt zurück ohne Plan-Einteilung', () => {
		alsLeitung();
		const u = verabschieden('k-elias', heute());
		expect(u).not.toBeNull();
		expect(istEhemalig('k-elias')).toBe(true);
		expect(ehemalige().map((m) => m.id)).toEqual(['k-elias']);
		expect(alleMinis().some((m) => m.id === 'k-elias')).toBe(false);
		expect(demo.minisAbschiede[0]).toMatchObject({ von: 'leitung', stand: 'bestaetigt' });
		const zurueck = kommtZurueck('k-elias');
		expect(istEhemalig('k-elias')).toBe(false);
		expect(demo.minisAbschiede[0].zurueckAm).toBeDefined(); // bleibt als Geschichte
		expect(demo.dienstwochen.find((x) => x.id === w.id)!.minis).not.toContain('k-elias');
		zurueck!();
		expect(istEhemalig('k-elias')).toBe(true);
		alsElias();
		expect(verabschieden('k-elias', heute())).toBeNull();
		expect(kommtZurueck('k-elias')).toBeNull();
	});
	it('Familie eines Ehemaligen: sieht Status und Dankesblatt, kann nichts mehr melden', () => {
		alsLeitung();
		verabschieden('k-elias', heute());
		alsElias();
		expect(istMeinKind('k-elias')).toBe(true);
		expect(meinAbschied('k-elias')).toMatchObject({ stand: 'bestaetigt' });
		expect(darfAbschiedMelden('k-elias')).toBe(false);
		expect(dankesblattDaten('k-elias')).toMatchObject({ name: 'Elias' });
		expect(dankesblattDaten('k-elias')!.dienste).toBeGreaterThanOrEqual(0);
		alsBerger();
		expect(dankesblattDaten('k-elias')).toBeNull(); // fremdes Kind
	});
	it('ohne bestätigten Abschied kein Dankesblatt', () => {
		alsLeitung();
		expect(dankesblattDaten('k-elias')).toBeNull();
	});
});
```

  `leitung.spec.ts`: `bitteErledigen([], [], [], [], [], [], [], [abschied])` mit `{ abschiedId: 'a1', miniId: 'k-elias', am: '2026-11-20T10:00', ab: '2026-12-06', nachfragen: false }` ergibt `[{ art: 'abschied', … }]`, `erledigenStart` ist `am`, `erledigenSchluessel` ist `abschied-a1`. Bei gleichem Beginn kommt `abschied` mit Rang 2 nach `wartet`.
- [ ] **Step 2:** FAIL.

- [ ] **Step 3: Zustand und `leitung.ts`.**
  - `minisAbschiede: [] as Abschied[]` mit Kommentar „P9f2b: gemeldete und bestätigte Abschiede; nie gelöscht, außer zurückgezogen vor der Bestätigung.“
  - In `leitung.ts`:
    - `AbschiedZuErledigen` laut Index.
    - `Erledigen` um `({ art: 'abschied' } & AbschiedZuErledigen)` ergänzen, `RANG.abschied = 2`.
    - Schlüssel `abschied-${e.abschiedId}`; `erledigenStart` liefert für `abschied` (wie für `gewand`) `e.am`.
    - Der 8. Parameter `abschied` wird wie `gewand` angehängt.

- [ ] **Step 4: `planZeitraeume`** (`einsaetzeAlle` steht seit T0g bereit).

```ts
// minisAktionen.svelte.ts
/** Zeiträume „kann nicht“ plus Abschiede ab ihrem Tag (P9f2b §3.3): für Vorschlag und Vertretung. */
export const planZeitraeume = (): Zeitraum[] => [...demo.zeitraeume, ...abschiedsZeitraeume(demo.minisMerkmale)];

```

  - `demo.zeitraeume` durch `planZeitraeume()` ersetzen, wo es um Verfügbarkeit geht:
    - `minisAktionen.svelte.ts` (Vertretungs-Vorschläge und „kann an dem Tag nicht“);
    - `minisAnwesenheit.svelte.ts`, `minisExtras.svelte.ts` (Vorschläge);
    - `minisPlanAktionen.svelte.ts` (`entwurfsWochen`, Vorschlag, Veröffentlichen-Prüfung);
    - `NeuerPlan.svelte` (`entwurfWochen`, `verhindert`).
  - Unverändert bleiben:
    - die Anzeige in `MinisPflegen.svelte` (eigene Zeiträume);
    - die Schleife `for (const zeitraum of demo.zeitraeume)` beim Veröffentlichen (Ersatz-Meldungen);
    - das Eintragen und Entfernen von Zeiträumen.
  - Vorher `grep -rn "demo.zeitraeume" src` laufen lassen und jede Stelle im Commit-Text nennen.

- [ ] **Step 5: `extrasNachAbschied` in `minisExtras.svelte.ts`.** Die Funktion nutzt das nicht exportierte `bestaetigungAufheben`.

```ts
/**
 * P9f2b §3.3: Extra-Folgen eines bestätigten Abschieds. Offene Meldungen ab
 * `ab` fallen weg, bestätigte werden zu „doch nicht“ (`abgesprungen`), damit
 * die Leitung in „Bitte erledigen“ Ersatz sucht. Nur aus minisAbschied gerufen.
 */
export function extrasNachAbschied(miniId: string, ab: string): Umkehr {
	const umkehren: (() => void)[] = [];
	for (const x of demo.minisExtras) {
		const t = demo.termine.find((y) => y.id === x.terminId);
		if (!t || t.start.slice(0, 10) < ab) continue;
		const offen = x.meldungen.findIndex((m) => m.miniId === miniId && meldungOffen(m));
		if (offen >= 0) {
			const weg = $state.snapshot(x.meldungen[offen]);
			x.meldungen.splice(offen, 1);
			meldungenEntfernen(glockeId(x.terminId, miniId));
			umkehren.push(() => {
				const y = demo.minisExtras.find((z) => z.terminId === t.id);
				if (y && !y.meldungen.some((m) => m.miniId === miniId)) y.meldungen.push(weg);
			});
		}
		const abgesprungenVorher = [...(x.abgesprungen ?? [])];
		const vorher = bestaetigungAufheben(x, miniId);
		if (vorher)
			umkehren.push(() => {
				const y = demo.minisExtras.find((z) => z.terminId === t.id);
				if (!y) return;
				y.meldungen.push(vorher);
				y.abgesprungen = abgesprungenVorher;
			});
	}
	return () => umkehren.reverse().forEach((f) => f());
}
```

  Die Feldnamen `glockeId` und `demo.termine` vor dem Schreiben im Code prüfen. Wo `bestaetigungAufheben` eine Glocke an die Leitung oder die Familie schickt, bleibt das so.

- [ ] **Step 6: `minisAbschied.svelte.ts`.** Kopf-Kommentar mit Rechten:
  - Familie meldet und zieht zurück, nur für ein eigenes **aktives** Kind.
  - Die Leitung entscheidet.
  - Den Grund sieht nur die Leitung.

```ts
const heute = () => jetztLokal().slice(0, 10);
const offen = (a: Abschied) => a.stand === 'offen' || a.stand === 'nachfragen';
const ohneGrund = ({ grund: _grund, ...rest }: Abschied): AbschiedSicht => rest;

/** Folgen anwenden (Bestätigen und Verabschieden): Merkmal, Wochen, Vertretungen, Extras. */
function folgenAnwenden(miniId: string, ab: string, von: Ausgeschieden['gemeldetVon']): Umkehr {
	const f = abschiedFolgenJetzt(miniId, ab)!;
	const merkmalVorher = $state.snapshot(demo.minisMerkmale[miniId] ?? {}) as MiniMerkmale;
	merkmaleSchreiben(miniId, { ...merkmalVorher, ausgeschieden: { am: ab, gemeldetVon: von } });
	const wochenVorher = f.wochen.map((id) => {
		const w = demo.dienstwochen.find((x) => x.id === id)!;
		const minis = [...w.minis];
		w.minis = w.minis.filter((m) => m !== miniId);
		return { id, minis };
	});
	const abmeldungen = demo.vertretungen.filter((v) => f.abmeldungen.includes(v.id)).map((v) => $state.snapshot(v));
	demo.vertretungen = demo.vertretungen.filter((v) => !f.abmeldungen.includes(v.id));
	const uebernahmen = demo.vertretungen
		.filter((v) => f.uebernahmen.includes(v.id))
		.map((v) => {
			const vorher = { id: v.id, uebernimmt: v.uebernimmt, bestaetigt: v.bestaetigt };
			delete v.uebernimmt;
			v.bestaetigt = false;
			return vorher;
		});
	const extras = extrasNachAbschied(miniId, ab);
	return () => {
		extras();
		for (const u of uebernahmen) {
			const v = demo.vertretungen.find((x) => x.id === u.id);
			if (v) Object.assign(v, { uebernimmt: u.uebernimmt, bestaetigt: u.bestaetigt });
		}
		demo.vertretungen.push(...abmeldungen);
		for (const w of wochenVorher) {
			const x = demo.dienstwochen.find((y) => y.id === w.id);
			if (x) x.minis = w.minis;
		}
		merkmaleSchreiben(miniId, merkmalVorher);
	};
}
```

  Die übrigen Funktionen:
  - `meinAbschied(kindId)`:
    - nur `istMeinKind`;
    - der neueste Abschied des Kindes mit `stand !== 'doch-nicht'` und ohne `zurueckAm`;
    - zurück kommt `ohneGrund(a)`.
  - `darfAbschiedMelden = istMeinMini(kindId) && !meinAbschied(kindId)`.
  - `abschiedMelden`:
    - Prüfung über `abschiedFehler(e, heute())`, `grund` getrimmt, leer wird `undefined`.
    - Neuer Eintrag `{ id: neueId('abschied'), miniId, ab, grund, von: 'familie', gemeldetAm: jetztLokal(), stand: 'offen' }`.
    - Die Umkehr entfernt ihn per ID.
  - `darfAbschiedZurueckziehen`: `istMeinKind` und ein offener Abschied mit `von === 'familie'`.
  - `abschiedZurueckziehen`: entfernt per Index, die Umkehr setzt an derselben Stelle wieder ein.
  - `offeneAbschiede()`: nur `darfPlanFuehren()`, `demo.minisAbschiede.filter(offen)` nach `gemeldetAm`.
  - `abschiedFolgenJetzt(kindId, ab)`: nur Leitung, `abschiedFolgen` mit `demo.dienstwochen`, `alleGottesdienste()`, `demo.vertretungen`, `demo.minisExtras`, den Extra-Terminen.
  - `abschiedBestaetigen(id)`:
    - nur Leitung und `offen(a)`.
    - `stand = 'bestaetigt'`, `entschiedenAm = jetztLokal()`, dann `folgenAnwenden(a.miniId, a.ab, a.von)`.
    - Glocke an die Familie, ohne Namen (User 20.11.): `{ id: `minis-abschied:${a.id}:bestaetigt`, art: 'minis', text: 'Der Abschied ist bestätigt. Danke fürs Ministrieren!', pfad: '/minis', an: kennungenFuerKind(a.miniId) }`. Die Umkehr nimmt sie mit `meldungenEntfernen` zurück.
    - Test dazu in `minisAbschied.spec.ts`: Nach `abschiedBestaetigen` gibt es die Glocke mit genau diesem Text, ohne „Elias“, an `kennungenFuerKind('k-elias')`; nach der Umkehr ist sie weg. Dasselbe für `verabschieden`.
    - Die Umkehr nimmt die Folgen zurück und setzt `stand` und `entschiedenAm` auf die vorherigen Werte.
    - **Ist `a.ab` schon vorbei** (Nachfragen dauerte länger): Die Folgen gelten ab `heute()`, nicht ab `a.ab`, damit keine vergangene Woche verändert wird. Das `ausgeschieden.am` ist dann `max(a.ab, heute())`. Dafür gibt es einen eigenen Test.
  - `abschiedNachfragen`:
    - nur bei `stand === 'offen'`;
    - `stand = 'nachfragen'`, `nachgefragtAm`;
    - Umkehr.
  - `abschiedDochNicht`:
    - bei `offen(a)`: `stand = 'doch-nicht'`, `entschiedenAm`.
    - Glocke `{ id: `minis-abschied:${a.id}:dochnicht`, art: 'minis', text: 'Der gemeldete Abschied bei den Minis gilt nicht. Die Minis-Verantwortlichen melden sich bei euch.', pfad: '/minis', an: kennungenFuerKind(a.miniId) }`.
    - Umkehr samt `meldungenEntfernen`.
  - `verabschieden(kindId, ab)`:
    - nur Leitung, Kind in `alleMinis()` (aktiv), `abschiedFehler({ ab }, heute())`, kein offener Abschied des Kindes und **kein gesetztes Merkmal `ausgeschieden`**. Sonst gäbe es bei einem bestätigten Abschied in der Zukunft einen zweiten Abschied mit doppelten Folgen.
    - Neuer Eintrag `von: 'leitung'`, `stand: 'bestaetigt'`, `entschiedenAm`.
    - `folgenAnwenden(kindId, ab, 'leitung')` und dieselbe Glocke „Der Abschied ist bestätigt. Danke fürs Ministrieren!“ (`minis-abschied:${id}:bestaetigt`).
    - Gibt es schon einen offenen Abschied der Familie, nimmt die Oberfläche stattdessen „Bestätigen“.
  - `kommtZurueck(kindId)`:
    - nur Leitung und `!!demo.minisMerkmale[kindId]?.ausgeschieden`, also auch bei einem bestätigten Abschied, dessen Tag noch kommt (Spez.-Beispiel „ab 1. März“). `istEhemalig` reicht hier nicht.
    - `merkmaleSchreiben` ohne `ausgeschieden`; beim letzten bestätigten Abschied `zurueckAm = jetztLokal()`.
    - Die Wochen werden nicht zurückgesetzt (Spez.).
    - Die Umkehr setzt Merkmal und `zurueckAm` zurück.
  - `ehemalige()`: nur Leitung, `alleMinisMitEhemaligen().filter((m) => istAusgeschieden(demo.minisMerkmale[m.id], heute()))`.
  - `istEhemalig(kindId) = istAusgeschieden(demo.minisMerkmale[kindId], heute())`.
  - `hoertAuf(kindId)` (Leitung oder eigenes Kind): gibt `ausgeschieden.am` zurück, wenn das Merkmal gesetzt ist und der Tag noch kommt. `MinisPflegen` zeigt damit in der aktiven Liste „Hört auf ab {tagMonat}“ (`MinisStatus ton="wartet"`) und im ⋯ „Kommt zurück“ statt „Verabschieden“.
  - Zusätzlicher Test in `minisAbschied.spec.ts`: Bestätigen mit `ab` in 2 Wochen. Dann steht Elias noch in `alleMinis()`, `hoertAuf('k-elias')` ist `ab`, `verabschieden('k-elias', heute())` ist `null` und `kommtZurueck('k-elias')` gelingt. Danach ist `hoertAuf` `undefined` und `planZeitraeume()` ohne Elias-Sperre.
  - `dankesblattDaten(kindId)`:
    - nur `istMeinKind` oder Leitung, und es gibt einen bestätigten Abschied ohne `zurueckAm` (sonst `null`).
    - `name` aus `alleMinisMitEhemaligen()`.
    - `dienste = einsaetzeAlle().get(kindId)?.da ?? 0`.
    - `erster` ist der früheste dieser Tage: Beginn der veröffentlichten Wochen mit dem Kind vor `ab`, Tag der Anwesenheiten mit dem Kind in `da`, Beginn der bestätigten Extra-Dienste des Kindes vor `ab`.
    - Ohne Dienste: Beginn der ersten veröffentlichten Woche überhaupt (erster Plan), sonst `undefined`.
    - `zeitraum = dankZeitraum({ erster, ab })`.
- [ ] **Step 7: Leitungsseite** (nur Daten, Oberfläche in Task 11): `routes/leitung/minis/+page.svelte` übergibt `bitteErledigen` als 8. Parameter die Liste aus `offeneAbschiede()`, abgebildet auf `AbschiedZuErledigen`. Dabei ist `am` gleich `nachgefragtAm ?? gemeldetAm` und `nachfragen` gleich `stand === 'nachfragen'`.
- [ ] **Step 8:** Tests von Step 2 → PASS, dazu `npx vitest run --maxWorkers=2 src/lib src/routes/leitung/minis` → grün.
- [ ] **Step 9: Commit** → „P9f2b Task 10: Abschied melden, bestätigen, nachfragen, verabschieden, zurückholen, mit Folgen und Umkehr“.

### Task 11: Oberfläche Abschied – Familie und Leitung

**Files:**
- Create: `src/lib/components/minis/AbschiedDialog.svelte`
- Modify:
  - `src/lib/components/minis/MeineMinis.svelte`
  - `src/lib/components/minis/MinisPflegen.svelte`, `minis-pflegen.svelte.spec.ts`
  - die „Bitte erledigen“-Liste in `routes/leitung/minis/+page.svelte` (bzw. ihre Komponente), `leitung-minis.svelte.spec.ts`
  - `src/routes/minis/+page.svelte`, `minis.svelte.spec.ts`
  - `src/lib/components/minis/p9f2b.svelte.spec.ts`

**Interfaces:**
- Consumes: `minisAbschied.svelte.ts` (Task 10); `abschiedFolgenText`, `abschiedTitel`, `abschiedFehler`, `ABSCHIED_GRUND_MAX` (Task 9).
- Produces:
  ```ts
  <AbschiedDialog offen={boolean} name={string} fuer={'familie' | 'leitung'} heute={string}
  	folgen={(ab: string) => string | null}   // Leitung: Folgen-Text zum gewählten Tag
  	onmelden={(e: { ab: string; grund?: string }) => boolean} onabbrechen={() => void} />
  // MeineMinis: neue Props abschied={(id: string) => AbschiedSicht | undefined},
  //   ehemalig={(id: string) => boolean}, darfMelden={(id: string) => boolean},
  //   onabschied, onzurueckziehen, verlaufPfad={(id: string) => string}, dankPfad={(id: string) => string}
  ```

- [ ] **Step 1: Failing Komponententests:**
  - **`AbschiedDialog` (`fuer="familie"`):**
    - Titel „Elias hört auf“, Feld „Ab wann?“ (`type="date"`, `min` = heute, vorbelegt heute).
    - Feld „Grund (freiwillig)“ mit Hinweis „Nur die Minis-Verantwortlichen sehen das.“ und Zähler `0/200`.
    - Knöpfe „Melden“ / „Abbrechen“. Ein Datum gestern zeigt „Das Datum darf nicht in der Vergangenheit liegen.“, `onmelden` wird nicht gerufen.
    - Gültig: `onmelden({ ab, grund })`. „Abbrechen“ ruft nur `onabbrechen`.
  - **`AbschiedDialog` (`fuer="leitung"`):** Titel „Elias verabschieden“, Knopf „Verabschieden“. Unter dem Datum steht live `folgen(ab)` (`aria-live="polite"`). Es gibt kein Grund-Feld, denn den Grund trägt nur die Familie ein.
  - **`MeineMinis`** (aus T0g; über `menue` und `status`):
    - Das ⋯-Menü „Weitere Aktionen: Elias“ bekommt für aktive Kinder „Hört auf“ (nach „Kann nicht eintragen“).
    - Mit `abschied` Stand `offen`: `MinisStatus ton="wartet"` „Abschied gemeldet · wartet auf Bestätigung“ und `ErfolgKnopf` „Zurückziehen“ (`ansage="Zurückgezogen"`).
    - Bestätigt mit `ab` in der Zukunft: „Hört auf ab 1. März“ (`ton="wartet"`).
    - Ehemalig: `MinisStatus ton="gut"` „Ehemalige*r Mini · danke!“ (die Spez. schreibt das so); im ⋯ „Dankesblatt drucken“ (Link), die Chips zeigen nur noch „Verlauf“ bzw. bis Task 14 „Vergangene Wochen“. Kein Gewand-Chip, kein „Kann nicht“, kein „Hört auf“.
  - **`MinisPflegen`:**
    - ⋯ bei Elias hat „Verabschieden“, das öffnet `AbschiedDialog fuer="leitung"`.
    - „Verabschieden“ im Dialog führt zur Meldung „Elias ist verabschiedet.“ mit Rückgängig. Elias steht danach unter „Ehemalige (1)“, eingeklappt (`aria-expanded="false"`).
    - Aufgeklappt hat Elias ⋯ mit „Kommt zurück“, „Verlauf“, „Dankesblatt drucken“.
    - „Kommt zurück“ öffnet `Bestaetigung` „Elias kommt zurück?“ mit dem Text „Elias ist wieder aktiver Mini. Die Einteilungen im Plan kommen nicht automatisch zurück.“. „Abbrechen“ ändert nichts.
  - **Leitung „Bitte erledigen“** (`leitung-minis.svelte.spec.ts`), Abschied über die Aktion angelegt:
    - Zeile „Elias hört auf (ab …)“ mit Grund, Knöpfe „Bestätigen“ und „Nachfragen“.
    - „Bestätigen“ öffnet `Bestaetigung` „Abschied bestätigen?“. Der Text kommt aus `abschiedFolgenText`, der Knopf heißt „Abschied bestätigen“. „Abbrechen“ lässt die Zeile stehen. Bestätigen zeigt „Abschied bestätigt.“ mit Rückgängig.
    - „Nachfragen“ (`ErfolgKnopf`, `ansage="Vermerkt"`): Die Zeile zeigt „Nachfragen · Elias hört auf …“ mit der Klasse `gedaempft` und die Knöpfe „Bestätigen“ und „Doch nicht“.
    - „Doch nicht“ öffnet `Bestaetigung` „Abschied gilt nicht?“ mit dem Text „Elias bleibt Mini. Die Familie bekommt eine Nachricht.“ und dem Knopf „Doch nicht“.
    - Ohne Abschiede bleibt „Heute (2)“ (Startzahl).
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Umsetzung.**
  - **`AbschiedDialog`** baut auf `Bestaetigung` auf:
    - `pruefen` über `abschiedFehler`, Fehler mit `role="alert"`.
    - Das Grund-Feld ist eine `textarea` mit `maxlength={ABSCHIED_GRUND_MAX}`.
  - **`MeineMinis`:**
    - Menü-Einträge über `menue(m)`, die Status-Zeile über das Snippet `status` der Kinderzeile (T0g); keine eigene Karte.
    - `onabschied(id, e)` ruft `abschiedMelden`, dann `melden('Abschied gemeldet.', { rueckgaengig })`.
    - Zurückziehen: Meldung „Zurückgezogen.“ mit Rückgängig.
    - `/minis` reicht Pfade und Funktionen durch. Die Liste der Kinder kommt aus `meineMiniIds().filter(istMeinKind)`, also mit Ehemaligen.
  - **`MinisPflegen`:**
    - Eintrag „Verabschieden“ im ⋯-Menü der aktiven Zeile.
    - Darunter `Zeile` „Ehemalige (n)“ zum Aufklappen, darin `ehemalige()` mit ⋯ („Kommt zurück“, „Verlauf“, „Dankesblatt drucken“).
    - Die Verlauf-Links kommen in Task 14 dazu. Hier stehen nur die Pfade `/leitung/minis/verlauf/{id}` und `/minis/danke/{id}`.
  - **`AbschiedDialog`** hat `groesse="mittel"`, `icon="user"`; „Abschied bestätigen?“, „Abschied gilt nicht?“ und „… kommt zurück?“ bleiben `klein`. Alle in `src/routes/minis-dialoge.e2e.ts` aufnehmen.
  - **„Bitte erledigen“:**
    - Neuer Zweig für `art === 'abschied'` als `ErledigenZeile` (T0c) mit `datum` aus `am`, `gedaempft` bei `nachfragen`.
    - Der Grund steht in einer zweiten Zeile, klein, für die Leitung.
    - `nachfragen` gibt der Zeile die Klasse `gedaempft` (Tokens, kein `opacity` unter 0.6 für Text, Kontrast prüfen).
    - Die Meldungen: „Abschied bestätigt.“, „Nachfragen vermerkt.“, „Abschied gilt nicht.“
- [ ] **Step 4:** `npx vitest run --maxWorkers=2 src/lib/components/minis src/routes/minis src/routes/leitung/minis` → PASS.
- [ ] **Step 5: Commit** → „P9f2b Task 11: Abschied melden, bestätigen, nachfragen und verabschieden in der Oberfläche, Ehemalige“.

### Task 12: Dankesblatt (Druckroute) und E2E Abschied

**Files:**
- Create:
  - `src/lib/components/minis/DankesBlatt.svelte`
  - `src/routes/minis/danke/[kind]/+page.svelte`, `src/routes/minis/danke/[kind]/+page.ts`
- Modify: `src/lib/components/minis/p9f2b.svelte.spec.ts`, `src/routes/minis-p9f2b.e2e.ts`, gegebenenfalls `src/lib/bilder.spec.ts` (Logo-Verwendung), falls dieser Test erlaubte Bilder je Datei prüft.

**Interfaces:**
- Consumes: `dankesblattDaten`, `DankesblattDaten` (Task 10); `startKinder` (für `entries`).
- Produces: `<DankesBlatt daten={DankesblattDaten} />`; Route `/minis/danke/[kind]`.

- [ ] **Step 1: Failing Komponententest:**
  - `DankesBlatt` mit `{ name: 'Elias', zeitraum: 'September 2022 – Februar 2026', dienste: 47 }` zeigt:
    - das Logo (`img` mit `alt` „Jungschar-Zeichen“);
    - `h1` „Danke, Elias!“, „September 2022 – Februar 2026“, „47 Dienste“;
    - den Dankestext;
    - Linien mit den Beschriftungen „Datum“ und „Unterschrift“.
  - Mit `dienste: 1`: „1 Dienst“.
  - Die Wurzel hat die Klasse `dankesblatt`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Umsetzung.**
  - **`+page.ts`** wie in `src/routes/mehr/kinder/[kind]/+page.ts`: `prerender = true`, `entries` aus `startKinder` gefiltert auf die Gruppe `minis`, `load` gibt `{ kindId: params.kind }`.
  - **`+page.svelte`:**
    - `const daten = $derived(dankesblattDaten(data.kindId))`.
    - Ohne Daten: `InfoBox` „Das Dankesblatt gibt es erst nach einem bestätigten Abschied.“ bzw. für fremde Kinder dieselbe neutrale Meldung. Ob ein fremdes Kind existiert, wird nicht verraten.
    - Darüber eine Leiste (nicht gedruckt) mit „Zurück“ und `Knopf` „Drucken / als PDF speichern“ (`window.print()`).
  - **`DankesBlatt.svelte`:**
    - Logo `#lib/assets/jungschar-zeichen.png`, `h1` „Danke, {name}!“, Zeitraum.
    - „{dienste} Dienst(e)“ groß.
    - Text: „Danke für deinen Dienst als Mini. Du hast unsere Gottesdienste mitgetragen, und wir freuen uns, wenn wir uns weiter sehen.“
    - Zwei Linien „Datum“ und „Unterschrift“.
    - Schlicht, Serifenlos, Farben aus Tokens.
  - **Druck:**
    - `@page { size: A4; margin: 20mm; }`.
    - `@media print` blendet wie in `PlanDruck.svelte` alles außer `.dankesblatt` aus: Kopf, Navigation, Fußzeilen-Szene, Leiste.
    - Ohne `transform`. Am Bildschirm ist die Seite als A4-Blatt mittig zentriert, auf dem Handy volle Breite.
- [ ] **Step 4: E2E** in `minis-p9f2b.e2e.ts`, Test „Abschied: Familie meldet, Leitung bestätigt, fehlt im Plan, Dankesblatt (P9f2b)“:
  1. `direktAls(page, 'mitglied', '/minis')`, also Elias, eigenes Konto.
  2. ⋯ „Weitere Aktionen: Elias“, „Hört auf“. Das Datum bleibt heute, Grund „Schule“, „Melden“. Sichtbar: „Abschied gemeldet · wartet auf Bestätigung“.
  3. `alsMarkusZumPlan(page)`, Reiter „Heute“: Zeile „Elias hört auf“ mit „Schule“.
  4. „Bestätigen“: Der Dialog zeigt den Folgen-Text (`/Elias ist (noch in \d+ Dienstwoche|in keiner Dienstwoche)/`). „Abschied bestätigen“, dann die Meldung „Abschied bestätigt.“.
  5. Reiter „Plan“: Wochen mit Beginn **nach** heute nennen Elias nicht mehr. Die laufende Woche hat vor heute begonnen und behält ihn absichtlich. Locator auf die Wochenzeilen wie in `minis-extras.e2e.ts`, `not.toContainText('Elias')` je Zeile mit späterem Beginn.
  6. Reiter „Minis“: „Ehemalige (1)“ aufklappen, Elias ⋯ „Dankesblatt drucken“. Die Seite zeigt `h1` „Danke, Elias!“ und `/\d+ Dienste?/`. Navigation per Link-Klick, kein `goto`.
  7. Druckansicht: `page.emulateMedia({ media: 'print' })`. Die Leiste „Drucken / als PDF speichern“ ist unsichtbar, `.dankesblatt` sichtbar.
  - Ausführen: `npx playwright test src/routes/minis-p9f2b.e2e.ts` → grün (handy, pc).
- [ ] **Step 5:** `npx vitest run --maxWorkers=2 src/lib/components/minis src/lib/bilder.spec.ts src/lib/icons.spec.ts` → PASS.
- [ ] **Step 6: Commit** → „P9f2b Task 12: Dankesblatt mit A4-Druck, E2E Abschied“.

**Block-Review 3** (Task 9–12):
- Aktive gegenüber allen Minis: jede Aufrufstelle begründet.
- `istMeinMini` gegenüber `istMeinKind`.
- Den Grund sieht nie die Familie (auch nicht in `meinAbschied`, in Glocken oder im Verlauf).
- Folgen und Umkehr vollständig (Wochen, Abmeldungen, Übernahmen, Extras offen/fest).
- Abschied in der Vergangenheit setzt nur ab heute.
- `planZeitraeume` an allen Verfügbarkeits-Stellen.
- Startzahlen unverändert.
- Dankesblatt: nur eigenes Kind oder Leitung, A4-Druck ohne Seitenrahmen.
- Glocken „Doch nicht“ und „bestätigt“ ohne Namen.
- Hört auf/Dankesblatt im ⋯ von „Meine Minis“, Abschied in „Bitte erledigen“ als `ErledigenZeile`, neue Dialoge in `minis-dialoge.e2e.ts`.

---

## Block 4 – Verlauf je Mini (Spez. §4)

### Task 13: Verlauf als reine Funktion, Merkmal-Verlauf, Rechte

**Files:**
- Create:
  - `src/lib/minis/status.ts`
  - `src/lib/minis/verlauf.ts`, `src/lib/minis/verlauf.spec.ts`
  - `src/lib/demo/minisVerlauf.svelte.ts`, `src/lib/demo/minisVerlauf.spec.ts`
- Modify:
  - `src/lib/components/minis/MinisStatus.svelte` (Typ aus `status.ts` importieren statt lokal)
  - `src/lib/demo/zustand.svelte.ts` (`minisMerkmalVerlauf`)
  - `src/lib/demo/minisPlanAktionen.svelte.ts` (`merkmalSetzen` hält fest) und `.spec.ts`

**Interfaces:**
- Consumes: `einsaetze` mit `seit` und `eingeteiltBei` (`gerechtigkeit.ts`, Task 9); `Abschied`, `monatJahr` (Task 9); `GewandAenderung` (Task 1); `tagPunkt` (Task 5); `MinisAnwesenheit`, `Dienstwoche`, `PlanGottesdienst`, `Vertretung`, `ExtraDienst`, `ExtraTermin`, `ProbenAntwort`, `ProbeArt`, `wochenEnde`.
- Produces: `status.ts`, `verlauf.ts`, `minisVerlauf.svelte.ts` laut Interface-Index; `minisMerkmalVerlauf`.

- [ ] **Step 1: `status.ts`.** `export type StatusTon = 'wartet' | 'gesucht' | 'fehlt' | 'gut' | 'alle' | 'abgesagt';`. `MinisStatus.svelte` importiert ihn (`import type { StatusTon } from '#lib/minis/status'`). So prüft TypeScript die Töne im Verlauf.

- [ ] **Step 2: Failing tests** `src/lib/minis/verlauf.spec.ts`. Erfundene Daten, `jetzt` ist der 10.3.2026.

```ts
import { describe, expect, it } from 'vitest';
import {
	schuljahre,
	schuljahrVon,
	verlauf,
	verlaufFiltern,
	verlaufSumme,
	verlaufSummeText,
	type VerlaufDaten
} from './verlauf';

const g = (id: string, start: string, titel = 'Sonntagsmesse') => ({ id, start, titel, ort: 'Pfarrkirche' });
const daten: VerlaufDaten = {
	jetzt: '2026-03-10T12:00',
	wochen: [
		{ id: 'dw-0', beginn: '2023-10-01', minis: ['k-elias'], veroeffentlicht: true }, // älter als 12 Monate
		{ id: 'dw-1', beginn: '2025-09-14', minis: ['k-elias'], veroeffentlicht: true },
		{ id: 'dw-2', beginn: '2026-03-01', minis: ['k-elias', 'k-mia'], veroeffentlicht: true },
		{ id: 'dw-3', beginn: '2026-03-15', minis: ['k-mia'], veroeffentlicht: true },
		{ id: 'dw-4', beginn: '2026-03-22', minis: ['k-elias'], veroeffentlicht: false }
	],
	gottesdienste: [
		g('g-0', '2023-10-01T09:30'),
		g('g-1', '2025-09-14T09:30'),
		g('g-2', '2026-03-01T09:30'),
		g('g-2b', '2026-03-04T19:00', 'Abendmesse'),
		g('g-3', '2026-03-15T09:30')
	],
	vertretungen: [
		{ id: 'v-1', dienstwocheId: 'dw-3', gottesdienstId: 'g-3', von: 'k-mia', uebernimmt: 'k-elias', bestaetigt: true },
		{ id: 'v-2', dienstwocheId: 'dw-2', gottesdienstId: 'g-2b', von: 'k-elias', uebernimmt: 'k-mia', bestaetigt: true }
	],
	anwesenheiten: [
		{ gottesdienstId: 'g-1', dienstwocheId: 'dw-1', da: ['k-elias'], erfasstVon: 'leitung', erfasstAm: '2025-09-14T12:00' },
		{ gottesdienstId: 'g-2', dienstwocheId: 'dw-2', da: ['k-mia'], erfasstVon: 'obermini', erfasstAm: '2026-03-01T12:00' }
	],
	extras: [
		{ terminId: 'x-1', art: 'sonstiges', gesucht: 4, notiz: 'GEHEIME NOTIZ', meldungen: [{ miniId: 'k-elias', bestaetigt: true }] },
		{ terminId: 'x-2', art: 'hochzeit', gesucht: 2, meldungen: [{ miniId: 'k-elias', bestaetigt: false, abgelehnt: true }] },
		{ terminId: 'x-3', art: 'begraebnis', gesucht: 2, meldungen: [], abgesprungen: ['k-elias'] }
	],
	extraTermine: [
		{ id: 'x-1', start: '2026-02-01T10:00', titel: 'Ratschen', ort: 'Kirche' },
		{ id: 'x-2', start: '2026-01-25T10:00', titel: 'Hochzeit', ort: 'Wallfahrtskirche' },
		{ id: 'x-3', start: '2026-01-18T10:00', titel: 'Begräbnis', ort: 'Friedhof' }
	],
	abgesagt: [],
	proben: [{ id: 'p-1', start: '2026-02-20T17:00', titel: 'Probe für Ostern', ort: 'Pfarrsaal', art: 'probe' }],
	probenAntworten: [{ terminId: 'p-1', miniId: 'k-elias', kommt: true }],
	gewandVerlauf: [{ miniId: 'k-elias', am: '2026-01-10T10:00', groesse: 145 }],
	merkmalVerlauf: [
		{ miniId: 'k-elias', am: '2025-08-20T10:00', art: 'inVorbereitung', wert: false },
		{ miniId: 'k-elias', am: '2026-02-01T09:00', art: 'obermini', wert: true }
	],
	abschiede: [
		{ id: 'a1', miniId: 'k-elias', ab: '2026-04-01', grund: 'GEHEIMER GRUND', von: 'familie',
			gemeldetAm: '2026-03-05T18:00', stand: 'bestaetigt', entschiedenAm: '2026-03-06T08:00' }
	]
};

describe('Verlauf je Mini (P9f2b §4)', () => {
	it('Schuljahr beginnt im September', () => {
		expect(schuljahrVon('2026-09-01')).toBe('2026/27');
		expect(schuljahrVon('2026-08-31')).toBe('2025/26');
		expect(schuljahrVon('2000-01-05T10:00')).toBe('1999/00');
	});
	it('alle Arten, neueste zuerst, nur Elias, ohne Entwurf, ohne 12-Monats-Grenze', () => {
		const v = verlauf('k-elias', daten);
		expect(v.map((e) => e.id)).toEqual([
			'vertretung-v-1',
			'abschied-a1-bestaetigt',
			'abschied-a1-gemeldet',
			'vertretung-v-2',
			'woche-dw-2',
			'probe-p-1',
			'extra-x-1',
			'merkmal-k-elias-2026-02-01T09:00',
			'extra-x-2',
			'extra-x-3',
			'gewand-k-elias-2026-01-10T10:00',
			'woche-dw-1',
			'merkmal-k-elias-2025-08-20T10:00',
			'woche-dw-0'
		]);
	});
	it('Texte und Töne je Art', () => {
		const v = Object.fromEntries(verlauf('k-elias', daten).map((e) => [e.id, e]));
		expect(v['woche-dw-2']).toMatchObject({ art: 'dienstwoche', titel: 'Dienstwoche 1.3.–7.3.', status: 'eingeteilt', ton: 'alle' });
		expect(v['woche-dw-2'].teile).toEqual([
			{ titel: 'Sonntagsmesse, 1.3.', status: 'nicht da', ton: 'fehlt' },
			{ titel: 'Abendmesse, 4.3.', status: 'abgemeldet', ton: 'abgesagt' } // Ersatz bestätigt, kein Rot
		]);
		expect(v['woche-dw-1'].teile).toEqual([{ titel: 'Sonntagsmesse, 14.9.', status: 'da', ton: 'gut' }]);
		expect(v['vertretung-v-2']).toMatchObject({ titel: 'Abgemeldet: Abendmesse', status: 'Ersatz bestätigt', ton: 'gut' });
		expect(v['vertretung-v-1']).toMatchObject({ art: 'vertretung', titel: 'Übernommen: Sonntagsmesse', ort: 'Pfarrkirche', status: 'bestätigt', ton: 'gut' });
		expect(v['extra-x-1']).toMatchObject({ art: 'extra', titel: 'Ratschen', ort: 'Kirche', status: 'dabei', ton: 'gut' });
		expect(v['extra-x-2']).toMatchObject({ status: 'nicht nötig', ton: 'abgesagt' });
		expect(v['extra-x-3']).toMatchObject({ status: 'doch nicht', ton: 'fehlt' });
		expect(v['probe-p-1']).toMatchObject({ art: 'probe', titel: 'Probe für Ostern', ort: 'Pfarrsaal', status: 'kommt', ton: 'gut' });
		expect(v['gewand-k-elias-2026-01-10T10:00']).toMatchObject({ art: 'meilenstein', titel: 'Gewandgröße 145', status: 'geändert', ton: 'alle' });
		expect(v['merkmal-k-elias-2025-08-20T10:00']).toMatchObject({ titel: 'Aufnahme als Mini', ton: 'gut' });
		expect(v['merkmal-k-elias-2026-02-01T09:00']).toMatchObject({ titel: 'Obermini', status: 'ab jetzt' });
		expect(v['abschied-a1-gemeldet']).toMatchObject({ titel: 'Abschied gemeldet', status: 'von der Familie', ton: 'wartet' });
		expect(v['abschied-a1-bestaetigt']).toMatchObject({ titel: 'Abschied bestätigt (ab 1. April)', status: 'bestätigt', ton: 'gut' });
	});
	it('weder Grund noch Notiz, keine fremden Namen', () => {
		const text = JSON.stringify(verlauf('k-elias', daten));
		expect(text).not.toContain('GEHEIM');
		expect(text).not.toContain('k-mia');
	});
	it('Zusammenfassung', () => {
		const s = verlaufSumme('k-elias', daten);
		// Dienste wie `einsaetze` ohne Grenze: g-0 (eingeteilt, nicht erfasst), g-1 (da); g-2 nicht da; g-2b abgemeldet (v-2); g-3 in der Zukunft
		expect(s).toEqual({ seit: '2023-10-01', dienste: 2, extras: 1 });
		expect(verlaufSummeText(s)).toBe('Mini seit Oktober 2023 · 2 Dienste · 1 Extra-Dienst');
		expect(verlaufSummeText({ dienste: 1, extras: 0 })).toBe('1 Dienst · 0 Extra-Dienste');
	});
	it('Filter nach Art, Schuljahr und Suche (Titel, Ort)', () => {
		const v = verlauf('k-elias', daten);
		expect(schuljahre(v)).toEqual(['2025/26', '2024/25', '2023/24']);
		expect(verlaufFiltern(v, { arten: ['extra'], schuljahr: null, suche: '' })).toHaveLength(3);
		expect(verlaufFiltern(v, { arten: [], schuljahr: '2024/25', suche: '' }).map((e) => e.id)).toEqual([
			'merkmal-k-elias-2025-08-20T10:00'
		]);
		expect(verlaufFiltern(v, { arten: [], schuljahr: null, suche: '  PFARRSAAL ' }).map((e) => e.id)).toEqual(['probe-p-1']);
		expect(verlaufFiltern(v, { arten: ['extra', 'probe'], schuljahr: '2025/26', suche: 'kirche' }).map((e) => e.id)).toEqual([
			'extra-x-1',
			'extra-x-2'
		]);
		expect(verlaufFiltern(v, { arten: [], schuljahr: null, suche: 'zzz' })).toEqual([]);
	});
});
```

  `seit` ist der früheste Tag aus Aufnahme (`inVorbereitung` → false) und erster eingeteilter veröffentlichter Woche. Hier ist das die Woche vom 1.10.2023, sie liegt vor der Aufnahme 2025, denn die Testdaten sind absichtlich gemischt. Liefert `einsaetze` für `dienste` einen anderen Wert, zuerst `einsaetze` mit denselben Daten nachrechnen. Den Testwert nur mit Begründung im Commit ändern.

- [ ] **Step 3: Failing tests** `minisPlanAktionen.spec.ts` und `minisVerlauf.spec.ts`:
  - **`merkmalSetzen`** (`minisPlanAktionen.spec.ts`):
    - `merkmalSetzen('k-jonas', 'obermini', true)` legt `{ miniId: 'k-jonas', am: jetztLokal(), art: 'obermini', wert: true }` in `demo.minisMerkmalVerlauf` ab.
    - Die Umkehr entfernt genau diesen Eintrag (nach Feldern, nicht nach Objekt).
  - **`minisVerlauf.spec.ts`:**
    - Die Leitung sieht `verlaufJetzt('k-elias')` mit `name: 'Elias'` und `ehemalig: false`.
    - Elias selbst sieht seinen Verlauf, Familie Berger bekommt `null`, auch für ehemalige fremde Kinder.
    - Nach `verabschieden` sieht Elias weiter seinen Verlauf mit `ehemalig: true`, und der Grund steht nirgends drin.
    - `verlaufJetzt('k-gibtsnicht')` ist `null`.
- [ ] **Step 4:** `npx vitest run --maxWorkers=2 src/lib/minis/verlauf.spec.ts src/lib/demo/minisVerlauf.spec.ts src/lib/demo/minisPlanAktionen.spec.ts` → FAIL.

- [ ] **Step 5: Implementierung** `src/lib/minis/verlauf.ts`. Kopf-Kommentar:
  - Der Verlauf leitet alles ab und speichert nichts.
  - Keine 12-Monats-Grenze.
  - Ohne Grund, Notiz, Anhang und ohne Namen anderer Kinder.

```ts
export const VERLAUF_ARTEN = [
	{ id: 'dienstwoche', wort: 'Dienste' },
	{ id: 'vertretung', wort: 'Vertretungen' },
	{ id: 'extra', wort: 'Extra-Dienste' },
	{ id: 'probe', wort: 'Proben' },
	{ id: 'meilenstein', wort: 'Meilensteine' }
] as const satisfies readonly { id: VerlaufArt; wort: string }[];

export function schuljahrVon(tag: string): string {
	const jahr = Number(tag.slice(0, 4));
	const start = Number(tag.slice(5, 7)) >= 9 ? jahr : jahr - 1;
	return `${start}/${String((start + 1) % 100).padStart(2, '0')}`;
}

export function verlauf(miniId: string, d: VerlaufDaten): VerlaufEintrag[] {
	const liste: Omit<VerlaufEintrag, 'schuljahr'>[] = [];
	const gd = (id: string) => d.gottesdienste.find((x) => x.id === id);
	const tag = (iso: string) => iso.slice(0, 10);
	for (const w of d.wochen) {
		if (!w.veroeffentlicht || !(w.alle || w.minis.includes(miniId))) continue;
		const ende = wochenEnde(w.beginn);
		const teile = d.gottesdienste
			.filter((x) => tag(x.start) >= w.beginn && tag(x.start) <= ende)
			.sort((a, b) => a.start.localeCompare(b.start))
			.map((x): VerlaufTeil => {
				const erfasst = d.anwesenheiten.find((a) => a.gottesdienstId === x.id);
				const titel = `${x.titel}, ${tagPunkt(tag(x.start))}`;
				if (erfasst?.da.includes(miniId)) return { titel, status: 'da', ton: 'gut' };
				// Wie `einsaetze`: bestätigte Vertretungen zählen (`eingeteiltBei`), Wochen für alle nicht.
				if (!w.alle && !eingeteiltBei(w, x.id, d.vertretungen).includes(miniId))
					return { titel, status: 'abgemeldet', ton: 'abgesagt' };
				if (!erfasst) return { titel, status: 'offen', ton: 'wartet' };
				return { titel, status: 'nicht da', ton: 'fehlt' };
			});
		liste.push({
			id: `woche-${w.id}`, art: 'dienstwoche', am: w.beginn,
			titel: `${w.alle ? 'Woche für alle' : 'Dienstwoche'} ${tagPunkt(w.beginn)}–${tagPunkt(ende)}`,
			status: 'eingeteilt', ton: 'alle', teile
		});
	}
	/* vertretung: von === miniId → „Abgemeldet: {titel}“ mit Status
	 *   bestaetigt ? 'Ersatz bestätigt'/'gut' : uebernimmt ? 'Ersatz gefunden'/'wartet' : 'braucht Ersatz'/'gesucht';
	 *   uebernimmt === miniId → „Übernommen: {titel}“, bestaetigt ? 'bestätigt'/'gut' : 'wartet auf Bestätigung'/'wartet'.
	 *   am = Gottesdienst-Beginn, ort = Gottesdienst-Ort; ohne Gottesdienst kein Eintrag.
	 * extra: Termin vorhanden und (Meldung des Kindes oder abgesprungen enthält es);
	 *   abgesagt (d.abgesagt) → 'abgesagt'/'abgesagt'; abgesprungen → 'doch nicht'/'fehlt';
	 *   bestaetigt → 'dabei'/'gut'; abgelehnt → 'nicht nötig'/'abgesagt'; sonst 'gemeldet'/'wartet'.
	 *   titel = Termin-Titel, ort = Termin-Ort; nie notiz/anhang.
	 * probe: Antwort des Kindes → 'kommt'/'gut' bzw. 'kommt nicht'/'fehlt'; abgesagt → 'abgesagt'/'abgesagt'.
	 * meilenstein:
	 *   gewand → `Gewandgröße ${groesse}`, 'geändert'/'alle', id `gewand-${miniId}-${am}`;
	 *   merkmal: inVorbereitung false → 'Aufnahme als Mini'/'aufgenommen'/'gut', true → 'In Vorbereitung'/'ab jetzt'/'wartet',
	 *            obermini true → 'Obermini'/'ab jetzt'/'gut', false → 'Kein Obermini mehr'/'geändert'/'alle';
	 *            id `merkmal-${miniId}-${am}`;
	 *   abschied: `-gemeldet` (gemeldetAm, 'Abschied gemeldet', von === 'familie' ? 'von der Familie' : 'von der Leitung', 'wartet'),
	 *             `-bestaetigt` (entschiedenAm, `Abschied bestätigt (ab ${tagMonat(ab)})`, 'bestätigt', 'gut'),
	 *             `-dochnicht` (entschiedenAm, 'Abschied gilt nicht', 'zurückgenommen', 'abgesagt'),
	 *             `-zurueck` (zurueckAm, 'Kommt zurück', 'wieder dabei', 'gut'). Bei von === 'leitung' kein `-gemeldet`. */
	return liste
		.map((e) => ({ ...e, schuljahr: schuljahrVon(e.am) }))
		.sort((a, b) => b.am.localeCompare(a.am) || a.id.localeCompare(b.id));
}
```

  Die übrigen Funktionen:
  - `tagMonat(ab)` ('1. April') kommt aus `abschied.ts` (Task 9, auch von `abschiedTitel` genutzt).
  - **`verlaufSumme`:**
    - `dienste = einsaetze({ wochen, gottesdienste, vertretungen, anwesenheiten, jetzt, seit: '0000-01-01' }).get(miniId)?.da ?? 0`, ohne `extraDienste`.
    - `extras`: bestätigte, nicht abgesagte Extra-Dienste, deren Beginn vorbei ist.
    - `seit`: das früheste aus der Aufnahme (`merkmalVerlauf` inVorbereitung → false) und dem Beginn der ersten veröffentlichten Woche mit dem Kind.
  - **`verlaufSummeText`:** Teile mit `' · '` verbinden, „Mini seit {monatJahr(seit)}“ nur mit `seit`. „{n} Dienst(e)“, „{n} Extra-Dienst(e)“; 0 ist Mehrzahl.
  - **`verlaufFiltern`:** `arten` leer heißt alle; `schuljahr` null heißt alle; `suche` getrimmt, klein, in `titel` oder `ort` (oder in einem `teile[].titel`).
  - **`schuljahre`:** einmalig, absteigend.

- [ ] **Step 6: Zustand, Aktionen, Rechte.**
  - `minisMerkmalVerlauf: [] as MerkmalAenderung[]`.
  - `merkmalSetzen` hängt nach `merkmaleSchreiben` `{ miniId: kindId, am: jetztLokal(), art: merkmal, wert }` an. Die Umkehr entfernt den letzten Eintrag mit denselben Feldern (`findLastIndex`).
  - **`minisVerlauf.svelte.ts`:**
    - `darfVerlaufSehen(id) = darfPlanFuehren() || istMeinKind(id)`.
    - `verlaufJetzt(id)`:
      - Das Kind muss in `alleMinisMitEhemaligen()` stehen, sonst `null`.
      - `VerlaufDaten` aus dem Zustand: `demo.dienstwochen`, `alleGottesdienste()`, `demo.vertretungen`, `demo.minisAnwesenheit`, `demo.minisExtras`.
      - `extraTermine`: `demo.termine.filter((t) => t.extra)` mit `{ id, start, titel, ort }`.
      - `demo.abgesagt`.
      - `proben`: `demo.termine.filter((t) => t.probe)` mit `art: t.probe!`.
      - `demo.minisProbenAntworten`, `demo.minisGewandVerlauf`, `demo.minisMerkmalVerlauf`, `demo.minisAbschiede`.
      - Zurück kommt `{ name, eintraege: verlauf(...), summe: verlaufSumme(...), ehemalig: istEhemalig(id) }`.
- [ ] **Step 7:** Tests von Step 4 → PASS, `npx vitest run --maxWorkers=2 src/lib` → grün.
- [ ] **Step 8: Commit** → „P9f2b Task 13: Verlauf je Mini als reine Funktion, Merkmal-Verlauf, Rechte“.

### Task 14: Verlauf-Ansicht, Seiten für Familie und Leitung, Druck, E2E Verlauf

**Files:**
- Create:
  - `src/lib/components/minis/MiniVerlauf.svelte`
  - `src/routes/minis/verlauf/[kind]/+page.svelte`, `+page.ts`
  - `src/routes/leitung/minis/verlauf/[kind]/+page.svelte`, `+page.ts`
- Modify:
  - `src/lib/components/minis/MeineMinis.svelte`, `src/lib/components/minis/MinisPflegen.svelte`
  - `src/lib/components/minis/p9f2b.svelte.spec.ts`, `minis-pflegen.svelte.spec.ts`
  - `src/routes/minis-p9f2b.e2e.ts`

**Interfaces:**
- Consumes: `verlaufJetzt`, `darfVerlaufSehen` (Task 13); `VERLAUF_ARTEN`, `verlaufFiltern`, `schuljahre`, `verlaufSummeText` (Task 13).
- Produces: `<MiniVerlauf name={string} eintraege={VerlaufEintrag[]} summe={VerlaufSumme} ehemalig={boolean} />`; Routen `/minis/verlauf/[kind]` und `/leitung/minis/verlauf/[kind]`.

- [ ] **Step 1: Failing Komponententests** (`p9f2b.svelte.spec.ts`), mit den Einträgen aus `verlauf('k-elias', daten)` (Testdaten aus Task 13 in eine gemeinsame Datei `src/lib/minis/verlauf.testdaten.ts` auslagern):
  - **Kopf und Zeilen:**
    - `h1` „Verlauf von Elias“, die Zusammenfassung „Mini seit Oktober 2023 · 2 Dienste · 1 Extra-Dienst“.
    - Mit `ehemalig` steht dazu `MinisStatus` „Ehemalige*r Mini“.
    - 14 Zeilen (`listitem`). Jede Zeile hat eine Datumsmarke, ein Art-Icon, den Titel und das Status-Wort, Ort falls vorhanden.
    - Die Wochen-Zeile zeigt die Teile („Sonntagsmesse, 1.3.“ mit „nicht da“).
  - **Filter:**
    - Chips „Alle“, „Dienste“, „Vertretungen“, „Extra-Dienste“, „Proben“, „Meilensteine“. „Extra-Dienste“ lässt 3 Zeilen übrig.
    - Die Auswahl „Schuljahr“ hat die Optionen „Alle Schuljahre“, „2025/26“, „2024/25“, „2023/24“.
    - Das Suchfeld „Suchen (Titel oder Ort)“: „pfarrsaal“ ergibt 1 Zeile. „zzz“ ergibt `Leer` „Keine Einträge für diese Auswahl.“ und den Knopf „Filter zurücksetzen“, der wieder 14 Zeilen zeigt.
  - **Druck:** Der Knopf „Drucken / als PDF speichern“ ruft `window.print` (mit `vi.spyOn(window, 'print').mockImplementation(() => {})`).
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: `MiniVerlauf.svelte`:**
  - **Filter-Zustand:** `art` (`'alle' | VerlaufArt`), `schuljahr` (`'' | string`), `suche`, als `$state`; `const sichtbar = $derived(verlaufFiltern(eintraege, { arten: art === 'alle' ? [] : [art], schuljahr: schuljahr || null, suche }))`.
  - **Filter-Bausteine:**
    - `FilterChips` mit `optionen=[{ id: 'alle', label: 'Alle' }, ...VERLAUF_ARTEN.map(...)]` und `bezeichnung="Art"`.
    - `select` mit `label` „Schuljahr“.
    - `input type="search"`.
  - **Zeilen:** `ul` mit Zeilen (`Datumsmarke` aus `am`, Icon je Art), dazu `MinisStatus`.
    - Icons je Art: dienstwoche `calendar-days`, vertretung `arrow-left-right`, extra `star`, probe `users`, meilenstein `sparkles`.
    - Teile als kleine Liste unter dem Titel.
    - Ziele mindestens 44 px nur, wo etwas klickbar ist. Zeilen sind hier nicht klickbar.
  - **Druck:**
    - `@media print` blendet die Filter, den Druckknopf, den Kopf und die Navigation der App aus.
    - Kopf auf dem Blatt: „Verlauf von {name}“, die Zusammenfassung, die aktive Auswahl als Text (z. B. „Auswahl: Extra-Dienste · 2025/26“) und das Druckdatum.
    - Ohne `transform`.
- [ ] **Step 4: Seiten.**
  - **`+page.ts`** beider Routen wie in Task 12 (`entries` aus `startKinder` mit Gruppe `minis`).
  - **`/minis/verlauf/[kind]`:**
    - `const v = $derived(darfVerlaufSehen(data.kindId) ? verlaufJetzt(data.kindId) : null)`.
    - Ohne `v`: `InfoBox` „Diesen Verlauf kannst du nicht sehen.“, Link „Zu den Minis“.
    - Mit `v`: Zurück-Link „Minis“ (`/minis`) und `MiniVerlauf`.
  - **`/leitung/minis/verlauf/[kind]`:** wie die Familienseite, mit dem Zurück-Link „Minis verwalten“ auf `/leitung/minis?bereich=minis`. Den Parameternamen aus der Seite übernehmen.
    - Rollen-Schutz wie die anderen `/leitung`-Seiten (Layout).
    - Für Nicht-Leitung zusätzlich `darfPlanFuehren()` prüfen.
  - **Einbindung:**
    - `MeineMinis`: Der Chip „Vergangene Wochen“ (T0g) wird zum Chip „Verlauf“ (Icon `history`, `aria-label` „Verlauf von {name}“), der auf `/minis/verlauf/{id}` führt (Unterseite statt Dialog, wegen Filter, Suche und Druck). `VergangeneDialog` entfällt, wenn nichts mehr darauf verweist; seine Tests in `minis.svelte.spec.ts` auf den Chip umstellen.
    - `MinisPflegen`: Der Name jedes Minis (aktiv und ehemalig) wird ein Link auf `/leitung/minis/verlauf/{id}`, `aria-label` „Verlauf von {name}“. Das ⋯-Menü bekommt dazu den Eintrag „Verlauf“.
  - Komponententest in `minis-pflegen.svelte.spec.ts`: Der Link „Verlauf von Elias“ hat das richtige `href`.
- [ ] **Step 5: E2E** in `minis-p9f2b.e2e.ts`:
  - **„Verlauf: Leitung filtert und sucht, Familie sieht nur das eigene Kind (P9f2b)“:**
    1. `direktAls(page, 'minis', '/leitung/minis')`, Reiter „Minis“, Link „Verlauf von Elias“.
    2. `h1` „Verlauf von Elias“, `/Mini seit|Dienste?/` sichtbar.
    3. Chip „Dienste“: Alle sichtbaren Zeilen haben das Art-Icon für Dienste. Geprüft wird ein `data-art`-Attribut der Zeile (`data-art="dienstwoche"`), das `MiniVerlauf` dafür setzt.
    4. Den Titel der ersten Zeile lesen, im Suchfeld eingeben: Mindestens 1 Zeile, alle enthalten den Text.
    5. „zzz“: „Keine Einträge für diese Auswahl.“
  - **„Fremdes Kind“** (eigener Test, darf neu laden): `direktAls(page, 'mitglied', '/minis/verlauf/<ID eines anderen Startkindes aus der Gruppe minis>')` zeigt „Diesen Verlauf kannst du nicht sehen.“ und nennt keinen Namen.
  - **Familie:** `direktAls(page, 'mitglied', '/minis')`, in „Meine Minis“ der Chip „Verlauf“, `h1` „Verlauf von Elias“.
  - Ausführen: `npx playwright test src/routes/minis-p9f2b.e2e.ts` → grün (handy, pc).
- [ ] **Step 6:** `npx vitest run --maxWorkers=2 src/lib/components/minis src/routes/minis src/routes/leitung/minis src/lib/icons.spec.ts` → PASS.
- [ ] **Step 7: Commit** → „P9f2b Task 14: Verlauf-Ansicht mit Filter, Suche und Druck für Leitung und Familie, E2E Verlauf“.

### Task 15: „Nichts geht verloren“ prüfen, Prüfliste L15

**Files:**
- Modify:
  - `src/lib/demo/zustand.svelte.ts` (Kommentare)
  - Fundstellen aus Step 1 (nur wenn dort wirklich gelöscht wird)
  - `src/lib/minis/verlauf.spec.ts` (Absicherung)
  - `docs/datenschutz-pruefliste.md`

**Interfaces:**
- Consumes: alles Bisherige.
- Produces: keine neuen Exporte. L15 ist ergänzt.

- [ ] **Step 1: Suchen.** In `src/lib/demo/minis*.ts`, `src/lib/demo/zustand.svelte.ts`, `src/lib/minis/*.ts` (ohne Specs) nach Lösch- und Aussortier-Stellen suchen:

```bash
grep -rnE "\.filter\(|splice\(|delete |archivGrenze|Gelöscht|gelöscht|entfernt" src/lib/demo/minis*.ts src/lib/demo/zustand.svelte.ts src/lib/minis --include=*.ts | grep -v "\.spec\.ts"
```

  Jede Fundstelle, die **Zustand** verkleinert (`demo.x = demo.x.filter(...)`, `splice`, `delete demo...`), in eine Tabelle im Commit-Text eintragen. Spalten: Datei:Zeile, was, Entscheidung. Die Entscheidung ist eine von:
  - **(a) bleibt:** nur Anzeige oder Zählung.
  - **(b) bleibt:** zurückgezogene Familien-Meldung vor einer Entscheidung, also keine Geschichte.
  - **(c) bleibt:** Umkehr („Rückgängig“).
  - **(d) bleibt:** Entwurf, noch nicht veröffentlicht.
  - **(e) umstellen:** wird zu einem Status statt Löschen.
  - **(f) bleibt:** Ausnahme Notiz/Anhang.

  Erwartet, mindestens:
  - `zustand.svelte.ts` (bei `minisAnwesenheit`): Der Kommentar „Gelöscht wird mit dem Archiv nach 12 Monaten“ ist falsch. Er wird zu „Bleibt erhalten (P9f2b §4.3, L15). Das Archiv blendet nach 12 Monaten nur aus; die Gerechtigkeit zählt nur 12 Monate.“
  - `katalog.ts` (`archiv`, `ausgabeAm`): (a).
  - `gerechtigkeit.ts` (`archivGrenze` in `einsaetze`): (a).
  - Extra zurückziehen, Gewand und Abschied zurückziehen: (b).
  - `extraBereinigt`: (f).
  - Vertretung zurückziehen: (b), solange unbestätigt. Wird eine **bestätigte** Vertretung entfernt (z. B. `entfernen` in `minisAktionen.svelte.ts` bei „Doch selbst“ oder beim Ablehnen nach der Bestätigung), dann (e), so entschieden (User 20.11.): `Vertretung` bekommt `zurueckgenommen?: string` (Zeitstempel); statt `splice` wird das Feld gesetzt, alle Leser (`dientBei`, `eingeteiltBei`, offene/wartende Listen, `ersatzMeldungen`, Verlauf) ignorieren solche Einträge, der Verlauf zeigt sie als „zurückgenommen“ (`abgesagt`). Die Umkehr löscht das Feld wieder. Eigener Test je Aufrufer. *Umgesetzt als eigene Liste `minisVertretungenZurueck` (mit `zurueckgenommen` und `betrifft`), nicht als Feld auf `Vertretung`; Begründung in `zustand.svelte.ts`.*
  - Proben-Antwort ändern: überschreibt die alte Antwort. Das bleibt, denn der Verlauf zeigt den letzten Stand. Im Bericht nennen.
- [ ] **Step 2: Absichern.** In `verlauf.spec.ts` ein Test „Verlauf hat keine Zeitgrenze“: Eine Woche aus 2019 mit `jetzt` 2026 erscheint, und `verlaufSumme` zählt sie. Dazu jede (e)-Umstellung mit einem eigenen Test im zugehörigen Spec.
- [ ] **Step 3: Prüfliste L15 ergänzen.** Die bestehende Zeile ergänzen, keine neue Nummer. In der Spalte „Was die App macht“:
  - „Noch nicht gebaut“ ersetzen durch „Gebaut in P9f2b (Minis):“.
  - **Verlauf je Mini** unbefristet, ohne 12-Monats-Grenze. Er enthält Dienstwochen mit Anwesenheit, Vertretungen, Extra-Dienste (ohne Notiz/Anhang), Proben-Antworten und Meilensteine (Aufnahme, Obermini, Gewandgröße, Abschied).
  - **Druck/PDF** über die Druckansicht des Browsers.
  - **Familien** sehen nur das eigene Kind, auch nach dem Abschied; die Leitung sieht alle.
  - **Abschiedsgrund** nur für die Minis-Verantwortlichen, nie im Verlauf, in Glocken oder für die Familie.
  - **Ehemalige** bleiben mit allen Daten gespeichert, „Kommt zurück“ möglich.
  - Gewandgrößen und ihre Änderungen bleiben gespeichert.
  - Zählfenster (12 Monate Gerechtigkeit, Archiv-Ansicht) blenden nur aus.
  - In der Spalte „Frage an den Referenten“ ergänzen: „Fristen für Verlauf, Ehemalige und Gewandgrößen festlegen; ist ein unbefristeter Verlauf für Auszeichnungen/Nachweise zulässig, und wie lange nach dem Abschied?“
- [ ] **Step 4:** `npx vitest run --maxWorkers=2 src/lib` → grün.
- [ ] **Step 5: Commit** (Code-Dateien und `docs/datenschutz-pruefliste.md`, explizit gestaged) → „P9f2b Task 15: Nichts geht verloren – Lösch-Stellen geprüft, Prüfliste L15 ergänzt“.

**Block-Review 4** (Task 13–15):
- Verlauf ohne Zeitgrenze und ohne doppelte Speicherung (nur `minisMerkmalVerlauf` und `minisGewandVerlauf` neu).
- Kein Grund, keine Notiz, keine fremden Namen.
- Rechte (Familie nur eigenes Kind, auch ehemalig).
- Filter, Suche und Schuljahr.
- Druckansicht.
- Die Lösch-Tabelle ist vollständig und begründet; L15 ist ergänzt.

---

## Abschluss

### Task 16: Gesamtprüfung, Sichtung, Doku, PR

**Files:**
- Modify: `docs/STAND.md`
- Keine Code-Änderungen außer Fixes aus diesem Task.

- [ ] **Step 1: Gesamtprüfung** in `apps/web`, nacheinander:
  - `npx prettier --check src` und `npx eslint src` → sauber;
  - `npm run check` → 0 Fehler, 0 Warnungen;
  - `npx vitest run --maxWorkers=2` → alles grün. Ausdrücklich dabei: `icons.spec.ts`, `bilder.spec.ts` und der Glocken-Test, der Namen in Glocken-Texten verbietet (`grep -rln "Glocke\|meldungen" src/lib/*.spec.ts`);
  - `npx playwright test --list | grep -c "p9f2b\|P9f2b"` (mindestens 4 Tests × 2 Projekte), dann `npx playwright test` → grün; `src/routes/minis-dialoge.e2e.ts` enthält alle Dialoge aus Block 0–4 (Liste aus T0h, Step 1, gegen `grep -rn "<Bestaetigung\|Dialog " src/routes/minis src/routes/leitung/minis src/lib/components/minis` abgleichen).
- [ ] **Step 2: Startzahlen.** Mit frischem Zustand zeigt `/leitung/minis` „Heute (2)“ und „Zwei Dinge warten auf euch.“; `/minis` zeigt dieselbe Zahl „Gesucht (n)“ wie auf P9f2a.
- [ ] **Step 3: Sichtung.**
  - `npm run build`, dann `npm run preview`.
  - In **Brave** (claude-in-chrome) bei 1440 px:
    - `/minis` als Elias und als Familie Berger: Gewand, Karte „Vor dem Dienst“, Ferien-Karte nach gestarteter Abfrage, ⋯ „Hört auf“, Verlauf, Dankesblatt.
    - `/leitung/minis` in allen Reitern: „Bitte erledigen“ mit Gewand und Abschied, „Neuer Plan“ mit Ferien, „Minis“ mit Ehemaligen und Verlauf.
  - Mit **Playwright** bei 390 px: dieselben Seiten, kein seitliches Scrollen, genau eine `h1`, keine Konsolenfehler.
  - Die Druckvorschau von Dankesblatt und Verlauf prüfen (`emulateMedia print`).
  - Gefundenes beheben, mit eigenem Commit „P9f2b Task 16: Fixes aus der Sichtung“.
- [ ] **Step 4: `docs/STAND.md`.** Nach der Zeile zu P9f2a eine Zeile **P9f2b Minis (20.11., Branch `feat/rework-p9f2b-minis`, aufgesetzt auf P9f2a #143):**
  - Gewandgröße je Mini mit „wird zu klein“ und Erledigen in „Bitte erledigen“, Karte „Vor dem Dienst“ mit einstellbarem Text.
  - OÖ-Schulferien mit Pflege durch die Leitung, Ferien-Abfrage an die Familien mit Frist und Erinnern, Marke „Ferien“ und gerechtere Team-Reihenfolge in Ferienwochen.
  - Abschied melden, nachfragen, bestätigen und verabschieden mit Folgen, Ehemalige und „Kommt zurück“, Dankesblatt (A4).
  - Verlauf je Mini mit Filter, Suche und Druck.
  - Prüfliste L15 ergänzt.
  - Link auf die Spezifikation.
  - „Merge wartet auf Review.“
- [ ] **Step 5: Commit und Push.**
  - `git add docs/STAND.md` (explizit), Commit „P9f2b Task 16: Stand“.
  - `git show --stat HEAD`, dann `git log --oneline feat/rework-p9f2a-minis-extras..HEAD` prüfen: nur P9f2b-Commits.
  - `git -c http.sslBackend=schannel push -u origin feat/rework-p9f2b-minis`.
- [ ] **Step 6: PR (nicht mergen).** `gh pr create --base feat/rework-p9f2a-minis-extras --head feat/rework-p9f2b-minis --title "P9f2b Minis: Gewand, Ferien, Abschied, Verlauf"`.
  - Body auf Deutsch:
    - Inhalt je Block;
    - Testzahlen (vitest, Playwright);
    - Annahmen und Abweichungen von der Spez. (aus den Commit-Texten gesammelt);
    - Quelle und Abrufdatum der Ferien;
    - die Lösch-Tabelle aus Task 15;
    - offene Fragen.
  - Am Ende die PR-Zuschreibung laut Session-Vorgabe.
  - Nicht mergen. Basis bleibt P9f2a, bis #143 gemergt ist.
- [ ] **Step 7: Gesamt-Review.**
  - Ein Review über den ganzen Branch (`git diff feat/rework-p9f2a-minis-extras...HEAD`) gegen die Spez. §0–§5.
  - Geprüft wird mit diesen Leitfragen:
    - Ist jeder Spez.-Punkt umgesetzt oder als Abweichung genannt?
    - Rechte: Familie nur eigene Kinder, Grund nur Leitung?
    - Glocken ohne Namen?
    - Rückfrage-Dialog bzw. `ErfolgKnopf` bei jedem Knopf?
    - Keine `transform`-Effekte?
    - Nichts geht verloren?
    - Startzahlen unverändert?
  - Funde in einer Fix-Runde beheben, ohne Re-Review je Fix. Danach den Brave-Rundgang mit dem User anbieten.
