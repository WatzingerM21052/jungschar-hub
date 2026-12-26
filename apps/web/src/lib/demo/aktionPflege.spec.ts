import { beforeEach, describe, expect, it } from 'vitest';
import { aktionAlsEingabe, leereAktion, type AktionEingabe } from '../aktionEingabe';
import {
	aktionLoeschen,
	aktionPruefen,
	aktionSpeichern,
	lagerplanungAnlegen,
	loeschHindernis
} from './aktionPflege.svelte';
import { aktionVon } from './aktionenJetzt.svelte';
import { anmelden } from './sitzung.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

const eingabe = (teile: Partial<AktionEingabe> = {}): AktionEingabe => ({
	...leereAktion(),
	titel: 'Badetag',
	beschreibung: 'Wir fahren an den See.',
	ort: 'Badesee',
	vonTag: '2027-08-19',
	bisTag: '2027-08-19',
	anmeldeschluss: '2027-08-10',
	...teile
});
const termineZu = (id: string) => demo.termine.filter((t) => t.aktionId === id);

describe('Aktionen pflegen', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('leitung');
	});

	it('legt die Aktion mit ihrem Kalendertermin an', () => {
		const id = aktionSpeichern(eingabe())!;
		expect(aktionVon(id)).toMatchObject({ titel: 'Badetag', angemeldet: 0 });
		expect(termineZu(id)).toMatchObject([
			{ start: '2027-08-19T09:00', ende: '2027-08-19T16:00', titel: 'Badetag', gruppe: 'aktion' }
		]);
		expect(termineZu(id)[0]).not.toHaveProperty('fuer');
	});
	it('legt die Planung für ein Lager nach, das es schon gab, und nur einmal', () => {
		const id = aktionSpeichern(eingabe({ art: 'lager', bisTag: '2027-08-21' }))!;
		expect(demo.lagerplaene[id].tage).toHaveLength(3);
		expect(lagerplanungAnlegen(id)).toBe(false);
		delete demo.lagerplaene[id];
		delete demo.lagerorga[id];
		expect(lagerplanungAnlegen(id)).toBe(true);
		expect(demo.lagerplaene[id].tage).toHaveLength(3);
		expect(demo.lagerorga[id]).toBeTruthy();
	});
	it('ändert denselben Termin mit, auch bei neuem Datum', () => {
		const id = aktionSpeichern(eingabe())!;
		const termin = termineZu(id)[0].id;
		aktionSpeichern(eingabe({ titel: 'Seetag', vonTag: '2027-08-20', bisTag: '2027-08-20' }), id);
		expect(termineZu(id)).toMatchObject([
			{ id: termin, titel: 'Seetag', start: '2027-08-20T09:00' }
		]);
	});
	it('lässt die Sternsinger-Probe in Ruhe und legt den eigenen Termin dazu', () => {
		const a = aktionVon('sternsingen-2027')!;
		const probe = { ...termineZu(a.id)[0] };
		expect(aktionSpeichern(aktionAlsEingabe(a), a.id)).toBe(a.id);
		expect(termineZu(a.id)).toHaveLength(2);
		expect(termineZu(a.id)[0]).toEqual(probe);
		expect(termineZu(a.id)[1]).toMatchObject({ start: a.beginn, fuer: probe.fuer });
	});
	it('legt zu einem Lager Programm und Organisation an', () => {
		const id = aktionSpeichern(eingabe({ art: 'lager', bisTag: '2027-08-22' }))!;
		expect(demo.lagerplaene[id].tage).toHaveLength(4);
		expect(demo.lagerorga[id].aktionId).toBe(id);
	});
	it('verschiebt ein Lager samt Programm und Speiseplan, kürzt aber nichts Verplantes weg', () => {
		const e = aktionAlsEingabe(aktionVon('lager-2027')!);
		const erster = kopie(demo.lagerplaene['lager-2027'].tage[0].bloecke);
		aktionSpeichern({ ...e, vonTag: '2027-07-19', bisTag: '2027-07-25' }, 'lager-2027');
		expect(demo.lagerplaene['lager-2027'].tage[0].datum).toBe('2027-07-19');
		expect(demo.lagerplaene['lager-2027'].tage[0].bloecke).toEqual(erster);
		expect(demo.lagerorga['lager-2027'].essen).toHaveProperty('2027-07-19|mittag');
		expect(aktionPruefen({ ...e, bisTag: '2027-07-13' }, 'lager-2027')).toHaveProperty('bisTag');
	});
	it('löscht alles, was dazugehört, und holt es zurück', () => {
		const id = aktionSpeichern(eingabe({ art: 'lager', bisTag: '2027-08-22' }))!;
		const zurueck = aktionLoeschen(id)!;
		expect(aktionVon(id)).toBeUndefined();
		expect(termineZu(id)).toEqual([]);
		expect(demo.lagerplaene).not.toHaveProperty(id);
		expect(demo.lagerorga).not.toHaveProperty(id);
		zurueck();
		expect(aktionVon(id)?.titel).toBe('Badetag');
		expect(termineZu(id)).toHaveLength(1);
		expect(demo.lagerplaene[id].tage).toHaveLength(4);
	});
	it('löscht nicht, wenn schon Kinder angemeldet sind', () => {
		const a = aktionVon('herbstausflug')!;
		expect(loeschHindernis(a)).toMatch(/Kinder angemeldet/);
		expect(aktionLoeschen(a.id)).toBeNull();
		expect(aktionVon(a.id)).toBeDefined();
	});
	it('nur die Leitung darf', () => {
		const id = aktionSpeichern(eingabe())!;
		for (const wer of ['eltern', 'jugend'] as const) {
			anmelden(wer);
			expect(aktionSpeichern(eingabe())).toBeNull();
			expect(aktionSpeichern(eingabe({ titel: 'X' }), id)).toBeNull();
			expect(aktionLoeschen(id)).toBeNull();
		}
		expect(aktionVon(id)!.titel).toBe('Badetag');
	});
});

/** Kopie ohne Bezug zum Zustand. */
function kopie<T>(wert: T): T {
	return JSON.parse(JSON.stringify(wert)) as T;
}
