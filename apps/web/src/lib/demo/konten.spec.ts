import { describe, expect, it } from 'vitest';
import { ansichten, ansichtVon, konten } from './konten';

describe('Ansichten der Testversion', () => {
	it('bietet Eltern, Jugendliche und drei Leitungsstufen', () => {
		expect(ansichten).toEqual(['eltern', 'jugend', 'leitung', 'verantwortlich', 'admin']);
	});

	it('Leitungsansichten nutzen die Leitungsnavigation und haben eine Person', () => {
		expect(konten.leitung).toMatchObject({
			rolle: 'leitung',
			person: 'p-katrin',
			start: '/leitung'
		});
		expect(konten.verantwortlich).toMatchObject({
			rolle: 'leitung',
			person: 'p-theresa',
			titel: 'Jungschar-Verantwortliche*r',
			name: 'Theresa'
		});
		expect(konten.admin).toMatchObject({
			rolle: 'leitung',
			person: 'p-johanna',
			titel: 'Admin',
			name: 'Johanna'
		});
	});

	it('findet die Ansicht zu Rolle und Person', () => {
		expect(ansichtVon('eltern', 'p-johanna')).toBe('eltern');
		expect(ansichtVon('leitung', 'p-katrin')).toBe('leitung');
		expect(ansichtVon('leitung', 'p-johanna')).toBe('admin');
	});

	it('eine GL ohne eigene Ansicht fällt auf die Leitungsansicht zurück', () => {
		expect(ansichtVon('leitung', 'p-sarah')).toBe('leitung');
	});
});
