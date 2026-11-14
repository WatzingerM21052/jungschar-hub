import { beforeEach, describe, expect, it } from 'vitest';
import type { Person } from '../verwaltung/modell';
import { darfMinisFuehren, hatGlRecht, istMinisVerantwortlich } from '../verwaltung/rechte';
import { uebernahmeAblehnen, vertretungBestaetigen } from './minisAktionen.svelte';
import {
	glErnennen,
	minisEntziehen,
	minisVergeben,
	personAnlegen
} from './verwaltungAktionen.svelte';
import { albumSichtbarkeit, demo, demoZuruecksetzen, glRechtFehlt } from './zustand.svelte';

// P0b (Spez. 2026-11-06): Zusatzrolle „Minis-Verantwortliche“.

const person = (id: string) => demo.personen.find((p) => p.id === id)!;
const alsLeitung = (personId: string) => {
	demo.rolle = 'leitung';
	demo.hauptrolle = 'leitung';
	demo.ichId = personId;
};
const stand = () => JSON.stringify({ w: demo.dienstwochen, v: demo.vertretungen });

describe('Rechte: Minis-Verantwortliche', () => {
	const p = (stufe: Person['stufe'], minis?: boolean): Person => ({
		id: 'x',
		name: 'X',
		stufe,
		minis
	});

	it('Stufe „minis“ oder Zusatzrolle zählt als Minis-Verantwortliche', () => {
		expect(istMinisVerantwortlich(p('minis'))).toBe(true);
		expect(istMinisVerantwortlich(p('gl', true))).toBe(true);
		expect(istMinisVerantwortlich(p('gl'))).toBe(false);
	});

	it('den Plan führen Minis-Verantwortliche und die Verwaltung, keine normale GL', () => {
		expect(darfMinisFuehren(p('gl'))).toBe(false);
		expect(darfMinisFuehren(p('gl', true))).toBe(true);
		expect(darfMinisFuehren(p('minis'))).toBe(true);
		expect(darfMinisFuehren(p('verantwortlich'))).toBe(true);
		expect(darfMinisFuehren(p('admin'))).toBe(true);
	});

	it('eine reine Minis-Person hat kein einziges GL-Recht', () => {
		expect(hatGlRecht(p('minis'), 'planen')).toBe(false);
		expect(hatGlRecht(p('minis'), 'anwesenheit')).toBe(false);
	});
});

describe('Testkonten', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Markus ist nur Minis-Verantwortlicher, Sarah GL mit Zusatzrolle, Katrin ohne', () => {
		expect(person('p-markus')).toMatchObject({ stufe: 'minis' });
		expect(person('p-sarah')).toMatchObject({ stufe: 'gl', minis: true });
		expect(person('p-katrin').minis).toBeFalsy();
	});

	it('Markus darf keine GL-Aktion', () => {
		alsLeitung('p-markus');
		expect(glRechtFehlt('planen')).toBe(true);
	});

	it('Markus entscheidet nicht über Galerie-Alben, Sarah schon', () => {
		alsLeitung('p-markus');
		const vorher = JSON.stringify(demo.alben);
		expect(albumSichtbarkeit('start', 'oeffentlich')).toBeNull();
		expect(JSON.stringify(demo.alben)).toBe(vorher);
		alsLeitung('p-sarah');
		expect(albumSichtbarkeit('start', 'oeffentlich')).not.toBeNull();
	});
});

describe('Minis-Plan führen', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Katrin (GL ohne Rolle) ändert nichts', () => {
		alsLeitung('p-katrin');
		const vorher = stand();
		// P9a: Vertretungen statt Tausch je Dienstrolle.
		expect(vertretungBestaetigen('v-start-wartet')).toBeNull();
		expect(uebernahmeAblehnen('v-start-wartet')).toBeNull();
		expect(stand()).toBe(vorher);
	});

	for (const id of ['p-sarah', 'p-markus', 'p-theresa', 'p-johanna']) {
		it(`${id} bestätigt Vertretungen`, () => {
			alsLeitung(id);
			expect(vertretungBestaetigen('v-start-wartet')).not.toBeNull();
			expect(demo.vertretungen.find((v) => v.id === 'v-start-wartet')?.bestaetigt).toBe(true);
		});
	}
});

describe('Minis-Verantwortung vergeben und entziehen', () => {
	beforeEach(() => demoZuruecksetzen());

	it('die Verwaltung vergibt und entzieht, beides protokolliert', () => {
		alsLeitung('p-theresa');
		const vorher = demo.protokoll.length;
		expect(minisVergeben('p-katrin')).toBe(true);
		expect(person('p-katrin').minis).toBe(true);
		expect(minisVergeben('p-katrin')).toBe(false);
		expect(minisEntziehen('p-katrin')).toBe(true);
		expect(person('p-katrin').minis).toBeFalsy();
		expect(
			demo.protokoll
				.slice(vorher)
				.map((e) => e.aktion)
				.sort()
		).toEqual(['minis-entzogen', 'minis-vergeben']);
	});

	it('eine GL vergibt nichts, auch nicht sich selbst', () => {
		alsLeitung('p-katrin');
		expect(minisVergeben('p-katrin')).toBe(false);
		expect(minisVergeben('p-michael')).toBe(false);
		expect(person('p-michael').minis).toBeFalsy();
	});

	it('Minis-Verantwortliche vergeben die Rolle nicht weiter', () => {
		alsLeitung('p-sarah');
		expect(minisVergeben('p-michael')).toBe(false);
	});

	it('bei einer reinen Minis-Person gibt es nichts zu vergeben oder zu entziehen', () => {
		alsLeitung('p-theresa');
		expect(minisVergeben('p-markus')).toBe(false);
		expect(minisEntziehen('p-markus')).toBe(false);
		expect(person('p-markus').stufe).toBe('minis');
	});

	it('eine reine Minis-Person anlegen', () => {
		alsLeitung('p-theresa');
		const id = personAnlegen('Anna', 'minis')!;
		expect(person(id)).toMatchObject({ name: 'Anna', stufe: 'minis' });
		expect(personAnlegen('Ben')).not.toBeNull();
	});

	it('wird eine reine Minis-Person GL, bleibt die Minis-Verantwortung', () => {
		alsLeitung('p-theresa');
		expect(glErnennen('p-markus', demo.gruppen[0].id)).toBe(true);
		expect(person('p-markus')).toMatchObject({ stufe: 'gl', minis: true });
	});
});
