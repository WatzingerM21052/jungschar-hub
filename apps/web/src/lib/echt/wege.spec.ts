import { describe, expect, it } from 'vitest';
import { seiteFertig, seiteOffen, wegFuer } from './wege';

describe('Wege für echte Konten (Entscheidung 0015)', () => {
	it('weiß, welche Seiten der Server ganz speichert', () => {
		for (const ja of [
			'/',
			'/kalender',
			'/leitung',
			'/leitung/elternbriefe/[id]',
			'/leitung/rezepte/[id]',
			'/spiele/[id]',
			'/datenschutz',
			null
		])
			expect(seiteFertig(ja, true), String(ja)).toBe(true);
		for (const nein of [
			'/leitung/gruppe/[kind]',
			'/leitung/verwaltung/protokoll',
			'/einloggen',
			'/muster'
		])
			expect(seiteFertig(nein, true), nein).toBe(false);
	});
	it('öffnet der Verwaltung die ganze App, außer den Seiten der Testversion', () => {
		for (const ja of ['/leitung/minis', '/galerie', '/fundbuero', '/archiv', null])
			expect(seiteOffen(ja, true), String(ja)).toBe(true);
		for (const nein of ['/einloggen', '/anmelden', '/muster', '/muster/tageszeit'])
			expect(seiteOffen(nein, true), nein).toBe(false);
		expect(seiteOffen('/leitung/verwaltung/protokoll', false)).toBe(false);
	});
	it('gibt Termine und Leitungsraum nur der Verwaltung', () => {
		for (const ja of [
			'/archiv',
			'/feedback',
			'/aktionen',
			'/aktionen/[id]',
			'/fundbuero',
			'/galerie',
			'/galerie/[id]',
			'/leitung/gruppe',
			'/mehr/pass',
			'/minis',
			'/leitung/minis',
			'/neuigkeiten'
		])
			expect(seiteFertig(ja, false), ja).toBe(true);
		expect(seiteFertig('/leitung/aktionen', true)).toBe(true);
		expect(seiteFertig('/aktionen/[id]/organisation', true)).toBe(true);
		for (const nein of [
			'/kalender',
			'/leitung',
			'/leitung/elternbriefe',
			'/leitung/rezepte',
			'/organisation',
			'/aktionen/[id]/programm',
			'/aktionen/[id]/organisation'
		])
			expect(seiteOffen(nein, false), nein).toBe(false);
	});
	it('führt zu den Seiten, die der Server schon hat', () => {
		expect(wegFuer('/leitung/gruppe#aufnehmen', true)).toBe('/konto/einladen');
		expect(wegFuer('/leitung/gruppe#abzeichen', true)).toBe('/leitung/gruppe#abzeichen');
		expect(wegFuer('/konto/gruppen', true)).toBe('/leitung/gruppe');
		expect(wegFuer('/leitung/verwaltung#anfragen', true)).toBe('/leitung/verwaltung#anfragen');
		expect(wegFuer('/leitung/verwaltung', false)).toBeNull();
		expect(wegFuer('/mehr/kinder', false)).toBe('/konto/kinder');
		expect(wegFuer('/kalender?neu', true)).toBe('/kalender?neu');
		expect(wegFuer('/galerie', false)).toBe('/galerie');
		expect(wegFuer('/archiv', true)).toBe('/archiv');
		expect(wegFuer('/archiv', false)).toBe('/archiv');
		expect(wegFuer('/feedback', false)).toBe('/feedback');
	});
});
