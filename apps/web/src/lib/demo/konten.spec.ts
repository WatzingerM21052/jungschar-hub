import { describe, expect, it } from 'vitest';
import { ansichten, ansichtVon, konten } from './konten';

describe('Ansichten der Testversion', () => {
	it('bietet Eltern, Jugendliche, Mitglied ab 18 und vier Leitungsstufen', () => {
		expect(ansichten).toEqual([
			'eltern',
			'jugend',
			'mitglied',
			'leitung',
			'leitungWichtel',
			'verantwortlich',
			'admin'
		]);
	});

	it('Leitungsansichten nutzen die Leitungsnavigation und haben eine Person', () => {
		expect(konten.leitung).toMatchObject({
			rolle: 'leitung',
			person: 'p-katrin',
			start: '/leitung'
		});
		expect(konten.leitungWichtel).toMatchObject({
			rolle: 'leitung',
			person: 'p-sarah',
			titel: 'Leiter*in',
			name: 'Sarah'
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

	it('Sarah leitet die Wichtel und hat eine eigene Ansicht', () => {
		expect(konten.leitungWichtel).toMatchObject({ rolle: 'leitung', person: 'p-sarah' });
		expect(ansichtVon('leitung', 'p-sarah')).toBe('leitungWichtel');
	});

	it('findet die Ansicht zu Rolle und Person', () => {
		expect(ansichtVon('eltern', 'p-johanna')).toBe('eltern');
		expect(ansichtVon('leitung', 'p-katrin')).toBe('leitung');
		expect(ansichtVon('leitung', 'p-johanna')).toBe('admin');
	});

	it('Familien- und Jugendansichten haben ein Konto', () => {
		expect(konten.eltern.konto).toBe('k-familie-berger');
		expect(konten.jugend.konto).toBe('k-sophie');
		expect(konten.mitglied).toMatchObject({
			rolle: 'jugend',
			konto: 'k-elias',
			titel: 'Mitglied ab 18',
			name: 'Elias',
			zusatz: '19 Jahre',
			start: '/'
		});
	});

	it('unterscheidet Sophie und Elias über das Konto', () => {
		expect(ansichtVon('jugend', 'p-katrin', 'k-sophie')).toBe('jugend');
		expect(ansichtVon('jugend', 'p-katrin', 'k-elias')).toBe('mitglied');
		expect(ansichtVon('eltern', 'p-katrin', 'k-familie-berger')).toBe('eltern');
		// Unbekanntes oder fehlendes Konto: die Ansicht der Rolle.
		expect(ansichtVon('jugend', 'p-katrin', null)).toBe('jugend');
		expect(ansichtVon('leitung', 'p-johanna', 'k-elias')).toBe('admin');
	});

	it('eine GL ohne eigene Ansicht fällt auf die Leitungsansicht zurück', () => {
		expect(ansichtVon('leitung', 'p-lukas')).toBe('leitung');
	});
});
