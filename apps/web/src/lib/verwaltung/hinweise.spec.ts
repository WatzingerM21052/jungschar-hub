import { describe, expect, it } from 'vitest';
import type { Kind } from './modell';
import {
	achtzehnterGeburtstag,
	seitDreiMonatenOhneGruppe,
	volljaehrigFuerEltern,
	volljaehrigOhneKonto
} from './hinweise';

const basisKind = (teil: Partial<Kind> = {}): Kind => ({
	id: 'k-test',
	vorname: 'Test',
	nachname: 'Kind',
	gruppen: [],
	status: 'aktiv',
	erlaubnisse: {},
	abholung: [],
	notfall: { kontakte: [], allergene: [] },
	vorschlaege: [],
	eltern: [],
	einwilligung: {},
	...teil
});

describe('seitDreiMonatenOhneGruppe (Paket 5b Task 4)', () => {
	it('am Tag davor noch nein, am Tag selbst ja', () => {
		const kind = basisKind({ ohneGruppeSeit: '2026-06-15' });
		expect(seitDreiMonatenOhneGruppe(kind, '2026-09-14')).toBe(false);
		expect(seitDreiMonatenOhneGruppe(kind, '2026-09-15')).toBe(true);
	});

	it('ein gesperrtes Kind gilt nie als „ohne Gruppe“ im Sinn des Hinweises', () => {
		const kind = basisKind({ status: 'gesperrt', ohneGruppeSeit: '2026-06-15' });
		expect(seitDreiMonatenOhneGruppe(kind, '2026-12-01')).toBe(false);
	});

	it('ohne ohneGruppeSeit nein, auch ohne Gruppe', () => {
		const kind = basisKind({ gruppen: [] });
		expect(seitDreiMonatenOhneGruppe(kind, '2026-12-01')).toBe(false);
	});

	it('hat das Kind eine Gruppe, nein, auch mit altem ohneGruppeSeit', () => {
		const kind = basisKind({ gruppen: ['fuechse'], ohneGruppeSeit: '2026-06-15' });
		expect(seitDreiMonatenOhneGruppe(kind, '2026-12-01')).toBe(false);
	});
});

describe('volljaehrigOhneKonto (Paket 5b Task 4)', () => {
	it('an der Grenze: 18. Geburtstag + 3 Monate', () => {
		const kind = basisKind({ geburtsdatum: '2008-03-10' });
		expect(volljaehrigOhneKonto(kind, '2026-06-09')).toBe(false);
		expect(volljaehrigOhneKonto(kind, '2026-06-10')).toBe(true);
	});

	it('Geburtstag am 29.02. gilt als 28.02.', () => {
		const kind = basisKind({ geburtsdatum: '2008-02-29' });
		// 18. „Geburtstag“ am 28.02.2026, +3 Monate = 28.05.2026.
		expect(volljaehrigOhneKonto(kind, '2026-05-27')).toBe(false);
		expect(volljaehrigOhneKonto(kind, '2026-05-28')).toBe(true);
	});

	it('mit eigenem Konto (selbst) nie', () => {
		const kind = basisKind({ geburtsdatum: '2000-01-01', selbst: 'k-konto' });
		expect(volljaehrigOhneKonto(kind, '2026-12-01')).toBe(false);
	});

	it('ohne Geburtsdatum nie', () => {
		const kind = basisKind();
		expect(volljaehrigOhneKonto(kind, '2026-12-01')).toBe(false);
	});

	it('gesperrt nie', () => {
		const kind = basisKind({ geburtsdatum: '2000-01-01', status: 'gesperrt' });
		expect(volljaehrigOhneKonto(kind, '2026-12-01')).toBe(false);
	});
});

describe('volljaehrigFuerEltern (Paket 5b Task 4)', () => {
	it('gilt sofort ab dem 18. Geburtstag, nicht erst nach 3 Monaten', () => {
		const kind = basisKind({ geburtsdatum: '2008-03-10' });
		expect(volljaehrigFuerEltern(kind, '2026-03-09')).toBe(false);
		expect(volljaehrigFuerEltern(kind, '2026-03-10')).toBe(true);
	});

	it('Geburtstag am 29.02. gilt als 28.02.', () => {
		const kind = basisKind({ geburtsdatum: '2008-02-29' });
		expect(volljaehrigFuerEltern(kind, '2026-02-27')).toBe(false);
		expect(volljaehrigFuerEltern(kind, '2026-02-28')).toBe(true);
	});

	it('mit eigenem Konto (selbst) nie', () => {
		const kind = basisKind({ geburtsdatum: '2000-01-01', selbst: 'k-konto' });
		expect(volljaehrigFuerEltern(kind, '2026-12-01')).toBe(false);
	});

	it('ohne Geburtsdatum oder gesperrt nie', () => {
		expect(volljaehrigFuerEltern(basisKind(), '2026-12-01')).toBe(false);
		expect(
			volljaehrigFuerEltern(
				basisKind({ geburtsdatum: '2000-01-01', status: 'gesperrt' }),
				'2026-12-01'
			)
		).toBe(false);
	});
});

describe('achtzehnterGeburtstag (Paket 5b Task 7, Datum im Hinweis)', () => {
	it('Geburtsjahr + 18, der 29.02. gilt als 28.02.', () => {
		expect(achtzehnterGeburtstag('2008-03-10')).toBe('2026-03-10');
		expect(achtzehnterGeburtstag('2008-02-29')).toBe('2026-02-28');
	});
});
