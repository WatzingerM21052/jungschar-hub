# Rework P2 Shell Handy – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die Handy-Navigation hat 4 Punkte: Start bzw. Leitungsraum · Kalender · Aktivitäten · Menü. Dazu kommen eine neue Aktivitäten-Seite, eine Menüseite mit Kategorien unter `/mehr` und eine Kopfleiste ohne Kontonamen.

**Architecture:** Die Sichtbarkeitsregeln stehen als reine Funktionen in `lib/` (`leitungsWerkzeuge`, `naechsterDienst`, `naechsteAktion`, `menueNavigation`), die Seiten zeigen nur an. Leitungsraum und Menü nutzen dieselbe Regel `leitungsWerkzeuge`. Die PC-Seitenleiste bleibt unverändert (P3).

**Tech Stack:** SvelteKit 2 und Svelte 5 (Runes), TypeScript, Vitest (Unit und `vitest-browser-svelte`), Playwright-E2E.

**Spezifikation:** `docs/superpowers/specs/2026-11-07-rework-p2-shell-handy-design.md`

## Global Constraints

- Arbeitsverzeichnis für Befehle: `apps/web`. Branch `feat/rework-p2-shell-handy`, ein Commit je Task, **nur explizite Pfade stagen** (nie `git add .` oder einen Ordner).
- Commit-Nachrichten enden mit `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Oberflächentexte auf Deutsch. Bezeichnungen aus `lib/wortschatz.ts` verwenden, wo es sie gibt (`wortschatz.hilfe.name` = „Hilfe & Schutz“, `wortschatz.aktionen.name`, `wortschatz.minisDienstplan.name`, `wortschatz.start.name`). „Ausloggen“ bleibt (E9).
- Keine Emoji und keine Zeichen `→ › ‹ ← ✓ ⋯ × ✕` im Markup. Icons nur über `Icon.svelte` und `lib/icons.ts`, sonst schlägt `lib/icons.spec.ts` fehl.
- Klickziele mindestens 44 px. Kein `transform` bei Hover oder Active, beim Tippen ändert sich nur die Fläche.
- Keine Zähler oder Badges an Navigationspunkten und Menüzeilen (Brief §5.3, Audit R5).
- „wird protokolliert“ steht nirgends in der Oberfläche.
- Rolle für die Navigation immer über `navRolle()` (Hauptrolle und Konto), nie über `demo.rolle`. Leitungsrechte nur, wenn `kontoSicht().leitung` true ist, denn bei Eltern- und Jugendkonten steht `demo.ichId` weiter auf `p-katrin`.
- Tests mit Datum hängen nie am echten Datum: Daten relativ zu `demoStichtag(tagSchluessel(new Date()))` anlegen oder einen festen Stichtag übergeben.
- Lokal nur die betroffenen Testdateien laufen lassen (RAM knapp), den vollen Lauf macht die CI. Befehle: `npx vitest run <datei>`, `npx playwright test <datei>`. Ist Port 4173 belegt, die Vorschau mit eigener Config auf 4174 starten.

## Dateien

| Datei | Änderung |
| ----- | -------- |
| `src/lib/verwaltung/rechte.ts` (+ `rechte.spec.ts`) | neu: `LeitungsWerkzeug`, `leitungsWerkzeuge(p)` |
| `src/lib/demo/minis.ts` (+ `minis.spec.ts`) | neu: `naechsterDienst(plan, minis, heute)` |
| `src/lib/demo/aktionen.ts` (+ `aktionen.spec.ts`) | neu: `naechsteAktion(liste, heute)` |
| `src/routes/leitung/+page.svelte` | Karten nach `leitungsWerkzeuge` filtern |
| `src/routes/minis/+page.svelte` | unverändert lassen. `naechsterDienst` baut dieselbe Auswahl nach, der Test sichert die Gleichheit ab |
| `src/lib/icons.ts` | neu: Icon `aktivitaeten` (Lucide „compass“) |
| `src/lib/navigation.ts` (+ `navigation.spec.ts`) | `hauptNavigation` mit 4 Punkten, `menueNavigation` statt `mehrNavigation` |
| `src/lib/components/Angemeldet.svelte` | Prop `hell` für hellen Grund |
| `src/routes/mehr/+page.svelte` (+ `mehr.svelte.spec.ts`) | Menüseite mit Kategorien |
| `src/routes/aktivitaeten/+page.svelte` (+ `aktivitaeten.svelte.spec.ts`) | neue Seite |
| `src/lib/components/KopfleisteHandy.svelte` | Wortmarke statt Name, Icon-Knopf Hilfe |
| `src/lib/e2e-hilfen.ts`, `src/routes/*.e2e.ts` | an „Menü“ und die 4 Punkte anpassen, neuer Weg `navigation.e2e.ts` |
| `src/lib/verwaltung/doppelrolle.spec.ts` | `/aktivitaeten` ist „gemeinsam“ |

---

### Task 1: Reine Regeln – Leitungswerkzeuge, nächster Dienst, nächste Aktion

**Files:**
- Modify: `apps/web/src/lib/verwaltung/rechte.ts`, `apps/web/src/lib/demo/minis.ts`, `apps/web/src/lib/demo/aktionen.ts`, `apps/web/src/routes/leitung/+page.svelte`
- Test: `apps/web/src/lib/verwaltung/rechte.spec.ts`, `apps/web/src/lib/demo/minis.spec.ts`, `apps/web/src/lib/demo/aktionen.spec.ts` (bestehende Dateien ergänzen; gibt es eine nicht, neu anlegen)

**Interfaces:**
- Produces:
  - `type LeitungsWerkzeug = 'gruppe' | 'planen' | 'minis' | 'aktionen' | 'verwaltung'`
  - `leitungsWerkzeuge(p: Person): LeitungsWerkzeug[]`, immer in der Reihenfolge gruppe, planen, minis, aktionen, verwaltung
  - `naechsterDienst(plan: readonly Gottesdienst[], minis: readonly string[], heute: string): { gottesdienst: Gottesdienst; rolle: Dienstrolle; mini: string } | undefined`
  - `naechsteAktion(liste: readonly AktionDetail[], heute: string): AktionDetail | undefined`

- [ ] **Step 1: Failing tests schreiben**

In `rechte.spec.ts` ergänzen (Personen aus `startPersonen`, `lib/demo/verwaltung.ts`):

```ts
import { startPersonen } from '../demo/verwaltung';
import { leitungsWerkzeuge } from './rechte';

const person = (id: string) => startPersonen.find((p) => p.id === id)!;

describe('leitungsWerkzeuge (Rework P2)', () => {
	it('GL: Gruppe, Planen, Aktionen, kein Minis-Plan, keine Verwaltung', () => {
		expect(leitungsWerkzeuge(person('p-katrin'))).toEqual(['gruppe', 'planen', 'aktionen']);
	});
	it('GL mit Zusatzrolle Minis (Sarah): zusätzlich Minis-Plan', () => {
		expect(leitungsWerkzeuge(person('p-sarah'))).toEqual(['gruppe', 'planen', 'minis', 'aktionen']);
	});
	it('nur Minis (Markus): nur der Minis-Plan, nichts aus der Jungschar', () => {
		expect(leitungsWerkzeuge(person('p-markus'))).toEqual(['minis']);
	});
	it('Verantwortliche und Admin: alles', () => {
		const alle = ['gruppe', 'planen', 'minis', 'aktionen', 'verwaltung'];
		expect(leitungsWerkzeuge(person('p-theresa'))).toEqual(alle);
		expect(leitungsWerkzeuge(person('p-johanna'))).toEqual(alle);
	});
});
```

In `minis.spec.ts` ergänzen:

```ts
import { naechsterDienst, type Gottesdienst } from './minis';

const gd = (id: string, tag: string, dienste: Gottesdienst['dienste']): Gottesdienst => ({
	id,
	start: `${tag}T09:30`,
	titel: id,
	dienste
});

describe('naechsterDienst (Rework P2)', () => {
	const plan = [
		gd('g-alt', '2026-11-01', [{ rolle: 'Leuchter', mini: 'Jonas' }]),
		gd('g-spaet', '2026-11-22', [{ rolle: 'Kreuz', mini: 'Jonas' }]),
		gd('g-frueh', '2026-11-15', [{ rolle: 'Leuchter', mini: 'Hanna' }, { rolle: 'Kreuz', mini: 'Mia' }])
	];
	it('frühester kommender Dienst eines der eigenen Minis, Vergangenes zählt nicht', () => {
		expect(naechsterDienst(plan, ['Jonas'], '2026-11-07')?.gottesdienst.id).toBe('g-spaet');
		const d = naechsterDienst(plan, ['Jonas', 'Hanna'], '2026-11-07');
		expect([d?.gottesdienst.id, d?.mini, d?.rolle]).toEqual(['g-frueh', 'Hanna', 'Leuchter']);
	});
	it('heute zählt noch als kommend', () => {
		expect(naechsterDienst(plan, ['Jonas'], '2026-11-01')?.gottesdienst.id).toBe('g-alt');
	});
	it('ohne eigene Minis oder ohne kommenden Dienst: undefined', () => {
		expect(naechsterDienst(plan, [], '2026-11-07')).toBeUndefined();
		expect(naechsterDienst(plan, ['Jonas'], '2026-12-01')).toBeUndefined();
	});
});
```

In `aktionen.spec.ts` ergänzen:

```ts
import { aktionen, naechsteAktion } from './aktionen';

describe('naechsteAktion (Rework P2)', () => {
	it('erste Aktion der Liste, deren Anmeldung noch nicht beendet ist', () => {
		// herbstausflug: Schluss 30.10., sternsingen-2027: 1.12., lager: 31.3.2027
		expect(naechsteAktion(aktionen, '2026-11-07')?.id).toBe('sternsingen-2027');
		expect(naechsteAktion(aktionen, '2026-10-20')?.id).toBe('herbstausflug');
	});
	it('keine offene Anmeldung: undefined', () => {
		expect(naechsteAktion(aktionen, '2027-04-01')).toBeUndefined();
	});
});
```

- [ ] **Step 2: Laufen lassen, Fehlschlag sehen**

Run: `npx vitest run src/lib/verwaltung/rechte.spec.ts src/lib/demo/minis.spec.ts src/lib/demo/aktionen.spec.ts`
Expected: FAIL („leitungsWerkzeuge is not a function“ o. Ä.)

- [ ] **Step 3: Umsetzen**

`rechte.ts`, unter `istJungscharLeitung`:

```ts
/** Werkzeuge im Leitungsraum und unter Menü → Organisation (Rework P2). */
export type LeitungsWerkzeug = 'gruppe' | 'planen' | 'minis' | 'aktionen' | 'verwaltung';

/**
 * Welche Leitungswerkzeuge eine Person sieht. Eine Regel für Leitungsraum-Karten
 * und Menü, damit beide nie auseinanderlaufen. Reine Minis-Verantwortliche
 * sehen nur den Minis-Plan (P0b).
 */
export function leitungsWerkzeuge(p: Person): LeitungsWerkzeug[] {
	const jungschar = istJungscharLeitung(p);
	const liste: LeitungsWerkzeug[] = [];
	if (jungschar) liste.push('gruppe', 'planen');
	if (darfMinisFuehren(p)) liste.push('minis');
	if (jungschar) liste.push('aktionen');
	if (istVerwaltung(p)) liste.push('verwaltung');
	return liste;
}
```

`minis.ts`, unter `gottesdienstVergangen`:

```ts
/**
 * Der nächste kommende Dienst eines der eigenen Minis (Rework P2, Aktivitäten-Seite).
 * Dieselbe Auswahl wie „Meine Dienste“ auf /minis: Dienste mit `mini` in `minis`,
 * nicht vergangen (der Tag zählt), frühester Beginn.
 */
export function naechsterDienst(
	plan: readonly Gottesdienst[],
	minis: readonly string[],
	heute: string
): { gottesdienst: Gottesdienst; rolle: Dienstrolle; mini: string } | undefined {
	return plan
		.filter((g) => !gottesdienstVergangen(g, heute))
		.flatMap((g) =>
			g.dienste
				.filter((d) => d.mini && minis.includes(d.mini))
				.map((d) => ({ gottesdienst: g, rolle: d.rolle, mini: d.mini! }))
		)
		.sort((a, b) => a.gottesdienst.start.localeCompare(b.gottesdienst.start))[0];
}
```

`aktionen.ts`, unter `anmeldeStatus`:

```ts
/** Die erste Aktion der (zeitlich geordneten) Liste mit noch offener Anmeldung (Rework P2). */
export function naechsteAktion(
	liste: readonly AktionDetail[],
	heute: string
): AktionDetail | undefined {
	return liste.find((a) => anmeldeStatus(a, heute) !== 'geschlossen');
}
```

`routes/leitung/+page.svelte`:
- `leitungsWerkzeuge` aus `#lib/verwaltung/rechte.ts` importieren.
- Die Konstanten `minisPlan` und `nurMinis` entfernen, wenn sie sonst nirgends gebraucht werden (mit Grep prüfen; sonst stehen lassen).
- `bereiche` so umbauen, dass alle fünf Karten-Objekte immer gebaut werden und danach gefiltert wird:

```ts
	const werkzeuge = $derived(leitungsWerkzeuge(ich()));
	const bereiche = $derived<Bereich[]>(
		(<Bereich[]>[
			{ id: 'gruppe' /* … bisheriges Objekt unverändert … */ },
			{ id: 'planen' /* … */ },
			{ id: 'minis' /* … */ },
			{ id: 'aktionen' /* … */ },
			{ id: 'verwaltung' /* … */ }
		]).filter((b) => werkzeuge.includes(b.id as LeitungsWerkzeug))
	);
```

Die Inhalte der fünf Objekte (Titel, Pfad, Icon, Ton, Stand, Schnellwege) übernimmst du wörtlich aus dem heutigen Code. Es ändert sich nur die Art der Bedingung.

- [ ] **Step 4: Tests grün**

Run: `npx vitest run src/lib/verwaltung/rechte.spec.ts src/lib/demo/minis.spec.ts src/lib/demo/aktionen.spec.ts src/routes/leitung`
Expected: PASS. Die bestehenden Leitungsraum-Tests (`doppelrolle`, `uebergabe`, `layout`) bleiben grün.

Run: `npx svelte-check --threshold error` (bzw. `npm run check`)
Expected: 0 Fehler

- [ ] **Step 5: Commit**

```bash
git add src/lib/verwaltung/rechte.ts src/lib/verwaltung/rechte.spec.ts src/lib/demo/minis.ts src/lib/demo/minis.spec.ts src/lib/demo/aktionen.ts src/lib/demo/aktionen.spec.ts src/routes/leitung/+page.svelte
git commit -m "feat(p2): Regeln für Leitungswerkzeuge, nächsten Dienst und nächste Aktion"
```

---

### Task 2: Navigationsdaten – 4 Punkte und Menü-Kategorien

**Files:**
- Modify: `apps/web/src/lib/navigation.ts`, `apps/web/src/lib/icons.ts`
- Test: `apps/web/src/lib/navigation.spec.ts`

**Interfaces:**
- Consumes: `LeitungsWerkzeug` aus Task 1
- Produces:
  - `hauptNavigation(rolle: Rolle): NavEintrag[]` mit 4 Einträgen, ids `start|leitung`, `kalender`, `aktivitaeten`, `menue`
  - `type MenueKategorie = { id: 'bereich' | 'entdecken' | 'organisation' | 'konto'; titel: string; eintraege: (NavEintrag & { hinweis: string })[] }`
  - `menueNavigation(rolle: Rolle, mitFamilie: boolean, werkzeuge: readonly LeitungsWerkzeug[]): MenueKategorie[]`, leere Kategorien fallen weg
  - `mehrNavigation` entfällt. `pcNavigation`, `seitenNavigation` und `fussNavigation` bleiben unverändert.

- [ ] **Step 1: Failing tests schreiben**

In `navigation.spec.ts`: Den Import von `mehrNavigation` durch `menueNavigation` ersetzen, die Tests „hat am Handy genau fünf feste Punkte“ und „hat je Kontoart genau fünf Punkte …“ ersetzen. Gibt es einen Test für `mehrNavigation`, wird er durch die folgenden ersetzt:

```ts
const titel = (k: ReturnType<typeof menueNavigation>) => k.map((x) => x.titel);
const labels = (k: ReturnType<typeof menueNavigation>, id: string) =>
	k.find((x) => x.id === id)?.eintraege.map((e) => e.label);

it('hat je Kontoart genau vier Punkte in der unteren Leiste', () => {
	for (const rolle of rollen) expect(hauptNavigation(rolle)).toHaveLength(4);
	expect(hauptNavigation('eltern').map((e) => e.label)).toEqual([
		'Start', 'Kalender', 'Aktivitäten', 'Menü'
	]);
	expect(hauptNavigation('jugend')).toEqual(hauptNavigation('eltern'));
	expect(hauptNavigation('leitung').map((e) => e.label)).toEqual([
		'Leitungsraum', 'Kalender', 'Aktivitäten', 'Menü'
	]);
});

it('Aktivitäten ist auch auf Aktionen und Minis aktiv, Menü auf seinen Zielen', () => {
	const [, , aktivitaeten, menue] = hauptNavigation('eltern');
	for (const p of ['/aktivitaeten', '/aktionen', '/aktionen/lager-2027', '/minis'])
		expect(eintragAktiv(aktivitaeten, p)).toBe(true);
	expect(eintragAktiv(aktivitaeten, '/kalender')).toBe(false);
	for (const p of ['/mehr', '/mehr/kinder/k-ben', '/spiele', '/spiele/uno', '/fundbuero', '/galerie', '/hilfe', '/einstellungen'])
		expect(eintragAktiv(menue, p)).toBe(true);
	expect(eintragAktiv(menue, '/minis')).toBe(false);
	const leitungsraum = hauptNavigation('leitung')[0];
	expect(eintragAktiv(leitungsraum, '/leitung/aktionen')).toBe(true);
});

describe('menueNavigation (Rework P2)', () => {
	it('Eltern: Mein Bereich mit Familienpunkten, Entdecken, Konto & Hilfe, keine Organisation', () => {
		const k = menueNavigation('eltern', false, []);
		expect(titel(k)).toEqual(['Mein Bereich', 'Entdecken', 'Konto & Hilfe']);
		expect(labels(k, 'bereich')).toEqual(['Meine Kinder', 'Infos', 'Abenteuer-Pass']);
		expect(labels(k, 'entdecken')).toEqual(['Galerie', 'Spielesammlung', 'Fundbüro']);
		expect(labels(k, 'konto')).toEqual(['Hilfe & Schutz', 'Einstellungen']);
	});
	it('Jugend und Mitglieder: Meine Daten', () => {
		expect(labels(menueNavigation('jugend', false, []), 'bereich')).toEqual(['Meine Daten']);
	});
	it('GL ohne Elternkonto: kein Mein Bereich, Organisation nach Werkzeugen', () => {
		const k = menueNavigation('leitung', false, ['gruppe', 'planen', 'aktionen']);
		expect(titel(k)).toEqual(['Entdecken', 'Organisation', 'Konto & Hilfe']);
		expect(labels(k, 'organisation')).toEqual(['Gruppe', 'Planen', 'Anmeldungen & Küche']);
	});
	it('GL mit Elternkonto (Katrin): Mein Bereich mit Familienpunkten', () => {
		const k = menueNavigation('leitung', true, ['gruppe', 'planen', 'aktionen']);
		expect(labels(k, 'bereich')).toEqual(['Meine Kinder', 'Infos', 'Abenteuer-Pass']);
	});
	it('nur Minis (Markus): Organisation nur mit dem Minis-Plan', () => {
		expect(labels(menueNavigation('leitung', false, ['minis']), 'organisation')).toEqual([
			'Minis-Dienstplan'
		]);
	});
	it('Verwaltung: alle fünf Werkzeuge in fester Reihenfolge', () => {
		const k = menueNavigation('leitung', false, ['gruppe', 'planen', 'minis', 'aktionen', 'verwaltung']);
		expect(k.find((x) => x.id === 'organisation')?.eintraege.map((e) => e.pfad)).toEqual([
			'/leitung/gruppe', '/leitung/planen', '/leitung/minis', '/leitung/aktionen', '/leitung/verwaltung'
		]);
	});
	it('Negativ: ohne Leitungsrolle nie Organisation, auch wenn Werkzeuge übergeben werden', () => {
		for (const rolle of ['eltern', 'jugend'] as const)
			expect(menueNavigation(rolle, false, ['verwaltung']).some((x) => x.id === 'organisation')).toBe(false);
	});
	it('jede Zeile hat einen Hinweis, keine Zahlen (keine Zähler)', () => {
		const k = menueNavigation('leitung', true, ['gruppe', 'planen', 'minis', 'aktionen', 'verwaltung']);
		for (const e of k.flatMap((x) => x.eintraege)) {
			expect(e.hinweis.length).toBeGreaterThan(0);
			expect(e.label + e.hinweis).not.toMatch(/\d/);
		}
	});
});
```

Ist `wortschatz.minisDienstplan.name` nicht „Minis-Dienstplan“, im Test den tatsächlichen Wert aus `wortschatz` verwenden (Import), keinen Text hart kodieren. Das gilt auch für „Abenteuer-Pass“ (`wortschatz.abenteuerPass.name`). Den Test „enthält keine einzelnen Termine oder Aktionen“ auf `hauptNavigation('leitung')` und alle `menueNavigation`-Einträge erweitern.

- [ ] **Step 2: Fehlschlag sehen**

Run: `npx vitest run src/lib/navigation.spec.ts`
Expected: FAIL

- [ ] **Step 3: Umsetzen**

`icons.ts`: In der Objektliste neben `mehr` einfügen:

```ts
	// Lucide „compass“: Aktivitäten (Rework P2)
	aktivitaeten: [{ kreis: { cx: 12, cy: 12, r: 10 } }, 'm16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z'],
```

(Format wie bei `clock`; hat die Kreisform einen anderen Schlüssel, das Format von `clock` übernehmen.)

`navigation.ts`:
- `handyNavigation` auf 4 Einträge umstellen, Aktionen und Minis fallen weg:

```ts
/** Untere Leiste am Handy: genau vier Punkte (Brief §5.1). */
export const handyNavigation: NavEintrag[] = [
	{ id: 'start', label: wortschatz.start.name, pfad: '/', icon: 'start' },
	{ id: 'kalender', label: 'Kalender', pfad: '/kalender', icon: 'kalender' },
	{
		id: 'aktivitaeten',
		label: 'Aktivitäten',
		pfad: '/aktivitaeten',
		icon: 'aktivitaeten',
		auch: ['/aktionen', '/minis']
	},
	{
		id: 'menue',
		label: 'Menü',
		pfad: '/mehr',
		icon: 'mehr',
		auch: ['/spiele', '/fundbuero', '/galerie', '/hilfe', '/einstellungen']
	}
];
```

- Den Kommentar an `hauptNavigation` auf „genau vier Punkte“ ändern, die Logik bleibt.
- `mehrNavigation` löschen und dafür einfügen:

```ts
type MenueEintrag = NavEintrag & { hinweis: string };
export type MenueKategorie = {
	id: 'bereich' | 'entdecken' | 'organisation' | 'konto';
	titel: string;
	eintraege: MenueEintrag[];
};

const hinweise: Record<string, string> = {
	kinder: 'Stammblatt, Notfallkarte, Einwilligungen',
	daten: 'Dein Stammblatt und was deine Eltern sehen',
	infos: 'Nachrichten der Leitung an eure Gruppen',
	pass: 'Abzeichen eurer Kinder',
	galerie: 'Fotos von Aktionen',
	spiele: 'Spiele für Gruppenstunde und Lager',
	fundbuero: 'Liegen gebliebene Sachen',
	hilfe: 'Notrufe und Ansprechpersonen',
	einstellungen: 'Konto, Benachrichtigungen, Fotos'
};

/** Leitungswerkzeuge im Menü, Reihenfolge wie `leitungsWerkzeuge` (Rework P2). */
const werkzeugEintraege: Record<LeitungsWerkzeug, MenueEintrag> = {
	gruppe: { id: 'gruppe', label: 'Gruppe', pfad: '/leitung/gruppe', icon: 'gruppen', hinweis: 'Kinder, Anwesenheit, Abzeichen' },
	planen: { id: 'planen', label: 'Planen', pfad: '/leitung/planen', icon: 'kalender', hinweis: 'Termine und Infos an die Gruppe' },
	minis: { id: 'minisplan', label: wortschatz.minisDienstplan.name, pfad: '/leitung/minis', icon: 'dienstplan', hinweis: 'Dienste einteilen, Tausch bestätigen' },
	aktionen: { id: 'leitung-aktionen', label: 'Anmeldungen & Küche', pfad: '/leitung/aktionen', icon: 'aktionen', hinweis: 'Wer kommt mit, was wird gekocht' },
	verwaltung: { id: 'verwaltung', label: 'Verwaltung', pfad: '/leitung/verwaltung', icon: 'einstellungen', hinweis: 'Personen, Anfragen, Papierkorb' }
};
const reihenfolge: LeitungsWerkzeug[] = ['gruppe', 'planen', 'minis', 'aktionen', 'verwaltung'];

const mitHinweis = (e: NavEintrag): MenueEintrag => ({ ...e, hinweis: hinweise[e.id] ?? '' });

/**
 * Kategorien der Menüseite `/mehr` (Brief §5.2, Rework P2). Die Sichtbarkeit
 * der Leitungswerkzeuge kommt von außen (`leitungsWerkzeuge`). Ohne Leitungsrolle
 * gibt es nie eine Organisation. Leere Kategorien fallen weg. „Konto & Hilfe“
 * gilt nur bis P4 (Profilmenü); Kontowechsel und Ausloggen ergänzt die Seite.
 */
export function menueNavigation(
	rolle: Rolle,
	mitFamilie: boolean,
	werkzeuge: readonly LeitungsWerkzeug[]
): MenueKategorie[] {
	const bereich =
		rolle === 'eltern' || (rolle === 'leitung' && mitFamilie)
			? familienEintraege
			: rolle === 'jugend'
				? ichEintraege
				: [];
	const organisation =
		rolle === 'leitung' ? reihenfolge.filter((w) => werkzeuge.includes(w)).map((w) => werkzeugEintraege[w]) : [];
	const kategorien: MenueKategorie[] = [
		{ id: 'bereich', titel: 'Mein Bereich', eintraege: bereich.map(mitHinweis) },
		{ id: 'entdecken', titel: 'Entdecken', eintraege: entdecken.map(mitHinweis) },
		{ id: 'organisation', titel: 'Organisation', eintraege: organisation },
		{ id: 'konto', titel: 'Konto & Hilfe', eintraege: fussNavigation.map(mitHinweis) }
	];
	return kategorien.filter((k) => k.eintraege.length > 0);
}
```

mit `const entdecken: NavEintrag[]` = Galerie, Spielesammlung, Fundbüro in **dieser** Reihenfolge (Brief §5.2). Die Einträge holst du über die id aus `pcNavigation[1].eintraege`, ohne die PC-Seitenleiste umzusortieren:

```ts
const entdecken = ['galerie', 'spiele', 'fundbuero'].map(
	(id) => pcNavigation[1].eintraege.find((e) => e.id === id)!
);
```

`import type { LeitungsWerkzeug } from './verwaltung/rechte';` oben ergänzen.

- [ ] **Step 4: Tests grün**

Run: `npx vitest run src/lib/navigation.spec.ts src/lib/icons.spec.ts`
Expected: PASS. Danach `npm run check`. Fehler in `routes/mehr/+page.svelte` (Import `mehrNavigation`) sind hier erwartet und werden in Task 3 behoben. Damit der Commit kompiliert, in diesem Task in `routes/mehr/+page.svelte` nur den Import auf `menueNavigation` umstellen und `kacheln` vorläufig als `menueNavigation(...).flatMap((k) => k.eintraege)` bilden.

- [ ] **Step 5: Commit**

```bash
git add src/lib/navigation.ts src/lib/navigation.spec.ts src/lib/icons.ts src/routes/mehr/+page.svelte
git commit -m "feat(p2): untere Leiste mit vier Punkten, Menü-Kategorien als Daten"
```

---

### Task 3: Menüseite `/mehr`

**Files:**
- Modify: `apps/web/src/routes/mehr/+page.svelte`, `apps/web/src/lib/components/Angemeldet.svelte`
- Test: `apps/web/src/routes/mehr/mehr.svelte.spec.ts` (neu)

**Interfaces:**
- Consumes: `menueNavigation`, `MenueKategorie` (Task 2), `leitungsWerkzeuge` (Task 1), `navRolle`, `kontoSicht` (`#lib/demo/bereich.svelte.ts`), `ich` (`#lib/demo/auswahl.svelte.ts`)
- Produces: `Angemeldet.svelte` mit Prop `hell?: boolean` (Standard false = wie heute auf dunklem Grund)

- [ ] **Step 1: Failing Komponententest**

Vorlage für Aufbau und Imports ist `src/routes/minis/minis.svelte.spec.ts`. Die Konten setzt du über `anmelden(ansicht)` aus `#lib/demo/sitzung.svelte.ts`; die Ansicht-Namen stehen in `lib/demo/konten.ts` (`eltern`, `jugend`, `leitung`, `leitungWichtel`, `minis`, `verantwortlich`, `admin` …).

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

const ueberschriften = () =>
	page.getByRole('heading', { level: 2 }).elements().map((e) => e.textContent?.trim());

describe('Menüseite (Rework P2)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Eltern: Kategorien, Titel „Menü“, Kontowechsel und Ausloggen im letzten Block', async () => {
		anmelden('eltern');
		await render(Seite);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Menü');
		expect(ueberschriften()).toEqual(['Mein Bereich', 'Entdecken', 'Konto & Hilfe']);
		await expect.element(page.getByRole('link', { name: /Meine Kinder/ })).toBeVisible();
		await expect.element(page.getByText('Familie Berger')).toBeVisible();
		await expect.element(page.getByRole('button', { name: /Ausloggen/ })).toBeVisible();
	});

	it('GL Katrin: Organisation ohne Minis-Plan und Verwaltung, Mein Bereich wegen Elternkonto', async () => {
		anmelden('leitung');
		await render(Seite);
		expect(ueberschriften()).toEqual(['Mein Bereich', 'Entdecken', 'Organisation', 'Konto & Hilfe']);
		await expect.element(page.getByRole('link', { name: /Anmeldungen & Küche/ })).toBeVisible();
		expect(page.getByRole('link', { name: /Verwaltung/ }).elements()).toHaveLength(0);
		expect(page.getByRole('link', { name: /Minis-Dienstplan/ }).elements()).toHaveLength(0);
	});

	it('Markus (nur Minis): Organisation nur mit dem Minis-Plan', async () => {
		anmelden('minis');
		await render(Seite);
		await expect.element(page.getByRole('link', { name: /Minis-Dienstplan/ })).toBeVisible();
		expect(page.getByRole('link', { name: /^Gruppe/ }).elements()).toHaveLength(0);
	});

	it('Jugend: keine Organisation, auch wenn intern noch p-katrin als Person steht', async () => {
		anmelden('jugend');
		await render(Seite);
		expect(ueberschriften()).not.toContain('Organisation');
	});
});
```

Passt ein Name nicht (Ausloggen ist z. B. ein Link statt Button, Ansicht heißt anders), richtest du dich nach dem tatsächlichen `RollenSchalter` bzw. `konten.ts`. Die Aussage des Tests bleibt dieselbe.

- [ ] **Step 2: Fehlschlag sehen**

Run: `npx vitest run src/routes/mehr/mehr.svelte.spec.ts`
Expected: FAIL (Titel „Mehr“, keine h2)

- [ ] **Step 3: `Angemeldet.svelte` um `hell` erweitern**

```svelte
	let { hell = false }: { hell?: boolean } = $props();
```

`<p class="angemeldet" class:hell>` und im Stil eine Variante für hellen Grund: Name `var(--text)`, Zusatz `var(--text-leise)`. Der Kreis bleibt gleich. Die bestehenden Stile für den dunklen Grund nicht ändern.

- [ ] **Step 4: Menüseite schreiben**

`routes/mehr/+page.svelte` komplett ersetzen:

```svelte
<script lang="ts">
	import { resolve } from '$app/paths';
	import Angemeldet from '#lib/components/Angemeldet.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import RollenSchalter from '#lib/components/RollenSchalter.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { ich } from '#lib/demo/auswahl.svelte.ts';
	import { kontoSicht, navRolle } from '#lib/demo/bereich.svelte.ts';
	import { menueNavigation } from '#lib/navigation.ts';
	import { leitungsWerkzeuge } from '#lib/verwaltung/rechte.ts';

	// Nach Hauptrolle und Konto, nie nach der wirkenden Rolle (GL zugleich Elternteil, #79).
	// Leitungsrechte nur mit echter Leitungsperson: Bei Eltern- und Jugendkonten
	// steht `demo.ichId` weiter auf der Standardperson.
	const rolle = $derived(navRolle());
	const sicht = $derived(kontoSicht());
	const kategorien = $derived(
		menueNavigation(
			rolle,
			rolle === 'leitung' && !!sicht.elternKonto,
			rolle === 'leitung' && sicht.leitung ? leitungsWerkzeuge(ich()) : []
		)
	);
</script>

<svelte:head><title>Menü · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Menü" />

{#each kategorien as k (k.id)}
	<section class="kategorie" aria-labelledby="menue-{k.id}">
		<h2 id="menue-{k.id}">{k.titel}</h2>
		<div class="karte">
			{#if k.id === 'konto'}
				<div class="wer"><Angemeldet hell /></div>
			{/if}
			<ul>
				{#each k.eintraege as e (e.id)}
					<li>
						<a href={resolve(e.pfad as '/')} class="zeile" class:hilfe={e.id === 'hilfe'}>
							<span class="icon"><Icon name={e.icon} groesse={20} /></span>
							<span class="text"><strong>{e.label}</strong><span>{e.hinweis}</span></span>
							<Icon name="chevron-right" groesse={18} />
						</a>
					</li>
				{/each}
			</ul>
			{#if k.id === 'konto'}
				<div class="rolle"><RollenSchalter /></div>
			{/if}
		</div>
	</section>
{/each}

<footer class="fuss">Impressum und Datenschutz folgen vor dem Echtbetrieb.</footer>

<style>
	.kategorie + .kategorie {
		margin-top: var(--abstand-5);
	}
	h2 {
		margin: 0 0 var(--abstand-2) var(--abstand-2);
		font-size: var(--text-klein);
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--text-leise);
	}
	.karte {
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		overflow: hidden;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	li + li .zeile,
	.wer + ul li:first-child .zeile {
		border-top: 1px solid var(--farbe-linie);
	}
	.zeile {
		display: flex;
		align-items: center;
		gap: var(--abstand-3);
		min-height: 56px;
		padding: var(--abstand-2) var(--abstand-3);
		color: var(--text);
		text-decoration: none;
	}
	.zeile:hover,
	.zeile:focus-visible {
		background: var(--akzent-hell);
	}
	.zeile:active {
		background: var(--farbe-petrol-100);
	}
	.zeile > :global(svg:last-child) {
		margin-left: auto;
		flex-shrink: 0;
		color: var(--text-leise);
	}
	.icon {
		width: 36px;
		height: 36px;
		flex-shrink: 0;
		border-radius: var(--radius-klein);
		background: var(--akzent-hell);
		color: var(--navigation);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.hilfe .icon {
		background: var(--warnung-flaeche);
		color: var(--farbe-wappen-rot);
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.text span {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.wer {
		padding: var(--abstand-3);
	}
	.rolle {
		padding: var(--abstand-3);
		border-top: 1px solid var(--farbe-linie);
	}
	.fuss {
		padding-top: var(--abstand-5);
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	@media (min-width: 960px) {
		.kategorie {
			max-width: 640px;
		}
	}
</style>
```

Gibt es ein Token nicht (z. B. `--text-klein`, `--warnung-flaeche`), das nächstliegende aus `lib/design/tokens.css` nehmen. Keine Hex-Werte im Komponentencode. Ist der `RollenSchalter` für den dunklen Grund gestaltet, zeigt er ohne `dunkel` schon heute unter „Mehr“ die helle Variante; die bleibt.

- [ ] **Step 5: Tests grün**

Run: `npx vitest run src/routes/mehr/mehr.svelte.spec.ts src/lib/icons.spec.ts`
Expected: PASS, `npm run check` ohne Fehler.

- [ ] **Step 6: Commit**

```bash
git add src/routes/mehr/+page.svelte src/routes/mehr/mehr.svelte.spec.ts src/lib/components/Angemeldet.svelte
git commit -m "feat(p2): Menüseite mit Kategorien statt Kacheln"
```

---

### Task 4: Aktivitäten-Seite `/aktivitaeten`

**Files:**
- Create: `apps/web/src/routes/aktivitaeten/+page.svelte`
- Test: `apps/web/src/routes/aktivitaeten/aktivitaeten.svelte.spec.ts`, `apps/web/src/lib/verwaltung/doppelrolle.spec.ts` (ergänzen)

**Interfaces:**
- Consumes: `naechsterDienst`, `naechsteAktion`, `leitungsWerkzeuge` (Task 1); `meineMinis` (`#lib/demo/familie.svelte.ts`); `aktionen` (`#lib/demo/aktionen.ts`); `demo.dienstplan`; `demoStichtag`, `tagSchluessel`, `formatTag`

- [ ] **Step 1: Failing tests**

`doppelrolle.spec.ts`: Im Test „alles andere ist gemeinsam …“ den Pfad `'/aktivitaeten'` in die Liste aufnehmen.

`aktivitaeten.svelte.spec.ts` (Dienstplan relativ zum Stichtag wie in `minis.svelte.spec.ts`):

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoStichtag } from '#lib/demo/termine.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import { tagSchluessel } from '#lib/kalender.ts';
import { tagPlus } from '#lib/leitung.ts';
import { meineMinis } from '#lib/demo/familie.svelte.ts';
import Seite from './+page.svelte';

const heute = demoStichtag(tagSchluessel(new Date()));

describe('Aktivitäten (Rework P2)', () => {
	beforeEach(() => demoZuruecksetzen());

	it('zwei getrennte Karten mit Links zu Aktionen und Minis', async () => {
		anmelden('eltern');
		await render(Seite);
		await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Aktivitäten');
		await expect.element(page.getByRole('link', { name: /^Aktionen/ })).toHaveAttribute('href', expect.stringMatching(/\/aktionen$/));
		await expect.element(page.getByRole('link', { name: /^Minis/ })).toHaveAttribute('href', expect.stringMatching(/\/minis$/));
	});

	it('Minis-Vorschau zeigt den nächsten eigenen Dienst, sonst „Kein Dienst eingeteilt“', async () => {
		anmelden('eltern');
		const mini = meineMinis()[0];
		demo.dienstplan = [
			{ id: 'g1', start: `${tagPlus(heute, 2)}T09:30`, titel: 'Sonntagsmesse', dienste: [{ rolle: 'Leuchter', mini }] }
		];
		await render(Seite);
		await expect.element(page.getByText(/Nächster Dienst/)).toBeVisible();
		demo.dienstplan = [];
		await expect.element(page.getByText('Kein Dienst eingeteilt')).toBeVisible();
	});

	it('Eltern sehen keine Leitungs-Links', async () => {
		anmelden('eltern');
		await render(Seite);
		expect(page.getByRole('link', { name: 'Anmeldungen & Küche' }).elements()).toHaveLength(0);
		expect(page.getByRole('link', { name: 'Plan führen' }).elements()).toHaveLength(0);
	});

	it('GL Katrin: Anmeldungen & Küche ja, Plan führen nein', async () => {
		anmelden('leitung');
		await render(Seite);
		await expect.element(page.getByRole('link', { name: 'Anmeldungen & Küche' })).toBeVisible();
		expect(page.getByRole('link', { name: 'Plan führen' }).elements()).toHaveLength(0);
	});

	it('Markus (nur Minis): Plan führen ja, Anmeldungen & Küche nein', async () => {
		anmelden('minis');
		await render(Seite);
		await expect.element(page.getByRole('link', { name: 'Plan führen' })).toBeVisible();
		expect(page.getByRole('link', { name: 'Anmeldungen & Küche' }).elements()).toHaveLength(0);
	});
});
```

Liefert `meineMinis()` für das Elternkonto keinen Mini, ein Konto mit Mini verwenden (`jugend`/Sophie oder das, was `/minis` „Meine Dienste“ zeigt).

- [ ] **Step 2: Fehlschlag sehen**

Run: `npx vitest run src/routes/aktivitaeten src/lib/verwaltung/doppelrolle.spec.ts`
Expected: FAIL (Seite fehlt)

- [ ] **Step 3: Seite schreiben**

```svelte
<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import SeitenKopf from '#lib/components/SeitenKopf.svelte';
	import { aktionen, naechsteAktion } from '#lib/demo/aktionen.ts';
	import { ich } from '#lib/demo/auswahl.svelte.ts';
	import { kontoSicht, navRolle } from '#lib/demo/bereich.svelte.ts';
	import { meineMinis } from '#lib/demo/familie.svelte.ts';
	import { naechsterDienst } from '#lib/demo/minis.ts';
	import { demoStichtag } from '#lib/demo/termine.ts';
	import { demo } from '#lib/demo/zustand.svelte.ts';
	import { formatTag } from '#lib/format.ts';
	import { tagSchluessel } from '#lib/kalender.ts';
	import { leitungsWerkzeuge } from '#lib/verwaltung/rechte.ts';
	import { wortschatz } from '#lib/wortschatz.ts';

	/*
	 * Rework P2 (Brief §9.1, Erweiterung §17): eine Übersicht mit zwei klar
	 * getrennten Zugängen. Die Inhalte bleiben auf /aktionen und /minis.
	 */
	const heute = demoStichtag(tagSchluessel(new Date()));
	const aktion = $derived(naechsteAktion(aktionen, heute));
	const minis = $derived(meineMinis());
	const dienst = $derived(naechsterDienst(demo.dienstplan, minis, heute));
	// Leitungsrechte nur mit echter Leitungsperson (siehe Menüseite).
	const werkzeuge = $derived(
		navRolle() === 'leitung' && kontoSicht().leitung ? leitungsWerkzeuge(ich()) : []
	);
</script>

<svelte:head><title>Aktivitäten · Jungschar-Hub</title></svelte:head>

<SeitenKopf titel="Aktivitäten" />

<div class="karten">
	<section class="karte">
		<a class="haupt" href={resolve('/aktionen')}>
			<span class="icon"><Icon name="aktionen" groesse={24} /></span>
			<span class="text">
				<strong>{wortschatz.aktionen.name}</strong>
				<span>Ausflüge, Lager, Feste</span>
				<span class="vorschau">
					{#if aktion}Als Nächstes: {aktion.titel} · {aktion.zeitraum}{:else}Gerade ist keine Anmeldung offen.{/if}
				</span>
			</span>
			<Icon name="chevron-right" groesse={18} />
		</a>
		{#if werkzeuge.includes('aktionen')}
			<a class="leitung" href={resolve('/leitung/aktionen')}>
				<Icon name="leitung" groesse={16} /><span>Anmeldungen & Küche</span>
			</a>
		{/if}
	</section>

	<section class="karte">
		<a class="haupt" href={resolve('/minis')}>
			<span class="icon"><Icon name="minis" groesse={24} /></span>
			<span class="text">
				<strong>Minis</strong>
				<span>Dienstplan und Tausch</span>
				<span class="vorschau">
					{#if dienst}
						Nächster Dienst{minis.length > 1 ? ` von ${dienst.mini}` : ''}: {formatTag(dienst.gottesdienst.start)}
					{:else}Kein Dienst eingeteilt{/if}
				</span>
			</span>
			<Icon name="chevron-right" groesse={18} />
		</a>
		{#if werkzeuge.includes('minis')}
			<a class="leitung" href={resolve('/leitung/minis')}>
				<Icon name="dienstplan" groesse={16} /><span>Plan führen</span>
			</a>
		{/if}
	</section>
</div>

<style>
	.karten {
		display: grid;
		gap: var(--abstand-3);
	}
	@media (min-width: 960px) {
		.karten {
			grid-template-columns: 1fr 1fr;
			max-width: 960px;
		}
	}
	.karte {
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: var(--radius-mittel);
		overflow: hidden;
	}
	.haupt {
		display: flex;
		align-items: flex-start;
		gap: var(--abstand-3);
		padding: var(--abstand-4);
		color: var(--text);
		text-decoration: none;
	}
	.haupt > :global(svg:last-child) {
		margin-left: auto;
		align-self: center;
		flex-shrink: 0;
		color: var(--text-leise);
	}
	.haupt:hover,
	.haupt:focus-visible,
	.leitung:hover,
	.leitung:focus-visible {
		background: var(--akzent-hell);
	}
	.icon {
		width: 46px;
		height: 46px;
		flex-shrink: 0;
		border-radius: var(--radius-mittel);
		background: var(--akzent-hell);
		color: var(--navigation);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: var(--abstand-1);
		min-width: 0;
	}
	.text span {
		font-size: var(--text-klein);
		color: var(--text-leise);
	}
	.text .vorschau {
		color: var(--text);
		font-weight: 600;
	}
	.leitung {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		min-height: 44px;
		padding: 0 var(--abstand-4);
		border-top: 1px solid var(--farbe-linie);
		color: var(--akzent);
		font-weight: 700;
		font-size: var(--text-klein);
		text-decoration: none;
	}
</style>
```

`formatTag` bekommt den vollen lokalen Beginn (`2026-11-15T09:30`), nicht nur das Datum: `new Date('2026-11-15')` wäre UTC. Gibt es die Icons `leitung` oder `dienstplan` nicht, nimm eines aus `lib/icons.ts`, das es gibt.

- [ ] **Step 4: Tests grün**

Run: `npx vitest run src/routes/aktivitaeten src/lib/verwaltung/doppelrolle.spec.ts src/lib/icons.spec.ts`
Expected: PASS, `npm run check` ohne Fehler.

- [ ] **Step 5: Commit**

```bash
git add src/routes/aktivitaeten/+page.svelte src/routes/aktivitaeten/aktivitaeten.svelte.spec.ts src/lib/verwaltung/doppelrolle.spec.ts
git commit -m "feat(p2): Aktivitäten-Übersicht mit Aktionen und Minis"
```

---

### Task 5: Kopfleiste am Handy ohne Namen

**Files:**
- Modify: `apps/web/src/lib/components/KopfleisteHandy.svelte`

- [ ] **Step 1: Umsetzen**

```svelte
<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from './Icon.svelte';
	import TestdatenHinweis from './TestdatenHinweis.svelte';
	import { wortschatz } from '../wortschatz';
</script>

<!--
	Kopfleiste am Handy (Brief §5.3, Rework P2): kein Kontoname. Rechts vorerst
	nur Hilfe & Schutz als Icon-Knopf; P4/P5 setzen Glocke und Profilbild hierher.
-->
<header class="kopfleiste">
	<div class="marke">
		<a class="wortmarke" href={resolve('/')}>Jungschar-Hub</a>
		<TestdatenHinweis />
	</div>
	<a class="hilfe" href={resolve('/hilfe')} aria-label={wortschatz.hilfe.name} title={wortschatz.hilfe.name}>
		<Icon name="hilfe" groesse={22} />
	</a>
</header>
```

Stil: `.kopfleiste` übernimmst du unverändert. `.marke` ist wie das heutige `.wer` gebaut (Spalte, `gap: 2px`, `min-width: 0`). `.wortmarke` nutzt `font-family: var(--schrift-anzeige)`, `font-size: 20px`, `color: var(--navigation-text)`, ohne Unterstreichung. `.hilfe` ist 44 × 44 px, `display: flex` und zentriert, `border-radius: var(--radius-knopf)`, `color: var(--navigation-text)`, ohne Hintergrund; bei Hover oder Fokus `background: color-mix(in srgb, var(--navigation-text) 15%, transparent)`. Kein `transform`. Prüfe, dass `TestdatenHinweis` ohne `dunkel` auf dem dunklen Grund lesbar ist wie bisher; die Kopfleiste hat ihn bisher auch ohne `dunkel` benutzt.

Achtung bei der Wortmarke für Leitungskonten: Der Link `/` führt Leitung beim Betreten auf die Startseite. Ist das für Leitung unpassend, den Link wie in `Seitenleiste.svelte` (Zeile ~26) auf `konten[ansichtVon(...)].start` setzen; diese Lösung ist dort schon bewährt.

- [ ] **Step 2: Prüfen**

Run: `npm run check` und `npx vitest run src/lib/icons.spec.ts`
Expected: ohne Fehler bzw. PASS. Das sichtbare Ergebnis prüft Task 6 per E2E.

- [ ] **Step 3: Commit**

```bash
git add src/lib/components/KopfleisteHandy.svelte
git commit -m "feat(p2): Kopfleiste am Handy mit Wortmarke statt Kontoname"
```

---

### Task 6: E2E anpassen und neuer Navigationsweg

**Files:**
- Modify: `apps/web/src/lib/e2e-hilfen.ts`, `apps/web/src/routes/rahmen.e2e.ts`, `apps/web/src/routes/anmeldung.e2e.ts`, `apps/web/src/routes/bereiche.e2e.ts`, `apps/web/src/routes/doppelrolle.e2e.ts`, `apps/web/src/routes/konten.e2e.ts`, `apps/web/src/routes/leitung.e2e.ts`, `apps/web/src/routes/startseite.e2e.ts`. Dazu jede weitere Datei, die eine Suche nach `'Mehr'`, `name: 'Minis'`, `name: 'Aktionen'` oder `Hilfe & Schutz` in Navigationszusammenhang findet.
- Create: `apps/web/src/routes/navigation.e2e.ts`

**Regeln für die Anpassung (Inhalt der Tests bleibt, nur der Weg ändert sich):**
- Am Handy heißt der Link in der Hauptnavigation `Menü` statt `Mehr`. Die Überschrift auf `/mehr` ist `Menü`.
- `kontoWechseln` am Handy: über `Menü` klicken, dann wie bisher `getByRole('main').getByRole('radio', …)`.
- `ueberMehr` behält Namen und Signatur (viele Aufrufer), klickt aber `Menü`. Am Handy ist das Ziel ein Link in `main`. Am PC stehen Leitungswerkzeuge nicht in der Seitenleiste; Aufrufer mit Leitungszielen gibt es heute nicht, das bleibt so.
- Tests, die am Handy `Minis` oder `Aktionen` in der Hauptnavigation anklicken, gehen jetzt über `Aktivitäten` und klicken dann in `main` den Link `/^Minis/` bzw. `/^Aktionen/`. Am PC bleibt der Weg über die Seitenleiste.
- `rahmen.e2e.ts`: Die erwarteten Punkte am Handy sind `['Start', 'Kalender', 'Aktivitäten', 'Menü']` bzw. `['Leitungsraum', 'Kalender', 'Aktivitäten', 'Menü']`. Die Prüfung „Familie Berger ist angemeldet“ / „Katrin ist angemeldet“ erfolgt am Handy nicht mehr in der Kopfleiste, sondern nach Klick auf `Menü` im Block Konto & Hilfe. Zusätzlich: Am Handy enthält `.kopfleiste` weder „Familie Berger“ noch „Katrin“. Die Testnamen von „fünf“ auf „vier“ ändern.
- Hilfe & Schutz in der Kopfleiste ist jetzt ein Link mit dem zugänglichen Namen „Hilfe & Schutz“ (aria-label). `getByRole('link', { name: 'Hilfe & Schutz' })` findet ihn weiter. Wo ein Test ihn in der Hauptnavigation sucht, erst `Menü` öffnen.
- Der Test `MehrMenue: Escape …` in `leitung.e2e.ts` betrifft die Komponente `MehrMenue` (⋯-Menü), nicht die Navigation. Er wird nicht umbenannt; nur sein Weg dorthin (`ueberMehrAlsLeitung`) muss funktionieren.

- [ ] **Step 1: Neuer E2E `navigation.e2e.ts`**

```ts
import { alsLeitung, amHandy, expect, hauptnavigation, kontoWechseln, test } from '../lib/e2e-hilfen';

test('Handy: Aktivitäten führt zu Aktionen und Minis und bleibt dort aktiv', async ({ page }) => {
	test.skip(!amHandy(page), 'nur Handy');
	await page.goto('/');
	await hauptnavigation(page).getByRole('link', { name: 'Aktivitäten' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aktivitäten');
	await page.getByRole('main').getByRole('link', { name: /^Minis/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Minis');
	await expect(hauptnavigation(page).getByRole('link', { name: 'Aktivitäten' })).toHaveAttribute('aria-current', 'page');
	await page.goBack();
	await page.getByRole('main').getByRole('link', { name: /^Aktionen/ }).click();
	await expect(page).toHaveURL(/\/aktionen$/);
});

test('Handy: Menü zeigt Entdecken, für die Leitung auch Organisation', async ({ page }) => {
	test.skip(!amHandy(page), 'nur Handy');
	await page.goto('/');
	await hauptnavigation(page).getByRole('link', { name: 'Menü' }).click();
	await expect(page.getByRole('heading', { level: 2, name: 'Entdecken' })).toBeVisible();
	await expect(page.getByRole('heading', { level: 2, name: 'Organisation' })).toHaveCount(0);
	await alsLeitung(page);
	await hauptnavigation(page).getByRole('link', { name: 'Menü' }).click();
	await page.getByRole('main').getByRole('link', { name: /Anmeldungen & Küche/ }).click();
	await expect(page).toHaveURL(/\/leitung\/aktionen$/);
	await expect(hauptnavigation(page).getByRole('link', { name: 'Leitungsraum' })).toHaveAttribute('aria-current', 'page');
});

test('Handy: Kopfleiste ohne Kontonamen, Hilfe & Schutz mit einem Tipp', async ({ page }) => {
	test.skip(!amHandy(page), 'nur Handy');
	await page.goto('/');
	const kopf = page.locator('.kopfleiste');
	await expect(kopf).toContainText('Jungschar-Hub');
	await expect(kopf).not.toContainText('Familie Berger');
	await kopf.getByRole('link', { name: 'Hilfe & Schutz' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hilfe & Schutz');
});

test('PC: /aktivitaeten ist erreichbar', async ({ page }) => {
	test.skip(amHandy(page), 'nur PC');
	await page.goto('/');
	await kontoWechseln(page, /Elternteil/);
	await page.goto('/aktivitaeten');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Aktivitäten');
});
```

Wenn `page.goto('/aktivitaeten')` an der Vorschau-Basis scheitert (Deep-Link-404 auf `vite preview`, siehe STAND), stattdessen von `/` aus per `page.evaluate(() => history.pushState…)` gehen oder den Test über einen Link in der App führen. Der Kniff `direktAls()` aus `leitung.e2e.ts` ist die Vorlage. Die E2E-Fixture meldet bei jedem `page.goto` als Eltern an; `kontoWechseln(… /Elternteil/)` im PC-Test ist dann überflüssig und darf entfallen.

- [ ] **Step 2: Bestehende E2E anpassen** (nach den Regeln oben)

- [ ] **Step 3: Betroffene Dateien laufen lassen**

Run: `npx playwright test src/routes/navigation.e2e.ts src/routes/rahmen.e2e.ts src/routes/konten.e2e.ts src/routes/doppelrolle.e2e.ts`
danach: `npx playwright test src/routes/anmeldung.e2e.ts src/routes/bereiche.e2e.ts src/routes/startseite.e2e.ts src/routes/leitung.e2e.ts`
Expected: PASS in beiden Projekten (Handy und PC). Die Dateien `fotos`, `meinkind` und `protokoll` nutzen nur `ueberMehr`/`kontoWechseln`; davon reicht lokal `meinkind.e2e.ts` als Stichprobe, den Rest prüft die CI.

- [ ] **Step 4: Unit- und Komponententests komplett**

Run: `npx vitest run`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/e2e-hilfen.ts src/routes/navigation.e2e.ts src/routes/rahmen.e2e.ts src/routes/anmeldung.e2e.ts src/routes/bereiche.e2e.ts src/routes/doppelrolle.e2e.ts src/routes/konten.e2e.ts src/routes/leitung.e2e.ts src/routes/startseite.e2e.ts
git commit -m "test(p2): E2E auf vier Punkte und Menü umgestellt, neuer Navigationsweg"
```

(Weitere geänderte E2E-Dateien einzeln dazunehmen.)

---

### Abschluss (Controller, nicht Umsetzer)

- Review mit Zustandsketten-Tabelle: je Rolle (Eltern, Jugend, Mitglied, GL Katrin mit Elternkonto, Sarah, Markus, Theresa, Johanna) Hauptpunkte, Menü-Kategorien und Aktivitäten-Links gegen Spezifikation §2–§4.
- Screenshots vorher und nachher: 390 px mit Playwright, 1280 px in Brave (Start, Aktivitäten, Menü, Leitungsraum).
- Doku: `docs/STAND.md` §0, Audit §8 (P2 erledigt), Memory.
- PR, CI abwarten, `gh pr merge --squash --delete-branch`.
