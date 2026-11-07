import { describe, expect, it } from 'vitest';
import {
	eintragAktiv,
	fussNavigation,
	hauptNavigation,
	menueNavigation,
	seitenNavigation,
	handyNavigation,
	istAktiv,
	ohneBasis,
	pcNavigation
} from './navigation';
import { rollen } from './demo/konten';
import { wortschatz } from './wortschatz';
import { startPersonen } from './demo/verwaltung';
import { leitungsWerkzeuge } from './verwaltung/rechte';

const person = (id: string) => startPersonen.find((p) => p.id === id)!;

const titel = (k: ReturnType<typeof menueNavigation>) => k.map((x) => x.titel);
const labels = (k: ReturnType<typeof menueNavigation>, id: string) =>
	k.find((x) => x.id === id)?.eintraege.map((e) => e.label);
const familie = ['Meine Kinder', 'Infos', wortschatz.abenteuerPass.name];

describe('Navigation', () => {
	it('enthält keine einzelnen Termine oder Aktionen als Menüpunkt', () => {
		const alle = [
			...handyNavigation,
			...pcNavigation.flatMap((g) => g.eintraege),
			...fussNavigation
		];
		for (const eintrag of alle) {
			expect(eintrag.label).not.toMatch(/\d{4}|Lager|Sternsingen/);
		}
	});

	it('führt Hilfe & Schutz immer mit', () => {
		expect(fussNavigation.some((e) => e.pfad === '/hilfe')).toBe(true);
	});

	it('markiert Start nur auf der Startseite', () => {
		expect(istAktiv('/', '/')).toBe(true);
		expect(istAktiv('/', '/kalender')).toBe(false);
	});

	it('markiert Bereiche auch auf Unterseiten', () => {
		expect(istAktiv('/aktionen', '/aktionen/lager-2027')).toBe(true);
		expect(istAktiv('/minis', '/minis-archiv')).toBe(false);
	});

	it('markiert Übersichten nur exakt', () => {
		expect(istAktiv('/leitung', '/leitung', true)).toBe(true);
		expect(istAktiv('/leitung', '/leitung/minis', true)).toBe(false);
		expect(istAktiv('/leitung/minis', '/leitung/minis')).toBe(true);
	});

	it('entfernt den Basispfad von GitHub Pages', () => {
		expect(ohneBasis('/jungschar-hub/kalender', '/jungschar-hub/')).toBe('/kalender');
		expect(ohneBasis('/jungschar-hub', '/jungschar-hub')).toBe('/');
		expect(ohneBasis('/minis', '')).toBe('/minis');
	});

	it('hat je Kontoart genau vier Punkte in der unteren Leiste', () => {
		for (const rolle of rollen) expect(hauptNavigation(rolle)).toHaveLength(4);
		expect(hauptNavigation('eltern').map((e) => e.label)).toEqual([
			'Start',
			'Kalender',
			'Aktivitäten',
			'Menü'
		]);
		expect(hauptNavigation('jugend')).toEqual(hauptNavigation('eltern'));
		expect(hauptNavigation('leitung').map((e) => e.label)).toEqual([
			'Leitungsraum',
			'Kalender',
			'Aktivitäten',
			'Menü'
		]);
	});

	it('Aktivitäten ist auch auf Aktionen und Minis aktiv, Menü auf seinen Zielen', () => {
		const [, , aktivitaeten, menue] = hauptNavigation('eltern');
		for (const p of ['/aktivitaeten', '/aktionen', '/aktionen/lager-2027', '/minis'])
			expect(eintragAktiv(aktivitaeten, p)).toBe(true);
		expect(eintragAktiv(aktivitaeten, '/kalender')).toBe(false);
		for (const p of [
			'/mehr',
			'/mehr/kinder/k-ben',
			'/spiele',
			'/spiele/uno',
			'/fundbuero',
			'/galerie',
			'/hilfe',
			'/einstellungen'
		])
			expect(eintragAktiv(menue, p)).toBe(true);
		expect(eintragAktiv(menue, '/minis')).toBe(false);
		const leitungsraum = hauptNavigation('leitung')[0];
		expect(eintragAktiv(leitungsraum, '/leitung/aktionen')).toBe(true);
	});

	it('gibt der Leitung am PC nur einen zusätzlichen Punkt statt eigener Gruppe', () => {
		const leitung = seitenNavigation('leitung');
		const eltern = seitenNavigation('eltern');
		expect(leitung.map((g) => g.titel)).toEqual([undefined, 'Werkzeuge']);
		expect(eltern.map((g) => g.titel)).toEqual([undefined, 'Familie', 'Werkzeuge']);
		expect(leitung[0].eintraege.map((e) => e.label)).toEqual([
			'Leitungsraum',
			'Kalender',
			'Aktionen',
			'Minis'
		]);
	});

	it('führt Eltern zu „Meine Kinder“, Jugendliche und Mitglieder zu „Meine Daten“ (Paket 4)', () => {
		const kinder = menueNavigation('eltern', false, [])
			.flatMap((k) => k.eintraege)
			.find((e) => e.label === 'Meine Kinder');
		expect(kinder?.pfad).toBe('/mehr/kinder');
		expect(menueNavigation('jugend', false, [])[0].eintraege[0]).toMatchObject({
			label: 'Meine Daten',
			pfad: '/mehr/kinder'
		});
		expect(
			menueNavigation('leitung', false, ['gruppe', 'planen', 'minis', 'aktionen', 'verwaltung'])
				.flatMap((k) => k.eintraege)
				.some((e) => e.pfad === '/mehr/kinder')
		).toBe(false);

		// Am PC: je eine kleine Gruppe.
		expect(seitenNavigation('eltern')[1].eintraege[0].label).toBe('Meine Kinder');
		expect(seitenNavigation('jugend').map((g) => g.titel)).toEqual([undefined, 'Ich', 'Werkzeuge']);
		expect(seitenNavigation('jugend')[1].eintraege.map((e) => e.label)).toEqual(['Meine Daten']);
		expect(
			seitenNavigation('leitung')
				.flatMap((g) => g.eintraege)
				.some((e) => e.pfad === '/mehr/kinder')
		).toBe(false);
	});

	it('GL zugleich Elternteil: Familie-Gruppe am PC, untere Leiste bleibt bei vier', () => {
		const pc = seitenNavigation('leitung', true);
		expect(pc.map((g) => g.titel)).toEqual([undefined, 'Familie', 'Werkzeuge']);
		expect(pc[0].eintraege.map((e) => e.label)).toEqual([
			'Leitungsraum',
			'Kalender',
			'Aktionen',
			'Minis'
		]);
		expect(pc[1].eintraege.map((e) => e.label)).toEqual(familie);
		expect(hauptNavigation('leitung')).toHaveLength(4);
		// Ohne Eltern-Konto (Standard) unverändert, bei Eltern und Jugend wirkungslos.
		expect(seitenNavigation('leitung', false)).toEqual(seitenNavigation('leitung'));
		expect(seitenNavigation('eltern', true)).toEqual(seitenNavigation('eltern'));
		expect(menueNavigation('jugend', true, [])).toEqual(menueNavigation('jugend', false, []));
	});

	it('hält den Leitungsraum auf allen Leitungsseiten aktiv', () => {
		const raum = hauptNavigation('leitung')[0];
		expect(eintragAktiv(raum, '/leitung')).toBe(true);
		expect(eintragAktiv(raum, '/leitung/gruppe/k-lena')).toBe(true);
		expect(eintragAktiv(raum, '/kalender')).toBe(false);
	});

	it('enthält auch je Rolle keine einzelnen Termine oder Aktionen', () => {
		const alleWerkzeuge = ['gruppe', 'planen', 'minis', 'aktionen', 'verwaltung'] as const;
		for (const rolle of rollen) {
			const alle = [
				...hauptNavigation(rolle),
				...seitenNavigation(rolle).flatMap((g) => g.eintraege),
				...menueNavigation(rolle, true, alleWerkzeuge).flatMap((k) => k.eintraege)
			];
			for (const e of alle) expect(e.label).not.toMatch(/\d{4}|Lager|Sternsingen/);
		}
		for (const e of hauptNavigation('leitung'))
			expect(e.label).not.toMatch(/\d{4}|Lager|Sternsingen/);
	});
});

describe('menueNavigation (Rework P2)', () => {
	it('Eltern: Mein Bereich mit Familienpunkten, Entdecken, Konto & Hilfe, keine Organisation', () => {
		const k = menueNavigation('eltern', false, []);
		expect(titel(k)).toEqual(['Mein Bereich', 'Entdecken', 'Konto & Hilfe']);
		expect(labels(k, 'bereich')).toEqual(familie);
		expect(labels(k, 'entdecken')).toEqual(['Galerie', 'Spielesammlung', 'Fundbüro']);
		expect(labels(k, 'konto')).toEqual(['Hilfe & Schutz', 'Einstellungen']);
	});
	it('Jugend und Mitglieder: Meine Daten', () => {
		expect(labels(menueNavigation('jugend', false, []), 'bereich')).toEqual(['Meine Daten']);
	});
	it('GL ohne Elternkonto: kein Mein Bereich, Organisation nach Werkzeugen', () => {
		const k = menueNavigation('leitung', false, ['gruppe', 'planen', 'aktionen']);
		expect(titel(k)).toEqual(['Entdecken', 'Organisation', 'Konto & Hilfe']);
		expect(labels(k, 'organisation')).toEqual(['Gruppe', 'Planen', 'Anmeldungen & Küche']);
	});
	it('GL mit Elternkonto (Katrin): Mein Bereich mit Familienpunkten', () => {
		const k = menueNavigation('leitung', true, ['gruppe', 'planen', 'aktionen']);
		expect(labels(k, 'bereich')).toEqual(familie);
	});
	it('nur Minis (Markus): Organisation nur mit dem Minis-Plan', () => {
		expect(labels(menueNavigation('leitung', false, ['minis']), 'organisation')).toEqual([
			wortschatz.minisDienstplan.name
		]);
	});
	it('Verantwortliche und Admin: alle fünf Werkzeuge in fester Reihenfolge (über leitungsWerkzeuge)', () => {
		for (const id of ['p-theresa', 'p-johanna']) {
			const k = menueNavigation('leitung', false, leitungsWerkzeuge(person(id)));
			expect(k.find((x) => x.id === 'organisation')?.eintraege.map((e) => e.pfad)).toEqual([
				'/leitung/gruppe',
				'/leitung/planen',
				'/leitung/minis',
				'/leitung/aktionen',
				'/leitung/verwaltung'
			]);
		}
	});
	it('Sarah (GL mit Minis) und Markus (nur Minis) über leitungsWerkzeuge', () => {
		expect(
			labels(
				menueNavigation('leitung', false, leitungsWerkzeuge(person('p-sarah'))),
				'organisation'
			)
		).toEqual(['Gruppe', 'Planen', wortschatz.minisDienstplan.name, 'Anmeldungen & Küche']);
		expect(
			labels(
				menueNavigation('leitung', false, leitungsWerkzeuge(person('p-markus'))),
				'organisation'
			)
		).toEqual([wortschatz.minisDienstplan.name]);
	});
	it('Negativ: ohne Leitungsrolle nie Organisation, auch wenn Werkzeuge übergeben werden', () => {
		for (const rolle of ['eltern', 'jugend'] as const)
			expect(
				menueNavigation(rolle, false, ['verwaltung']).some((x) => x.id === 'organisation')
			).toBe(false);
	});
	it('jede Zeile hat einen Hinweis, keine Zahlen (keine Zähler)', () => {
		const k = menueNavigation('leitung', true, [
			'gruppe',
			'planen',
			'minis',
			'aktionen',
			'verwaltung'
		]);
		for (const e of k.flatMap((x) => x.eintraege)) {
			expect(e.hinweis.length).toBeGreaterThan(0);
			expect(e.label + e.hinweis).not.toMatch(/\d/);
		}
	});
});
