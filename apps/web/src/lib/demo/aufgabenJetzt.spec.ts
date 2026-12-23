import { beforeEach, describe, expect, it } from 'vitest';
import {
	elternAufgabenDerLeitung,
	leitungsEinzelAufgaben,
	leitungsraumAufgaben,
	startAufgaben
} from './aufgabenJetzt.svelte';
import { sachen } from '../leitung';
import { minisErledigen } from './minisErledigen.svelte';
import { anmelden } from './sitzung.svelte';
import { demo, demoZuruecksetzen, infoGelesen } from './zustand.svelte';

/*
 * „Bitte erledigen“ von Startseite und Leitungsraum als gemeinsame Quelle
 * (Rework P5, Task 2): Startseite, Leitungsraum und Glocke lesen dasselbe.
 */
const heute = '2026-10-13';

describe('startAufgaben', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('eltern');
	});

	it('Familie Berger: neue Info der Füchse, kein „Zusagen“ mehr (P9a), Dringendes vorne', () => {
		const liste = startAufgaben(heute);
		const ids = liste.map((a) => a.id);
		expect(ids).toContain('info:i-1');
		expect(liste.find((a) => a.id === 'info:i-1')?.text).toBe('Neue Info der Füchse lesen');
		expect(ids.some((id) => id.startsWith('dienst:'))).toBe(false);
		expect(ids).toContain('notfallkarte:k-jonas');
		const erstesNichtDringend = liste.findIndex((a) => !a.dringend);
		expect(liste.slice(erstesNichtDringend).some((a) => a.dringend)).toBe(false);
	});

	it('gelesene Info verschwindet, Kinder-Filter grenzt ein', () => {
		infoGelesen('i-1');
		expect(startAufgaben(heute).map((a) => a.id)).not.toContain('info:i-1');
		const nurLena = startAufgaben(heute, 'k-lena').map((a) => a.id);
		expect(nurLena.some((id) => id.endsWith(':Jonas') || id.endsWith(':k-jonas'))).toBe(false);
	});

	it('Jugendliche bekommen keine Info-Aufgaben', () => {
		anmelden('jugend');
		expect(startAufgaben(heute).some((a) => a.id.startsWith('info:'))).toBe(false);
	});
});

describe('leitungsraumAufgaben', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('leitung');
		demo.rolle = 'leitung';
	});

	it('Katrin: Anwesenheit, wartende Anmeldung und Wechsel-Anfrage der Füchse', () => {
		const ids = leitungsraumAufgaben(heute).map((a) => a.id);
		expect(ids).toContain('anwesenheit');
		expect(ids).toContain('anmeldungen');
		expect(ids).toContain('wechsel');
		// Löschanfragen nur für Verantwortliche und Admin.
		expect(ids).not.toContain('loeschanfragen');
	});

	it('eingeschränkte GL: ohne Recht keine Anwesenheits-Aufgabe', () => {
		demo.personen.find((p) => p.id === 'p-katrin')!.eingeschraenkt = ['anwesenheit'];
		expect(leitungsraumAufgaben(heute).map((a) => a.id)).not.toContain('anwesenheit');
	});

	it('Admin: Löschanfragen statt Füchse-Aufgaben', () => {
		anmelden('admin');
		demo.rolle = 'leitung';
		const ids = leitungsraumAufgaben(heute).map((a) => a.id);
		expect(ids.some((id) => id.startsWith('loeschanfragen'))).toBe(true);
		expect(ids).not.toContain('anwesenheit');
	});
});

describe('F1 (#146): Minis-Aufgaben zählen wie „Bitte erledigen“', () => {
	const MINIS_IDS = [
		'vertretung',
		'frei',
		'wer-war-da',
		'extra-meldungen',
		'extra-absprung',
		'gewand',
		'abschied'
	];
	const minisSumme = () =>
		leitungsraumAufgaben(heute)
			.filter((a) => MINIS_IDS.includes(a.id))
			.reduce((summe, a) => summe + Number(/\d+/.exec(a.text)?.[0] ?? 0), 0);
	const gewandMeldung = () =>
		demo.minisGewandMeldungen.push({
			id: 'gw-test',
			miniId: 'k-hannah',
			am: '2026-10-12T18:00'
		});

	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('minis');
		demo.rolle = 'leitung';
	});

	it('Sarah: die Summe der Minis-Zeilen ist die Zahl der Seite', () => {
		expect(minisSumme()).toBe(minisErledigen().length);
		gewandMeldung();
		expect(leitungsraumAufgaben(heute).map((a) => a.id)).toContain('gewand');
		expect(minisSumme()).toBe(minisErledigen().length);
	});

	it('Katrin (ohne Minis-Verantwortung): keine Minis-Zeilen', () => {
		anmelden('leitung');
		demo.rolle = 'leitung';
		gewandMeldung();
		expect(leitungsraumAufgaben(heute).filter((a) => MINIS_IDS.includes(a.id))).toEqual([]);
	});
});

describe('elternAufgabenDerLeitung (Review W1)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		anmelden('leitung');
		demo.rolle = 'leitung';
	});

	it('Katrin (Mutter von Ben): Info der Füchse, gelesen verschwindet sie', () => {
		expect(elternAufgabenDerLeitung(heute).map((a) => a.id)).toContain('info:i-1');
		infoGelesen('i-1');
		expect(elternAufgabenDerLeitung(heute).map((a) => a.id)).not.toContain('info:i-1');
	});

	it('Leitung ohne Eltern-Konto: leer', () => {
		anmelden('verantwortlich');
		expect(elternAufgabenDerLeitung(heute)).toEqual([]);
	});
});

describe('H9: Einzelliste und gebündelte Zeilen zählen gleich', () => {
	const tage = ['2026-10-13', '2026-11-24', '2026-12-12'];
	for (const rolle of ['leitung', 'minis', 'verantwortlich', 'admin'] as const)
		for (const tag of tage)
			it(`${rolle} am ${tag}`, () => {
				demoZuruecksetzen();
				anmelden(rolle);
				demo.rolle = 'leitung';
				const einzeln = leitungsEinzelAufgaben(tag);
				expect(einzeln.length).toBe(sachen(leitungsraumAufgaben(tag)));
				expect(new Set(einzeln.map((a) => a.id)).size).toBe(einzeln.length);
				for (const a of einzeln) expect(a.unter, a.id).not.toMatch(/undefined|nicht mehr da/);
			});

	it('Gruppenstunde ohne Programm: nur eigene Gruppen, nur mit dem Recht „planen“', () => {
		demoZuruecksetzen();
		anmelden('leitung');
		const arten = () => leitungsEinzelAufgaben(heute).map((a) => a.art);
		expect(arten()).toContain('programm');
		// Die Glocke fragt auch aus dem Familienbereich.
		demo.rolle = 'eltern';
		expect(arten()).toContain('programm');
		demo.personen.find((p) => p.id === 'p-katrin')!.eingeschraenkt = ['planen'];
		expect(arten()).not.toContain('programm');
	});
});
