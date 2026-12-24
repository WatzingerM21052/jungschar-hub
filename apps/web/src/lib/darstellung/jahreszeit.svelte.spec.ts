import { afterEach, describe, expect, it } from 'vitest';
import { SAISONEN } from '#lib/landschaft/saison.ts';
import {
	JAHRESZEIT_SCHLUESSEL,
	jahreszeitSetzen,
	jahreszeitWahl,
	saison
} from './jahreszeit.svelte.ts';

describe('Jahreszeit der Landschaft', () => {
	afterEach(() => jahreszeitSetzen('auto'));

	it('folgt ohne Wahl dem Kalender und legt nichts im Speicher ab', () => {
		jahreszeitSetzen('auto');
		expect(localStorage.getItem(JAHRESZEIT_SCHLUESSEL)).toBeNull();
		expect(SAISONEN).toContain(saison());
	});

	it('bleibt auf der gewählten Jahreszeit', () => {
		for (const s of SAISONEN) {
			jahreszeitSetzen(s);
			expect(jahreszeitWahl()).toBe(s);
			expect(saison()).toBe(s);
			expect(localStorage.getItem(JAHRESZEIT_SCHLUESSEL)).toBe(s);
		}
	});
});
