import { describe, expect, it } from 'vitest';
import { startKinder, startPersonen, startVerwaltungsgruppen } from './verwaltung';

describe('Startdaten der Verwaltung', () => {
	it('hat für jede Stufe eine Person, Johanna ist Ursprungs-Admin', () => {
		const person = (id: string) => startPersonen.find((p) => p.id === id)!;
		expect(person('p-katrin')).toMatchObject({ name: 'Katrin', stufe: 'gl' });
		expect(person('p-theresa')).toMatchObject({
			name: 'Theresa',
			stufe: 'verantwortlich'
		});
		expect(person('p-johanna')).toMatchObject({ name: 'Johanna', stufe: 'admin', ursprung: true });
	});

	it('übernimmt Füchse und Wichtel mit Leitung', () => {
		expect(startVerwaltungsgruppen.map((g) => [g.id, g.name, g.leitung])).toEqual([
			['fuechse', 'Füchse', ['p-katrin', 'p-michael']],
			['wichtel', 'Wichtel', ['p-sarah', 'p-lukas']]
		]);
	});

	it('übernimmt alle 14 Kinder mit ihrer Gruppe, alle aktiv', () => {
		expect(startKinder).toHaveLength(14);
		expect(startKinder.find((k) => k.id === 'k-anna-k')).toMatchObject({
			vorname: 'Anna',
			nachname: 'Kraml',
			gruppen: ['fuechse'],
			status: 'aktiv'
		});
		expect(startKinder.find((k) => k.id === 'k-ida')?.gruppen).toEqual(['wichtel']);
		expect(startKinder.every((k) => k.status === 'aktiv')).toBe(true);
	});

	it('jede Leitungsperson gibt es auch als Person', () => {
		const ids = startPersonen.map((p) => p.id);
		for (const g of startVerwaltungsgruppen) for (const l of g.leitung) expect(ids).toContain(l);
	});

	it('Anna Kraml hat Stammblatt-Daten wie im Entwurf', () => {
		const anna = startKinder.find((k) => k.id === 'k-anna-k')!;
		expect(anna).toMatchObject({ rufname: 'Anni', geburtsdatum: '2017-03-14', tshirt: '140' });
		expect(anna.erlaubnisse).toMatchObject({ alleinHeim: false, rad: false, privatauto: true });
		expect(anna.notfall.kontakte.map((k) => k.name)).toEqual(['Martin Kraml', 'Eva Kraml']);
		expect(anna.abholung).toHaveLength(2);
		expect(anna.vorschlaege).toHaveLength(1);
	});

	it('zweiter Notfallkontakt hat einen echten Vornamen, Geschwister denselben', () => {
		for (const k of startKinder) {
			const [vorname] = k.notfall.kontakte[1].name.split(' ');
			expect(vorname).not.toBe(k.notfall.kontakte[1].beziehung);
		}
		const lena = startKinder.find((k) => k.id === 'k-lena')!;
		const jonas = startKinder.find((k) => k.id === 'k-jonas')!;
		expect(lena.notfall.kontakte[1]).toEqual(jonas.notfall.kontakte[1]);
		expect(lena.notfall.kontakte[1].name).toMatch(/^(Thomas|Michael|Andreas|Stefan) Berger$/);
		// Verschiedene Familien haben verschiedene Nummern.
		const nummer = new Map<string, string>();
		for (const k of startKinder) {
			const t = k.notfall.kontakte[1].telefon;
			expect(nummer.get(t) ?? k.nachname).toBe(k.nachname);
			nummer.set(t, k.nachname);
		}
	});

	it('jedes Kind hat zwei Notfallkontakte, Geburtsdatum und Erlaubnisse', () => {
		for (const k of startKinder) {
			expect(k.notfall.kontakte).toHaveLength(2);
			expect(k.geburtsdatum).toMatch(/^\d{4}-\d{2}-\d{2}$/);
			expect(Object.keys(k.erlaubnisse).length).toBeGreaterThan(0);
		}
	});
});
