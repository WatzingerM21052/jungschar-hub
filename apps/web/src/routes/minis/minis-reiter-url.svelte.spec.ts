import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Nachtrag F7 (Task 8e): Die Glocke „Eingeteilt: … – passt das?“ führt nach
 * `/minis?bereich=vertretung#extra-<Termin>`: Reiter „Gesucht“ ist gewählt,
 * die Karte hat den Fokus. Eigene Datei, weil `$app/state` hier für die ganze
 * Datei mit einer festen URL ersetzt wird.
 */
vi.mock('$app/state', () => ({
	page: { url: new URL('http://localhost/minis?bereich=vertretung#extra-x-start-begraebnis') }
}));

describe('/minis mit ?bereich=vertretung', () => {
	it('öffnet „Gesucht“ statt „Meine Wochen“ und fokussiert die Karte', async () => {
		demoZuruecksetzen();
		anmelden('eltern');
		await render(Seite);
		await expect.element(page.getByRole('radio', { name: /^Gesucht/ })).toBeChecked();
		await expect.element(page.getByRole('group', { name: 'Begräbnis' })).toBeVisible();
		await expect.poll(() => document.activeElement?.id).toBe('extra-x-start-begraebnis');
	});
});
