import { beforeEach, describe, expect, it } from 'vitest';
import { einkaufsliste, kassaStand, kinderdienstPlan } from './lagerorga';
import {
	buchen,
	einkaufExtraDazu,
	einkaufHaken,
	essenSetzen,
	gerichtLoeschen,
	gerichtSpeichern,
	gerichtVerwendet,
	kinderZahl,
	kinderdienstTauschen,
	kleingruppenSetzen,
	kuecheZahlen,
	leitungSetzen,
	leitungsdienstSetzen,
	packDazu,
	packWeg,
	stornieren,
	todoHaken,
	todoSpeichern
} from './lagerorgaAktionen.svelte';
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
				kategorie: 'Essen'
			})
		).toBeNull();
		expect(o().essen['2027-07-15|mittag']).toBeUndefined();
	});
});

describe('Küche und Essen', () => {
	it('Zahlen aus den Anmeldungen, ohne Warteliste und ohne Namen', () => {
		const k = kuecheZahlen(LAGER);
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

	it('Gericht anlegen säubert, löschen öffnet die Mahlzeiten, Rückgängig bringt alles zurück', () => {
		const r = gerichtSpeichern(LAGER, {
			name: '  Linsen-Dal ',
			vegetarisch: false,
			vegan: true,
			allergene: ['L', 'L'],
			zutaten: [
				{ name: ' Linsen ', menge: 70, einheit: 'g', abteilung: 'Trockenware' },
				{ name: '', menge: 5, einheit: 'g', abteilung: 'Trockenware' },
				{ name: 'Wasser', menge: 0, einheit: 'ml', abteilung: 'Getränke' }
			]
		})!;
		const g = o().gerichte.find((x) => x.id === r.id)!;
		expect(g).toMatchObject({
			name: 'Linsen-Dal',
			vegetarisch: true,
			vegan: true,
			allergene: ['L']
		});
		expect(g.zutaten).toEqual([
			{ name: 'Linsen', menge: 70, einheit: 'g', abteilung: 'Trockenware' }
		]);

		expect(gerichtVerwendet(LAGER, 'fruehstueck')).toBe(2);
		const u = gerichtLoeschen(LAGER, 'fruehstueck')!;
		expect(o().essen['2027-07-13|fruehstueck']).toBeUndefined();
		expect(gerichtLoeschen(LAGER, 'tomatensosse')).not.toBeNull();
		expect(o().essen['2027-07-12|abendessen']).toEqual({ gericht: 'bolognese' });
		u();
		expect(o().essen['2027-07-13|fruehstueck']).toEqual({ gericht: 'fruehstueck' });
	});

	it('mehr Leitung heißt mehr Einkauf', () => {
		const plan = demo.lagerplaene[LAGER];
		const k = kuecheZahlen(LAGER);
		const vorher = einkaufsliste(o(), plan, k, kinderZahl(LAGER) + o().leitung).find(
			(z) => z.name === 'Brot'
		)!.menge;
		leitungSetzen(LAGER, o().leitung + 4);
		const nachher = einkaufsliste(o(), plan, k, kinderZahl(LAGER) + o().leitung).find(
			(z) => z.name === 'Brot'
		)!.menge;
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
			kategorie: 'Essen'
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
			buchen(LAGER, { datum: '2027-07-12', text: 'x', cent: 0, einnahme: true, kategorie: 'Essen' })
		).toBeNull();
	});
});
