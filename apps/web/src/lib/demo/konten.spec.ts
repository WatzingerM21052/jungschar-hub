import { describe, expect, it } from 'vitest';
import { ansichten, ansichtVon, konten } from './konten';

describe('Ansichten der Testversion', () => {
	it('bietet Eltern, Jugendliche und drei Leitungsstufen', () => {
		expect(ansichten).toEqual(['eltern', 'jugend', 'leitung', 'verantwortlich', 'admin']);
	});

	it('Leitungsansichten nutzen die Leitungsnavigation und haben eine Stufe', () => {
		expect(konten.leitung).toMatchObject({ rolle: 'leitung', stufe: 'gl', start: '/leitung' });
		expect(konten.verantwortlich).toMatchObject({
			rolle: 'leitung',
			stufe: 'verantwortlich',
			titel: 'Jungschar-Verantwortliche*r',
			name: 'Theresa'
		});
		expect(konten.admin).toMatchObject({
			rolle: 'leitung',
			stufe: 'admin',
			titel: 'Admin',
			name: 'Johanna'
		});
	});

	it('findet die Ansicht zu Rolle und Stufe', () => {
		expect(ansichtVon('eltern', 'admin')).toBe('eltern');
		expect(ansichtVon('leitung', 'gl')).toBe('leitung');
		expect(ansichtVon('leitung', 'admin')).toBe('admin');
	});
});
