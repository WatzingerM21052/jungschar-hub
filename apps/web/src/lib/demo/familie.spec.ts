import { beforeEach, describe, expect, it } from 'vitest';
import {
	darfIchBearbeiten,
	eigeneKinder,
	familie,
	gruppenText,
	kinderFuer,
	meineKinder,
	meineMinis,
	termineFuer
} from './familie.svelte';
import { anmelden } from './sitzung.svelte';
import type { KalenderTermin } from './termine';
import { demo, demoZuruecksetzen } from './zustand.svelte';

const termin = (gruppe: KalenderTermin['gruppe'], fuer?: string[]): KalenderTermin => ({
	id: `t-${gruppe}`,
	start: '2026-10-20T16:00',
	titel: 'Test',
	ort: 'Pfarrheim',
	gruppe,
	fuer
});

const vornamen = () => eigeneKinder().map((k) => k.vorname);

describe('Familie und Konten', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('eltern');
	});

	it('Familie Berger sieht Lena und Jonas', () => {
		expect(familie.name).toBe('Familie Berger');
		expect(vornamen()).toEqual(['Lena', 'Jonas']);
		expect(familie.kinder.map((k) => k.farbe)).toEqual([
			'var(--farbe-kind-1)',
			'var(--farbe-kind-2)'
		]);
	});

	it('Sophie sieht nur sich selbst', () => {
		anmelden('jugend');
		expect(familie.name).toBe('Sophie');
		expect(vornamen()).toEqual(['Sophie']);
	});

	it('Elias (Mitglied ab 18) sieht nur sich selbst', () => {
		anmelden('mitglied');
		expect(vornamen()).toEqual(['Elias']);
	});

	it('die Leitung hat keine eigenen Kinder', () => {
		anmelden('leitung');
		expect(eigeneKinder()).toEqual([]);
	});

	it('folgt dem Zustand: ein neues Kind der Familie erscheint sofort', () => {
		demo.kinder.find((k) => k.id === 'k-ben')!.eltern.push('k-familie-berger');
		expect(vornamen()).toEqual(['Lena', 'Ben', 'Jonas']);
	});

	it('ordnet Gruppentermine über die Gruppen der Kinder zu', () => {
		expect(kinderFuer(termin('fuechse'), familie.kinder).map((k) => k.vorname)).toEqual([
			'Lena',
			'Jonas'
		]);
		expect(kinderFuer(termin('minis'), familie.kinder).map((k) => k.vorname)).toEqual(['Jonas']);
		expect(kinderFuer(termin('wichtel'), familie.kinder)).toEqual([]);
	});

	it('nimmt bei Aktionen die angemeldeten Kinder', () => {
		expect(kinderFuer(termin('aktion', ['k-lena']), familie.kinder).map((k) => k.vorname)).toEqual([
			'Lena'
		]);
	});

	it('beschreibt Kinder in mehreren Gruppen', () => {
		expect(gruppenText(familie.kinder[1])).toBe('Füchse + Minis');
		anmelden('jugend');
		expect(gruppenText(familie.kinder[0])).toBe('Minis');
	});

	it('zeigt jedem Konto die passenden Termine', () => {
		const alle = [termin('fuechse'), termin('wichtel'), termin('minis'), termin('pfarre')];
		expect(termineFuer(alle, 'eltern', null)).toHaveLength(4);
		expect(termineFuer(alle, 'eltern', 'k-jonas').map((t) => t.gruppe)).toEqual([
			'fuechse',
			'minis'
		]);
		expect(termineFuer(alle, 'eltern', 'k-lena').map((t) => t.gruppe)).toEqual(['fuechse']);
		anmelden('jugend');
		expect(termineFuer(alle, 'jugend', null).map((t) => t.gruppe)).toEqual(['minis', 'pfarre']);
		anmelden('mitglied');
		expect(termineFuer(alle, 'jugend', null).map((t) => t.gruppe)).toEqual(['minis', 'pfarre']);
		expect(termineFuer(alle, 'leitung', 'k-lena')).toHaveLength(4);
	});

	it('kennt die eigenen Minis je Konto', () => {
		expect(meineMinis()).toEqual(['Jonas']);
		anmelden('jugend');
		expect(meineMinis()).toEqual(['Sophie']);
		anmelden('mitglied');
		expect(meineMinis()).toEqual(['Elias']);
		anmelden('leitung');
		expect(meineMinis()).toEqual([]);
	});

	it('meineKinder liefert die vollen Kind-Objekte (Paket 4 „Mein Kind“)', () => {
		expect(meineKinder().map((k) => k.id)).toEqual(['k-lena', 'k-jonas']);
		anmelden('jugend');
		expect(meineKinder().map((k) => k.id)).toEqual(['k-sophie']);
		anmelden('leitung');
		expect(meineKinder()).toEqual([]);
	});

	it('darfIchBearbeiten: nur die eigenen Kinder', () => {
		const lena = demo.kinder.find((k) => k.id === 'k-lena')!;
		const ida = demo.kinder.find((k) => k.id === 'k-ida')!;
		expect(darfIchBearbeiten(lena)).toBe(true);
		expect(darfIchBearbeiten(ida)).toBe(false);
		anmelden('jugend');
		const sophie = demo.kinder.find((k) => k.id === 'k-sophie')!;
		expect(darfIchBearbeiten(sophie)).toBe(true);
		expect(darfIchBearbeiten(lena)).toBe(false);
	});

	it('darfIchBearbeiten: Eltern nicht mehr, wenn das Kind nur Zustimmungsanfragen zeigt (Spez. §4.3)', () => {
		const sophie = demo.kinder.find((k) => k.id === 'k-sophie')!;
		sophie.sichtbarFuerEltern = 'zustimmungen';
		anmelden('eltern');
		demo.kontoId = 'k-familie-mayr';
		expect(darfIchBearbeiten(sophie)).toBe(false);
		anmelden('jugend');
		expect(darfIchBearbeiten(sophie)).toBe(true);
	});
});
