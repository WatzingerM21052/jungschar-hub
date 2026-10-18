import { describe, expect, it } from 'vitest';
import { anmeldungen } from './anmeldungen';
import { startKinder } from './verwaltung';

/*
 * Bekannte Kinder übernehmen ihre Ernährung aus der Notfallkarte (Spez. §3):
 * 'vegetarisch' und 'vegan' bleiben wie sie sind, alles andere wird zu
 * 'alles'. Welches Kind in den Testdaten vegetarisch ist, hängt von
 * erfundenen Mustern ab, die Zuordnung in anmeldungen.ts prüft daher gegen
 * die Startdaten statt gegen eine fest angenommene ID.
 */
describe('Anmeldungen: Ernährung bekannter Kinder', () => {
	it('übernimmt „vegetarisch“ von einem bekannten Kind auf der Notfallkarte', () => {
		const vegetarisch = startKinder.filter((k) => k.notfall.ernaehrung === 'vegetarisch');
		expect(vegetarisch.length).toBeGreaterThan(0);

		const treffer = Object.values(anmeldungen)
			.flat()
			.filter((a) => vegetarisch.some((k) => k.vorname === a.vorname && k.nachname === a.nachname));

		expect(treffer.length).toBeGreaterThan(0);
		for (const a of treffer) expect(a.ernaehrung).toBe('vegetarisch');
	});
});
