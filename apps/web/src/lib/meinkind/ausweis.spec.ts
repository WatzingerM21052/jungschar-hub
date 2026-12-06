import { describe, expect, it } from 'vitest';
import type { KalenderTermin } from '#lib/demo/termine.ts';
import type { MeinKindRechte } from '#lib/verwaltung/einwilligung.ts';
import type { Kind } from '#lib/verwaltung/modell.ts';
import {
	ausweisSzene,
	dabeiSeitVon,
	naechsteTermine,
	offeneStempel,
	passPlaetze,
	seitAngaben,
	stempelFuer
} from './ausweis.ts';

const ALLE: MeinKindRechte = {
	daten: true,
	erlaubnisse: true,
	einwilligungen: true
} as MeinKindRechte;
const KEINE: MeinKindRechte = {
	daten: false,
	erlaubnisse: false,
	einwilligungen: false
} as MeinKindRechte;
const datum = (t: string) => t;

function kind(teil: Partial<Kind> = {}, einwilligung: Partial<Kind['einwilligung']> = {}): Kind {
	return {
		id: 'k-x',
		vorname: 'Lena',
		nachname: 'Muster',
		gruppen: ['fuechse'],
		status: 'aktiv',
		erlaubnisse: {},
		abholung: [],
		notfall: { kontakte: [], allergene: [] },
		vorschlaege: [],
		eltern: ['k-eltern'],
		bestaetigtAm: '2026-11-01',
		einwilligung: {
			datenschutz: '2026-09-01',
			gesundheit: { am: '2026-09-01' },
			...einwilligung
		},
		...teil
	} as unknown as Kind;
}

describe('Ausweis: Stempel', () => {
	it('alles erledigt: drei grüne Stempel in fester Reihenfolge', () => {
		const s = stempelFuer(kind(), ALLE, '2026-12-06', datum)!;
		expect(s.map((x) => [x.id, x.status])).toEqual([
			['stammblatt', 'da'],
			['notfall', 'da'],
			['einwilligungen', 'da']
		]);
		expect(offeneStempel(s)).toBe(0);
	});

	it('Notfallkarte fehlt: roter Stempel mit Aufforderung und Anker zum Abschnitt', () => {
		const s = stempelFuer(kind({}, { gesundheit: undefined }), ALLE, '2026-12-06', datum)!;
		expect(s[1]).toMatchObject({
			status: 'dringend',
			text: 'Notfallkarte ausfüllen',
			anker: 'notfall'
		});
		expect(offeneStempel(s)).toBe(1);
	});

	it('Datenschutzinfo nicht bestätigt: Einwilligungen offen', () => {
		const s = stempelFuer(kind({}, { datenschutz: undefined }), ALLE, '2026-12-06', datum)!;
		expect(s[2]).toMatchObject({ status: 'offen', text: 'Datenschutzinfo bestätigen' });
	});

	it('Widerruf der Notfallkarte läuft noch: Notfallkarte gilt, Einwilligungen zeigen das Datum', () => {
		const s = stempelFuer(
			kind(
				{},
				{ gesundheit: { am: '2026-09-01', widerrufenAm: '2026-12-01', wirksamAb: '2026-12-20' } }
			),
			ALLE,
			'2026-12-06',
			datum
		)!;
		expect(s[1].status).toBe('da');
		expect(s[2]).toMatchObject({ status: 'offen', text: 'Widerruf läuft bis 2026-12-20' });
	});

	it('ohne jedes Recht (volljährig mit eigenem Konto): keine Stempel', () => {
		expect(stempelFuer(kind(), KEINE, '2026-12-06', datum)).toBeNull();
		expect(offeneStempel(null)).toBe(0);
	});
});

describe('Ausweis: Pass-Plätze', () => {
	const n = (k: number) => Array.from({ length: k }, (_, i) => i);
	it.each([
		[0, 0, 0, 5],
		[3, 3, 0, 2],
		[5, 5, 0, 0],
		[6, 4, 2, 0],
		[8, 4, 4, 0],
		[1000, 4, 996, 0]
	])('%i Abzeichen: %i sichtbar, +%i, %i frei', (anzahl, sichtbar, mehr, frei) => {
		const p = passPlaetze(n(anzahl));
		expect(p.sichtbar).toHaveLength(sichtbar);
		expect(p.mehr).toBe(mehr);
		expect(p.frei).toBe(frei);
		// Immer genau fünf Plätze.
		expect(p.sichtbar.length + (p.mehr ? 1 : 0) + p.frei).toBe(5);
	});
});

describe('Ausweis: Termine und Szene', () => {
	const t = (id: string, start: string) => ({ id, start, titel: id }) as KalenderTermin;
	it('nächste zwei ab heute, sortiert, Vergangenes fällt weg', () => {
		const liste = [
			t('c', '2026-12-20T16:00'),
			t('alt', '2026-12-01T16:00'),
			t('a', '2026-12-06T09:30'),
			t('b', '2026-12-11T16:00')
		];
		expect(naechsteTermine(liste, '2026-12-06').map((x) => x.id)).toEqual(['a', 'b']);
		expect(naechsteTermine([], '2026-12-06')).toEqual([]);
	});

	it('Minis bei der Kirche, sonst Wald', () => {
		expect(ausweisSzene(['fuechse', 'minis'])).toBe('kirche');
		expect(ausweisSzene(['fuechse'])).toBe('wald');
		expect(ausweisSzene([])).toBe('wald');
	});
});

describe('Ausweis: Dabei seit', () => {
	it('eingetragen vor erstem Abzeichen vor Jahresbeginn', () => {
		expect(dabeiSeitVon('2025-09-20', ['2024-01-01'], '2026-12-06')).toBe('2025-09-20');
		expect(dabeiSeitVon(undefined, ['2026-10-03', '2026-02-01'], '2026-12-06')).toBe('2026-02-01');
		expect(dabeiSeitVon(undefined, [], '2026-12-06')).toBe('2026-09-01');
		expect(dabeiSeitVon(undefined, [], '2027-03-01')).toBe('2026-09-01');
	});
});

describe('Ausweis: Jungschar seit und Minis seit getrennt', () => {
	it('Gruppe und Minis: beide Daten', () => {
		expect(
			seitAngaben(['fuechse', 'minis'], '2026-09-26', '2026-04-12T08:00', [], '2026-12-06')
		).toEqual({ jungschar: '2026-09-26', minis: '2026-04-12' });
	});
	it('nur Gruppe: nur Jungschar', () => {
		expect(seitAngaben(['fuechse'], '2025-09-20', undefined, [], '2026-12-06')).toEqual({
			jungschar: '2025-09-20',
			minis: undefined
		});
	});
	it('nur Minis: nur Minis, Rückfall Start des Jungscharjahrs', () => {
		expect(seitAngaben(['minis'], undefined, undefined, [], '2026-12-06')).toEqual({
			jungschar: undefined,
			minis: '2026-09-01'
		});
	});
	it('ohne Gruppe: Jungschar mit Rückfall', () => {
		expect(seitAngaben([], undefined, undefined, ['2026-02-01'], '2026-12-06')).toEqual({
			jungschar: '2026-02-01',
			minis: undefined
		});
	});
});
