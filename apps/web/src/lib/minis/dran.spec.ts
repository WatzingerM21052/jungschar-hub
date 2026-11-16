import { describe, expect, it } from 'vitest';
import type { PlanGottesdienst } from '../demo/minis';
import type { Dienstwoche, Vertretung } from './dienstwochen';
import {
	abstandText,
	dran,
	dranTitel,
	eigeneDienste,
	und,
	wannText,
	type DranEingabe
} from './dran';

const g = (id: string, start: string, titel = 'Pfarrgottesdienst'): PlanGottesdienst => ({
	id,
	start,
	titel,
	ort: 'Pfarrkirche'
});
// 22.11., 29.11., 6.12. und 20.12.2026 sind Sonntage.
const gottesdienste = [
	g('g1', '2026-11-22T09:30'),
	g('g2', '2026-11-26T19:00', 'Abendmesse'),
	g('g3', '2026-11-29T09:30'),
	g('g4', '2026-12-06T09:30'),
	g('gx', '2026-12-24T16:00', 'Kindermette')
];
const wochen: Dienstwoche[] = [
	{
		id: 'w1',
		beginn: '2026-11-22',
		minis: ['a', 'b', 'x'],
		veroeffentlicht: true
	},
	{ id: 'w2', beginn: '2026-11-29', minis: ['x', 'y'], veroeffentlicht: true },
	{ id: 'w3', beginn: '2026-12-06', minis: ['c', 'x'], veroeffentlicht: true },
	{
		id: 'w4',
		beginn: '2026-12-20',
		minis: [],
		veroeffentlicht: true,
		alle: true
	}
];
const eingabe = (
	jetzt: string,
	miniIds: string[] = ['a'],
	vertretungen: Vertretung[] = [],
	w: Dienstwoche[] = wochen
): DranEingabe => ({ wochen: w, gottesdienste, vertretungen, miniIds, jetzt });

describe('dran', () => {
	it('davor: nächste eigene Woche mit Tagen bis zum Beginn und erstem Gottesdienst', () => {
		const d = dran(eingabe('2026-11-16T10:00'));
		expect(d).toMatchObject({ zustand: 'davor', tageBis: 6, minis: ['a'] });
		if (d.zustand !== 'davor') throw new Error('falscher Zustand');
		expect(d.woche.id).toBe('w1');
		expect(d.erster?.id).toBe('g1');
	});

	it('läuft ab Sonntag 0:00 mit nächstem und weiteren Gottesdiensten', () => {
		const d = dran(eingabe('2026-11-22T00:00'));
		if (d.zustand !== 'laeuft') throw new Error('falscher Zustand');
		expect(d.naechster.id).toBe('g1');
		expect(d.weitere.map((x) => x.id)).toEqual(['g2']);
	});

	it('am Samstag davor noch davor („ab morgen“)', () => {
		const d = dran(eingabe('2026-11-21T23:59'));
		expect(d).toMatchObject({ zustand: 'davor', tageBis: 1 });
	});

	it('nach dem ersten Gottesdienst ist der zweite der nächste', () => {
		const d = dran(eingabe('2026-11-22T10:00'));
		if (d.zustand !== 'laeuft') throw new Error('falscher Zustand');
		expect(d.naechster.id).toBe('g2');
		expect(d.weitere).toEqual([]);
	});

	it('geschafft, sobald der letzte eigene Gottesdienst begonnen hat; danach die nächste Woche', () => {
		const d = dran(eingabe('2026-11-26T19:00'));
		if (d.zustand !== 'geschafft') throw new Error('falscher Zustand');
		expect(d.woche.id).toBe('w1');
		expect(d.danach?.id).toBe('w4');
	});

	it('keine: ohne eigene Minis oder ohne kommende eigene Woche', () => {
		expect(dran(eingabe('2026-11-16T10:00', [])).zustand).toBe('keine');
		const ohneAlle = wochen.filter((w) => !w.alle);
		expect(dran(eingabe('2026-11-16T10:00', ['z'], [], ohneAlle)).zustand).toBe('keine');
		expect(dran(eingabe('2026-12-28T10:00')).zustand).toBe('keine');
	});

	it('nicht veröffentlichte Wochen zählen nicht', () => {
		const entwurf = wochen.map((w) => ({ ...w, veroeffentlicht: false }));
		expect(dran(eingabe('2026-11-16T10:00', ['a'], [], entwurf)).zustand).toBe('keine');
	});

	it('ein bestätigt abgegebener Gottesdienst zählt nicht', () => {
		const ab: Vertretung[] = [
			{
				id: 'v1',
				dienstwocheId: 'w1',
				gottesdienstId: 'g1',
				von: 'a',
				uebernimmt: 'y',
				bestaetigt: true
			}
		];
		const d = dran(eingabe('2026-11-22T00:00', ['a'], ab));
		if (d.zustand !== 'laeuft') throw new Error('falscher Zustand');
		expect(d.naechster.id).toBe('g2');
	});

	it('bestätigte Vertretung in fremder Woche: eigener Dienst, aber keine Hervorhebung', () => {
		const ein: Vertretung[] = [
			{
				id: 'v2',
				dienstwocheId: 'w2',
				gottesdienstId: 'g3',
				von: 'y',
				uebernimmt: 'a',
				bestaetigt: true
			}
		];
		const d = dran(eingabe('2026-11-29T08:00', ['a'], ein));
		expect(d.zustand).toBe('davor');
		expect(d.vertretung?.id).toBe('g3');
		const dienste = eigeneDienste(eingabe('2026-11-29T08:00', ['a'], ein));
		expect(dienste[0]).toMatchObject({ eigeneWoche: false });
		expect(dienste[0].gottesdienst.id).toBe('g3');
	});

	it('unbestätigte Übernahme zählt noch nicht', () => {
		const offen: Vertretung[] = [
			{
				id: 'v3',
				dienstwocheId: 'w2',
				gottesdienstId: 'g3',
				von: 'y',
				uebernimmt: 'a',
				bestaetigt: false
			}
		];
		expect(dran(eingabe('2026-11-29T08:00', ['a'], offen)).vertretung).toBeUndefined();
	});

	it('zwei Minis in derselben Woche stehen beide dabei, in verschiedenen gilt die frühere', () => {
		const beide = dran(eingabe('2026-11-16T10:00', ['a', 'b']));
		expect(beide).toMatchObject({ zustand: 'davor', minis: ['a', 'b'] });
		const getrennt = dran(eingabe('2026-11-16T10:00', ['a', 'c']));
		if (getrennt.zustand !== 'davor') throw new Error('falscher Zustand');
		expect(getrennt.woche.id).toBe('w1');
		expect(getrennt.minis).toEqual(['a']);
	});

	it('Woche für alle zählt wie eine eigene', () => {
		const d = dran(eingabe('2026-12-21T08:00'));
		if (d.zustand !== 'laeuft') throw new Error('falscher Zustand');
		expect(d.woche.id).toBe('w4');
		expect(d.naechster.id).toBe('gx');
		expect(d.minis).toEqual([]);
	});
});

describe('eigeneDienste', () => {
	it('alle kommenden eigenen Gottesdienste nach Zeit, ohne vergangene', () => {
		const ids = eigeneDienste(eingabe('2026-11-22T10:00')).map((d) => d.gottesdienst.id);
		expect(ids).toEqual(['g2', 'gx']);
	});
});

describe('Texte', () => {
	it('wannText: heute, morgen, sonst Tag und Uhrzeit', () => {
		expect(wannText('2026-11-22T09:30', '2026-11-22')).toBe('heute 9:30');
		expect(wannText('2026-11-22T09:30', '2026-11-21')).toBe('morgen 9:30');
		const sonst = wannText('2026-12-24T16:00', '2026-11-21');
		expect(sonst).toContain('24.');
		expect(sonst.endsWith('· 16:00')).toBe(true);
	});

	it('abstandText und und()', () => {
		expect(abstandText(1)).toBe('ab morgen');
		expect(abstandText(6)).toBe('in 6 Tagen');
		expect(und([])).toBe('');
		expect(und(['Jonas'])).toBe('Jonas');
		expect(und(['Jonas', 'Mia'])).toBe('Jonas und Mia');
		expect(und(['Jonas', 'Mia', 'Theo'])).toBe('Jonas, Mia und Theo');
	});

	it('dranTitel je Zustand und Anrede', () => {
		const davor = dran(eingabe('2026-11-16T10:00'));
		expect(dranTitel(davor, ['Jonas'])).toBe('Nächste Dienstwoche von Jonas');
		expect(dranTitel(davor, [])).toBe('Nächste Dienstwoche');
		const laeuft = dran(eingabe('2026-11-22T00:00'));
		expect(dranTitel(laeuft, ['Jonas'])).toBe('Diese Woche ist Jonas dran');
		expect(dranTitel(laeuft, ['Jonas', 'Mia'])).toBe('Diese Woche sind Jonas und Mia dran');
		expect(dranTitel(laeuft, [])).toBe('Diese Woche bist du dran');
		const alle = dran(eingabe('2026-12-21T08:00'));
		expect(dranTitel(alle, [])).toBe('Diese Woche sind alle Minis gebeten');
		const geschafft = dran(eingabe('2026-11-26T19:00'));
		expect(dranTitel(geschafft, ['Jonas'])).toBe('Für diese Woche geschafft. Danke!');
		expect(dranTitel({ zustand: 'keine' }, [])).toBe('Nächster Dienst');
	});
});
