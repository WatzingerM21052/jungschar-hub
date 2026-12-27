import { beforeEach, describe, expect, it, vi } from 'vitest';
import { passtZurSuche } from '../archiv';
import {
	aktionArchiv,
	fundArchiv,
	fundImArchiv,
	fundStand,
	infoArchiv,
	terminArchiv
} from './archiv.svelte';
import { kinderDesKontos } from './familie.svelte';
import { anmelden } from './sitzung.svelte';
import { kindLoeschen, wiederherstellen } from './verwaltungAktionen.svelte';
import { lokalIso } from './minis';
import {
	demo,
	demoJetzt,
	demoZuruecksetzen,
	fundAustragen,
	fundMelden,
	fundMelder,
	fundMeldungZurueckziehen,
	infoSenden,
	infoZurueckziehen,
	terminAnlegen,
	terminLoeschen
} from './zustand.svelte';

/*
 * Feste Testuhr: Die Startdaten hängen am Stichtag (`demoStichtag`), und nach
 * dem letzten Testtag läuft die Demo im 8-Wochen-Kreis. Ohne feste Uhr wären
 * die Erwartungen dieser Datei vom echten Kalender abhängig.
 */
vi.hoisted(() => {
	vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 12, 10, 0) });
});

/*
 * Seitenweites Archiv (Entscheidung 28.11., Issue #146): Gelöschtes und
 * Erledigtes verschwindet nicht spurlos. Leitung sieht ihre Gruppen,
 * Verwaltung alles, Familien nur Eigenes. Löschrecht geht vor.
 */
beforeEach(() => demoZuruecksetzen());

/** Eigener Termin der Füchse, vergangen, mit Anwesenheit. */
function geloeschterTermin(): string {
	const id = terminAnlegen(
		{ titel: 'Waldtag', datum: '2026-11-14', beginn: '14:00', ende: '', ort: 'Wald', hinweis: '' },
		'fuechse'
	)!;
	demo.anwesenheit[id] = ['k-lena'];
	expect(terminLoeschen(id)).toBe(true);
	return id;
}

describe('Suche', () => {
	it('alle Wörter müssen vorkommen, ohne Groß/Klein', () => {
		expect(passtZurSuche('wald TAG', 'Waldtag im Wald', 'Füchse')).toBe(true);
		expect(passtZurSuche('wald see', 'Waldtag')).toBe(false);
		expect(passtZurSuche('  ', 'egal')).toBe(true);
	});
});

describe('Termine', () => {
	it('Löschen archiviert samt Anwesenheit, mit Protokoll; nur die Leitung sieht es', () => {
		anmelden('leitung');
		const id = geloeschterTermin();
		expect(demo.termine.some((t) => t.id === id)).toBe(false);
		expect(demo.termineGeloescht[0]).toMatchObject({ anwesenheit: ['k-lena'] });
		expect(demo.protokoll.at(-1)?.aktion).toBe('termin-geloescht');
		const z = terminArchiv().find((x) => x.termin.id === id);
		expect(z).toMatchObject({ art: 'geloescht', anwesend: 1 });
		anmelden('eltern');
		expect(terminArchiv().some((x) => x.termin.id === id)).toBe(false);
	});

	it('vergangene Termine: neueste zuerst, Familie nur mit eigenen Kindern oder Pfarre', () => {
		anmelden('eltern');
		const kinder = kinderDesKontos();
		const zeilen = terminArchiv();
		expect(zeilen.length).toBeGreaterThan(0);
		for (const z of zeilen)
			expect(
				z.termin.gruppe === 'pfarre' ||
					kinder.some((k) => k.gruppen.includes(z.termin.gruppe) || z.termin.fuer?.includes(k.id))
			).toBe(true);
		const starts = zeilen.map((z) => z.termin.start);
		expect([...starts].sort().reverse()).toEqual(starts);
	});

	it('Leitung sieht vergangene Gottesdienste wie im Kalender (Paket 4)', () => {
		anmelden('leitung');
		const titel = terminArchiv().map((z) => z.termin.titel);
		expect(titel).toContain('Allerseelen');
		expect(titel).toContain('Abendmesse');
		// Nichts Künftiges: alle Zeilen liegen vor heute (Datum der Demo, nicht fest).
		const heute = lokalIso(demoJetzt()).slice(0, 10);
		expect(terminArchiv().every((z) => z.termin.start.slice(0, 10) < heute)).toBe(true);
		const kuenftig = demo.termine.filter((t) => t.start.slice(0, 10) >= heute).map((t) => t.id);
		expect(kuenftig.length).toBeGreaterThan(0);
		expect(terminArchiv().some((z) => kuenftig.includes(z.termin.id))).toBe(false);
	});

	it('mit Quelle: genau die vergangenen Termine, die der Kalender zeigt (auch andere Gruppen)', () => {
		anmelden('eltern');
		const wichtel = demo.termine.filter((t) => t.gruppe === 'wichtel');
		const zeilen = terminArchiv(wichtel);
		expect(zeilen.length).toBeGreaterThan(0);
		expect(zeilen.every((z) => z.termin.gruppe === 'wichtel')).toBe(true);
		expect(terminArchiv(demo.termine).length).toBeGreaterThan(terminArchiv().length);
	});

	it('Kind löschen nimmt es auch aus gelöschten Terminen, Wiederherstellen bringt es zurück', () => {
		anmelden('leitung');
		geloeschterTermin();
		anmelden('admin');
		expect(kindLoeschen('k-lena', '2026-11-28')).toBe(true);
		expect(demo.termineGeloescht[0].anwesenheit).toEqual([]);
		expect(wiederherstellen(demo.papierkorb.at(-1)!.id, '2026-11-28')).toBe(true);
		expect(demo.termineGeloescht[0].anwesenheit).toEqual(['k-lena']);
	});
});

describe('Infos', () => {
	it('Zurückziehen archiviert (Leitung sieht es), Familien sehen es nicht mehr', () => {
		anmelden('leitung');
		const id = infoSenden(
			{ betreff: 'Kekse', nachricht: 'Bitte mitbringen' },
			'fuechse',
			'Katrin'
		)!;
		infoZurueckziehen(id);
		expect(demo.infos.some((i) => i.id === id)).toBe(false);
		expect(demo.protokoll.at(-1)?.aktion).toBe('gruppeninfo-zurueckgezogen');
		expect(infoArchiv('fuechse').find((z) => z.info.id === id)?.zurueckgezogen).toBeTruthy();
		anmelden('eltern');
		expect(infoArchiv().some((z) => z.info.id === id)).toBe(false);
	});
});

describe('Fundbüro', () => {
	it('Familie sieht nur, was sie gemeldet hatte; Leitung alles', () => {
		anmelden('eltern');
		fundMelden('fs-1');
		anmelden('leitung');
		fundAustragen('fs-1');
		fundAustragen('fs-2');
		expect(
			fundArchiv()
				.map((z) => z.stueck.id)
				.sort()
		).toEqual(['fs-1', 'fs-2']);
		anmelden('eltern');
		expect(fundArchiv().map((z) => z.stueck.id)).toEqual(['fs-1']);
		expect(fundArchiv()[0].eigenes).toBe(true);
	});

	it('was seit über einem Jahr noch da liegt, findet nur die Leitung, bis es ausgetragen ist', () => {
		anmelden('leitung');
		demo.fundstuecke[0].gefunden = '2025-12-11';
		demo.fundstuecke[1].gefunden = '2025-12-12';
		expect(fundArchiv().map((z) => [z.stueck.id, fundStand(z)])).toEqual([['fs-1', 'noch da']]);
		// Gemeldet: bleibt bis zur Übergabe im Fundbüro.
		expect(fundImArchiv({ gefunden: '2020-01-01', gemeldet: true })).toBe(false);
		anmelden('eltern');
		expect(fundArchiv()).toEqual([]);
		anmelden('leitung');
		fundAustragen('fs-1', 'weitergegeben');
		expect(fundArchiv()).toHaveLength(1);
		expect(fundStand(fundArchiv()[0])).toMatch(/^weitergegeben, ausgetragen von /);
	});

	it('nach einem Jahr bleibt das Stück, der Name der Familie nicht', () => {
		anmelden('eltern');
		fundMelden('fs-1');
		const name = demo.konten.find((k) => k.id === demo.kontoId)!.name;
		anmelden('leitung');
		fundAustragen('fs-1');
		expect(fundStand(fundArchiv()[0])).toContain(`gemeldet: ${name}`);
		demo.fundErledigt[0].am = '2025-06-01T10:00:00';
		expect(fundArchiv()).toHaveLength(1);
		expect(fundStand(fundArchiv()[0])).not.toContain('gemeldet');
		anmelden('eltern');
		expect(fundArchiv()).toEqual([]);
	});

	it('mehrere Familien können sich melden, jede nimmt nur ihre Meldung zurück', () => {
		anmelden('eltern');
		const [ich, andere] = [demo.kontoId!, demo.konten.find((k) => k.id !== demo.kontoId)!.id];
		// So sah es bis 27.12. im Speicher aus: nur ein Konto, ohne Liste.
		demo.fundGemeldet.push('fs-1');
		demo.fundGemeldetVon['fs-1'] = andere;
		expect(fundMelden('fs-1')).not.toBeNull();
		expect(fundMelden('fs-1')).toBeNull();
		expect(fundMelder('fs-1')).toEqual([andere, ich]);
		fundMeldungZurueckziehen('fs-1');
		expect(fundMelder('fs-1')).toEqual([andere]);
		expect(demo.fundGemeldet).toEqual(['fs-1']);
		// Nicht die eigene: bleibt.
		fundMeldungZurueckziehen('fs-1');
		expect(demo.fundGemeldet).toEqual(['fs-1']);
	});
});

describe('Aktionen', () => {
	it('vorbei sind Aktionen mit allen Terminen vor heute; Familie nur mit eigenem Kind', () => {
		anmelden('leitung');
		const alle = aktionArchiv();
		expect(alle.map((z) => z.aktion.id)).toContain('herbstausflug');
		anmelden('eltern');
		for (const z of aktionArchiv()) expect(z.dabei.length).toBeGreaterThan(0);
	});
});
