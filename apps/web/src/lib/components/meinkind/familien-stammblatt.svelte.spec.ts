import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demo, demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import FamilienStammblatt from './FamilienStammblatt.svelte';

/*
 * Paket 5 (30.11.): Das Stammblatt der Familie hat denselben Kopf und
 * dieselbe Reihenfolge wie das der Leitung.
 */
const STICHTAG = '2026-11-30';

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('eltern');
});

describe('Familien-Stammblatt wie bei der Leitung', () => {
	it('Unterzeile mit Geburtstag, Marken „Auf einen Blick“, Abschnitte in fester Reihenfolge', async () => {
		const kind = demo.kinder.find((k) => k.id === 'k-lena')!;
		render(FamilienStammblatt, { kind, stichtag: STICHTAG });
		await expect.element(page.getByText(/10 Jahre · Geburtstag 1\. Jänner · Füchse/)).toBeVisible();
		const marken = page.getByRole('list', { name: 'Auf einen Blick' });
		await expect.element(marken.getByText(/Allergie:/)).toBeVisible();
		await expect.element(marken.getByText(/Fotos:/)).toBeVisible();
		const reihenfolge = [...document.querySelectorAll('.abschnitte .abschnitt[id]')].map(
			(e) => e.id
		);
		expect(reihenfolge).toEqual([
			'stammdaten',
			'erlaubnisse',
			'abholung',
			'notfall',
			'hinweis',
			'pass',
			'einwilligungen'
		]);
	});
});
