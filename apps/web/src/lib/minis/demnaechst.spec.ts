import { describe, expect, it } from 'vitest';
import { demnaechst, gruppenTitel } from './demnaechst';

const w = (id: string, beginn: string, minis: string[], alle = false) => ({
	id,
	beginn,
	minis,
	veroeffentlicht: true,
	...(alle ? { alle } : {})
});
const basis = {
	heute: '2026-11-20',
	wochen: [
		w('dw-a', '2026-11-15', ['a', 'b']),
		w('dw-b', '2026-11-22', ['a', 'b', 'c', 'd', 'e', 'f']),
		w('dw-c', '2026-11-29', [], true)
	],
	gottesdienste: [
		{ id: 'g-0', start: '2026-11-19T09:30', titel: 'Gestern', ort: 'Pfarrkirche' },
		{ id: 'g-1', start: '2026-11-22T09:30', titel: 'Christkönig', ort: 'Pfarrkirche' },
		{ id: 'g-2', start: '2026-11-29T09:30', titel: '1. Advent', ort: 'Pfarrkirche' },
		{ id: 'g-9', start: '2026-12-20T09:30', titel: 'Zu weit', ort: 'Pfarrkirche' }
	],
	vertretungen: [],
	teams: new Map([['dw-b', 1]]),
	extras: [
		{
			extra: { terminId: 'x-1', art: 'begraebnis' as const, gesucht: 2, meldungen: [] },
			termin: { id: 'x-1', start: '2026-11-23T14:00', titel: 'Begräbnis', ort: 'Friedhof' },
			abgesagt: false
		},
		{
			extra: {
				terminId: 'x-2',
				art: 'hochzeit' as const,
				gesucht: 2,
				meldungen: [
					{ miniId: 'a', bestaetigt: true },
					{ miniId: 'b', bestaetigt: true }
				]
			},
			termin: { id: 'x-2', start: '2026-11-30T11:00', titel: 'Hochzeit', ort: 'Kirche' },
			abgesagt: true
		}
	],
	proben: [
		{
			termin: { id: 'p-1', start: '2026-11-29T10:00', titel: 'Minis-Probe', ort: 'Pfarrsaal' },
			art: 'probe' as const,
			abgesagt: false,
			kommen: 2
		}
	]
};

describe('Demnächst (P9f2b §0b.2)', () => {
	it('drei Wochen ab heute, nach Dienstwoche gruppiert, nach Beginn sortiert', () => {
		const g = demnaechst(basis);
		expect(g.map((x) => x.titel)).toEqual([
			'Woche 22.–28. Nov · Team 1',
			'Woche 29. Nov–5. Dez · für alle'
		]);
		expect(g[0].eintraege.map((e) => e.id)).toEqual(['g-1', 'x-1']);
		expect(g[1].eintraege.map((e) => e.id)).toEqual(['g-2', 'p-1', 'x-2']);
	});
	it('Stand je Art', () => {
		const [a, b] = demnaechst(basis);
		expect(a.eintraege[0]).toMatchObject({
			art: 'gottesdienst',
			icon: 'church',
			stand: '6 Minis',
			ton: 'gut'
		});
		expect(a.eintraege[1]).toMatchObject({
			art: 'extra',
			icon: 'flame',
			stand: '0 von 2',
			ton: 'gesucht'
		});
		expect(b.eintraege[0]).toMatchObject({ stand: 'alle', ton: 'alle' });
		expect(b.eintraege[1]).toMatchObject({
			art: 'probe',
			icon: 'users',
			stand: '2 kommen',
			ton: 'gut'
		});
		expect(b.eintraege[2]).toMatchObject({ stand: 'abgesagt', ton: 'abgesagt', abgesagt: true });
	});
	it('Probe ohne Zusage: neutral statt grünem Haken', () => {
		const leer = { ...basis, proben: basis.proben.map((p) => ({ ...p, kommen: 0 })) };
		const staende = demnaechst(leer).flatMap((g) => g.eintraege.filter((e) => e.art === 'probe'));
		expect(staende[0]).toMatchObject({ stand: 'noch niemand', ton: 'alle' });
	});
	it('zu wenige Minis als Hinweis; Woche ohne Termine fehlt', () => {
		const wenig = {
			...basis,
			wochen: [w('dw-b', '2026-11-22', ['a', 'b'])],
			extras: [],
			proben: []
		};
		expect(demnaechst(wenig)[0].eintraege[0]).toMatchObject({
			stand: 'nur 2 Minis',
			ton: 'gesucht'
		});
		expect(demnaechst({ ...basis, gottesdienste: [], extras: [], proben: [] })).toEqual([]);
	});
	it('Titel ohne Team, über den Monat', () => {
		expect(gruppenTitel('2026-11-29')).toBe('Woche 29. Nov–5. Dez');
		expect(gruppenTitel('2026-11-22', 3)).toBe('Woche 22.–28. Nov · Team 3');
	});
	// Ergänzt: eine Mini-Stunde mit einem, Gruppe ohne veröffentlichte Woche, Jahreswechsel.
	it('„1 kommt“, ohne Woche nur der Zeitraum, über den Jahreswechsel', () => {
		const g = demnaechst({
			...basis,
			heute: '2026-12-26',
			wochen: [],
			gottesdienste: [],
			extras: [],
			proben: [
				{
					termin: { id: 'p-2', start: '2026-12-29T16:00', titel: 'Mini-Stunde', ort: 'Pfarrsaal' },
					art: 'ministunde' as const,
					abgesagt: false,
					kommen: 1
				}
			]
		});
		expect(g).toHaveLength(1);
		expect(g[0].titel).toBe('Woche 27. Dez–2. Jän');
		expect(g[0].eintraege[0]).toMatchObject({ icon: 'smile', stand: '1 kommt', ton: 'gut' });
	});

	// Review K1: Extra-Dienste und Proben immer alle kommenden; nach dem Fenster in „Später“.
	it('Extra und Probe nach drei Wochen stehen in „Später“, Gottesdienste nicht', () => {
		const g = demnaechst({
			...basis,
			extras: [
				...basis.extras,
				{
					extra: { terminId: 'x-9', art: 'hochzeit' as const, gesucht: 2, meldungen: [] },
					termin: { id: 'x-9', start: '2026-12-20T14:00', titel: 'Hochzeit', ort: 'Kirche' },
					abgesagt: false
				},
				{
					extra: { terminId: 'x-8', art: 'begraebnis' as const, gesucht: 2, meldungen: [] },
					termin: { id: 'x-8', start: '2027-01-08T10:00', titel: 'Begräbnis', ort: 'Friedhof' },
					abgesagt: true
				}
			],
			proben: [
				...basis.proben,
				{
					termin: { id: 'p-9', start: '2026-12-19T10:00', titel: 'Minis-Probe', ort: 'Pfarrsaal' },
					art: 'probe' as const,
					abgesagt: false,
					kommen: 0
				}
			]
		});
		const spaeter = g.at(-1)!;
		expect(spaeter).toMatchObject({ titel: 'Später', spaeter: true });
		expect(spaeter.eintraege.map((e) => e.id)).toEqual(['p-9', 'x-9', 'x-8']);
		expect(spaeter.eintraege[2]).toMatchObject({ stand: 'abgesagt', abgesagt: true });
		// Der Gottesdienst „Zu weit“ (20. Dez.) bleibt draußen; davor nichts in „Später“.
		expect(g.flatMap((x) => x.eintraege).some((e) => e.id === 'g-9')).toBe(false);
		expect(g.slice(0, -1).every((x) => !x.spaeter)).toBe(true);
		// Vergangenes kommt nicht.
		const alt = demnaechst({ ...basis, heute: '2027-02-01' });
		expect(alt).toEqual([]);
	});

	// Review S1: offene Abmeldung ohne bestätigte Vertretung zeigt, wie viele fehlen.
	it('offene Abmeldungen: „1 fehlt“ bzw. „2 fehlen“ (fehlt)', () => {
		const v = (id: string, von: string, extra = {}) => ({
			id,
			dienstwocheId: 'dw-b',
			gottesdienstId: 'g-1',
			von,
			bestaetigt: false,
			...extra
		});
		const nur = (vertretungen: ReturnType<typeof v>[]) =>
			demnaechst({ ...basis, vertretungen, extras: [], proben: [] })[0].eintraege[0];
		expect(nur([v('v1', 'a')])).toMatchObject({ stand: '1 fehlt', ton: 'fehlt' });
		expect(nur([v('v1', 'a'), v('v2', 'b', { uebernimmt: 'z' })])).toMatchObject({
			stand: '2 fehlen',
			ton: 'fehlt'
		});
		// Bestätigt mit Ersatz: niemand fehlt.
		expect(nur([v('v1', 'a', { uebernimmt: 'z', bestaetigt: true })])).toMatchObject({
			stand: '6 Minis',
			ton: 'gut'
		});
	});
});
