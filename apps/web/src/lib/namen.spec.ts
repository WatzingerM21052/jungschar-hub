import { describe, expect, it } from 'vitest';
import { anzeigeNamen } from './namen';

describe('anzeigeNamen', () => {
	it('zeigt eindeutige Vornamen ohne Zusatz', () => {
		const n = anzeigeNamen([
			{ id: 'a', vorname: 'Lena', nachname: 'Berger' },
			{ id: 'b', vorname: 'Ben', nachname: 'Huber' }
		]);
		expect([...n.values()]).toEqual(['Lena', 'Ben']);
	});

	it('hängt bei doppelten Vornamen das Nachnamen-Initial an', () => {
		const n = anzeigeNamen([
			{ id: 'a', vorname: 'Anna', nachname: 'Berger' },
			{ id: 'b', vorname: 'Ben', nachname: 'Huber' },
			{ id: 'c', vorname: 'anna ', nachname: 'Kraml' }
		]);
		expect(n.get('a')).toBe('Anna B.');
		expect(n.get('b')).toBe('Ben');
		expect(n.get('c')).toBe('anna K.');
	});

	it('funktioniert auch dreifach', () => {
		const n = anzeigeNamen([
			{ id: 'a', vorname: 'Anna', nachname: 'Berger' },
			{ id: 'b', vorname: 'Anna', nachname: 'Kraml' },
			{ id: 'c', vorname: 'Anna', nachname: 'Mayr' }
		]);
		expect([...n.values()]).toEqual(['Anna B.', 'Anna K.', 'Anna M.']);
	});

	it('nummeriert bei gleichem Initial, statt mehr vom Nachnamen zu zeigen', () => {
		const n = anzeigeNamen([
			{ id: 'a', vorname: 'Anna', nachname: 'Berger' },
			{ id: 'b', vorname: 'Anna', nachname: 'Bauer' },
			{ id: 'c', vorname: 'Anna', nachname: 'Kraml' }
		]);
		expect([...n.values()]).toEqual(['Anna B. (1)', 'Anna B. (2)', 'Anna K.']);
	});

	it('nummeriert, wenn der Nachname fehlt', () => {
		const n = anzeigeNamen([
			{ id: 'a', vorname: 'Anna' },
			{ id: 'b', vorname: 'Anna' }
		]);
		expect([...n.values()]).toEqual(['Anna (1)', 'Anna (2)']);
	});

	it('gibt bei leerer Liste eine leere Zuordnung', () => {
		expect(anzeigeNamen([]).size).toBe(0);
	});
});
