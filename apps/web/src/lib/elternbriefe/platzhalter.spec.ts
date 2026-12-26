import { describe, expect, it } from 'vitest';
import { startAktionen } from '../demo/aktionen';
import type { Elternbrief } from './modell';
import {
	PLATZHALTER,
	briefWerte,
	eckWert,
	fuellen,
	jungscharjahr,
	langesDatum,
	namenListe,
	offenePlatzhalter,
	platzhalterWerte,
	type BriefKontext
} from './platzhalter';

/* Block F1: Platzhalter füllen sich aus Aktion, Lager und Empfängergruppen. */
const lager = startAktionen.find((a) => a.id === 'lager-2027')!;
const kontext: BriefKontext = {
	heute: '2026-12-19',
	aktion: lager,
	lager: { abfahrt: '2027-07-12', rueckkehr: '2027-07-18', packliste: [], tage: [] },
	gruppenNamen: ['Füchse', 'Wichtel'],
	leitung: ['Katrin', 'Michael']
};
const brief = (bausteine: Elternbrief['bausteine']): Elternbrief => ({
	id: 'b',
	vorlage: 'lager',
	titel: 'T',
	bezug: { art: 'aktion', id: 'lager-2027' },
	gruppen: ['fuechse'],
	bausteine,
	erstellt: '2026-12-19T10:00',
	von: 'Katrin',
	vonId: 'p-katrin'
});

describe('Platzhalter-Werte', () => {
	it('füllt aus Aktion, Lager, Gruppen, Pfarre und Stichtag', () => {
		const w = platzhalterWerte(kontext);
		expect(w.Aktion).toBe('Jungscharlager 2027');
		expect(w.Ort).toBe('Jungscharhaus im Mühlviertel');
		expect(w.Datum).toBe('12.–18. Juli 2027');
		expect(w.Kosten).toBe('190 € (Ermäßigung möglich, bitte ansprechen)');
		expect(w.Anmeldeschluss).toBe('31. März');
		expect(w.Gruppe).toBe('Füchse und Wichtel');
		expect(w.Leitung).toBe('Katrin und Michael');
		expect(w.Abfahrt).toBe('Montag, 12. Juli 2027');
		expect(w.Rückkehr).toBe('Sonntag, 18. Juli 2027');
		expect(w.Pfarre).toBe('Pfarre Hofkirchen an der Trattnach');
		expect(w.Jahr).toBe('2026/27');
		expect(w.Heute).toBe('19. Dezember 2026');
	});

	it('Lagertelefon kommt nie von selbst, nur wenn eingetragen', () => {
		expect(platzhalterWerte(kontext).Lagertelefon).toBeUndefined();
		const mit = { ...kontext, lager: { ...kontext.lager!, telefon: ' 0000 ' } };
		expect(platzhalterWerte(mit).Lagertelefon).toBe('0000');
	});

	it('ohne Aktion bleiben die Aktions-Platzhalter leer, Gruppe und Pfarre nicht', () => {
		const w = platzhalterWerte({ heute: '2026-12-19', gruppenNamen: ['Adler'], leitung: [] });
		expect(w.Aktion).toBeUndefined();
		expect(w.Ort).toBeUndefined();
		expect(w.Abfahrt).toBeUndefined();
		expect(w.Leitung).toBeUndefined();
		expect(w.Gruppe).toBe('Adler');
		expect(w.Pfarre).toBeDefined();
	});

	it('jeder Platzhalter hat Namen und Beispiel', () => {
		const ids = PLATZHALTER.map((p) => p.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const p of PLATZHALTER) {
			expect(p.name.length).toBeGreaterThan(2);
			expect(p.beispiel.length).toBeGreaterThan(1);
		}
	});
});

describe('Text füllen', () => {
	it('zerlegt in Teile, unbekannte Klammern bleiben Text', () => {
		expect(fuellen('Hallo {Gruppe}! {Unbekannt} {Lagertelefon}', { Gruppe: 'Füchse' })).toEqual([
			{ text: 'Hallo ' },
			{ platzhalter: 'Gruppe', wert: 'Füchse' },
			{ text: '! {Unbekannt} ' },
			{ platzhalter: 'Lagertelefon', wert: undefined }
		]);
	});

	it('Umlaut-Platzhalter und leerer Text', () => {
		expect(fuellen('{Rückkehr}', { Rückkehr: 'So' })).toEqual([
			{ platzhalter: 'Rückkehr', wert: 'So' }
		]);
		expect(fuellen('', {})).toEqual([]);
	});
});

describe('Offene Platzhalter', () => {
	it('findet sie in Text, Gruß und Eckdaten, ohne Doppelte, in Reihenfolge', () => {
		const b = brief([
			{ k: 'a', art: 'text', text: '{Lagertelefon} {Lagertelefon} {Ort}' },
			{ k: 'b', art: 'eckdaten', felder: ['telefon', 'wo'] },
			{ k: 'c', art: 'gruss', text: '{Leitung}' },
			{ k: 'd', art: 'rueckmeldung', frage: '{Aktion}' }
		]);
		expect(offenePlatzhalter(b, platzhalterWerte(kontext))).toEqual(['Lagertelefon']);
		expect(offenePlatzhalter(b, {})).toEqual(['Lagertelefon', 'Ort', 'Leitung', 'Aktion']);
	});

	it('Eckfelder zeigen auf ihre Platzhalter', () => {
		const w = platzhalterWerte(kontext);
		expect(eckWert('wann', w)).toBe('12.–18. Juli 2027');
		expect(eckWert('telefon', w)).toBeUndefined();
		expect(eckWert('fuer', w, lager)).toBe('Kinder von 8 bis 13 Jahren');
		expect(eckWert('fuer', w)).toBe('Füchse und Wichtel');
	});
});

describe('Hilfen', () => {
	it('Jungscharjahr wechselt im September', () => {
		expect(jungscharjahr('2026-08-31')).toBe('2025/26');
		expect(jungscharjahr('2026-09-01')).toBe('2026/27');
		expect(jungscharjahr('2099-12-01')).toBe('2099/00');
	});

	it('Namenliste', () => {
		expect(namenListe([])).toBe('');
		expect(namenListe(['A'])).toBe('A');
		expect(namenListe(['A', 'B'])).toBe('A und B');
		expect(namenListe(['A', 'B', 'C'])).toBe('A, B und C');
	});

	it('langes Datum, mit und ohne Wochentag', () => {
		expect(langesDatum('2027-07-12')).toBe('Montag, 12. Juli 2027');
		expect(langesDatum('2027-07-12', false)).toBe('12. Juli 2027');
	});
});

describe('Eigene Werte', () => {
	it('gehen vor den Daten, leere und unbekannte zählen nicht', () => {
		const w = briefWerte(
			{ werte: { Lagertelefon: ' 0000 ', Ort: '  ', ['Quatsch' as never]: 'x' } },
			kontext
		);
		expect(w.Lagertelefon).toBe('0000');
		expect(w.Ort).toBe('Jungscharhaus im Mühlviertel');
		expect(Object.keys(w)).not.toContain('Quatsch');
	});
});
