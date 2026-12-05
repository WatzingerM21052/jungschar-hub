import { describe, expect, it } from 'vitest';
import type { AktionDetail, AnmeldeStatus } from '#lib/demo/aktionen.ts';
import { aktionenFiltern } from './aktionenListe.ts';

const aktion = (id: string, teile: Partial<AktionDetail> = {}): AktionDetail =>
	({
		id,
		titel: id,
		kurz: '',
		zeitraum: '',
		ort: '',
		fuer: '',
		anmeldeschluss: '2027-01-01',
		...teile
	}) as AktionDetail;

const liste = [
	aktion('Zeltlager', { ort: 'Mühlviertel', anmeldeschluss: '2027-03-31' }),
	aktion('Ausflug', { kurz: 'Tierpark und Rätselrallye', anmeldeschluss: '2026-10-30' }),
	aktion('Sternsingen', { anmeldeschluss: '2026-12-01' })
];
const status: Record<string, AnmeldeStatus> = {
	Zeltlager: 'offen',
	Ausflug: 'fast-voll',
	Sternsingen: 'geschlossen'
};
const beginn: Record<string, string> = {
	Zeltlager: '2027-07-12',
	Ausflug: '2026-11-07',
	Sternsingen: '2027-01-02'
};
const hilfe = {
	status: (a: AktionDetail) => status[a.id],
	beginn: (a: AktionDetail) => beginn[a.id],
	dabei: (a: AktionDetail) => a.id === 'Ausflug'
};
const ids = (r: AktionDetail[]) => r.map((a) => a.id);
const wahl = { suche: '', filter: 'alle', sortierung: 'datum' } as const;

describe('aktionenFiltern', () => {
	it('sortiert nach Beginn, Anmeldeschluss oder Name', () => {
		expect(ids(aktionenFiltern(liste, wahl, hilfe))).toEqual([
			'Ausflug',
			'Sternsingen',
			'Zeltlager'
		]);
		expect(ids(aktionenFiltern(liste, { ...wahl, sortierung: 'frist' }, hilfe))).toEqual([
			'Ausflug',
			'Sternsingen',
			'Zeltlager'
		]);
		expect(ids(aktionenFiltern(liste, { ...wahl, sortierung: 'name' }, hilfe))).toEqual([
			'Ausflug',
			'Sternsingen',
			'Zeltlager'
		]);
	});
	it('sucht in Titel, Beschreibung und Ort, ohne Groß/Klein und Umlaute', () => {
		expect(ids(aktionenFiltern(liste, { ...wahl, suche: 'muhl' }, hilfe))).toEqual(['Zeltlager']);
		expect(ids(aktionenFiltern(liste, { ...wahl, suche: 'TIERPARK rätsel' }, hilfe))).toEqual([
			'Ausflug'
		]);
		expect(aktionenFiltern(liste, { ...wahl, suche: 'gibtsnicht' }, hilfe)).toEqual([]);
	});
	it('filtert nach Status und eigenen Anmeldungen', () => {
		expect(ids(aktionenFiltern(liste, { ...wahl, filter: 'offen' }, hilfe))).toEqual([
			'Ausflug',
			'Zeltlager'
		]);
		expect(ids(aktionenFiltern(liste, { ...wahl, filter: 'beendet' }, hilfe))).toEqual([
			'Sternsingen'
		]);
		expect(ids(aktionenFiltern(liste, { ...wahl, filter: 'angemeldet' }, hilfe))).toEqual([
			'Ausflug'
		]);
	});
	it('kommt mit 5 000 Einträgen schnell zurecht', () => {
		const viele = Array.from({ length: 5000 }, (_, i) =>
			aktion(`A${i}`, { anmeldeschluss: `2027-01-${String((i % 28) + 1).padStart(2, '0')}` })
		);
		const t = performance.now();
		const r = aktionenFiltern(
			viele,
			{ ...wahl, suche: 'a12' },
			{ ...hilfe, status: () => 'offen', beginn: () => undefined }
		);
		expect(r.length).toBeGreaterThan(0);
		expect(performance.now() - t).toBeLessThan(500);
	});
});
