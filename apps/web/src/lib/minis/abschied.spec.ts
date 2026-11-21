import { describe, expect, it } from 'vitest';
import type { Dienstwoche, Gottesdienst, Vertretung } from './dienstwochen';
import type { ExtraDienst, ExtraTermin } from './extras';
import {
	abschiedFehler,
	abschiedFolgen,
	abschiedFolgenText,
	abschiedsZeitraeume,
	abschiedTitel,
	dankZeitraum,
	istAusgeschieden,
	monatJahr,
	tagMonat
} from './abschied';

const woche = (
	id: string,
	beginn: string,
	minis: string[],
	veroeffentlicht = true
): Dienstwoche => ({
	id,
	beginn,
	minis,
	veroeffentlicht
});
const wochen = [
	woche('dw-1', '2026-02-22', ['k-elias', 'k-mia']),
	woche('dw-2', '2026-03-01', ['k-elias', 'k-mia']),
	woche('dw-3', '2026-03-08', ['k-mia']),
	woche('dw-4', '2026-03-15', ['k-elias']),
	woche('dw-5', '2026-03-22', ['k-elias'], false) // Entwurf zählt nicht
];
const gottesdienste: Gottesdienst[] = [
	{ id: 'g-1', start: '2026-02-22T09:30', titel: 'Sonntagsmesse' },
	{ id: 'g-2', start: '2026-03-01T09:30', titel: 'Sonntagsmesse' },
	{ id: 'g-3', start: '2026-03-08T09:30', titel: 'Sonntagsmesse' },
	{ id: 'g-4', start: '2026-03-15T09:30', titel: 'Sonntagsmesse' }
];
const vertretungen: Vertretung[] = [
	{ id: 'v-1', dienstwocheId: 'dw-2', gottesdienstId: 'g-2', von: 'k-elias', bestaetigt: false },
	{
		id: 'v-2',
		dienstwocheId: 'dw-3',
		gottesdienstId: 'g-3',
		von: 'k-mia',
		uebernimmt: 'k-elias',
		bestaetigt: false
	},
	{
		id: 'v-3',
		dienstwocheId: 'dw-3',
		gottesdienstId: 'g-3',
		von: 'k-mia',
		uebernimmt: 'k-elias',
		bestaetigt: true
	},
	{
		id: 'v-4',
		dienstwocheId: 'dw-1',
		gottesdienstId: 'g-1',
		von: 'k-mia',
		uebernimmt: 'k-elias',
		bestaetigt: true
	},
	// bestätigte Abmeldung mit Ersatz: bleibt, sonst verlöre Mia ihre Einteilung
	{
		id: 'v-5',
		dienstwocheId: 'dw-2',
		gottesdienstId: 'g-2',
		von: 'k-elias',
		uebernimmt: 'k-mia',
		bestaetigt: true
	}
];
const extraTermine: ExtraTermin[] = [
	{ id: 'x-1', start: '2026-03-05T17:00', titel: 'Ratschen', ort: 'Kirche' },
	{ id: 'x-2', start: '2026-03-06T17:00', titel: 'Begräbnis', ort: 'Friedhof' },
	{ id: 'x-3', start: '2026-02-20T17:00', titel: 'Hochzeit', ort: 'Kirche' }
];
const extras: ExtraDienst[] = [
	{
		terminId: 'x-1',
		art: 'sonstiges',
		gesucht: 4,
		meldungen: [{ miniId: 'k-elias', bestaetigt: false }]
	},
	{
		terminId: 'x-2',
		art: 'begraebnis',
		gesucht: 2,
		meldungen: [{ miniId: 'k-elias', bestaetigt: true }]
	},
	{
		terminId: 'x-3',
		art: 'hochzeit',
		gesucht: 2,
		meldungen: [{ miniId: 'k-elias', bestaetigt: false }]
	}
];

describe('Abschied (P9f2b §3)', () => {
	it('ausgeschieden erst ab dem Tag', () => {
		const m = { ausgeschieden: { am: '2026-03-01', gemeldetVon: 'familie' as const } };
		expect(istAusgeschieden(m, '2026-02-28')).toBe(false);
		expect(istAusgeschieden(m, '2026-03-01')).toBe(true);
		expect(istAusgeschieden({}, '2026-03-01')).toBe(false);
		expect(istAusgeschieden(undefined, '2026-03-01')).toBe(false);
	});
	it('Eingabe: Datum nicht in der Vergangenheit, Grund höchstens 200 Zeichen', () => {
		expect(abschiedFehler({ ab: '' }, '2026-02-20')).toBe('Bitte ein Datum wählen.');
		expect(abschiedFehler({ ab: '2026-02-19' }, '2026-02-20')).toBe(
			'Das Datum darf nicht in der Vergangenheit liegen.'
		);
		expect(abschiedFehler({ ab: '2026-02-20', grund: 'x'.repeat(201) }, '2026-02-20')).toBe(
			'Höchstens 200 Zeichen.'
		);
		expect(abschiedFehler({ ab: '2026-02-20', grund: 'x'.repeat(200) }, '2026-02-20')).toBeNull();
	});
	it('Folgen ab dem 1. März', () => {
		const f = abschiedFolgen({
			miniId: 'k-elias',
			ab: '2026-03-01',
			wochen,
			gottesdienste,
			vertretungen,
			extras,
			extraTermine
		});
		expect(f.wochen).toEqual(['dw-2', 'dw-4']); // nicht dw-1 (davor), nicht dw-5 (Entwurf)
		expect(f.abmeldungen).toEqual(['v-1']); // nicht v-5 (bestätigt)
		expect(f.uebernahmen).toEqual(['v-2', 'v-3']); // nicht v-4 (vor dem 1. März)
		expect(f.extrasOffen).toEqual(['x-1']); // nicht x-3 (davor)
		expect(f.extrasFix).toEqual(['x-2']);
	});
	it('Folgen-Text ohne Geschlecht, Einzahl und Mehrzahl', () => {
		const leer = { wochen: [], abmeldungen: [], uebernahmen: [], extrasOffen: [], extrasFix: [] };
		expect(abschiedFolgenText('Elias', { ...leer, wochen: ['a', 'b'], extrasOffen: ['x'] })).toBe(
			'Elias ist noch in 2 Dienstwochen eingeteilt und wird dort herausgenommen. Offene Meldungen für Extra-Dienste fallen weg.'
		);
		expect(abschiedFolgenText('Elias', { ...leer, wochen: ['a'] })).toBe(
			'Elias ist noch in 1 Dienstwoche eingeteilt und wird dort herausgenommen.'
		);
		expect(abschiedFolgenText('Elias', leer)).toBe(
			'Elias ist in keiner Dienstwoche mehr eingeteilt.'
		);
		expect(
			abschiedFolgenText('Elias', { ...leer, uebernahmen: ['v'], extrasFix: ['x', 'y'] })
		).toBe(
			'Elias ist in keiner Dienstwoche mehr eingeteilt. 1 übernommene Vertretung ist wieder offen. Für 2 bestätigte Extra-Dienste wird Ersatz gesucht.'
		);
		expect(
			abschiedFolgenText('Elias', { ...leer, uebernahmen: ['v', 'w'], extrasFix: ['x'] })
		).toBe(
			'Elias ist in keiner Dienstwoche mehr eingeteilt. 2 übernommene Vertretungen sind wieder offen. Für 1 bestätigten Extra-Dienst wird Ersatz gesucht.'
		);
	});
	it('Titel in „Bitte erledigen“', () => {
		expect(abschiedTitel('Elias', '2026-03-01', false)).toBe('Elias hört auf (ab 1. März)');
		expect(abschiedTitel('Elias', '2026-01-06', true)).toBe(
			'Nachfragen · Elias hört auf (ab 6. Jänner)'
		);
	});
	it('Zeiträume ab dem Abschied sperren neue Pläne', () => {
		expect(
			abschiedsZeitraeume({
				'k-elias': { ausgeschieden: { am: '2026-03-01', gemeldetVon: 'leitung' } },
				'k-mia': { obermini: true }
			})
		).toEqual([{ miniId: 'k-elias', von: '2026-03-01', bis: '9999-12-31' }]);
	});
	it('Dank-Zeitraum: erster Dienst bis Monat vor dem Abschiedstag', () => {
		expect(monatJahr('2022-09-18')).toBe('September 2022');
		expect(dankZeitraum({ erster: '2022-09-18', ab: '2026-03-01' })).toBe(
			'September 2022 – Februar 2026'
		);
		expect(dankZeitraum({ erster: '2026-02-01', ab: '2026-02-20' })).toBe('Februar 2026');
		expect(dankZeitraum({ ab: '2026-03-01' })).toBe('Februar 2026');
	});
	it('Tag und Monat lang', () => {
		expect(tagMonat('2026-03-01')).toBe('1. März');
		expect(tagMonat('2026-01-06')).toBe('6. Jänner');
	});
});
