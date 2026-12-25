import { describe, expect, it } from 'vitest';
import {
	abTag,
	jeTag,
	monatsRaster,
	monatVon,
	nachTag,
	punkteFuer,
	tagName,
	tagSchluessel
} from './kalender';
import type { KalenderTermin } from './demo/termine';

const t = (id: string, start: string): KalenderTermin => ({
	id,
	start,
	titel: id,
	ort: 'x',
	gruppe: 'pfarre'
});

describe('monatsRaster', () => {
	it('beginnt am Montag und zeigt ganze Wochen', () => {
		const raster = monatsRaster(2026, 9); // Oktober 2026
		expect(raster[0][0].getDay()).toBe(1);
		expect(tagSchluessel(raster[0][0])).toBe('2026-09-28');
		expect(raster.every((w) => w.length === 7)).toBe(true);
		expect(tagSchluessel(raster.at(-1)!.at(-1)!)).toBe('2026-11-01');
	});

	it('kommt mit einem Monat aus, der am Montag beginnt', () => {
		const raster = monatsRaster(2027, 1); // Februar 2027 beginnt am Montag
		expect(tagSchluessel(raster[0][0])).toBe('2027-02-01');
		expect(raster).toHaveLength(4);
	});
});

describe('nachTag', () => {
	it('gruppiert und sortiert', () => {
		const gruppen = nachTag([
			t('b', '2026-10-16T17:30'),
			t('c', '2026-10-18T09:30'),
			t('a', '2026-10-16T16:00')
		]);
		expect(gruppen.map((g) => g.tag)).toEqual(['2026-10-16', '2026-10-18']);
		expect(gruppen[0].termine.map((x) => x.id)).toEqual(['a', 'b']);
	});
});

describe('abTag', () => {
	it('lässt vergangene Tage weg, behält den heutigen', () => {
		const liste = abTag(
			[t('alt', '2026-10-12T10:00'), t('heute', '2026-10-13T18:00')],
			'2026-10-13'
		);
		expect(liste.map((x) => x.id)).toEqual(['heute']);
	});
});

describe('tagName (Rework P8)', () => {
	it('heute und morgen', () => {
		expect(tagName('2026-11-11', '2026-11-11')).toBe('Heute');
		expect(tagName('2026-11-12', '2026-11-11')).toBe('Morgen');
	});

	it('gestern und übermorgen bleiben ohne Namen', () => {
		expect(tagName('2026-11-10', '2026-11-11')).toBe('');
		expect(tagName('2026-11-13', '2026-11-11')).toBe('');
	});

	it('über Monats- und Jahresende', () => {
		expect(tagName('2026-12-01', '2026-11-30')).toBe('Morgen');
		expect(tagName('2027-01-01', '2026-12-31')).toBe('Morgen');
	});
});

describe('monatVon und punkteFuer (Rework P8)', () => {
	it('Monat zählt ab 0 wie bei Date', () => {
		expect(monatVon('2026-12-05')).toEqual({ jahr: 2026, monat: 11 });
		expect(monatVon('2026-10-13')).toEqual({ jahr: 2026, monat: 9 });
	});

	it('höchstens vier Punkte, der Rest als Zahl', () => {
		expect(punkteFuer([1, 2, 3])).toEqual({ sichtbar: [1, 2, 3], mehr: 0 });
		expect(punkteFuer([1, 2, 3, 4])).toEqual({ sichtbar: [1, 2, 3, 4], mehr: 0 });
		expect(punkteFuer([1, 2, 3, 4, 5, 6])).toEqual({ sichtbar: [1, 2, 3, 4], mehr: 2 });
	});
});

describe('Termine über mehrere Tage', () => {
	const lager = {
		id: 'lager',
		start: '2027-07-30T09:00',
		ende: '2027-08-01T16:00',
		titel: 'Lager',
		ort: 'Hof',
		gruppe: 'aktion'
	};
	const stunde = { ...lager, id: 'stunde', start: '2027-07-31T16:00', ende: undefined };

	it('stehen im Raster an jedem Tag, in der richtigen Reihenfolge', () => {
		const tage = jeTag([stunde, lager]);
		expect([...tage.keys()].sort()).toEqual(['2027-07-30', '2027-07-31', '2027-08-01']);
		expect(tage.get('2027-07-31')!.map((t) => t.id)).toEqual(['lager', 'stunde']);
	});
	it('bleiben in der Liste, bis sie vorbei sind', () => {
		expect(abTag([lager], '2027-08-01')).toHaveLength(1);
		expect(abTag([lager], '2027-08-02')).toHaveLength(0);
	});
});
