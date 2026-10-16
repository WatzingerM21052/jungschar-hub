# UX-Überarbeitung: Umsetzungsplan

> **Für ausführende Agents:** Benötigter Skill: `superpowers:executing-plans` (inline in der Sitzung). Schritte nutzen Checkboxen (`- [ ]`).

**Ziel:** die abgestimmte Spezifikation [2026-10-14-ux-ueberarbeitung-design.md](../specs/2026-10-14-ux-ueberarbeitung-design.md) in 7 PRs umsetzen.

**Architektur:**
- Die neuen Bausteine kommen zuerst: `Knopf`, `MehrMenue`, Meldung mit Rückgängig, `anzeigeNamen()`, Umkehrfunktionen im Demo-Zustand.
- Danach werden Rahmen, Daten, Startseiten, Leitungsbereich und Familienseiten Paket für Paket darauf umgestellt.
- Jede Zustandsänderung lebt in `lib/demo/zustand.svelte.ts` und hat eine geprüfte Umkehr. Seiten schreiben nie direkt in `demo`.

**Technik:** SvelteKit 3, Svelte 5 (Runes), TypeScript 6, Vitest (Projekt `server`), Playwright (Projekte `handy` und `pc`).

**Aufbau dieses Plans:**
- Teil A: Fahrplan für alle 7 Pakete, mit Dateien und festen Schnittstellen.
- Teil B: Paket 1 im Detail.
- Die Detailschritte für die Pakete 2–7 werden jeweils direkt vor dem PR als eigener Abschnitt ergänzt. Sie hängen von Code ab, den es erst nach den vorigen Paketen gibt.

## Globale Vorgaben

- Sprache im Code, in der UI und in der Doku: Deutsch. Bezeichner ohne Umlaute (`MehrMenue`, `rueckgaengig`, `absageZuruecknehmen`).
- Nur Fantasiedaten. Keine echten Namen, Nummern oder Fotos.
- **Rückfrage nur, wenn andere betroffen sind** (Spez. §4.2): Info schicken/zurückziehen, Termin anlegen/absagen/Absage zurücknehmen/löschen, Tausch bestätigen/ablehnen, Abzeichen vergeben/entfernen, Galerie auf „Öffentlich“. Alles andere passiert sofort, mit „Rückgängig“ in der Meldung.
- Notrufnummern bleiben ohne Anruf-Knopf und ohne `tel:`-Link.
- Touch-Ziele mindestens 44 px. `prefers-reduced-motion` wird beachtet (global in `tokens.css`).
- Kein Menüpunkt pro Termin oder Aktion.
- Höchstens eine Hauptaktion (`haupt`) pro Bereich. **Bereich = Seite bzw. Unter-Tab, nicht die einzelne Karte.** Wiederholte Aktionen auf Karten sind `neben`. Entfernen/Austragen ist immer `gefahr` (im „⋯“-Menü `gefahr: true`).
- `demoStichtag()` reicht das echte Datum bis 12.12.2026 durch. E2E-Tests dürfen sich deshalb nicht auf „vergangen/kommend“ einzelner Fantasietermine verlassen.
- Keine Testseiten unter `routes/`, weil sie vorgerendert und veröffentlicht würden.
- Unit-Tests laufen im Vitest-Projekt `server`, so auch in der CI. Das Projekt `client` hat keine Tests und läuft nicht in der CI. Oberflächen werden deshalb per E2E geprüft.
- Git:
  - Ein Branch pro Paket.
  - Nur explizite Pfade stagen.
  - Netzbefehle mit `git -c http.sslBackend=schannel …`.
  - PR → Checks → Squash-Merge.
- Playwright lokal mit `workers: 1` (Standard der Konfiguration).

---

## Teil A: Fahrplan

### Feste Schnittstellen (gelten für alle Pakete)

```ts
// lib/meldung.svelte.ts
export type Meldung = { id: number; text: string; dauer: number; rueckgaengig?: () => void; pausiert: boolean };
export const DAUER = 4000;               // ohne Rückgängig
export const DAUER_RUECKGAENGIG = 8000;  // mit Rückgängig
export function melden(text: string, optionen?: { rueckgaengig?: () => void; dauer?: number }): number;
export function meldungSchliessen(id: number): void;
export function meldungPausieren(id: number): void;
export function meldungFortsetzen(id: number): void;
export function meldungRueckgaengig(id: number): void;

// lib/namen.ts
export type Person = { id: string; vorname: string; nachname?: string };
export function anzeigeNamen(personen: readonly Person[]): Map<string, string>;

// lib/demo/zustand.svelte.ts
export type Umkehr = () => void;
// Sofort-Aktionen (§4.1) geben ihre Umkehr zurück:
fundAustragen(id): Umkehr | null
fundMelden(id): Umkehr | null
dienstEinteilen(gottesdienstId, index, mini): Umkehr | null
albumSichtbarkeit(id, sichtbarkeit): Umkehr | null
dienstZusagen(schluessel): Umkehr | null
tauschAnfragen(gottesdienstId, rolle, von): Umkehr | null
uebernehmen(tauschId, wer): Umkehr | null
anwesenheitUmschalten(terminId, kindId): void      // ist ihre eigene Umkehr
// Benannte Gegenstücke (§4.3, für „⋯“ und leise Aktionen):
zusageZuruecknehmen(schluessel): void
fundMeldungZurueckziehen(id): void
uebernahmeZurueckziehen(tauschId): void
abzeichenEntfernen(kindId, abzeichenId): void
absageZuruecknehmen(terminId): void
terminLoeschen(terminId): boolean                  // nur selbst angelegte (demo.eigeneTermine)
infoZurueckziehen(infoId): void

// lib/components
Knopf.svelte      Props: variante?: 'haupt' | 'neben' | 'leise' | 'gefahr' (Standard 'neben'),
                  type? (Standard 'button'), class?, children, sonst alle <button>-Attribute
MehrMenue.svelte  Props: bezeichnung: string (→ aria-label „Weitere Aktionen: {bezeichnung}“),
                  eintraege: { text: string; aktion: () => void; gefahr?: boolean }[]
```

`null` heißt: Es hat sich nichts geändert, deshalb gibt es nichts rückgängig zu machen und keine Meldung mit „Rückgängig“.

### Pakete

| # | Branch | Inhalt | Wichtigste Dateien |
|---|---|---|---|
| 1 | `feat/ux-grundlagen` | Bausteine, Umkehrfunktionen, Fundbüro als erster Anwender, dieser Plan | siehe Teil B |
| 2 | `feat/ux-rahmen` | bündige Leisten, Navigation je Kontoart (5 Punkte), Kontowechsel mit 3 Rollen, Kopfleiste mit angemeldeter Person | `navigation.ts`, `AppRahmen`, `KopfleisteHandy`, `UntereNavigation`, `Seitenleiste`, `RollenSchalter`, `zustand.svelte.ts` (`Rolle = 'eltern' \| 'jugend' \| 'leitung'`) |
| 2b | `feat/ux-leitungsraum` | Ein Punkt „Leitungsraum“ statt eigener Leitungs-Leiste, Leitungsraum mit Bereichskarten, Rücklink statt Unter-Tabs (Wunsch 16.10.) | `navigation.ts`, `routes/leitung/+layout.svelte`, `routes/leitung/+page.svelte` |
| 3 | `feat/ux-konten` | Kinder der Familie Berger mit Farbe/Initial, Kinder-Leiste mit Filter, Jonas in Füchse + Minis, Sophie (15), zweite Anna, `nachname` in den Daten | `demo/familie.ts` (neu), `demo/gruppen.ts`, `demo/termine.ts`, `KinderLeiste.svelte` (neu), `KindMarke.svelte` (neu) |
| 4 | `feat/ux-startseiten` | „Als Nächstes + Bitte erledigen + Freiwillig“ für Eltern, Jugend, Leitung; Infos-Liste unter „Mehr“; Abenteuer-Pass unter „Mehr“ | `routes/+page.svelte`, `routes/leitung/+page.svelte`, `routes/mehr/infos/+page.svelte` (neu), `lib/aufgaben.ts` (neu) |
| 5 | `feat/ux-leitung` | Leitungsraum 7 → 5 Bereiche (Bereichskarten statt Leiste, Rücklink), Kind-Detail mit „⋯“, Weiterleitungen der alten Pfade | `routes/leitung/gruppe`, `routes/leitung/planen`, alte Pfade als Weiterleitung, `leitung.e2e.ts` |
| 6 | `feat/ux-familienseiten` | Kalender, Minis, Aktionen, Galerie auf die neue Ordnung und Rückgängig umstellen | `routes/kalender`, `routes/minis`, `MiniDienstKarte`, `routes/galerie`, `routes/aktionen` |
| 7 | `docs/ux-stand` | STAND.md und Datenschutz-Prüfliste nachziehen | `docs/STAND.md`, `docs/datenschutz-pruefliste.md` |

**Pflichtpunkte für spätere Pakete (damit nichts verloren geht):**
- **Paket 2:**
  - Leisten bündig. E2E misst den Abstand 0 zum Rand: Kopfleiste `top`/`left`, untere Leiste `bottom`, Seitenleiste `left`/`top`.
  - Die untere Leiste hat genau 5 Links je Kontoart.
  - Meldungen stehen am Handy weiterhin über der unteren Leiste.
- **Paket 3:** Jede Liste mit Kindern nutzt `anzeigeNamen()`. Den vollen Nachnamen sieht nur das Kind-Detail der Leitung (Paket 5).
- **Paket 5:**
  - Anwesenheit über `anwesenheitUmschalten`, speichert sofort, ohne Speichern-Knopf.
  - Abzeichen entfernen über „⋯“ mit Rückfrage.
  - Termin löschen nur bei `demo.eigeneTermine`.
  - Weiterleitungen für `/leitung/gruppen`, `/leitung/termine`, `/leitung/info` und `/leitung/abzeichen` mit E2E.
- **Paket 6:**
  - `MiniDienstKarte` und `minis/+page.svelte` nutzen `dienstZusagen`, `tauschAnfragen` und `uebernehmen` sofort mit Rückgängig.
  - Galerie ohne Rückfrage, außer bei „Öffentlich“.
  - E2E „scrollt nicht seitwärts“ für alle Seiten.
- **Paket 7:**
  - STAND.md §2 und §6 sagen noch „verbindliche Aktionen laufen immer über den Bestätigungsdialog“. Diese Sätze auf die neue Regel umschreiben. Die Notruf-Regel bleibt.
  - Prüfliste ergänzen: die Regel in `anzeigeNamen()`, wer Nachnamen sieht, Info zurückziehen.

---

## Teil B: Paket 1, Grundlagen (`feat/ux-grundlagen`)

### Dateien

| Datei | Änderung |
|---|---|
| `apps/web/src/lib/meldung.svelte.ts` | neue Signatur, Pausieren/Fortsetzen, Rückgängig |
| `apps/web/src/lib/meldung.spec.ts` | neu, Unit-Tests mit Fake-Timern |
| `apps/web/src/lib/components/Meldungen.svelte` | Rückgängig-Knopf, Zeitbalken, Pause bei Hover/Fokus |
| `apps/web/src/lib/namen.ts` + `namen.spec.ts` | neu, `anzeigeNamen()` |
| `apps/web/src/lib/demo/zustand.svelte.ts` | Umkehr-Rückgaben, neue Gegenstücke, `eigeneTermine` |
| `apps/web/src/lib/demo/zustand.spec.ts` | Tests für jede Umkehr |
| `apps/web/src/lib/components/Knopf.svelte` | neu |
| `apps/web/src/lib/components/MehrMenue.svelte` | neu |
| `apps/web/src/routes/fundbuero/+page.svelte` | erster Anwender: Sofort-Aktionen mit Rückgängig, `Knopf`, keine direkten `demo`-Schreibzugriffe |
| `apps/web/src/lib/components/MiniDienstKarte.svelte`, `apps/web/src/routes/minis/+page.svelte` | nur direkte `demo`-Schreibzugriffe durch Zustandsfunktionen ersetzen, das Verhalten bleibt gleich |
| `apps/web/src/routes/bereiche.e2e.ts`, `apps/web/src/routes/leitung.e2e.ts` | Fundbüro-Tests auf Rückgängig umstellen |

### Task 1: Meldung mit Rückgängig (Logik)

**Schnittstellen:** siehe Teil A. Bisher ruft niemand `melden(text, dauer)` mit Dauer auf (geprüft per grep in `.ts` und `.svelte`), die Signaturänderung ist also sicher.

- [ ] **Schritt 1: Failing Tests schreiben:** `apps/web/src/lib/meldung.spec.ts`

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	DAUER,
	DAUER_RUECKGAENGIG,
	melden,
	meldungen,
	meldungFortsetzen,
	meldungPausieren,
	meldungRueckgaengig,
	meldungSchliessen
} from './meldung.svelte';

describe('Meldungen', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		meldungen.liste = [];
	});
	afterEach(() => vi.useRealTimers());

	it('verschwindet ohne Rückgängig nach der Standarddauer', () => {
		melden('Gespeichert.');
		vi.advanceTimersByTime(DAUER - 1);
		expect(meldungen.liste).toHaveLength(1);
		vi.advanceTimersByTime(1);
		expect(meldungen.liste).toHaveLength(0);
	});

	it('bleibt mit Rückgängig länger stehen', () => {
		melden('Ausgetragen.', { rueckgaengig: () => {} });
		vi.advanceTimersByTime(DAUER);
		expect(meldungen.liste).toHaveLength(1);
		vi.advanceTimersByTime(DAUER_RUECKGAENGIG - DAUER);
		expect(meldungen.liste).toHaveLength(0);
	});

	it('Rückgängig ruft die Umkehr genau einmal auf und bestätigt es', () => {
		const umkehr = vi.fn();
		const id = melden('Ausgetragen.', { rueckgaengig: umkehr });
		meldungRueckgaengig(id);
		meldungRueckgaengig(id);
		expect(umkehr).toHaveBeenCalledTimes(1);
		expect(meldungen.liste.map((m) => m.text)).toEqual(['Rückgängig gemacht.']);
	});

	it('pausiert, solange Maus oder Fokus auf der Meldung sind', () => {
		const id = melden('Ausgetragen.', { rueckgaengig: () => {} });
		vi.advanceTimersByTime(3000);
		meldungPausieren(id);
		vi.advanceTimersByTime(60_000);
		expect(meldungen.liste).toHaveLength(1);
		expect(meldungen.liste[0].pausiert).toBe(true);
		meldungFortsetzen(id);
		vi.advanceTimersByTime(DAUER_RUECKGAENGIG - 3000 - 1);
		expect(meldungen.liste).toHaveLength(1);
		vi.advanceTimersByTime(1);
		expect(meldungen.liste).toHaveLength(0);
	});

	it('lässt nach dem Fortsetzen mindestens 2 Sekunden Zeit', () => {
		const id = melden('Ausgetragen.', { rueckgaengig: () => {} });
		vi.advanceTimersByTime(DAUER_RUECKGAENGIG - 100);
		meldungPausieren(id);
		meldungFortsetzen(id);
		vi.advanceTimersByTime(1999);
		expect(meldungen.liste).toHaveLength(1);
		vi.advanceTimersByTime(1);
		expect(meldungen.liste).toHaveLength(0);
	});

	it('schließt eine Meldung sofort, ohne die Umkehr aufzurufen', () => {
		const umkehr = vi.fn();
		const id = melden('Ausgetragen.', { rueckgaengig: umkehr });
		meldungSchliessen(id);
		expect(meldungen.liste).toHaveLength(0);
		expect(umkehr).not.toHaveBeenCalled();
	});
});
```

- [ ] **Schritt 2: Tests laufen lassen, sie müssen scheitern**

Befehl: `npx vitest --run --project server src/lib/meldung.spec.ts` (in `apps/web`)
Erwartet: FAIL, weil `DAUER`, `meldungPausieren` usw. nicht exportiert werden.

- [ ] **Schritt 3: Umsetzung:** `apps/web/src/lib/meldung.svelte.ts` ersetzen

```ts
/**
 * Kurze Rückmeldungen („Toast“) nach erledigten Aktionen. Mit `rueckgaengig`
 * bekommt die Meldung einen Knopf, der die Aktion zurücknimmt (Spez. §4).
 */
export type Meldung = {
	id: number;
	text: string;
	dauer: number;
	rueckgaengig?: () => void;
	pausiert: boolean;
};

export const DAUER = 4000;
export const DAUER_RUECKGAENGIG = 8000;
/** Nach dem Fortsetzen bleibt mindestens so viel Zeit zum Lesen. */
const MINDESTENS_NACH_PAUSE = 2000;

let naechsteId = 1;

export const meldungen = $state<{ liste: Meldung[] }>({ liste: [] });

/** Laufende Uhren je Meldung (bewusst nicht reaktiv). */
const uhren = new Map<number, { handle?: ReturnType<typeof setTimeout>; rest: number; start: number }>();

const finden = (id: number) => meldungen.liste.find((m) => m.id === id);

function starten(id: number, rest: number): void {
	uhren.set(id, { rest, start: Date.now(), handle: setTimeout(() => meldungSchliessen(id), rest) });
}

export function melden(
	text: string,
	{ rueckgaengig, dauer }: { rueckgaengig?: () => void; dauer?: number } = {}
): number {
	const id = naechsteId++;
	const d = dauer ?? (rueckgaengig ? DAUER_RUECKGAENGIG : DAUER);
	meldungen.liste = [...meldungen.liste, { id, text, dauer: d, rueckgaengig, pausiert: false }];
	starten(id, d);
	return id;
}

export function meldungSchliessen(id: number): void {
	const uhr = uhren.get(id);
	if (uhr?.handle) clearTimeout(uhr.handle);
	uhren.delete(id);
	meldungen.liste = meldungen.liste.filter((m) => m.id !== id);
}

export function meldungPausieren(id: number): void {
	const uhr = uhren.get(id);
	const m = finden(id);
	if (!uhr || !m || m.pausiert) return;
	clearTimeout(uhr.handle);
	uhr.handle = undefined;
	uhr.rest -= Date.now() - uhr.start;
	m.pausiert = true;
}

export function meldungFortsetzen(id: number): void {
	const uhr = uhren.get(id);
	const m = finden(id);
	if (!uhr || !m || !m.pausiert) return;
	m.pausiert = false;
	starten(id, Math.max(uhr.rest, MINDESTENS_NACH_PAUSE));
}

/** Nimmt die Aktion zurück (höchstens einmal) und bestätigt das kurz. */
export function meldungRueckgaengig(id: number): void {
	const umkehr = finden(id)?.rueckgaengig;
	if (!umkehr) return;
	meldungSchliessen(id);
	umkehr();
	melden('Rückgängig gemacht.');
}
```

- [ ] **Schritt 4: Tests laufen lassen, sie müssen bestehen**

Befehl: `npx vitest --run --project server src/lib/meldung.spec.ts`
Erwartet: 6 passed. Danach `npm run check -w @jungschar-hub/web`. Erwartet: 0 Fehler, weil kein Aufrufer `dauer` übergibt.

- [ ] **Schritt 5: Commit**

```bash
git add -- apps/web/src/lib/meldung.svelte.ts apps/web/src/lib/meldung.spec.ts
git commit -m "feat: Meldungen mit Rückgängig, Pause und Mindestzeit"
```

### Task 2: Meldung mit Rückgängig (Oberfläche)

**Datei:** `apps/web/src/lib/components/Meldungen.svelte`

Wichtig:
- Der Container hat `pointer-events: none`, damit er nichts verdeckt. Die einzelne Meldung braucht deshalb `pointer-events: auto`, sonst ist „Rückgängig“ nicht klickbar.
- Die Live-Region bleibt `role="status"`.

- [ ] **Schritt 1: Umsetzung**

```svelte
<script lang="ts">
	import {
		meldungen,
		meldungFortsetzen,
		meldungPausieren,
		meldungRueckgaengig
	} from '#lib/meldung.svelte.ts';

	// Fokus verlässt die Meldung erst, wenn er nicht in ein Kind-Element wandert.
	function fokusRaus(e: FocusEvent, id: number) {
		const ziel = e.relatedTarget as Node | null;
		if (!ziel || !(e.currentTarget as HTMLElement).contains(ziel)) meldungFortsetzen(id);
	}
</script>

<div class="meldungen" role="status" aria-live="polite">
	{#each meldungen.liste as m (m.id)}
		<div
			class="meldung"
			class:pausiert={m.pausiert}
			style="--dauer: {m.dauer}ms"
			onmouseenter={() => meldungPausieren(m.id)}
			onmouseleave={() => meldungFortsetzen(m.id)}
			onfocusin={() => meldungPausieren(m.id)}
			onfocusout={(e) => fokusRaus(e, m.id)}
		>
			<p>{m.text}</p>
			{#if m.rueckgaengig}
				<button type="button" onclick={() => meldungRueckgaengig(m.id)}>Rückgängig</button>
				<span class="zeit" aria-hidden="true"></span>
			{/if}
		</div>
	{/each}
</div>

<style>
	.meldungen {
		position: fixed;
		left: 50%;
		bottom: calc(96px + env(safe-area-inset-bottom, 0px));
		transform: translateX(-50%);
		z-index: 30;
		display: flex;
		flex-direction: column;
		gap: 8px;
		width: min(440px, calc(100vw - 32px));
		pointer-events: none;
	}
	@media (min-width: 960px) {
		.meldungen {
			bottom: 28px;
		}
	}
	.meldung {
		position: relative;
		overflow: hidden;
		display: flex;
		align-items: center;
		gap: 12px;
		background: var(--navigation);
		color: #ffffff;
		padding: 6px 8px 6px 18px;
		min-height: 52px;
		border-radius: 18px;
		font-weight: 500;
		box-shadow: 0 12px 30px rgba(11, 74, 80, 0.3);
		animation: rein 0.2s ease-out;
		pointer-events: auto;
	}
	p {
		margin: 0;
		flex: 1;
		padding: 8px 0;
	}
	button {
		min-height: 44px;
		padding: 0 14px;
		border: none;
		border-radius: var(--radius-pille);
		background: transparent;
		color: var(--hinweis);
		font: inherit;
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}
	.zeit {
		position: absolute;
		left: 0;
		bottom: 0;
		height: 3px;
		width: 100%;
		background: var(--hinweis);
		transform-origin: left;
		animation: ablauf var(--dauer) linear forwards;
	}
	.pausiert .zeit {
		animation-play-state: paused;
	}
	@keyframes rein {
		from {
			opacity: 0;
			transform: translateY(10px);
		}
	}
	@keyframes ablauf {
		to {
			transform: scaleX(0);
		}
	}
</style>
```

Hinweis: Nach dem Fortsetzen springt der Zeitbalken nicht auf die verlängerte Mindestzeit. Das ist bewusst so, der Balken ist nur Dekoration (`aria-hidden`).

- [ ] **Schritt 2:** `npm run check -w @jungschar-hub/web` und `npm run lint -w @jungschar-hub/web`. Erwartet: 0 Fehler. Die E2E-Prüfung kommt in Task 6 mit dem Fundbüro.

- [ ] **Schritt 3: Commit**

```bash
git add -- apps/web/src/lib/components/Meldungen.svelte
git commit -m "feat: Meldung zeigt Rückgängig-Knopf mit Zeitbalken"
```

### Task 3: `anzeigeNamen()`

**Regel:**
- Ist der Vorname eindeutig, steht nur der Vorname da.
- Kommt ein Vorname mehrfach vor, wird der Anfangsbuchstabe des Nachnamens angehängt („Anna B.“). Der Vergleich ignoriert Groß- und Kleinschreibung und Leerzeichen am Rand.
- Haben zwei Personen auch dasselbe Initial (oder fehlt der Nachname), werden sie in Listenreihenfolge durchnummeriert („Anna B. (1)“, „Anna B. (2)“).

**Begründung:** Es wird **nie** mehr vom Nachnamen gezeigt als der Anfangsbuchstabe. Den vollen Nachnamen sieht nur die Leitung im Kind-Detail (Spez. §2). Die Nummer verrät nichts über die Person. In Paket 7 kommt das in die Datenschutz-Prüfliste.

- [ ] **Schritt 1: Failing Tests:** `apps/web/src/lib/namen.spec.ts`

```ts
import { describe, expect, it } from 'vitest';
import { anzeigeNamen } from './namen';

describe('anzeigeNamen', () => {
	it('zeigt eindeutige Vornamen ohne Zusatz', () => {
		const n = anzeigeNamen([
			{ id: 'a', vorname: 'Lena', nachname: 'Berger' },
			{ id: 'b', vorname: 'Ben', nachname: 'Huber' }
		]);
		expect([...n.values()]).toEqual(['Lena', 'Ben']);
	});

	it('hängt bei doppelten Vornamen das Nachnamen-Initial an', () => {
		const n = anzeigeNamen([
			{ id: 'a', vorname: 'Anna', nachname: 'Berger' },
			{ id: 'b', vorname: 'Ben', nachname: 'Huber' },
			{ id: 'c', vorname: 'anna ', nachname: 'Kraml' }
		]);
		expect(n.get('a')).toBe('Anna B.');
		expect(n.get('b')).toBe('Ben');
		expect(n.get('c')).toBe('anna K.');
	});

	it('funktioniert auch dreifach', () => {
		const n = anzeigeNamen([
			{ id: 'a', vorname: 'Anna', nachname: 'Berger' },
			{ id: 'b', vorname: 'Anna', nachname: 'Kraml' },
			{ id: 'c', vorname: 'Anna', nachname: 'Mayr' }
		]);
		expect([...n.values()]).toEqual(['Anna B.', 'Anna K.', 'Anna M.']);
	});

	it('nummeriert bei gleichem Initial, statt mehr vom Nachnamen zu zeigen', () => {
		const n = anzeigeNamen([
			{ id: 'a', vorname: 'Anna', nachname: 'Berger' },
			{ id: 'b', vorname: 'Anna', nachname: 'Bauer' },
			{ id: 'c', vorname: 'Anna', nachname: 'Kraml' }
		]);
		expect([...n.values()]).toEqual(['Anna B. (1)', 'Anna B. (2)', 'Anna K.']);
	});

	it('nummeriert, wenn der Nachname fehlt', () => {
		const n = anzeigeNamen([
			{ id: 'a', vorname: 'Anna' },
			{ id: 'b', vorname: 'Anna' }
		]);
		expect([...n.values()]).toEqual(['Anna (1)', 'Anna (2)']);
	});

	it('gibt bei leerer Liste eine leere Zuordnung', () => {
		expect(anzeigeNamen([]).size).toBe(0);
	});
});
```

- [ ] **Schritt 2:** `npx vitest --run --project server src/lib/namen.spec.ts`. Erwartet: FAIL (Modul fehlt).

- [ ] **Schritt 3: Umsetzung:** `apps/web/src/lib/namen.ts`

```ts
/**
 * Namen in Listen (Spez. §2): Vorname, bei Doppelten mit Nachnamen-Initial.
 * Es wird nie mehr vom Nachnamen gezeigt als der Anfangsbuchstabe. Bleiben
 * Namen gleich, wird in Listenreihenfolge durchnummeriert.
 */
export type Person = { id: string; vorname: string; nachname?: string };

const schluessel = (s: string) => s.trim().toLocaleLowerCase('de-AT');

function zaehlen(werte: string[]): Map<string, number> {
	const anzahl = new Map<string, number>();
	for (const w of werte) anzahl.set(w, (anzahl.get(w) ?? 0) + 1);
	return anzahl;
}

export function anzeigeNamen(personen: readonly Person[]): Map<string, string> {
	const vornamen = zaehlen(personen.map((p) => schluessel(p.vorname)));
	const stufe1 = personen.map((p) => {
		const vorname = p.vorname.trim();
		if (vornamen.get(schluessel(p.vorname)) === 1) return vorname;
		const initial = p.nachname?.trim().charAt(0).toLocaleUpperCase('de-AT');
		return initial ? `${vorname} ${initial}.` : vorname;
	});

	const gleich = zaehlen(stufe1.map(schluessel));
	const laufend = new Map<string, number>();
	const ergebnis = new Map<string, string>();
	personen.forEach((p, i) => {
		const name = stufe1[i];
		const k = schluessel(name);
		if (gleich.get(k) === 1) {
			ergebnis.set(p.id, name);
		} else {
			const nr = (laufend.get(k) ?? 0) + 1;
			laufend.set(k, nr);
			ergebnis.set(p.id, `${name} (${nr})`);
		}
	});
	return ergebnis;
}
```

- [ ] **Schritt 4:** Tests erneut ausführen. Erwartet: 6 passed.

- [ ] **Schritt 5: Commit**

```bash
git add -- apps/web/src/lib/namen.ts apps/web/src/lib/namen.spec.ts
git commit -m "feat: anzeigeNamen() mit Nachnamen-Initial bei gleichen Vornamen"
```

### Task 4: Umkehrfunktionen im Demo-Zustand

**Datei:** `apps/web/src/lib/demo/zustand.svelte.ts`, Tests in `zustand.spec.ts`.

**Vorgaben:**
- Sofort-Aktionen geben `Umkehr | null` zurück. Die Umkehr stellt den **vorherigen** Stand genau wieder her (Position in der Liste, Markierungen).
- Neues Feld `eigeneTermine: string[]` im Startzustand. `terminAnlegen` trägt die neue ID ein.
- `terminLoeschen` löscht nur Termine aus `eigeneTermine`. Es räumt auch `abgesagt` und `anwesenheit` auf und gibt `true` zurück, wenn gelöscht wurde.

- [ ] **Schritt 1: Failing Tests** an `zustand.spec.ts` anhängen. Die Imports oben ergänzen um `absageZuruecknehmen, abzeichenEntfernen, anwesenheitUmschalten, dienstZusagen, fundMelden, fundMeldungZurueckziehen, infoZurueckziehen, tauschAnfragen, terminLoeschen, uebernahmeZurueckziehen, uebernehmen, zusageZuruecknehmen`.

```ts
describe('Demo-Zustand: Umkehr', () => {
	beforeEach(() => demoZuruecksetzen());

	const kopie = () => JSON.parse(JSON.stringify(demo));

	/** vorher → Aktion → Umkehr → wieder wie vorher */
	function umkehrbar(aktion: () => (() => void) | null) {
		const vorher = kopie();
		const umkehr = aktion();
		expect(umkehr).not.toBeNull();
		expect(kopie()).not.toEqual(vorher);
		umkehr!();
		expect(kopie()).toEqual(vorher);
	}

	it('Fundstück austragen lässt sich samt Position und Meldung zurückholen', () => {
		demo.fundGemeldet.push('fs-2');
		umkehrbar(() => fundAustragen('fs-2'));
	});
	it('„Das gehört uns“ lässt sich zurücknehmen', () => umkehrbar(() => fundMelden('fs-1')));
	it('Dienst einteilen stellt die vorige Person wieder her', () =>
		umkehrbar(() => dienstEinteilen('g-1018', 4, 'Paul')));
	it('Galerie-Sichtbarkeit lässt sich zurückstellen', () =>
		umkehrbar(() => albumSichtbarkeit(demo.alben[0].id, 'oeffentlich')));
	it('Zusage „Bin da“ lässt sich zurücknehmen', () => umkehrbar(() => dienstZusagen('g-1:x:Lena')));
	it('Tauschanfrage lässt sich zurückziehen', () =>
		umkehrbar(() => tauschAnfragen('g-1018', 'Leuchter', 'Mia')));
	it('„Ich kann übernehmen“ lässt sich zurückziehen', () =>
		umkehrbar(() => uebernehmen('tb-2', 'Lena')));

	it('gibt null zurück, wenn sich nichts ändert', () => {
		expect(fundAustragen('gibt-es-nicht')).toBeNull();
		expect(dienstEinteilen('g-1018', 4, 'Mia')).toBeNull(); // Mia ist schon eingeteilt
		dienstZusagen('s');
		expect(dienstZusagen('s')).toBeNull();
		expect(uebernehmen('tb-1', 'Lena')).toBeNull(); // hat schon jemand übernommen
	});

	it('benannte Gegenstücke heben die Aktion auf', () => {
		const vorher = kopie();
		dienstZusagen('s');
		zusageZuruecknehmen('s');
		fundMelden('fs-1');
		fundMeldungZurueckziehen('fs-1');
		uebernehmen('tb-2', 'Lena');
		uebernahmeZurueckziehen('tb-2');
		expect(kopie()).toEqual(vorher);
	});

	it('Anwesenheit umschalten ist ihre eigene Umkehr', () => {
		const termin = Object.keys(demo.anwesenheit)[0];
		const vorher = JSON.parse(JSON.stringify(demo.anwesenheit));
		anwesenheitUmschalten(termin, 'k-lena');
		expect(JSON.parse(JSON.stringify(demo.anwesenheit))).not.toEqual(vorher);
		anwesenheitUmschalten(termin, 'k-lena');
		expect(new Set(demo.anwesenheit[termin])).toEqual(new Set(vorher[termin]));
	});

	it('Abzeichen entfernen nimmt nur dieses Abzeichen weg', () => {
		abzeichenVergeben('ab-test', ['k-lena']);
		const vorher = [...(demo.abzeichen['k-lena'] ?? [])];
		abzeichenEntfernen('k-lena', 'ab-test');
		expect(demo.abzeichen['k-lena']).toEqual(vorher.filter((a) => a !== 'ab-test'));
	});

	it('Absage zurücknehmen macht den Termin wieder normal', () => {
		terminAbsagen('f-1009');
		absageZuruecknehmen('f-1009');
		expect(demo.abgesagt).toEqual([]);
	});

	it('löscht nur selbst angelegte Termine und räumt dabei auf', () => {
		const fremd = demo.termine[0].id;
		expect(terminLoeschen(fremd)).toBe(false);
		expect(demo.termine.some((t) => t.id === fremd)).toBe(true);

		const id = terminAnlegen(
			{ titel: 'Test', datum: '2026-11-06', beginn: '16:00', ende: '', ort: 'Pfarrheim', hinweis: '' },
			'fuechse'
		);
		terminAbsagen(id);
		anwesenheitUmschalten(id, 'k-lena');
		expect(terminLoeschen(id)).toBe(true);
		expect(demo.termine.some((t) => t.id === id)).toBe(false);
		expect(demo.abgesagt).not.toContain(id);
		expect(demo.anwesenheit[id]).toBeUndefined();
		expect(demo.eigeneTermine).not.toContain(id);
	});

	it('Info zurückziehen entfernt sie bei den Familien', () => {
		infoZurueckziehen('i-1');
		expect(demo.infos.some((i) => i.id === 'i-1')).toBe(false);
	});
});
```

Vor dem Start prüfen:
- Die IDs (`f-1009`, `fs-2`, `g-1018`/Index 4 = Schiffchen frei, `tb-2` ohne `uebernimmt`, `Leuchter`; am 16.10. geprüft) gegen `demo/*.ts` abgleichen. Falls eine Rolle anders heißt, im Test die tatsächliche aus den Fantasiedaten verwenden.
- Die Felder von `TerminEingabe` in `lib/eingaben.ts` abgleichen (am 16.10. geprüft).
- Vergleiche laufen über `kopie()` (JSON), nicht über `$state.snapshot`. Runes gelten nur in `.svelte.ts`, und das Projekt `server` schließt `*.svelte.spec.ts` aus. Die Daten sind reine Werte, JSON reicht also.

- [ ] **Schritt 2:** `npx vitest --run --project server src/lib/demo/zustand.spec.ts`. Erwartet: FAIL (fehlende Exporte).

- [ ] **Schritt 3: Umsetzung** in `zustand.svelte.ts`. Ergänzen bzw. ersetzen:

```ts
/** Nimmt eine Sofort-Aktion zurück (für „Rückgängig“ in der Meldung). */
export type Umkehr = () => void;

// startzustand(): neues Feld
//		/** Termine, die die Leitung selbst angelegt hat (nur die darf sie löschen). */
//		eigeneTermine: [] as string[]

export function tauschAnfragen(gottesdienstId: string, rolle: Dienstrolle, von: string): Umkehr | null {
	if (demo.tausch.some((t) => t.gottesdienstId === gottesdienstId && t.rolle === rolle && t.von === von))
		return null;
	demo.tausch.push({ id: `tb-${Date.now()}`, gottesdienstId, rolle, von });
	return () => tauschZurueckziehen(gottesdienstId, rolle, von);
}

/** Familie/Jugendliche: „Bin da“ für einen Dienst. */
export function dienstZusagen(schluessel: string): Umkehr | null {
	if (demo.zugesagt.includes(schluessel)) return null;
	demo.zugesagt.push(schluessel);
	return () => zusageZuruecknehmen(schluessel);
}

export function zusageZuruecknehmen(schluessel: string): void {
	demo.zugesagt = demo.zugesagt.filter((x) => x !== schluessel);
}

/** „Ich kann übernehmen“ in der Tauschbörse. */
export function uebernehmen(tauschId: string, wer: string): Umkehr | null {
	const t = demo.tausch.find((x) => x.id === tauschId);
	if (!t || t.uebernimmt) return null;
	t.uebernimmt = wer;
	return () => uebernahmeZurueckziehen(tauschId);
}

export function uebernahmeZurueckziehen(tauschId: string): void {
	const t = demo.tausch.find((x) => x.id === tauschId);
	if (t) t.uebernimmt = undefined;
}

export function dienstEinteilen(
	gottesdienstId: string,
	index: number,
	mini: string | null
): Umkehr | null {
	const gd = demo.dienstplan.find((g) => g.id === gottesdienstId);
	const dienst = gd?.dienste[index];
	if (!gd || !dienst || dienst.mini === mini) return null;
	if (mini && gd.dienste.some((d, i) => i !== index && d.mini === mini)) return null;
	const vorher = dienst.mini;
	dienst.mini = mini;
	return () => {
		dienst.mini = vorher;
	};
}

/** Familie: „Das gehört uns!“ */
export function fundMelden(id: string): Umkehr | null {
	if (demo.fundGemeldet.includes(id) || !demo.fundstuecke.some((f) => f.id === id)) return null;
	demo.fundGemeldet.push(id);
	return () => fundMeldungZurueckziehen(id);
}

export function fundMeldungZurueckziehen(id: string): void {
	demo.fundGemeldet = demo.fundGemeldet.filter((x) => x !== id);
}

/** Leitung: Fundstück wurde abgeholt und verschwindet aus dem Fundbüro. */
export function fundAustragen(id: string): Umkehr | null {
	const index = demo.fundstuecke.findIndex((f) => f.id === id);
	if (index < 0) return null;
	const stueck = $state.snapshot(demo.fundstuecke[index]) as Fundstueck;
	const warGemeldet = demo.fundGemeldet.indexOf(id);
	demo.fundstuecke = demo.fundstuecke.filter((f) => f.id !== id);
	demo.fundGemeldet = demo.fundGemeldet.filter((x) => x !== id);
	return () => {
		demo.fundstuecke.splice(index, 0, stueck);
		if (warGemeldet >= 0) demo.fundGemeldet.splice(warGemeldet, 0, id);
	};
}

/** Leitung: festlegen, wer ein Album sehen darf. */
export function albumSichtbarkeit(id: string, sichtbarkeit: Sichtbarkeit): Umkehr | null {
	const album = demo.alben.find((a) => a.id === id);
	if (!album || album.sichtbarkeit === sichtbarkeit) return null;
	const vorher = album.sichtbarkeit;
	album.sichtbarkeit = sichtbarkeit;
	return () => {
		album.sichtbarkeit = vorher;
	};
}

/** Anwesenheit eines Kindes umschalten (speichert sofort; erneut aufrufen = Umkehr). */
export function anwesenheitUmschalten(terminId: string, kindId: string): void {
	const liste = (demo.anwesenheit[terminId] ??= []);
	const i = liste.indexOf(kindId);
	if (i >= 0) liste.splice(i, 1);
	else liste.push(kindId);
}

/** Leitung: Abzeichen wieder entfernen (mit Rückfrage, die Familie sieht es). */
export function abzeichenEntfernen(kindId: string, abzeichenId: string): void {
	const liste = demo.abzeichen[kindId];
	if (liste) demo.abzeichen[kindId] = liste.filter((a) => a !== abzeichenId);
}

export function absageZuruecknehmen(terminId: string): void {
	demo.abgesagt = demo.abgesagt.filter((x) => x !== terminId);
}

/** Nur selbst angelegte Termine lassen sich löschen. */
export function terminLoeschen(terminId: string): boolean {
	if (!demo.eigeneTermine.includes(terminId)) return false;
	demo.termine = demo.termine.filter((t) => t.id !== terminId);
	demo.eigeneTermine = demo.eigeneTermine.filter((x) => x !== terminId);
	absageZuruecknehmen(terminId);
	delete demo.anwesenheit[terminId];
	return true;
}

/** Info zurückziehen: Sie verschwindet bei den Familien. */
export function infoZurueckziehen(infoId: string): void {
	demo.infos = demo.infos.filter((i) => i.id !== infoId);
}
```

Außerdem in `terminAnlegen` nach `demo.termine.push(…)`: `demo.eigeneTermine.push(id);`

Hinweise:
- `$state.snapshot` ist in `.svelte.ts` erlaubt. Das ist nötig, weil `structuredClone` auf einem Proxy scheitert.
- Abweichung bei `dienstEinteilen`: Wer denselben Mini erneut einteilt, bekommt jetzt `null`. Bisher war das ein stiller No-op, das Verhalten bleibt also gleich.
- Bestehende Tests („teilt niemanden doppelt ein“, „trägt abgeholte Fundstücke aus“) müssen weiter grün sein.

- [ ] **Schritt 4:** `npx vitest --run --project server` (alle Unit-Tests) und `npm run check -w @jungschar-hub/web`. Erwartet: alles grün. Svelte-Seiten, die die Rückgabe ignorieren, bleiben gültig.

- [ ] **Schritt 5: Direkte Schreibzugriffe ersetzen**, ohne Verhaltensänderung:
  - `MiniDienstKarte.svelte`: `demo.zugesagt.push(schluessel)` → `dienstZusagen(schluessel)`. `demo.zugesagt = …filter` → `zusageZuruecknehmen(schluessel)`.
  - `routes/minis/+page.svelte`: `t.uebernimmt = ich` → `uebernehmen(t.id, ich)`. `t.uebernimmt = undefined` → `uebernahmeZurueckziehen(t.id)`.
  - Kontrolle: `grep -rnE "demo\.[a-zA-Z]+.*(=[^=]|\.push|\.splice)" apps/web/src --include=*.svelte` zeigt danach nur noch `leitung/+layout.svelte` (Rolle, Paket 2) und die Fundbüro-Zeilen, die in Task 6 wegfallen.

- [ ] **Schritt 6: Commit**

```bash
git add -- apps/web/src/lib/demo/zustand.svelte.ts apps/web/src/lib/demo/zustand.spec.ts apps/web/src/lib/components/MiniDienstKarte.svelte apps/web/src/routes/minis/+page.svelte
git commit -m "feat: Umkehrfunktionen für alle Aktionen im Demo-Zustand"
```

### Task 5: `Knopf.svelte` und `MehrMenue.svelte`

**`Knopf`:**
- Kein `href`, für Links bleibt `<a>` mit `resolve()`. Das ist YAGNI und vermeidet Konflikte mit der ESLint-Regel `svelte/no-navigation-without-resolve`.
- `class` wird zusammengeführt (Svelte-5-Klassenarrays).

```svelte
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	/*
	 * Einheitliche Knöpfe (Spez. §5): haupt = gefüllt (höchstens einer pro Bereich),
	 * neben = Rahmen, leise = unterstrichener Text, gefahr = Entfernen/Zurückziehen.
	 */
	type Variante = 'haupt' | 'neben' | 'leise' | 'gefahr';
	let {
		variante = 'neben',
		type = 'button',
		class: klasse,
		children,
		...rest
	}: HTMLButtonAttributes & { variante?: Variante; children: Snippet } = $props();
</script>

<button {type} class={['knopf', variante, klasse]} {...rest}>{@render children()}</button>

<style>
	.knopf {
		min-height: 44px;
		padding: 0 18px;
		border-radius: var(--radius-pille);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
	}
	.knopf:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
	.haupt {
		border: none;
		background: var(--akzent);
		color: var(--akzent-text);
	}
	.neben {
		border: 1.5px solid var(--farbe-linie);
		background: var(--flaeche);
		color: var(--text);
	}
	.leise {
		border: none;
		background: transparent;
		color: var(--akzent);
		padding: 0 6px;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.gefahr {
		border: 1.5px solid var(--farbe-warnung);
		background: var(--flaeche);
		color: var(--farbe-warnung);
	}
</style>
```

**`MehrMenue`:**
- Disclosure-Muster (`aria-expanded`, `aria-controls`, Liste von Knöpfen), **kein** `role="menu"`, weil dafür vollständige Pfeiltasten-Bedienung nötig wäre.
- Jeder Auslöser hat einen eindeutigen Namen „Weitere Aktionen: …“.
- Escape und Klick außerhalb schließen das Menü. Escape gibt den Fokus an den Auslöser zurück.

```svelte
<script lang="ts">
	type Eintrag = { text: string; aktion: () => void; gefahr?: boolean };
	let { bezeichnung, eintraege }: { bezeichnung: string; eintraege: Eintrag[] } = $props();

	let offen = $state(false);
	let wurzel = $state<HTMLElement>();
	let ausloeser = $state<HTMLButtonElement>();
	const listeId = `mehr-${$props.id()}`;

	function schliessen() {
		offen = false;
		ausloeser?.focus();
	}
	function waehlen(e: Eintrag) {
		schliessen();
		e.aktion();
	}
</script>

<svelte:window
	onclick={(ev) => {
		if (offen && wurzel && !wurzel.contains(ev.target as Node)) offen = false;
	}}
	onkeydown={(ev) => {
		if (offen && ev.key === 'Escape') {
			ev.preventDefault();
			schliessen();
		}
	}}
/>

<div class="mehr" bind:this={wurzel}>
	<button
		bind:this={ausloeser}
		type="button"
		class="ausloeser"
		aria-expanded={offen}
		aria-controls={listeId}
		aria-label="Weitere Aktionen: {bezeichnung}"
		onclick={() => (offen = !offen)}><span aria-hidden="true">⋯</span></button
	>
	{#if offen}
		<ul id={listeId} class="liste">
			{#each eintraege as e (e.text)}
				<li>
					<button type="button" class:gefahr={e.gefahr} onclick={() => waehlen(e)}>{e.text}</button>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.mehr {
		position: relative;
		display: inline-block;
	}
	.ausloeser {
		width: 44px;
		height: 44px;
		border: none;
		border-radius: var(--radius-pille);
		background: transparent;
		color: var(--text-leise);
		font-size: 22px;
		line-height: 1;
		cursor: pointer;
	}
	.ausloeser[aria-expanded='true'],
	.ausloeser:hover {
		background: var(--akzent-hell);
		color: var(--text);
	}
	.liste {
		position: absolute;
		right: 0;
		top: calc(100% + 4px);
		z-index: 20;
		min-width: 220px;
		margin: 0;
		padding: 6px;
		list-style: none;
		background: var(--flaeche);
		border: 1px solid var(--farbe-linie);
		border-radius: 16px;
		box-shadow: 0 12px 30px rgba(11, 74, 80, 0.18);
	}
	.liste button {
		width: 100%;
		min-height: 44px;
		padding: 0 14px;
		border: none;
		border-radius: 10px;
		background: transparent;
		color: var(--text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.liste button:hover,
	.liste button:focus-visible {
		background: var(--akzent-hell);
	}
	.liste .gefahr {
		color: var(--farbe-warnung);
		font-weight: 700;
	}
</style>
```

- [ ] **Schritt 1:** beide Dateien anlegen.
- [ ] **Schritt 2:** `npm run check -w @jungschar-hub/web` und `npm run lint -w @jungschar-hub/web`. Erwartet: 0 Fehler. Falls der Klassen-Array-Typ meckert: `class={['knopf', variante, klasse]}` braucht Svelte ≥ 5.16, installiert ist 5.57.
- [ ] **Schritt 3:** Commit (`Knopf.svelte`, `MehrMenue.svelte` explizit), Nachricht `feat: Knopf und MehrMenue als gemeinsame Bausteine`. Die E2E-Prüfung folgt in Task 6.

### Task 6: Fundbüro als erster Anwender (E2E)

**Ziel:** Das Fundbüro folgt der neuen Regel (Spez. §4.1).
- „Das gehört uns!“ und „Abgeholt, austragen“ passieren sofort, mit Rückgängig in der Meldung. Die Bestätigungsdialoge entfallen.
- Für die Leitung kommt „Abgeholt, austragen“ ins „⋯“-Menü des Fundstücks. Es ist eine seltene Aktion pro Eintrag.
- Knöpfe über `Knopf`.

- [ ] **Schritt 1: E2E-Tests zuerst umschreiben (failing)**

In `bereiche.e2e.ts` den Test „Fundbüro: Meldung nur nach Bestätigung“ ersetzen:

```ts
test('Fundbüro: „Das gehört uns“ sofort, mit Rückgängig', async ({ page }) => {
	await page.goto('/fundbuero');
	const anzahl = await page.getByRole('button', { name: 'Das gehört uns!' }).count();
	await page.getByRole('button', { name: 'Das gehört uns!' }).first().click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByText('Die Leitung meldet sich wegen der Übergabe.').first()).toBeVisible();
	await page.getByRole('status').getByRole('button', { name: 'Rückgängig' }).click();
	await expect(page.getByRole('status')).toContainText('Rückgängig gemacht.');
	await expect(page.getByRole('button', { name: 'Das gehört uns!' })).toHaveCount(anzahl);
});
```

In `leitung.e2e.ts` den Fundbüro-Test ersetzen:

```ts
test('Fundbüro: nur die Leitung trägt aus, sofort und mit Rückgängig', async ({ page }) => {
	await page.goto('/fundbuero');
	await expect(page.getByRole('button', { name: /Weitere Aktionen/ })).toHaveCount(0);
	await ueberMehrAlsLeitung(page, 'Fundbüro');
	await page.getByRole('button', { name: 'Weitere Aktionen: Trinkflasche' }).click();
	await page.getByRole('button', { name: 'Abgeholt, austragen' }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByRole('heading', { name: 'Trinkflasche' })).toHaveCount(0);
	await page.getByRole('status').getByRole('button', { name: 'Rückgängig' }).click();
	await expect(page.getByRole('heading', { name: 'Trinkflasche' })).toBeVisible();
});

test('MehrMenue: Escape schließt und gibt den Fokus zurück', async ({ page }) => {
	await ueberMehrAlsLeitung(page, 'Fundbüro');
	const ausloeser = page.getByRole('button', { name: 'Weitere Aktionen: Trinkflasche' });
	await ausloeser.click();
	await expect(ausloeser).toHaveAttribute('aria-expanded', 'true');
	await page.keyboard.press('Escape');
	await expect(ausloeser).toHaveAttribute('aria-expanded', 'false');
	await expect(ausloeser).toBeFocused();
});
```

(Prüfen, dass „Trinkflasche“ das erste Fundstück ist. Das tut der bisherige Test schon.)

- [ ] **Schritt 2:** `npm run test:e2e -w @jungschar-hub/web -- -g "Fundbüro|MehrMenue"`. Erwartet: FAIL.

- [ ] **Schritt 3: `fundbuero/+page.svelte` umbauen**
  - `Bestaetigung`, `auswahl`, `frageOffen`, `austragen`, `austragenOffen` entfernen.
  - Script:

```ts
import Knopf from '#lib/components/Knopf.svelte';
import MehrMenue from '#lib/components/MehrMenue.svelte';
import { demo, fundAustragen, fundMelden, fundMeldungZurueckziehen } from '#lib/demo/zustand.svelte.ts';

function melde(f: Fundstueck) {
	const umkehr = fundMelden(f.id);
	if (umkehr) melden(`Gemeldet: ${f.was}. Die Leitung meldet sich wegen der Übergabe.`, { rueckgaengig: umkehr });
}
function austragen(f: Fundstueck) {
	const umkehr = fundAustragen(f.id);
	if (umkehr) melden(`${f.was} ist ausgetragen.`, { rueckgaengig: umkehr });
}
```

  - Markup:
    - Für die Leitung im Kartenkopf: `<MehrMenue bezeichnung={f.was} eintraege={[{ text: 'Abgeholt, austragen', aktion: () => austragen(f) }]} />`.
    - Den Hinweis „Das Foto wird beim Austragen gelöscht.“ als leisen Text in die InfoBox der Leitung übernehmen.
    - Familie: `<Knopf variante="haupt" onclick={() => melde(f)}>Das gehört uns!</Knopf>`.
    - Gemeldet: Statuszeile plus `<Knopf variante="leise" onclick={() => fundMeldungZurueckziehen(f.id)}>Zurücknehmen</Knopf>`. Bisher hieß der Knopf „Rückgängig“. Er heißt jetzt „Zurücknehmen“, damit er sich nicht mit dem Rückgängig-Knopf der Meldung verwechselt (E2E sucht „Rückgängig“ in `role=status`).
  - Die CSS-Klassen `.austragen`, `.gehoert` und `.link` sowie ungenutzte Stile entfernen.

- [ ] **Schritt 4:** E2E aus Schritt 2 erneut ausführen. Erwartet: PASS (handy + pc). Danach die volle Suite `npm run test:e2e -w @jungschar-hub/web`, `npm test` (Unit Web + API), `npm run check`, `npm run lint -w @jungschar-hub/web`. Alles grün.

- [ ] **Schritt 5: Sichtprüfung**
  - Brave (claude-in-chrome) am PC, `npm run dev:web`. Fundbüro als Familie und als Leitung: Meldung mit Zeitbalken, Pause bei Hover, „⋯“-Menü.
  - Playwright bei 390 px: die Meldung über der unteren Leiste, das Menü innerhalb des Bildschirms.

- [ ] **Schritt 6: Commit**

```bash
git add -- apps/web/src/routes/fundbuero/+page.svelte apps/web/src/routes/bereiche.e2e.ts apps/web/src/routes/leitung.e2e.ts
git commit -m "feat: Fundbüro ohne Rückfrage, mit Rückgängig und ⋯-Menü"
```

### Task 7: PR

- [ ] Plan mitcommitten: `git add -- docs/superpowers/plans/2026-10-16-ux-ueberarbeitung.md`.
- [ ] `git show --stat HEAD~6..HEAD` prüfen: nur erwartete Dateien.
- [ ] `git -c http.sslBackend=schannel push -u origin feat/ux-grundlagen`, PR „UX-Überarbeitung, Paket 1: Grundlagen“ mit Kurzbeschreibung, Testergebnissen und Verweis auf die Spezifikation.
- [ ] Checks abwarten, kurz reviewen, Squash-Merge.

---

## Teil C: Paket 2, Rahmen (`feat/ux-rahmen`)

**Ziel:** Spez. §1.1, §1.2 und §1.4 umsetzen: bündige Leisten, Navigation je Kontoart, Kontowechsel mit drei Rollen, angemeldete Person in der Kopfleiste.

### Entscheidungen

- **Rollen:** `Rolle = 'eltern' | 'jugend' | 'leitung'`, Standard ist `eltern`. Die Konten stehen in `lib/demo/konten.ts`:
  - `eltern`: Elternteil, „Familie Berger“, Start `/`
  - `jugend`: Jugendliche*r, „Sophie“, „15 Jahre“, Start `/`
  - `leitung`: Leiter*in, „Katrin“, „Leitung Füchse“, Start `/leitung`
  - `Rolle` wird in `konten.ts` definiert und von `zustand.svelte.ts` wieder exportiert, damit kein Import-Kreis entsteht.
- **Übergang bis Paket 5:**
  - „Gruppe“ zeigt auf `/leitung/gruppen` und ist auch auf `/leitung/abzeichen` aktiv.
  - „Planen“ zeigt auf `/leitung/termine` und ist auch auf `/leitung/info` aktiv.
  - Dafür bekommt `NavEintrag` das neue Feld `auch?: string[]`. Es bleibt nützlich für die Weiterleitungen in Paket 5.
  - Die Unter-Tabs im Leitungsbereich sind übergangsweise auch am PC sichtbar, damit Abzeichen und Info erreichbar bleiben.
- **Kontowechsel:**
  - Eine Radio-Gruppe „Du siehst die App als“ mit drei Einträgen (Rolle plus Name).
  - Ein Wechsel führt zur Startseite der neuen Rolle. Das ist klarer, als auf einer Seite der alten Rolle zu bleiben.
  - Der Schalter steht am PC unten in der Seitenleiste und am Handy unter „Mehr“.
- **Kopfleiste am Handy:** Bildzeichen (Link zur Startseite), in der Mitte die angemeldete Person (Name fett, darunter der Zusatz), rechts „Hilfe“. Am PC steht die Person in der Seitenleiste unter der Marke.
- **„Mehr“ je Rolle:**
  - Leitung: Aktionen (Anmeldungen), Kalender, Werkzeuge, Hilfe, Einstellungen.
  - Eltern und Jugendliche: Werkzeuge, Hilfe, Einstellungen.
- **Bündig:**
  - Handy:
    - Die Kopfleiste ist `sticky` bei `top: 0`, volle Breite, mit fester Fläche und Linie unten.
    - Die untere Leiste ist `fixed` mit `left/right/bottom: 0`, ohne Rundung außen, mit `padding-bottom: env(safe-area-inset-bottom)`.
    - Die Meldungen sitzen darüber.
  - PC: Die Seitenleiste ist `sticky` bei `top: 0`, `height: 100vh`, ohne Rundung, und der Rahmen hat keinen Außenabstand.

### Schnittstellen

```ts
// lib/demo/konten.ts
export type Rolle = 'eltern' | 'jugend' | 'leitung';
export type Konto = { rolle: Rolle; titel: string; name: string; zusatz?: string; start: '/' | '/leitung' };
export const konten: Record<Rolle, Konto>;
export const rollen: Rolle[]; // Reihenfolge im Schalter

// lib/navigation.ts
NavEintrag.auch?: string[]
export function hauptNavigation(rolle: Rolle): NavEintrag[];              // genau 5, untere Leiste
export function seitenNavigation(rolle: Rolle): { titel?: string; eintraege: NavEintrag[] }[];
export function mehrNavigation(rolle: Rolle): NavEintrag[];                // Kacheln unter „Mehr“
export function eintragAktiv(e: NavEintrag, pfad: string): boolean;       // istAktiv + auch
```

### Tasks

1. **Konten und Navigation (TDD):**
   - `navigation.spec.ts` prüft:
     - genau 5 Punkte je Rolle
     - die Leitung hat „Übersicht · Gruppe · Planen · Minis · Mehr“
     - am PC hat die Leitung „Übersicht, Gruppe, Planen, Minis, Aktionen“ und danach „Werkzeuge“
     - `eintragAktiv` mit `auch`
     - kein Termin- oder Aktionsname als Menüpunkt
   - `zustand.spec.ts`: Der Standard ist `eltern`.
   - Dann `konten.ts`, `navigation.ts` und `Rolle` in `zustand.svelte.ts`.
2. **Komponenten:**
   - `RollenSchalter` (drei Rollen, Wechsel mit `goto`)
   - `UntereNavigation` und `Seitenleiste` (Navigation je Rolle, Person, bündig)
   - `KopfleisteHandy` (Person)
   - `AppRahmen` (bündig, Abstände)
   - `Meldungen` (Abstand unten)
   - `mehr/+page.svelte` (`mehrNavigation`)
   - `leitung/+layout.svelte` (`rolle !== 'leitung'` → `/`, Unter-Tabs auch am PC)
3. **E2E:**
   - Die Hilfsfunktionen in `leitung.e2e.ts` laufen über den neuen Schalter, weil der Wechsel jetzt zur Übersicht führt.
   - Neue Tests:
     - 5 Links je Rolle in der unteren Leiste (Handy)
     - die Leitung sieht „Gruppe“/„Planen“ in der Hauptnavigation
     - die Kopfleiste bzw. Seitenleiste nennt die Person
     - bündig: Kopfleiste `top = 0` und `left = 0`, untere Leiste `bottom = innerHeight`, `left = 0`, `right = innerWidth`, Seitenleiste `left = 0` und `top = 0`
4. **Prüfen:** alle Suiten, Sichtprüfung in Brave (PC) und mit Playwright bei 390 px, dann der PR.

---

## Teil C2: Paket 2b, Leitungsraum (`feat/ux-leitungsraum`)

Wunsch des Projektinitiators nach Paket 2 (16.10.2026): Die Leitung soll keine überfüllte eigene Leiste bekommen.

- **Navigation:** Die Leitung hat dieselbe Navigation wie alle, an erster Stelle steht **„Leitungsraum“** statt „Start“ bzw. „Übersicht“. Er bleibt auf allen `/leitung/*`-Seiten aktiv.
- **Wegfall:** `leitungNavigation` und die Unter-Tab-Leiste entfallen. Jede Unterseite hat einen Rücklink „Zurück zum Leitungsraum“.
- **`/leitung`:** Seitenkopf mit Gruppe und Treffzeit, „Bitte erledigen“, Karten „Deine Bereiche“ (Gruppe, Planen, Minis, Aktionen) mit Stand und Schnellwegen (Abzeichen vergeben, Info an die Gruppe), dann die nächsten 7 Tage.
- **Später gemeinsam:** Name und Gestaltung werden noch genau angesehen. Weitere Namensideen sind Leiterzimmer, Kompass, Lagerfeuer, Zentrale und Gruppenbüro.
- **Für Paket 5:** Die Karten zeigen dann auf `/leitung/gruppe` und `/leitung/planen`. Die Schnellwege bleiben.

---

## Teil D: Paket 3, Kontenmodell und Daten (`feat/ux-konten`)

**Ziel:** Spez. §2 umsetzen, also Familie mit mehreren Kindern, Kinder in mehreren Gruppen, ein eigenes Konto ab 14 und gleiche Vornamen.

### Entscheidungen

- **`lib/demo/familie.ts`** (neu):
  - `FamilienKind = { id, vorname, nachname, farbe, gruppen: Gruppe[] }`
  - Familie Berger: Lena (Füchse) und Jonas (Füchse + Minis)
  - Jugendliche Sophie Mayr (15, Minis)
  - Die Farben kommen aus neuen Tokens `--farbe-kind-1/2/3`. Sie sind dunkel genug für eine weiße Initiale (≥ 4,5:1).
- **Wem gehört ein Termin?**
  - Bei Gruppenterminen über die Gruppen der Kinder.
  - Bei Aktionen über die Anmeldung, nämlich `KalenderTermin.fuer?: string[]` (Kind-IDs statt Freitext).
  - Funktion `kinderFuer(termin, kinder)`.
- **Was jedes Konto sieht** (`termineFuer(termine, rolle, kindId)`):
  - Eltern bei „Alle Kinder“: alles wie bisher. Bei einem Kind: nur dessen Termine.
  - Jugendliche: die eigenen Gruppen und die Pfarre.
  - Leitung: alles.
- **Kinder-Leiste:**
  - `KinderLeiste.svelte` ist eine Radio-Gruppe „Alle Kinder“ plus ein Eintrag je Kind (Kreis-Initial und „Jonas · Füchse + Minis“).
  - Der gewählte Filter steht im Demo-Zustand `demo.kind` (`null` = alle). Er gilt für Startseite und Kalender.
  - Nur Eltern sehen die Leiste.
- **Marken an Terminen** (`KindMarke.svelte`): Je Kind gibt es einen Kreis mit Initiale, dazu den Text „Lena · Gruppe Füchse“ bzw. „Jonas · Minis“. Die Leitung sieht weiterhin nur die Gruppe.
- **Kalender:**
  - Eltern bekommen die Kinder-Leiste statt der Gruppen-Chips.
  - Die Leitung behält die Gruppen-Chips.
  - Jugendliche haben keinen Filter.
- **Minis:**
  - `meineMinis(rolle)` ergibt für Eltern `['Jonas']`, für Jugendliche `['Sophie']` und für die Leitung `[]`.
  - Die Minis-Seite nutzt das statt der Konstante `ich`.
- **Gleiche Vornamen:**
  - Alle Kinder in `gruppen.ts` bekommen einen `nachname`.
  - Neu bei den Füchsen: Jonas (Berger) und eine zweite Anna (Anna Kraml, die bisherige Anna heißt Bauer).
  - Alle Leitungslisten (Gruppen, Abzeichen, Anmeldungen) nutzen `anzeigeNamen()`. Den vollen Nachnamen zeigt erst das Kind-Detail in Paket 5.
- **Startseite (nur das Nötigste bis Paket 4):**
  - Die Begrüßung nennt das angemeldete Konto.
  - „Als Nächstes“ folgt dem Kinder-Filter.
  - Für Eltern steht die Kinder-Leiste oben.

### Tests

- **Unit:**
  - `kinderFuer` mit Gruppen, mehreren Gruppen und `fuer`
  - `termineFuer` je Rolle und Kind
  - `meineMinis`
  - `gruppenText`
- **E2E:**
  - Kalender mit dem Filter „Jonas“: zeigt den Gottesdienst (Minis) und die Gruppenstunde Füchse, aber keine Wichtel-Stunde.
  - Marke „Jonas · Minis“.
  - Sophie sieht im Kalender keine Füchse-Termine, und unter „Meine Dienste“ stehen ihre Dienste.
  - Die Leitung sieht in der Anwesenheit „Anna B.“ und „Anna K.“.
- Die Zahlen bestehender Tests (z. B. „2 von 7“) werden auf 9 Kinder angepasst.

---

## Teil E: Paket 4, Startseiten (`feat/ux-startseiten`)

**Ziel:** Spez. §3 nach den Entwürfen `startseite.html` (Variante 1 „Als Nächstes + Zu tun“) und `konten.html` (Startseite je Konto).

### Aufbau der Startseite (Eltern und Jugendliche)

1. **Begrüßung** „Hallo, Familie Berger“ bzw. „Hallo, Sophie“. Eltern bekommen darunter die Kinder-Leiste.
2. **Als Nächstes:**
   - Eine große Karte mit Datum und Uhrzeit, Titel, Ort und Hinweis sowie den Kind-Marken mit Gruppe.
   - Eltern sehen den nächsten Termin ihrer Kinder (Filter beachtet).
   - Jugendliche sehen „Dein nächster Dienst“ (Gottesdienst, Rolle und Treffpunkt).
3. **Bitte erledigen (n):** nur Pflichten, ein Tipp führt hin.
   - **Mini-Dienst bestätigen:** Für jeden eigenen Mini gilt jeder Dienst der nächsten 14 Tage, der weder zugesagt noch zum Tausch angefragt ist. Er führt zu `/minis`.
   - **Neue Info lesen** (nur Eltern): ungelesene Infos der Gruppen der Kinder. Sie führen zu `/mehr/infos#<id>`, dort öffnet sich die Info und gilt dann als gelesen.
   - Ist nichts offen, erscheint „Alles erledigt“.
4. **Freiwillig · könnte euch interessieren** (leiser, gestrichelt):
   - Eltern: Aktionen mit offener Anmeldung (Lager 2027).
   - Jugendliche heißt der Abschnitt „Tauschbörse“: Anfragen anderer Minis.
5. **Ganz unten** steht nur der Link „Alle Termine im Kalender ›“.

### Was wegfällt

- **Entfällt auf der Startseite:** Info-Karte, Mini-Dienst-Karte, Lager-Karte, Abenteuer-Pass und die Terminliste.
- **Abenteuer-Pass:** steht jetzt unter **Mehr → Abenteuer-Pass** (`/mehr/pass`, je Kind).
- **Infos:** stehen unter **Mehr → Infos** (`/mehr/infos`, mit „Neu“-Marke für Ungelesenes).
- **„Bin da“:** ist jetzt auf der Minis-Seite unter „Meine Dienste“, sofort mit Rückgängig (Spez. §4.1).
- **Unbenutzte Bausteine** werden entfernt: `MiniDienstKarte`, `TerminKarte`, `AktionKarte` und die alten Einzeldaten in `daten.ts`.

### Schnittstellen

```ts
// lib/aufgaben.ts (rein, getestet)
export type Aufgabe = { id: string; text: string; unter: string; kindId?: string; pfad: string };
export function dienstAufgaben(dienstplan, minis: string[], zugesagt: string[], tausch, heute: string): Aufgabe[];
export function infoAufgaben(infos, gruppen: string[], gelesen: string[]): Aufgabe[];
export function naechsterTermin(termine: KalenderTermin[], heute: string): KalenderTermin | undefined;
export function naechsterDienst(dienstplan, mini: string, heute: string): { gottesdienst; rolle } | undefined;
// zustand.svelte.ts
demo.gelesen: string[]; infoGelesen(id): void
// navigation.ts
mehrNavigation(rolle): Eltern zusätzlich „Infos“ und „Abenteuer-Pass“ vorne
```

### Tests

- **Unit:**
  - `dienstAufgaben` (zugesagt, angefragt und außerhalb der 14 Tage fallen weg)
  - `infoAufgaben` (gelesen fällt weg)
  - `naechsterTermin`
  - `naechsterDienst`
  - `infoGelesen`
- **E2E:**
  - Startseite der Eltern: Als Nächstes, Bitte erledigen (2), Freiwillig mit Lager
  - Info öffnen → gilt als gelesen → Bitte erledigen (1)
  - Mini-Dienst: Aufgabe → Minis → „Bin da“ sofort mit Rückgängig
  - Sophie: nächster Dienst und Tauschbörse
  - Abenteuer-Pass unter Mehr

---

## Teil F: Paket 5, Leitungsraum 7 → 5 (`feat/ux-leitung`)

**Ziel:** Spez. §1.3, §4.2 und §4.3 für die Leitung. Neben dem Leitungsraum gibt es die Bereiche Gruppe, Planen, Minis und Aktionen.

### Aufbau

- **`/leitung/gruppe`** (eigene Gruppe, Kopf mit Alter, Treffen und Leitung). Segment-Umschalter mit drei Teilen:
  - **Anwesenheit:**
    - Abhaken speichert sofort (`anwesenheitUmschalten`), ohne Speichern-Knopf und ohne Rückfrage. Das Umschalten ist selbst die Umkehr (Spez. §4.3).
    - „Alle da“ gilt sofort, mit Rückgängig in der Meldung.
  - **Kinder:** Liste (`anzeigeNamen()`, Zahl der Abzeichen, Allergie-Hinweis ohne Details). Ein Tipp öffnet das Kind-Detail.
  - **Abzeichen:** „Abzeichen vergeben“ wie bisher, mit Rückfrage.
- **`/leitung/gruppe/[kind]`** (vorgerendert für die Kinder der eigenen Gruppe), das Kind-Detail:
  - Der **volle Name** steht nur hier.
  - Die Notfallkarte (aufklappen, protokolliert) wandert hierher.
  - Die Abzeichen bekommen „⋯“ → „Abzeichen entfernen“, mit Rückfrage, weil die Familie es sieht.
  - Dazu „War bei n von m Gruppenstunden“.
- **`/leitung/planen`**, Umschalter mit zwei Teilen:
  - **Termine:**
    - Anlegen wie bisher.
    - „Absagen“ und „Absage zurücknehmen“ (leise Aktion), mit Rückfrage.
    - Bei selbst angelegten Terminen „⋯“ → „Termin löschen“, mit Rückfrage.
  - **Infos:** Schicken wie bisher, gesendete Infos bekommen „⋯“ → „Info zurückziehen“, mit Rückfrage.
- **Unter-Ansicht per Hash:** `#anwesenheit|kinder|abzeichen` und `#termine|infos` wählen den Teil vor (Schnellwege und Weiterleitungen).
- **Weiterleitungen:**
  - `/leitung/gruppen` → `/leitung/gruppe`
  - `/leitung/abzeichen` → `/leitung/gruppe#abzeichen`
  - `/leitung/termine` → `/leitung/planen`
  - `/leitung/info` → `/leitung/planen#infos`
  - Umgesetzt als `+page.ts` mit `redirect()`.
- **Nicht mehr in der Gruppenansicht:** der Gruppenwechsel zu den Wichteln. Für die Testversion gibt es nur eine eigene Gruppe (Spez. §2), der Datenaufbau erlaubt mehrere.
- **Umbau zu Komponenten:**
  - Die bisherigen Seiten werden Komponenten in `lib/components/leitung/` (`TerminePlanen`, `InfosSchicken`, `AbzeichenVergeben`, `Anwesenheit`).
  - Neu dazu `Notfallkarte`.
- **Pfade nachziehen:** Karten im Leitungsraum und Aufgaben in `lib/leitung.ts` zeigen auf die neuen Pfade.

### Tests

- **Unit:** `alleAnwesend(terminId, kinder)` → Umkehr stellt den vorigen Stand her.
- **E2E:**
  - Anwesenheit sofort und „Alle da“ mit Rückgängig
  - Kind-Detail mit vollem Namen, Notfallkarte und „Abzeichen entfernen“ mit Rückfrage
  - Termin löschen und Absage zurücknehmen
  - Info zurückziehen verschwindet bei der Familie
  - Weiterleitungen der vier alten Pfade
  - Die bisherigen Leitungstests werden auf die neuen Pfade angepasst

---

## Nach der UX-Überarbeitung: Wünsche des Projektinitiators (16.10.2026)

- **Gruppen verwalten:** Gruppen anlegen, bearbeiten und auflösen (Name, Alter, Treffzeit, Ort, Leitung), dazu mehrere Gruppen pro Leiter*in.
- **Kinder und Jugendliche verwalten:**
  - Eine Liste aller Kinder und Jugendlichen mit Infos, die für die eigene Leitung und andere Leiter*innen relevant sind, z. B. Hinweise für Gruppenstunden oder Lager.
  - Ansehen und bearbeiten, Zuordnung zu Gruppen.
  - ⚠️ **Datenschutz:**
    - Notizen über Kinder sind personenbezogen, manche sogar besonders schutzwürdig.
    - Vorher klären: Wer sieht was (nur die eigene Gruppe?), Speicherfristen, Protokollierung, Freitext vs. feste Felder, Zustimmung der Eltern.
    - Das kommt in `docs/datenschutz-pruefliste.md` und wird mit dem Projektinitiator gemeinsam entworfen.
- **Design- und Struktur-Runde:** wenn die meiste Funktionalität steht, gemeinsam Gestaltung und Aufbau aller Seiten ansehen. Dazu gehört z. B. der doppelte Hinweis „Leitungsraum“ über dem Rücklink.
