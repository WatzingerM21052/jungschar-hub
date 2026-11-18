# P9f2a Minis-Extras Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dienst-Börse (Extra-Dienste mit „Ich kann“ und Bestätigung) sowie Proben und Mini-Stunden mit Zu- und Absage für Familien und Leitung.

**Architecture:** Reine Logik in `lib/minis/extras.ts`. Zustand und Aktionen mit Rechteprüfung und `Umkehr` liegen in `lib/demo/minisExtras.svelte.ts`. Die Oberfläche steckt in kleinen Komponenten unter `lib/components/minis/extras/`, die beiden großen Seiten bekommen nur die Einbindung. Extra-Dienste und Proben sind Kalendertermine (Gruppe `minis`) mit den Merkmalen `extra` bzw. `probe`. „Bestätigt“ steht nur in `demo.minisExtras`, die Sichtbarkeit im Kalender leitet `kinderFuer` daraus ab.

**Tech Stack:** SvelteKit, Svelte 5 Runes, TypeScript, vitest (Einheits- und Browser-Komponententests mit vitest-browser-svelte), Playwright (Projekte handy und pc).

**Spezifikation:** `docs/superpowers/specs/2026-11-18-rework-p9f2a-minis-extras-design.md`

## Global Constraints

- Arbeitsordner `M:\FunProjects\JungscharHub\code\p6`, Branch `feat/rework-p9f2a-minis-extras` (auf P9f1 #142).
- Nur explizite Pfade stagen, vor dem Push `git show --stat`. Push und Fetch mit `-c http.sslBackend=schannel`.
- Commits enden mit `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Keine echten Namen, nur die erfundenen Demo-Vornamen.
- Designbild: Farbe + Icon + Wort, Ziele mindestens 44 px, keine `transform`-Effekte, Bausteine `Knopf` (haupt/neben/leise/gefahr), `Zeile`, `Datumsmarke`, `InfoBox`, `Bestaetigung`, `MinisStatus`. Bilder nur nach §9.2 (Altarglocke = jemand braucht Hilfe).
- Svelte kürzt Leerraum an Blockrändern, Trenner deshalb als Ausdruck (`{TRENNER}`).
- Notiz höchstens 300 Zeichen. Gesucht 1–8, Standard 2. Löschfrist 3 Tage nach Beginn. Anhang: `PAPIER_TYPEN`, 10 MB, `papierDateiFehler`.
- „Heute (2)“ und „Zwei Dinge warten auf euch.“ bleiben mit den Startdaten gleich. „Vertretung (1)“ wird zu „Gesucht (n)“, die Bereichs-ID bleibt `'vertretung'`.
- Vor jedem Commit: `npx prettier --write` und `npx eslint` auf die geänderten Dateien, `npm run check` mit 0 Fehlern.

## Dateien

| Datei | Aufgabe |
|---|---|
| `apps/web/src/lib/minis/extras.ts` (neu) | Arten, Wörter, Lesbarkeit (Löschregel), Melderegel, Stand-Texte, Proben-Stand, Zählliste |
| `apps/web/src/lib/minis/extras.spec.ts` (neu) | Einheitstests |
| `apps/web/src/lib/minis/gerechtigkeit.ts` | `einsaetze` nimmt `extraDienste` mit |
| `apps/web/src/lib/demo/termine.ts` | Merkmale `extra?: true`, `probe?: 'probe' \| 'ministunde'` |
| `apps/web/src/lib/demo/minis.ts` | `startExtras(jetzt)`, `startProben(jetzt)` |
| `apps/web/src/lib/demo/zustand.svelte.ts` | Felder `minisExtras`, `minisProbenAntworten`, Termine der Extras |
| `apps/web/src/lib/demo/familie.svelte.ts` | `kinderFuer` für `extra` |
| `apps/web/src/lib/demo/minisExtras.svelte.ts` (neu) | Lesen und Aktionen |
| `apps/web/src/lib/demo/minisExtras.spec.ts` (neu) | Tests der Aktionen |
| `apps/web/src/lib/demo/minisAnwesenheit.svelte.ts` | `einsaetzeJetzt` reicht die Extras weiter |
| `apps/web/src/lib/components/minis/extras/ExtraKarte.svelte` (neu) | Karte in „Gesucht“ |
| `apps/web/src/lib/components/minis/extras/ProbenTeil.svelte` (neu) | Abschnitt „Proben & Mini-Stunden“ auf `/minis` |
| `apps/web/src/lib/components/minis/extras/ExtrasLeitung.svelte` (neu) | Abschnitt „Extra-Dienste & Proben“ in „Heute“ |
| `apps/web/src/lib/components/minis/extras/ExtraDialog.svelte` (neu) | Extra-Dienst eintragen/bearbeiten |
| `apps/web/src/lib/components/minis/extras/ProbeDialog.svelte` (neu) | Probe ansetzen/bearbeiten |
| `apps/web/src/lib/components/minis/extras/extras.svelte.spec.ts` (neu) | Komponententests |
| `apps/web/src/lib/minis/leitung.ts` | `Erledigen` um `extra` erweitert |
| `apps/web/src/routes/minis/+page.svelte` | Reiter „Gesucht“, Proben-Teil, bestätigte Extras unter „Danach“, .ics |
| `apps/web/src/routes/leitung/minis/+page.svelte` | „Bitte erledigen“ mit Meldungen, Abschnitt Extras |
| `apps/web/src/routes/minis-extras.e2e.ts` (neu) | E2E |
| `docs/datenschutz-pruefliste.md`, `docs/STAND.md` | L14, Stand |

## Blöcke und Reviews

Nach der Regel „Reviews bündeln“ gibt es ein Review je Block, keine Re-Reviews je Fix-Runde.

- **Block A (Logik):** Task 1, 2
- **Block B (Familien):** Task 3, 4
- **Block C (Leitung):** Task 5, 6
- **Block D:** Task 7, danach das Gesamt-Review

---

### Task 1: Reine Logik `extras.ts` und Zählung

**Files:**
- Create: `apps/web/src/lib/minis/extras.ts`, `apps/web/src/lib/minis/extras.spec.ts`
- Modify: `apps/web/src/lib/minis/gerechtigkeit.ts` (`einsaetze`), `apps/web/src/lib/minis/gerechtigkeit.spec.ts`

**Interfaces:**
- Produces:
  ```ts
  export type ExtraArt = 'hochzeit' | 'taufe' | 'begraebnis' | 'andacht' | 'sonstiges';
  export const EXTRA_ARTEN: readonly { id: ExtraArt; wort: string }[];
  export const EXTRA_LOESCH_TAGE = 3;
  export const EXTRA_GESUCHT_MAX = 8;
  export const EXTRA_NOTIZ_MAX = 300;
  export type ExtraAnhang = { name: string; typ: string; groesse: number };
  export type ExtraMeldung = { miniId: string; bestaetigt: boolean };
  export type ExtraDienst = { terminId: string; art: ExtraArt; gesucht: number; notiz?: string; anhang?: ExtraAnhang; meldungen: ExtraMeldung[] };
  export type ExtraTermin = { id: string; start: string; titel: string; ort: string };
  export const extraTitel: (art: ExtraArt, titel?: string) => string;
  export const bestaetigte: (x: ExtraDienst) => string[];
  export const gemeldete: (x: ExtraDienst) => string[]; // unbestätigt
  export const besetzt: (x: ExtraDienst) => boolean;
  export function extraBereinigt(x: ExtraDienst, t: Pick<ExtraTermin, 'start'>, jetzt: string): ExtraDienst;
  export function darfExtraMelden(e: { extra: ExtraDienst; termin: Pick<ExtraTermin, 'start'>; miniId: string; zeitraeume: readonly Zeitraum[]; jetzt: string }): boolean;
  export const gesuchtText: (x: ExtraDienst) => string;
  export const anhangKnopf: (art: ExtraArt) => string; // „Parte ansehen“ | „Anhang ansehen“
  export type ProbeArt = 'probe' | 'ministunde';
  export const PROBE_WORT: Record<ProbeArt, string>; // „Probe“, „Mini-Stunde“
  export type ProbenAntwort = { terminId: string; miniId: string; kommt: boolean };
  export function probenStand(terminId: string, miniIds: readonly string[], antworten: readonly ProbenAntwort[]): { kommen: string[]; nicht: string[]; offen: string[] };
  export const probenStandText: (s: { kommen: string[]; nicht: string[]; offen: string[] }) => string;
  export function extraZaehlliste(extras: readonly ExtraDienst[], termine: readonly ExtraTermin[], abgesagt: readonly string[]): { start: string; minis: string[] }[];
  ```
- `einsaetze(e)` bekommt das optionale Feld `extraDienste?: readonly { start: string; minis: readonly string[] }[]`.

- [ ] **Step 1: Failing tests schreiben** (`extras.spec.ts`)

```ts
import { describe, expect, it } from 'vitest';
import {
	anhangKnopf, besetzt, bestaetigte, darfExtraMelden, extraBereinigt, extraTitel,
	extraZaehlliste, gemeldete, gesuchtText, probenStand, probenStandText, type ExtraDienst
} from './extras';

const x = (mehr: Partial<ExtraDienst> = {}): ExtraDienst => ({
	terminId: 't1', art: 'hochzeit', gesucht: 2, meldungen: [], ...mehr
});
const t = { id: 't1', start: '2026-11-28T14:00', titel: 'Hochzeit', ort: 'Pfarrkirche' };

describe('Extra-Dienste (P9f2a §1.1)', () => {
	it('Titel aus der Art, bei Sonstiges der eigene Titel', () => {
		expect(extraTitel('begraebnis')).toBe('Begräbnis');
		expect(extraTitel('sonstiges', 'Firmung')).toBe('Firmung');
		expect(extraTitel('sonstiges')).toBe('Extra-Dienst');
	});
	it('bestätigt, gemeldet, besetzt, Text', () => {
		const d = x({ meldungen: [{ miniId: 'a', bestaetigt: true }, { miniId: 'b', bestaetigt: false }] });
		expect(bestaetigte(d)).toEqual(['a']);
		expect(gemeldete(d)).toEqual(['b']);
		expect(besetzt(d)).toBe(false);
		expect(gesuchtText(d)).toBe('noch 1 von 2 gesucht');
		const voll = x({ meldungen: [{ miniId: 'a', bestaetigt: true }, { miniId: 'c', bestaetigt: true }] });
		expect(besetzt(voll)).toBe(true);
		expect(gesuchtText(voll)).toBe('besetzt');
	});
	it('Notiz und Anhang ab Beginn + 3 Tage nicht mehr lesbar', () => {
		const d = x({ notiz: 'Bitte 13:45 da sein', anhang: { name: 'parte.pdf', typ: 'application/pdf', groesse: 10 } });
		expect(extraBereinigt(d, t, '2026-12-01T13:59').notiz).toBe('Bitte 13:45 da sein');
		const weg = extraBereinigt(d, t, '2026-12-01T14:00');
		expect(weg.notiz).toBeUndefined();
		expect(weg.anhang).toBeUndefined();
		expect(weg.meldungen).toEqual(d.meldungen);
	});
	it('melden: vor Beginn, nicht besetzt, nicht schon gemeldet, nicht verhindert', () => {
		const e = { extra: x(), termin: t, miniId: 'a', zeitraeume: [], jetzt: '2026-11-20T10:00' };
		expect(darfExtraMelden(e)).toBe(true);
		expect(darfExtraMelden({ ...e, jetzt: '2026-11-28T14:00' })).toBe(false);
		expect(darfExtraMelden({ ...e, extra: x({ meldungen: [{ miniId: 'a', bestaetigt: false }] }) })).toBe(false);
		expect(darfExtraMelden({ ...e, extra: x({ gesucht: 1, meldungen: [{ miniId: 'z', bestaetigt: true }] }) })).toBe(false);
		expect(darfExtraMelden({ ...e, zeitraeume: [{ miniId: 'a', von: '2026-11-27', bis: '2026-11-29' }] })).toBe(false);
	});
	it('Anhang-Knopf je Art', () => {
		expect(anhangKnopf('begraebnis')).toBe('Parte ansehen');
		expect(anhangKnopf('hochzeit')).toBe('Anhang ansehen');
	});
	it('Zählliste: nur bestätigte, ohne abgesagte', () => {
		const d = x({ meldungen: [{ miniId: 'a', bestaetigt: true }, { miniId: 'b', bestaetigt: false }] });
		expect(extraZaehlliste([d], [t], [])).toEqual([{ start: t.start, minis: ['a'] }]);
		expect(extraZaehlliste([d], [t], ['t1'])).toEqual([]);
		expect(extraZaehlliste([d], [], [])).toEqual([]);
	});
});

describe('Proben (P9f2a §1.2)', () => {
	it('Stand je Termin', () => {
		const s = probenStand('p1', ['a', 'b', 'c'], [
			{ terminId: 'p1', miniId: 'a', kommt: true },
			{ terminId: 'p1', miniId: 'b', kommt: false },
			{ terminId: 'p2', miniId: 'c', kommt: true }
		]);
		expect(s).toEqual({ kommen: ['a'], nicht: ['b'], offen: ['c'] });
		expect(probenStandText(s)).toBe('1 kommt · 1 nicht · 1 offen');
		expect(probenStandText({ kommen: ['a', 'b'], nicht: [], offen: [] })).toBe('2 kommen · 0 nicht · 0 offen');
	});
});
```

Dazu in `gerechtigkeit.spec.ts` im `describe` zu `einsaetze`:

```ts
it('P9f2a: vergangene bestätigte Extra-Dienste zählen als Dienst, kommende nicht', () => {
	const z = einsaetze({
		wochen: [], gottesdienste: [], vertretungen: [], anwesenheiten: [],
		jetzt: '2026-11-18T12:00',
		extraDienste: [
			{ start: '2026-10-30T10:00', minis: ['k-a', 'k-b'] },
			{ start: '2026-11-28T14:00', minis: ['k-a'] },
			{ start: '2025-10-01T10:00', minis: ['k-a'] } // vor der Archivgrenze
		]
	});
	expect(z.get('k-a')).toEqual({ da: 1, nichtDa: 0, erfasst: 0 });
	expect(z.get('k-b')?.da).toBe(1);
});
```

- [ ] **Step 2:** `cd apps/web && npx vitest run src/lib/minis/extras.spec.ts src/lib/minis/gerechtigkeit.spec.ts` → FAIL (Modul fehlt).

- [ ] **Step 3: Implementierung** `extras.ts`

```ts
/**
 * Extra-Dienste (Dienst-Börse) und Proben der Minis (Rework P9f2a, Spez. §1).
 * Reine Funktionen: „jetzt“ ist lokale Zeit „JJJJ-MM-TTTHH:MM“.
 */
import { kannMelden, tagPlus, verhindertAm, type Zeitraum } from './dienstwochen';

export type ExtraArt = 'hochzeit' | 'taufe' | 'begraebnis' | 'andacht' | 'sonstiges';
export const EXTRA_ARTEN: readonly { id: ExtraArt; wort: string }[] = [
	{ id: 'hochzeit', wort: 'Hochzeit' },
	{ id: 'taufe', wort: 'Taufe' },
	{ id: 'begraebnis', wort: 'Begräbnis' },
	{ id: 'andacht', wort: 'Andacht' },
	{ id: 'sonstiges', wort: 'Sonstiges' }
];
export const EXTRA_LOESCH_TAGE = 3;
export const EXTRA_GESUCHT_MAX = 8;
export const EXTRA_NOTIZ_MAX = 300;

export type ExtraAnhang = { name: string; typ: string; groesse: number };
export type ExtraMeldung = { miniId: string; bestaetigt: boolean };
export type ExtraDienst = {
	terminId: string;
	art: ExtraArt;
	gesucht: number;
	notiz?: string;
	anhang?: ExtraAnhang;
	meldungen: ExtraMeldung[];
};
export type ExtraTermin = { id: string; start: string; titel: string; ort: string };

export const extraTitel = (art: ExtraArt, titel?: string): string =>
	art === 'sonstiges'
		? titel?.trim() || 'Extra-Dienst'
		: EXTRA_ARTEN.find((a) => a.id === art)!.wort;

export const bestaetigte = (x: ExtraDienst) => x.meldungen.filter((m) => m.bestaetigt).map((m) => m.miniId);
export const gemeldete = (x: ExtraDienst) => x.meldungen.filter((m) => !m.bestaetigt).map((m) => m.miniId);
export const besetzt = (x: ExtraDienst) => bestaetigte(x).length >= x.gesucht;

/** Spez. §1.1, E-P9f2-3: ab Beginn + 3 Tage ohne Notiz und Anhang. */
export function extraBereinigt(x: ExtraDienst, t: Pick<ExtraTermin, 'start'>, jetzt: string): ExtraDienst {
	const grenze = `${tagPlus(t.start.slice(0, 10), EXTRA_LOESCH_TAGE)}T${t.start.slice(11, 16)}`;
	if (jetzt < grenze) return x;
	const { notiz: _n, anhang: _a, ...rest } = x;
	return rest;
}

export function darfExtraMelden(e: {
	extra: ExtraDienst;
	termin: Pick<ExtraTermin, 'start'>;
	miniId: string;
	zeitraeume: readonly Zeitraum[];
	jetzt: string;
}): boolean {
	return (
		kannMelden(e.termin, e.jetzt) &&
		!besetzt(e.extra) &&
		!e.extra.meldungen.some((m) => m.miniId === e.miniId) &&
		!verhindertAm(e.zeitraeume, e.miniId, e.termin.start.slice(0, 10))
	);
}

export const gesuchtText = (x: ExtraDienst): string =>
	besetzt(x) ? 'besetzt' : `noch ${x.gesucht - bestaetigte(x).length} von ${x.gesucht} gesucht`;

export const anhangKnopf = (art: ExtraArt): string =>
	art === 'begraebnis' ? 'Parte ansehen' : 'Anhang ansehen';

export type ProbeArt = 'probe' | 'ministunde';
export const PROBE_WORT: Record<ProbeArt, string> = { probe: 'Probe', ministunde: 'Mini-Stunde' };
export type ProbenAntwort = { terminId: string; miniId: string; kommt: boolean };

export function probenStand(terminId: string, miniIds: readonly string[], antworten: readonly ProbenAntwort[]) {
	const von = (id: string) => antworten.find((a) => a.terminId === terminId && a.miniId === id);
	return {
		kommen: miniIds.filter((id) => von(id)?.kommt === true),
		nicht: miniIds.filter((id) => von(id)?.kommt === false),
		offen: miniIds.filter((id) => !von(id))
	};
}
export const probenStandText = (s: { kommen: string[]; nicht: string[]; offen: string[] }): string =>
	`${s.kommen.length} ${s.kommen.length === 1 ? 'kommt' : 'kommen'} · ${s.nicht.length} nicht · ${s.offen.length} offen`;

/** Für `einsaetze`: je nicht abgesagtem Extra-Dienst Beginn und bestätigte Minis. */
export function extraZaehlliste(extras: readonly ExtraDienst[], termine: readonly ExtraTermin[], abgesagt: readonly string[]) {
	return extras.flatMap((x) => {
		const t = termine.find((y) => y.id === x.terminId);
		return t && !abgesagt.includes(t.id) ? [{ start: t.start, minis: bestaetigte(x) }] : [];
	});
}
```

In `gerechtigkeit.ts`, Funktion `einsaetze`: in der Eingabe `extraDienste?: readonly { start: string; minis: readonly string[] }[];` ergänzen und vor `return zaehlung;` einfügen:

```ts
	// P9f2a (Spez. §3.4): bestätigte Extra-Dienste, deren Beginn vorbei ist.
	for (const x of e.extraDienste ?? []) {
		if (kannMelden(x, e.jetzt) || tagVon(x.start) < grenze) continue;
		for (const id of x.minis) von(id).da++;
	}
```

Den Kommentar über `einsaetze` um „und bestätigte Extra-Dienste (P9f2a)“ ergänzen.

- [ ] **Step 4:** Tests von Step 2 erneut ausführen → PASS. Falls ESLint `_n`/`_a` meldet, stattdessen `const rest = { ...x }; delete rest.notiz; delete rest.anhang; return rest;`.
- [ ] **Step 5: Commit** `git add apps/web/src/lib/minis/extras.ts apps/web/src/lib/minis/extras.spec.ts apps/web/src/lib/minis/gerechtigkeit.ts apps/web/src/lib/minis/gerechtigkeit.spec.ts` → „P9f2a Task 1: Logik für Extra-Dienste und Proben“.

---

### Task 2: Zustand, Startdaten, Aktionen, Kalender-Sichtbarkeit

**Files:**
- Modify: `apps/web/src/lib/demo/termine.ts` (Typ), `apps/web/src/lib/demo/minis.ts` (Startdaten), `apps/web/src/lib/demo/zustand.svelte.ts` (Felder), `apps/web/src/lib/demo/familie.svelte.ts` (`kinderFuer`), `apps/web/src/lib/demo/minisAnwesenheit.svelte.ts` (`einsaetzeJetzt`)
- Create: `apps/web/src/lib/demo/minisExtras.svelte.ts`, `apps/web/src/lib/demo/minisExtras.spec.ts`

**Interfaces:**
- Consumes: alles aus Task 1. Bestehend: `demo`, `demoJetzt`, `neueId`, `Umkehr` (`zustand.svelte.ts`), `darfPlanFuehren`, `jetztLokal`, `alleMinis` (`minisAktionen.svelte.ts`), `meineMiniIds` (`familie.svelte.ts`), `tagPlus` (`dienstwochen.ts`).
- Produces (`minisExtras.svelte.ts`):
  ```ts
  export type ExtraSicht = { termin: KalenderTermin; extra: ExtraDienst; abgesagt: boolean }; // extra schon bereinigt
  export type ProbeSicht = { termin: KalenderTermin; art: ProbeArt; abgesagt: boolean };
  export function extrasKommend(): ExtraSicht[];          // Beginn noch nicht vorbei, nach Beginn sortiert
  export function extraVon(terminId: string): ExtraSicht | undefined;
  export function probenKommend(): ProbeSicht[];
  export function gesuchtFuerMich(): ExtraSicht[];       // nicht abgesagt, nicht besetzt oder mit eigenem Kind gemeldet
  export function meineMeldung(terminId: string, miniId: string): ExtraMeldung | undefined;
  export function darfIchMelden(terminId: string, miniId: string): boolean;
  export function extraMelden(terminId: string, miniId: string): Umkehr | null;
  export function extraZurueckziehen(terminId: string, miniId: string): Umkehr | null; // nur unbestätigt
  export function extraBestaetigen(terminId: string, miniId: string): Umkehr | null;   // Leitung
  export function extraAblehnen(terminId: string, miniId: string): Umkehr | null;      // Leitung
  export type ExtraEingabe = { art: ExtraArt; titel?: string; start: string; ort: string; gesucht: number; notiz?: string; anhang?: { datei: File } | { behalten: true }; gleichBestaetigt?: string[] };
  export function extraEintragen(e: ExtraEingabe): string | null;            // Leitung, gibt Termin-ID
  export function extraAendern(terminId: string, e: ExtraEingabe): Umkehr | null;
  export function extraAbsagen(terminId: string): Umkehr | null;              // `demo.abgesagt` + Anhang weg
  export function anhangUrl(terminId: string): string | undefined;          // Map auf Modulebene
  export type ProbeEingabe = { art: ProbeArt; titel: string; start: string; ende?: string; ort: string };
  export function probeAnsetzen(e: ProbeEingabe): string | null;
  export function probeAendern(terminId: string, e: ProbeEingabe): Umkehr | null;
  export function probeAbsagen(terminId: string): Umkehr | null;
  export function probeAntwort(terminId: string, miniId: string): boolean | undefined;
  export function probeBeantworten(terminId: string, miniId: string, kommt: boolean): Umkehr | null;
  export function probenStandFuer(terminId: string): { kommen: string[]; nicht: string[]; offen: string[] } | undefined; // Leitung
  export function offeneExtraMeldungen(): { termin: KalenderTermin; extra: ExtraDienst; miniId: string }[]; // Leitung
  ```

- [ ] **Step 1: Typ** in `termine.ts` an `KalenderTermin` anhängen:

```ts
	/** P9f2a: Extra-Dienst der Minis (Dienst-Börse); Meldungen in `demo.minisExtras`. */
	extra?: true;
	/** P9f2a: Probe oder Mini-Stunde der Minis; Antworten in `demo.minisProbenAntworten`. */
	probe?: 'probe' | 'ministunde';
```

- [ ] **Step 2: Startdaten** in `demo/minis.ts` (unter `startAnwesenheiten`). `HANNAH = 'k-hannah'` ergänzen, falls nicht vorhanden. `terminAm(jetzt, tage, uhr)` als kleiner lokaler Helfer: `${tagPlus(jetzt.slice(0,10), tage)}T${uhr}`.

```ts
/** P9f2a (Spez. §1.3): Extra-Dienste relativ zu heute, ohne offene Meldung. */
export function startExtras(jetzt: string): { termine: KalenderTermin[]; extras: ExtraDienst[] } {
	const am = (tage: number, uhr: string) => `${tagPlus(jetzt.slice(0, 10), tage)}T${uhr}`;
	const termin = (id: string, start: string, titel: string): KalenderTermin => ({
		id, start, titel, ort: 'Pfarrkirche', gruppe: 'minis', extra: true
	});
	return {
		termine: [
			termin('x-start-hochzeit', am(10, '14:00'), 'Hochzeit'),
			termin('x-start-begraebnis', am(3, '14:00'), 'Begräbnis'),
			termin('x-start-taufe', am(-21, '10:30'), 'Taufe')
		],
		extras: [
			{ terminId: 'x-start-hochzeit', art: 'hochzeit', gesucht: 2, meldungen: [{ miniId: HANNAH, bestaetigt: true }] },
			{ terminId: 'x-start-begraebnis', art: 'begraebnis', gesucht: 2, notiz: 'Bitte 13:45 in der Sakristei.', meldungen: [] },
			{ terminId: 'x-start-taufe', art: 'taufe', gesucht: 2, notiz: 'Taufkerze bereitstellen.', meldungen: [{ miniId: JONAS, bestaetigt: true }, { miniId: SOPHIE, bestaetigt: true }] }
		]
	};
}

/** P9f2a: eine Probe und eine Mini-Stunde mit ein paar Antworten. */
export function startProben(jetzt: string): { termine: KalenderTermin[]; antworten: ProbenAntwort[] } {
	const am = (tage: number, uhr: string) => `${tagPlus(jetzt.slice(0, 10), tage)}T${uhr}`;
	return {
		termine: [
			{ id: 'p-start-probe', start: am(9, '10:00'), ende: am(9, '11:00'), titel: 'Minis-Probe', ort: 'Pfarrkirche', gruppe: 'minis', probe: 'probe' },
			{ id: 'p-start-stunde', start: am(16, '16:00'), ende: am(16, '17:30'), titel: 'Mini-Stunde', ort: 'Pfarrheim', gruppe: 'minis', probe: 'ministunde' }
		],
		antworten: [
			{ terminId: 'p-start-probe', miniId: HANNAH, kommt: true },
			{ terminId: 'p-start-probe', miniId: JONAS, kommt: true },
			{ terminId: 'p-start-probe', miniId: SOPHIE, kommt: false }
		]
	};
}
```

In `zustand.svelte.ts`, `startzustand()`: Vor dem `return` `const extras = startExtras(jetzt); const proben = startProben(jetzt);` einfügen. Dann `termine: [...structuredClone(starttermine), ...extras.termine, ...proben.termine] as KalenderTermin[],` setzen und neben `minisAnwesenheit` ergänzen:

```ts
		/** P9f2a: Dienst-Börse; Notiz und Anhang nach 3 Tagen nicht mehr lesbar (`extraBereinigt`). */
		minisExtras: extras.extras as ExtraDienst[],
		/** P9f2a: Zu- und Absagen zu Proben und Mini-Stunden je Kind. */
		minisProbenAntworten: proben.antworten as ProbenAntwort[],
```

Prüfen, ob `starttermine`-Zählungen in bestehenden Tests (z. B. `zustand.spec.ts`, `kalender.svelte.spec.ts`, Startseite) jetzt abweichen. Wenn ja, die Erwartung auf „ohne Termine mit `extra`/`probe`“ umstellen und die Liste im Commit-Text nennen.

- [ ] **Step 3: `kinderFuer`** in `familie.svelte.ts`:

```ts
export function kinderFuer(termin: KalenderTermin, kinder: FamilienKind[]): FamilienKind[] {
	if (termin.extra) {
		// P9f2a: nur bestätigte Minis (eine Quelle: demo.minisExtras).
		const x = demo.minisExtras.find((e) => e.terminId === termin.id);
		const ja = x ? x.meldungen.filter((m) => m.bestaetigt).map((m) => m.miniId) : [];
		return kinder.filter((k) => ja.includes(k.id));
	}
	if (termin.fuer) return kinder.filter((k) => termin.fuer!.includes(k.id));
	return kinder.filter((k) => k.gruppen.includes(termin.gruppe));
}
```

- [ ] **Step 4: Failing tests** `minisExtras.spec.ts`. Muster wie `minisAnwesenheit.spec.ts`: dort nachsehen, wie Rolle und Konto gesetzt werden (`demoZuruecksetzen()`, `demo.rolle`, `demo.ichId`, `demo.kontoId`), und genau so verwenden. Fälle:

```ts
describe('P9f2a Dienst-Börse', () => {
	beforeEach(() => demoZuruecksetzen());
	it('Startdaten: Begräbnis sucht 2, Hochzeit 1 von 2, Taufe vergangen', () => { /* extrasKommend() als Leitung: Begräbnis, Hochzeit; gesuchtText */ });
	it('Familie meldet eigenes Kind, Leitung bestätigt, Kalender zeigt es nur dieser Familie', () => {
		/* als Konto von Elias ('mitglied'): extraMelden('x-start-begraebnis','k-elias') !== null;
		   meineMeldung(...).bestaetigt === false; als Leitung offeneExtraMeldungen().length === 1;
		   extraBestaetigen(...) !== null; kinderFuer(termin, [elias]).length === 1 */
	});
	it('fremdes Kind melden, als Leitung melden, doppelt melden: null', () => {});
	it('Zurückziehen nur unbestätigt; Umkehr stellt wieder her', () => {});
	it('Leitung trägt ein mit gleich bestätigten Minis; Familie kann nicht eintragen', () => {});
	it('Absagen: verschwindet aus gesuchtFuerMich und aus der Zählung', () => {});
	it('Gerechtigkeit: die Taufe zählt für Jonas und Sophie', () => {
		/* als Leitung: einsaetzeJetzt().get('k-jonas').da um 1 größer als ohne Extras
		   (Vergleich: demo.minisExtras = [] und neu lesen) */
	});
	it('Notiz nach 3 Tagen nicht mehr lesbar', () => { /* Taufe: extraVon('x-start-taufe').extra.notiz undefined */ });
});
describe('P9f2a Proben', () => {
	it('eigenes Kind beantwortet, ändern, Umkehr; fremdes null; Leitung sieht Stand', () => {});
	it('nach Beginn kein Beantworten mehr', () => {});
});
```

Die Kommentare sind die genauen Erwartungen. Jeder `it` prüft mit `expect` genau diese Werte.

- [ ] **Step 5:** `npx vitest run src/lib/demo/minisExtras.spec.ts` → FAIL.

- [ ] **Step 6: Implementierung** `minisExtras.svelte.ts`. Kopf-Kommentar wie in `minisAktionen.svelte.ts` (Rechte je Aktion). Kernstücke:

```ts
const anhaenge = new Map<string, string>(); // Termin-ID → Objekt-URL, nur im Tab
function anhangWeg(terminId: string) {
	const url = anhaenge.get(terminId);
	if (url) URL.revokeObjectURL(url);
	anhaenge.delete(terminId);
}
export const anhangUrl = (terminId: string) => anhaenge.get(terminId);

const istMeinMini = (id: string) => demo.rolle !== 'leitung' && meineMiniIds().includes(id);
const terminVon = (id: string) => demo.termine.find((t) => t.id === id);
const roh = (id: string) => demo.minisExtras.find((x) => x.terminId === id);

function sicht(t: KalenderTermin): ExtraSicht | undefined {
	const x = roh(t.id);
	return x && { termin: t, extra: extraBereinigt(x, t, jetztLokal()), abgesagt: demo.abgesagt.includes(t.id) };
}
export function extrasKommend(): ExtraSicht[] {
	const jetzt = jetztLokal();
	return demo.termine
		.filter((t) => t.extra && kannMelden(t, jetzt))
		.sort((a, b) => a.start.localeCompare(b.start))
		.flatMap((t) => sicht(t) ?? []);
}
export function gesuchtFuerMich(): ExtraSicht[] {
	const meine = meineMiniIds();
	return extrasKommend().filter(
		(s) => !s.abgesagt && (!besetzt(s.extra) || s.extra.meldungen.some((m) => meine.includes(m.miniId)))
	);
}
export function extraMelden(terminId: string, miniId: string): Umkehr | null {
	const x = roh(terminId), t = terminVon(terminId);
	if (!x || !t || demo.abgesagt.includes(terminId) || !istMeinMini(miniId)) return null;
	if (!darfExtraMelden({ extra: x, termin: t, miniId, zeitraeume: demo.zeitraeume, jetzt: jetztLokal() })) return null;
	x.meldungen.push({ miniId, bestaetigt: false });
	return () => { x.meldungen = x.meldungen.filter((m) => m.miniId !== miniId); };
}
export function extraBestaetigen(terminId: string, miniId: string): Umkehr | null {
	const x = roh(terminId);
	const m = x?.meldungen.find((y) => y.miniId === miniId && !y.bestaetigt);
	if (!darfPlanFuehren() || !x || !m || besetzt(x)) return null;
	m.bestaetigt = true;
	return () => { m.bestaetigt = false; };
}
```

Die übrigen Aktionen folgen demselben Muster:
- `extraZurueckziehen`: eigenes Kind, Meldung unbestätigt, vor Beginn. Entfernen, die Umkehr fügt die Meldung wieder ein.
- `extraAblehnen`: Leitung, unbestätigt. Entfernen, die Umkehr fügt die Meldung wieder ein.
- `extraEintragen`: Leitung. Prüft `gesucht` zwischen 1 und `EXTRA_GESUCHT_MAX`, `start` nach `jetztLokal()`, `ort` nicht leer und `notiz` höchstens `EXTRA_NOTIZ_MAX` Zeichen, sonst `null`. Dann `neueId('x')`, Termin mit `extra: true`, Titel `extraTitel`, Gruppe `minis`. `gleichBestaetigt` wird als bestätigte Meldungen übernommen, höchstens `gesucht` viele. Der Anhang kommt als `URL.createObjectURL(datei)` in die Map, Name, Typ und Größe in den Zustand.
- `extraAendern`: Leitung, Snapshot vorher (`$state.snapshot`). Ersetzt Termin und Extra, die Umkehr stellt den Snapshot wieder her. `anhang: { behalten: true }` lässt den Anhang stehen. Fehlt `anhang`, wird er entfernt (`anhangWeg`).
- `extraAbsagen`: Leitung, Termin-ID in `demo.abgesagt`, dann `anhangWeg`. Die Umkehr entfernt die ID wieder, der Anhang bleibt weg.
- `probeAnsetzen`, `probeAendern`, `probeAbsagen`: wie oben, Termin mit `probe: e.art`.
- `probeBeantworten`: eigenes Kind, Probe nicht abgesagt, `kannMelden`. Ersetzt die Antwort, die Umkehr stellt die vorige Antwort wieder her oder entfernt sie.
- `probenStandFuer`: nur `darfPlanFuehren()`, `probenStand(id, alleMinis().map((m) => m.id), demo.minisProbenAntworten)`.
- `offeneExtraMeldungen`: Leitung. Für `extrasKommend()` ohne abgesagte je unbestätigte Meldung ein Eintrag.

In `minisAnwesenheit.svelte.ts`, `einsaetzeJetzt()`: `extraDienste: extraZaehlliste(demo.minisExtras, demo.termine.filter((t) => t.extra), demo.abgesagt)` mitgeben.

- [ ] **Step 7:** Tests von Step 5 → PASS. Danach `npx vitest run src/lib/demo src/lib/minis src/routes/leitung/minis src/routes/minis src/routes/kalender` → alle grün. Abweichungen nach Step 2 behandeln.
- [ ] **Step 8: Commit** mit expliziten Pfaden → „P9f2a Task 2: Zustand, Startdaten und Aktionen für Extra-Dienste und Proben“.

**Review Block A** (Task 1+2): Rechte jeder Aktion, Umkehr, Löschregel beim Lesen, abgesagt überall ausgeschlossen, `fuer` unberührt.

---

### Task 3: Familien – Reiter „Gesucht“ mit Extra-Diensten

**Files:**
- Create: `apps/web/src/lib/components/minis/extras/ExtraKarte.svelte`, `apps/web/src/lib/components/minis/extras/extras.svelte.spec.ts`
- Modify: `apps/web/src/routes/minis/+page.svelte`, `apps/web/src/routes/minis/minis.svelte.spec.ts`

**Interfaces:**
- Consumes: `gesuchtFuerMich`, `meineMeldung`, `darfIchMelden`, `extraMelden`, `extraZurueckziehen`, `anhangUrl`, `gesuchtText`, `anhangKnopf`, `besetzt`.
- Produces: `<ExtraKarte sicht={ExtraSicht} minis={string[]} name={(id) => string} onmelden={(miniId) => void} onzurueckziehen={(miniId) => void} />`

- [ ] **Step 1: Failing Komponententest** (`extras.svelte.spec.ts`, mit `render` aus `vitest-browser-svelte`, `page` aus `@vitest/browser/context`, wie in `dienst-karte.svelte.spec.ts`):

```ts
describe('ExtraKarte (P9f2a §2.1)', () => {
	const sicht = (mehr = {}) => ({
		termin: { id: 't1', start: '2030-05-04T14:00', titel: 'Begräbnis', ort: 'Pfarrkirche', gruppe: 'minis', extra: true },
		extra: { terminId: 't1', art: 'begraebnis', gesucht: 2, notiz: 'Bitte 13:45 in der Sakristei.', meldungen: [], ...mehr },
		abgesagt: false
	});
	it('zeigt Titel, Zeit, Ort, Stand mit Wort, Notiz, Altarglocke und „Ich kann“', async () => {
		const onmelden = vi.fn();
		render(ExtraKarte, { sicht: sicht(), minis: ['k-elias'], name: () => 'Elias', darf: () => true, onmelden, onzurueckziehen: vi.fn() });
		await expect.element(page.getByRole('heading', { name: 'Begräbnis' })).toBeVisible();
		await expect.element(page.getByText('noch 2 von 2 gesucht')).toBeVisible();
		await expect.element(page.getByText('Bitte 13:45 in der Sakristei.')).toBeVisible();
		await page.getByRole('button', { name: /^Ich kann/ }).click();
		expect(onmelden).toHaveBeenCalledWith('k-elias');
	});
	it('gemeldet: wartet auf Bestätigung + Zurückziehen; bestätigt: Du bist dabei, kein Bild', async () => {});
	it('mehrere eigene Minis: je Kind ein Knopf „Ich kann: Elias“', async () => {});
	it('verhindert: „Elias kann an dem Tag nicht“ statt Knopf', async () => {});
});
```

`ExtraKarte` bekommt dafür die Prop `darf: (miniId: string) => boolean` (die Seite reicht `darfIchMelden` weiter). In den Interfaces oben ist sie mitgemeint.

- [ ] **Step 2:** FAIL bestätigen.
- [ ] **Step 3: `ExtraKarte.svelte`** im Stil der `vertretung-karte` auf `/minis`:
  - Klassen `karte`, Kopf mit `Datumsmarke` (`ton={zeitFarbe[zeitAm(tag)]}`, Import wie in der Seite) und `h2` Titel, darunter `.leise` „14:00 · Pfarrkirche“.
  - Rechts im Kopf die Vignette `altarglocke` (Bild-Komponente/Pfad wie in „Vertretung gesucht“ auf `/minis`, dort nachsehen), nur wenn `!besetzt` und kein eigenes Kind bestätigt.
  - Status mit `MinisStatus`: `gesucht` + `gesuchtText` oder `gut` + „besetzt“.
  - Notiz als `<p>`. Anhang: `Knopf variante="leise"`, Icon `file-text`, `href={anhangUrl(id)}` mit `target="_blank"`, `rel="noopener"`, oder Text „Anhang nicht mehr verfügbar“.
  - Je eigenem Kind: gemeldet → `MinisStatus ton="wartet" text="wartet auf Bestätigung"` + `Knopf variante="leise"` „Zurückziehen“, bestätigt → `MinisStatus ton="gut" text="Du bist dabei"` (bei mehreren „Elias ist dabei“), sonst `darf(id)` → `Knopf variante="haupt"` „Ich kann“ (mehrere: „Ich kann: Elias“), sonst `.leise` „Elias kann an dem Tag nicht“.
  - CSS aus `.vertretung-karte` der Seite übernehmen (Tokens, keine `transform`).
- [ ] **Step 4: Seite einbinden** (`routes/minis/+page.svelte`):
  - Reiter-Label `Gesucht (${offene.length + extrasOffen.length})`. Dabei ist `extrasOffen` = `gesuchtFuerMich()` gefiltert auf Dienste, bei denen ein eigenes Kind sich melden kann (`minis.some((m) => darfIchMelden(id, m))`).
  - Im Bereich `'vertretung'` unter der bestehenden Liste: `<h2 class="ueberzeile">Extra-Dienste</h2>` und je `gesuchtFuerMich()` eine `ExtraKarte`.
  - Der Leer-Text gilt nur, wenn beide Listen leer sind: Titel „Gerade wird niemand gesucht“, Text „Sobald jemand gebraucht wird, steht es hier.“.
  - Handler: `const u = extraMelden(id, mini); if (u) melden('Gemeldet. Die Minis-Verantwortlichen bestätigen.', { rueckgaengig: u });`, Zurückziehen analog mit „Zurückgezogen.“.
  - Testerwartungen „Vertretung (1)“ → „Gesucht (2)“ in `minis.svelte.spec.ts` (Zeilen 407, 447, der Selektor `reiter(/^Vertretung/)` → `reiter(/^Gesucht/)`). Für Elias zählt das Begräbnis mit. Weitere Fundstellen per `grep -rn "Vertretung (" src` umstellen und im Commit nennen.
- [ ] **Step 5:** `npx vitest run src/lib/components/minis/extras src/routes/minis` → PASS.
- [ ] **Step 6: Commit** → „P9f2a Task 3: Extra-Dienste im Reiter „Gesucht““.

### Task 4: Familien – Proben, bestätigte Extras, .ics

**Files:**
- Create: `apps/web/src/lib/components/minis/extras/ProbenTeil.svelte`
- Modify: `apps/web/src/routes/minis/+page.svelte`, `apps/web/src/lib/components/minis/extras/extras.svelte.spec.ts`, `apps/web/src/routes/minis/minis.svelte.spec.ts`

**Interfaces:**
- Consumes: `probenKommend`, `probeAntwort`, `probeBeantworten`, `extrasKommend`, `PROBE_WORT`.
- Produces: `<ProbenTeil proben={ProbeSicht[]} minis={string[]} name={(id)=>string} antwort={(terminId, miniId) => boolean | undefined} onantwort={(terminId, miniId, kommt) => void} />`

- [ ] **Step 1: Failing test** in `extras.svelte.spec.ts`:

```ts
describe('ProbenTeil (P9f2a §2.2)', () => {
	it('Etikett, je Kind Kommt/Kommt nicht mit aria-pressed, „Bitte antworten“ ohne Antwort', async () => {
		const onantwort = vi.fn();
		render(ProbenTeil, {
			proben: [{ termin: { id: 'p1', start: '2030-05-04T10:00', titel: 'Minis-Probe', ort: 'Pfarrkirche', gruppe: 'minis', probe: 'probe' }, art: 'probe', abgesagt: false }],
			minis: ['k-elias'], name: () => 'Elias', antwort: () => undefined, onantwort
		});
		await expect.element(page.getByRole('heading', { name: 'Proben & Mini-Stunden' })).toBeVisible();
		await expect.element(page.getByText('Bitte antworten')).toBeVisible();
		await page.getByRole('button', { name: 'Kommt', exact: true }).click();
		expect(onantwort).toHaveBeenCalledWith('p1', 'k-elias', true);
	});
	it('mit Antwort: gedrückter Knopf, kein „Bitte antworten“; abgesagt: Marke „abgesagt“, keine Knöpfe', async () => {});
	it('ohne Proben: nichts', async () => {});
});
```

- [ ] **Step 2:** FAIL.
- [ ] **Step 3: `ProbenTeil.svelte`:**
  - `section` mit Etikett-`h2` in der Klasse der „Danach“-Überschrift (auf `/minis` nachsehen und dieselbe Klasse verwenden). Eine `karte zeilen`-Liste.
  - Je Probe eine Zeile: `Datumsmarke`, Titel, „10:00 · Pfarrkirche“, `PROBE_WORT` als leise Zusatzmarke.
  - Je Kind eine Gruppe (`role="group"`, `aria-label="Elias: kommt zur Probe?"`) mit zwei `button`s, `aria-pressed`, Icons `check` und `x`. Wort „Kommt“ / „Kommt nicht“, bei gedrückt grün bzw. rot über die Tokens, die auch „Wer war da?“-Kacheln nutzen.
  - Ohne Antwort `MinisStatus ton="wartet" text="Bitte antworten"`.
- [ ] **Step 4: Seite:**
  - `ProbenTeil` in „Meine Wochen“ nach „Danach“ einbinden. Handler mit `melden('Danke für die Antwort.', { rueckgaengig })`.
  - Bestätigte Extra-Dienste der eigenen Kinder als zusätzliche Zeilen unter „Danach“: Datum, Titel, `MinisStatus ton="gut" text="Du bist dabei"`. Zeitlich einsortieren, wenn die Liste Datums-sortiert ist, sonst als eigener Block direkt darunter.
  - `inKalender()`: an `termine` die bestätigten eigenen Extras und die nicht abgesagten Proben anhängen (`{ id, start, titel, ort }`).
  - Test in `minis.svelte.spec.ts`: Als Elias erscheint „Minis-Probe“ mit „Bitte antworten“. Nach „Kommt“ ist der Knopf gedrückt und die Meldung „Danke für die Antwort.“ zu sehen.
- [ ] **Step 5:** PASS (`src/lib/components/minis/extras src/routes/minis src/lib/minis/ics.spec.ts`).
- [ ] **Step 6: Commit** → „P9f2a Task 4: Proben & Mini-Stunden auf /minis, bestätigte Extras und .ics“.

**Review Block B** (Task 3+4): Texte, Bild nach §9.2, eigene Kinder only, keine fremden Namen, Testerwartungen.

---

### Task 5: Leitung – „Bitte erledigen“ und Abschnitt „Extra-Dienste & Proben“

**Files:**
- Create: `apps/web/src/lib/components/minis/extras/ExtrasLeitung.svelte`
- Modify: `apps/web/src/lib/minis/leitung.ts` (+ `leitung.spec.ts`), `apps/web/src/routes/leitung/minis/+page.svelte`, `apps/web/src/routes/leitung/minis/leitung-minis.svelte.spec.ts`, `extras.svelte.spec.ts`

**Interfaces:**
- `Erledigen` ergänzt um `| { art: 'extra'; terminId: string; miniId: string; gottesdienst: PlanGottesdienst }`. Dabei ist `gottesdienst` der Extra-Termin als `{ id, start, titel, ort }`. `RANG.extra = 1`, Schlüssel `extra-${terminId}-${miniId}`. `bitteErledigen` bekommt den 5. Parameter `extras: readonly { terminId: string; miniId: string; gottesdienst: PlanGottesdienst }[] = []`.
- `<ExtrasLeitung extras={ExtraSicht[]} proben={ProbeSicht[]} name={(id)=>string} stand={(terminId)=>{kommen,nicht,offen}|undefined} oneintragen={() => void} onansetzen={() => void} onbearbeiten={(terminId) => void} onabsagen={(terminId) => void} />`

- [ ] **Step 1: Failing tests:**
  - In `leitung.spec.ts` prüfen, dass die Art `extra` nach Datum einsortiert wird, mit dem Schlüssel `extra-t1-k-a`.
  - In `extras.svelte.spec.ts` für ExtrasLeitung:
    - Knöpfe „Extra-Dienst eintragen“ und „Probe ansetzen“.
    - Die Zeile „Hochzeit“ mit „1 von 2 bestätigt“ und dem Namen „Hannah“.
    - Die Probe mit „2 kommen · 1 nicht · 14 offen“ (Stand als Prop). Nach Klick auf „Wer kommt?“ (`aria-expanded`) erscheinen die Namen unter „Kommen“, „Nicht“ und „Offen“.
    - Das ⋯-Menü (`MehrMenue`) hat die Einträge „Bearbeiten“ und „Absagen“.
    - Leer-Text „Keine Extra-Dienste oder Proben geplant.“.
  - In `leitung-minis.svelte.spec.ts`:
    - Erst als Familie über `extraMelden` melden lassen (Rolle wechseln wie in bestehenden Tests), dann zurück zur Leitung.
    - Danach steht unter „Bitte erledigen“ der Eintrag „Elias kann beim Begräbnis“ mit „Bestätigen“, und der Reiter heißt `Heute (3)`.
    - Nach „Bestätigen“ ist der Reiter wieder `Heute (2)`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Umsetzung.**
  - Titel im „Bitte erledigen“: `${name(miniId)} kann ${artPraeposition}`, also „bei der Hochzeit“, „bei der Taufe“, „beim Begräbnis“, „bei der Andacht“, sonst „beim Extra-Dienst“. Als `EXTRA_BEI: Record<ExtraArt, string>` in `extras.ts`, mit Test.
  - Status `MinisStatus ton="wartet" text="wartet auf Bestätigung"`. Knöpfe „Bestätigen“ (haupt) und „Ablehnen“ mit `aria-label` inkl. Datum, Handler `extraBestaetigen` / `extraAblehnen` mit `melden('Bestätigt.' | 'Abgelehnt.', { rueckgaengig })`.
  - `erledigen` bekommt `offeneExtraMeldungen()` gemappt.
  - Den Abschnitt `ExtrasLeitung` als `section class="teil platz-extras"` nach „Die nächsten Wochen“ einfügen. Das Grid der Seite um `platz-extras` ergänzen: am Handy in der Spalte nach „wochen“, am PC in der linken Spalte unter „wochen“. Die bestehenden `grid-template-areas` lesen und die neue Fläche anhängen.
  - Absagen geht über `Bestaetigung`: Titel „Extra-Dienst absagen?“ bzw. „Probe absagen?“, Text „Die Familien sehen „abgesagt“.“, Knopf „Absagen“ (gefahr).
- [ ] **Step 4:** PASS (`src/lib/minis src/lib/components/minis/extras src/routes/leitung/minis`).
- [ ] **Step 5: Commit** → „P9f2a Task 5: Leitung – Meldungen bestätigen, Extra-Dienste & Proben im Überblick“.

### Task 6: Leitung – Dialoge Eintragen/Ansetzen/Bearbeiten

**Files:**
- Create: `apps/web/src/lib/components/minis/extras/ExtraDialog.svelte`, `apps/web/src/lib/components/minis/extras/ProbeDialog.svelte`
- Modify: `apps/web/src/routes/leitung/minis/+page.svelte`, `extras.svelte.spec.ts`, `leitung-minis.svelte.spec.ts`

**Interfaces:**
- `<ExtraDialog bind:offen vorlage={ExtraSicht | undefined} vorschlaege={Vorschlag[]} name={(id)=>string} onspeichern={(e: ExtraEingabe) => boolean} />`. `vorschlaege` kommen aus `vertretungsVorschlaege` der Gerechtigkeit (Interface in `gerechtigkeit.ts` lesen). Für einen neuen Dienst die Leitung-Funktion `extraVorschlaege(): Vorschlag[]` in `minisExtras.svelte.ts` ergänzen: alle fixen Minis nach Diensten aufsteigend, die ersten 5.
- `<ProbeDialog bind:offen vorlage={ProbeSicht | undefined} onspeichern={(e: ProbeEingabe) => boolean} />`

- [ ] **Step 1: Failing tests:**
  - ExtraDialog:
    - Die Felder Art (Radios mit den fünf Wörtern) sind da. Bei „Sonstiges“ erscheint das Feld „Titel“.
    - Weitere Felder: „Datum“, „Uhrzeit“, „Ort“ (vorbelegt „Pfarrkirche“) und „Wie viele Minis?“ (Zahl, 2).
    - Die „Notiz“ hat einen Hinweis mit dem Text „Wird 3 Tage nach dem Dienst gelöscht.“ und einen Zähler „0/300“.
    - „Parte oder Anhang (PDF oder Bild)“ ist vorhanden, dazu die Gruppe „Gleich eintragen“ mit Checkboxen aus den Vorschlägen (Name · Grund mit `{TRENNER}`).
    - Speichern ohne Datum zeigt den Fehler „Bitte ein Datum wählen.“, ein Datum in der Vergangenheit „Das Datum liegt in der Vergangenheit.“.
    - Gültige Eingabe ruft `onspeichern` mit den Werten auf.
    - Mit `vorlage` ist alles vorbelegt, der Titel lautet „Extra-Dienst bearbeiten“, und ein vorhandener Anhang zeigt „parte.pdf behalten“ / „Entfernen“.
  - ProbeDialog: entsprechend, mit Art Probe / Mini-Stunde, Titel vorbelegt nach Art, Datum, Uhrzeit, „Ende (optional)“, Ort.
  - In `leitung-minis.svelte.spec.ts`: „Extra-Dienst eintragen“ → Andacht in 5 Tagen, 2 Minis → Speichern. Danach Meldung „Extra-Dienst eingetragen.“, und die Zeile „Andacht“ zeigt „noch 2 von 2 gesucht“.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Umsetzung:**
  - Dialoge auf `Bestaetigung` mit dem `fuss`-Snippet aufbauen, wie der Eintragen-Dialog der Leitung (dort Aufbau, `Feld`-Komponente und Fehleranzeige ansehen und genauso verwenden).
  - Datei-Prüfung mit `papierDateiFehler` (Fehlertext unter dem Feld). `typNachEndung` wie in `PapierHochladen.svelte`, aber als gemeinsamer Export dort hinausziehen nach `lib/verwaltung/papier.ts` (`typAusDatei(datei: File): string`) und an beiden Stellen nutzen.
  - Die Seite verbindet die Dialoge mit `extraEintragen` / `extraAendern` / `probeAnsetzen` / `probeAendern`. Meldungen: „Extra-Dienst eingetragen.“, „Gespeichert.“, „Probe angesetzt.“ (mit Rückgängig, wo eine `Umkehr` kommt).
- [ ] **Step 4:** PASS, dazu `src/lib/components/stammblatt` für den gemeinsamen Datei-Typ.
- [ ] **Step 5: Commit** → „P9f2a Task 6: Dialoge für Extra-Dienste und Proben“.

**Review Block C** (Task 5+6): Rechte, Grid am Handy/PC, Dialog-Fehlertexte, Layout-Prüfung.

---

### Task 7: Prüfliste, E2E, Sichtung, Doku, PR

**Files:**
- Create: `apps/web/src/routes/minis-extras.e2e.ts`
- Modify: `docs/datenschutz-pruefliste.md`, `docs/STAND.md`

- [ ] **Step 1: Prüfliste L14** nach L13, im Spaltenformat von L13:
  `| L14 | **Extra-Dienste und Proben bei den Minis** (P9f2a) | Extra-Dienste (Hochzeit, Taufe, Begräbnis, Andacht) mit Notiz und Anhang (z. B. Parte); Notiz und Anhang sind 3 Tage nach dem Dienst nicht mehr lesbar, im Backend braucht es dafür einen geplanten Lösch-Job. Familien sehen nur Zahlen, keine Namen anderer Kinder. Zu- und Absagen zu Proben je Kind, sichtbar für Minis-Verantwortliche. | In der Notiz oder Parte können Namen Dritter stehen (z. B. Verstorbene): Reichen 3 Tage, und ist die Parte als ohnehin öffentliches Dokument in Ordnung? |`
- [ ] **Step 2: E2E** `minis-extras.e2e.ts` mit `direktAls` und `expect`/`test` aus `../lib/e2e-hilfen` (wie `minis-anwesenheit.e2e.ts`):
  1. Familie (Elias, `mitglied`): Reiter „Gesucht“ → Karte „Begräbnis“ → „Ich kann“. Danach erscheinen „wartet auf Bestätigung“ und die Meldung „Gemeldet.“, Rückgängig ist möglich.
  2. Leitung (`minis`): „Extra-Dienst eintragen“ → Andacht, gültige Daten → die Zeile erscheint.
  3. Familie: „Minis-Probe“ → „Kommt“. Danach ist `aria-pressed=true` gesetzt und die Meldung „Danke für die Antwort.“ zu sehen.
  4. Leitung: Die Probe zeigt einen Stand im Format „n kommen · n nicht · n offen“.
  Ausführen mit `npx playwright test src/routes/minis-extras.e2e.ts`, auf handy und pc grün.
- [ ] **Step 3: Gesamtprüfung:**
  - `npx prettier --write` und `npx eslint` auf alle geänderten Dateien, `npm run check` mit 0 Fehlern.
  - `npx vitest run --maxWorkers=2` komplett grün, ebenso `icons.spec.ts`, `bilder.spec.ts` und `glocke.svelte.spec.ts`.
  - Playwright für `leitung.e2e.ts minis-*.e2e.ts minisplan.e2e.ts bereiche.e2e.ts glocke.e2e.ts startseite.e2e.ts offline.e2e.ts src/routes/kalender*.e2e.ts`.
- [ ] **Step 4: Sichtung:**
  - `npm run build` und `npx vite preview --port 4176`.
  - Brave bei 1440 px: „Gesucht“, Proben-Teil, Leitung „Heute“ mit Abschnitt und Dialogen. Vorher den Service Worker abmelden, sonst liefert er den alten Build.
  - Playwright-Skript wie bei P9f1 für 390 und 1440 px, Bilder nach `.superpowers/sdd/2026-11-18-rework-p9f2a-minis-extras/`, jedes Bild ansehen, Funde beheben.
- [ ] **Step 5: STAND** um die P9f2a-Zeile neben P9f1 ergänzen (Branch auf #142, Inhalt, L14, Merge wartet auf Billing, danach P9f2b).
- [ ] **Step 6: Commit, Push, PR:**
  - Commit mit expliziten Pfaden, danach `git show --stat`.
  - Push mit `git -c http.sslBackend=schannel push -u origin feat/rework-p9f2a-minis-extras`.
  - `gh pr create --base feat/rework-p9f1-minis-leitung`, Body mit Commits, umgestellten Testerwartungen, Sichtung, Datenschutz, Getestet und der Zeile „🤖 Generated with [Claude Code](https://claude.com/claude-code)“.

**Gesamt-Review** über den ganzen Branch vor dem Bericht an den User.
