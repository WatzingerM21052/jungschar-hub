import { describe, expect, it } from 'vitest';
import type { Dienstwoche, Vertretung } from './dienstwochen';
import { dienstPlaetze } from './plaetze';

const woche = (teile: Partial<Dienstwoche> = {}): Dienstwoche =>
	({
		id: 'w1',
		beginn: '2026-12-13',
		minis: ['a', 'b', 'c', 'd', 'e'],
		veroeffentlicht: true,
		...teile
	}) as Dienstwoche;
const v = (teile: Partial<Vertretung>): Vertretung => ({
	id: 'v1',
	dienstwocheId: 'w1',
	gottesdienstId: 'g1',
	von: 'a',
	bestaetigt: false,
	...teile
});

describe('dienstPlaetze', () => {
	it('volles Team: alle besetzt, „5 Minis“', () => {
		const p = dienstPlaetze(woche(), 'g1', []);
		expect(p.plaetze.map((x) => x.art)).toEqual(Array(5).fill('besetzt'));
		expect(p).toMatchObject({ stand: '5 Minis', ton: 'gut' });
	});
	it('offene Vertretung: Platz offen mit Vorschlag, „1 fehlt“', () => {
		const p = dienstPlaetze(woche(), 'g1', [v({ uebernimmt: 'x' })]);
		expect(p.plaetze[0]).toEqual({ art: 'offen', id: 'a', vorschlag: 'x' });
		expect(p).toMatchObject({ stand: '1 fehlt', ton: 'fehlt' });
		// Andere Gottesdienste derselben Woche bleiben unberührt.
		expect(dienstPlaetze(woche(), 'g2', [v({})]).stand).toBe('5 Minis');
	});
	it('bestätigte Vertretung: der Neue sitzt auf dem Platz', () => {
		const p = dienstPlaetze(woche(), 'g1', [v({ uebernimmt: 'x', bestaetigt: true })]);
		expect(p.plaetze.map((x) => x.id)).toEqual(['b', 'c', 'd', 'e', 'x']);
		expect(p.ton).toBe('gut');
	});
	it('zu wenige: „nur 3 Minis“; Woche für alle: „alle“ ohne Plätze', () => {
		expect(dienstPlaetze(woche({ minis: ['a', 'b', 'c'] }), 'g1', []).stand).toBe('nur 3 Minis');
		expect(dienstPlaetze(woche({ alle: true }), 'g1', [])).toEqual({
			plaetze: [],
			stand: 'alle',
			ton: 'alle'
		});
	});
});
