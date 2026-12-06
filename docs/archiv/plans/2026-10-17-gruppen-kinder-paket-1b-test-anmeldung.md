# Gruppen und Kinder verwalten · Paket 1b: Test-Anmeldung

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die Testversion startet wie im Echtbetrieb mit einer Anmeldeseite. Statt Passkey gibt es Knöpfe „Als Admin anmelden“, „Als Leiter*in (Katrin, Füchse) anmelden“ usw. Die Wahl übersteht ein Neuladen. Mit „Abmelden“ kommt man zurück zur Anmeldeseite.

**Architecture:** Reine Speicher-Funktionen in `src/lib/demo/anmeldung.ts` (sessionStorage wird hineingereicht, damit testbar). Die Sitzung (`angemeldet`) lebt in `src/lib/demo/sitzung.svelte.ts` und setzt `demo.rolle`/`demo.ichId`. Ein Wächter in `src/routes/+layout.ts` leitet ohne Anmeldung auf `/anmelden` um, außer bei `/anmelden` und `/hilfe` (Hilfe & Kinderschutz muss immer erreichbar sein). Die Anmeldeseite läuft ohne App-Rahmen. Der bisherige Kontowechsel bleibt als Abkürzung und speichert jetzt ebenfalls.

**Tech Stack:** SvelteKit 3 (adapter-static, `ssr=false`, `prerender=true`, Fallback `404.html`), Svelte 5 Runes, Vitest (`server`-Projekt für `*.spec.ts`), Playwright (`handy`, `pc`).

## Global Constraints

- Nur Fantasiedaten. Oberflächentexte Deutsch, echte Umlaute, Gendern mit `*`.
- **Navigation schlank:** kein neuer Menüpunkt. „Abmelden“ ist ein Knopf unter dem Kontowechsel (Seitenleiste unten und Seite „Mehr“), kein Navigationseintrag.
- **Hilfe & Kinderschutz (`/hilfe`) ist ohne Anmeldung erreichbar.** Auf der Anmeldeseite steht ein Link dorthin.
- Browser-Speicher nur für diese Bequemlichkeit: `sessionStorage`, jeder Zugriff in `try/catch`. Ohne Speicher (privates Fenster, gesperrt) funktioniert die App trotzdem, man muss sich nur nach jedem Neuladen neu anmelden.
- Schlüssel im Speicher: `jungschar-hub:anmeldung`, Wert: JSON-String einer `Ansicht`, z. B. `"admin"`.
- „Mitglied ab 18“ (ehemaliges Kind mit eigenem Konto) bekommt einen **deaktivierten** Knopf mit dem Zusatz „kommt mit Paket 4“. Erwachsene ohne Kind oder Mitgliedschaft bekommen kein Konto.
- Importe in Komponenten `#lib/...` mit Endung, in `src/lib` relativ ohne Endung.
- E2E-Locator mit `exact: true`, wo Namen sich überschneiden können („Leiter*in“ gibt es jetzt zweimal: Katrin und Sarah).
- Branch `feat/test-anmeldung` (schon angelegt). Nur explizite Pfade stagen, `git show --stat HEAD` nach jedem Commit. Commit-Nachrichten enden mit `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Abnahme: `npm run check`, `npm run lint`, `npx vitest --run`, `npx playwright test` alle grün; Sichtprüfung der Anmeldeseite in Brave und bei 390 px.

Alle Befehle laufen in `apps/web`.

---

### Task 1: Speicher, Sitzung und Ansicht für Sarah

**Files:**
- Create: `src/lib/demo/anmeldung.ts`
- Create: `src/lib/demo/anmeldung.spec.ts`
- Create: `src/lib/demo/sitzung.svelte.ts`
- Create: `src/lib/demo/sitzung.spec.ts`
- Modify: `src/lib/demo/konten.ts`
- Modify: `src/lib/demo/konten.spec.ts`

**Interfaces:**
- Consumes: `Ansicht`, `ansichten`, `konten` aus `konten.ts`; `demo` aus `zustand.svelte.ts` (`demo.rolle`, `demo.ichId`)
- Produces:
  - `ANMELDUNG_SCHLUESSEL = 'jungschar-hub:anmeldung'`
  - `type Speicher = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>`
  - `anmeldungLesen(speicher: Speicher | null): Ansicht | null`
  - `anmeldungSpeichern(speicher: Speicher | null, ansicht: Ansicht): void`
  - `anmeldungLoeschen(speicher: Speicher | null): void`
  - `sitzung: { angemeldet: boolean }` (`$state`)
  - `anmelden(ansicht: Ansicht): void`, `abmelden(): void`, `sitzungWiederherstellen(): boolean`
  - neue Ansicht `'leitungWichtel'` (Sarah) in `Ansicht`, `konten`, `ansichten`

- [ ] **Step 1: Failing Tests für den Speicher**

`src/lib/demo/anmeldung.spec.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
	ANMELDUNG_SCHLUESSEL,
	anmeldungLesen,
	anmeldungLoeschen,
	anmeldungSpeichern,
	type Speicher
} from './anmeldung';

function speicher(start: Record<string, string> = {}): Speicher & { daten: Record<string, string> } {
	const daten = { ...start };
	return {
		daten,
		getItem: (k) => daten[k] ?? null,
		setItem: (k, v) => {
			daten[k] = v;
		},
		removeItem: (k) => {
			delete daten[k];
		}
	};
}

const kaputt: Speicher = {
	getItem: () => {
		throw new Error('gesperrt');
	},
	setItem: () => {
		throw new Error('gesperrt');
	},
	removeItem: () => {
		throw new Error('gesperrt');
	}
};

describe('Test-Anmeldung im Sitzungsspeicher', () => {
	it('speichert und liest eine Ansicht', () => {
		const s = speicher();
		anmeldungSpeichern(s, 'admin');
		expect(s.daten[ANMELDUNG_SCHLUESSEL]).toBe('"admin"');
		expect(anmeldungLesen(s)).toBe('admin');
	});

	it('liefert null ohne Eintrag, ohne Speicher und bei Unsinn', () => {
		expect(anmeldungLesen(speicher())).toBeNull();
		expect(anmeldungLesen(null)).toBeNull();
		expect(anmeldungLesen(speicher({ [ANMELDUNG_SCHLUESSEL]: '"hacker"' }))).toBeNull();
		expect(anmeldungLesen(speicher({ [ANMELDUNG_SCHLUESSEL]: '{kaputt' }))).toBeNull();
	});

	it('löscht die Anmeldung', () => {
		const s = speicher({ [ANMELDUNG_SCHLUESSEL]: '"eltern"' });
		anmeldungLoeschen(s);
		expect(anmeldungLesen(s)).toBeNull();
	});

	it('wirft nie, auch wenn der Speicher gesperrt ist', () => {
		expect(anmeldungLesen(kaputt)).toBeNull();
		expect(() => anmeldungSpeichern(kaputt, 'admin')).not.toThrow();
		expect(() => anmeldungLoeschen(kaputt)).not.toThrow();
	});
});
```

- [ ] **Step 2: Laufen lassen, muss fehlschlagen**

Run: `npx vitest --run --project server src/lib/demo/anmeldung.spec.ts`
Expected: FAIL (Modul fehlt).

- [ ] **Step 3: Speicher umsetzen**

`src/lib/demo/anmeldung.ts`:

```ts
/**
 * Test-Anmeldung (Paket 1b): Die gewählte Ansicht bleibt im Sitzungsspeicher
 * des Tabs, damit sie ein Neuladen übersteht. Nur eine Bequemlichkeit: Ohne
 * Speicher läuft alles, man meldet sich dann eben neu an. Im Echtbetrieb
 * ersetzt das die Anmeldung mit Passkey.
 */
import { ansichten, type Ansicht } from './konten';

export const ANMELDUNG_SCHLUESSEL = 'jungschar-hub:anmeldung';

export type Speicher = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function anmeldungLesen(speicher: Speicher | null): Ansicht | null {
	try {
		const roh = speicher?.getItem(ANMELDUNG_SCHLUESSEL);
		if (!roh) return null;
		const wert: unknown = JSON.parse(roh);
		return ansichten.includes(wert as Ansicht) ? (wert as Ansicht) : null;
	} catch {
		return null;
	}
}

export function anmeldungSpeichern(speicher: Speicher | null, ansicht: Ansicht): void {
	try {
		speicher?.setItem(ANMELDUNG_SCHLUESSEL, JSON.stringify(ansicht));
	} catch {
		// Speicher gesperrt: Anmeldung gilt nur bis zum Neuladen.
	}
}

export function anmeldungLoeschen(speicher: Speicher | null): void {
	try {
		speicher?.removeItem(ANMELDUNG_SCHLUESSEL);
	} catch {
		// nichts zu tun
	}
}
```

- [ ] **Step 4: Laufen lassen, muss bestehen**

Run: `npx vitest --run --project server src/lib/demo/anmeldung.spec.ts`
Expected: PASS (4 Tests).

- [ ] **Step 5: Ansicht für Sarah (GL Wichtel) in `konten.ts`**

- `export type Ansicht = Rolle | 'verantwortlich' | 'admin';` → `export type Ansicht = Rolle | 'leitungWichtel' | 'verantwortlich' | 'admin';`
- In `konten` nach dem Eintrag `leitung` einfügen:

```ts
	leitungWichtel: {
		rolle: 'leitung',
		person: 'p-sarah',
		titel: 'Leiter*in',
		name: 'Sarah',
		zusatz: 'Leitung Wichtel',
		initialen: 'S',
		farbe: 'var(--farbe-ocker)',
		start: '/leitung'
	},
```

- `ansichten` → `['eltern', 'jugend', 'leitung', 'leitungWichtel', 'verantwortlich', 'admin']`

In `konten.spec.ts` die erwartete Liste von `ansichten` entsprechend anpassen und ergänzen:

```ts
	it('Sarah leitet die Wichtel und hat eine eigene Ansicht', () => {
		expect(konten.leitungWichtel).toMatchObject({ rolle: 'leitung', person: 'p-sarah' });
		expect(ansichtVon('leitung', 'p-sarah')).toBe('leitungWichtel');
	});
```

Den bisherigen Test `ansichtVon('leitung', 'p-sarah') → 'leitung'` (Rückfall für GL ohne eigene Ansicht) auf eine Person ohne Ansicht umstellen: `ansichtVon('leitung', 'p-lukas')` → `'leitung'`.

- [ ] **Step 6: Failing Tests für die Sitzung**

`src/lib/demo/sitzung.spec.ts`:

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ANMELDUNG_SCHLUESSEL } from './anmeldung';
import { abmelden, anmelden, sitzung, sitzungWiederherstellen } from './sitzung.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

function speicherAttrappe() {
	const daten: Record<string, string> = {};
	return {
		daten,
		getItem: (k: string) => daten[k] ?? null,
		setItem: (k: string, v: string) => {
			daten[k] = v;
		},
		removeItem: (k: string) => {
			delete daten[k];
		}
	};
}

describe('Sitzung der Testversion', () => {
	let speicher: ReturnType<typeof speicherAttrappe>;

	beforeEach(() => {
		demoZuruecksetzen();
		speicher = speicherAttrappe();
		vi.stubGlobal('sessionStorage', speicher);
		sitzung.angemeldet = false;
	});
	afterEach(() => vi.unstubAllGlobals());

	it('anmelden setzt Rolle und Person und merkt sich die Ansicht', () => {
		anmelden('admin');
		expect(sitzung.angemeldet).toBe(true);
		expect(demo.rolle).toBe('leitung');
		expect(demo.ichId).toBe('p-johanna');
		expect(speicher.daten[ANMELDUNG_SCHLUESSEL]).toBe('"admin"');
	});

	it('Eltern ändern die Person der Leitung nicht', () => {
		anmelden('leitungWichtel');
		anmelden('eltern');
		expect(demo.rolle).toBe('eltern');
		expect(demo.ichId).toBe('p-sarah');
	});

	it('stellt eine gespeicherte Anmeldung nach dem Neuladen wieder her', () => {
		speicher.daten[ANMELDUNG_SCHLUESSEL] = '"leitungWichtel"';
		expect(sitzungWiederherstellen()).toBe(true);
		expect(sitzung.angemeldet).toBe(true);
		expect(demo.ichId).toBe('p-sarah');
	});

	it('ohne gespeicherte Anmeldung bleibt man abgemeldet', () => {
		expect(sitzungWiederherstellen()).toBe(false);
		expect(sitzung.angemeldet).toBe(false);
	});

	it('abmelden vergisst die Anmeldung', () => {
		anmelden('admin');
		abmelden();
		expect(sitzung.angemeldet).toBe(false);
		expect(speicher.daten[ANMELDUNG_SCHLUESSEL]).toBeUndefined();
	});

	it('funktioniert ohne sessionStorage', () => {
		vi.stubGlobal('sessionStorage', undefined);
		anmelden('jugend');
		expect(sitzung.angemeldet).toBe(true);
		expect(demo.rolle).toBe('jugend');
	});
});
```

- [ ] **Step 7: Laufen lassen, muss fehlschlagen**

Run: `npx vitest --run --project server src/lib/demo/sitzung.spec.ts`
Expected: FAIL (Modul fehlt).

- [ ] **Step 8: Sitzung umsetzen**

`src/lib/demo/sitzung.svelte.ts`:

```ts
/**
 * Wer in der Testversion angemeldet ist (Paket 1b). Im Echtbetrieb kommt das
 * aus der Anmeldung mit Passkey.
 */
import { anmeldungLesen, anmeldungLoeschen, anmeldungSpeichern, type Speicher } from './anmeldung';
import { konten, type Ansicht } from './konten';
import { demo } from './zustand.svelte';

export const sitzung = $state({ angemeldet: false });

/** sessionStorage, falls vorhanden und erreichbar. */
function speicher(): Speicher | null {
	try {
		return globalThis.sessionStorage ?? null;
	} catch {
		return null;
	}
}

function uebernehmen(ansicht: Ansicht): void {
	const konto = konten[ansicht];
	demo.rolle = konto.rolle;
	if (konto.person) demo.ichId = konto.person;
	sitzung.angemeldet = true;
}

export function anmelden(ansicht: Ansicht): void {
	uebernehmen(ansicht);
	anmeldungSpeichern(speicher(), ansicht);
}

export function abmelden(): void {
	sitzung.angemeldet = false;
	anmeldungLoeschen(speicher());
}

/** Nach dem Neuladen: gespeicherte Anmeldung übernehmen. */
export function sitzungWiederherstellen(): boolean {
	const ansicht = anmeldungLesen(speicher());
	if (ansicht) uebernehmen(ansicht);
	return sitzung.angemeldet;
}
```

- [ ] **Step 9: Tests laufen lassen**

Run: `npx vitest --run --project server src/lib/demo/anmeldung.spec.ts src/lib/demo/sitzung.spec.ts src/lib/demo/konten.spec.ts`
Expected: PASS.

- [ ] **Step 10: Commit**

```bash
git add src/lib/demo/anmeldung.ts src/lib/demo/anmeldung.spec.ts src/lib/demo/sitzung.svelte.ts src/lib/demo/sitzung.spec.ts src/lib/demo/konten.ts src/lib/demo/konten.spec.ts
git commit -m "Test-Anmeldung: Sitzung mit Sitzungsspeicher, Ansicht für Sarah

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git show --stat HEAD
```

Hinweis: `npm run check` darf hier schon grün sein. Falls `RollenSchalter`/Seiten `ansichten` mit fester Länge erwarten, behebt das Task 2.

---

### Task 2: Anmeldeseite, Wächter, Abmelden, E2E

**Files:**
- Create: `src/routes/anmelden/+page.svelte`
- Modify: `src/routes/+layout.ts`
- Modify: `src/routes/+layout.svelte`
- Modify: `src/lib/components/RollenSchalter.svelte`
- Modify: `src/lib/components/Seitenleiste.svelte`
- Modify: `src/routes/mehr/+page.svelte`
- Modify: `src/lib/e2e-hilfen.ts`
- Modify: `src/routes/bereiche.e2e.ts`, `konten.e2e.ts`, `leitung.e2e.ts`, `rahmen.e2e.ts`, `startseite.e2e.ts` (nur die `test`/`expect`-Importzeile)
- Create: `src/routes/anmeldung.e2e.ts`

**Interfaces:**
- Consumes: `sitzung`, `anmelden`, `abmelden`, `sitzungWiederherstellen` (Task 1), `konten`, `Ansicht`, `ansichtVon`
- Produces: Route `/anmelden`; in `e2e-hilfen.ts` exportierte `test` und `expect` (mit vorab angemeldetem Elternteil)

- [ ] **Step 1: Wächter in `+layout.ts`**

`src/routes/+layout.ts` ersetzen durch:

```ts
import { browser } from '$app/environment';
import { resolve } from '$app/paths';
import { redirect } from '@sveltejs/kit';
import { sitzung, sitzungWiederherstellen } from '#lib/demo/sitzung.svelte.ts';
import type { LayoutLoad } from './$types';

// Reine Client-App: alles wird vorab als statische Dateien gebaut (GitHub Pages).
export const prerender = true;
export const ssr = false;

/** Ohne Anmeldung erreichbar. Hilfe & Kinderschutz muss immer offen sein. */
const frei = ['/anmelden', '/hilfe'];

// Testversion (Paket 1b): Ohne Anmeldung geht es zur Anmeldeseite.
export const load: LayoutLoad = ({ url }) => {
	if (!browser) return;
	if (sitzung.angemeldet || sitzungWiederherstellen()) return;
	const pfad = url.pathname.replace(/\/$/, '') || '/';
	if (frei.some((f) => pfad.endsWith(f))) return;
	redirect(307, resolve('/anmelden'));
};
```

Hinweis zum Basis-Pfad: Live liegt die App unter `/jungschar-hub`. Deshalb wird mit `endsWith` geprüft und das Ziel mit `resolve` gebaut. Prüfe nach dem Build, dass `url.pathname` für `/hilfe` wirklich auf `/hilfe` endet (auch mit Schrägstrich am Ende). Prüfe außerdem: Ruft SvelteKit `load` bei jeder clientseitigen Navigation neu auf? Ohne Abhängigkeit von `url` würde es das nicht tun. Durch die Nutzung von `url.pathname` hängt `load` von der URL ab und läuft bei jeder Navigation. Das ist gewollt, denn nach „Abmelden“ soll jede weitere Seite zur Anmeldung führen.

- [ ] **Step 2: Anmeldeseite ohne App-Rahmen**

In `src/routes/+layout.svelte`:
- `import { page } from '$app/state';` ergänzen.
- `<AppRahmen>{@render children()}</AppRahmen>` ersetzen durch:

```svelte
{#if page.route.id === '/anmelden'}
	{@render children()}
{:else}
	<AppRahmen>
		{@render children()}
	</AppRahmen>
{/if}
```

`src/routes/anmelden/+page.svelte` anlegen. Aufbau und Inhalt (Gestaltung mit den bestehenden Design-Tokens aus `#lib/design/tokens.css`, im Stil der App: dunkler Petrol-Hintergrund `var(--navigation)`, helle Karte, Schrift `var(--schrift-anzeige)` für die Überschrift, abgerundete Flächen wie `RollenSchalter`. Keine `transform`-Hover-Effekte auf Knöpfen. Am Handy (390 px) ohne seitliches Scrollen, 16 px Rand):

```svelte
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import zeichen from '#lib/assets/jungschar-zeichen.png';
	import { konten, type Ansicht } from '#lib/demo/konten.ts';
	import { anmelden } from '#lib/demo/sitzung.svelte.ts';

	/*
	 * Anmeldeseite der Testversion (Paket 1b). Im Echtbetrieb meldet man sich
	 * mit Passkey an; hier wählt man, als wer man die App ausprobiert.
	 */
	const familien: Ansicht[] = ['eltern', 'jugend'];
	const leitung: Ansicht[] = ['leitung', 'leitungWichtel', 'verantwortlich', 'admin'];

	function los(ansicht: Ansicht) {
		anmelden(ansicht);
		goto(resolve(konten[ansicht].start));
	}
</script>

<svelte:head><title>Anmelden · Jungschar-Hub</title></svelte:head>

<main class="seite" id="inhalt">
	<div class="karte">
		<header>
			<img src={zeichen} alt="" width="56" height="56" />
			<h1>Anmelden</h1>
			<p>
				Testversion mit erfundenen Daten. Wähle, als wer du die App ausprobieren willst. Im
				Echtbetrieb meldest du dich mit deinem Passkey an.
			</p>
		</header>

		<section aria-labelledby="familien-titel">
			<h2 id="familien-titel">Familien</h2>
			<!-- je Ansicht ein Knopf, siehe unten -->
		</section>

		<section aria-labelledby="leitung-titel">
			<h2 id="leitung-titel">Leitung</h2>
			<!-- je Ansicht ein Knopf -->
		</section>

		<a class="hilfe" href={resolve('/hilfe')}>Hilfe & Kinderschutz, ohne Anmeldung</a>
	</div>
</main>
```

Jeder Knopf (für jede Ansicht in `familien` bzw. `leitung`):

```svelte
<button type="button" class="wahl" onclick={() => los(ansicht)}>
	<span class="kreis" style="--farbe: {konten[ansicht].farbe}" aria-hidden="true"
		>{konten[ansicht].initialen}</span
	>
	<span class="text">
		<strong>Als {konten[ansicht].titel} anmelden</strong>
		<span>{konten[ansicht].name}{konten[ansicht].zusatz ? ` · ${konten[ansicht].zusatz}` : ''}</span>
	</span>
</button>
```

Barrierefreier Name des Knopfs ist damit z. B. „Als Admin anmelden Johanna · alle Gruppen“ und „Als Leiter*in anmelden Katrin · Leitung Füchse“.

Nach den Familien-Knöpfen ein deaktivierter Knopf:

```svelte
<button type="button" class="wahl" disabled>
	<span class="kreis leer" aria-hidden="true">18</span>
	<span class="text">
		<strong>Als Mitglied ab 18 anmelden</strong>
		<span>kommt mit Paket 4</span>
	</span>
</button>
```

- [ ] **Step 3: Kontowechsel speichert, Abmelden-Knopf**

`src/lib/components/RollenSchalter.svelte`: In `wechseln` die Zeilen, die `demo.rolle`/`demo.ichId` setzen, durch `anmelden(ansicht);` ersetzen (Import `anmelden` aus `#lib/demo/sitzung.svelte.ts`). `goto(resolve(konto.start))` bleibt.

Unter dem `</fieldset>` in derselben Komponente einen Abmelden-Knopf ergänzen (er erscheint so in Seitenleiste und auf „Mehr“, ohne neuen Navigationspunkt):

```svelte
<button type="button" class="abmelden" class:dunkel onclick={raus}>Abmelden</button>
```

mit

```ts
	function raus() {
		abmelden();
		goto(resolve('/anmelden'));
	}
```

(`abmelden` ebenfalls aus `#lib/demo/sitzung.svelte.ts`.) Stil: dezenter Textknopf, Mindesthöhe 44 px, auf dunklem Grund (`dunkel`) helle Schrift.

- [ ] **Step 4: E2E-Grundlage: Alle bisherigen Tests starten angemeldet als Elternteil**

In `src/lib/e2e-hilfen.ts`:
- Import ändern: `import { expect as basisExpect, test as basis, type Page } from '@playwright/test';`
- Ergänzen:

```ts
/**
 * Wie `test` aus Playwright, aber bei jedem Seitenaufruf als Elternteil
 * angemeldet (wie vor Paket 1b). So setzt `page.goto` die Rolle wie bisher
 * auf Elternteil zurück. Tests der Anmeldeseite nutzen `@playwright/test` direkt.
 */
export const test = basis.extend({
	page: async ({ page }, nutzen) => {
		await page.addInitScript(() => {
			sessionStorage.setItem('jungschar-hub:anmeldung', JSON.stringify('eltern'));
		});
		await nutzen(page);
	}
});
export const expect = basisExpect;
```

- Alle bisherigen Verwendungen von `expect` in der Datei funktionieren weiter.
- `alsLeitung`: Regex `/Leiter\*in/` passt jetzt auf Katrin **und** Sarah. Ändern auf `/Katrin/`.

In `bereiche.e2e.ts`, `konten.e2e.ts`, `leitung.e2e.ts`, `rahmen.e2e.ts`, `startseite.e2e.ts` die Zeile `import { expect, test } from '@playwright/test';` (bzw. mit `type Page`) ersetzen, sodass `test` und `expect` aus `'../lib/e2e-hilfen'` kommen. `type Page` weiter aus `@playwright/test` importieren, wo gebraucht.

Danach suchen: `grep -rn "Leiter\\\\\*in" src --include=*.e2e.ts src/lib/e2e-hilfen.ts`. Jede Stelle, die damit einen Kontowechsel-Radio oder Text eindeutig finden muss, auf `Katrin` oder `exact: true` umstellen.

- [ ] **Step 5: Neue E2E-Tests der Anmeldung**

`src/routes/anmeldung.e2e.ts`:

```ts
import { expect, test } from '@playwright/test';

const anmeldeKnopf = (page: import('@playwright/test').Page, name: RegExp) =>
	page.getByRole('button', { name });

test('Ohne Anmeldung geht es zur Anmeldeseite, Hilfe bleibt offen', async ({ page }) => {
	await page.goto('/kalender');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anmelden');
	await expect(anmeldeKnopf(page, /Als Mitglied ab 18 anmelden/)).toBeDisabled();

	await page.goto('/hilfe');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hilfe & Kinderschutz');
});

test('Als Admin anmelden, Neuladen behält die Anmeldung, Abmelden', async ({ page }) => {
	await page.goto('/');
	await anmeldeKnopf(page, /Als Admin anmelden/).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await expect(page.getByText('2 Gruppen')).toBeVisible();

	await page.reload();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Leitungsraum');
	await expect(page.getByText('2 Gruppen')).toBeVisible();

	// Abmelden sitzt am Handy unter „Mehr“, am PC in der Seitenleiste.
	const amHandy = (page.viewportSize()?.width ?? 0) < 960;
	if (amHandy) {
		await page
			.getByRole('navigation', { name: 'Hauptnavigation' })
			.locator('visible=true')
			.getByRole('link', { name: 'Mehr' })
			.click();
		await page.getByRole('main').getByRole('button', { name: 'Abmelden' }).click();
	} else {
		await page.locator('visible=true').getByRole('button', { name: 'Abmelden' }).click();
	}
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anmelden');
	await page.goto('/leitung');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anmelden');
});

test('Als Sarah anmelden zeigt die Gruppe Wichtel', async ({ page }) => {
	await page.goto('/anmelden');
	await anmeldeKnopf(page, /Sarah/).click();
	await expect(page.getByText('Gruppe Wichtel · 6–7 Jahre')).toBeVisible();
});

test('Als Elternteil anmelden führt zur Startseite der Familie', async ({ page }) => {
	await page.goto('/anmelden');
	await anmeldeKnopf(page, /Als Elternteil anmelden/).click();
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Hallo');
});
```

Prüfe vor dem Lauf die genaue Überschrift von `/hilfe` (`grep -n "titel=" src/routes/hilfe/+page.svelte`) und den Leitungsraum-Untertitel für Sarah; passe die erwarteten Texte an die echten an.

- [ ] **Step 6: Alles prüfen**

Run: `npm run check && npm run lint && npx vitest --run && npx playwright test`
Expected: alles grün (`npx playwright test` dauert mehrere Minuten, langer Timeout).

Auch der bestehende Test „… scrollt nicht seitwärts“ in `startseite.e2e.ts` sollte `/anmelden` mitprüfen: `'/anmelden'` in dessen Pfadliste ergänzen. Achtung: Mit dem Eltern-Fixture wird `/anmelden` trotzdem angezeigt (die Seite ist frei).

- [ ] **Step 7: Commit**

```bash
git add src/routes/anmelden/+page.svelte src/routes/+layout.ts src/routes/+layout.svelte src/lib/components/RollenSchalter.svelte src/lib/e2e-hilfen.ts src/routes/bereiche.e2e.ts src/routes/konten.e2e.ts src/routes/leitung.e2e.ts src/routes/rahmen.e2e.ts src/routes/startseite.e2e.ts src/routes/anmeldung.e2e.ts
git commit -m "Test-Anmeldung: Anmeldeseite mit Knöpfen je Rolle, Abmelden, Wächter

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git show --stat HEAD
```

Falls `Seitenleiste.svelte` oder `mehr/+page.svelte` doch angepasst werden mussten (z. B. Abstand für den Abmelden-Knopf), diese Pfade einzeln mit aufnehmen.

---

### Task 3: Sichtprüfung, Doku, PR (macht der Controller)

- [ ] Build + Vorschau, in Brave: `/` → Anmeldeseite; als Admin, als Sarah, als Elternteil anmelden; Neuladen; Abmelden; `/hilfe` ohne Anmeldung. 390 px mit Playwright.
- [ ] Vorschau-Server beenden (unter Windows per `Get-CimInstance … | Stop-Process`).
- [ ] `docs/STAND.md` §0: Paket 1b erledigt, als Nächstes Paket 2 Stammblatt. Hinweis: Testversion startet auf `/anmelden`, E2E-Tests importieren `test`/`expect` aus `lib/e2e-hilfen.ts`.
- [ ] Commit, Push (`git -c http.sslBackend=schannel push`), PR, Checks, Review, Squash-Merge.
