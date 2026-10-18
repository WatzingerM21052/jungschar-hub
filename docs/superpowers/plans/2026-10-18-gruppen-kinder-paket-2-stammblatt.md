# Gruppen und Kinder verwalten · Paket 2: Stammblatt

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die Kind-Seite `/leitung/gruppe/[kind]` wird zum Stammblatt (Spez. §3):
- **Am Handy (Variante A):**
  - Kopf mit Warn-Marken, darunter Abschnitte zum Aufklappen.
  - Die Erlaubnisse stehen als ✓/✕-Raster (aus Variante C).
  - Der Abenteuer-Pass erscheint als Ausweis-Karte (aus Variante E). Jedes Abzeichen zeigt Name, Datum und Anlass.
- **Am PC (Variante F):** links die Kinderliste, rechts das Stammblatt mit Sprungmarken.
- **Für die GL:**
  - Sie kann den „Hinweis für die Leitung“ bearbeiten.
  - Sie kann Vorschläge machen: eine Allergie ergänzen oder entfernen, eine Erlaubnis ändern. Ein Vorschlag gilt sofort und ist gelb gestrichelt markiert.

**Architecture:**
- **Datenmodell:** Das Modell `Kind` wird erweitert. Stammdaten, Erlaubnisse, Abholung, Notfallkarte mit zwei Kontakten, Hinweis und Vorschläge gehören dazu.
- **Reine Hilfsfunktionen:** Alter, Geburtstag, Zusammenfassungen und das Anwenden eines Vorschlags stehen in `src/lib/verwaltung/stammblatt.ts`.
- **Zustand:** Aktionen mit Protokoll stehen in `zustand.svelte.ts`. Vergebene Abzeichen bekommen ein Datum.
- **Oberfläche:** Kleine Komponenten unter `src/lib/components/stammblatt/` setzen die Seite zusammen.

**Tech Stack:** SvelteKit 3, Svelte 5 Runes, Vitest (`server`-Projekt), Playwright (`handy`, `pc`).

## Global Constraints

- Spezifikation: `docs/superpowers/specs/2026-10-17-gruppen-und-kinder-verwalten-design.md` §3 (Stammblatt), §6 (Protokoll).
- **Abgenommener Entwurf** (Struktur und Gefühl, keine Pixelkopie): `.superpowers/brainstorm/1007-1792259787/content/stammblatt.html`. Varianten A (Aufklappen), C (nur das ✓/✕-Raster), E (Ausweis-Karte) und F (PC: Liste und Detail mit Sprungmarken).
- Nur Fantasiedaten, Telefonnummern im Muster `0000 000 00 NN`. Oberflächentexte Deutsch, echte Umlaute, Gendern mit `*`.
- **„wird protokolliert“ steht nirgends in der Oberfläche.** Protokolliert wird trotzdem: Öffnen der Notfallkarte und der Abholung, Hinweis ändern, Vorschlag machen.
- **Keine Versicherungsdaten.** Außer dem „Hinweis für die Leitung“ (höchstens 200 Zeichen, ohne Warnhinweis im Formular) gibt es keinen Freitext über Kinder.
- **Vorschläge der GL gelten sofort** und sind gelb gestrichelt markiert: „Vorschlag von Katrin · gilt schon · wartet auf die Eltern“. Das Bestätigen durch die Eltern kommt mit Paket 4.
- In Paket 2 sind nur Vorschläge zu **Allergien** und **Erlaubnissen** möglich. Abholung und Kontakte folgen später.
- **Design:**
  - Bestehende Tokens aus `#lib/design/tokens.css`, keine `transform`-Hover- oder Active-Effekte auf Klickzielen.
  - Touch-Ziele mindestens 44 px. Bei 390 px kein seitliches Scrollen, 16 px Rand.
  - `prefers-reduced-motion` respektieren.
- **Navigation schlank:** kein neuer Menüpunkt.
- Zeitregeln sind rein und bekommen den `stichtag` als Parameter. In Komponenten kommt er aus `demoStichtag(tagSchluessel(new Date()))`.
- Importe in Komponenten mit `#lib/...` und Endung, in `src/lib` relativ ohne Endung.
- **E2E:** `test`/`expect` aus `../lib/e2e-hilfen` (startet als Elternteil). Für die Leitung `alsLeitung(page)`, danach nur in der App navigieren. Wo Namen überlappen können, `exact: true` verwenden.
- **RAM ist knapp:** lokal nur die betroffenen Playwright-Dateien laufen lassen, den vollen Lauf macht CI.
- **Git:**
  - Branch `feat/stammblatt` (schon angelegt). Nur explizite Pfade stagen, nach jedem Commit `git show --stat HEAD`.
  - Commit-Nachrichten enden mit:
    ```
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
    Claude-Session: https://claude.ai/code/session_01C8xC1Xza2FRz4CiM1F1Z84
    ```
  - Zwingt dein Harness eine andere Zeile, sag es im Bericht.

Alle Befehle laufen in `apps/web`.

---

### Task 1: Datenmodell, Startdaten, Abzeichen mit Datum

**Files:**
- Modify: `src/lib/verwaltung/modell.ts`
- Create: `src/lib/verwaltung/stammblatt.ts`
- Create: `src/lib/verwaltung/stammblatt.spec.ts`
- Modify: `src/lib/demo/gruppen.ts` (Rohdaten und Startabzeichen)
- Modify: `src/lib/demo/verwaltung.ts` (Kinder aus Rohdaten anreichern)
- Modify: `src/lib/demo/verwaltung.spec.ts`
- Modify: `src/lib/demo/zustand.svelte.ts` (`abzeichen`-Form, `abzeichenVergeben`, `abzeichenEntfernen`)
- Modify: `src/lib/demo/zustand.spec.ts`
- Modify: alle Leser von `demo.abzeichen` und `kind.notfall.kontakt/telefon`: `src/lib/components/leitung/AbzeichenVergeben.svelte`, `src/lib/components/leitung/Notfallkarte.svelte`, `src/routes/leitung/gruppe/+page.svelte`, `src/routes/leitung/gruppe/[kind]/+page.svelte`, `src/routes/mehr/pass/+page.svelte`, `src/lib/demo/anmeldungen.ts` (prüfen)

**Interfaces:**
- Produces (in `modell.ts`):

```ts
export type ErlaubnisId =
	| 'alleinHeim'
	| 'privatauto'
	| 'kleingruppe'
	| 'rad'
	| 'schwimmen'
	| 'ersteHilfe'
	| 'fotos';

/** true = ja, false = nein, undefined = noch nicht beantwortet */
export type Erlaubnisse = Partial<Record<ErlaubnisId, boolean>>;

export type Kontaktperson = { name: string; beziehung: string; telefon: string };

export type Aenderung =
	| { bereich: 'allergie'; allergen: AllergenId; hinzufuegen: boolean }
	| { bereich: 'erlaubnis'; erlaubnis: ErlaubnisId; wert: boolean };

/** Vorschlag der GL: gilt sofort, wartet auf die Eltern (Spez. §3.2). */
export type Vorschlag = {
	id: string;
	aenderung: Aenderung;
	vonId: string;
	vonName: string;
	datum: string; // JJJJ-MM-TT
};

export type Kind = {
	id: string;
	vorname: string;
	nachname: string;
	rufname?: string;
	geburtsdatum: string; // JJJJ-MM-TT
	tshirt?: string;
	gruppen: string[];
	status: 'aktiv' | 'gesperrt';
	erlaubnisse: Erlaubnisse;
	abholung: Kontaktperson[];
	notfall: {
		kontakte: Kontaktperson[]; // höchstens 2
		allergene: AllergenId[];
		medikamente?: string;
		ernaehrung?: string;
		hinweis?: string;
	};
	/** Hinweis für die Leitung, höchstens 200 Zeichen (Spez. §3.1). */
	hinweisLeitung?: string;
	vorschlaege: Vorschlag[];
};

export type VergebenesAbzeichen = { id: string; datum: string };
```

  - `ProtokollAktion` ergänzen um `'abholung-angesehen' | 'hinweis-geaendert' | 'vorschlag-gemacht'`.
- Produces (in `stammblatt.ts`):
  - `erlaubnisKatalog: { id: ErlaubnisId; label: string; kurz: string; symbol: string }[]` (Reihenfolge = Anzeige)
  - `HINWEIS_MAX = 200`
  - `alterAm(geburtsdatum: string, stichtag: string): number`
  - `geburtstagText(geburtsdatum: string): string` → `"14. März"`
  - `datumText(datum: string): string` → `"14.03.2017"`
  - `erlaubnisStand(e: Erlaubnisse): { ja: number; nein: number; offen: number }`
  - `aenderungAnwenden(kind: Kind, a: Aenderung): void` (ändert das übergebene Objekt)
  - `vorschlagFuer(kind: Kind, a: { bereich: 'allergie'; allergen: AllergenId } | { bereich: 'erlaubnis'; erlaubnis: ErlaubnisId }): Vorschlag | undefined` (der jüngste passende Vorschlag)
  - `aenderungText(a: Aenderung): string`
- Produces (Zustand): `demo.abzeichen: Record<string, VergebenesAbzeichen[]>`; `abzeichenVergeben(abzeichenId: string, kinder: string[], datum: string): number`

- [ ] **Step 1: Typen in `modell.ts`**

`Kind` durch die obige Fassung ersetzen. Die anderen Typen (`ErlaubnisId`, `Erlaubnisse`, `Kontaktperson`, `Aenderung`, `Vorschlag`, `VergebenesAbzeichen`) davor einfügen. `ProtokollAktion` ergänzen. `AllergenId` ist schon importiert.

- [ ] **Step 2: Failing Tests für die Hilfen**

`src/lib/verwaltung/stammblatt.spec.ts`:

```ts
import { describe, expect, it } from 'vitest';
import type { Kind } from './modell';
import {
	aenderungAnwenden,
	aenderungText,
	alterAm,
	datumText,
	erlaubnisKatalog,
	erlaubnisStand,
	geburtstagText,
	vorschlagFuer
} from './stammblatt';

const kind = (): Kind => ({
	id: 'k1',
	vorname: 'Anna',
	nachname: 'Test',
	geburtsdatum: '2017-03-14',
	gruppen: ['a'],
	status: 'aktiv',
	erlaubnisse: { alleinHeim: false, privatauto: true },
	abholung: [],
	notfall: { kontakte: [], allergene: ['G'] },
	vorschlaege: []
});

describe('Stammblatt-Hilfen', () => {
	it('rechnet das Alter am Stichtag, Geburtstag mitgezählt', () => {
		expect(alterAm('2017-03-14', '2026-03-13')).toBe(8);
		expect(alterAm('2017-03-14', '2026-03-14')).toBe(9);
		expect(alterAm('2017-03-14', '2026-10-18')).toBe(9);
	});

	it('schreibt Geburtstag und Datum auf Deutsch', () => {
		expect(geburtstagText('2017-03-14')).toBe('14. März');
		expect(datumText('2017-03-14')).toBe('14.03.2017');
	});

	it('zählt Erlaubnisse: ja, nein, offen', () => {
		expect(erlaubnisStand({ alleinHeim: false, privatauto: true })).toEqual({
			ja: 1,
			nein: 1,
			offen: erlaubnisKatalog.length - 2
		});
	});

	it('wendet Allergie-Änderungen ohne Doppelte an', () => {
		const k = kind();
		aenderungAnwenden(k, { bereich: 'allergie', allergen: 'G', hinzufuegen: true });
		expect(k.notfall.allergene).toEqual(['G']);
		aenderungAnwenden(k, { bereich: 'allergie', allergen: 'C', hinzufuegen: true });
		expect(k.notfall.allergene).toEqual(['G', 'C']);
		aenderungAnwenden(k, { bereich: 'allergie', allergen: 'G', hinzufuegen: false });
		expect(k.notfall.allergene).toEqual(['C']);
	});

	it('wendet Erlaubnis-Änderungen an', () => {
		const k = kind();
		aenderungAnwenden(k, { bereich: 'erlaubnis', erlaubnis: 'alleinHeim', wert: true });
		expect(k.erlaubnisse.alleinHeim).toBe(true);
	});

	it('findet den jüngsten Vorschlag zu einem Feld', () => {
		const k = kind();
		k.vorschlaege = [
			{
				id: 'v1',
				aenderung: { bereich: 'allergie', allergen: 'G', hinzufuegen: true },
				vonId: 'p-katrin',
				vonName: 'Katrin',
				datum: '2026-10-01'
			},
			{
				id: 'v2',
				aenderung: { bereich: 'erlaubnis', erlaubnis: 'rad', wert: false },
				vonId: 'p-katrin',
				vonName: 'Katrin',
				datum: '2026-10-02'
			}
		];
		expect(vorschlagFuer(k, { bereich: 'allergie', allergen: 'G' })?.id).toBe('v1');
		expect(vorschlagFuer(k, { bereich: 'erlaubnis', erlaubnis: 'rad' })?.id).toBe('v2');
		expect(vorschlagFuer(k, { bereich: 'allergie', allergen: 'C' })).toBeUndefined();
	});

	it('beschreibt Änderungen lesbar', () => {
		expect(aenderungText({ bereich: 'allergie', allergen: 'G', hinzufuegen: true })).toBe(
			'Allergie ergänzt: Milch (inkl. Laktose)'
		);
		expect(aenderungText({ bereich: 'erlaubnis', erlaubnis: 'rad', wert: false })).toBe(
			'Mit dem Rad: nein'
		);
	});
});
```

- [ ] **Step 3: Laufen lassen, muss fehlschlagen**

Run: `npx vitest --run --project server src/lib/verwaltung/stammblatt.spec.ts`
Expected: FAIL (Modul fehlt).

- [ ] **Step 4: Hilfen umsetzen**

`src/lib/verwaltung/stammblatt.ts`:

```ts
/**
 * Reine Hilfen für das Stammblatt (Spez. §3). Der Stichtag kommt immer von
 * außen, damit alles ohne Uhrzeit testbar ist.
 */
import { allergenName, type AllergenId } from '../allergene';
import type { Aenderung, ErlaubnisId, Erlaubnisse, Kind, Vorschlag } from './modell';

export const HINWEIS_MAX = 200;

/** Reihenfolge = Anzeige im Raster. */
export const erlaubnisKatalog: { id: ErlaubnisId; label: string; kurz: string; symbol: string }[] =
	[
		{ id: 'alleinHeim', label: 'Allein heimgehen', kurz: 'Allein heim', symbol: '🚶' },
		{ id: 'privatauto', label: 'Mitfahren im Privatauto', kurz: 'Privatauto', symbol: '🚗' },
		{ id: 'kleingruppe', label: 'Kleingruppe ohne Leitung', kurz: 'Kleingruppe', symbol: '👫' },
		{ id: 'rad', label: 'Mit dem Rad', kurz: 'Rad', symbol: '🚲' },
		{ id: 'schwimmen', label: 'Schwimmen', kurz: 'Schwimmen', symbol: '🏊' },
		{ id: 'ersteHilfe', label: 'Zecken, Pflaster, Sonnencreme', kurz: 'Erste Hilfe', symbol: '🩹' },
		{ id: 'fotos', label: 'Fotos in der Gruppe', kurz: 'Fotos', symbol: '📷' }
	];

const monate = [
	'Jänner',
	'Februar',
	'März',
	'April',
	'Mai',
	'Juni',
	'Juli',
	'August',
	'September',
	'Oktober',
	'November',
	'Dezember'
];

export function alterAm(geburtsdatum: string, stichtag: string): number {
	const [gj, gm, gt] = geburtsdatum.split('-').map(Number);
	const [sj, sm, st] = stichtag.split('-').map(Number);
	const hatteGeburtstag = sm > gm || (sm === gm && st >= gt);
	return sj - gj - (hatteGeburtstag ? 0 : 1);
}

export function geburtstagText(geburtsdatum: string): string {
	const [, m, t] = geburtsdatum.split('-').map(Number);
	return `${t}. ${monate[m - 1]}`;
}

export function datumText(datum: string): string {
	const [j, m, t] = datum.split('-');
	return `${t}.${m}.${j}`;
}

export function erlaubnisStand(e: Erlaubnisse): { ja: number; nein: number; offen: number } {
	let ja = 0;
	let nein = 0;
	for (const { id } of erlaubnisKatalog) {
		if (e[id] === true) ja++;
		else if (e[id] === false) nein++;
	}
	return { ja, nein, offen: erlaubnisKatalog.length - ja - nein };
}

export function aenderungAnwenden(kind: Kind, a: Aenderung): void {
	if (a.bereich === 'erlaubnis') {
		kind.erlaubnisse[a.erlaubnis] = a.wert;
		return;
	}
	const liste = kind.notfall.allergene;
	if (a.hinzufuegen) {
		if (!liste.includes(a.allergen)) liste.push(a.allergen);
	} else {
		kind.notfall.allergene = liste.filter((x) => x !== a.allergen);
	}
}

type Feld =
	| { bereich: 'allergie'; allergen: AllergenId }
	| { bereich: 'erlaubnis'; erlaubnis: ErlaubnisId };

export function vorschlagFuer(kind: Kind, feld: Feld): Vorschlag | undefined {
	return [...kind.vorschlaege].reverse().find((v) => {
		const a = v.aenderung;
		if (a.bereich !== feld.bereich) return false;
		return a.bereich === 'allergie'
			? a.allergen === (feld as { allergen: AllergenId }).allergen
			: a.erlaubnis === (feld as { erlaubnis: ErlaubnisId }).erlaubnis;
	});
}

export function aenderungText(a: Aenderung): string {
	if (a.bereich === 'allergie')
		return `Allergie ${a.hinzufuegen ? 'ergänzt' : 'entfernt'}: ${allergenName(a.allergen)}`;
	const e = erlaubnisKatalog.find((x) => x.id === a.erlaubnis)!;
	return `${e.label}: ${a.wert ? 'ja' : 'nein'}`;
}
```

Hinweis: Bei `aenderungAnwenden(… hinzufuegen: true)` darf `liste.push` das reaktive Array verändern, das ist im Zustand gewollt.

- [ ] **Step 5: Tests laufen lassen**

Run: `npx vitest --run --project server src/lib/verwaltung/stammblatt.spec.ts`
Expected: PASS (7 Tests).

- [ ] **Step 6: Startdaten anreichern**

In `src/lib/demo/gruppen.ts` bleibt `RohKind` (mit `notfall.kontakt` und `telefon`) die Quelle für Name und Allergien. In `src/lib/demo/verwaltung.ts` baut eine Funktion daraus ein vollständiges `Kind`. Die Werte sind erfunden und deterministisch (Index `i` über alle Kinder, Gruppe `g`):

```ts
const nr = (n: number) => `0000 000 00 ${String(n).padStart(2, '0')}`;

/** Erfundene, aber feste Stammdaten je Kind (Testversion). */
function anreichern(roh: RohKind, gruppe: 'fuechse' | 'wichtel', i: number): Kind {
	const jahr = gruppe === 'fuechse' ? 2016 + (i % 3) : 2019 + (i % 2);
	const monat = String((i % 12) + 1).padStart(2, '0');
	const tag = String(((i * 7) % 27) + 1).padStart(2, '0');
	const [rolle, vorname] = roh.notfall.kontakt.replace(')', '').split(' (');
	const zweite = rolle === 'Mama' ? 'Papa' : 'Mama';
	return {
		id: roh.id,
		vorname: roh.vorname,
		nachname: roh.nachname,
		geburtsdatum: `${jahr}-${monat}-${tag}`,
		tshirt: gruppe === 'fuechse' ? '140' : '122',
		gruppen: [gruppe],
		status: 'aktiv',
		erlaubnisse: {
			alleinHeim: i % 3 === 0,
			privatauto: true,
			kleingruppe: gruppe === 'fuechse',
			rad: i % 2 === 0,
			schwimmen: i % 4 !== 1,
			ersteHilfe: true,
			fotos: i % 5 !== 2
		},
		abholung: [{ name: `${vorname} ${roh.nachname}`, beziehung: rolle, telefon: roh.notfall.telefon }],
		notfall: {
			kontakte: [
				{ name: `${vorname} ${roh.nachname}`, beziehung: rolle, telefon: roh.notfall.telefon },
				{ name: `${zweite} ${roh.nachname}`, beziehung: zweite, telefon: nr(40 + i) }
			],
			allergene: [...roh.notfall.allergene],
			ernaehrung: i % 6 === 3 ? 'vegetarisch' : 'isst alles',
			hinweis: roh.notfall.hinweis
		},
		vorschlaege: []
	};
}
```

Danach eine Sonderbehandlung genau für **Anna Kraml** (`k-anna-k`), damit sie wie im Entwurf aussieht:
- Rufname „Anni“, Geburtsdatum `2017-03-14`, T-Shirt `140`.
- Erlaubnisse: allein heim nein, Privatauto ja, Kleingruppe ja, Rad nein, Schwimmen ja, Erste Hilfe ja, Fotos ja.
- Abholung: Martin Kraml (Papa, `nr(8)`) und Gerlinde Kraml (Oma, `nr(18)`).
- Kontakte: Martin Kraml (Papa, `nr(8)`) und Eva Kraml (Mama, `nr(28)`). Ernährung „isst alles“.
- Ein Vorschlag: `{ id: 'v-anna-milch', aenderung: { bereich: 'allergie', allergen: 'G', hinzufuegen: true }, vonId: 'p-katrin', vonName: 'Katrin', datum: '2026-10-09' }`. `G` steht schon in den Rohdaten, die Änderung ist also bereits angewendet.

`startKinder` wird zu `kinderRohdaten.flatMap(...)` mit laufendem Index über beide Gruppen, plus der Anna-Sonderbehandlung. `RohKind` dafür aus `gruppen.ts` exportieren (`export type RohKind`).

In `verwaltung.spec.ts` ergänzen:

```ts
	it('Anna Kraml hat Stammblatt-Daten wie im Entwurf', () => {
		const anna = startKinder.find((k) => k.id === 'k-anna-k')!;
		expect(anna).toMatchObject({ rufname: 'Anni', geburtsdatum: '2017-03-14', tshirt: '140' });
		expect(anna.erlaubnisse).toMatchObject({ alleinHeim: false, rad: false, privatauto: true });
		expect(anna.notfall.kontakte.map((k) => k.name)).toEqual(['Martin Kraml', 'Eva Kraml']);
		expect(anna.abholung).toHaveLength(2);
		expect(anna.vorschlaege).toHaveLength(1);
	});

	it('jedes Kind hat zwei Notfallkontakte, Geburtsdatum und Erlaubnisse', () => {
		for (const k of startKinder) {
			expect(k.notfall.kontakte).toHaveLength(2);
			expect(k.geburtsdatum).toMatch(/^\d{4}-\d{2}-\d{2}$/);
			expect(Object.keys(k.erlaubnisse).length).toBeGreaterThan(0);
		}
	});
```

- [ ] **Step 7: Abzeichen mit Datum**

In `gruppen.ts` wird `startAbzeichen` zu `Record<string, VergebenesAbzeichen[]>` (Typ aus `../verwaltung/modell`):

```ts
export const startAbzeichen: Record<string, VergebenesAbzeichen[]> = {
	'k-lena': [
		{ id: 'lager-1', datum: '2026-07-18' },
		{ id: 'sternsingen', datum: '2026-01-05' },
		{ id: 'rallye', datum: '2026-09-26' }
	],
	'k-anna': [{ id: 'rallye', datum: '2026-09-26' }],
	'k-ben': [
		{ id: 'lager-1', datum: '2026-07-18' },
		{ id: 'rallye', datum: '2026-09-26' }
	],
	'k-david': [{ id: 'sternsingen', datum: '2026-01-05' }]
};
```

In `zustand.svelte.ts`:
- Feld `abzeichen: structuredClone(startAbzeichen) as Record<string, VergebenesAbzeichen[]>`
- `abzeichenVergeben(abzeichenId: string, kinder: string[], datum: string): number`. „Hat schon“ heißt `liste.some((a) => a.id === abzeichenId)`, neu wird `{ id: abzeichenId, datum }` angehängt. Protokoll wie bisher.
- `abzeichenEntfernen`: nach `id` filtern.

Leser anpassen:
- `AbzeichenVergeben.svelte`: `hatSchon` mit `.some((a) => a.id === abzeichenId)`. Beim Vergeben das Datum der gewählten Gruppenstunde übergeben, wenn aus einer Stunde übernommen, sonst den Stichtag `demoStichtag(tagSchluessel(new Date()))`. Einfach: immer den Stichtag.
- `routes/leitung/gruppe/+page.svelte` (`anzahlAbzeichen`) bleibt mit `.length` gültig.
- `routes/mehr/pass/+page.svelte`: `demo.abzeichen[kindId]?.some((x) => x.id === a.id)`.
- `routes/leitung/gruppe/[kind]/+page.svelte`: dieselbe Anpassung. Die Seite wird in Task 3 ohnehin neu gebaut.

Den Test „vergibt Abzeichen nur einmal pro Kind“ und die Protokoll-Abzeichen-Tests in `zustand.spec.ts` auf die neue Form umstellen (`abzeichenVergeben('rallye', ['k-lena', 'k-clara'], '2026-10-18')`, Erwartung `demo.abzeichen['k-clara']` gleich `[{ id: 'rallye', datum: '2026-10-18' }]`).

- [ ] **Step 8: `Notfallkarte.svelte` auf zwei Kontakte umstellen**

Statt `kind.notfall.kontakt` und `telefon` werden beide Kontakte gezeigt: „Kontakt 1“ und „Kontakt 2“ mit „Name (Beziehung)“ und Telefonnummer (plus „(Testnummer)“). Dazu Allergien, „Medikamente“ (nur wenn gesetzt), „Ernährung“ (nur wenn gesetzt) und „Hinweis“ (nur wenn gesetzt).

Bestehender E2E-Test: `leitung.e2e.ts` erwartet nach dem Öffnen `Papa (Martin)`. Für Anna Kraml steht dort jetzt „Martin Kraml (Papa)“. Die Erwartung auf `getByText('Martin Kraml (Papa)').first()` ändern.

`anmeldungen.ts` liest nur `notfall.allergene`. Prüfen, ob es so bleiben kann.

- [ ] **Step 9: Prüfen**

Run: `npm run check && npm run lint && npx vitest --run`
Expected: grün.
Run: `npx playwright test src/routes/leitung.e2e.ts src/routes/bereiche.e2e.ts`
Expected: grün.

- [ ] **Step 10: Commit**

Explizite Pfade aller geänderten Dateien, Nachricht „Stammblatt: Datenmodell, Startdaten, Abzeichen mit Datum“ plus die Abschlusszeilen.

---

### Task 2: Aktionen der GL im Zustand

**Files:**
- Modify: `src/lib/demo/zustand.svelte.ts`
- Modify: `src/lib/demo/zustand.spec.ts`

**Interfaces:**
- Consumes: `aenderungAnwenden`, `HINWEIS_MAX` (Task 1)
- Produces:
  - `vorschlagMachen(kindId: string, aenderung: Aenderung, datum: string): void`: wendet die Änderung sofort an, legt einen `Vorschlag` mit `vonId = demo.ichId` und `vonName` an und protokolliert `'vorschlag-gemacht'`.
  - `hinweisSetzen(kindId: string, text: string): boolean`: kürzt Leerraum. Mehr als `HINWEIS_MAX` Zeichen → `false`, nichts ändern. Leer → Hinweis entfernen. Sonst setzen. Protokolliert `'hinweis-geaendert'` nur bei einer echten Änderung.
  - `abholungAnsehen(kindId: string): void`: protokolliert `'abholung-angesehen'`.

- [ ] **Step 1: Failing Tests** (in `zustand.spec.ts`, neuer `describe`-Block)

```ts
describe('Stammblatt: Aktionen der Leitung', () => {
	beforeEach(() => demoZuruecksetzen());
	const kind = (id: string) => demo.kinder.find((k) => k.id === id)!;

	it('ein Vorschlag gilt sofort und wird protokolliert', () => {
		vorschlagMachen('k-ben', { bereich: 'allergie', allergen: 'C', hinzufuegen: true }, '2026-10-18');
		expect(kind('k-ben').notfall.allergene).toContain('C');
		expect(kind('k-ben').vorschlaege.at(-1)).toMatchObject({
			vonId: 'p-katrin',
			vonName: 'Katrin',
			datum: '2026-10-18'
		});
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'vorschlag-gemacht', kindId: 'k-ben' });
	});

	it('Erlaubnis-Vorschlag ändert die Erlaubnis', () => {
		vorschlagMachen('k-ben', { bereich: 'erlaubnis', erlaubnis: 'rad', wert: false }, '2026-10-18');
		expect(kind('k-ben').erlaubnisse.rad).toBe(false);
	});

	it('Hinweis: setzen, kürzen, entfernen, höchstens 200 Zeichen', () => {
		expect(hinweisSetzen('k-ben', '  mag nicht vorne sitzen  ')).toBe(true);
		expect(kind('k-ben').hinweisLeitung).toBe('mag nicht vorne sitzen');
		expect(hinweisSetzen('k-ben', 'x'.repeat(201))).toBe(false);
		expect(kind('k-ben').hinweisLeitung).toBe('mag nicht vorne sitzen');
		expect(hinweisSetzen('k-ben', '   ')).toBe(true);
		expect(kind('k-ben').hinweisLeitung).toBeUndefined();
		expect(demo.protokoll.filter((e) => e.aktion === 'hinweis-geaendert')).toHaveLength(2);
	});

	it('gleicher Hinweis wird nicht erneut protokolliert', () => {
		hinweisSetzen('k-ben', 'a');
		hinweisSetzen('k-ben', 'a');
		expect(demo.protokoll.filter((e) => e.aktion === 'hinweis-geaendert')).toHaveLength(1);
	});

	it('Blick auf die Abholung wird protokolliert', () => {
		abholungAnsehen('k-anna-k');
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'abholung-angesehen',
			kindName: 'Anna Kraml'
		});
	});
});
```

- [ ] **Step 2: Laufen lassen, muss fehlschlagen.** Run: `npx vitest --run --project server src/lib/demo/zustand.spec.ts`

- [ ] **Step 3: Umsetzen** (in `zustand.svelte.ts`, Muster wie die bestehenden Aktionen; `neueId('v')` für die Vorschlags-ID nutzen, `vonName` aus `demo.personen` lesen. `auswahl.svelte.ts` hier **nicht** importieren, sonst entsteht ein Kreis-Import.)

- [ ] **Step 4: Tests laufen lassen**, dann `npm run check && npm run lint`.

- [ ] **Step 5: Commit** „Stammblatt: Vorschlag, Hinweis, Abholung im Zustand“ plus die Abschlusszeilen.

---

### Task 3: Stammblatt am Handy (A + Raster + Ausweis)

**Files:**
- Create: `src/lib/components/stammblatt/Abschnitt.svelte`: aufklappbarer Abschnitt (`<details>`/`<summary>`). Props: `id`, `symbol`, `titel`, `zusammenfassung`, `offen?`, `ontoggle?`, `ton?` (z. B. `notfall` = rötliches Symbolfeld, `pass` = Ocker), Inhalt als `children`-Snippet.
- Create: `src/lib/components/stammblatt/ErlaubnisRaster.svelte`: Raster aus `erlaubnisKatalog`. 3 Spalten am Handy, Karte je Erlaubnis mit Symbol, Kurzname und Status-Punkt ✓ (grün `var(--farbe-wappen-gruen)`), ✕ (rot `var(--farbe-wappen-rot)`) oder „?“ (offen, leise). Vorschlag offen → gelb gestrichelter Rand und Punkt. Barrierefrei: jede Karte hat einen Text wie „Rad: nein“, Symbole sind `aria-hidden`.
- Create: `src/lib/components/stammblatt/AusweisKarte.svelte`: Abenteuer-Pass als Ausweis.
  - Karte mit Petrol-Verlauf (`var(--farbe-petrol-700)` → `var(--farbe-petrol-500)`), weiße Schrift.
  - Oben „JUNGSCHAR-AUSWEIS · {GRUPPE}“, Kreis mit Initiale, Name groß in `var(--schrift-anzeige)`, „„Rufname“ · N Jahre“.
  - Darunter die Liste der Abzeichen: farbiger Sticker-Punkt, **Titel**, **Datum** (`datumText`), **Anlass** (`wofuer` aus `abzeichenKatalog`). Ohne Abzeichen steht „Noch keine Abzeichen.“
  - Jedes Abzeichen hat ein `MehrMenue` „Abzeichen entfernen“ mit der bestehenden Rückfrage. Das Verhalten der bisherigen Seite wird übernommen, Dialogtitel „Abzeichen entfernen?“.
- Create: `src/lib/components/stammblatt/VorschlagMarke.svelte`: gelb gestrichelte Marke „Vorschlag von {vonName} · gilt schon · wartet auf die Eltern“.
- Modify: `src/routes/leitung/gruppe/[kind]/+page.svelte`: neu aufgebaut.
- Modify: `src/lib/components/leitung/Notfallkarte.svelte`: wird zum Inhalt des Abschnitts Notfallkarte oder durch ihn ersetzt (siehe unten).
- Test: `src/routes/leitung.e2e.ts`

**Seitenaufbau (Handy, nach Entwurf A):**
1. `SeitenKopf`: `ueber="Gruppe {Name}"`, `titel="{Vorname} {Nachname}"`, `untertitel="{Alter} Jahre · Geburtstag {geburtstagText} · {Gruppen}"`.
2. Marken-Zeile (Chips):
   - „⚠ Allergie“ (rot), wenn Allergien da sind.
   - „Fotos: nein“, wenn `fotos === false`.
   - „Allein heim: ja“, wenn `alleinHeim === true`.
   - „{n} Vorschlag offen“ bzw. „Vorschläge offen“ (gelb gestrichelt), wenn `vorschlaege.length > 0`.
3. Abschnitte, nur „Stammdaten“ ist standardmäßig offen:
   - 🪪 **Stammdaten**, Zusammenfassung „Rufname, Größe …“: Zeilen Rufname (oder „—“), Geboren (`datumText`), T-Shirt, Gruppen, Anwesenheit „War bei n von m eingetragenen Gruppenstunden“ (Logik von der bisherigen Seite übernehmen).
   - 🚸 **Erlaubnisse**, Zusammenfassung „{ja} ja · {nein} nein“ (plus „· {offen} offen“, falls > 0): `ErlaubnisRaster`.
   - 👨‍👧 **Abholung**, Zusammenfassung „{n} Personen“: Zeilen „Name (Beziehung)“ und Telefonnummer. Das **Aufklappen** ruft einmal pro Seitenbesuch `abholungAnsehen` auf.
   - 🩹 **Notfallkarte** (rötliches Symbolfeld), Zusammenfassung „{Allergien kurz}“ oder „keine Allergien“:
     - Inhalt: Kontakt 1 und 2, Allergien (mit `VorschlagMarke` beim Allergen, wenn ein Vorschlag dazu existiert), Medikamente, Ernährung, Hinweis.
     - Das **Aufklappen** ruft einmal pro Seitenbesuch `notfallkarteOeffnen` auf.
     - Die alte Komponente `Notfallkarte.svelte` ist danach überflüssig: löschen, wenn sie nirgends sonst verwendet wird (`grep -rn "Notfallkarte" src`).
   - 💬 **Hinweis für die Leitung**, Zusammenfassung „—“ oder die ersten Wörter: Text oder „Kein Hinweis.“ Bearbeiten kommt in Task 4.
   - ⭐ **Abenteuer-Pass** (Ocker), Zusammenfassung „{n} Abzeichen“: `AusweisKarte`.
4. Nicht sichtbare Kinder: der bestehende `{:else}`-Zweig bleibt.

Den Entwurf `.superpowers/brainstorm/1007-1792259787/content/stammblatt.html` (Variante A, C-Raster, E-Ausweis) als Vorlage für Abstände und Gefühl ansehen. Die Farben kommen aus den Tokens der App, nicht aus dem Entwurf.

**E2E (in `leitung.e2e.ts`)** den Test „Kind-Detail: voller Name, Notfallkarte …“ ersetzen durch:

```ts
test('Stammblatt: Kopf, Marken, Abschnitte, Raster, Ausweis', async ({ page }) => {
	await alsLeitung(page);
	await page.getByRole('region', { name: 'Deine Bereiche' }).getByRole('link', { name: /^Gruppe Füchse/ }).click();
	await page.getByRole('radio', { name: /Kinder \(/ }).check();
	await page.getByRole('link', { name: /Anna K\./ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anna Kraml');
	await expect(page.getByText('Geburtstag 14. März')).toBeVisible();
	await expect(page.getByText('1 Vorschlag offen')).toBeVisible();

	await page.getByText('Erlaubnisse', { exact: true }).click();
	await expect(page.getByText('Rad: nein')).toBeVisible();

	await page.getByText('Notfallkarte', { exact: true }).click();
	await expect(page.getByText('Martin Kraml (Papa)').first()).toBeVisible();
	await expect(page.getByText(/Vorschlag von Katrin/).first()).toBeVisible();

	await page.getByText('Abenteuer-Pass', { exact: true }).click();
	await expect(page.getByText('Noch keine Abzeichen.')).toBeVisible();
});

test('Stammblatt: Abzeichen mit Datum und Anlass, entfernen mit Rückfrage', async ({ page }) => {
	await alsLeitung(page);
	await page.getByRole('region', { name: 'Deine Bereiche' }).getByRole('link', { name: /^Gruppe Füchse/ }).click();
	await page.getByRole('radio', { name: /Kinder \(/ }).check();
	await page.getByRole('link', { name: /^Lena/ }).click();
	await page.getByText('Abenteuer-Pass', { exact: true }).click();
	await expect(page.getByText('26.09.2026')).toBeVisible();
	await expect(page.getByText('Bei einer Rätselrallye dabei')).toBeVisible();
	await page.getByRole('button', { name: 'Weitere Aktionen: Rallye' }).click();
	await page.getByRole('button', { name: 'Abzeichen entfernen' }).click();
	await page.getByRole('dialog', { name: 'Abzeichen entfernen?' }).getByRole('button', { name: 'Ja, entfernen' }).click();
	await expect(page.getByText('Bei einer Rätselrallye dabei')).toHaveCount(0);
});
```

Wenn die Zusammenfassung im `<summary>` den Zugriffsnamen verändert, die Locator auf `page.locator('summary', { hasText: 'Erlaubnisse' })` umstellen. Der bestehende Test „Kind-Detail gibt es nur für Kinder der eigenen Gruppe“ bleibt.

- [ ] Steps: Komponenten bauen → Seite umbauen → `npm run check`, `npm run lint`, `npx vitest --run` → `npx playwright test src/routes/leitung.e2e.ts src/routes/startseite.e2e.ts` (dort steht `/leitung/gruppe/k-anna-k` in der Liste „scrollt nicht seitwärts“) → Commit „Stammblatt am Handy: Aufklappen, Erlaubnis-Raster, Ausweis“ plus die Abschlusszeilen.

---

### Task 4: PC-Ansicht (F) und Bearbeiten durch die GL

**Files:**
- Modify: `src/routes/leitung/gruppe/[kind]/+page.svelte`
- Create: `src/lib/components/stammblatt/KinderListe.svelte`: Liste der Kinder der Gruppe des Kindes. Props: `gruppeId`, `aktivId`. Namen über `anzeigeNamen`, Warn-Symbol ⚠ bei Allergie, Links auf `/leitung/gruppe/[kind]`. Das aktive Kind ist markiert (`aria-current="page"`).
- Create: `src/lib/components/stammblatt/HinweisBearbeiten.svelte`: Knopf „Hinweis bearbeiten“ öffnet den bestehenden `Bestaetigung`-Dialog oder ein vergleichbares Dialogmuster der App (prüfe `Bestaetigung.svelte` und `Feld.svelte`). Darin eine Textarea mit Zähler „n / 200“. Speichern ruft `hinweisSetzen` auf, bei mehr als 200 Zeichen kommt eine Fehlermeldung am Feld. Danach erscheint die Meldung „Hinweis gespeichert.“ (`melden`).
- Create: `src/lib/components/stammblatt/VorschlagMachen.svelte`: Knopf „Vorschlag machen“ (im Abschnitt Notfallkarte für Allergien, im Abschnitt Erlaubnisse für Erlaubnisse). Er öffnet einen Dialog:
  - **Allergien:** Auswahl aus den 14 Allergenen, jeweils „ergänzen“ oder „entfernen“.
  - **Erlaubnisse:** Auswahl der Erlaubnis und ja/nein.
  - Der Hinweistext im Dialog lautet: „Gilt sofort. Die Eltern bekommen den Vorschlag zum Bestätigen.“
  - Bestätigen ruft `vorschlagMachen(kind.id, aenderung, stichtag)` und `melden(aenderungText(aenderung))` auf.
- Test: `src/routes/leitung.e2e.ts`

**PC-Layout (ab 960 px, Variante F):**
- Zweispaltig: links `KinderListe` (ca. 240 px, `position: sticky`), rechts das Stammblatt.
- Am PC sind alle Abschnitte offen. `<details>` bekommt `open`, das Aufklappen ist dann ohne Wirkung. Am PC wird das Notfall-Protokoll deshalb beim Erscheinen des Abschnitts geschrieben: einmal pro Seitenbesuch, sobald er im Sichtbereich ist (`IntersectionObserver`). Ist das zu aufwendig, gilt: Am PC bleibt nur die Notfallkarte zugeklappt, alle anderen Abschnitte sind offen.
- Rechts neben dem Stammblatt eine schmale **Sprungmarken**-Leiste (`position: sticky`): Stammdaten, Erlaubnisse, Abholung, Notfall, Hinweis, Pass. Links auf die Abschnitt-IDs, `scroll-margin-top` beachten.
- Am Handy bleibt alles wie in Task 3. Liste und Sprungmarken sind dort ausgeblendet.

**Rechte:** „Hinweis bearbeiten“ und „Vorschlag machen“ sehen GL, Verantwortliche und Admin. Alle, die das Stammblatt sehen dürfen, haben in der Testversion diese Rechte.

**E2E:**

```ts
test('Stammblatt: Hinweis bearbeiten und Vorschlag machen', async ({ page }) => {
	await alsLeitung(page);
	await page.getByRole('region', { name: 'Deine Bereiche' }).getByRole('link', { name: /^Gruppe Füchse/ }).click();
	await page.getByRole('radio', { name: /Kinder \(/ }).check();
	await page.getByRole('link', { name: /^Ben/ }).click();

	await page.getByRole('button', { name: 'Hinweis bearbeiten' }).click();
	const dialog = page.getByRole('dialog');
	await dialog.getByRole('textbox').fill('mag nicht vorne sitzen');
	await dialog.getByRole('button', { name: 'Speichern' }).click();
	await expect(page.getByText('mag nicht vorne sitzen')).toBeVisible();

	await page.getByRole('button', { name: 'Vorschlag machen' }).first().click();
	// Ablauf im Dialog je nach Umsetzung: Allergen „Eier“ ergänzen, bestätigen.
	await expect(page.getByText(/Allergie ergänzt: Eier/)).toBeVisible();
});
```

Die genauen Locator im Dialog an die Umsetzung anpassen. Die Prüfung bleibt: Der Vorschlag wirkt sofort, und die Meldung erscheint.

Für den PC-Teil zusätzlich, nur im Projekt `pc` (`test.skip(amHandy(page))`): Die Kinderliste ist sichtbar. Klick auf „Clara“ zeigt `h1` „Clara Leitner“, und die Sprungmarke „Pass“ ist ein Link.

- [ ] Steps: Umsetzen → `npm run check`, `npm run lint`, `npx vitest --run` → `npx playwright test src/routes/leitung.e2e.ts src/routes/startseite.e2e.ts` → Commit „Stammblatt: PC-Ansicht, Hinweis bearbeiten, Vorschläge“ plus die Abschlusszeilen.

---

### Task 5: Sichtprüfung, Doku, PR (macht der Controller)

- [ ] Build und Vorschau, in Brave als Leiter*in: Anna Kraml (Handy-Breite und PC), Lena (Abzeichen), Ben (Hinweis und Vorschlag), als Admin ein Wichtel-Kind. 390 px mit Playwright.
- [ ] `docs/STAND.md` §0: Paket 2 erledigt, als Nächstes Paket 3 „Gruppe verwalten“. Dabei „Ohne Gruppe“ → „Nicht zugeordnet“ und die eigene Gruppe für Mitglieder ohne feste Gruppe einplanen.
- [ ] Prüfliste: L9 (Kind-Detail) an das Stammblatt anpassen.
- [ ] Commit, Push (`git -c http.sslBackend=schannel push`), PR, Checks, Review, Squash-Merge.
