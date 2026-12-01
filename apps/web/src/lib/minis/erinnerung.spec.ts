import { describe, expect, it } from 'vitest';
import type { PlanGottesdienst } from '../demo/minis';
import type { Dienstwoche } from './dienstwochen';
import {
	minisErinnerungen,
	vortagErinnerungen,
	type MinisErinnerungEinstellung
} from './erinnerung';

const g = (id: string, start: string, titel = 'Pfarrgottesdienst'): PlanGottesdienst => ({
	id,
	start,
	titel,
	ort: 'Pfarrkirche'
});
const gottesdienste = [
	g('g1', '2026-11-22T09:30'),
	g('g1b', '2026-11-22T19:00', 'Abendmesse'),
	g('g2', '2026-11-26T19:00', 'Abendmesse'),
	g('gx', '2026-12-24T16:00', 'Kindermette')
];
const wochen: Dienstwoche[] = [
	{ id: 'w1', beginn: '2026-11-22', minis: ['a', 'x'], veroeffentlicht: true },
	{
		id: 'w4',
		beginn: '2026-12-20',
		minis: [],
		veroeffentlicht: true,
		alle: true
	}
];
const an: MinisErinnerungEinstellung = { wocheVorher: true, vortag: true };
const liste = (jetzt: string, einstellung = an, miniIds = ['a']) =>
	minisErinnerungen({
		wochen,
		gottesdienste,
		vertretungen: [],
		miniIds,
		einstellung,
		jetzt
	});
const ids = (jetzt: string, einstellung = an) => liste(jetzt, einstellung).map((m) => m.id);

describe('eine Woche vorher', () => {
	it('gilt vom Sonntag davor bis zum Samstag davor', () => {
		expect(ids('2026-11-14T12:00')).toEqual([]);
		expect(ids('2026-11-15T00:00')).toEqual(['minis-woche:2026-11-22']);
		expect(ids('2026-11-20T23:59')).toEqual(['minis-woche:2026-11-22']);
		expect(ids('2026-11-21T08:00')).toContain('minis-woche:2026-11-22');
		expect(ids('2026-11-22T00:00')).not.toContain('minis-woche:2026-11-22');
	});

	it('Text mit Zeitraum, Art minis, Pfad /minis, Zeit = Beginn des Fensters', () => {
		const [m] = liste('2026-11-16T10:00');
		expect(m.text).toBe('Nächste Woche: Dienstwoche der Minis (22.–28. November)');
		expect(m.art).toBe('minis');
		expect(m.pfad).toBe('/minis');
		expect(m.zeit).toBe(new Date('2026-11-15T00:00').toISOString());
	});

	it('gilt auch für Wochen für alle', () => {
		expect(ids('2026-12-14T10:00')).toEqual(['minis-woche:2026-12-20']);
	});
});

describe('am Vortag', () => {
	it('je Gottesdienst eine Meldung, nur am Kalendertag davor', () => {
		expect(ids('2026-11-21T08:00')).toEqual([
			'minis-woche:2026-11-22',
			'minis-vortag:g1',
			'minis-vortag:g1b'
		]);
		expect(ids('2026-11-22T08:00')).toEqual([]);
		expect(ids('2026-11-25T23:59')).toEqual(['minis-vortag:g2']);
	});

	it('Text mit Uhrzeit, Titel und Ort', () => {
		const m = liste('2026-11-25T10:00')[0];
		expect(m.text).toBe('Morgen 19:00: Ministrieren · Abendmesse, Pfarrkirche');
		expect(m.zeit).toBe(new Date('2026-11-25T00:00').toISOString());
	});
});

describe('Schalter und Datensparsamkeit', () => {
	it('beide Schalter wirken einzeln', () => {
		expect(ids('2026-11-21T08:00', { wocheVorher: false, vortag: true })).toEqual([
			'minis-vortag:g1',
			'minis-vortag:g1b'
		]);
		expect(ids('2026-11-21T08:00', { wocheVorher: true, vortag: false })).toEqual([
			'minis-woche:2026-11-22'
		]);
		expect(ids('2026-11-21T08:00', { wocheVorher: false, vortag: false })).toEqual([]);
	});

	it('ohne eigene Minis keine Meldung, und nie eine Mini-ID im Text', () => {
		expect(liste('2026-11-21T08:00', an, [])).toEqual([]);
		for (const m of liste('2026-11-21T08:00')) expect(m.text).not.toMatch(/\ba\b|\bx\b/);
	});
});

describe('F3: Vortag für Extra-Dienste und Proben', () => {
	const termine = [
		{ id: 'x1', start: '2026-11-25T14:00', was: 'Extra-Dienst · Begräbnis', ort: 'Pfarrkirche' },
		{ id: 'p1', start: '2026-11-25T18:00', was: 'Probe', ort: 'Sakristei' },
		{ id: 'p2', start: '2026-11-26T18:00', was: 'Mini-Stunde', ort: 'Pfarrheim' }
	];
	it('nur Termine von morgen, eine Meldung je Termin', () => {
		const m = vortagErinnerungen(termine, '2026-11-24T07:00', an);
		expect(m.map((x) => x.id)).toEqual(['minis-vortag-termin:x1', 'minis-vortag-termin:p1']);
		expect(m[0]).toMatchObject({
			art: 'minis',
			pfad: '/minis',
			text: 'Morgen 14:00: Extra-Dienst · Begräbnis, Pfarrkirche'
		});
	});
	it('Schalter „Am Vortag“ aus: nichts', () => {
		expect(vortagErinnerungen(termine, '2026-11-24T07:00', { ...an, vortag: false })).toEqual([]);
	});
});
