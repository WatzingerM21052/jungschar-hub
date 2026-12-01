import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Review Block 3 (K5): „Zurück“ vom Dankesblatt führt die Leitung nach
 * `/leitung/minis?bereich=minis`; der Reiter „Minis“ ist gewählt, danach
 * nimmt die Seite den Parameter aus der Adresse. Eigene Datei, weil
 * `$app/navigation` hier für die ganze Datei ersetzt wird.
 */
const stand = vi.hoisted(() => ({ url: new URL('http://localhost/leitung/minis') }));
const navigation = vi.hoisted(() => ({
	replaceState: vi.fn(),
	afterNavigate: (f: (n: { to: { url: URL } }) => void) =>
		queueMicrotask(() => f({ to: { url: stand.url } }))
}));
vi.mock('$app/navigation', () => navigation);

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('minis');
	navigation.replaceState.mockClear();
});

describe('/leitung/minis?bereich=…', () => {
	it('„minis“ wählt den Reiter Minis und räumt die Adresse auf', async () => {
		stand.url = new URL('http://localhost/leitung/minis?bereich=minis');
		await render(Seite);
		await expect.element(page.getByRole('radio', { name: 'Minis', exact: true })).toBeChecked();
		expect(navigation.replaceState).toHaveBeenCalledWith('/leitung/minis', {});
	});

	it('ohne Parameter bleibt es bei „Heute“', async () => {
		stand.url = new URL('http://localhost/leitung/minis');
		await render(Seite);
		await expect.element(page.getByRole('radio', { name: /^Heute/ })).toBeChecked();
		expect(navigation.replaceState).not.toHaveBeenCalled();
	});
});
