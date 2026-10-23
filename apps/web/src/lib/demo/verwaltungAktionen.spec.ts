import { beforeEach, describe, expect, it } from 'vitest';
import {
	demo,
	demoZuruecksetzen,
	elternteilEinladen,
	nichtMehrDabei,
	notfallkarteOeffnen
} from './zustand.svelte';
import {
	kindLoeschen,
	loeschanfrageAblehnen,
	loeschanfrageBestaetigen,
	sichtbarerPapierkorb,
	wiederherstellen
} from './verwaltungAktionen.svelte';

const kind = (id: string) => demo.kinder.find((k) => k.id === id)!;

beforeEach(() => {
	demoZuruecksetzen();
	demo.rolle = 'leitung';
});

describe('Falsche Rolle: keine Änderung, kein Protokoll', () => {
	it('kindLoeschen: eine GL darf nicht, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-katrin'; // GL
		expect(kindLoeschen('k-lena', '2026-10-20')).toBe(false);
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna'; // Admin, aber nicht als Leitung angemeldet
		expect(kindLoeschen('k-lena', '2026-10-20')).toBe(false);
		expect(demo.kinder.some((k) => k.id === 'k-lena')).toBe(true);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('loeschanfrageBestaetigen: eine GL darf nicht, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-katrin'; // GL
		expect(loeschanfrageBestaetigen('l-max', '2026-10-20')).toBe(false);
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna'; // Admin, aber nicht als Leitung angemeldet
		expect(loeschanfrageBestaetigen('l-max', '2026-10-20')).toBe(false);
		expect(demo.loeschanfragen).toHaveLength(1);
		expect(demo.kinder.some((k) => k.id === 'k-max')).toBe(true);
		expect(demo.papierkorb).toHaveLength(0);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('loeschanfrageAblehnen: eine GL darf nicht, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-katrin'; // GL
		expect(loeschanfrageAblehnen('l-max', '2026-10-20', 'Eine ausreichend lange Begründung.')).toBe(
			false
		);
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna'; // Admin, aber nicht als Leitung angemeldet
		expect(loeschanfrageAblehnen('l-max', '2026-10-20', 'Eine ausreichend lange Begründung.')).toBe(
			false
		);
		expect(demo.loeschanfragen).toHaveLength(1);
		expect(kind('k-max').loeschAblehnung).toBeUndefined();
		expect(demo.protokoll).toHaveLength(0);
	});

	it('wiederherstellen: eine GL darf nicht, eine Verantwortliche auch nicht, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-johanna';
		expect(kindLoeschen('k-lena', '2026-10-20')).toBe(true);
		const eintragId = demo.papierkorb[0].id;
		demo.ichId = 'p-katrin'; // GL
		expect(wiederherstellen(eintragId, '2026-10-20')).toBe(false);
		demo.ichId = 'p-theresa'; // Verantwortliche
		expect(wiederherstellen(eintragId, '2026-10-20')).toBe(false);
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna'; // Admin, aber nicht als Leitung angemeldet
		expect(wiederherstellen(eintragId, '2026-10-20')).toBe(false);
		expect(demo.kinder.some((k) => k.id === 'k-lena')).toBe(false);
		expect(demo.protokoll).toHaveLength(1); // nur „kind-geloescht“
	});
});

describe('kindLoeschen', () => {
	it('unbekanntes Kind ergibt false, kein Protokoll', () => {
		demo.ichId = 'p-johanna';
		expect(kindLoeschen('gibt-es-nicht', '2026-10-20')).toBe(false);
		expect(demo.protokoll).toHaveLength(0);
		expect(demo.papierkorb).toHaveLength(0);
	});

	it('löscht ein Kind und legt einen Papierkorbeintrag an', () => {
		demo.ichId = 'p-theresa'; // Verantwortliche
		expect(kindLoeschen('k-lena', '2026-10-20')).toBe(true);
		expect(demo.kinder.some((k) => k.id === 'k-lena')).toBe(false);
		expect(demo.papierkorb).toHaveLength(1);
		expect(demo.papierkorb[0]).toMatchObject({
			art: 'kind',
			geloeschtAm: '2026-10-20',
			vonId: 'p-theresa',
			vonName: 'Theresa'
		});
		expect(demo.papierkorb[0].kinder[0].kind.id).toBe('k-lena');
	});

	it('Protokoll: Kindname im Eintrag, alte Einträge bleiben unverändert', () => {
		demo.ichId = 'p-johanna';
		notfallkarteOeffnen('k-ida');
		const alterEintrag = JSON.parse(JSON.stringify(demo.protokoll[0]));
		expect(kindLoeschen('k-lena', '2026-10-20')).toBe(true);
		expect(demo.protokoll).toHaveLength(2);
		expect(demo.protokoll[0]).toEqual(alterEintrag);
		expect(demo.protokoll[1]).toMatchObject({
			aktion: 'kind-geloescht',
			kindId: 'k-lena',
			kindName: 'Lena Berger'
		});
	});
});

describe('loeschanfrageBestaetigen', () => {
	it('unbekannte ID ergibt false', () => {
		demo.ichId = 'p-johanna';
		expect(loeschanfrageBestaetigen('gibt-es-nicht', '2026-10-20')).toBe(false);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('löscht das Kind der Anfrage, die Anfrage verschwindet', () => {
		demo.ichId = 'p-johanna';
		expect(loeschanfrageBestaetigen('l-max', '2026-10-20')).toBe(true);
		expect(demo.kinder.some((k) => k.id === 'k-max')).toBe(false);
		expect(demo.loeschanfragen).toHaveLength(0);
		expect(demo.papierkorb).toHaveLength(1);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'loeschung-bestaetigt',
			kindId: 'k-max'
		});
	});
});

describe('loeschanfrageAblehnen', () => {
	it('Eltern-Antrag ohne Begründung ergibt false, nichts ändert sich', () => {
		demo.ichId = 'p-johanna';
		expect(loeschanfrageAblehnen('l-max', '2026-10-20')).toBe(false);
		expect(demo.loeschanfragen).toHaveLength(1);
		expect(kind('k-max').loeschAblehnung).toBeUndefined();
		expect(demo.protokoll).toHaveLength(0);
	});

	it('Eltern-Antrag mit zu kurzer Begründung ergibt false', () => {
		demo.ichId = 'p-johanna';
		expect(loeschanfrageAblehnen('l-max', '2026-10-20', 'zu kurz')).toBe(false);
		expect(demo.loeschanfragen).toHaveLength(1);
	});

	it('Eltern-Antrag mit gültiger Begründung: loeschAblehnung gesetzt, Anfrage weg', () => {
		demo.ichId = 'p-johanna';
		expect(
			loeschanfrageAblehnen('l-max', '2026-10-20', '  Das Kind bleibt vorerst angemeldet.  ')
		).toBe(true);
		expect(demo.loeschanfragen).toHaveLength(0);
		expect(kind('k-max').loeschAblehnung).toEqual({
			am: '2026-10-20',
			vonName: 'Johanna',
			begruendung: 'Das Kind bleibt vorerst angemeldet.'
		});
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'loeschung-abgelehnt', kindId: 'k-max' });
		// Nie der Inhalt im Protokoll (global constraints): auch keine Begründung.
		expect(JSON.stringify(demo.protokoll)).not.toContain('bleibt vorerst');
	});

	it('"nicht mehr dabei" entsperrt das Kind, eine Begründung wird ignoriert', () => {
		demo.ichId = 'p-sarah'; // GL Wichtel darf melden
		expect(nichtMehrDabei('k-ida', 'wichtel', '2026-10-18')).toBe(true);
		const anfrage = demo.loeschanfragen.find((l) => l.kindId === 'k-ida')!;
		demo.ichId = 'p-johanna'; // Admin lehnt ab
		expect(loeschanfrageAblehnen(anfrage.id, '2026-10-20', 'wird ignoriert')).toBe(true);
		const ida = kind('k-ida');
		expect(ida.status).toBe('aktiv');
		expect(ida.gruppen).toEqual([]);
		expect(demo.loeschanfragen.some((l) => l.id === anfrage.id)).toBe(false);
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'loeschung-abgelehnt', kindId: 'k-ida' });
	});

	it('unbekannte ID ergibt false', () => {
		demo.ichId = 'p-johanna';
		expect(loeschanfrageAblehnen('gibt-es-nicht', '2026-10-20')).toBe(false);
	});
});

describe('wiederherstellen', () => {
	it('unbekannte ID ergibt false', () => {
		demo.ichId = 'p-johanna';
		expect(wiederherstellen('gibt-es-nicht', '2026-10-20')).toBe(false);
	});

	it('abgelaufener Eintrag ergibt false', () => {
		demo.ichId = 'p-johanna';
		expect(kindLoeschen('k-lena', '2026-09-01')).toBe(true);
		const eintragId = demo.papierkorb[0].id;
		expect(wiederherstellen(eintragId, '2026-10-01')).toBe(false); // Tag 30, schon abgelaufen
		expect(demo.kinder.some((k) => k.id === 'k-lena')).toBe(false);
	});

	it('löscht und stellt wieder her: derselbe Zustand für Kind, Abzeichen, Anwesenheit, fuer und Einladungen', () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		elternteilEinladen('k-lena', '2026-10-05');
		demo.anwesenheit['w-1009'] = [...demo.anwesenheit['w-1009'], 'k-lena'];
		demo.rolle = 'leitung';
		demo.ichId = 'p-johanna';

		const projektion = () => ({
			kind: JSON.parse(JSON.stringify(kind('k-lena'))),
			abzeichen: JSON.parse(JSON.stringify(demo.abzeichen['k-lena'] ?? [])),
			anwesenheit: Object.entries(demo.anwesenheit)
				.filter(([, ks]) => ks.includes('k-lena'))
				.map(([terminId]) => terminId)
				.sort(),
			fuer: demo.termine
				.filter((t) => t.fuer?.includes('k-lena'))
				.map((t) => t.id)
				.sort(),
			einladungen: JSON.parse(JSON.stringify(demo.einladungen.filter((e) => e.kindId === 'k-lena')))
		});
		const vorher = projektion();

		expect(kindLoeschen('k-lena', '2026-10-20')).toBe(true);
		expect(demo.kinder.some((k) => k.id === 'k-lena')).toBe(false);
		const eintragId = demo.papierkorb[0].id;
		expect(wiederherstellen(eintragId, '2026-10-20')).toBe(true);

		expect(projektion()).toEqual(vorher);
		expect(demo.papierkorb).toHaveLength(0);
	});

	it('ein Kind, dessen Gruppe inzwischen gelöscht wurde: ohne diese Gruppe, „Nicht zugeordnet“', () => {
		demo.ichId = 'p-johanna';
		expect(kindLoeschen('k-lena', '2026-10-20')).toBe(true);
		const eintragId = demo.papierkorb[0].id;
		demo.gruppen = demo.gruppen.filter((g) => g.id !== 'fuechse');
		expect(wiederherstellen(eintragId, '2026-10-20')).toBe(true);
		const lena = kind('k-lena');
		expect(lena.gruppen).toEqual([]);
		expect(lena.status).toBe('aktiv');
	});

	it('ein Wechsel kommt zurück, wenn beide beteiligten Gruppen noch existieren', () => {
		demo.ichId = 'p-johanna';
		expect(kindLoeschen('k-ida', '2026-10-20')).toBe(true);
		expect(demo.wechsel).toEqual([]);
		const eintragId = demo.papierkorb[0].id;
		expect(wiederherstellen(eintragId, '2026-10-20')).toBe(true);
		expect(demo.wechsel).toHaveLength(1);
		expect(demo.wechsel[0].kindId).toBe('k-ida');
	});

	it('ein Wechsel kommt nicht zurück, wenn eine beteiligte Gruppe inzwischen gelöscht wurde', () => {
		demo.ichId = 'p-johanna';
		expect(kindLoeschen('k-ida', '2026-10-20')).toBe(true);
		const eintragId = demo.papierkorb[0].id;
		demo.gruppen = demo.gruppen.filter((g) => g.id !== 'wichtel');
		expect(wiederherstellen(eintragId, '2026-10-20')).toBe(true);
		expect(demo.wechsel).toEqual([]);
	});

	it('eine Einladung kommt nicht zurück, wenn das Kind danach „Nicht zugeordnet“ ist', () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		elternteilEinladen('k-lena', '2026-10-01');
		demo.rolle = 'leitung';
		demo.ichId = 'p-johanna';
		expect(kindLoeschen('k-lena', '2026-10-20')).toBe(true);
		const eintragId = demo.papierkorb[0].id;
		demo.gruppen = demo.gruppen.filter((g) => g.id !== 'fuechse');
		expect(wiederherstellen(eintragId, '2026-10-20')).toBe(true);
		expect(demo.einladungen).toEqual([]);
		expect(kind('k-lena').gruppen).toEqual([]);
	});

	it('ist die Kind-ID schon vergeben, ändert sich nichts', () => {
		demo.ichId = 'p-johanna';
		expect(kindLoeschen('k-lena', '2026-10-20')).toBe(true);
		const eintragId = demo.papierkorb[0].id;
		const platzhalter = { ...kind('k-ida'), id: 'k-lena' };
		demo.kinder.push(platzhalter);
		const vorher = JSON.parse(JSON.stringify(demo.kinder));
		expect(wiederherstellen(eintragId, '2026-10-20')).toBe(false);
		expect(demo.papierkorb).toHaveLength(1);
		expect(JSON.parse(JSON.stringify(demo.kinder))).toEqual(vorher);
	});

	it('Verantwortliche darf nicht wiederherstellen, der Admin schon', () => {
		demo.ichId = 'p-johanna';
		expect(kindLoeschen('k-lena', '2026-10-20')).toBe(true);
		const eintragId = demo.papierkorb[0].id;
		demo.ichId = 'p-theresa'; // Verantwortliche
		expect(wiederherstellen(eintragId, '2026-10-20')).toBe(false);
		demo.ichId = 'p-johanna'; // Admin
		expect(wiederherstellen(eintragId, '2026-10-20')).toBe(true);
		expect(demo.kinder.some((k) => k.id === 'k-lena')).toBe(true);
	});

	it('Protokoll „wiederhergestellt“ nach erfolgreicher Wiederherstellung', () => {
		demo.ichId = 'p-johanna';
		expect(kindLoeschen('k-lena', '2026-10-20')).toBe(true);
		const eintragId = demo.papierkorb[0].id;
		expect(wiederherstellen(eintragId, '2026-10-20')).toBe(true);
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'wiederhergestellt', kindId: 'k-lena' });
	});
});

describe('sichtbarerPapierkorb', () => {
	it('versteckt abgelaufene Einträge, neueste zuerst bei den sichtbaren', () => {
		demo.ichId = 'p-johanna';
		expect(kindLoeschen('k-lena', '2026-09-01')).toBe(true); // am 2026-10-20 (Tag 49) abgelaufen
		expect(kindLoeschen('k-ida', '2026-10-15')).toBe(true); // am 2026-10-20 (Tag 5) noch sichtbar
		const sichtbar = sichtbarerPapierkorb('2026-10-20');
		expect(sichtbar.map((e) => e.kinder[0].kind.id)).toEqual(['k-ida']);
	});

	it('zeigt beide, wenn beide noch sichtbar sind, neueste zuerst', () => {
		demo.ichId = 'p-johanna';
		expect(kindLoeschen('k-lena', '2026-10-01')).toBe(true);
		expect(kindLoeschen('k-ida', '2026-10-05')).toBe(true);
		const sichtbar = sichtbarerPapierkorb('2026-10-10');
		expect(sichtbar.map((e) => e.kinder[0].kind.id)).toEqual(['k-ida', 'k-lena']);
	});
});
