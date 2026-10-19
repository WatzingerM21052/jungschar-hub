import { describe, expect, it } from 'vitest';
import { allergeneFuerAnmeldung, anmeldungen, ernaehrungFuerAnmeldung } from './anmeldungen';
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

/*
 * Follow-up (Final-Fix-Runde, Paket 4): wie bei den Allergenen zeigt sich
 * auch die Ernährung eines bekannten Kindes nur mit gültiger Einwilligung in
 * Gesundheitsdaten — sonst 'alles' (keine Angabe), nie 'vegetarisch'/'vegan'.
 */
describe('ernaehrungFuerAnmeldung', () => {
	it('unbekanntes Kind: das erfundene Muster', () => {
		expect(ernaehrungFuerAnmeldung(undefined, 'vegan')).toBe('vegan');
	});

	it('bekanntes Kind ohne gültige Einwilligung: „alles“, nie „vegetarisch“/„vegan“', () => {
		const jonas = structuredClone(startKinder.find((k) => k.id === 'k-jonas')!);
		jonas.notfall.ernaehrung = 'vegan'; // hätte er (hat er laut Startdaten nicht), zählt trotzdem nicht.
		expect(ernaehrungFuerAnmeldung(jonas, 'alles')).toBe('alles');
	});

	it('bekanntes Kind mit gültiger Einwilligung: die echte Ernährung', () => {
		const vegetarisch = startKinder.find((k) => k.notfall.ernaehrung === 'vegetarisch')!;
		expect(ernaehrungFuerAnmeldung(vegetarisch, 'alles')).toBe('vegetarisch');
	});
});

/*
 * Follow-up A (Task 3 Review, Spez. §4.5): Allergene bekannter Kinder zählen
 * in den Anmeldungen (Küchenübersicht) nur mit gültiger Einwilligung in
 * Gesundheitsdaten, sonst „keine Angaben“ — nie das erfundene Zufallsmuster,
 * das nur unbekannten Kindern vorbehalten bleibt.
 */
describe('allergeneFuerAnmeldung', () => {
	it('unbekanntes Kind: das erfundene Muster', () => {
		expect(allergeneFuerAnmeldung(undefined, ['G'])).toEqual(['G']);
	});

	it('bekanntes Kind ohne gültige Einwilligung: keine Angaben, nie das Muster', () => {
		const jonas = structuredClone(startKinder.find((k) => k.id === 'k-jonas')!);
		jonas.notfall.allergene = ['G', 'H']; // hätte er (hat er laut Startdaten nicht), zählt trotzdem nicht.
		expect(allergeneFuerAnmeldung(jonas, ['C'])).toEqual([]);
	});

	it('bekanntes Kind mit gültiger Einwilligung: die echten Allergene', () => {
		const lena = startKinder.find((k) => k.id === 'k-lena')!;
		expect(lena.notfall.allergene.length).toBeGreaterThan(0);
		expect(allergeneFuerAnmeldung(lena, ['C'])).toEqual(lena.notfall.allergene);
	});
});

describe('Anmeldungen: Allergene nur mit gültiger Einwilligung', () => {
	it('Jonas (keine Einwilligung): nie Allergene in seinen Anmeldungen', () => {
		const jonas = startKinder.find((k) => k.id === 'k-jonas')!;
		const treffer = Object.values(anmeldungen)
			.flat()
			.filter((a) => a.vorname === jonas.vorname && a.nachname === jonas.nachname);

		expect(treffer.length).toBeGreaterThan(0);
		for (const a of treffer) expect(a.allergene).toEqual([]);
	});

	it('Lena (gültige Einwilligung): übernimmt ihre echten Allergene', () => {
		const lena = startKinder.find((k) => k.id === 'k-lena')!;
		expect(lena.notfall.allergene.length).toBeGreaterThan(0);
		const treffer = Object.values(anmeldungen)
			.flat()
			.filter((a) => a.vorname === lena.vorname && a.nachname === lena.nachname);

		expect(treffer.length).toBeGreaterThan(0);
		for (const a of treffer) expect(a.allergene).toEqual(lena.notfall.allergene);
	});
});
