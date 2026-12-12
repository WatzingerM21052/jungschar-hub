import { describe, expect, it } from 'vitest';
import { ansichten, ansichtVon, konten } from './konten';

describe('Ansichten der Testversion', () => {
	// Paket 7: Veronika als zweite Verantwortliche (Admin-Übergabe zu zweit).
	it('bietet zwei Familien, Jugendliche, Mitglied ab 18 und sechs Leitungsansichten', () => {
		expect(ansichten).toEqual([
			'eltern',
			'grossfamilie',
			'jugend',
			'mitglied',
			'leitung',
			'leitungWichtel',
			'minis',
			'verantwortlich',
			'verantwortlich2',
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
		expect(konten.verantwortlich2).toMatchObject({
			rolle: 'leitung',
			person: 'p-veronika',
			titel: 'Jungschar-Verantwortliche*r',
			name: 'Veronika'
		});
		expect(ansichtVon('leitung', 'p-veronika')).toBe('verantwortlich2');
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

describe('Avatarfarben (Design-Runde B1 §1)', () => {
	it('keine Avatarfarbe ist Rot, Admin Johanna eingeschlossen', () => {
		for (const konto of Object.values(konten)) {
			expect(konto.farbe).not.toMatch(/rot|warnung/);
		}
	});

	it('Jugendliche und Mitglieder haben ihre Kinderfarbe (als 1. Kind des Kontos)', () => {
		expect(konten.jugend.farbe).toBe('var(--farbe-kind-1)');
		expect(konten.mitglied.farbe).toBe('var(--farbe-kind-1)');
	});

	it('keine Avatarfarbe ist eine Gruppenfarbe', () => {
		for (const konto of Object.values(konten)) {
			expect(konto.farbe).not.toMatch(/gruppe|petrol-500|ocker\)|wappen-gruen/);
		}
	});
});

describe('E-Mail der Demo-Konten (Rework P4)', () => {
	it('jedes Demo-Konto hat eine erfundene Adresse unter example.org', () => {
		for (const a of ansichten) expect(konten[a].email).toMatch(/^[a-z0-9.-]+@example\.org$/);
		expect(new Set(ansichten.map((a) => konten[a].email)).size).toBe(ansichten.length);
	});
});

describe('Familie Steinbauer (Testfamilie)', () => {
	it('entsteht erst beim Einloggen, neun Kinder von keinem bis 10 000 Abzeichen', async () => {
		const { demo, demoZuruecksetzen } = await import('./zustand.svelte');
		const { anmelden } = await import('./sitzung.svelte');
		demoZuruecksetzen();
		expect(demo.kinder.some((k) => k.nachname === 'Steinbauer')).toBe(false);
		anmelden('grossfamilie');
		const kinder = demo.kinder.filter((k) => k.eltern.includes('k-familie-steinbauer'));
		expect(kinder).toHaveLength(9);
		const mengen = kinder.map((k) => (demo.abzeichen[k.id] ?? []).length);
		expect(Math.min(...mengen)).toBe(0);
		expect(Math.max(...mengen)).toBe(10_000);
		// Zweimal einloggen legt nichts doppelt an.
		anmelden('grossfamilie');
		expect(demo.kinder.filter((k) => k.nachname === 'Steinbauer')).toHaveLength(9);
		demoZuruecksetzen();
	});
});
