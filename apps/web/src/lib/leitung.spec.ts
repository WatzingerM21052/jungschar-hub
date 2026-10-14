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
});
