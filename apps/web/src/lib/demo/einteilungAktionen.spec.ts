import { beforeEach, describe, expect, it } from 'vitest';
import { demo, demoZuruecksetzen } from './zustand.svelte';
import { kindLoeschen, rolleNehmen, wiederherstellen } from './verwaltungAktionen.svelte';
import {
	einteilbareAktionen,
	einteilungAnlegen,
	einteilungEntfernen,
	einteilungenVon,
	meineAktivenEinteilungen
} from './einteilungAktionen.svelte';
import { darfKindSehen } from '../verwaltung/rechte';

const kind = (id: string) => demo.kinder.find((k) => k.id === id)!;
const person = (id: string) => demo.personen.find((p) => p.id === id)!;
const termin = (id: string) => demo.termine.find((t) => t.id === id)!;

beforeEach(() => {
	demoZuruecksetzen();
	demo.rolle = 'leitung';
	demo.ichId = 'p-johanna'; // Admin, darf einteilen
});

describe('einteilbareAktionen', () => {
	it('enthält nur Aktionen mit fuer, deren letzter Tag am oder nach dem Stichtag liegt, nach Beginn sortiert', () => {
		expect(einteilbareAktionen('2026-12-13').map((t) => t.id)).not.toContain('a-1212');
		expect(einteilbareAktionen('2026-12-12').map((t) => t.id)).toContain('a-1212');
		// Am frühesten Stichtag der Demo sind beide noch offen, a-1107 zuerst.
		expect(einteilbareAktionen('2026-10-13').map((t) => t.id)).toEqual(['a-1107', 'a-1212']);
	});

	it('eine leer gewordene fuer-Liste zählt nicht mehr als einteilbar', () => {
		// kindLoeschen entfernt Lena auch aus termin.fuer (a-1107 hat nur sie).
		expect(kindLoeschen('k-lena', '2026-10-13')).toBe(true);
		expect(einteilbareAktionen('2026-10-13').map((t) => t.id)).not.toContain('a-1107');
	});
});

describe('einteilungAnlegen', () => {
	it('kopiert die angemeldeten Kinder und setzt von/bis auf die Termin-Tage (Vorlauf 0)', () => {
		const id = einteilungAnlegen('p-katrin', 'a-1212', 0);
		expect(id).not.toBeNull();
		const e = demo.einteilungen.find((x) => x.id === id)!;
		expect(e).toMatchObject({
			personId: 'p-katrin',
			kinder: ['k-lena', 'k-jonas'],
			von: '2026-12-12',
			bis: '2026-12-12',
			aktionId: 'a-1212'
		});
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'einteilung-angelegt',
			zielPersonId: 'p-katrin'
		});
	});

	it('doppelt anlegen ergibt null, keine zweite Einteilung', () => {
		expect(einteilungAnlegen('p-katrin', 'a-1212')).not.toBeNull();
		expect(einteilungAnlegen('p-katrin', 'a-1212')).toBeNull();
		expect(demo.einteilungen).toHaveLength(1);
	});

	it('ein Termin ohne fuer ergibt null (keine Gruppenstunde, aber auch eine Aktion ohne/mit leerem fuer)', () => {
		expect(einteilungAnlegen('p-katrin', 'f-1023')).toBeNull(); // keine Aktion
		termin('a-1107').fuer = undefined;
		expect(einteilungAnlegen('p-katrin', 'a-1107')).toBeNull();
		termin('a-1107').fuer = [];
		expect(einteilungAnlegen('p-katrin', 'a-1107')).toBeNull();
		expect(demo.einteilungen).toHaveLength(0);
	});

	it('eine Verantwortliche als Ziel ergibt null', () => {
		expect(einteilungAnlegen('p-theresa', 'a-1212')).toBeNull();
		expect(demo.einteilungen).toHaveLength(0);
	});

	it('ein unbekanntes Ziel oder ein unbekannter Termin ergibt null', () => {
		expect(einteilungAnlegen('gibt-es-nicht', 'a-1212')).toBeNull();
		expect(einteilungAnlegen('p-katrin', 'gibt-es-nicht')).toBeNull();
	});

	it('eine GL darf nicht, auch nicht ohne Leitungsrolle (Katrin als GL legt an)', () => {
		demo.ichId = 'p-katrin'; // GL, keine Verwaltung
		expect(einteilungAnlegen('p-sarah', 'a-1212')).toBeNull();
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna';
		expect(einteilungAnlegen('p-sarah', 'a-1212')).toBeNull();
		expect(demo.einteilungen).toHaveLength(0);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('nur IDs kommen rein, die es in demo.kinder gibt (fremdes Kind in fuer)', () => {
		termin('a-1212').fuer = ['k-lena', 'gibt-es-nicht'];
		const id = einteilungAnlegen('p-katrin', 'a-1212')!;
		expect(demo.einteilungen.find((e) => e.id === id)!.kinder).toEqual(['k-lena']);
	});
});

describe('einteilungAnlegen mit Vorlauf (Paket 5c Task 1)', () => {
	it('Standard 7 Tage: von liegt eine Woche vor dem Start, bis bleibt der letzte Tag', () => {
		const id = einteilungAnlegen('p-katrin', 'a-1212')!;
		expect(demo.einteilungen.find((e) => e.id === id)).toMatchObject({
			von: '2026-12-05',
			bis: '2026-12-12',
			vorlaufTage: 7
		});
	});

	it('Vorlauf 7: am Tag von sichtbar, am Tag davor nicht', () => {
		termin('a-1107').fuer = ['k-jakob']; // Wichtel, nicht Katrins Füchse
		expect(einteilungAnlegen('p-katrin', 'a-1107', 7)).not.toBeNull(); // Start 07.11.
		const katrin = person('p-katrin');
		const jakob = kind('k-jakob');
		expect(darfKindSehen(katrin, jakob, demo.gruppen, demo.einteilungen, '2026-10-30')).toBe(false);
		expect(darfKindSehen(katrin, jakob, demo.gruppen, demo.einteilungen, '2026-10-31')).toBe(true);
		demo.ichId = 'p-katrin';
		expect(meineAktivenEinteilungen('2026-10-30')).toHaveLength(0);
		expect(meineAktivenEinteilungen('2026-10-31')).toHaveLength(1);
	});

	it('Vorlauf 0 wie bisher: von ist der Starttag', () => {
		const id = einteilungAnlegen('p-katrin', 'a-1107', 0)!;
		expect(demo.einteilungen.find((e) => e.id === id)).toMatchObject({
			von: '2026-11-07',
			bis: '2026-11-07',
			vorlaufTage: 0
		});
	});

	it('Vorlauf 30 geht, über den Monatswechsel', () => {
		const id = einteilungAnlegen('p-katrin', 'a-1212', 30)!;
		expect(demo.einteilungen.find((e) => e.id === id)!.von).toBe('2026-11-12');
	});

	it('31, -1, Kommazahlen und NaN ergeben null, ohne Änderung und Protokoll', () => {
		for (const tage of [31, -1, 2.5, Number.NaN, Number.POSITIVE_INFINITY]) {
			expect(einteilungAnlegen('p-katrin', 'a-1212', tage)).toBeNull();
		}
		expect(demo.einteilungen).toHaveLength(0);
		expect(demo.protokoll).toHaveLength(0);
	});
});

describe('einteilungEntfernen', () => {
	it('protokolliert vor dem Entfernen und entfernt dann', () => {
		const id = einteilungAnlegen('p-katrin', 'a-1212')!;
		expect(einteilungEntfernen(id)).toBe(true);
		expect(demo.einteilungen).toHaveLength(0);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'einteilung-entfernt',
			zielPersonId: 'p-katrin'
		});
	});

	it('eine unbekannte id ergibt false', () => {
		expect(einteilungEntfernen('gibt-es-nicht')).toBe(false);
	});

	it('eine GL darf nicht entfernen, auch nicht ohne Leitungsrolle', () => {
		const id = einteilungAnlegen('p-katrin', 'a-1212')!;
		demo.ichId = 'p-sarah';
		expect(einteilungEntfernen(id)).toBe(false);
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna';
		expect(einteilungEntfernen(id)).toBe(false);
		expect(demo.einteilungen).toHaveLength(1);
		// Fix L4 (Block-Review): kein zusätzlicher Protokoll-Eintrag, nur der
		// eine von einteilungAnlegen oben.
		expect(demo.protokoll).toHaveLength(1);
		expect(demo.protokoll[0].aktion).toBe('einteilung-angelegt');
	});
});

describe('einteilungenVon / meineAktivenEinteilungen', () => {
	it('einteilungenVon findet alle Einteilungen der Person', () => {
		einteilungAnlegen('p-katrin', 'a-1107');
		einteilungAnlegen('p-katrin', 'a-1212');
		expect(einteilungenVon('p-katrin')).toHaveLength(2);
		expect(einteilungenVon('p-sarah')).toHaveLength(0);
	});

	it('meineAktivenEinteilungen zeigt nur die der angemeldeten Person, die am Stichtag gelten', () => {
		einteilungAnlegen('p-katrin', 'a-1212', 0); // von/bis 2026-12-12
		demo.ichId = 'p-katrin';
		expect(meineAktivenEinteilungen('2026-12-11')).toHaveLength(0);
		const aktiv = meineAktivenEinteilungen('2026-12-12');
		expect(aktiv).toHaveLength(1);
		expect(aktiv[0].termin?.id).toBe('a-1212');
		expect(meineAktivenEinteilungen('2026-12-13')).toHaveLength(0);
	});
});

describe('darfKindSehen über eine Einteilung (Paket 5b Task 3)', () => {
	it('ein Kind aus einer anderen Gruppe ist nur während der Einteilung sichtbar', () => {
		// Jakob gehört zu den Wichteln, nicht zu Katrins Füchsen. Mehrtägig, damit
		// von und bis unterschiedliche Tage sind (a-1107 ist sonst eintägig).
		termin('a-1107').start = '2026-11-06T08:30';
		termin('a-1107').ende = '2026-11-08T17:00';
		termin('a-1107').fuer = ['k-jakob'];
		einteilungAnlegen('p-katrin', 'a-1107', 0);

		const katrin = person('p-katrin');
		const jakob = kind('k-jakob');
		expect(darfKindSehen(katrin, jakob, demo.gruppen, demo.einteilungen, '2026-11-05')).toBe(false);
		expect(darfKindSehen(katrin, jakob, demo.gruppen, demo.einteilungen, '2026-11-06')).toBe(true);
		expect(darfKindSehen(katrin, jakob, demo.gruppen, demo.einteilungen, '2026-11-08')).toBe(true);
		expect(darfKindSehen(katrin, jakob, demo.gruppen, demo.einteilungen, '2026-11-09')).toBe(false);
	});
});

describe('Zustandsketten Z6/Z7 (Paket 5b Task 3)', () => {
	it('Z6: Einteilung verschwindet, wenn die Person die Leitungsrolle verliert (rolleNehmen)', () => {
		einteilungAnlegen('p-katrin', 'a-1212');
		expect(einteilungenVon('p-katrin')).toHaveLength(1);
		expect(rolleNehmen('p-katrin')).toBe(true);
		expect(einteilungenVon('p-katrin')).toHaveLength(0);
	});

	it('Z7: Ein gelöschtes und wiederhergestelltes Kind steht wieder in der Einteilung', () => {
		const id = einteilungAnlegen('p-katrin', 'a-1212')!;
		expect(demo.einteilungen.find((e) => e.id === id)!.kinder).toContain('k-lena');

		expect(kindLoeschen('k-lena', '2026-12-10')).toBe(true);
		expect(demo.einteilungen.find((e) => e.id === id)!.kinder).not.toContain('k-lena');

		const eintragId = demo.papierkorb[0].id;
		expect(wiederherstellen(eintragId, '2026-12-11')).toBe(true);
		expect(demo.einteilungen.find((e) => e.id === id)!.kinder).toContain('k-lena');
	});
});
