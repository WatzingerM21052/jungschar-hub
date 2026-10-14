import { describe, expect, it } from 'vitest';
import { abTag, monatsRaster, nachTag, tagSchluessel } from './kalender';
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
