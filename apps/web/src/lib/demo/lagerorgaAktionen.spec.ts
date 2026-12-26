import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { einkaufsliste, kassaStand, kinderdienstPlan } from './lagerorga';
import {
	budgetSetzen,
	buchen,
	einkaufExtraDazu,
	einkaufHaken,
	einkaufPosten,
	essenSetzen,
	kinderZahl,
	kinderdienstTauschen,
	kleingruppenSetzen,
	kassaKategorienSetzen,
	kuecheZahlen,
	lagerPortionen,
	leitungSetzen,
	leitungsdienstSetzen,
	packDazu,
	packKategorienSetzen,
	packOrdnen,
	packWeg,
	stornieren,
	todoHaken,
	todoSpeichern
} from './lagerorgaAktionen.svelte';
import { lagerServerSetzen } from '../echt/lager.svelte';
import { leereZahlen } from '../kueche';
import { geraet } from '../testraum/art';
import { lagerLeitung, werName } from './lagerplanAktionen.svelte';
import { anmelden } from './sitzung.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

/* Lager-Organisation ändern (Block E2, 19.12.): Rechte, Säubern, Rückgängig. */
const LAGER = 'lager-2027';
const o = () => demo.lagerorga[LAGER];

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('leitung');
});

describe('Rechte', () => {
	it('Familien und Leitung ohne „planen“ ändern nichts', () => {
		anmelden('eltern');
		expect(leitungSetzen(LAGER, 9)).toBeNull();
		anmelden('leitung');
		demo.personen.find((p) => p.id === demo.ichId)!.eingeschraenkt = ['planen'];
		expect(essenSetzen(LAGER, '2027-07-15|mittag', { gericht: 'curry' })).toBeNull();
		expect(
			buchen(LAGER, {
				datum: '2027-07-12',
				text: 'x',
				cent: 100,
				einnahme: false,
				kategorie: 'essen'
			})
		).toBeNull();
		expect(o().essen['2027-07-15|mittag']).toBeUndefined();
	});
});

describe('Küche und Essen', () => {
	it('Zahlen aus den Anmeldungen, ohne Warteliste und ohne Namen', () => {
		const k = kuecheZahlen(LAGER)!;
		expect(kinderZahl(LAGER)).toBeGreaterThan(0);
		expect(kinderZahl(LAGER)).toBeLessThanOrEqual(23);
		expect(Object.values(k.allergene).every((n) => typeof n === 'number')).toBe(true);
		expect(JSON.stringify(k)).not.toMatch(/[a-z]{3,} [A-Z]/);
	});

	it('Essen setzen mit Rückgängig; unbekanntes Gericht und gleiche Alternative fallen weg', () => {
		const u = essenSetzen(LAGER, '2027-07-15|mittag', { gericht: 'curry', alternative: 'curry' })!;
		expect(o().essen['2027-07-15|mittag']).toEqual({ gericht: 'curry' });
		u();
		expect(o().essen['2027-07-15|mittag']).toBeUndefined();
		essenSetzen(LAGER, '2027-07-15|mittag', { gericht: 'gibtsnicht' });
		expect(o().essen['2027-07-15|mittag']).toBeUndefined();
	});

	it('nur Rezepte der Sammlung sind wählbar, archivierte nur, wenn schon gewählt', () => {
		demo.rezepte.find((r) => r.id === 'curry')!.archiviert = true;
		essenSetzen(LAGER, '2027-07-15|mittag', { gericht: 'curry' });
		expect(o().essen['2027-07-15|mittag']).toBeUndefined();
		essenSetzen(LAGER, '2027-07-15|mittag', { gericht: 'gibt-es-nicht' });
		expect(o().essen['2027-07-15|mittag']).toBeUndefined();
		const k = Object.keys(o().essen).find((x) => o().essen[x].gericht === 'curry')!;
		essenSetzen(LAGER, k, { gericht: 'curry', alternative: 'laibchen' });
		expect(o().essen[k]).toEqual({ gericht: 'curry', alternative: 'laibchen' });
	});

	it('mehr Leitung heißt mehr Einkauf', () => {
		const plan = demo.lagerplaene[LAGER];
		const k = kuecheZahlen(LAGER)!;
		const vorher = einkaufsliste(o(), demo.rezepte, plan, k, kinderZahl(LAGER)! + o().leitung).find(
			(z) => z.name === 'Brot'
		)!.menge;
		leitungSetzen(LAGER, o().leitung + 4);
		const nachher = einkaufsliste(
			o(),
			demo.rezepte,
			plan,
			k,
			kinderZahl(LAGER)! + o().leitung
		).find((z) => z.name === 'Brot')!.menge;
		expect(nachher).toBeGreaterThan(vorher);
		expect(leitungSetzen(LAGER, -3)).not.toBeNull();
		expect(o().leitung).toBe(0);
	});
});

describe('Einkauf, Packliste, To-dos', () => {
	it('abhaken, Zusatzposten, Packposten mit Rückgängig', () => {
		einkaufHaken(LAGER, 'brot|g', true);
		expect(einkaufHaken(LAGER, 'brot|g', true)).toBeNull();
		expect(o().eingekauft).toEqual(['brot|g']);
		expect(einkaufExtraDazu(LAGER, '   ', 'Haushalt')).toBeNull();
		einkaufExtraDazu(LAGER, ' Klopapier ', 'Haushalt');
		expect(o().einkaufExtra.at(-1)?.text).toBe('Klopapier');
		const u = packDazu(LAGER, 'kinder', 'Hausschuhe', 'Kleidung')!;
		expect(o().packKinder.at(-1)?.text).toBe('Hausschuhe');
		u();
		expect(o().packKinder.some((p) => p.text === 'Hausschuhe')).toBe(false);
		packWeg(LAGER, 'team', 't1');
		expect(o().packTeam.some((p) => p.id === 't1')).toBe(false);
	});

	it('To-do nur mit Text und gültigem Datum, abhaken', () => {
		expect(todoSpeichern(LAGER, { text: 'x', faellig: '2027-13-40' })).toBeNull();
		todoSpeichern(LAGER, { text: 'Bus bestellen', faellig: '2027-06-01', wer: 'p-lukas' });
		const t = o().todos.at(-1)!;
		expect(t).toMatchObject({ text: 'Bus bestellen', wer: 'p-lukas', erledigt: false });
		todoSpeichern(LAGER, {
			id: t.id,
			text: 'Bus bestellen',
			faellig: '2027-06-01',
			wer: 'p-gibtsnicht'
		});
		expect(o().todos.at(-1)!.wer).toBeUndefined();
		const u = todoHaken(LAGER, t.id, true)!;
		expect(o().todos.at(-1)!.erledigt).toBe(true);
		u();
		expect(o().todos.at(-1)!.erledigt).toBe(false);
	});
});

describe('Dienste', () => {
	it('Tausch gewinnt, gelöschte Kleingruppe nimmt ihren Tausch mit', () => {
		kinderdienstTauschen(LAGER, '3|abwasch', 'kg4');
		expect(kinderdienstPlan(o(), 7)['3|abwasch']).toBe('kg4');
		kleingruppenSetzen(
			LAGER,
			o().kleingruppen.filter((g) => g.id !== 'kg4')
		);
		expect(o().kinderTausch['3|abwasch']).toBeUndefined();
		expect(
			kleingruppenSetzen(LAGER, [
				{ id: '', name: 'Wölfe' },
				{ id: '', name: 'wölfe ' }
			])
		).not.toBeNull();
		expect(o().kleingruppen.map((g) => g.name)).toEqual(['Wölfe']);
	});

	it('Leitungsdienst: nur bekannte Personen, leer entfernt den Eintrag', () => {
		leitungsdienstSetzen(LAGER, '4|nacht', ['p-maria', 'p-maria', 'p-gibtsnicht']);
		expect(o().leitungEinteilung['4|nacht']).toEqual(['p-maria']);
		leitungsdienstSetzen(LAGER, '4|nacht', []);
		expect('4|nacht' in o().leitungEinteilung).toBe(false);
	});
});

describe('Kassa', () => {
	it('Buchung mit fortlaufender Nummer, Storno als Gegenbuchung, nie doppelt', () => {
		const stand = kassaStand(o().buchungen);
		const r = buchen(LAGER, {
			datum: '2027-07-12',
			text: 'Einkauf Spar',
			cent: 15430,
			einnahme: false,
			kategorie: 'essen'
		})!;
		expect(r.nr).toBe(5);
		expect(kassaStand(o().buchungen)).toBe(stand - 15430);
		stornieren(LAGER, 5, '2027-07-13');
		expect(o().buchungen.at(-1)).toMatchObject({ nr: 6, cent: 15430, stornoVon: 5 });
		expect(o().buchungen.find((b) => b.nr === 5)?.storniertDurch).toBe(6);
		expect(kassaStand(o().buchungen)).toBe(stand);
		expect(stornieren(LAGER, 5, '2027-07-13')).toBeNull();
		expect(stornieren(LAGER, 6, '2027-07-13')).toBeNull();
		expect(
			buchen(LAGER, { datum: '2027-07-12', text: 'x', cent: 0, einnahme: true, kategorie: 'essen' })
		).toBeNull();
	});
});

describe('Kategorien je Lager (20.12.)', () => {
	const kats = () => o().kassaKategorien.map((k) => ({ ...k }));

	it('Umbenennen ändert keinen Beleg, nur den Namen; Rückgängig stellt zurück', () => {
		const neu = kats().map((k) => (k.id === 'haus' ? { ...k, name: 'Unterkunft' } : k));
		const u = kassaKategorienSetzen(LAGER, neu)!;
		expect(o().buchungen.find((b) => b.nr === 3)?.kategorie).toBe('haus');
		expect(o().kassaKategorien.find((k) => k.id === 'haus')?.name).toBe('Unterkunft');
		u();
		expect(o().kassaKategorien.find((k) => k.id === 'haus')?.name).toBe('Haus');
	});

	it('Mit Buchungen nur ausblenden: keine neuen Buchungen, Storno behält die Kategorie, Budget fällt weg', () => {
		const ohneHaus = kats().filter((k) => k.id !== 'haus');
		expect(kassaKategorienSetzen(LAGER, ohneHaus)).toBeNull();
		const aus = kats().map((k) => (k.id === 'haus' ? { ...k, aus: true as const } : k));
		expect(kassaKategorienSetzen(LAGER, aus)).not.toBeNull();
		expect(o().budget.haus).toBeUndefined();
		expect(
			buchen(LAGER, {
				datum: '2027-07-12',
				text: 'Miete',
				cent: 100,
				einnahme: false,
				kategorie: 'haus'
			})
		).toBeNull();
		stornieren(LAGER, 3, '2027-07-13');
		expect(o().buchungen.at(-1)).toMatchObject({ stornoVon: 3, kategorie: 'haus' });
		expect(budgetSetzen(LAGER, 'haus', 5000)).toBeNull();
	});

	it('Ohne Buchungen wirklich entfernen; neue Kategorie gleich buchbar', () => {
		const liste = [
			...kats().filter((k) => k.id !== 'fahrt'),
			{ id: 'getraenke', name: 'Getränke', art: 'ausgabe' as const }
		];
		expect(kassaKategorienSetzen(LAGER, liste)).not.toBeNull();
		expect(o().kassaKategorien.some((k) => k.id === 'fahrt')).toBe(false);
		expect(o().budget.fahrt).toBeUndefined();
		expect(
			buchen(LAGER, {
				datum: '2027-07-12',
				text: 'Saft',
				cent: 900,
				einnahme: false,
				kategorie: 'getraenke'
			})
		).not.toBeNull();
	});

	it('Einnahme darf in eine Ausgabe-Kategorie (Rückerstattung), Ausgabe nie in eine Einnahme-Kategorie', () => {
		expect(
			buchen(LAGER, {
				datum: '2027-07-12',
				text: 'Pfand zurück',
				cent: 300,
				einnahme: true,
				kategorie: 'essen'
			})
		).not.toBeNull();
		expect(
			buchen(LAGER, {
				datum: '2027-07-12',
				text: 'x',
				cent: 300,
				einnahme: false,
				kategorie: 'beitraege'
			})
		).toBeNull();
		expect(
			buchen(LAGER, {
				datum: '2027-07-12',
				text: 'x',
				cent: 300,
				einnahme: false,
				kategorie: 'gibtsnicht'
			})
		).toBeNull();
	});

	it('Ungültige Listen werden nicht gespeichert', () => {
		const doppelt = kats().map((k) => (k.id === 'fahrt' ? { ...k, name: 'essen' } : k));
		expect(kassaKategorienSetzen(LAGER, doppelt)).toBeNull();
		const ohneEinnahme = kats().map((k) =>
			k.art === 'einnahme' ? { ...k, aus: true as const } : k
		);
		expect(kassaKategorienSetzen(LAGER, ohneEinnahme)).toBeNull();
		expect(kassaKategorienSetzen(LAGER, kats())).toBeNull();
	});

	it('Packliste: Umbenennen nimmt Posten mit, Entfernen verschiebt sie in die erste Kategorie', () => {
		const vorher = o().packKinder.filter((p) => p.kategorie === 'Waschen').length;
		expect(vorher).toBeGreaterThan(0);
		const liste = o().packKategorien.kinder.map((k) => ({
			alt: k,
			name: k === 'Schlafen' ? 'Schlafsachen' : k
		}));
		const u = packKategorienSetzen(
			LAGER,
			'kinder',
			liste.filter((k) => k.alt !== 'Waschen')
		)!;
		expect(o().packKategorien.kinder).not.toContain('Waschen');
		expect(o().packKategorien.kinder).toContain('Schlafsachen');
		expect(o().packKinder.some((p) => p.kategorie === 'Schlafen')).toBe(false);
		expect(o().packKinder.some((p) => p.kategorie === 'Waschen')).toBe(false);
		expect(o().packKinder.filter((p) => p.kategorie === 'Kleidung').length).toBeGreaterThan(vorher);
		u();
		expect(o().packKategorien.kinder).toContain('Waschen');
		expect(packKategorienSetzen(LAGER, 'kinder', [])).toBeNull();
	});

	it('Ohne Recht „planen“ ändert sich nichts', () => {
		anmelden('eltern');
		expect(kassaKategorienSetzen(LAGER, kats().reverse())).toBeNull();
		expect(packKategorienSetzen(LAGER, 'team', [{ name: 'Alles' }])).toBeNull();
	});
});

describe('Packliste ordnen (Ziehgriff)', () => {
	it('tauscht nur innerhalb der Kategorie, andere Posten bleiben an ihrem Platz', () => {
		const vorher = o().packKinder.map((p) => p.id);
		const kleidung = o()
			.packKinder.filter((p) => p.kategorie === 'Kleidung')
			.map((p) => p.id);
		const neu = [...kleidung].reverse();
		const u = packOrdnen(LAGER, 'kinder', neu)!;
		expect(
			o()
				.packKinder.filter((p) => p.kategorie === 'Kleidung')
				.map((p) => p.id)
		).toEqual(neu);
		const andere = (l: string[]) => l.filter((id) => !kleidung.includes(id));
		expect(andere(o().packKinder.map((p) => p.id))).toEqual(andere(vorher));
		u();
		expect(o().packKinder.map((p) => p.id)).toEqual(vorher);
		expect(packOrdnen(LAGER, 'kinder', kleidung)).toBeNull();
		expect(packOrdnen(LAGER, 'kinder', ['gibtsnicht'])).toBeNull();
	});
});

describe('Echtes Konto (Entscheidung 0022)', () => {
	beforeEach(() => {
		geraet.echt = true;
	});
	afterEach(() => {
		geraet.echt = false;
	});
	const zutaten = () =>
		einkaufPosten(LAGER, o(), demo.lagerplaene[LAGER]).filter((z) => z.menge !== undefined);

	it('ohne Zahlen vom Server: nichts wird mit 0 Kindern gerechnet', () => {
		for (const stand of [{ stand: 'laedt' }, { stand: 'fehler', text: 'weg' }] as const) {
			lagerServerSetzen(LAGER, stand, null);
			expect(kuecheZahlen(LAGER)).toBeNull();
			expect(kinderZahl(LAGER)).toBeNull();
			expect(lagerPortionen(LAGER)).toBe(0);
			expect(zutaten()).toEqual([]);
		}
	});

	it('mit Zahlen: Lücken gehen mit, die Namen kommen vom Server', () => {
		const daten = { ...leereZahlen(), gesamt: 20, ohneAngabe: 4, hinweise: 1 };
		lagerServerSetzen(LAGER, { stand: 'ok', daten }, [{ id: 'z1', name: 'Moni' }]);
		expect(kinderZahl(LAGER)).toBe(20);
		expect(kuecheZahlen(LAGER)).toMatchObject({ ohneAngabe: 4, hinweise: 1 });
		expect(zutaten().length).toBeGreaterThan(0);
		expect(lagerLeitung()).toEqual([{ id: 'z1', name: 'Moni' }]);
		expect(werName('z1')).toBe('Moni');
		expect(werName('p-theresa')).toBe('nicht mehr im Team');
		lagerServerSetzen(LAGER, { stand: 'laedt' }, null);
		expect(werName('z1')).toBe('Name lädt nicht');
	});
});

it('was der Server nicht mehr annähme, wird gar nicht erst eingetragen', () => {
	o().buchungen = Array.from({ length: 900 }, (_, i) => ({
		nr: i + 1,
		datum: '2027-07-12',
		text: 'Einkauf beim Bäcker im Ort',
		cent: -100,
		kategorie: 'essen'
	}));
	const vorher = JSON.stringify(o());
	expect(leitungSetzen(LAGER, 9)).toBeNull();
	expect(JSON.stringify(o())).toBe(vorher);
});
