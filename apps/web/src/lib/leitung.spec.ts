import { describe, expect, it } from 'vitest';
import { aktionen } from './demo/aktionen';
import { dienstplan, tauschboerse } from './demo/minis';
import { termine } from './demo/termine';
import {
	anwesenheitOffen,
	aufgaben,
	freieDienste,
	offeneAnmeldungen,
	tagPlus,
	termineDerWoche,
	wartendeTausche
} from './leitung';

describe('Leitung: Kennzahlen', () => {
	it('rechnet Tage über das Monatsende', () => {
		expect(tagPlus('2026-10-30', 3)).toBe('2026-11-02');
	});

	it('zählt die Termine der nächsten sieben Tage', () => {
		const woche = termineDerWoche(termine, '2026-10-14');
		expect(woche.map((t) => t.id)).toEqual(['f-1016', 'w-1016', 'm-1017', 'm-1018']);
	});

	it('findet freie Mini-Dienste ab dem Stichtag', () => {
		const frei = freieDienste(dienstplan, '2026-10-14');
		expect(frei.map((f) => `${f.gottesdienst.id}:${f.index}`)).toEqual(['g-1018:4', 'g-1101:2']);
		expect(freieDienste(dienstplan, '2026-10-19')).toHaveLength(1);
	});

	it('zeigt nur Tausche, bei denen sich jemand gemeldet hat', () => {
		expect(wartendeTausche(tauschboerse).map((t) => t.id)).toEqual(['tb-1']);
	});

	it('summiert Anmeldungen nur bei offenem Anmeldeschluss', () => {
		expect(offeneAnmeldungen(aktionen, '2026-10-14')).toBe(18 + 14 + 23);
		expect(offeneAnmeldungen(aktionen, '2026-11-15')).toBe(14 + 23);
	});

	it('findet Gruppenstunden der eigenen Gruppen ohne Anwesenheit', () => {
		const offen = anwesenheitOffen(termine, {}, ['fuechse'], '2026-10-14');
		expect(offen.map((t) => t.id)).toEqual(['f-1009']);
		expect(anwesenheitOffen(termine, { 'f-1009': [] }, ['fuechse'], '2026-10-14')).toEqual([]);
	});

	it('baut die Aufgabenliste mit Einzahl und Mehrzahl', () => {
		expect(aufgaben({ wartend: 0, frei: 0, fundGemeldet: 0 })).toEqual([]);
		expect(aufgaben({ wartend: 0, frei: 0, fundGemeldet: 0, anwesenheitOffen: 1 })[0].text).toBe(
			'Anwesenheit für 1 Gruppenstunde eintragen'
		);
		const liste = aufgaben({ wartend: 1, frei: 2, fundGemeldet: 1 });
		expect(liste.map((a) => a.text)).toEqual([
			'1 Tausch wartet auf Bestätigung',
			'2 Mini-Dienste sind noch frei',
			'1 Fundstück übergeben'
		]);
		expect(liste[0].dringend).toBe(true);
	});

	it('ergänzt Anmeldungen und Wechsel-Anfragen (Paket 3, Task 4): Anmeldung immer dringend, Wechsel nur bei Überfälligkeit', () => {
		const liste = aufgaben({
			wartend: 0,
			frei: 0,
			fundGemeldet: 0,
			anmeldungenWartend: 1,
			wechselOffen: 1
		});
		expect(liste.map((a) => a.text)).toEqual([
			'1 Anmeldung wartet auf Bestätigung',
			'1 Wechsel-Anfrage zu beantworten'
		]);
		expect(liste.every((a) => a.pfad === '/leitung/gruppe#aufnehmen')).toBe(true);
		expect(liste[0].dringend).toBe(true);
		expect(liste[1].dringend).toBeFalsy();

		const mitUeberfaelligem = aufgaben({
			wartend: 0,
			frei: 0,
			fundGemeldet: 0,
			wechselOffen: 1,
			wechselUeberfaellig: 1
		});
		expect(mitUeberfaelligem[0].dringend).toBe(true);
	});

	it('Anmeldungen und Wechsel-Anfragen in der Mehrzahl', () => {
		const liste = aufgaben({
			wartend: 0,
			frei: 0,
			fundGemeldet: 0,
			anmeldungenWartend: 2,
			wechselOffen: 3
		});
		expect(liste.map((a) => a.text)).toEqual([
			'2 Anmeldungen warten auf Bestätigung',
			'3 Wechsel-Anfragen zu beantworten'
		]);
	});

	it('Jahreswechsel-Aufgabe mit Einzahl/Mehrzahl, nie dringend', () => {
		const einzahl = aufgaben({ wartend: 0, frei: 0, fundGemeldet: 0, jahreswechsel: 1 });
		expect(einzahl).toEqual([
			{
				id: 'jahreswechsel',
				text: 'Neues Jungscharjahr: 1 Kind wächst aus der Gruppe heraus',
				pfad: '/leitung/gruppe#jahreswechsel'
			}
		]);
		const mehrzahlListe = aufgaben({ wartend: 0, frei: 0, fundGemeldet: 0, jahreswechsel: 3 });
		expect(mehrzahlListe[0].text).toBe(
			'Neues Jungscharjahr: 3 Kinder wachsen aus der Gruppe heraus'
		);
	});

	it('ohne die neuen Zähler bleibt die Liste wie zuvor', () => {
		expect(aufgaben({ wartend: 0, frei: 0, fundGemeldet: 0 })).toEqual([]);
	});
});
