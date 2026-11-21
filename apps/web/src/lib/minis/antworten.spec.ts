import { describe, expect, it } from 'vitest';
import { bitteAntworten, familienSatz, offeneAntworten } from './antworten';
import type { ExtraDienst, ExtraTermin, ProbenAntwort } from './extras';

/*
 * „Bitte antworten“ der Familie (Rework P9f2b §0b.3): reine Logik.
 */
const termin = (id: string, start: string, titel = 'Minis-Probe'): ExtraTermin => ({
	id,
	start,
	titel,
	ort: 'Pfarrheim'
});
const extra = (terminId: string, meldungen: ExtraDienst['meldungen']): ExtraDienst => ({
	terminId,
	art: 'begraebnis',
	gesucht: 2,
	meldungen
});

describe('bitteAntworten', () => {
	const proben = [
		{ termin: termin('p-2', '2026-11-29T10:00'), art: 'probe' as const, abgesagt: false },
		{
			termin: termin('p-1', '2026-11-25T16:00', 'Mini-Stunde'),
			art: 'ministunde' as const,
			abgesagt: false
		},
		{ termin: termin('p-weg', '2026-11-26T10:00'), art: 'probe' as const, abgesagt: true }
	];

	it('Proben ohne Antwort je eigenem Kind; beantwortete, abgesagte und fremde nicht', () => {
		const antworten: ProbenAntwort[] = [
			{ terminId: 'p-2', miniId: 'k-a', kommt: false },
			{ terminId: 'p-2', miniId: 'k-fremd', kommt: true }
		];
		const sachen = bitteAntworten({ minis: ['k-a', 'k-b'], proben, antworten, extras: [] });
		expect(sachen.map((s) => s.id)).toEqual(['probe-p-1-k-a', 'probe-p-1-k-b', 'probe-p-2-k-b']);
		expect(sachen[0]).toEqual({
			art: 'probe',
			id: 'probe-p-1-k-a',
			terminId: 'p-1',
			miniId: 'k-a',
			start: '2026-11-25T16:00',
			titel: 'Mini-Stunde',
			ort: 'Pfarrheim',
			probeArt: 'ministunde'
		});
	});

	it('Einteilungen eigener Kinder ohne „Passt“; nicht abgesagt, nicht fremd, nicht nur gemeldet', () => {
		const extras = [
			{
				extra: extra('x-1', [
					{ miniId: 'k-a', bestaetigt: true, eingeteilt: true },
					{ miniId: 'k-fremd', bestaetigt: true, eingeteilt: true }
				]),
				termin: termin('x-1', '2026-11-24T14:00', 'Begräbnis'),
				abgesagt: false
			},
			{
				extra: extra('x-2', [
					{ miniId: 'k-a', bestaetigt: true },
					{ miniId: 'k-b', bestaetigt: false }
				]),
				termin: termin('x-2', '2026-11-23T14:00', 'Hochzeit'),
				abgesagt: false
			},
			{
				extra: extra('x-3', [{ miniId: 'k-a', bestaetigt: true, eingeteilt: true }]),
				termin: termin('x-3', '2026-11-22T14:00', 'Taufe'),
				abgesagt: true
			}
		];
		const sachen = bitteAntworten({ minis: ['k-a', 'k-b'], proben: [], antworten: [], extras });
		expect(sachen).toEqual([
			{
				art: 'einteilung',
				id: 'einteilung-x-1-k-a',
				terminId: 'x-1',
				miniId: 'k-a',
				start: '2026-11-24T14:00',
				titel: 'Begräbnis',
				ort: 'Pfarrheim',
				extraArt: 'begraebnis'
			}
		]);
	});

	it('nach Beginn, dann nach Kind sortiert, Proben und Einteilungen gemischt', () => {
		const sachen = bitteAntworten({
			minis: ['k-b', 'k-a'],
			proben,
			antworten: [],
			extras: [
				{
					extra: extra('x-1', [{ miniId: 'k-b', bestaetigt: true, eingeteilt: true }]),
					termin: termin('x-1', '2026-11-27T14:00', 'Begräbnis'),
					abgesagt: false
				}
			]
		});
		expect(sachen.map((s) => s.id)).toEqual([
			'probe-p-1-k-a',
			'probe-p-1-k-b',
			'einteilung-x-1-k-b',
			'probe-p-2-k-a',
			'probe-p-2-k-b'
		]);
	});

	it('P9f2b §2.2: offene Ferien-Abfrage nach Frist einsortiert, beantwortet zuletzt', () => {
		const ferien = { abfrageId: 'fa1', frist: '2026-11-27', beantwortet: false };
		const sachen = bitteAntworten({ minis: ['k-a'], proben, antworten: [], extras: [], ferien });
		expect(sachen.map((s) => s.id)).toEqual(['probe-p-1-k-a', 'ferien', 'probe-p-2-k-a']);
		expect(sachen[1]).toEqual({
			art: 'ferien',
			id: 'ferien',
			abfrageId: 'fa1',
			start: '2026-11-27',
			beantwortet: false
		});
		expect(offeneAntworten(sachen)).toBe(3);
		// Review W1: beantwortet bleibt sie bis zur Frist (änderbar), zuletzt und ohne zu zählen.
		const fertig = bitteAntworten({
			minis: ['k-a'],
			proben,
			antworten: [],
			extras: [],
			ferien: { ...ferien, beantwortet: true }
		});
		expect(fertig.map((s) => s.id)).toEqual(['probe-p-1-k-a', 'probe-p-2-k-a', 'ferien']);
		expect(fertig.at(-1)).toMatchObject({ art: 'ferien', beantwortet: true });
		expect(offeneAntworten(fertig)).toBe(2);
	});

	it('ohne eigene Minis leer', () => {
		expect(bitteAntworten({ minis: [], proben, antworten: [], extras: [] })).toEqual([]);
	});
});

describe('familienSatz', () => {
	it('Kind mit Abstand und Antworten', () => {
		expect(
			familienSatz({ dran: { namen: ['Jonas'], tage: 2 }, antworten: 2, fuerKind: true })
		).toBe('Jonas ist in 2 Tagen dran · 2 Sachen brauchen eine Antwort');
	});
	it('du-Form, morgen, eine Sache', () => {
		expect(familienSatz({ dran: { tage: 1 }, antworten: 1, fuerKind: false })).toBe(
			'Du bist morgen dran · 1 Sache braucht eine Antwort'
		);
	});
	it('heute ohne Antworten', () => {
		expect(familienSatz({ dran: { tage: 0 }, antworten: 0, fuerKind: false })).toBe(
			'Du bist heute dran'
		);
	});
	it('zwei Kinder: „sind“', () => {
		expect(
			familienSatz({ dran: { namen: ['Jonas', 'Lena'], tage: 5 }, antworten: 0, fuerKind: true })
		).toBe('Jonas und Lena sind in 5 Tagen dran');
	});
	it('Eltern ohne Namen (sollte nicht vorkommen): du-Form statt leerem Namen', () => {
		expect(familienSatz({ dran: { namen: [], tage: 3 }, antworten: 0, fuerKind: true })).toBe(
			'Du bist in 3 Tagen dran'
		);
	});
	it('nur Antworten bzw. nichts', () => {
		expect(familienSatz({ antworten: 2, fuerKind: true })).toBe('2 Sachen brauchen eine Antwort');
		expect(familienSatz({ antworten: 0, fuerKind: true })).toBe('Gerade ist nichts zu tun.');
	});
});
