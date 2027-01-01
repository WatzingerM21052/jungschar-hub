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
			'/leitung/verwaltung/protokoll',
			'/spiele/[id]',
			'/datenschutz',
			null
		])
			expect(seiteFertig(ja, 'verwaltung'), String(ja)).toBe(true);
		for (const nein of ['/einloggen', '/muster'])
			expect(seiteFertig(nein, 'verwaltung'), nein).toBe(false);
	});
	it('öffnet der Verwaltung die ganze App, außer den Seiten der Testversion', () => {
		for (const ja of ['/leitung/minis', '/galerie', '/fundbuero', '/archiv', null])
			expect(seiteOffen(ja, 'verwaltung'), String(ja)).toBe(true);
		for (const nein of ['/einloggen', '/anmelden', '/muster', '/muster/tageszeit'])
			expect(seiteOffen(nein, 'verwaltung'), nein).toBe(false);
		expect(seiteOffen('/leitung/verwaltung/protokoll', 'alle')).toBe(false);
	});
	it('öffnet allen anderen nur, was für sie gedacht ist', () => {
		for (const ja of [
			'/archiv',
			'/feedback',
			'/aktionen',
			'/aktionen/[id]',
			'/kalender',
			'/fundbuero',
			'/galerie',
			'/galerie/[id]',
			'/leitung/gruppe',
			'/mehr/pass',
			'/minis',
			'/leitung/minis',
			'/neuigkeiten'
		])
			expect(seiteFertig(ja, 'alle'), ja).toBe(true);
		expect(seiteFertig('/leitung/aktionen', 'verwaltung')).toBe(true);
		expect(seiteFertig('/aktionen/[id]/organisation', 'verwaltung')).toBe(true);
		for (const nein of [
			'/leitung',
			'/leitung/elternbriefe',
			'/leitung/rezepte',
			'/organisation',
			'/aktionen/[id]/programm',
			'/aktionen/[id]/organisation',
			'/leitung/gruppe/[kind]'
		])
			expect(seiteOffen(nein, 'alle'), nein).toBe(false);
	});
	it('gibt Gruppenleitungen den Leitungsraum ohne Elternbriefe und Verwaltung', () => {
		for (const ja of [
			'/leitung',
			'/leitung/aufgaben',
			'/leitung/gruppe/[kind]',
			'/leitung/rezepte/[id]',
			'/kalender'
		])
			expect(seiteFertig(ja, 'gl'), ja).toBe(true);
		for (const nein of [
			'/leitung/verwaltung',
			'/leitung/verwaltung/protokoll',
			'/leitung/elternbriefe',
			'/leitung/elternabend/[id]'
		])
			expect(seiteOffen(nein, 'gl'), nein).toBe(false);
	});
	it('führt zu den Seiten, die der Server schon hat', () => {
		expect(wegFuer('/leitung/gruppe#aufnehmen', 'verwaltung')).toBe('/konto/einladen');
		expect(wegFuer('/leitung/gruppe#abzeichen', 'verwaltung')).toBe('/leitung/gruppe#abzeichen');
		expect(wegFuer('/konto/gruppen', 'verwaltung')).toBe('/leitung/gruppe');
		expect(wegFuer('/leitung/verwaltung#anfragen', 'verwaltung')).toBe(
			'/leitung/verwaltung#anfragen'
		);
		expect(wegFuer('/leitung/verwaltung', 'alle')).toBeNull();
		expect(wegFuer('/mehr/kinder', 'alle')).toBe('/konto/kinder');
		expect(wegFuer('/kalender?neu', 'verwaltung')).toBe('/kalender?neu');
		expect(wegFuer('/galerie', 'alle')).toBe('/galerie');
		expect(wegFuer('/archiv', 'verwaltung')).toBe('/archiv');
		expect(wegFuer('/archiv', 'alle')).toBe('/archiv');
		expect(wegFuer('/feedback', 'alle')).toBe('/feedback');
	});
});
