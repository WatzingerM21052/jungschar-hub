import { describe, expect, it } from 'vitest';
import { filterSpiele, spiele } from './spiele';

const ids = (liste: { id: string }[]) => liste.map((s) => s.id);

describe('filterSpiele', () => {
	it('lässt ohne Filter alles durch', () => {
		expect(filterSpiele(spiele, {})).toHaveLength(spiele.length);
	});

	it('sucht in Titel und Kurzbeschreibung, ohne Groß-/Kleinschreibung', () => {
		expect(ids(filterSpiele(spiele, { suche: 'STAFFEL' }))).toEqual(['laternen-staffel']);
	});

	it('filtert nach passendem Alter', () => {
		expect(ids(filterSpiele(spiele, { alter: 13 }))).toEqual([
			'zeichen-post',
			'montagsmaler',
			'uno-rummikarten'
		]);
	});

	it('zeigt „beides“ bei drinnen und draußen', () => {
		expect(ids(filterSpiele(spiele, { ort: 'drinnen' }))).toContain('montagsmaler');
		expect(ids(filterSpiele(spiele, { ort: 'draussen' }))).toContain('montagsmaler');
	});

	it('UNO mit Rummikarten hat seine Sonderregeln', () => {
		const uno = spiele.find((s) => s.id === 'uno-rummikarten');
		expect(uno?.regeln?.map((r) => r.titel)).toContain('Ass: Symbol wählen');
	});

	it('begrenzt die Dauer', () => {
		expect(filterSpiele(spiele, { maxDauer: 10 }).every((s) => s.dauer <= 10)).toBe(true);
	});
});
