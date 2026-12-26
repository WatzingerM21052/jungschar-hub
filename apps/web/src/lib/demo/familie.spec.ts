import { beforeEach, describe, expect, it } from 'vitest';
import {
	darfIchBearbeiten,
	eigeneKinder,
	familie,
	gruppenText,
	istElternKonto,
	kinderDesKontos,
	kinderFuer,
	meineKinder,
	meineMiniIds,
	meineRechteFuer,
	termineFuer
} from './familie.svelte';
import { geraet } from '../testraum/art';
import type { KontoStand } from '../testraum/konto';
import { kontoStand } from '../testraum/kontoStand.svelte';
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

	it('kinderDesKontos: Katrin (Leitung) sieht Ben zum Anzeigen, ohne Rechte', () => {
		anmelden('leitung');
		expect(kinderDesKontos().map((k) => k.vorname)).toEqual(['Ben']);
		expect(familie.kinder.map((k) => k.vorname)).toEqual(['Ben']);
		expect(familie.name).toBe('Familie Huber');
		// Rechte bleiben bei `istEigenesKind`: als Leitung keine eigenen Kinder.
		expect(meineKinder()).toEqual([]);
		expect(meineMiniIds()).toEqual([]);
		const ben = demo.kinder.find((k) => k.id === 'k-ben')!;
		expect(darfIchBearbeiten(ben, '2026-10-20')).toBe(false);
		anmelden('verantwortlich');
		expect(kinderDesKontos()).toEqual([]);
		anmelden('eltern');
		expect(kinderDesKontos().map((k) => k.vorname)).toEqual(['Lena', 'Jonas']);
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

	it('kennt die eigenen Minis je Konto, als Kind-IDs (P9a)', () => {
		expect(meineMiniIds()).toEqual(['k-jonas']);
		anmelden('jugend');
		expect(meineMiniIds()).toEqual(['k-sophie']);
		anmelden('mitglied');
		expect(meineMiniIds()).toEqual(['k-elias']);
		anmelden('leitung');
		expect(meineMiniIds()).toEqual([]);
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
		expect(darfIchBearbeiten(lena, '2026-10-18')).toBe(true);
		expect(darfIchBearbeiten(ida, '2026-10-18')).toBe(false);
		anmelden('jugend');
		const sophie = demo.kinder.find((k) => k.id === 'k-sophie')!;
		expect(darfIchBearbeiten(sophie, '2026-10-18')).toBe(true);
		expect(darfIchBearbeiten(lena, '2026-10-18')).toBe(false);
	});

	it('darfIchBearbeiten: Eltern nicht mehr, wenn das Kind nur Zustimmungsanfragen zeigt (Spez. §4.3)', () => {
		const sophie = demo.kinder.find((k) => k.id === 'k-sophie')!;
		sophie.sichtbarFuerEltern = 'zustimmungen';
		anmelden('eltern');
		demo.kontoId = 'k-familie-mayr';
		expect(darfIchBearbeiten(sophie, '2026-10-18')).toBe(false);
		anmelden('jugend');
		expect(darfIchBearbeiten(sophie, '2026-10-18')).toBe(true);
	});

	it('darfIchBearbeiten: ab 18 entscheidet nur noch das Mitglied selbst, auch mit verbundenen Eltern', () => {
		const sophie = demo.kinder.find((k) => k.id === 'k-sophie')!;
		// Sophie wäre mit diesem Geburtsdatum am Stichtag 19, Eltern bleiben verbunden.
		sophie.geburtsdatum = '2007-04-02';
		anmelden('eltern');
		demo.kontoId = 'k-familie-mayr';
		expect(darfIchBearbeiten(sophie, '2026-10-18')).toBe(false);
		anmelden('jugend');
		expect(darfIchBearbeiten(sophie, '2026-10-18')).toBe(true);
	});

	it('istElternKonto: entscheidet über die Kontoart, nicht über demo.rolle', () => {
		anmelden('eltern');
		expect(istElternKonto()).toBe(true);
		// Jugend und Mitglied teilen sich rolle === 'jugend', aber beide sind kein Elternkonto.
		anmelden('jugend');
		expect(istElternKonto()).toBe(false);
		anmelden('mitglied');
		expect(istElternKonto()).toBe(false);
	});

	it('istElternKonto im echten Betrieb: Eltern werden nie als das Kind selbst angesprochen', () => {
		geraet.echt = true;
		const mit = (...arten: ('eltern' | 'selbst')[]) =>
			(kontoStand.wert = {
				kinder: arten.map((art, i) => ({ id: `${i}`, vorname: 'Ida', art }))
			} as KontoStand);
		mit('eltern');
		expect(istElternKonto()).toBe(true);
		mit('selbst');
		expect(istElternKonto()).toBe(false);
		mit();
		expect(istElternKonto()).toBe(false);
		geraet.echt = false;
		kontoStand.wert = undefined;
	});

	it('meineRechteFuer: Eltern dürfen Erlaubnisse/Einwilligungen immer, Daten nur ohne „nur Zustimmungen“', () => {
		const sophie = demo.kinder.find((k) => k.id === 'k-sophie')!;
		anmelden('eltern');
		demo.kontoId = 'k-familie-mayr';
		expect(meineRechteFuer(sophie, '2026-10-18')).toEqual({
			daten: true,
			erlaubnisse: true,
			einwilligungen: true
		});
		sophie.sichtbarFuerEltern = 'zustimmungen';
		expect(meineRechteFuer(sophie, '2026-10-18')).toEqual({
			daten: false,
			erlaubnisse: true,
			einwilligungen: true
		});
	});

	it('meineRechteFuer: das Kind selbst (14–17) darf Daten, aber nicht Erlaubnisse/Einwilligungen', () => {
		const sophie = demo.kinder.find((k) => k.id === 'k-sophie')!;
		anmelden('jugend');
		expect(meineRechteFuer(sophie, '2026-10-18')).toEqual({
			daten: true,
			erlaubnisse: false,
			einwilligungen: false
		});
	});

	it('meineRechteFuer: ab 18 darf das Mitglied alles selbst, die Eltern nichts mehr', () => {
		const sophie = demo.kinder.find((k) => k.id === 'k-sophie')!;
		sophie.geburtsdatum = '2007-04-02'; // 19 am Stichtag
		anmelden('jugend');
		expect(meineRechteFuer(sophie, '2026-10-18')).toEqual({
			daten: true,
			erlaubnisse: true,
			einwilligungen: true
		});
		anmelden('eltern');
		demo.kontoId = 'k-familie-mayr';
		expect(meineRechteFuer(sophie, '2026-10-18')).toEqual({
			daten: false,
			erlaubnisse: false,
			einwilligungen: false
		});
	});
});
