import { describe, expect, it } from 'vitest';
import { seiteOffen, wegFuer } from './wege';

describe('Wege für echte Konten (Entscheidung 0015)', () => {
	it('öffnet nur, was der Server speichert', () => {
		for (const ja of [
			'/',
			'/kalender',
			'/leitung',
			'/leitung/rezepte/[id]',
			'/spiele/[id]',
			'/datenschutz',
			null
		])
			expect(seiteOffen(ja, true), String(ja)).toBe(true);
		for (const nein of [
			'/leitung/minis',
			'/leitung/elternbriefe',
			'/leitung/gruppe/[kind]',
			'/galerie',
			'/fundbuero',
			'/feedback',
			'/einloggen',
			'/muster'
		])
			expect(seiteOffen(nein, true), nein).toBe(false);
	});
	it('gibt Termine und Leitungsraum nur der Verwaltung', () => {
		for (const nein of ['/kalender', '/leitung', '/leitung/rezepte', '/organisation'])
			expect(seiteOffen(nein, false), nein).toBe(false);
	});
	it('führt zu den Seiten, die der Server schon hat', () => {
		expect(wegFuer('/leitung/gruppe#aufnehmen', true)).toBe('/konto/gruppen');
		expect(wegFuer('/leitung/verwaltung', true)).toBe('/konto/einladen');
		expect(wegFuer('/mehr/kinder', false)).toBe('/konto/kinder');
		expect(wegFuer('/kalender?neu', true)).toBe('/kalender?neu');
		expect(wegFuer('/galerie', true)).toBeNull();
	});
});
