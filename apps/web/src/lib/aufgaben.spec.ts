import { describe, expect, it } from 'vitest';
import {
	dienstAufgaben,
	infoAufgaben,
	kindAufgaben,
	naechsterDienst,
	naechsterTermin
} from './aufgaben';
import { startKinder } from './demo/verwaltung';
import type { Gottesdienst, Tauschanfrage } from './demo/minis';
import type { GruppenInfo } from './demo/infos';
import type { KalenderTermin } from './demo/termine';
import type { Kind, Vorschlag } from './verwaltung/modell';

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

describe('kindAufgaben', () => {
	const kind = (id: string): Kind => structuredClone(startKinder.find((k) => k.id === id)!);
	const vorschlagAllergie: Vorschlag = {
		id: 'v-allergie',
		aenderung: { bereich: 'allergie', allergen: 'C', hinzufuegen: true },
		vonId: 'p-katrin',
		vonName: 'Katrin',
		datum: '2026-10-10',
		vorher: false
	};
	const vorschlagErlaubnis: Vorschlag = {
		id: 'v-erlaubnis',
		aenderung: { bereich: 'erlaubnis', erlaubnis: 'rad', wert: false },
		vonId: 'p-katrin',
		vonName: 'Katrin',
		datum: '2026-10-10',
		vorher: true
	};

	it('„Daten noch aktuell?“ nur in September/Oktober ohne Bestätigung seit 1.9.', () => {
		const lena = kind('k-lena');
		lena.bestaetigtAm = undefined;
		expect(kindAufgaben([lena], true, '2026-10-18')).toEqual([
			expect.objectContaining({
				id: `daten-aktuell:${lena.id}`,
				text: 'Daten von Lena noch aktuell?',
				pfad: '/mehr/kinder/k-lena',
				mini: 'Lena'
			})
		]);
		expect(kindAufgaben([lena], true, '2026-07-01')).toEqual([]);
	});

	it('kein „Daten aktuell“ mehr nach Bestätigung seit 1.9.', () => {
		const lena = kind('k-lena');
		lena.bestaetigtAm = '2026-09-01';
		expect(kindAufgaben([lena], true, '2026-10-18')).toEqual([]);
	});

	it('Jugendliche/Mitglieder selbst: „Deine Daten noch aktuell?“ statt dritter Person', () => {
		const sophie = kind('k-sophie');
		sophie.bestaetigtAm = undefined;
		expect(kindAufgaben([sophie], false, '2026-10-18')).toEqual([
			expect.objectContaining({
				id: `daten-aktuell:${sophie.id}`,
				text: 'Deine Daten noch aktuell?',
				pfad: '/mehr/kinder/k-sophie',
				mini: 'Sophie'
			})
		]);
	});

	it('zählt offene Vorschläge der Leitung, Mehrzahl ab zwei', () => {
		const lena = kind('k-lena');
		lena.bestaetigtAm = '2026-09-01'; // kein zusätzliches „Daten aktuell?“ in diesem Test.
		lena.vorschlaege = [vorschlagAllergie, vorschlagErlaubnis];
		const a = kindAufgaben([lena], true, '2026-10-18');
		expect(a).toHaveLength(1);
		expect(a[0]).toMatchObject({ text: '2 Vorschläge der Leitung zu bestätigen' });
	});

	it('Einzahl bei einem Vorschlag', () => {
		const lena = kind('k-lena');
		lena.bestaetigtAm = '2026-09-01';
		lena.vorschlaege = [vorschlagErlaubnis];
		expect(kindAufgaben([lena], true, '2026-10-18')[0]).toMatchObject({
			text: '1 Vorschlag der Leitung zu bestätigen'
		});
	});

	it('Eltern bei „nur Zustimmungen“ sehen keine „Daten aktuell“-Aufgabe, aber Erlaubnis-Vorschläge', () => {
		const sophie = kind('k-sophie');
		sophie.sichtbarFuerEltern = 'zustimmungen';
		sophie.bestaetigtAm = undefined;
		sophie.vorschlaege = [vorschlagAllergie, vorschlagErlaubnis];
		const a = kindAufgaben([sophie], true, '2026-10-18');
		expect(a.map((x) => x.text)).toEqual(['1 Vorschlag der Leitung zu bestätigen']);
	});

	it('Jugendliche 14–17 sehen Allergie-Vorschläge selbst, Erlaubnisse sind Sache der Eltern', () => {
		const sophie = kind('k-sophie');
		sophie.bestaetigtAm = '2026-09-01';
		sophie.vorschlaege = [vorschlagAllergie, vorschlagErlaubnis];
		const a = kindAufgaben([sophie], false, '2026-10-18');
		expect(a.map((x) => x.text)).toEqual(['1 Vorschlag der Leitung zu bestätigen']);
	});

	it('ohne gültige Gesundheits-Einwilligung keine Allergie-Vorschläge (Jonas)', () => {
		const jonas = kind('k-jonas');
		jonas.bestaetigtAm = '2026-09-01';
		jonas.vorschlaege = [vorschlagAllergie, vorschlagErlaubnis];
		const a = kindAufgaben([jonas], true, '2026-10-18');
		// Design-Runde D1: ohne Einwilligung steht zusätzlich die Notfallkarte-Aufgabe vorne.
		expect(a.map((x) => x.text)).toEqual([
			'Notfallkarte von Jonas ausfüllen',
			'1 Vorschlag der Leitung zu bestätigen'
		]);
	});

	it('volljähriges Mitglied selbst (Elias): beide Bereiche sichtbar', () => {
		const elias = kind('k-elias');
		elias.bestaetigtAm = '2026-09-01';
		elias.vorschlaege = [vorschlagAllergie, vorschlagErlaubnis];
		const a = kindAufgaben([elias], false, '2026-10-18');
		expect(a.map((x) => x.text)).toEqual(['2 Vorschläge der Leitung zu bestätigen']);
	});

	it('Notfallkarte ohne gültige Gesundheits-Einwilligung: Eltern, dringend, zum Stammblatt', () => {
		const jonas = kind('k-jonas');
		jonas.bestaetigtAm = '2026-09-01';
		expect(kindAufgaben([jonas], true, '2026-10-18')).toEqual([
			{
				id: 'notfallkarte:k-jonas',
				text: 'Notfallkarte von Jonas ausfüllen',
				unter: 'Füchse + Minis',
				pfad: '/mehr/kinder/k-jonas',
				mini: 'Jonas',
				dringend: true
			}
		]);
	});

	it('Notfallkarte: Jugendliche selbst „Deine Notfallkarte ausfüllen“', () => {
		const sophie = kind('k-sophie');
		sophie.bestaetigtAm = '2026-09-01';
		sophie.einwilligung = { ...sophie.einwilligung, gesundheit: undefined };
		expect(kindAufgaben([sophie], false, '2026-10-18').map((a) => a.text)).toEqual([
			'Deine Notfallkarte ausfüllen'
		]);
	});

	it('Notfallkarte: keine Aufgabe bei gültiger Einwilligung, auch nicht bei laufendem Widerruf', () => {
		const lena = kind('k-lena');
		lena.bestaetigtAm = '2026-09-01';
		expect(kindAufgaben([lena], true, '2026-10-18')).toEqual([]);
		lena.einwilligung = {
			...lena.einwilligung,
			gesundheit: { am: '2026-09-01', widerrufenAm: '2026-10-15', wirksamAb: '2026-10-29' }
		};
		expect(kindAufgaben([lena], true, '2026-10-18')).toEqual([]);
		// Nach dem Wirksamwerden des Widerrufs fehlt die Einwilligung wieder.
		expect(kindAufgaben([lena], true, '2026-10-29').map((a) => a.text)).toContain(
			'Notfallkarte von Lena ausfüllen'
		);
	});

	it('Notfallkarte: keine Aufgabe ohne `rechte.daten` (Eltern bei „nur Zustimmungen“)', () => {
		const sophie = kind('k-sophie');
		sophie.sichtbarFuerEltern = 'zustimmungen';
		sophie.bestaetigtAm = '2026-09-01';
		sophie.einwilligung = { ...sophie.einwilligung, gesundheit: undefined };
		expect(kindAufgaben([sophie], true, '2026-10-18')).toEqual([]);
	});

	it('Notfallkarte steht ganz vorne, auch vor den Aufgaben früherer Kinder', () => {
		const lena = kind('k-lena');
		lena.bestaetigtAm = undefined;
		const jonas = kind('k-jonas');
		jonas.bestaetigtAm = undefined;
		expect(kindAufgaben([lena, jonas], true, '2026-10-18').map((a) => a.text)).toEqual([
			'Notfallkarte von Jonas ausfüllen',
			'Daten von Lena noch aktuell?',
			'Daten von Jonas noch aktuell?'
		]);
	});

	it('ohne Aufgaben: leeres Array', () => {
		const lena = kind('k-lena');
		lena.bestaetigtAm = '2026-09-01';
		expect(kindAufgaben([lena], true, '2026-10-18')).toEqual([]);
	});
});
