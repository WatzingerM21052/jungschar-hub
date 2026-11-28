import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { anmelden } from '#lib/demo/sitzung.svelte.ts';
import { demoZuruecksetzen } from '#lib/demo/zustand.svelte.ts';
import Seite from './+page.svelte';

/*
 * Abreißkalender (User 28.11.): Das Blatt klappt nur beim ersten Öffnen der
 * Startseite in der Sitzung um, bei jedem weiteren Besuch steht es ruhig.
 * Eigene Datei, damit der Merker im Modul frisch ist.
 */
describe('Startseite: Kalenderblatt', () => {
	it('klappt beim ersten Besuch um, beim zweiten nicht', async () => {
		demoZuruecksetzen();
		anmelden('eltern');
		const erst = await render(Seite, {} as never);
		await expect.poll(() => document.querySelector('.blatt')).not.toBeNull();
		expect(document.querySelector('.blatt.umblaettern')).not.toBeNull();
		expect(document.querySelector('.blatt')?.getAttribute('aria-hidden')).toBe('true');
		erst.unmount();
		await render(Seite, {} as never);
		await expect.poll(() => document.querySelector('.blatt')).not.toBeNull();
		expect(document.querySelector('.blatt.umblaettern')).toBeNull();
	});
});
