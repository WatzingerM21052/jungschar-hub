import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Nachtrag F7 (Task 8e): Die Glocke „Eingeteilt: … – passt das?“ führt nach
 * `/minis?bereich=vertretung#extra-<Termin>`: Reiter „Gesucht“ ist gewählt,
 * die Karte hat den Fokus. Eigene Datei, weil `$app/navigation` hier für die
 * ganze Datei ersetzt wird; die URL setzt jeder Test selbst (Review K9).
 * Review K4: Nach dem Auswerten entfernt die Seite Parameter und Sprungmarke
 * (`replaceState`), ein zweiter Tipp auf dieselbe Glocke springt wieder.
 */
const stand = vi.hoisted(() => ({ url: new URL('http://localhost/minis') }));
/*
 * `afterNavigate` meldet wie SvelteKit nach dem Einhängen die Ankunft
 * (`to.url`); `replaceState` wird nur gezählt.
 */
const navigation = vi.hoisted(() => ({
	replaceState: vi.fn(),
	afterNavigate: (f: (n: { to: { url: URL } }) => void) =>
		queueMicrotask(() => f({ to: { url: stand.url } }))
}));
vi.mock('$app/navigation', () => navigation);

const oeffnen = async (pfad: string) => {
	stand.url = new URL(`http://localhost${pfad}`);
	await render(Seite);
};
const gesucht = () => page.getByRole('radio', { name: /^Gesucht/ });

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('eltern');
	navigation.replaceState.mockClear();
	(document.activeElement as HTMLElement | null)?.blur();
});

describe('/minis?bereich=meine#antwort-… (P9f2b S8, Glocke „passt das?“)', () => {
	const eingeteilt = () => {
		const x = demo.minisExtras.find((e) => e.terminId === 'x-start-begraebnis')!;
		x.meldungen.push({ miniId: 'k-jonas', bestaetigt: true, eingeteilt: true });
	};
	const meineWochen = () => page.getByRole('radio', { name: /^Meine Wochen/ });

	it('wählt „Meine Wochen“ und fokussiert die Zeile in „Bitte antworten“', async () => {
		eingeteilt();
		await oeffnen('/minis?bereich=meine#antwort-einteilung-x-start-begraebnis-k-jonas');
		await expect.element(meineWochen()).toBeChecked();
		await expect
			.poll(() => document.activeElement?.id)
			.toBe('antwort-einteilung-x-start-begraebnis-k-jonas');
		expect(document.activeElement?.closest('section')?.textContent).toContain('Bitte antworten');
		expect(navigation.replaceState).toHaveBeenCalledWith('/minis', {});
	});

	it('schon beantwortet (keine Zeile): „Meine Wochen“, kein Fokus, kein Fehler', async () => {
		await oeffnen('/minis?bereich=meine#antwort-einteilung-x-start-begraebnis-k-jonas');
		await expect.element(meineWochen()).toBeChecked();
		await new Promise((r) => setTimeout(r, 50));
		expect(document.activeElement).toBe(document.body);
		expect(navigation.replaceState).toHaveBeenCalledWith('/minis', {});
	});
});

describe('/minis mit ?bereich=vertretung', () => {
	it('öffnet „Gesucht“ statt „Meine Wochen“ und fokussiert die Karte', async () => {
		await oeffnen('/minis?bereich=vertretung#extra-x-start-begraebnis');
		await expect.element(gesucht()).toBeChecked();
		await expect.element(page.getByRole('group', { name: 'Begräbnis' })).toBeVisible();
		await expect.poll(() => document.activeElement?.id).toBe('extra-x-start-begraebnis');
		expect(navigation.replaceState).toHaveBeenCalledWith('/minis', {});
	});

	it('ohne ?bereich: „Meine Wochen“, auch mit Sprungmarke; die URL bleibt', async () => {
		await oeffnen('/minis#extra-x-start-begraebnis');
		await expect.element(page.getByRole('radio', { name: /^Meine Wochen/ })).toBeChecked();
		expect(document.activeElement).toBe(document.body);
		expect(navigation.replaceState).not.toHaveBeenCalled();
	});

	it('fremde Sprungmarke (#foo, #extra-gibtsnicht): „Gesucht“, aber kein Fokus, kein Fehler', async () => {
		await oeffnen('/minis?bereich=vertretung#foo');
		await expect.element(gesucht()).toBeChecked();
		expect(document.activeElement).toBe(document.body);
		document.body.replaceChildren();
		await oeffnen('/minis?bereich=vertretung#extra-gibtsnicht');
		await expect.element(gesucht()).toBeChecked();
		await new Promise((r) => setTimeout(r, 50));
		expect(document.activeElement).toBe(document.body);
	});
});
