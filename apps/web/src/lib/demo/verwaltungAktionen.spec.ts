import { beforeEach, describe, expect, it } from 'vitest';
import {
	demo,
	demoZuruecksetzen,
	elternteilEinladen,
	nichtMehrDabei,
	notfallkarteOeffnen
} from './zustand.svelte';
import {
	eingehendeWechselAnsicht,
	gruppeOhneLeitung,
	nichtZugeordneteKinder
} from './auswahl.svelte';
import {
	aufloesungBeantragen,
	aufloesungBestaetigen,
	aufloesungWiederherstellen,
	aufloesungZurueckziehen,
	glEntfernen,
	glErnennen,
	gruppeAnlegen,
	gruppeAufloesenDirekt,
	gruppeSamtKindernLoeschen,
	kindLoeschen,
	leereGruppeLoeschen,
	loeschanfrageAblehnen,
	loeschanfrageBestaetigen,
	massenHinweisGesehen,
	personAnlegen,
	rolleNehmen,
	sichtbarerPapierkorb,
	stufeSetzen,
	verwaltungAnfragenAnzahl,
	wiederherstellen
} from './verwaltungAktionen.svelte';

import type { Papierkorbeintrag } from '../verwaltung/modell';

const kind = (id: string) => demo.kinder.find((k) => k.id === id)!;
const gruppe = (id: string) => demo.gruppen.find((g) => g.id === id)!;
const person = (id: string) => demo.personen.find((p) => p.id === id)!;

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

	const gueltigeEingabe = { name: 'Igel', symbol: '🦔', alterVon: 7, alterBis: 9 };

	it('gruppeAnlegen: eine GL darf nicht, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-katrin';
		expect(gruppeAnlegen(gueltigeEingabe)).toBeNull();
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna';
		expect(gruppeAnlegen(gueltigeEingabe)).toBeNull();
		expect(demo.gruppen).toHaveLength(3);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('leereGruppeLoeschen: eine GL darf nicht, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-maria'; // GL von Adler (leer)
		expect(leereGruppeLoeschen('adler', '2026-10-20')).toBe(false);
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna';
		expect(leereGruppeLoeschen('adler', '2026-10-20')).toBe(false);
		expect(demo.gruppen.some((g) => g.id === 'adler')).toBe(true);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('aufloesungBeantragen: weder die GL einer fremden Gruppe noch jemand ohne Leitungsrolle darf', () => {
		demo.ichId = 'p-sarah'; // GL Wichtel, nicht Füchse
		expect(aufloesungBeantragen('fuechse', { art: 'herausnehmen' }, '2026-10-20')).toBe(false);
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna';
		expect(aufloesungBeantragen('fuechse', { art: 'herausnehmen' }, '2026-10-20')).toBe(false);
		expect(demo.aufloesungen).toHaveLength(0);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('aufloesungBeantragen (Paket 5b Task 2): das Recht „herausnehmen“ fehlt → false, ohne Einschränkung schon', () => {
		demo.ichId = 'p-katrin'; // GL Füchse
		person('p-katrin').eingeschraenkt = ['herausnehmen'];
		expect(aufloesungBeantragen('fuechse', { art: 'herausnehmen' }, '2026-10-20')).toBe(false);
		expect(demo.aufloesungen).toHaveLength(0);
		expect(demo.protokoll).toHaveLength(0);

		person('p-katrin').eingeschraenkt = undefined;
		expect(aufloesungBeantragen('fuechse', { art: 'herausnehmen' }, '2026-10-20')).toBe(true);
	});

	it('aufloesungZurueckziehen: weder eine fremde Person noch jemand ohne Leitungsrolle darf', () => {
		demo.ichId = 'p-katrin'; // GL Füchse, beantragt
		expect(aufloesungBeantragen('fuechse', { art: 'herausnehmen' }, '2026-10-20')).toBe(true);
		const id = demo.aufloesungen[0].id;
		demo.ichId = 'p-sarah'; // GL Wichtel, nicht die Antragstellerin
		expect(aufloesungZurueckziehen(id)).toBe(false);
		demo.rolle = 'eltern';
		demo.ichId = 'p-katrin';
		expect(aufloesungZurueckziehen(id)).toBe(false);
		expect(demo.aufloesungen).toHaveLength(1);
		expect(demo.protokoll).toHaveLength(1); // nur „aufloesung-beantragt“
	});

	it('aufloesungWiederherstellen: Rückgängig legt dieselbe Anfrage wieder hin, nur einmal', () => {
		demo.ichId = 'p-katrin';
		expect(aufloesungBeantragen('fuechse', { art: 'herausnehmen' }, '2026-10-20')).toBe(true);
		const kopie = { ...demo.aufloesungen[0] };
		expect(aufloesungZurueckziehen(kopie.id)).toBe(true);
		expect(demo.aufloesungen).toHaveLength(0);
		expect(aufloesungWiederherstellen(kopie)).toBe(true);
		expect(demo.aufloesungen).toEqual([kopie]);
		expect(aufloesungWiederherstellen(kopie)).toBe(false);
		// Eine fremde GL darf auch nicht wiederherstellen.
		demo.aufloesungen = [];
		demo.ichId = 'p-sarah';
		expect(aufloesungWiederherstellen(kopie)).toBe(false);
		expect(demo.aufloesungen).toHaveLength(0);
	});

	it('aufloesungBestaetigen: eine Verantwortliche darf nicht, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-johanna';
		expect(aufloesungBeantragen('fuechse', { art: 'herausnehmen' }, '2026-10-20')).toBe(true);
		const id = demo.aufloesungen[0].id;
		demo.ichId = 'p-theresa'; // Verantwortliche
		expect(aufloesungBestaetigen(id, '2026-10-20')).toBe(false);
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna';
		expect(aufloesungBestaetigen(id, '2026-10-20')).toBe(false);
		expect(demo.aufloesungen).toHaveLength(1);
		expect(demo.gruppen.some((g) => g.id === 'fuechse')).toBe(true);
		expect(demo.protokoll).toHaveLength(1); // nur „aufloesung-beantragt“
	});

	it('gruppeAufloesenDirekt: eine Verantwortliche darf nicht, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-theresa';
		expect(gruppeAufloesenDirekt('fuechse', { art: 'herausnehmen' }, '2026-10-20')).toBe(false);
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna';
		expect(gruppeAufloesenDirekt('fuechse', { art: 'herausnehmen' }, '2026-10-20')).toBe(false);
		expect(demo.gruppen.some((g) => g.id === 'fuechse')).toBe(true);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('gruppeSamtKindernLoeschen: eine Verantwortliche darf nicht, auch nicht ohne Leitungsrolle', () => {
		const bestaetigung = { gruppenname: 'Füchse', passwort: 'geheim' };
		demo.ichId = 'p-theresa';
		expect(gruppeSamtKindernLoeschen('fuechse', bestaetigung, '2026-10-20')).toBe(false);
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna';
		expect(gruppeSamtKindernLoeschen('fuechse', bestaetigung, '2026-10-20')).toBe(false);
		expect(demo.gruppen.some((g) => g.id === 'fuechse')).toBe(true);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('massenHinweisGesehen: eine GL darf nicht, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-johanna';
		expect(
			gruppeSamtKindernLoeschen(
				'fuechse',
				{ gruppenname: 'Füchse', passwort: 'geheim' },
				'2026-10-20'
			)
		).toBe(true);
		const eintragId = demo.papierkorb[0].id;
		const protokollVorher = demo.protokoll.length;
		demo.ichId = 'p-katrin';
		expect(massenHinweisGesehen(eintragId)).toBe(false);
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna';
		expect(massenHinweisGesehen(eintragId)).toBe(false);
		expect(demo.papierkorb[0].gesehenVon).toEqual(['p-johanna']);
		expect(demo.protokoll).toHaveLength(protokollVorher);
	});

	it('personAnlegen: eine GL darf nicht, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-katrin';
		expect(personAnlegen('Neue Person')).toBeNull();
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna';
		expect(personAnlegen('Neue Person')).toBeNull();
		expect(demo.personen).toHaveLength(9); // Paket 7: Veronika, P0b: Markus
		expect(demo.protokoll).toHaveLength(0);
	});

	it('glErnennen: eine GL darf nicht, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-katrin';
		expect(glErnennen('p-lukas', 'fuechse')).toBe(false);
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna';
		expect(glErnennen('p-lukas', 'fuechse')).toBe(false);
		expect(gruppe('fuechse').leitung).toEqual(['p-katrin', 'p-michael']);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('glEntfernen: eine GL darf nicht, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-katrin';
		expect(glEntfernen('p-michael', 'fuechse')).toBe(false);
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna';
		expect(glEntfernen('p-michael', 'fuechse')).toBe(false);
		expect(gruppe('fuechse').leitung).toEqual(['p-katrin', 'p-michael']);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('rolleNehmen: eine GL darf nicht, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-sarah';
		expect(rolleNehmen('p-lukas')).toBe(false);
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna';
		expect(rolleNehmen('p-lukas')).toBe(false);
		expect(demo.personen.some((p) => p.id === 'p-lukas')).toBe(true);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('stufeSetzen: eine Verantwortliche darf nicht, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-theresa';
		expect(stufeSetzen('p-katrin', 'verantwortlich')).toBe(false);
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna';
		expect(stufeSetzen('p-katrin', 'verantwortlich')).toBe(false);
		expect(person('p-katrin').stufe).toBe('gl');
		expect(demo.protokoll).toHaveLength(0);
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
		// Die Familie hat es verlangt: sofort endgültig, ohne Papierkorb (0034).
		expect(demo.papierkorb).toHaveLength(0);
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
			begruendung: 'Das Kind bleibt vorerst angemeldet.',
			antragVom: '2026-09-10'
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
		// Paket 5b Task 4: aktiv und ohne Gruppe → ohneGruppeSeit gesetzt.
		expect(ida.ohneGruppeSeit).toBe('2026-10-20');
	});

	it('Eltern-Antrag abgelehnt, Kind war inzwischen gesperrt: entsperrt, steht unter „Nicht zugeordnet“', () => {
		// Gesamt-Review F2: Max hat schon den Eltern-Antrag l-max, Sarah meldet
		// ihn „nicht mehr dabei“ (keine zweite Anfrage). Nach der Ablehnung darf
		// Max nicht gesperrt ohne Gruppe und ohne Anfrage zurückbleiben.
		const gruppeId = kind('k-max').gruppen[0];
		demo.ichId = 'p-sarah';
		expect(nichtMehrDabei('k-max', gruppeId, '2026-10-18')).toBe(true);
		expect(kind('k-max').status).toBe('gesperrt');
		expect(demo.loeschanfragen.filter((l) => l.kindId === 'k-max')).toHaveLength(1);

		demo.ichId = 'p-theresa';
		expect(
			loeschanfrageAblehnen('l-max', '2026-10-20', 'Max ist noch für das Herbstlager angemeldet.')
		).toBe(true);
		const max = kind('k-max');
		expect(max.status).toBe('aktiv');
		expect(max.gruppen).toEqual([]);
		expect(max.loeschAblehnung?.antragVom).toBe('2026-09-10');
		expect(demo.loeschanfragen.some((l) => l.kindId === 'k-max')).toBe(false);
		expect(nichtZugeordneteKinder().map((k) => k.id)).toContain('k-max');
		// Paket 5b Task 4: aktiv und ohne Gruppe → ohneGruppeSeit gesetzt.
		expect(max.ohneGruppeSeit).toBe('2026-10-20');
	});

	it('Paket 5b Task 4: war das Kind schon aktiv (kein Entsperren), bleibt ein bestehendes ohneGruppeSeit unverändert', () => {
		const clara = kind('k-clara');
		clara.gruppen = [];
		clara.ohneGruppeSeit = '2026-05-01';
		demo.loeschanfragen.push({
			id: 'l-clara-test',
			kindId: 'k-clara',
			grund: 'eltern',
			vonId: 'k-familie-x',
			vonName: 'Familie X',
			datum: '2026-10-01'
		});
		demo.ichId = 'p-johanna';
		expect(loeschanfrageAblehnen('l-clara-test', '2026-10-20', 'Bleibt vorerst angemeldet.')).toBe(
			true
		);
		expect(clara.ohneGruppeSeit).toBe('2026-05-01');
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
		// Paket 5b Task 4: ohne Gruppe nach dem Wiederherstellen → gesetzt auf
		// den Tag des Wiederherstellens.
		expect(lena.ohneGruppeSeit).toBe('2026-10-20');
	});

	it('Paket 5b Task 4: kommt das Kind mit Gruppe zurück, wird ein altes (überholtes) ohneGruppeSeit gelöscht', () => {
		demo.ichId = 'p-johanna';
		kind('k-lena').ohneGruppeSeit = '2020-01-01'; // Altlast aus einer früheren Sperrung
		expect(kindLoeschen('k-lena', '2026-10-20')).toBe(true);
		const eintragId = demo.papierkorb[0].id;
		expect(wiederherstellen(eintragId, '2026-10-21')).toBe(true); // Füchse besteht weiter
		const lena = kind('k-lena');
		expect(lena.gruppen).toEqual(['fuechse']);
		expect(lena.ohneGruppeSeit).toBeUndefined();
	});

	it('Fix L2 (Block-Review): Sondergruppen (z. B. minis) kommen beim Wiederherstellen zurück', () => {
		demo.ichId = 'p-johanna';
		expect(kind('k-jonas').gruppen).toEqual(['fuechse', 'minis']);
		expect(kindLoeschen('k-jonas', '2026-10-20')).toBe(true);
		const eintragId = demo.papierkorb[0].id;
		expect(wiederherstellen(eintragId, '2026-10-21')).toBe(true);
		const jonas = kind('k-jonas');
		expect(jonas.gruppen).toEqual(['fuechse', 'minis']);
		expect(jonas.ohneGruppeSeit).toBeUndefined();
	});

	it('Fix L2 (Block-Review): ein Kind nur in einer Sondergruppe bekommt beim Wiederherstellen kein ohneGruppeSeit', () => {
		demo.ichId = 'p-johanna';
		kind('k-hannah').gruppen = ['minis'];
		expect(kindLoeschen('k-hannah', '2026-10-20')).toBe(true);
		const eintragId = demo.papierkorb[0].id;
		expect(wiederherstellen(eintragId, '2026-10-21')).toBe(true);
		const hannah = kind('k-hannah');
		expect(hannah.gruppen).toEqual(['minis']);
		expect(hannah.ohneGruppeSeit).toBeUndefined();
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

	// Task 2, deferred minor: `art: 'gruppe'` (hier über die Massen-Löschung
	// erzeugt, da sie in Task 2 noch nicht existierte).
	describe('art: "gruppe" (Massen-Löschung)', () => {
		it('Gruppen-ID schon vergeben: false, nichts ändert sich', () => {
			demo.ichId = 'p-johanna';
			expect(
				gruppeSamtKindernLoeschen(
					'fuechse',
					{ gruppenname: 'Füchse', passwort: 'geheim' },
					'2026-10-20'
				)
			).toBe(true);
			const eintragId = demo.papierkorb[0].id;
			demo.gruppen.push({
				id: 'fuechse',
				name: 'Platzhalter',
				alterVon: 0,
				alterBis: 1,
				leitung: []
			});
			const gruppenVorher = JSON.parse(JSON.stringify(demo.gruppen));
			const kinderVorher = JSON.parse(JSON.stringify(demo.kinder));
			expect(wiederherstellen(eintragId, '2026-10-20')).toBe(false);
			expect(demo.papierkorb).toHaveLength(1);
			expect(JSON.parse(JSON.stringify(demo.gruppen))).toEqual(gruppenVorher);
			expect(JSON.parse(JSON.stringify(demo.kinder))).toEqual(kinderVorher);
		});

		it('die Leitung kommt ohne inzwischen entfernte Personen zurück', () => {
			demo.ichId = 'p-johanna';
			expect(
				gruppeSamtKindernLoeschen(
					'fuechse',
					{ gruppenname: 'Füchse', passwort: 'geheim' },
					'2026-10-20'
				)
			).toBe(true);
			const eintragId = demo.papierkorb[0].id;
			expect(rolleNehmen('p-michael')).toBe(true);
			expect(wiederherstellen(eintragId, '2026-10-20')).toBe(true);
			expect(gruppe('fuechse').leitung).toEqual(['p-katrin']);
		});

		it('die wiederhergestellten Kinder behalten die gerade wiederhergestellte Gruppe', () => {
			demo.ichId = 'p-johanna';
			expect(
				gruppeSamtKindernLoeschen(
					'fuechse',
					{ gruppenname: 'Füchse', passwort: 'geheim' },
					'2026-10-20'
				)
			).toBe(true);
			const eintragId = demo.papierkorb[0].id;
			expect(wiederherstellen(eintragId, '2026-10-20')).toBe(true);
			expect(demo.gruppen.some((g) => g.id === 'fuechse')).toBe(true);
			expect(kind('k-lena').gruppen).toEqual(['fuechse']);
		});

		it('Fix L4 (Block-Review): die herausgenommenen Kinder bekommen beim Zurückgeben der Gruppe ein altes ohneGruppeSeit gelöscht', () => {
			demo.ichId = 'p-johanna';
			// Jonas hat zusätzlich „minis“ und wird darum nur herausgenommen, nicht
			// gelöscht. Simuliert eine Altlast aus einer früheren Sperrung.
			kind('k-jonas').ohneGruppeSeit = '2020-01-01';
			expect(
				gruppeSamtKindernLoeschen(
					'fuechse',
					{ gruppenname: 'Füchse', passwort: 'geheim' },
					'2026-10-20'
				)
			).toBe(true);
			const eintragId = demo.papierkorb[0].id;
			expect(wiederherstellen(eintragId, '2026-10-21')).toBe(true);
			const jonas = kind('k-jonas');
			expect(jonas.gruppen).toContain('fuechse');
			expect(jonas.ohneGruppeSeit).toBeUndefined();
		});
	});
});

describe('gruppeAnlegen', () => {
	it('ungültige Eingabe (gruppeEingabeFehler) ergibt null, nichts ändert sich', () => {
		demo.ichId = 'p-johanna';
		expect(gruppeAnlegen({ name: '', symbol: '', alterVon: 7, alterBis: 9 })).toBeNull();
		expect(demo.gruppen).toHaveLength(3);
	});

	it('legt eine Gruppe ohne Leitung an, Protokoll "gruppe-angelegt"', () => {
		demo.ichId = 'p-johanna';
		const id = gruppeAnlegen({ name: 'Igel', symbol: '🦔', alterVon: 7, alterBis: 9 });
		expect(id).toBe('igel');
		expect(gruppe('igel')).toMatchObject({
			name: 'Igel',
			symbol: '🦔',
			alterVon: 7,
			alterBis: 9,
			leitung: []
		});
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'gruppe-angelegt', gruppeId: 'igel' });
	});

	it('gruppeAnlegen("Füchse") ergibt fuechse-2, weil "fuechse" schon vergeben ist', () => {
		demo.ichId = 'p-johanna';
		const id = gruppeAnlegen({ name: 'Füchse', alterVon: 8, alterBis: 10 });
		expect(id).toBe('fuechse-2');
	});

	it('nach einer Auflösung mit "verschieben" bleibt die alte ID tabu (Wechsel zeigen noch darauf)', () => {
		demo.ichId = 'p-johanna';
		expect(
			aufloesungBeantragen('fuechse', { art: 'verschieben', zielGruppe: 'adler' }, '2026-10-20')
		).toBe(true);
		const id = demo.aufloesungen[0].id;
		expect(aufloesungBestaetigen(id, '2026-10-20')).toBe(true);
		expect(demo.gruppen.some((g) => g.id === 'fuechse')).toBe(false);
		expect(demo.wechsel.some((w) => w.vonGruppe === 'fuechse')).toBe(true); // noch offen
		// Ohne den Fix würde die neue Gruppe wieder „fuechse“ heißen und die
		// fremden Wechsel „erben“ (Sichtbarkeits-Leck).
		const neueId = gruppeAnlegen({ name: 'Füchse', alterVon: 8, alterBis: 10 });
		expect(neueId).toBe('fuechse-2');
	});

	it('eine Gruppe im Papierkorb hält ihre ID tabu, Wiederherstellen bleibt möglich', () => {
		demo.ichId = 'p-johanna';
		expect(
			gruppeSamtKindernLoeschen(
				'fuechse',
				{ gruppenname: 'Füchse', passwort: 'geheim' },
				'2026-10-20'
			)
		).toBe(true);
		const eintragId = demo.papierkorb[0].id;
		const neueId = gruppeAnlegen({ name: 'Füchse', alterVon: 8, alterBis: 10 });
		expect(neueId).toBe('fuechse-2');
		expect(wiederherstellen(eintragId, '2026-10-20')).toBe(true);
		expect(demo.gruppen.some((g) => g.id === 'fuechse')).toBe(true);
		expect(demo.gruppen.some((g) => g.id === 'fuechse-2')).toBe(true);
	});

	it('eine Sondergruppen-ID (minis) ist tabu', () => {
		demo.ichId = 'p-johanna';
		const id = gruppeAnlegen({ name: 'Minis', alterVon: 6, alterBis: 8 });
		expect(id).toBe('minis-2');
	});
});

describe('leereGruppeLoeschen', () => {
	it('unbekannte Gruppe ergibt false', () => {
		demo.ichId = 'p-johanna';
		expect(leereGruppeLoeschen('gibt-es-nicht', '2026-10-20')).toBe(false);
	});

	it('eine Gruppe mit (auch gesperrten) Kindern ergibt false, nichts ändert sich', () => {
		demo.ichId = 'p-johanna';
		kind('k-lena').status = 'gesperrt';
		expect(leereGruppeLoeschen('fuechse', '2026-10-20')).toBe(false);
		expect(demo.gruppen.some((g) => g.id === 'fuechse')).toBe(true);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('löscht eine leere Gruppe in den Papierkorb, räumt Codes/Anmeldungen/Wechsel/Anfragen auf', () => {
		demo.ichId = 'p-johanna';
		expect(aufloesungBeantragen('fuechse', { art: 'herausnehmen' }, '2026-10-01')).toBe(true);
		for (const id of [
			'k-lena',
			'k-anna',
			'k-ben',
			'k-clara',
			'k-david',
			'k-emma',
			'k-anna-k',
			'k-felix'
		]) {
			expect(kindLoeschen(id, '2026-10-02')).toBe(true);
		}
		expect(kindLoeschen('k-jonas', '2026-10-02')).toBe(true);
		expect(leereGruppeLoeschen('fuechse', '2026-10-20')).toBe(true);
		expect(demo.gruppen.some((g) => g.id === 'fuechse')).toBe(false);
		expect(demo.aufloesungen).toHaveLength(0);
		expect(demo.papierkorb.at(-1)).toMatchObject({ art: 'gruppe', kinder: [] });
		expect(demo.papierkorb.at(-1)?.gruppe?.id).toBe('fuechse');
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'gruppe-geloescht',
			gruppeId: 'fuechse'
		});
	});
});

describe('aufloesungBeantragen', () => {
	it('eine Gruppe ohne Kinder ergibt false', () => {
		demo.ichId = 'p-maria'; // GL Adler (leer)
		expect(aufloesungBeantragen('adler', { art: 'herausnehmen' }, '2026-10-20')).toBe(false);
	});

	it('verschieben in eine unbekannte oder die eigene Gruppe ergibt false', () => {
		demo.ichId = 'p-katrin';
		expect(
			aufloesungBeantragen('fuechse', { art: 'verschieben', zielGruppe: 'fuechse' }, '2026-10-20')
		).toBe(false);
		expect(
			aufloesungBeantragen(
				'fuechse',
				{ art: 'verschieben', zielGruppe: 'gibt-es-nicht' },
				'2026-10-20'
			)
		).toBe(false);
	});

	it('legt die Anfrage an, Protokoll "aufloesung-beantragt"', () => {
		demo.ichId = 'p-katrin';
		expect(aufloesungBeantragen('fuechse', { art: 'herausnehmen' }, '2026-10-20')).toBe(true);
		expect(demo.aufloesungen).toMatchObject([
			{ gruppeId: 'fuechse', wahl: { art: 'herausnehmen' }, vonId: 'p-katrin', vonName: 'Katrin' }
		]);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'aufloesung-beantragt',
			gruppeId: 'fuechse'
		});
	});

	it('höchstens eine offene Anfrage je Gruppe', () => {
		demo.ichId = 'p-katrin';
		expect(aufloesungBeantragen('fuechse', { art: 'herausnehmen' }, '2026-10-20')).toBe(true);
		expect(aufloesungBeantragen('fuechse', { art: 'nicht-mehr-dabei' }, '2026-10-21')).toBe(false);
		expect(demo.aufloesungen).toHaveLength(1);
	});

	it('auch die Verwaltung darf beantragen, selbst für eine fremde Gruppe', () => {
		demo.ichId = 'p-theresa'; // Verantwortliche, keine GL der Füchse
		expect(aufloesungBeantragen('fuechse', { art: 'herausnehmen' }, '2026-10-20')).toBe(true);
	});
});

describe('aufloesungZurueckziehen', () => {
	it('unbekannte ID ergibt false', () => {
		demo.ichId = 'p-johanna';
		expect(aufloesungZurueckziehen('gibt-es-nicht')).toBe(false);
	});

	it('wer beantragt hat, zieht zurück, Protokoll "aufloesung-zurueckgezogen"', () => {
		demo.ichId = 'p-katrin';
		expect(aufloesungBeantragen('fuechse', { art: 'herausnehmen' }, '2026-10-20')).toBe(true);
		const id = demo.aufloesungen[0].id;
		expect(aufloesungZurueckziehen(id)).toBe(true);
		expect(demo.aufloesungen).toHaveLength(0);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'aufloesung-zurueckgezogen',
			gruppeId: 'fuechse'
		});
	});

	it('die Verwaltung darf auch eine fremde Anfrage zurückziehen', () => {
		demo.ichId = 'p-katrin';
		expect(aufloesungBeantragen('fuechse', { art: 'herausnehmen' }, '2026-10-20')).toBe(true);
		const id = demo.aufloesungen[0].id;
		demo.ichId = 'p-johanna';
		expect(aufloesungZurueckziehen(id)).toBe(true);
	});
});

describe('aufloesungBestaetigen', () => {
	it('unbekannte ID ergibt false', () => {
		demo.ichId = 'p-johanna';
		expect(aufloesungBestaetigen('gibt-es-nicht', '2026-10-20')).toBe(false);
	});

	it('"verschieben": ist die Zielgruppe inzwischen verschwunden, false ohne Änderung', () => {
		demo.ichId = 'p-johanna';
		expect(
			aufloesungBeantragen('wichtel', { art: 'verschieben', zielGruppe: 'adler' }, '2026-10-20')
		).toBe(true);
		const id = demo.aufloesungen[0].id;
		expect(glEntfernen('p-maria', 'adler')).toBe(true); // irrelevant hier, nur Vorbereitung
		expect(leereGruppeLoeschen('adler', '2026-10-20')).toBe(true); // Zielgruppe verschwindet
		expect(aufloesungBestaetigen(id, '2026-10-20')).toBe(false);
		expect(demo.gruppen.some((g) => g.id === 'wichtel')).toBe(true);
		expect(kind('k-ida').gruppen).toEqual(['wichtel']);
		expect(demo.aufloesungen).toHaveLength(1);
	});

	it('"herausnehmen": ausGruppeNehmen je Kind, Gruppe weg, Anfrage weg, Protokoll "aufloesung-bestaetigt"', () => {
		demo.ichId = 'p-sarah'; // GL Wichtel
		expect(aufloesungBeantragen('wichtel', { art: 'herausnehmen' }, '2026-10-20')).toBe(true);
		const id = demo.aufloesungen[0].id;
		demo.ichId = 'p-johanna';
		expect(aufloesungBestaetigen(id, '2026-10-20')).toBe(true);
		expect(demo.gruppen.some((g) => g.id === 'wichtel')).toBe(false);
		expect(demo.aufloesungen).toHaveLength(0);
		for (const k of ['k-ida', 'k-jakob', 'k-lea', 'k-max', 'k-nora']) {
			expect(kind(k).gruppen).toEqual([]);
			expect(kind(k).status).toBe('aktiv');
			// Paket 5b Task 4: ausGruppeNehmen bekommt den Stichtag der Auflösung.
			expect(kind(k).ohneGruppeSeit).toBe('2026-10-20');
		}
		expect(demo.kinder.some((k) => k.id === 'k-ida')).toBe(true); // nicht gelöscht
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'aufloesung-bestaetigt',
			gruppeId: 'wichtel'
		});
	});

	it('"nicht-mehr-dabei": ein Kind zusätzlich bei den Minis bleibt dort und aktiv', () => {
		demo.ichId = 'p-johanna';
		expect(kind('k-jonas').gruppen).toEqual(['fuechse', 'minis']);
		expect(aufloesungBeantragen('fuechse', { art: 'nicht-mehr-dabei' }, '2026-10-20')).toBe(true);
		const id = demo.aufloesungen[0].id;
		expect(aufloesungBestaetigen(id, '2026-10-20')).toBe(true);
		expect(kind('k-jonas').gruppen).toEqual(['minis']);
		expect(kind('k-jonas').status).toBe('aktiv');
		// Ein Kind ohne weitere Gruppe wird gesperrt und bekommt eine Löschanfrage.
		expect(kind('k-lena').status).toBe('gesperrt');
		expect(demo.loeschanfragen.some((l) => l.kindId === 'k-lena')).toBe(true);
	});

	it('"verschieben": Kind verlässt die Gruppe, Wechselanfrage mit altem Gruppennamen entsteht', () => {
		demo.ichId = 'p-johanna';
		expect(
			aufloesungBeantragen('fuechse', { art: 'verschieben', zielGruppe: 'adler' }, '2026-10-20')
		).toBe(true);
		const id = demo.aufloesungen[0].id;
		expect(aufloesungBestaetigen(id, '2026-10-20')).toBe(true);
		expect(demo.gruppen.some((g) => g.id === 'fuechse')).toBe(false);
		expect(kind('k-lena').gruppen).toEqual([]);
		// Paket 5b Task 4: „verschieben“ geht nicht über ausGruppeNehmen, die
		// allgemeine Regel gilt trotzdem (aktives Kind verliert letzte Gruppe).
		expect(kind('k-lena').ohneGruppeSeit).toBe('2026-10-20');
		const wechsel = demo.wechsel.find((w) => w.kindId === 'k-lena')!;
		expect(wechsel).toMatchObject({
			vonGruppe: 'fuechse',
			nachGruppe: 'adler',
			vonId: 'p-johanna'
		});
		demo.ichId = 'p-maria'; // GL Adler
		const ansicht = eingehendeWechselAnsicht('adler', '2026-10-20');
		const lena = ansicht.find((a) => a.id === wechsel.id)!;
		expect(lena.vonGruppeName).toBe('Füchse');
	});

	it('"verschieben": jedes Kind bekommt "aus-gruppe-genommen" (mit altem Gruppennamen) und "wechsel-vorgeschlagen"', () => {
		demo.ichId = 'p-johanna';
		const kinderVorher = demo.kinder.filter((k) => k.gruppen.includes('fuechse')).map((k) => k.id);
		expect(
			aufloesungBeantragen('fuechse', { art: 'verschieben', zielGruppe: 'adler' }, '2026-10-20')
		).toBe(true);
		const id = demo.aufloesungen[0].id;
		expect(aufloesungBestaetigen(id, '2026-10-20')).toBe(true);
		for (const kindId of kinderVorher) {
			const ausGruppe = demo.protokoll.find(
				(e) => e.aktion === 'aus-gruppe-genommen' && e.kindId === kindId
			);
			const wechselVorgeschlagen = demo.protokoll.find(
				(e) => e.aktion === 'wechsel-vorgeschlagen' && e.kindId === kindId
			);
			expect(ausGruppe, kindId).toBeDefined();
			expect(ausGruppe?.gruppenNamen, kindId).toContain('Füchse'); // Schnappschuss, bevor die Gruppe verschwindet
			expect(wechselVorgeschlagen, kindId).toBeDefined();
			expect(wechselVorgeschlagen?.gruppeId).toBe('adler');
			// Reihenfolge: "aus-gruppe-genommen" kommt vor "wechsel-vorgeschlagen".
			expect(demo.protokoll.indexOf(ausGruppe!)).toBeLessThan(
				demo.protokoll.indexOf(wechselVorgeschlagen!)
			);
		}
	});

	it('"verschieben": schon in der Zielgruppe, kein Wechsel', () => {
		demo.ichId = 'p-johanna';
		kind('k-ida').gruppen = ['wichtel', 'fuechse']; // schon Ziel-Mitglied
		expect(
			aufloesungBeantragen('wichtel', { art: 'verschieben', zielGruppe: 'fuechse' }, '2026-10-20')
		).toBe(true);
		const id = demo.aufloesungen[0].id;
		expect(aufloesungBestaetigen(id, '2026-10-20')).toBe(true);
		expect(kind('k-ida').gruppen).toEqual(['fuechse']);
		expect(demo.wechsel.filter((w) => w.kindId === 'k-ida')).toEqual([]);
		// Die übrigen Wichtel ohne weitere Gruppe bekommen den Wechsel nach Füchse.
		const jakob = demo.wechsel.find((w) => w.kindId === 'k-jakob');
		expect(jakob).toMatchObject({ nachGruppe: 'fuechse', vonGruppeName: 'Wichtel' });
	});

	it('"verschieben": ein schon offener Wechsel des Kindes (aus einer anderen Gruppe) wird ersetzt', () => {
		demo.ichId = 'p-johanna';
		// Ida hat schon einen offenen Wechsel aus einer DRITTEN Gruppe (nicht die
		// aufgelöste): Das allgemeine Aufräumen in `gruppeEntfernen` (Wechsel von
		// oder zu „wichtel“) würde ihn nicht entfernen, nur das „ersetzt“ in
		// `gruppeAufloesen` darf das.
		demo.wechsel.push({
			id: 'x-ida-alt',
			kindId: 'k-ida',
			vonGruppe: 'fuechse',
			nachGruppe: 'adler',
			vonId: 'p-katrin',
			vonName: 'Katrin',
			datum: '2026-10-01'
		});
		expect(
			aufloesungBeantragen('wichtel', { art: 'verschieben', zielGruppe: 'fuechse' }, '2026-10-20')
		).toBe(true);
		const id = demo.aufloesungen[0].id;
		expect(aufloesungBestaetigen(id, '2026-10-20')).toBe(true);
		const idaWechsel = demo.wechsel.filter((w) => w.kindId === 'k-ida');
		expect(idaWechsel).toHaveLength(1);
		expect(idaWechsel[0]).toMatchObject({ vonGruppe: 'wichtel', nachGruppe: 'fuechse' });
	});
});

describe('gruppeAufloesenDirekt', () => {
	it('eine Gruppe ohne Kinder oder eine unbekannte Zielgruppe ergibt false', () => {
		demo.ichId = 'p-johanna';
		expect(gruppeAufloesenDirekt('adler', { art: 'herausnehmen' }, '2026-10-20')).toBe(false);
		expect(
			gruppeAufloesenDirekt(
				'fuechse',
				{ art: 'verschieben', zielGruppe: 'gibt-es-nicht' },
				'2026-10-20'
			)
		).toBe(false);
	});

	it('löst in einem Schritt auf, ohne liegen bleibende Anfrage', () => {
		demo.ichId = 'p-johanna';
		expect(gruppeAufloesenDirekt('wichtel', { art: 'herausnehmen' }, '2026-10-20')).toBe(true);
		expect(demo.gruppen.some((g) => g.id === 'wichtel')).toBe(false);
		expect(demo.aufloesungen).toHaveLength(0);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'aufloesung-bestaetigt',
			gruppeId: 'wichtel'
		});
	});
});

describe('gruppeSamtKindernLoeschen', () => {
	const bestaetigung = { gruppenname: 'Füchse', passwort: 'geheim' };

	it('falscher Gruppenname ändert nichts', () => {
		demo.ichId = 'p-johanna';
		expect(
			gruppeSamtKindernLoeschen(
				'fuechse',
				{ gruppenname: 'Fuechse', passwort: 'geheim' },
				'2026-10-20'
			)
		).toBe(false);
		expect(demo.gruppen.some((g) => g.id === 'fuechse')).toBe(true);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('ohne Passwort ändert nichts', () => {
		demo.ichId = 'p-johanna';
		expect(
			gruppeSamtKindernLoeschen('fuechse', { gruppenname: 'Füchse', passwort: '' }, '2026-10-20')
		).toBe(false);
		expect(demo.gruppen.some((g) => g.id === 'fuechse')).toBe(true);
	});

	it('löscht Kinder nur dieser Gruppe, nimmt Kinder mit weiteren Gruppen nur heraus', () => {
		demo.ichId = 'p-johanna';
		expect(gruppeSamtKindernLoeschen('fuechse', bestaetigung, '2026-10-20')).toBe(true);
		expect(demo.gruppen.some((g) => g.id === 'fuechse')).toBe(false);
		// Jonas war auch bei den Minis: nur herausgenommen, nicht gelöscht.
		expect(demo.kinder.some((k) => k.id === 'k-jonas')).toBe(true);
		expect(kind('k-jonas').gruppen).toEqual(['minis']);
		// Die anderen 8 Füchse: gelöscht.
		for (const id of [
			'k-lena',
			'k-anna',
			'k-ben',
			'k-clara',
			'k-david',
			'k-emma',
			'k-anna-k',
			'k-felix'
		]) {
			expect(demo.kinder.some((k) => k.id === id)).toBe(false);
		}
		const eintrag = demo.papierkorb.at(-1)!;
		expect(eintrag.art).toBe('gruppe');
		expect(eintrag.kinder).toHaveLength(8);
		expect(eintrag.gesehenVon).toEqual(['p-johanna']);
		const kindGeloescht = demo.protokoll.filter((p) => p.aktion === 'kind-geloescht');
		expect(kindGeloescht).toHaveLength(8);
		// Protokolliert vor dem Entfernen: der Name ist noch im Schnappschuss,
		// obwohl das Kind danach gelöscht ist.
		expect(kindGeloescht.some((p) => p.kindName === 'Lena Berger')).toBe(true);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'massen-loeschung',
			gruppeId: 'fuechse'
		});
	});

	it('nach Massen-Löschung und Wiederherstellen sind Gruppe und Kinder wieder da', () => {
		demo.ichId = 'p-johanna';
		expect(gruppeSamtKindernLoeschen('fuechse', bestaetigung, '2026-10-20')).toBe(true);
		const eintragId = demo.papierkorb[0].id;
		expect(wiederherstellen(eintragId, '2026-10-20')).toBe(true);
		expect(demo.gruppen.some((g) => g.id === 'fuechse')).toBe(true);
		for (const id of [
			'k-lena',
			'k-anna',
			'k-ben',
			'k-clara',
			'k-david',
			'k-emma',
			'k-anna-k',
			'k-felix'
		]) {
			expect(demo.kinder.some((k) => k.id === id)).toBe(true);
		}
	});
	it('Wiederherstellen bringt herausgenommene Kinder zurück in die Gruppe (Jonas)', () => {
		// Gesamt-Review F3: Jonas war auch bei den Minis und wurde nur herausgenommen.
		demo.ichId = 'p-johanna';
		expect(gruppeSamtKindernLoeschen('fuechse', bestaetigung, '2026-10-20')).toBe(true);
		const eintrag = demo.papierkorb[0];
		expect(eintrag.herausgenommen).toEqual(['k-jonas']);
		expect(wiederherstellen(eintrag.id, '2026-10-20')).toBe(true);
		expect(kind('k-jonas').gruppen).toEqual(['minis', 'fuechse']);
	});

	it('Wiederherstellen: ein inzwischen gesperrtes herausgenommenes Kind bekommt die Gruppe nicht zurück', () => {
		demo.ichId = 'p-johanna';
		expect(gruppeSamtKindernLoeschen('fuechse', bestaetigung, '2026-10-20')).toBe(true);
		const eintragId = demo.papierkorb[0].id;
		expect(nichtMehrDabei('k-jonas', 'minis', '2026-10-21')).toBe(true);
		expect(kind('k-jonas').status).toBe('gesperrt');
		expect(wiederherstellen(eintragId, '2026-10-21')).toBe(true);
		expect(kind('k-jonas').gruppen).toEqual([]);
	});
});

describe('massenHinweisGesehen', () => {
	it('unbekannte ID ergibt false', () => {
		demo.ichId = 'p-johanna';
		expect(massenHinweisGesehen('gibt-es-nicht')).toBe(false);
	});

	it('fügt die eigene Person zu gesehenVon hinzu, kein Protokoll', () => {
		demo.ichId = 'p-johanna';
		expect(
			gruppeSamtKindernLoeschen(
				'fuechse',
				{ gruppenname: 'Füchse', passwort: 'geheim' },
				'2026-10-20'
			)
		).toBe(true);
		const eintragId = demo.papierkorb[0].id;
		expect(demo.papierkorb[0].gesehenVon).toEqual(['p-johanna']);
		demo.ichId = 'p-theresa';
		const vorProtokoll = demo.protokoll.length;
		expect(massenHinweisGesehen(eintragId)).toBe(true);
		expect(demo.papierkorb[0].gesehenVon).toEqual(['p-johanna', 'p-theresa']);
		expect(demo.protokoll).toHaveLength(vorProtokoll);
	});
});

describe('personAnlegen', () => {
	it('leerer oder zu langer Name ergibt null', () => {
		demo.ichId = 'p-johanna';
		expect(personAnlegen('   ')).toBeNull();
		expect(personAnlegen('x'.repeat(41))).toBeNull();
		expect(demo.personen).toHaveLength(9); // Paket 7: Veronika, P0b: Markus
	});

	it('legt eine neue Person als GL an, Protokoll "person-angelegt"', () => {
		demo.ichId = 'p-johanna';
		const id = personAnlegen('  Neue Person  ');
		expect(id).not.toBeNull();
		expect(person(id!)).toMatchObject({ name: 'Neue Person', stufe: 'gl' });
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'person-angelegt', zielPersonId: id });
	});
});

describe('glErnennen', () => {
	it('unbekannte Person oder Gruppe ergibt false', () => {
		demo.ichId = 'p-johanna';
		expect(glErnennen('gibt-es-nicht', 'fuechse')).toBe(false);
		expect(glErnennen('p-lukas', 'gibt-es-nicht')).toBe(false);
	});

	it('schon GL dieser Gruppe ergibt false', () => {
		demo.ichId = 'p-johanna';
		expect(glErnennen('p-katrin', 'fuechse')).toBe(false);
	});

	it('nicht sich selbst, nie einen Admin, Verantwortliche nur durch den Admin (wie rolleNehmen)', () => {
		const vorher = [...gruppe('fuechse').leitung];
		demo.ichId = 'p-theresa';
		expect(glErnennen('p-theresa', 'fuechse')).toBe(false);
		expect(glErnennen('p-johanna', 'fuechse')).toBe(false);
		demo.personen.push({ id: 'p-zweite-v', name: 'Vera', stufe: 'verantwortlich' });
		expect(glErnennen('p-zweite-v', 'fuechse')).toBe(false);
		demo.ichId = 'p-johanna';
		expect(glErnennen('p-johanna', 'fuechse')).toBe(false);
		expect(gruppe('fuechse').leitung).toEqual(vorher);
		expect(demo.protokoll).toHaveLength(0);
		expect(glErnennen('p-zweite-v', 'fuechse')).toBe(true);
	});

	it('ernennt die GL, Protokoll "gl-ernannt"', () => {
		demo.ichId = 'p-johanna';
		expect(glErnennen('p-lukas', 'fuechse')).toBe(true);
		expect(gruppe('fuechse').leitung).toEqual(['p-katrin', 'p-michael', 'p-lukas']);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'gl-ernannt',
			gruppeId: 'fuechse',
			zielPersonId: 'p-lukas'
		});
	});
});

describe('glEntfernen', () => {
	it('war gar nicht GL dieser Gruppe: false', () => {
		demo.ichId = 'p-johanna';
		expect(glEntfernen('p-lukas', 'fuechse')).toBe(false);
	});

	it('nicht sich selbst, nie einen Admin, Verantwortliche nur durch den Admin (wie rolleNehmen)', () => {
		demo.personen.push({ id: 'p-zweite-v', name: 'Vera', stufe: 'verantwortlich' });
		gruppe('fuechse').leitung.push('p-theresa', 'p-johanna', 'p-zweite-v');
		const vorher = [...gruppe('fuechse').leitung];
		demo.ichId = 'p-theresa';
		expect(glEntfernen('p-theresa', 'fuechse')).toBe(false);
		expect(glEntfernen('p-johanna', 'fuechse')).toBe(false);
		expect(glEntfernen('p-zweite-v', 'fuechse')).toBe(false);
		demo.ichId = 'p-johanna';
		expect(glEntfernen('p-johanna', 'fuechse')).toBe(false);
		expect(gruppe('fuechse').leitung).toEqual(vorher);
		expect(demo.protokoll).toHaveLength(0);
		expect(glEntfernen('p-zweite-v', 'fuechse')).toBe(true);
	});

	it('eine nicht mehr vorhandene Person lässt sich weiter austragen', () => {
		gruppe('fuechse').leitung.push('p-weg');
		demo.ichId = 'p-theresa';
		expect(glEntfernen('p-weg', 'fuechse')).toBe(true);
	});

	it('entfernt die letzte GL erlaubt, die Gruppe steht ohne Leitung da', () => {
		demo.ichId = 'p-johanna';
		expect(glEntfernen('p-maria', 'adler')).toBe(true);
		expect(gruppeOhneLeitung(gruppe('adler'))).toBe(true);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'gl-entfernt',
			gruppeId: 'adler',
			zielPersonId: 'p-maria'
		});
	});
});

describe('rolleNehmen', () => {
	it('auf sich selbst ergibt false', () => {
		demo.ichId = 'p-johanna';
		expect(rolleNehmen('p-johanna')).toBe(false);
		expect(demo.personen).toHaveLength(9); // Paket 7: Veronika, P0b: Markus
	});

	it('auf einen (anderen) Admin ergibt false', () => {
		demo.personen.push({ id: 'p-zweite-admin', name: 'Zweite Admin', stufe: 'admin' });
		demo.ichId = 'p-johanna';
		expect(rolleNehmen('p-zweite-admin')).toBe(false);
		expect(demo.personen.some((p) => p.id === 'p-zweite-admin')).toBe(true);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('unbekannte Person ergibt false', () => {
		demo.ichId = 'p-johanna';
		expect(rolleNehmen('gibt-es-nicht')).toBe(false);
	});

	it('eine Verantwortliche kann keine Verantwortliche absetzen, der Admin schon', () => {
		demo.ichId = 'p-johanna';
		const zweiteId = personAnlegen('Zweite Verantwortliche')!;
		expect(stufeSetzen(zweiteId, 'verantwortlich')).toBe(true);
		demo.ichId = 'p-theresa'; // Verantwortliche
		expect(rolleNehmen(zweiteId)).toBe(false);
		demo.ichId = 'p-johanna'; // Admin
		expect(rolleNehmen(zweiteId)).toBe(true);
		expect(demo.personen.some((p) => p.id === zweiteId)).toBe(false);
	});

	it('entfernt aus leitung, einteilungen und personen; protokolliert vor dem Entfernen', () => {
		demo.ichId = 'p-johanna';
		demo.einteilungen.push({
			id: 'e-1',
			personId: 'p-lukas',
			kinder: [],
			von: '2026-10-01',
			bis: '2026-10-05'
		});
		expect(rolleNehmen('p-lukas')).toBe(true);
		expect(gruppe('wichtel').leitung).toEqual(['p-sarah']);
		expect(demo.einteilungen).toHaveLength(0);
		expect(demo.personen.some((p) => p.id === 'p-lukas')).toBe(false);
		// Protokolliert vor dem Entfernen (global constraints): der Name ist im
		// Schnappschuss noch da, obwohl die Person danach verschwunden ist.
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'rolle-genommen',
			zielPersonId: 'p-lukas',
			zielPersonName: 'Lukas'
		});
	});
});

describe('stufeSetzen', () => {
	it('auf sich selbst ergibt false', () => {
		demo.ichId = 'p-johanna';
		expect(stufeSetzen('p-johanna', 'verantwortlich')).toBe(false);
	});

	it('auf einen (anderen) Admin ergibt false', () => {
		demo.personen.push({ id: 'p-zweite-admin', name: 'Zweite Admin', stufe: 'admin' });
		demo.ichId = 'p-johanna';
		expect(stufeSetzen('p-zweite-admin', 'gl')).toBe(false);
		expect(person('p-zweite-admin').stufe).toBe('admin');
		expect(demo.protokoll).toHaveLength(0);
	});

	it('unbekannte Person ergibt false', () => {
		demo.ichId = 'p-johanna';
		expect(stufeSetzen('gibt-es-nicht', 'gl')).toBe(false);
	});

	it('ändert sich nichts: false ohne Protokoll', () => {
		demo.ichId = 'p-johanna';
		expect(stufeSetzen('p-katrin', 'gl')).toBe(false);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('ändert die Stufe, Protokoll "stufe-geaendert"', () => {
		demo.ichId = 'p-johanna';
		expect(stufeSetzen('p-katrin', 'verantwortlich')).toBe(true);
		expect(person('p-katrin').stufe).toBe('verantwortlich');
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'stufe-geaendert',
			zielPersonId: 'p-katrin',
			aenderung: 'GL → Verantwortliche*r'
		});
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

describe('verwaltungAnfragenAnzahl (Fix-Runde 1, I1)', () => {
	it('zählt Massen-Hinweise nur für die Verwaltung, sonst Löschanfragen und Auflösungen', () => {
		const stichtag = '2026-10-20';
		demo.ichId = 'p-theresa';
		const basis = demo.loeschanfragen.length + demo.aufloesungen.length;
		expect(verwaltungAnfragenAnzahl(stichtag)).toBeGreaterThanOrEqual(basis);
		// Eine Gruppe samt Kindern löschen erzeugt einen Massen-Hinweis: Er zählt mit.
		const vorher = verwaltungAnfragenAnzahl(stichtag);
		demo.papierkorb.push({
			id: 'pk-test',
			art: 'gruppe',
			geloeschtAm: stichtag,
			vonId: 'p-johanna',
			vonName: 'Johanna',
			// Für den Zähler zählt nur, dass Kinder mitgelöscht wurden.
			kinder: [{} as Papierkorbeintrag['kinder'][number]],
			gesehenVon: []
		});
		expect(verwaltungAnfragenAnzahl(stichtag)).toBe(vorher + 1);
		// Für eine GL zählt der Hinweis nicht.
		demo.ichId = 'p-katrin';
		expect(verwaltungAnfragenAnzahl(stichtag)).toBe(vorher);
	});
});
