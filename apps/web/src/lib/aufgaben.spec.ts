import { describe, expect, it } from 'vitest';
import { dienstAufgaben, infoAufgaben, naechsterDienst, naechsterTermin } from './aufgaben';
import type { Gottesdienst, Tauschanfrage } from './demo/minis';
import type { GruppenInfo } from './demo/infos';
import type { KalenderTermin } from './demo/termine';

const plan: Gottesdienst[] = [
	{
		id: 'g-alt',
		start: '2026-10-11T09:30',
		titel: 'Vorbei',
		dienste: [{ rolle: 'Kreuz', mini: 'Jonas' }]
	},
	{
		id: 'g-a',
		start: '2026-10-18T09:30',
		titel: 'Sonntag A',
		dienste: [
			{ rolle: 'Leuchter', mini: 'Jonas' },
			{ rolle: 'Kreuz', mini: 'Mia' }
		]
	},
	{
		id: 'g-b',
		start: '2026-10-25T09:30',
		titel: 'Sonntag B',
		dienste: [{ rolle: 'Schiffchen', mini: 'Jonas' }]
	},
	{
		id: 'g-weit',
		start: '2026-11-15T09:30',
		titel: 'Später',
		dienste: [{ rolle: 'Leuchter', mini: 'Jonas' }]
	}
];
const heute = '2026-10-16';

describe('Aufgaben auf der Startseite', () => {
	it('fragt nach offenen Diensten der nächsten 14 Tage', () => {
		const a = dienstAufgaben(plan, ['Jonas'], [], [], heute);
		expect(a.map((x) => x.id)).toEqual([
			'dienst:g-a:Leuchter:Jonas',
			'dienst:g-b:Schiffchen:Jonas'
		]);
		expect(a[0]).toMatchObject({ text: 'Mini-Dienst bestätigen', pfad: '/minis' });
		expect(a[0].unter).toContain('Leuchter');
	});

	it('lässt zugesagte und zum Tausch angefragte Dienste weg', () => {
		const tausch: Tauschanfrage[] = [
			{ id: 'tb', gottesdienstId: 'g-b', rolle: 'Schiffchen', von: 'Jonas' }
		];
		expect(dienstAufgaben(plan, ['Jonas'], ['g-a:Leuchter:Jonas'], tausch, heute)).toEqual([]);
	});

	it('hat ohne eigene Minis nichts zu tun', () => {
		expect(dienstAufgaben(plan, [], [], [], heute)).toEqual([]);
	});

	it('meldet ungelesene Infos der eigenen Gruppen', () => {
		const infos: GruppenInfo[] = [
			{
				id: 'i-1',
				gruppe: 'fuechse',
				betreff: 'Laternen',
				text: '…',
				von: 'M',
				zeit: '2026-10-12T18:00:00'
			},
			{
				id: 'i-2',
				gruppe: 'wichtel',
				betreff: 'Andere',
				text: '…',
				von: 'M',
				zeit: '2026-10-12T18:00:00'
			}
		];
		const a = infoAufgaben(infos, ['fuechse'], []);
		expect(a).toEqual([
			expect.objectContaining({
				id: 'info:i-1',
				text: 'Neue Info der Füchse lesen',
				unter: 'Laternen',
				pfad: '/mehr/infos#i-1'
			})
		]);
		expect(infoAufgaben(infos, ['fuechse'], ['i-1'])).toEqual([]);
	});

	it('findet den nächsten Termin ab heute', () => {
		const termine = [
			{ id: 'b', start: '2026-10-20T16:00' },
			{ id: 'alt', start: '2026-10-10T16:00' },
			{ id: 'a', start: '2026-10-16T16:00' }
		] as KalenderTermin[];
		expect(naechsterTermin(termine, heute)?.id).toBe('a');
		expect(naechsterTermin([], heute)).toBeUndefined();
	});

	it('findet den nächsten eigenen Dienst', () => {
		expect(naechsterDienst(plan, 'Jonas', heute)).toMatchObject({
			gottesdienst: { id: 'g-a' },
			rolle: 'Leuchter'
		});
		expect(naechsterDienst(plan, 'Niemand', heute)).toBeUndefined();
	});
});
