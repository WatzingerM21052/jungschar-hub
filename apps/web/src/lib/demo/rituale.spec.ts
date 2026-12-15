import { describe, expect, it } from 'vitest';
import { ANLAESSE, materialListe, startGruppenstunden } from './gruppenstunden';
import { filterRituale, passtAn, ritualePruefen, startRituale } from './rituale';
import { spiele } from './spiele';
import { alsStunde, startSpielgeschichten, stationen } from './spielgeschichten';

/* Rituale und Impulse (Block D, 15.12.). */
describe('Rituale', () => {
	it('die Bibliothek ist in Ordnung', () => {
		expect(ritualePruefen(startRituale)).toEqual([]);
		expect(startRituale.filter((r) => r.art === 'impuls').length).toBeGreaterThanOrEqual(8);
		expect(startRituale.filter((r) => passtAn(r, 'einstieg')).length).toBeGreaterThanOrEqual(8);
		expect(startRituale.filter((r) => passtAn(r, 'abschluss')).length).toBeGreaterThanOrEqual(8);
		const anlaesse = ANLAESSE.map((a) => a.id as string);
		for (const r of startRituale) if (r.anlass) expect(anlaesse).toContain(r.anlass);
	});

	it('verknüpfte Rituale gibt es, und sie passen an ihre Stelle', () => {
		const alle = [
			...startGruppenstunden.map((g) => g.phasen),
			...startSpielgeschichten.map((g) => stationen(g))
		];
		let verknuepft = 0;
		for (const phasen of alle)
			phasen.forEach((p, i) => {
				if (!p.ritual) return;
				verknuepft++;
				const r = startRituale.find((x) => x.id === p.ritual);
				expect(r, p.ritual).toBeDefined();
				const stelle = i === 0 ? 'einstieg' : i === phasen.length - 1 ? 'abschluss' : 'mitte';
				expect(passtAn(r!, stelle), `${p.ritual} an ${stelle}`).toBe(true);
			});
		expect(verknuepft).toBeGreaterThan(5);
	});

	it('Material des Rituals steht in der Materialliste, mit Herkunft', () => {
		const g = {
			material: [],
			phasen: [{ titel: 'Ankommen', minuten: 5, text: '', ritual: 'ri-wollnetz' }]
		};
		expect(materialListe(g, spiele)).toEqual([
			{ text: 'Ein Wollknäuel', spiele: ['Wollnetz'], eigen: false }
		]);
	});

	it('auch Spielgeschichten bringen das Material ihrer Rituale mit', () => {
		const g = startSpielgeschichten.find((x) => x.id === 'sg-betlehem')!;
		expect(materialListe(alsStunde(g), spiele)).toContainEqual(
			expect.objectContaining({ text: 'Ein Tuch für die Mitte', spiele: ['Kerze in der Mitte'] })
		);
	});

	it('filtert nach Suche, Stelle, Art und Alter', () => {
		expect(filterRituale(startRituale, { suche: 'wollknäuel' }).map((r) => r.id)).toContain(
			'ri-wollnetz'
		);
		const einstieg = filterRituale(startRituale, { wann: 'einstieg' });
		expect(einstieg.every((r) => r.wann !== 'abschluss')).toBe(true);
		expect(filterRituale(startRituale, { art: 'impuls' }).every((r) => r.art === 'impuls')).toBe(
			true
		);
		expect(filterRituale(startRituale, { alter: 13 }).every((r) => r.alterBis >= 13)).toBe(true);
	});
});
