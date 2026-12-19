import { beforeEach, describe, expect, it } from 'vitest';
import { einkaufsliste } from './lagerorga';
import {
	rezeptArchivieren,
	rezeptLoeschen,
	rezeptSaeubern,
	rezeptSpeichern,
	rezeptVerwendet,
	rezepteImportieren
} from './rezepteAktionen.svelte';
import { anmelden } from './sitzung.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

/* Rezeptsammlung (Block E2b, 19.12.): Säubern, Rechte, Archiv, gezieltes Rückgängig. */
const r = (id: string) => demo.rezepte.find((x) => x.id === id);

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('leitung');
});

describe('Säubern', () => {
	it('kürzt, entfernt Doppeltes und Unbekanntes, behält Menge 0 als „nach Bedarf“', () => {
		const s = rezeptSaeubern({
			name: '  Linsen-Dal ',
			vegan: true,
			allergene: ['L', 'L', 'X' as never],
			mahlzeiten: ['Mittag', 'Mittag', 'Brunch' as never],
			portionen: 0,
			zubereitung: [' Linsen waschen ', '', 'kochen'],
			dauer: 99999,
			quelle: 'javascript:alert(1)',
			zutaten: [
				{ name: ' Linsen ', menge: 70, einheit: 'g', abteilung: 'Trockenware' },
				{ name: '', menge: 5, einheit: 'g', abteilung: 'Trockenware' },
				{ name: 'Salz', menge: 0, einheit: 'kg' as never, abteilung: 'Weltall' as never }
			]
		})!;
		expect(s).toMatchObject({
			name: 'Linsen-Dal',
			vegetarisch: true,
			vegan: true,
			allergene: ['L'],
			mahlzeiten: ['Mittag'],
			portionen: 1,
			zubereitung: ['Linsen waschen', 'kochen']
		});
		expect(s.dauer).toBeUndefined();
		// Quelle bleibt Text; ein Link wird nur aus http(s) (siehe quellenLink).
		expect(s.quelle).toBe('javascript:alert(1)');
		expect(s.zutaten).toEqual([
			{ name: 'Linsen', menge: 70, einheit: 'g', abteilung: 'Trockenware' },
			{ name: 'Salz', menge: 0, einheit: 'g', abteilung: 'Sonstiges' }
		]);
		expect(rezeptSaeubern({ name: '   ' })).toBeNull();
	});

	it('Menge 0 kommt nicht auf die Einkaufsliste', () => {
		const id = rezeptSpeichern({
			name: 'Nudeln mit Salz',
			vegetarisch: true,
			vegan: true,
			allergene: [],
			mahlzeiten: [],
			portionen: 1,
			zubereitung: [],
			zutaten: [
				{ name: 'Nudeln', menge: 100, einheit: 'g', abteilung: 'Trockenware' },
				{ name: 'Salz', menge: 0, einheit: 'g', abteilung: 'Gewürze & Öl' }
			]
		})!.id;
		const o = structuredClone(demo.lagerorga['lager-2027']);
		o.essen = { '2027-07-12|mittag': { gericht: id } };
		const plan = structuredClone(demo.lagerplaene['lager-2027']);
		const namen = einkaufsliste(
			o,
			demo.rezepte,
			plan,
			{ allergene: {}, vegetarisch: 0, vegan: 0 },
			10
		).map((z) => z.name);
		expect(namen).toEqual(['Nudeln']);
	});
});

describe('Rechte', () => {
	it('Familien und Leitung ohne „planen“ ändern nichts', () => {
		anmelden('eltern');
		expect(rezeptSpeichern({ ...r('curry')!, name: 'X' })).toBeNull();
		expect(rezeptArchivieren('curry', true)).toBeNull();
		anmelden('leitung');
		demo.personen.find((p) => p.id === demo.ichId)!.eingeschraenkt = ['planen'];
		expect(rezepteImportieren([{ name: 'Neu' }])).toBeNull();
		expect(rezeptLoeschen('jause')).toBeNull();
		expect(r('curry')!.archiviert).toBeUndefined();
	});
});

describe('Ändern und Rückgängig', () => {
	it('Bearbeiten: Rückgängig stellt nur dieses Rezept wieder her', () => {
		const vorher = JSON.parse(JSON.stringify(r('curry')));
		const { umkehr } = rezeptSpeichern({
			...r('curry')!,
			name: 'Gemüsecurry scharf',
			dauer: undefined
		})!;
		expect(r('curry')!.name).toBe('Gemüsecurry scharf');
		expect(r('curry')!.dauer).toBeUndefined();
		// Eine andere Änderung dazwischen bleibt erhalten.
		rezeptArchivieren('jause', true);
		umkehr();
		expect(r('curry')).toEqual(vorher);
		expect(r('jause')!.archiviert).toBe(true);
	});

	it('Neu: eindeutige ID aus dem Namen, Rückgängig nimmt nur dieses weg', () => {
		const a = rezeptSpeichern({ ...r('curry')!, id: undefined, name: 'Käsespätzle' })!;
		const b = rezeptSpeichern({ ...r('curry')!, id: undefined, name: 'Käsespätzle' })!;
		expect(a.id).toBe('kaesespaetzle');
		expect(b.id).toBe('kaesespaetzle-2');
		a.umkehr();
		expect(r('kaesespaetzle')).toBeUndefined();
		expect(r('kaesespaetzle-2')).toBeDefined();
	});

	it('Archiv: geplant bleibt geplant, Rückgängig holt es zurück', () => {
		expect(rezeptVerwendet('fruehstueck')).toBeGreaterThan(0);
		const u = rezeptArchivieren('fruehstueck', true)!;
		expect(r('fruehstueck')!.archiviert).toBe(true);
		expect(
			Object.values(demo.lagerorga['lager-2027'].essen).some((e) => e.gericht === 'fruehstueck')
		).toBe(true);
		expect(rezeptArchivieren('fruehstueck', true)).toBeNull();
		u();
		expect(r('fruehstueck')!.archiviert).toBeUndefined();
	});

	it('Löschen nur, wenn nirgends geplant; Rückgängig an alter Stelle', () => {
		expect(rezeptLoeschen('fruehstueck')).toBeNull();
		const ungenutzt = demo.rezepte.find((x) => rezeptVerwendet(x.id) === 0)!;
		const i = demo.rezepte.indexOf(ungenutzt);
		const u = rezeptLoeschen(ungenutzt.id)!;
		expect(r(ungenutzt.id)).toBeUndefined();
		u();
		expect(demo.rezepte[i].id).toBe(ungenutzt.id);
	});

	it('Import: übernimmt gültige, überspringt namenlose, Rückgängig entfernt genau diese', () => {
		const anzahl = demo.rezepte.length;
		const imp = rezepteImportieren([{ name: 'Linsen-Dal' }, { name: '' }, { name: 'Curry' }])!;
		expect(imp.ids).toEqual(['linsen-dal', 'curry-2']);
		rezeptArchivieren('jause', true);
		imp.umkehr();
		expect(demo.rezepte.length).toBe(anzahl);
		expect(r('jause')!.archiviert).toBe(true);
		expect(rezepteImportieren([{ name: '' }])).toBeNull();
	});
});

describe('Anzeige', () => {
	it('Mengen fein, 0 heißt nach Bedarf', async () => {
		const { rezeptMenge } = await import('./rezepte');
		expect(rezeptMenge(0, 'g')).toBe('nach Bedarf');
		expect(rezeptMenge(0.3, 'g')).toBe('1 g');
		expect(rezeptMenge(12.4, 'g')).toBe('12 g');
		expect(rezeptMenge(123, 'ml')).toBe('125 ml');
		expect(rezeptMenge(1250, 'g')).toBe('1,25 kg');
		expect(rezeptMenge(2.2, 'Stk')).toBe('2,5 Stück');
		expect(rezeptMenge(3, 'Stk')).toBe('3 Stück');
	});
});
