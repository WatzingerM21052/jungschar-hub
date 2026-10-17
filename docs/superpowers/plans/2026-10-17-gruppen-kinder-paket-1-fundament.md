# Gruppen und Kinder verwalten · Paket 1: Fundament

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Kinder, Gruppen und Personen (GL, Jungschar-Verantwortliche, Admin) liegen als **eine** Quelle im Demo-Zustand, Sichtbarkeit und Protokoll laufen über reine, getestete Regeln. Sichtbar ändert sich wenig: Der Rollen-Schalter bekommt „Jungschar-Verantwortliche*r“ und „Admin“, die alle Gruppen sehen.

**Architecture:** Neue reine Module unter `src/lib/verwaltung/` (Typen, Rechte) ohne Svelte-Zustand. Startdaten in `src/lib/demo/verwaltung.ts`. Der reaktive Zustand bleibt im bestehenden `demo`-Objekt (`zustand.svelte.ts`), Zugriffe laufen über Selektoren in `src/lib/demo/auswahl.svelte.ts`. Alle Stellen, die heute `gruppen[].kinder` oder `ichLeitung` lesen, wechseln auf die Selektoren.

**Tech Stack:** SvelteKit 3 (adapter-static, `ssr=false`, `prerender=true`), Svelte 5 Runes, TypeScript, Vitest (Projekt `server` für `*.spec.ts`), Playwright (Projekte `handy` und `pc`).

## Global Constraints

- Spezifikation: `docs/superpowers/specs/2026-10-17-gruppen-und-kinder-verwalten-design.md`.
- Nur Fantasiedaten, alle Namen erfunden, Telefonnummern im Muster `0000 000 00 NN`. Keine Mails, nur Hinweise in der App.
- Oberflächentexte auf Deutsch, Umlaute echt (ä, ö, ü, ß). Gendern mit `*` wie im Bestand („Leiter*in“).
- **Navigation schlank:** kein neuer Menüpunkt in Leisten oder Seitenleiste.
- Zeitabhängige Regeln sind reine Funktionen mit Parameter `stichtag` (`JJJJ-MM-TT`). Kein `Date.now()`/`new Date()` innerhalb einer Regel. In Komponenten kommt der Stichtag aus `demoStichtag(tagSchluessel(new Date()))`.
- Importe in Komponenten mit `#lib/...` und Dateiendung (`#lib/demo/zustand.svelte.ts`), innerhalb von `src/lib` relativ ohne Endung (wie im Bestand).
- Playwright lokal mit einem Worker (steht schon in `playwright.config.ts`). Jede E2E-Prüfung läuft in `handy` und `pc`.
- Eigener Branch `feat/verwaltung-fundament` von `main`. Nur explizite Pfade stagen (nie `git add .` oder Ordner). Vor dem Push `git show --stat HEAD`. PR → Checks grün → Squash-Merge.
- Commit-Nachrichten enden mit `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Abnahme von Paket 1: `npm run check`, `npm run lint`, alle Unit-Tests und alle E2E-Tests grün. Danach kurzer Blick in Brave (mcp__claude-in-chrome) auf `/leitung/gruppe` als Leiter*in und als Admin.

Alle Befehle laufen in `apps/web`.

---

## Fahrplan für die ganze Spezifikation

Jedes Paket bekommt einen eigenen Plan, geschrieben **nach** dem Merge des vorherigen, damit er die echten Namen verwendet.

| Plan | Inhalt (Spez.-Abschnitt) | Hängt ab von |
|---|---|---|
| **1 · Fundament** (dieser Plan) | Datenmodell Kinder/Gruppen/Personen im Zustand, Stufen GL/Verantwortliche/Admin, Sichtbarkeitsregel, Protokoll-Grundlage (§1, Teile von §6) | – |
| 1b · Test-Anmeldung | Wunsch des Projektinitiators (17.10.): eine Anmeldeseite wie im Echtbetrieb, aber nur mit Knöpfen „Als Admin anmelden“, „Als Jungschar-Verantwortliche*r“, „Als GL“, „Als Elternteil“, „Als Mitglied ab 18“ (ehemaliges Kind mit eigenem Konto; Erwachsene ohne Kind oder Mitgliedschaft bekommen kein Konto), „Als Jugendliche*r“ usw., um alle Rollen und Funktionen durchzutesten. Die Wahl übersteht ein Neuladen (sessionStorage, mit try/catch). Abmelden führt zurück zur Anmeldeseite. Der Rollen-Schalter wird dadurch ersetzt oder bleibt nur als Abkürzung. | 1 |
| 2 · Stammblatt | Kind-Datensatz erweitern (Stammdaten, Erlaubnisse, Abholung, Notfallkarte mit 2 Kontakten, Hinweis), Variante A + Raster + Ausweis, PC Variante F, Vorschläge der GL (§3) | 1 |
| 3 · Gruppe verwalten | Kind anlegen, Einladungs-Link, Gruppen-Code (14 Tage), „Anmeldung wartet“, Wechsel vorschlagen/annehmen, aus Gruppe nehmen, „Ohne Gruppe“, Jahreswechsel, zur Laufzeit angelegte Gruppen auch im Kalender (`Gruppe`-Typ in `termine.ts` öffnen) (§2, §4.1) | 1, 2 |
| 4 · Mein Kind (Eltern/Jugendliche) | `familie.ts` auf die gemeinsamen Kind-Datensätze umstellen (eine Quelle für Eltern und GL), ausfüllen, Einwilligung, Widerruf, zweites Elternteil, 14+-Sichtbarkeit, 18 ohne Konto (§4.2–4.5) | 2, 3 |
| 5 · Verwaltung | Karte im Leitungsraum, Gruppen anlegen/auflösen, GL ernennen, Anfragen, Papierkorb 30 Tage, Papier-Einwilligung, Rechte einschränken, Einteilung auf Zeit (Datenmodell `Einteilung` existiert ab Plan 1, Oberfläche hier) (§1.1, §2.3, §4.4, §5) | 3, 4 |
| 6 · Protokoll | Admin-Protokoll als Zeitleiste, Bündelung, heikle Aktionen, Filter, Kind-Protokoll, Archiv-Hinweis (§6) | 5 |
| 7 · Admin-Übergabe | Antrag, Erinnerungen Tag 1/7/13, Widerspruch, 90-Tage-Sperre, Ursprungs-Admin (§1.2) | 5 |
| 8 · Doku | Konzept 4.2 anpassen, STAND.md, Prüfliste (Prüfliste-Punkte kommen schon mit dem Spec-PR) | alle |

---

## Dateien in Plan 1

| Datei | Aufgabe |
|---|---|
| `src/lib/verwaltung/modell.ts` (neu) | Typen `Stufe`, `Person`, `Verwaltungsgruppe`, `Kind`, `Einteilung`, `ProtokollAktion`, `ProtokollEintrag`; `alterText()` |
| `src/lib/verwaltung/rechte.ts` (neu) | reine Regeln: `eigeneGruppenIds`, `sichtbareGruppen`, `darfKindSehen` |
| `src/lib/verwaltung/rechte.spec.ts` (neu) | Tests der Regeln |
| `src/lib/demo/verwaltung.ts` (neu) | Startdaten `startPersonen`, `startVerwaltungsgruppen`, `startKinder`, `ichIds` |
| `src/lib/demo/verwaltung.spec.ts` (neu) | Tests der Startdaten |
| `src/lib/demo/gruppen.ts` | bleibt nur Quelle für Kinder-Rohdaten und Abzeichen; `gruppen` heißt `kinderRohdaten`, `JungscharGruppe`, `ichLeitung`, `kindName` und `treffen` fallen weg |
| `src/lib/demo/zustand.svelte.ts` | neue Felder `stufe`, `personen`, `gruppen`, `kinder`, `einteilungen`, `protokoll`; `protokollieren()`; `zugriffe`/`zugriffProtokollieren` fallen weg |
| `src/lib/demo/auswahl.svelte.ts` (neu) | Selektoren `ich`, `meineGruppen`, `kinderDerGruppe`, `kindPerId`, `gruppePerId`, `leitungNamen`, `darfIchSehen` |
| `src/lib/demo/auswahl.spec.ts` (neu) | Tests der Selektoren |
| `src/lib/demo/zustand.spec.ts` | Protokoll-Test angepasst |
| `src/lib/demo/anmeldungen.ts` | liest `startKinder` statt `gruppen` |
| `src/lib/demo/konten.ts` | Ansichten `verantwortlich` und `admin` |
| `src/lib/components/RollenSchalter.svelte` | setzt `demo.rolle` **und** `demo.stufe` |
| `src/lib/components/leitung/Anwesenheit.svelte`, `AbzeichenVergeben.svelte`, `InfosSchicken.svelte`, `TerminePlanen.svelte`, `Notfallkarte.svelte` | auf Selektoren umstellen |
| `src/routes/leitung/+page.svelte`, `src/routes/leitung/gruppe/+page.svelte`, `src/routes/leitung/gruppe/[kind]/+page.ts`, `src/routes/leitung/gruppe/[kind]/+page.svelte`, `src/routes/leitung/aktionen/+page.svelte` | auf Selektoren umstellen, Sichtbarkeit in der Seite |
| `src/routes/leitung.e2e.ts`, `src/lib/e2e-hilfen.ts` | neue E2E-Fälle für Verantwortliche/Admin |

---

### Task 1: Modell, Rechte und Startdaten (rein, ohne Zustand)

**Files:**
- Create: `src/lib/verwaltung/modell.ts`
- Create: `src/lib/verwaltung/rechte.ts`
- Create: `src/lib/verwaltung/rechte.spec.ts`
- Create: `src/lib/demo/verwaltung.ts`
- Create: `src/lib/demo/verwaltung.spec.ts`
- Modify: `src/lib/demo/gruppen.ts`

**Interfaces:**
- Consumes: `AllergenId` aus `src/lib/allergene.ts`
- Produces:
  - `type Stufe = 'gl' | 'verantwortlich' | 'admin'`
  - `type Person = { id: string; name: string; stufe: Stufe; ursprung?: boolean }`
  - `type Verwaltungsgruppe = { id: string; name: string; symbol?: string; alterVon: number; alterBis: number; leitung: string[] }` (`leitung` = Person-IDs)
  - `type Kind = { id: string; vorname: string; nachname: string; gruppen: string[]; status: 'aktiv' | 'gesperrt'; notfall: { kontakt: string; telefon: string; allergene: AllergenId[]; hinweis?: string } }`
  - `type Einteilung = { personId: string; kinder: string[]; von: string; bis: string }`
  - `type ProtokollAktion = 'notfallkarte-geoeffnet' | 'abzeichen-vergeben' | 'abzeichen-entfernt' | 'kueche-namen-angesehen'`
  - `type ProtokollEintrag = { id: string; zeit: number; wer: string; aktion: ProtokollAktion; kindId?: string; aktionId?: string; abzeichenId?: string }`
  - `alterText(g: Verwaltungsgruppe): string` → `"8–10 Jahre"`
  - `eigeneGruppenIds(person: Person, gruppen: Verwaltungsgruppe[]): string[]`
  - `sichtbareGruppen(person: Person, gruppen: Verwaltungsgruppe[]): Verwaltungsgruppe[]`
  - `darfKindSehen(person: Person, kind: Kind, gruppen: Verwaltungsgruppe[], einteilungen: Einteilung[], stichtag: string): boolean`
  - `startPersonen: Person[]`, `startVerwaltungsgruppen: Verwaltungsgruppe[]`, `startKinder: Kind[]`, `ichIds: Record<Stufe, string>`
  - `kinderRohdaten` (umbenannt aus `gruppen` in `gruppen.ts`), `abzeichenKatalog`, `startAbzeichen`, `startAnwesenheit` bleiben

- [ ] **Step 1: Typen anlegen**

`src/lib/verwaltung/modell.ts`:

```ts
/**
 * Datenmodell „Gruppen und Kinder verwalten“ (Spez. 2026-10-17). Reine Typen
 * und Helfer, ohne Svelte-Zustand, damit sie ohne Browser testbar sind.
 */
import type { AllergenId } from '../allergene';

/** Stufe einer Person mit Leitungsrolle (Spez. §1). */
export type Stufe = 'gl' | 'verantwortlich' | 'admin';

export type Person = {
	id: string;
	name: string;
	stufe: Stufe;
	/** Ursprungs-Admin: kann andere Admins herabstufen (Spez. §1.2). */
	ursprung?: boolean;
};

export type Verwaltungsgruppe = {
	id: string;
	name: string;
	/** Optionales Symbol, z. B. 🦊 */
	symbol?: string;
	alterVon: number;
	alterBis: number;
	/** Person-IDs der Gruppenleitung. */
	leitung: string[];
};

export type Kind = {
	id: string;
	vorname: string;
	nachname: string;
	/** Gruppen-IDs; ein Kind kann in mehreren Gruppen sein. */
	gruppen: string[];
	/** „gesperrt“: von der GL als „nicht mehr dabei“ gemeldet (Spez. §5). */
	status: 'aktiv' | 'gesperrt';
	notfall: {
		kontakt: string;
		telefon: string;
		allergene: AllergenId[];
		hinweis?: string;
	};
};

/** Einteilung auf Zeit, z. B. fürs Lager (Spez. §1). Tage inklusive. */
export type Einteilung = {
	personId: string;
	kinder: string[];
	von: string;
	bis: string;
};

export type ProtokollAktion =
	| 'notfallkarte-geoeffnet'
	| 'abzeichen-vergeben'
	| 'abzeichen-entfernt'
	| 'kueche-namen-angesehen';

/** Ein Eintrag im Protokoll: wer, was, wann, bei wem. Nie der Inhalt (Spez. §6). */
export type ProtokollEintrag = {
	id: string;
	zeit: number;
	/** Person-ID */
	wer: string;
	aktion: ProtokollAktion;
	kindId?: string;
	aktionId?: string;
	abzeichenId?: string;
};

/** „8–10 Jahre“ */
export const alterText = (g: Verwaltungsgruppe): string => `${g.alterVon}–${g.alterBis} Jahre`;
```

- [ ] **Step 2: Failing Tests für die Rechte schreiben**

`src/lib/verwaltung/rechte.spec.ts`:

```ts
import { describe, expect, it } from 'vitest';
import type { Einteilung, Kind, Person, Verwaltungsgruppe } from './modell';
import { darfKindSehen, eigeneGruppenIds, sichtbareGruppen } from './rechte';

const gl: Person = { id: 'p-gl', name: 'Gina', stufe: 'gl' };
const verantwortlich: Person = { id: 'p-v', name: 'Vera', stufe: 'verantwortlich' };
const admin: Person = { id: 'p-a', name: 'Ada', stufe: 'admin', ursprung: true };

const gruppen: Verwaltungsgruppe[] = [
	{ id: 'a', name: 'A', alterVon: 8, alterBis: 10, leitung: ['p-gl'] },
	{ id: 'b', name: 'B', alterVon: 6, alterBis: 7, leitung: ['p-x'] }
];

const kind = (id: string, gruppenIds: string[], status: Kind['status'] = 'aktiv'): Kind => ({
	id,
	vorname: id,
	nachname: 'Test',
	gruppen: gruppenIds,
	status,
	notfall: { kontakt: 'Mama', telefon: '0000 000 00 01', allergene: [] }
});

describe('Rechte: Gruppen', () => {
	it('kennt die eigenen Gruppen einer GL', () => {
		expect(eigeneGruppenIds(gl, gruppen)).toEqual(['a']);
	});

	it('zeigt der GL nur die eigenen, Verantwortlichen und Admin alle Gruppen', () => {
		expect(sichtbareGruppen(gl, gruppen).map((g) => g.id)).toEqual(['a']);
		expect(sichtbareGruppen(verantwortlich, gruppen).map((g) => g.id)).toEqual(['a', 'b']);
		expect(sichtbareGruppen(admin, gruppen).map((g) => g.id)).toEqual(['a', 'b']);
	});
});

describe('Rechte: Kind sehen (Spez. §1)', () => {
	const ohne: Einteilung[] = [];

	it('GL sieht Kinder der eigenen Gruppe', () => {
		expect(darfKindSehen(gl, kind('k1', ['a']), gruppen, ohne, '2026-10-17')).toBe(true);
	});

	it('GL sieht Kinder, die auch in der eigenen Gruppe sind', () => {
		expect(darfKindSehen(gl, kind('k2', ['b', 'a']), gruppen, ohne, '2026-10-17')).toBe(true);
	});

	it('GL sieht keine fremden Kinder', () => {
		expect(darfKindSehen(gl, kind('k3', ['b']), gruppen, ohne, '2026-10-17')).toBe(false);
	});

	it('GL sieht fremde Kinder nur während einer Einteilung', () => {
		const lager: Einteilung[] = [
			{ personId: 'p-gl', kinder: ['k3'], von: '2027-07-12', bis: '2027-07-18' }
		];
		const k = kind('k3', ['b']);
		expect(darfKindSehen(gl, k, gruppen, lager, '2027-07-11')).toBe(false);
		expect(darfKindSehen(gl, k, gruppen, lager, '2027-07-12')).toBe(true);
		expect(darfKindSehen(gl, k, gruppen, lager, '2027-07-18')).toBe(true);
		expect(darfKindSehen(gl, k, gruppen, lager, '2027-07-19')).toBe(false);
	});

	it('Einteilungen anderer Personen zählen nicht', () => {
		const fremd: Einteilung[] = [
			{ personId: 'p-anders', kinder: ['k3'], von: '2026-01-01', bis: '2026-12-31' }
		];
		expect(darfKindSehen(gl, kind('k3', ['b']), gruppen, fremd, '2026-10-17')).toBe(false);
	});

	it('GL sieht gesperrte Kinder nicht mehr, auch in der eigenen Gruppe', () => {
		expect(darfKindSehen(gl, kind('k4', ['a'], 'gesperrt'), gruppen, ohne, '2026-10-17')).toBe(
			false
		);
	});

	it('Verantwortliche und Admin sehen alle Kinder, auch gesperrte', () => {
		const k = kind('k5', ['b'], 'gesperrt');
		expect(darfKindSehen(verantwortlich, k, gruppen, ohne, '2026-10-17')).toBe(true);
		expect(darfKindSehen(admin, k, gruppen, ohne, '2026-10-17')).toBe(true);
	});
});
```

- [ ] **Step 3: Test laufen lassen, er muss fehlschlagen**

Run: `npx vitest --run --project server src/lib/verwaltung/rechte.spec.ts`
Expected: FAIL, weil `./rechte` nicht existiert („Failed to resolve import“ bzw. „Cannot find module“).

- [ ] **Step 4: Rechte umsetzen**

`src/lib/verwaltung/rechte.ts`:

```ts
/**
 * Wer sieht was (Spez. §1). Reine Funktionen: Der Stichtag kommt immer von
 * außen, damit die Regeln ohne Uhrzeit testbar sind.
 */
import type { Einteilung, Kind, Person, Verwaltungsgruppe } from './modell';

/** Gruppen, die eine Person leitet. */
export function eigeneGruppenIds(person: Person, gruppen: Verwaltungsgruppe[]): string[] {
	return gruppen.filter((g) => g.leitung.includes(person.id)).map((g) => g.id);
}

/** GL sehen ihre Gruppen, Verantwortliche und Admin alle. */
export function sichtbareGruppen(
	person: Person,
	gruppen: Verwaltungsgruppe[]
): Verwaltungsgruppe[] {
	if (person.stufe !== 'gl') return gruppen;
	return gruppen.filter((g) => g.leitung.includes(person.id));
}

/**
 * GL: Kinder der eigenen Gruppen und Kinder, für die man am Stichtag
 * eingeteilt ist; gesperrte Kinder nie. Verantwortliche und Admin: alle.
 */
export function darfKindSehen(
	person: Person,
	kind: Kind,
	gruppen: Verwaltungsgruppe[],
	einteilungen: Einteilung[],
	stichtag: string
): boolean {
	if (person.stufe !== 'gl') return true;
	if (kind.status === 'gesperrt') return false;
	const eigene = eigeneGruppenIds(person, gruppen);
	if (kind.gruppen.some((g) => eigene.includes(g))) return true;
	return einteilungen.some(
		(e) =>
			e.personId === person.id &&
			e.kinder.includes(kind.id) &&
			e.von <= stichtag &&
			stichtag <= e.bis
	);
}
```

- [ ] **Step 5: Test laufen lassen, er muss bestehen**

Run: `npx vitest --run --project server src/lib/verwaltung/rechte.spec.ts`
Expected: PASS (9 Tests).

- [ ] **Step 6: `gruppen.ts` auf Rohdaten reduzieren**

In `src/lib/demo/gruppen.ts`:
- Den Kopfkommentar ersetzen durch:

```ts
/**
 * Rohdaten der Fantasie-Kinder und Abzeichen (Testversion). Alle Namen, Kontakte
 * und Gesundheitsangaben sind erfunden, Telefonnummern sind keine echten Nummern.
 * Gruppen, Personen und Kinder für die App entstehen daraus in ./verwaltung.ts.
 */
```

- `export type Kind = {...}` ersetzen durch einen internen Rohdaten-Typ:

```ts
type RohKind = {
	id: string;
	vorname: string;
	nachname: string;
	notfall: {
		kontakt: string;
		telefon: string;
		allergene: AllergenId[];
		hinweis?: string;
	};
};
```

- `export type JungscharGruppe`, `export const ichLeitung` und `export const kindName` löschen.
- `export const gruppen: JungscharGruppe[] = [` ersetzen durch `export const kinderRohdaten: { gruppe: 'fuechse' | 'wichtel'; kinder: RohKind[] }[] = [`.
- In beiden Einträgen nur `id` (umbenannt in `gruppe`) und `kinder` behalten; `name`, `alter`, `treffen`, `leitung` löschen. Der Füchse-Eintrag beginnt also mit `{ gruppe: 'fuechse', kinder: [`, der Wichtel-Eintrag mit `{ gruppe: 'wichtel', kinder: [`. Die Kinder bleiben unverändert.

- [ ] **Step 7: Failing Test für die Startdaten schreiben**

`src/lib/demo/verwaltung.spec.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { ichIds, startKinder, startPersonen, startVerwaltungsgruppen } from './verwaltung';

describe('Startdaten der Verwaltung', () => {
	it('hat für jede Stufe eine Person, Johanna ist Ursprungs-Admin', () => {
		const person = (id: string) => startPersonen.find((p) => p.id === id)!;
		expect(person(ichIds.gl)).toMatchObject({ name: 'Katrin', stufe: 'gl' });
		expect(person(ichIds.verantwortlich)).toMatchObject({
			name: 'Theresa',
			stufe: 'verantwortlich'
		});
		expect(person(ichIds.admin)).toMatchObject({ name: 'Johanna', stufe: 'admin', ursprung: true });
	});

	it('übernimmt Füchse und Wichtel mit Leitung', () => {
		expect(startVerwaltungsgruppen.map((g) => [g.id, g.name, g.leitung])).toEqual([
			['fuechse', 'Füchse', ['p-katrin', 'p-michael']],
			['wichtel', 'Wichtel', ['p-sarah', 'p-lukas']]
		]);
	});

	it('übernimmt alle 14 Kinder mit ihrer Gruppe, alle aktiv', () => {
		expect(startKinder).toHaveLength(14);
		expect(startKinder.find((k) => k.id === 'k-anna-k')).toMatchObject({
			vorname: 'Anna',
			nachname: 'Kraml',
			gruppen: ['fuechse'],
			status: 'aktiv'
		});
		expect(startKinder.find((k) => k.id === 'k-ida')?.gruppen).toEqual(['wichtel']);
		expect(startKinder.every((k) => k.status === 'aktiv')).toBe(true);
	});

	it('jede Leitungsperson gibt es auch als Person', () => {
		const ids = startPersonen.map((p) => p.id);
		for (const g of startVerwaltungsgruppen) for (const l of g.leitung) expect(ids).toContain(l);
	});
});
```

- [ ] **Step 8: Test laufen lassen, er muss fehlschlagen**

Run: `npx vitest --run --project server src/lib/demo/verwaltung.spec.ts`
Expected: FAIL, Modul `./verwaltung` fehlt.

- [ ] **Step 9: Startdaten umsetzen**

`src/lib/demo/verwaltung.ts`:

```ts
/**
 * Startdaten „Gruppen und Kinder verwalten“ (Testversion, alles erfunden).
 * Im Echtbetrieb kommen Personen, Gruppen und Kinder aus dem Backend (#38).
 */
import type { Kind, Person, Stufe, Verwaltungsgruppe } from '../verwaltung/modell';
import { kinderRohdaten } from './gruppen';

export const startPersonen: Person[] = [
	{ id: 'p-katrin', name: 'Katrin', stufe: 'gl' },
	{ id: 'p-michael', name: 'Michael', stufe: 'gl' },
	{ id: 'p-sarah', name: 'Sarah', stufe: 'gl' },
	{ id: 'p-lukas', name: 'Lukas', stufe: 'gl' },
	{ id: 'p-theresa', name: 'Theresa', stufe: 'verantwortlich' },
	{ id: 'p-johanna', name: 'Johanna', stufe: 'admin', ursprung: true }
];

export const startVerwaltungsgruppen: Verwaltungsgruppe[] = [
	{
		id: 'fuechse',
		name: 'Füchse',
		symbol: '🦊',
		alterVon: 8,
		alterBis: 10,
		leitung: ['p-katrin', 'p-michael']
	},
	{
		id: 'wichtel',
		name: 'Wichtel',
		symbol: '🍄',
		alterVon: 6,
		alterBis: 7,
		leitung: ['p-sarah', 'p-lukas']
	}
];

export const startKinder: Kind[] = kinderRohdaten.flatMap(({ gruppe, kinder }) =>
	kinder.map((k) => ({ ...k, gruppen: [gruppe], status: 'aktiv' as const }))
);

/** Als wer man die Testversion je Stufe ansieht. */
export const ichIds: Record<Stufe, string> = {
	gl: 'p-katrin',
	verantwortlich: 'p-theresa',
	admin: 'p-johanna'
};
```

- [ ] **Step 10: Tests laufen lassen**

Run: `npx vitest --run --project server src/lib/demo/verwaltung.spec.ts src/lib/verwaltung/rechte.spec.ts`
Expected: PASS.

`npm run check` meldet jetzt noch Fehler in den Dateien, die `gruppen`, `ichLeitung`, `JungscharGruppe`, `Kind` aus `gruppen.ts` importieren. Die behebt Task 2. Deshalb wird Task 1 **nicht allein** committet, sondern zusammen mit Task 2.

---

### Task 2: Zustand, Selektoren und alle Leser umstellen

**Files:**
- Modify: `src/lib/demo/zustand.svelte.ts`
- Create: `src/lib/demo/auswahl.svelte.ts`
- Create: `src/lib/demo/auswahl.spec.ts`
- Modify: `src/lib/demo/zustand.spec.ts:98-102`
- Modify: `src/lib/demo/anmeldungen.ts:8,88-89`
- Modify: `src/lib/components/leitung/Anwesenheit.svelte`, `AbzeichenVergeben.svelte`, `InfosSchicken.svelte`, `TerminePlanen.svelte`, `Notfallkarte.svelte`
- Modify: `src/routes/leitung/+page.svelte`, `src/routes/leitung/gruppe/+page.svelte`, `src/routes/leitung/gruppe/[kind]/+page.ts`, `src/routes/leitung/gruppe/[kind]/+page.svelte`, `src/routes/leitung/aktionen/+page.svelte`

**Interfaces:**
- Consumes: alles aus Task 1
- Produces:
  - `demo.stufe: Stufe` (Start `'gl'`), `demo.personen: Person[]`, `demo.gruppen: Verwaltungsgruppe[]`, `demo.kinder: Kind[]`, `demo.einteilungen: Einteilung[]` (Start leer), `demo.protokoll: ProtokollEintrag[]` (Start leer)
  - `protokollieren(aktion: ProtokollAktion, ziel?: { kindId?: string; aktionId?: string; abzeichenId?: string }): void`
  - `notfallkarteOeffnen(kindId: string): void` (bleibt, schreibt ins Protokoll)
  - `kuecheNamenAnsehen(aktionId: string): void` (ersetzt `zugriffProtokollieren`)
  - In `auswahl.svelte.ts`: `ich(): Person`, `meineGruppen(): Verwaltungsgruppe[]`, `kinderDerGruppe(gruppeId: string): Kind[]` (nur aktive), `kindPerId(id: string): Kind | undefined`, `gruppePerId(id: string): Verwaltungsgruppe | undefined`, `leitungNamen(g: Verwaltungsgruppe): string[]`, `darfIchSehen(kind: Kind, stichtag: string): boolean`

- [ ] **Step 1: Failing Tests für Selektoren und Protokoll schreiben**

`src/lib/demo/auswahl.spec.ts`:

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import {
	darfIchSehen,
	gruppePerId,
	ich,
	kindPerId,
	kinderDerGruppe,
	leitungNamen,
	meineGruppen
} from './auswahl.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

describe('Selektoren der Verwaltung', () => {
	beforeEach(() => demoZuruecksetzen());

	it('ich richtet sich nach der Stufe', () => {
		expect(ich().name).toBe('Katrin');
		demo.stufe = 'admin';
		expect(ich().name).toBe('Johanna');
	});

	it('GL sieht ihre Gruppe, Verantwortliche alle', () => {
		expect(meineGruppen().map((g) => g.id)).toEqual(['fuechse']);
		demo.stufe = 'verantwortlich';
		expect(meineGruppen().map((g) => g.id)).toEqual(['fuechse', 'wichtel']);
	});

	it('liefert die aktiven Kinder einer Gruppe', () => {
		expect(kinderDerGruppe('fuechse')).toHaveLength(9);
		kindPerId('k-lena')!.status = 'gesperrt';
		expect(kinderDerGruppe('fuechse')).toHaveLength(8);
	});

	it('nennt die Leitung mit Namen', () => {
		expect(leitungNamen(gruppePerId('wichtel')!)).toEqual(['Sarah', 'Lukas']);
	});

	it('GL sieht fremde Kinder nicht, Admin schon', () => {
		const ida = kindPerId('k-ida')!;
		expect(darfIchSehen(ida, '2026-10-17')).toBe(false);
		demo.stufe = 'admin';
		expect(darfIchSehen(ida, '2026-10-17')).toBe(true);
	});
});
```

In `src/lib/demo/zustand.spec.ts` den Test „protokolliert jeden Blick auf eine Notfallkarte“ (Zeilen 98–102) ersetzen durch:

```ts
	it('protokolliert jeden Blick auf eine Notfallkarte mit Person und Kind', () => {
		notfallkarteOeffnen('k-ben');
		expect(demo.protokoll).toHaveLength(1);
		expect(demo.protokoll[0]).toMatchObject({
			wer: 'p-katrin',
			aktion: 'notfallkarte-geoeffnet',
			kindId: 'k-ben'
		});
	});

	it('protokolliert als die Person der aktuellen Stufe', () => {
		demo.stufe = 'admin';
		notfallkarteOeffnen('k-ida');
		expect(demo.protokoll[0].wer).toBe('p-johanna');
	});

	it('protokolliert vergebene und entfernte Abzeichen je Kind', () => {
		abzeichenVergeben('rallye', ['k-lena', 'k-clara']);
		abzeichenEntfernen('k-lena', 'rallye');
		expect(demo.protokoll.map((e) => [e.aktion, e.kindId, e.abzeichenId])).toEqual([
			['abzeichen-vergeben', 'k-clara', 'rallye'],
			['abzeichen-entfernt', 'k-lena', 'rallye']
		]);
	});

	it('setzt Stufe, Kinder und Protokoll beim Zurücksetzen zurück', () => {
		demo.stufe = 'admin';
		demo.kinder[0].status = 'gesperrt';
		notfallkarteOeffnen('k-ben');
		demoZuruecksetzen();
		expect(demo.stufe).toBe('gl');
		expect(demo.kinder[0].status).toBe('aktiv');
		expect(demo.protokoll).toEqual([]);
	});
```

- [ ] **Step 2: Tests laufen lassen, sie müssen fehlschlagen**

Run: `npx vitest --run --project server src/lib/demo/auswahl.spec.ts src/lib/demo/zustand.spec.ts`
Expected: FAIL (`auswahl.svelte` fehlt, `demo.protokoll` ist `undefined`).

- [ ] **Step 3: Zustand erweitern**

In `src/lib/demo/zustand.svelte.ts`:

Import-Zeile `import { ichLeitung, startAbzeichen, startAnwesenheit } from './gruppen';` ersetzen durch:

```ts
import { startAbzeichen, startAnwesenheit } from './gruppen';
import { ichIds, startKinder, startPersonen, startVerwaltungsgruppen } from './verwaltung';
import type {
	Einteilung,
	Kind,
	Person,
	ProtokollAktion,
	ProtokollEintrag,
	Stufe,
	Verwaltungsgruppe
} from '../verwaltung/modell';
```

In `startzustand()` die Zeilen

```ts
		/** Protokoll: wer hat wann welche Notfallkarte geöffnet (Konzept V13). */
		zugriffe: [] as { was: string; wer: string; zeit: number }[],
```

ersetzen durch:

```ts
		/** Stufe der Leitungsansicht (Testversion: über den Rollen-Schalter). */
		stufe: 'gl' as Stufe,
		personen: structuredClone(startPersonen) as Person[],
		gruppen: structuredClone(startVerwaltungsgruppen) as Verwaltungsgruppe[],
		kinder: structuredClone(startKinder) as Kind[],
		/** Einteilungen auf Zeit (Lager, Aktion); Oberfläche kommt mit Paket 5. */
		einteilungen: [] as Einteilung[],
		/** Wer hat was wann bei wem gemacht (Spez. §6). Nie der Inhalt. */
		protokoll: [] as ProtokollEintrag[],
```

Die Funktionen `zugriffProtokollieren` und `notfallkarteOeffnen` (samt Kommentaren) ersetzen durch:

```ts
let protokollNummer = 0;

/** Einen Eintrag ins Protokoll schreiben, als die Person der aktuellen Stufe. */
export function protokollieren(
	aktion: ProtokollAktion,
	ziel: { kindId?: string; aktionId?: string; abzeichenId?: string } = {}
): void {
	demo.protokoll.push({
		id: `pr-${++protokollNummer}`,
		zeit: Date.now(),
		wer: ichIds[demo.stufe],
		aktion,
		...ziel
	});
}

/** Blick auf eine Notfallkarte (Konzept V13, Spez. §6: Routine, aber protokolliert). */
export function notfallkarteOeffnen(kindId: string): void {
	protokollieren('notfallkarte-geoeffnet', { kindId });
}

/** Namen zu den Allergien in der Küchenübersicht angesehen. */
export function kuecheNamenAnsehen(aktionId: string): void {
	protokollieren('kueche-namen-angesehen', { aktionId });
}
```

In `abzeichenVergeben` nach `neu++;` einfügen:

```ts
			protokollieren('abzeichen-vergeben', { kindId: kind, abzeichenId });
```

`abzeichenEntfernen` ersetzen durch:

```ts
/** Leitung: Abzeichen wieder entfernen (mit Rückfrage, die Familie sieht es). */
export function abzeichenEntfernen(kindId: string, abzeichenId: string): void {
	const liste = demo.abzeichen[kindId];
	if (!liste?.includes(abzeichenId)) return;
	demo.abzeichen[kindId] = liste.filter((a) => a !== abzeichenId);
	protokollieren('abzeichen-entfernt', { kindId, abzeichenId });
}
```

Hinweis: `protokollieren` steht im Datei-Text **nach** `abzeichenVergeben`? Funktionsdeklarationen werden gehoben, die Reihenfolge ist egal. `protokollNummer` ist ein `let` auf Modulebene und wird erst beim Aufruf gelesen, das ist ebenfalls unkritisch.

- [ ] **Step 4: Selektoren anlegen**

`src/lib/demo/auswahl.svelte.ts`:

```ts
/**
 * Lesende Zugriffe auf Gruppen, Kinder und Personen im Demo-Zustand. Die
 * Regeln selbst stehen rein in ../verwaltung/rechte.ts.
 */
import type { Kind, Person, Verwaltungsgruppe } from '../verwaltung/modell';
import { darfKindSehen, sichtbareGruppen } from '../verwaltung/rechte';
import { ichIds } from './verwaltung';
import { demo } from './zustand.svelte';

/** Die Person, als die man die Leitungsansicht gerade sieht. */
export const ich = (): Person => demo.personen.find((p) => p.id === ichIds[demo.stufe])!;

export const meineGruppen = (): Verwaltungsgruppe[] => sichtbareGruppen(ich(), demo.gruppen);

export const gruppePerId = (id: string): Verwaltungsgruppe | undefined =>
	demo.gruppen.find((g) => g.id === id);

export const kindPerId = (id: string): Kind | undefined => demo.kinder.find((k) => k.id === id);

/** Aktive Kinder einer Gruppe, in der Reihenfolge der Startdaten. */
export const kinderDerGruppe = (gruppeId: string): Kind[] =>
	demo.kinder.filter((k) => k.status === 'aktiv' && k.gruppen.includes(gruppeId));

export const leitungNamen = (g: Verwaltungsgruppe): string[] =>
	g.leitung.map((id) => demo.personen.find((p) => p.id === id)?.name ?? id);

export const darfIchSehen = (kind: Kind, stichtag: string): boolean =>
	darfKindSehen(ich(), kind, demo.gruppen, demo.einteilungen, stichtag);
```

- [ ] **Step 5: Unit-Tests laufen lassen**

Run: `npx vitest --run --project server src/lib/demo/auswahl.spec.ts src/lib/demo/zustand.spec.ts`
Expected: PASS.

- [ ] **Step 6: `anmeldungen.ts` umstellen**

Zeile 8 `import { gruppen as jungschargruppen } from './gruppen';` ersetzen durch:

```ts
import { startKinder, startVerwaltungsgruppen } from './verwaltung';
```

Zeilen 88–90 (die `bekannt`-Berechnung) ersetzen durch:

```ts
		const bekannt = startKinder
			.map((k) => ({
				gruppe: startVerwaltungsgruppen.find((g) => g.id === k.gruppen[0])!.name,
				kind: k
			}))
			.find((x) => x.kind.vorname === vorname);
```

- [ ] **Step 7: Komponenten der Leitung umstellen**

`src/lib/components/leitung/Notfallkarte.svelte`: `import type { Kind } from '#lib/demo/gruppen.ts';` → `import type { Kind } from '#lib/verwaltung/modell.ts';`. Den Text `'Öffnen (wird protokolliert)'` durch `'Öffnen'` ersetzen und im Kopfkommentar „jedes Öffnen wird protokolliert“ stehen lassen (Spez. §3.4: Hinweis am Knopf fällt weg, protokolliert wird weiter).

`src/lib/components/leitung/Anwesenheit.svelte`:
- `import type { JungscharGruppe } from '#lib/demo/gruppen.ts';` → `import type { Verwaltungsgruppe } from '#lib/verwaltung/modell.ts';` und zusätzlich `import { kinderDerGruppe } from '#lib/demo/auswahl.svelte.ts';`
- `let { gruppe }: { gruppe: JungscharGruppe } = $props();` → `let { gruppe }: { gruppe: Verwaltungsgruppe } = $props();`
- direkt darunter einfügen: `const kinder = $derived(kinderDerGruppe(gruppe.id));`
- alle `gruppe.kinder` in der Datei durch `kinder` ersetzen (Zeilen 20, 40, 43, 69, 72).

`src/lib/components/leitung/AbzeichenVergeben.svelte`:
- `import { abzeichenKatalog, gruppen, ichLeitung } from '#lib/demo/gruppen.ts';` → `import { abzeichenKatalog } from '#lib/demo/gruppen.ts';` und `import { kinderDerGruppe, meineGruppen as sichtbar } from '#lib/demo/auswahl.svelte.ts';`
- `const meineGruppen = gruppen.filter((g) => ichLeitung.gruppen.includes(g.id));` → `const meineGruppen = $derived(sichtbar());`
- `let gruppeId = $state(meineGruppen[0].id);` → `let gruppeId = $state(sichtbar()[0].id);`
- nach `const gruppe = ...` einfügen: `const kinder = $derived(kinderDerGruppe(gruppeId));`
- alle `gruppe.kinder` durch `kinder` ersetzen (Zeilen 16, 28, 100, 130).

`src/lib/components/leitung/InfosSchicken.svelte`:
- `import { gruppen, ichLeitung } from '#lib/demo/gruppen.ts';` → `import { ich, kinderDerGruppe, leitungNamen, meineGruppen as sichtbar } from '#lib/demo/auswahl.svelte.ts';`
- `const meineGruppen = gruppen.filter(...)` → `const meineGruppen = $derived(sichtbar());`
- `let gruppeId = $state(meineGruppen[0].id);` → `let gruppeId = $state(sichtbar()[0].id);`
- `infoSenden(eingabe, gruppeId, ichLeitung.name);` → `infoSenden(eingabe, gruppeId as GruppenInfo['gruppe'], ich().name);`
- Zeile 75: `{gruppe.kinder.length} Familien · sichtbar für die Leitung {gruppe.leitung.join(' und ')}` → `{kinderDerGruppe(gruppe.id).length} Familien · sichtbar für die Leitung {leitungNamen(gruppe).join(' und ')}`
- Zeile 146: `{gruppe.kinder.length}` → `{kinderDerGruppe(gruppe.id).length}`

`src/lib/components/leitung/TerminePlanen.svelte`:
- `import { gruppen, ichLeitung } from '#lib/demo/gruppen.ts';` → `import { meineGruppen as sichtbar } from '#lib/demo/auswahl.svelte.ts';`
- `const meineGruppen = gruppen.filter(...)` → `const meineGruppen = $derived(sichtbar());`
- `let gruppeId = $state(meineGruppen[0].id);` → `let gruppeId = $state(sichtbar()[0].id);`
- `terminAnlegen(eingabe, gruppeId);` → `terminAnlegen(eingabe, gruppeId as Gruppe);` und `type Gruppe` aus `#lib/demo/termine.ts` mit importieren, falls noch nicht vorhanden.
- Zeile 75 `(ichLeitung.gruppen as string[]).includes(t.gruppe)` → `meineGruppen.some((g) => g.id === t.gruppe)`

Hinweis zu den Casts: Der Kalender kennt bis Paket 3 nur die festen Gruppen `fuechse | wichtel | minis | pfarre | aktion`. Die Startgruppen haben genau diese IDs, deshalb ist der Cast hier sicher. Paket 3 öffnet den Typ.

- [ ] **Step 8: Seiten der Leitung umstellen**

`src/routes/leitung/+page.svelte`:
- `import { gruppen, ichLeitung } from '#lib/demo/gruppen.ts';` → `import { kinderDerGruppe, meineGruppen } from '#lib/demo/auswahl.svelte.ts';` und `import { alterText } from '#lib/verwaltung/modell.ts';`
- `const gruppe = gruppen.find((g) => g.id === ichLeitung.gruppen[0])!;` ersetzen durch:

```ts
	const gruppenListe = $derived(meineGruppen());
	const gruppe = $derived(gruppenListe[0]);
	const anzahlKinder = $derived(
		gruppenListe.reduce((summe, g) => summe + kinderDerGruppe(g.id).length, 0)
	);
```

- `anwesenheitOffen(demo.termine, demo.anwesenheit, ichLeitung.gruppen, heute)` → `anwesenheitOffen(demo.termine, demo.anwesenheit, gruppenListe.map((g) => g.id), heute)`
- In der Bereichskarte `titel: \`Gruppe ${gruppe.name}\`` → `titel: gruppenListe.length === 1 ? \`Gruppe ${gruppe.name}\` : 'Gruppen'` und beide `gruppe.kinder.length` → `anzahlKinder`.
- Zeile 102 `untertitel="Gruppe {gruppe.name} · {gruppe.alter} · {gruppe.treffen}"` → `untertitel={gruppenListe.length === 1 ? \`Gruppe ${gruppe.name} · ${alterText(gruppe)}\` : \`${gruppenListe.length} Gruppen\`}`

`src/routes/leitung/gruppe/+page.svelte`:
- `import { gruppen, ichLeitung } from '#lib/demo/gruppen.ts';` → `import { kinderDerGruppe, leitungNamen, meineGruppen } from '#lib/demo/auswahl.svelte.ts';` und `import { alterText } from '#lib/verwaltung/modell.ts';`
- Zeilen 23–25 ersetzen durch:

```ts
	// GL sehen ihre Gruppe(n), Verantwortliche und Admin alle (Spez. §1).
	const gruppenListe = $derived(meineGruppen());
	let gruppeId = $state(meineGruppen()[0].id);
	const gruppe = $derived(gruppenListe.find((g) => g.id === gruppeId) ?? gruppenListe[0]);
	const kinder = $derived(kinderDerGruppe(gruppe.id));
	const namen = $derived(anzeigeNamen(kinder));
```

- `untertitel="{gruppe.alter} · {gruppe.treffen} · Leitung {gruppe.leitung.join(' und ')}"` → `untertitel="{alterText(gruppe)} · Leitung {leitungNamen(gruppe).join(' und ')}"`
- Vor `<div class="werkzeug">` einfügen (nur bei mehreren Gruppen):

```svelte
{#if gruppenListe.length > 1}
	<div class="werkzeug">
		<Umschalter
			bezeichnung="Gruppe"
			optionen={gruppenListe.map((g) => ({ id: g.id, label: g.name }))}
			bind:wert={gruppeId}
		/>
	</div>
{/if}
```

- `{ id: 'kinder', label: \`Kinder (${gruppe.kinder.length})\` }` → `{ id: 'kinder', label: \`Kinder (${kinder.length})\` }`
- `{#each gruppe.kinder as kind (kind.id)}` → `{#each kinder as kind (kind.id)}`
- `<Anwesenheit {gruppe} />` → `{#key gruppe.id}<Anwesenheit {gruppe} />{/key}` (die Vorauswahl der Stunde soll beim Gruppenwechsel neu starten)
- Im InfoBox-Text „Jeder Blick auf eine Notfallkarte wird protokolliert.“ löschen (Spez. §3.4). Der erste Satz bleibt.

`src/routes/leitung/gruppe/[kind]/+page.ts` komplett ersetzen:

```ts
import { startKinder } from '#lib/demo/verwaltung.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Vorab gebaut werden die Seiten aller Start-Kinder. Später angelegte Kinder
// erreicht man in der App (clientseitige Navigation). Ob man ein Kind sehen
// darf, prüft die Seite selbst, weil das von der Rolle abhängt (Spez. §1).
export const entries: EntryGenerator = () => startKinder.map((k) => ({ kind: k.id }));

export const load: PageLoad = ({ params }) => ({ kindId: params.kind });
```

`src/routes/leitung/gruppe/[kind]/+page.svelte`, Skriptteil:
- `import { abzeichenKatalog, gruppen } from '#lib/demo/gruppen.ts';` → `import { abzeichenKatalog } from '#lib/demo/gruppen.ts';` und `import { darfIchSehen, gruppePerId, kindPerId } from '#lib/demo/auswahl.svelte.ts';`
- Zeilen 20–21 ersetzen durch:

```ts
	const heute = demoStichtag(tagSchluessel(new Date()));
	const gefunden = $derived(kindPerId(data.kindId));
	const sichtbar = $derived(gefunden && darfIchSehen(gefunden, heute) ? gefunden : undefined);
	const kind = $derived(sichtbar!);
	const gruppe = $derived(sichtbar ? gruppePerId(sichtbar.gruppen[0])! : undefined!);
```

  und die alte Zeile `const heute = demoStichtag(tagSchluessel(new Date()));` (bisher Zeile 22) löschen.
- Den gesamten Markup-Teil (ab `<svelte:head>` bis vor `<style>`) in ein `{#if sichtbar} … {:else} … {/if}` legen. Der `{:else}`-Zweig:

```svelte
{:else}
	<svelte:head><title>Kind · Jungschar-Hub</title></svelte:head>
	<SeitenKopf ueber="Leitungsraum" titel="Kind nicht sichtbar" />
	<Leer
		titel={gefunden ? 'Dieses Kind gehört nicht zu deiner Gruppe.' : 'Dieses Kind gibt es nicht.'}
		text="Kinder anderer Gruppen siehst du nur, wenn du für einen gemeinsamen Termin eingeteilt bist."
	/>
{/if}
```

  (`<svelte:head>` darf nicht in `{#if}` stehen: Den vorhandenen `<svelte:head>` deshalb vor das `{#if}` ziehen und als Titel `{sichtbar ? \`${kind.vorname} · Gruppe ${gruppe.name}\` : 'Kind'} · Jungschar-Hub` setzen; im `{:else}`-Zweig keinen zweiten `<svelte:head>` einfügen.)

`src/routes/leitung/aktionen/+page.svelte`:
- `import { zugriffProtokollieren } from '#lib/demo/zustand.svelte.ts';` → `import { kuecheNamenAnsehen } from '#lib/demo/zustand.svelte.ts';`
- `zugriffProtokollieren(\`kueche:${aktionId}\`);` → `kuecheNamenAnsehen(aktionId);`
- Im Hinweistext (bisher Zeile 132) „Der Zugriff wird protokolliert.“ löschen.

Der Projektinitiator will den Hinweis „wird protokolliert“ **nirgends** in der Oberfläche (17.10.). Protokolliert wird weiter, das steht einmal in der Datenschutzinfo. Zum Schluss prüfen:

Run: `grep -rn "protokolliert" src --include=*.svelte`
Expected: Treffer nur noch in Code-Kommentaren, nicht in sichtbarem Text. Ein E2E-Test, der den Text sucht, wird angepasst.

- [ ] **Step 9: Typen und Lint prüfen**

Run: `npm run check`
Expected: `0 errors`. Falls noch eine Datei `gruppen`, `ichLeitung`, `JungscharGruppe` oder `kindName` aus `#lib/demo/gruppen.ts` importiert, mit `grep -rn "ichLeitung\|JungscharGruppe\|kindName\|from '#lib/demo/gruppen.ts'" src` suchen und nach dem Muster aus Step 7 umstellen.

Run: `npm run lint`
Expected: keine Fehler (sonst `npm run format` und erneut prüfen).

- [ ] **Step 10: Alle Unit-Tests**

Run: `npx vitest --run`
Expected: alle PASS.

- [ ] **Step 11: E2E-Test für Sichtbarkeit anpassen**

In `src/routes/leitung.e2e.ts` den Test „Kind-Detail gibt es nur für Kinder der eigenen Gruppe“ unverändert lassen (der Text „Dieses Kind gehört nicht zu deiner Gruppe.“ bleibt). Im Test „Kind-Detail: voller Name, Notfallkarte protokolliert …“ bleibt `getByRole('button', { name: /Notfallkarte/ })` gültig.

- [ ] **Step 12: Alle E2E-Tests**

Run: `npx playwright test`
Expected: alle PASS in `handy` und `pc`. Die weggefallene Treffzeit („Freitag, 16:00“) prüft kein Test (beim Planen per grep kontrolliert).

- [ ] **Step 13: Commit (Task 1 und 2 zusammen)**

```bash
git add src/lib/verwaltung/modell.ts src/lib/verwaltung/rechte.ts src/lib/verwaltung/rechte.spec.ts src/lib/demo/verwaltung.ts src/lib/demo/verwaltung.spec.ts src/lib/demo/gruppen.ts src/lib/demo/zustand.svelte.ts src/lib/demo/zustand.spec.ts src/lib/demo/auswahl.svelte.ts src/lib/demo/auswahl.spec.ts src/lib/demo/anmeldungen.ts src/lib/components/leitung/Anwesenheit.svelte src/lib/components/leitung/AbzeichenVergeben.svelte src/lib/components/leitung/InfosSchicken.svelte src/lib/components/leitung/TerminePlanen.svelte src/lib/components/leitung/Notfallkarte.svelte src/routes/leitung/+page.svelte src/routes/leitung/gruppe/+page.svelte "src/routes/leitung/gruppe/[kind]/+page.ts" "src/routes/leitung/gruppe/[kind]/+page.svelte" src/routes/leitung/aktionen/+page.svelte
git commit -m "Verwaltung: Kinder, Gruppen und Personen als eine Quelle im Zustand

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git show --stat HEAD
```

---

### Task 3: Rollen-Schalter mit Jungschar-Verantwortlichen und Admin

**Files:**
- Modify: `src/lib/demo/konten.ts`
- Modify: `src/lib/components/RollenSchalter.svelte`
- Modify: `src/lib/e2e-hilfen.ts`
- Modify: `src/routes/leitung.e2e.ts`
- Test: `src/lib/demo/konten.spec.ts` (neu)

**Interfaces:**
- Consumes: `demo.stufe`, `Stufe`, `meineGruppen()`
- Produces:
  - `type Ansicht = 'eltern' | 'jugend' | 'leitung' | 'verantwortlich' | 'admin'`
  - `konten: Record<Ansicht, Konto>`; `Konto` bekommt `stufe?: Stufe` (nur bei Leitungsansichten)
  - `ansichten: Ansicht[]` (ersetzt `rollen`)
  - `ansichtVon(rolle: Rolle, stufe: Stufe): Ansicht`
  - E2E-Hilfe `alsAnsicht(page, konto: RegExp, ueberschrift: string)`

- [ ] **Step 1: Failing Test**

`src/lib/demo/konten.spec.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { ansichten, ansichtVon, konten } from './konten';

describe('Ansichten der Testversion', () => {
	it('bietet Eltern, Jugendliche und drei Leitungsstufen', () => {
		expect(ansichten).toEqual(['eltern', 'jugend', 'leitung', 'verantwortlich', 'admin']);
	});

	it('Leitungsansichten nutzen die Leitungsnavigation und haben eine Stufe', () => {
		expect(konten.leitung).toMatchObject({ rolle: 'leitung', stufe: 'gl', start: '/leitung' });
		expect(konten.verantwortlich).toMatchObject({
			rolle: 'leitung',
			stufe: 'verantwortlich',
			titel: 'Jungschar-Verantwortliche*r',
			name: 'Theresa'
		});
		expect(konten.admin).toMatchObject({
			rolle: 'leitung',
			stufe: 'admin',
			titel: 'Admin',
			name: 'Johanna'
		});
	});

	it('findet die Ansicht zu Rolle und Stufe', () => {
		expect(ansichtVon('eltern', 'admin')).toBe('eltern');
		expect(ansichtVon('leitung', 'gl')).toBe('leitung');
		expect(ansichtVon('leitung', 'admin')).toBe('admin');
	});
});
```

- [ ] **Step 2: Test laufen lassen**

Run: `npx vitest --run --project server src/lib/demo/konten.spec.ts`
Expected: FAIL (`ansichten` ist nicht exportiert).

- [ ] **Step 3: `konten.ts` erweitern**

In `src/lib/demo/konten.ts`:
- Oben ergänzen: `import type { Stufe } from '../verwaltung/modell';`
- Nach `export type Rolle = ...` einfügen:

```ts
/** Was man im Schalter wählt: Rolle plus, bei der Leitung, die Stufe. */
export type Ansicht = Rolle | 'verantwortlich' | 'admin';
```

- Im Typ `Konto` nach `rolle: Rolle;` einfügen: `/** Nur Leitungsansichten. */ stufe?: Stufe;`
- `export const konten: Record<Rolle, Konto>` → `export const konten: Record<Ansicht, Konto>`
- Beim Eintrag `leitung` nach `rolle: 'leitung',` einfügen: `stufe: 'gl',`
- Nach dem Eintrag `leitung` ergänzen:

```ts
	verantwortlich: {
		rolle: 'leitung',
		stufe: 'verantwortlich',
		titel: 'Jungschar-Verantwortliche*r',
		name: 'Theresa',
		zusatz: 'alle Gruppen',
		initialen: 'T',
		farbe: 'var(--farbe-petrol-700)',
		start: '/leitung'
	},
	admin: {
		rolle: 'leitung',
		stufe: 'admin',
		titel: 'Admin',
		name: 'Johanna',
		zusatz: 'alle Gruppen',
		initialen: 'J',
		farbe: 'var(--farbe-wappen-rot)',
		start: '/leitung'
	}
```

- `export const rollen: Rolle[] = ['eltern', 'jugend', 'leitung'];` ersetzen durch:

```ts
/** Reihenfolge im Schalter „Du siehst die App als“. */
export const ansichten: Ansicht[] = ['eltern', 'jugend', 'leitung', 'verantwortlich', 'admin'];

/** Welche Ansicht gerade gewählt ist. */
export function ansichtVon(rolle: Rolle, stufe: Stufe): Ansicht {
	if (rolle !== 'leitung') return rolle;
	return stufe === 'gl' ? 'leitung' : stufe;
}
```

Vor dem Umbenennen prüfen, wer `rollen` oder `konten[...]` sonst noch liest:

Run: `grep -rn "rollen\b\|konten\[" src --include=*.svelte --include=*.ts`

Jede Stelle, die `konten[demo.rolle]` liest (z. B. Kopfleiste, Seitenleiste, Avatar), auf `konten[ansichtVon(demo.rolle, demo.stufe)]` umstellen, damit Admin und Verantwortliche mit eigenem Namen und eigenen Initialen erscheinen. `ansichtVon` aus `#lib/demo/konten.ts` importieren.

- [ ] **Step 4: Rollen-Schalter umstellen**

`src/lib/components/RollenSchalter.svelte`, Skriptteil:
- Import `import { konten, rollen, type Rolle } from '#lib/demo/konten.ts';` → `import { ansichten, ansichtVon, konten, type Ansicht } from '#lib/demo/konten.ts';`
- `function wechseln(rolle: Rolle) {...}` ersetzen durch:

```ts
	const aktuell = $derived(ansichtVon(demo.rolle, demo.stufe));

	function wechseln(ansicht: Ansicht) {
		const konto = konten[ansicht];
		demo.rolle = konto.rolle;
		if (konto.stufe) demo.stufe = konto.stufe;
		goto(resolve(konto.start));
	}
```

Markup: `{#each rollen as rolle (rolle)}` → `{#each ansichten as ansicht (ansicht)}`, `{@const konto = konten[rolle]}` → `{@const konto = konten[ansicht]}`, `class:aktiv={demo.rolle === rolle}` → `class:aktiv={aktuell === ansicht}`, `value={rolle}` → `value={ansicht}`, `checked={demo.rolle === rolle}` → `checked={aktuell === ansicht}`, `onchange={() => wechseln(rolle)}` → `onchange={() => wechseln(ansicht)}`.

- [ ] **Step 5: Unit-Test laufen lassen**

Run: `npx vitest --run --project server src/lib/demo/konten.spec.ts`
Expected: PASS.

- [ ] **Step 6: E2E-Hilfe und Failing E2E-Test**

In `src/lib/e2e-hilfen.ts` nach `alsLeitung` ergänzen:

```ts
/** In eine Leitungsstufe wechseln (Testversion): Verantwortliche oder Admin. */
export async function alsAnsicht(page: Page, konto: RegExp) {
	await page.goto('/');
	await kontoWechseln(page, konto);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
}
```

In `src/routes/leitung.e2e.ts` den Import um `alsAnsicht` ergänzen und ans Dateiende anfügen:

`page.goto` lädt die Seite neu und setzt den Demo-Zustand zurück (Stufe wieder `gl`). Deshalb navigieren die Tests nach dem Kontowechsel nur noch in der App, über die Bereichskarte.

```ts
const bereichsKarte = (page: Page, name: RegExp) =>
	page.getByRole('region', { name: 'Deine Bereiche' }).getByRole('link', { name }).first();

test('Admin sieht alle Gruppen und Kinder fremder Gruppen', async ({ page }) => {
	await alsAnsicht(page, /^Admin/);
	await bereichsKarte(page, /^Gruppen/).click();
	await page.getByRole('radio', { name: 'Wichtel' }).check();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gruppe Wichtel');
	await page.getByRole('radio', { name: /Kinder \(5\)/ }).check();
	await page.getByRole('link', { name: /Ida/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ida Gruber');
});

test('Jungschar-Verantwortliche sehen alle Gruppen, Leiter*in nur die eigene', async ({
	page
}) => {
	await alsAnsicht(page, /Jungschar-Verantwortliche/);
	await bereichsKarte(page, /^Gruppen/).click();
	await expect(page.getByRole('radiogroup', { name: 'Gruppe' })).toBeVisible();

	await alsLeitung(page);
	await bereichsKarte(page, /^Gruppe Füchse/).click();
	await expect(page.getByRole('radiogroup', { name: 'Gruppe' })).toHaveCount(0);
});
```

`Page` dafür aus `@playwright/test` mit importieren (`import { expect, test, type Page } from '@playwright/test';`).

Prüfe vor dem Lauf, wie `Umschalter` die Gruppe rendert (`fieldset` mit `legend` → Rolle `group`, nicht `radiogroup`):

Run: `sed -n 1,30p src/lib/components/Umschalter.svelte`

und passe `getByRole('radiogroup', { name: 'Gruppe' })` gegebenenfalls auf `getByRole('group', { name: 'Gruppe' })` an.

- [ ] **Step 7: E2E laufen lassen**

Run: `npx playwright test src/routes/leitung.e2e.ts`
Expected: Die neuen Tests laufen zuerst rot, falls Step 3/4 noch nicht stimmen; nach den Anpassungen alle PASS in `handy` und `pc`.

- [ ] **Step 8: Gesamtlauf**

Run: `npm run check && npm run lint && npx vitest --run && npx playwright test`
Expected: alles grün.

- [ ] **Step 9: Commit**

```bash
git add src/lib/demo/konten.ts src/lib/demo/konten.spec.ts src/lib/components/RollenSchalter.svelte src/lib/e2e-hilfen.ts src/routes/leitung.e2e.ts
git commit -m "Rollen-Schalter: Jungschar-Verantwortliche und Admin sehen alle Gruppen

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git show --stat HEAD
```

Falls in Step 3 weitere Dateien wegen `konten[demo.rolle]` angepasst wurden, diese **einzeln** mit Pfad ins `git add` aufnehmen.

---

### Task 4: Prüfen im Browser, Doku-Nachzug, PR

**Files:**
- Modify: `docs/STAND.md` (Abschnitt §0: ein Satz „Paket 1 Fundament“)

- [ ] **Step 1: Vorschau bauen und starten**

Run: `npm run build && npx vite preview --host 127.0.0.1 --port 4173 --strictPort` (im Hintergrund)

- [ ] **Step 2: In Brave prüfen (mcp__claude-in-chrome)**

- `http://127.0.0.1:4173/` → Konto „Leiter*in“ → Leitungsraum zeigt „Gruppe Füchse“, Untertitel „Gruppe Füchse · 8–10 Jahre“.
- Konto „Admin“ → Karte „Gruppen“, `Gruppe` öffnen → Umschalter Füchse/Wichtel, Wichtel → Kinder (5) → Ida öffnet.
- Notfallkarte bei Anna Kraml: Knopf heißt „Öffnen“, kein „(wird protokolliert)“.
- 390 px mit Playwright: `/leitung/gruppe` als Admin ohne seitliches Scrollen (der bestehende Test „scrollt nicht seitwärts“ deckt die GL-Ansicht ab).

- [ ] **Step 3: Vorschau-Server beenden**

Unter Windows beendet TaskStop vite nicht zuverlässig: `Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object CommandLine -match 'vite preview'` und `Stop-Process -Id <Id>`.

- [ ] **Step 4: STAND.md**

In `docs/STAND.md` §0 den Satz zum nächsten Schritt ersetzen durch: „Gruppen und Kinder verwalten: Spezifikation `docs/superpowers/specs/2026-10-17-gruppen-und-kinder-verwalten-design.md`, Paket 1 (Fundament: eine Datenquelle, Stufen GL/Verantwortliche/Admin, Sichtbarkeit, Protokoll-Grundlage) erledigt, als Nächstes Paket 2 Stammblatt.“

- [ ] **Step 5: Commit, Push, PR**

```bash
git add docs/STAND.md
git commit -m "docs: Stand nach Paket 1 (Fundament)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git show --stat HEAD
git push -u origin feat/verwaltung-fundament
gh pr create --title "Gruppen und Kinder verwalten, Paket 1: Fundament" --body "$(cat <<'EOF'
Paket 1 der Spezifikation „Gruppen und Kinder verwalten“.

- Kinder, Gruppen und Personen liegen als eine Quelle im Demo-Zustand
- Stufen GL, Jungschar-Verantwortliche, Admin (Rollen-Schalter)
- Sichtbarkeit als reine Regel `darfKindSehen` (eigene Gruppe, Einteilung auf Zeit, gesperrt)
- Protokoll-Grundlage: Notfallkarte, Abzeichen, Küchen-Namen
- Hinweis „wird protokolliert“ am Notfallkarten-Knopf entfernt (Spez. §3.4)

🤖 Generated with [Claude Code](https://claude.com/claude-code)
EOF
)"
```

- [ ] **Step 6: Checks abwarten, kurz reviewen, Squash-Merge**

Run: `gh pr checks --watch` und danach `gh pr merge --squash --delete-branch`.
