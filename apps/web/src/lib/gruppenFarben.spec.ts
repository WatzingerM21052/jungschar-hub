import { describe, expect, it } from 'vitest';
import { gruppenFarbe } from './gruppenFarben';

// Design-Runde B1 (Spez. 2026-11-02 §1): eine Farbe je Gruppe, überall gleich.
describe('gruppenFarbe', () => {
	it.each([
		['fuechse', 'var(--gruppe-fuechse)'],
		['wichtel', 'var(--gruppe-wichtel)'],
		['adler', 'var(--gruppe-adler)'],
		['minis', 'var(--gruppe-minis)'],
		['pfarre', 'var(--gruppe-pfarre)'],
		['aktion', 'var(--gruppe-aktion)'],
		['eltern', 'var(--gruppe-eltern)']
	])('%s hat eine eigene Farbe', (id, farbe) => {
		expect(gruppenFarbe(id)).toBe(farbe);
	});

	it('unbekannte und neu angelegte Gruppen bekommen das neutrale Grau', () => {
		expect(gruppenFarbe('igel')).toBe('var(--gruppe-sonst)');
		expect(gruppenFarbe('fuechse-2')).toBe('var(--gruppe-sonst)');
		expect(gruppenFarbe('')).toBe('var(--gruppe-sonst)');
	});

	it('keine Gruppe nutzt eine Kinderfarbe oder den Akzent', () => {
		const farben = ['fuechse', 'wichtel', 'adler', 'minis', 'pfarre', 'aktion', 'x'].map(
			gruppenFarbe
		);
		for (const f of farben) expect(f).not.toMatch(/kind|akzent/);
		expect(gruppenFarbe('fuechse')).not.toBe('var(--farbe-kind-1)');
	});
});
