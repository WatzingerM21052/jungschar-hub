import { describe, expect, it } from 'vitest';
import { HEIKLE_AKTIONEN, type ProtokollAktion, type ProtokollEintrag } from './modell';
import {
	buendelSatz,
	istArchiv,
	istHeikel,
	istLive,
	istLoeschbar,
	nachTag,
	nichtGeloescht,
	protokollBuendeln,
	protokollFiltern,
	protokollSatz,
	type ProtokollFilter
} from './protokoll';

/** Alle nicht heiklen Aktionen (Spez. §6.1), für den Satz-Vollständigkeitstest. */
const ROUTINE_AKTIONEN: ProtokollAktion[] = [
	'notfallkarte-geoeffnet',
	'abzeichen-vergeben',
	'abzeichen-entfernt',
	'kueche-namen-angesehen',
	'abholung-angesehen',
	'hinweis-geaendert',
	'vorschlag-gemacht',
	'kind-angelegt',
	'einladung-erstellt',
	'gruppencode-erstellt',
	'anmeldung-bestaetigt',
	'aktion-angemeldet',
	'aktion-abgemeldet',
	'anmeldung-abgelehnt',
	'wechsel-vorgeschlagen',
	'wechsel-angenommen',
	'wechsel-abgelehnt',
	'wechsel-zurueckgezogen',
	'aus-gruppe-genommen',
	'nicht-mehr-dabei',
	'gruppe-bearbeitet',
	'kind-zugeordnet',
	'kind-bearbeitet',
	'einwilligung-erteilt',
	'einwilligung-widerrufen',
	'foto-zustimmung-geaendert',
	'vorschlag-bestaetigt',
	'vorschlag-abgelehnt',
	'kind-angemeldet',
	'einladung-eingeloest',
	'elternteil-eingeladen',
	'loeschung-beantragt',
	'daten-bestaetigt',
	'sichtbarkeit-geaendert',
	'gruppe-angelegt',
	'person-angelegt',
	'loeschung-abgelehnt',
	'aufloesung-beantragt',
	'aufloesung-zurueckgezogen',
	'papier-hochgeladen',
	'papier-ersetzt',
	'papier-widerrufen',
	'trennen-eingeladen',
	'info-eingeladen',
	'info-geaendert',
	'info-geloest',
	'info-anmerkung',
	'info-anmerkung-geloescht',
	'protokoll-angesehen'
];

const ALLE_AKTIONEN: ProtokollAktion[] = [...HEIKLE_AKTIONEN, ...ROUTINE_AKTIONEN];

const gruppenName = (id: string) =>
	({ fuechse: 'Füchse', wichtel: 'Wichtel', adler: 'Adler' })[id] ?? id;

let laufendeId = 0;
/** Voll befüllter Eintrag (alle optionalen Felder gesetzt), damit jede Satz-Funktion jeden Zweig trifft. */
function vollerEintrag(
	aktion: ProtokollAktion,
	overrides: Partial<ProtokollEintrag> = {}
): ProtokollEintrag {
	return {
		id: `pr-${++laufendeId}`,
		zeit: Date.UTC(2026, 9, 10, 12),
		wer: 'p-katrin',
		werName: 'Katrin Huber',
		aktion,
		kindId: 'k-anna',
		kindName: 'Anna Kartoffel',
		gruppeIds: ['fuechse'],
		gruppenNamen: ['Füchse'],
		gruppeId: 'fuechse',
		gruppeName: 'Füchse',
		zielPersonId: 'p-sarah',
		zielPersonName: 'Sarah Berger',
		aktionId: 'a-1',
		abzeichenId: 'lager-1',
		...overrides
	};
}

describe('protokollSatz', () => {
	it('ergibt für jede Aktion einen Satz ohne "undefined" (HEIKLE_AKTIONEN plus die übrigen)', () => {
		for (const aktion of ALLE_AKTIONEN) {
			const satz = protokollSatz(vollerEintrag(aktion), gruppenName);
			expect(satz, `Aktion ${aktion}`).not.toMatch(/undefined/);
			expect(satz.length, `Aktion ${aktion}`).toBeGreaterThan(0);
		}
	});

	it('enthält Kind und Gruppen aus dem Schnappschuss, auch wenn sich das Kind danach ändert', () => {
		const e = vollerEintrag('notfallkarte-geoeffnet', {
			kindId: 'k-anna',
			kindName: 'Anna Kartoffel',
			gruppenNamen: ['Füchse']
		});
		// Der echte Name/die echte Gruppe hätten sich inzwischen geändert; der Satz nutzt den Schnappschuss.
		const satz = protokollSatz(e, () => 'NEUER NAME, NICHT VERWENDET');
		expect(satz).toBe('Katrin Huber hat die Notfallkarte von Anna Kartoffel (Füchse) geöffnet.');
	});

	it('nennt bei Gruppenänderungen die Gruppe und bei einer Umbenennung beide Namen (11.12.)', () => {
		const satz = (aktion: ProtokollAktion, o: Partial<ProtokollEintrag> = {}) =>
			protokollSatz(vollerEintrag(aktion, { gruppenNamen: [], ...o }), gruppenName);
		expect(satz('gruppe-bearbeitet', { gruppeNameVorher: 'Füchse', gruppeName: 'Adler' })).toBe(
			'Katrin Huber hat die Gruppe Füchse in Adler umbenannt.'
		);
		expect(satz('gruppe-bearbeitet')).toBe('Katrin Huber hat die Gruppe Füchse bearbeitet.');
		expect(satz('aus-gruppe-genommen')).toBe(
			'Katrin Huber hat Anna Kartoffel aus der Gruppe Füchse genommen.'
		);
		expect(satz('kind-zugeordnet')).toBe(
			'Katrin Huber hat Anna Kartoffel der Gruppe Füchse zugeordnet.'
		);
		expect(satz('nicht-mehr-dabei')).toBe(
			'Katrin Huber hat Anna Kartoffel in der Gruppe Füchse als nicht mehr dabei gemeldet.'
		);
		expect(satz('wechsel-angenommen', { gruppeName: 'Adler' })).toBe(
			'Katrin Huber hat den Gruppenwechsel von Anna Kartoffel in die Gruppe Adler angenommen.'
		);
		// Ältere Einträge ohne Gruppe: der Satz wie bisher.
		const alt = { gruppeId: undefined, gruppeName: undefined };
		expect(satz('aus-gruppe-genommen', alt)).toBe(
			'Katrin Huber hat Anna Kartoffel aus der Gruppe genommen.'
		);
		expect(satz('kind-zugeordnet', alt)).toBe(
			'Katrin Huber hat Anna Kartoffel einer Gruppe zugeordnet.'
		);
		expect(satz('wechsel-vorgeschlagen', alt)).toBe(
			'Katrin Huber hat einen Gruppenwechsel für Anna Kartoffel vorgeschlagen.'
		);
	});

	it('nennt Abzeichen, Aktion und die Änderung an Stufe und Rechten (11.12.)', () => {
		const satz = (aktion: ProtokollAktion, o: Partial<ProtokollEintrag> = {}) =>
			protokollSatz(vollerEintrag(aktion, { gruppenNamen: [], ...o }), gruppenName);
		expect(satz('abzeichen-vergeben', { abzeichenName: '1. Lager' })).toBe(
			'Katrin Huber hat Anna Kartoffel das Abzeichen „1. Lager“ vergeben.'
		);
		expect(satz('abzeichen-entfernt')).toBe(
			'Katrin Huber hat Anna Kartoffel ein Abzeichen abgenommen.'
		);
		expect(satz('kueche-namen-angesehen', { aktionName: 'Herbstausflug Tierpark' })).toBe(
			'Katrin Huber hat die Namen zu den Allergien in der Küchenübersicht von „Herbstausflug Tierpark“ angesehen.'
		);
		expect(satz('stufe-geaendert', { aenderung: 'GL → Verantwortliche*r' })).toBe(
			'Katrin Huber hat die Stufe von Sarah Berger geändert (GL → Verantwortliche*r).'
		);
		expect(satz('rechte-geaendert')).toBe('Katrin Huber hat die Rechte von Sarah Berger geändert.');
	});

	it('zeigt „einem Kind“ (Dativ), wenn der Schnappschuss fehlt', () => {
		const e = vollerEintrag('loeschung-bestaetigt', { kindId: undefined, kindName: undefined });
		expect(protokollSatz(e, gruppenName)).toBe(
			'Katrin Huber hat die Löschung von einem Kind bestätigt.'
		);
	});

	it('nie der grammatisch falsche Fall „von/zu/mit ein Kind“ oder „eine Person“, wenn der Schnappschuss fehlt', () => {
		for (const aktion of ALLE_AKTIONEN) {
			const satz = protokollSatz(
				vollerEintrag(aktion, {
					kindId: undefined,
					kindName: undefined,
					zielPersonId: undefined,
					zielPersonName: undefined
				}),
				gruppenName
			);
			expect(satz, `Aktion ${aktion}`).not.toMatch(/\b(von|zu|mit) (ein Kind|eine Person)\b/);
		}
	});

	it('ohne Gruppen-Schnappschuss (ältere Einträge): nutzt den live-Parameter gruppenName', () => {
		const e = vollerEintrag('gruppe-angelegt', {
			kindId: undefined,
			kindName: undefined,
			gruppeId: 'adler',
			gruppeName: undefined
		});
		expect(protokollSatz(e, gruppenName)).toBe('Katrin Huber hat die Gruppe Adler angelegt.');
	});

	it('mit Gruppen-Schnappschuss: zeigt den alten Namen, auch wenn die Gruppe inzwischen gelöscht ist', () => {
		const e = vollerEintrag('gruppe-geloescht', {
			kindId: undefined,
			kindName: undefined,
			gruppeId: 'fuechse',
			gruppeName: 'Füchse'
		});
		// Live-Resolver kennt die gelöschte Gruppe nicht mehr (gäbe nur die rohe ID zurück).
		const liveResolverFuerGeloeschteGruppe = () => 'fuechse';
		expect(protokollSatz(e, liveResolverFuerGeloeschteGruppe)).toBe(
			'Katrin Huber hat die Gruppe Füchse gelöscht.'
		);
	});

	it('ganz ohne gruppeId und ohne Schnappschuss: „eine Gruppe“', () => {
		const e = vollerEintrag('gruppe-angelegt', {
			kindId: undefined,
			kindName: undefined,
			gruppeId: undefined,
			gruppeName: undefined
		});
		expect(protokollSatz(e, gruppenName)).toBe('Katrin Huber hat die Gruppe eine Gruppe angelegt.');
	});

	it('minimaler Eintrag (nur wer/werName/aktion/zeit) ergibt nie "undefined"', () => {
		for (const aktion of ALLE_AKTIONEN) {
			const minimal: ProtokollEintrag = {
				id: `pr-min-${aktion}`,
				zeit: Date.UTC(2026, 9, 10, 12),
				wer: 'p-katrin',
				werName: 'Katrin Huber',
				aktion
			};
			const satz = protokollSatz(minimal, gruppenName);
			expect(satz, `Aktion ${aktion}`).not.toMatch(/undefined/);
			expect(satz.length, `Aktion ${aktion}`).toBeGreaterThan(0);
		}
	});

	it('protokoll-angesehen: mit und ohne Kind', () => {
		const mitKind = vollerEintrag('protokoll-angesehen');
		expect(protokollSatz(mitKind, gruppenName)).toContain(
			'hat das Protokoll von Anna Kartoffel (Füchse) angesehen.'
		);
		const ohneKind = vollerEintrag('protokoll-angesehen', {
			kindId: undefined,
			kindName: undefined,
			gruppenNamen: undefined
		});
		expect(protokollSatz(ohneKind, gruppenName)).toBe('Katrin Huber hat das Protokoll angesehen.');
	});
});

describe('buendelSatz', () => {
	it('Kurzform ohne Kind, z. B. „hat 14× eine Notfallkarte geöffnet“', () => {
		expect(buendelSatz('notfallkarte-geoeffnet', 14)).toBe('hat 14× eine Notfallkarte geöffnet');
	});

	it('jede Routine-Aktion hat eine eigene Kurzform, kein roher Aktions-Slug als Fallback', () => {
		for (const aktion of ROUTINE_AKTIONEN) {
			const satz = buendelSatz(aktion, 3);
			const slugFallback = `hat 3× ${aktion.replace(/-/g, ' ')}`;
			expect(satz, `Aktion ${aktion}`).not.toMatch(/undefined/);
			expect(satz, `Aktion ${aktion}`).not.toBe(slugFallback);
		}
	});
});

describe('Fristen (Kalenderjahre)', () => {
	const stichtag = '2026-10-13';
	const eintragAm = (tag: string): ProtokollEintrag =>
		vollerEintrag('notfallkarte-geoeffnet', { zeit: Date.UTC(...splitDatum(tag), 12) });

	function splitDatum(tag: string): [number, number, number] {
		const [j, m, t] = tag.split('-').map(Number);
		return [j, m - 1, t];
	}

	it('1 Jahr live: Grenze exakt am Tag', () => {
		expect(istLive(eintragAm('2025-10-13'), stichtag)).toBe(true);
		expect(istArchiv(eintragAm('2025-10-13'), stichtag)).toBe(false);
	});

	it('einen Tag vor der Live-Grenze: Archiv', () => {
		expect(istLive(eintragAm('2025-10-12'), stichtag)).toBe(false);
		expect(istArchiv(eintragAm('2025-10-12'), stichtag)).toBe(true);
	});

	it('4 Jahre Grenze: am Tag noch Archiv', () => {
		expect(istArchiv(eintragAm('2022-10-13'), stichtag)).toBe(true);
		expect(istLoeschbar(eintragAm('2022-10-13'), stichtag)).toBe(false);
	});

	it('einen Tag vor der 4-Jahres-Grenze: löschbar', () => {
		expect(istArchiv(eintragAm('2022-10-12'), stichtag)).toBe(false);
		expect(istLoeschbar(eintragAm('2022-10-12'), stichtag)).toBe(true);
	});

	it('Schaltjahr-Stichtag 2028-02-29: 1-Jahres-Grenze ist 2027-02-28', () => {
		const schaltStichtag = '2028-02-29';
		expect(istLive(eintragAm('2027-02-28'), schaltStichtag)).toBe(true);
		expect(istLive(eintragAm('2027-02-27'), schaltStichtag)).toBe(false);
	});

	it('Schaltjahr-Stichtag 2028-02-29: 4-Jahres-Grenze bleibt 2024-02-29 (selbst Schaltjahr)', () => {
		expect(istArchiv(eintragAm('2024-02-29'), '2028-02-29')).toBe(true);
		expect(istLoeschbar(eintragAm('2024-02-29'), '2028-02-29')).toBe(false);
		expect(istLoeschbar(eintragAm('2024-02-28'), '2028-02-29')).toBe(true);
	});
});

describe('nichtGeloescht', () => {
	it('ohne Grenze: alles nicht gelöscht', () => {
		const e = vollerEintrag('notfallkarte-geoeffnet', { zeit: Date.UTC(2020, 0, 1, 12) });
		expect(nichtGeloescht(e, undefined)).toBe(true);
	});

	it('Tag genau an der Grenze gilt als nicht gelöscht (exklusiv)', () => {
		const e = vollerEintrag('notfallkarte-geoeffnet', { zeit: Date.UTC(2022, 9, 13, 12) });
		expect(nichtGeloescht(e, '2022-10-13')).toBe(true);
	});

	it('Tag vor der Grenze gilt als gelöscht', () => {
		const e = vollerEintrag('notfallkarte-geoeffnet', { zeit: Date.UTC(2022, 9, 12, 12) });
		expect(nichtGeloescht(e, '2022-10-13')).toBe(false);
	});
});

describe('protokollFiltern', () => {
	const stichtag = '2026-10-13';
	const basisFilter: ProtokollFilter = { zeitraum: 'jahr', nurHeikle: false };
	const eintraege: ProtokollEintrag[] = [
		vollerEintrag('notfallkarte-geoeffnet', {
			id: 'e1',
			wer: 'p-katrin',
			kindId: 'k-anna',
			gruppeIds: ['fuechse'],
			gruppeId: undefined,
			zeit: Date.UTC(2026, 9, 1, 12)
		}),
		vollerEintrag('abzeichen-vergeben', {
			id: 'e2',
			wer: 'p-sarah',
			kindId: 'k-ida',
			gruppeIds: ['wichtel'],
			gruppeId: undefined,
			zeit: Date.UTC(2026, 9, 5, 12)
		}),
		vollerEintrag('gl-ernannt', {
			id: 'e3',
			wer: 'p-johanna',
			kindId: undefined,
			kindName: undefined,
			gruppeIds: undefined,
			gruppenNamen: undefined,
			gruppeId: 'adler',
			zeit: Date.UTC(2026, 9, 8, 12)
		}),
		// Außerhalb des 1-Jahres-Fensters: nie in protokollFiltern-Ergebnissen.
		vollerEintrag('notfallkarte-geoeffnet', {
			id: 'e4',
			wer: 'p-katrin',
			kindId: 'k-anna',
			zeit: Date.UTC(2020, 0, 1, 12)
		})
	];

	it('ohne weitere Filter: nur live, neueste zuerst', () => {
		const ergebnis = protokollFiltern(eintraege, basisFilter, stichtag);
		expect(ergebnis.map((e) => e.id)).toEqual(['e3', 'e2', 'e1']);
	});

	it('personId filtert auf e.wer', () => {
		const ergebnis = protokollFiltern(eintraege, { ...basisFilter, personId: 'p-sarah' }, stichtag);
		expect(ergebnis.map((e) => e.id)).toEqual(['e2']);
	});

	it('kindId filtert auf e.kindId', () => {
		const ergebnis = protokollFiltern(eintraege, { ...basisFilter, kindId: 'k-ida' }, stichtag);
		expect(ergebnis.map((e) => e.id)).toEqual(['e2']);
	});

	it('gruppeId findet sowohl über gruppeIds als auch über gruppeId', () => {
		const ueberGruppeIds = protokollFiltern(
			eintraege,
			{ ...basisFilter, gruppeId: 'wichtel' },
			stichtag
		);
		expect(ueberGruppeIds.map((e) => e.id)).toEqual(['e2']);
		const ueberGruppeId = protokollFiltern(
			eintraege,
			{ ...basisFilter, gruppeId: 'adler' },
			stichtag
		);
		expect(ueberGruppeId.map((e) => e.id)).toEqual(['e3']);
	});

	it('nurHeikle lässt nur heikle Aktionen übrig', () => {
		const ergebnis = protokollFiltern(eintraege, { ...basisFilter, nurHeikle: true }, stichtag);
		expect(ergebnis.map((e) => e.id)).toEqual(['e3']);
	});

	it('zeitraum "woche"/"monat" schränkt zusätzlich ein, "jahr" ist Standard und am weitesten', () => {
		const woche = protokollFiltern(eintraege, { ...basisFilter, zeitraum: 'woche' }, stichtag);
		// 7 Tage vor dem Stichtag (10-13) ist 10-06: nur e3 (10-08) liegt noch darin, e2 (10-05) nicht mehr.
		expect(woche.map((e) => e.id)).toEqual(['e3']);
		const monat = protokollFiltern(eintraege, { ...basisFilter, zeitraum: 'monat' }, stichtag);
		expect(monat.map((e) => e.id)).toEqual(['e3', 'e2', 'e1']);
	});
});

describe('protokollBuendeln', () => {
	const basis = (over: Partial<ProtokollEintrag>) =>
		vollerEintrag('notfallkarte-geoeffnet', { wer: 'p-katrin', werName: 'Katrin Huber', ...over });

	it('3× dieselbe Routine-Aktion, dieselbe Person, derselbe Tag → 1 Bündel', () => {
		const tag = Date.UTC(2026, 6, 18, 12);
		const eintraege = [
			basis({ id: 'a', zeit: tag + 3000 }),
			basis({ id: 'b', zeit: tag + 2000 }),
			basis({ id: 'c', zeit: tag + 1000 })
		];
		const zeilen = protokollBuendeln(eintraege);
		expect(zeilen).toHaveLength(1);
		expect(zeilen[0]).toMatchObject({ art: 'buendel', eintraege: eintraege });
	});

	it('gleiche Person/Aktion, aber anderer Tag → 2 Zeilen', () => {
		const eintraege = [
			basis({ id: 'a', zeit: Date.UTC(2026, 6, 18, 12) }),
			basis({ id: 'b', zeit: Date.UTC(2026, 6, 17, 12) })
		];
		const zeilen = protokollBuendeln(eintraege);
		expect(zeilen).toHaveLength(2);
		expect(zeilen.every((z) => z.art === 'einzeln')).toBe(true);
	});

	it('heikle Aktion, gleiche Person, 2× am selben Tag → 2 Einzelzeilen', () => {
		const tag = Date.UTC(2026, 6, 18, 12);
		const eintraege = [
			vollerEintrag('kind-geloescht', { id: 'a', wer: 'p-johanna', zeit: tag + 2000 }),
			vollerEintrag('kind-geloescht', { id: 'b', wer: 'p-johanna', zeit: tag + 1000 })
		];
		const zeilen = protokollBuendeln(eintraege);
		expect(zeilen).toHaveLength(2);
		expect(zeilen.every((z) => z.art === 'einzeln' && z.heikel)).toBe(true);
	});

	it('ein einzelner Routine-Eintrag bleibt einzeln', () => {
		const zeilen = protokollBuendeln([basis({ id: 'a' })]);
		expect(zeilen).toEqual([
			{ art: 'einzeln', eintrag: expect.objectContaining({ id: 'a' }), heikel: false }
		]);
	});
});

describe('nachTag', () => {
	it('gruppiert Zeilen nach Tag, neueste zuerst', () => {
		const tag1 = Date.UTC(2026, 9, 10, 12);
		const tag2 = Date.UTC(2026, 9, 9, 12);
		const zeilen = protokollBuendeln([
			vollerEintrag('notfallkarte-geoeffnet', { id: 'a', zeit: tag1 }),
			vollerEintrag('kind-geloescht', { id: 'b', zeit: tag2 })
		]);
		const nachTagGruppiert = nachTag(zeilen);
		expect(nachTagGruppiert.map((g) => g.tag)).toEqual(['2026-10-10', '2026-10-09']);
	});
});

describe('istHeikel', () => {
	it('heikle und routine Aktionen', () => {
		expect(istHeikel('kind-geloescht')).toBe(true);
		expect(istHeikel('notfallkarte-geoeffnet')).toBe(false);
		expect(istHeikel('protokoll-angesehen')).toBe(false);
	});
});
