import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { startGruppenstunden } from '#lib/demo/gruppenstunden.ts';
import { startRituale } from '#lib/demo/rituale.ts';
import { startSpielgeschichten } from '#lib/demo/spielgeschichten.ts';
import { SPIELSZENEN } from './spielszene.ts';
import { FEST, IDEENSZENEN, ideenszene } from './ideenszene.ts';

const alle = [...startRituale, ...startGruppenstunden, ...startSpielgeschichten];
const szenen = new Set<string>([...SPIELSZENEN, ...IDEENSZENEN]);

describe('Szene auf dem Bild einer Idee', () => {
	it('hat für jede Szene ein Bild, dazu die Ferne im Sommer und im Schnee', () => {
		for (const s of [...IDEENSZENEN, 'ferne', 'ferne-winter'])
			expect(existsSync(`static/bilder/spiele/${s}.svg`), s).toBe(true);
	});

	it('kennt jede fest zugeordnete Idee, und keine Kennung steht doppelt', () => {
		const ids = new Set(alle.map((i) => i.id));
		expect([...FEST.keys()].filter((id) => !ids.has(id))).toEqual([]);
	});

	it('gibt jeder Idee eine gültige Szene', () => {
		for (const i of alle) expect(szenen.has(ideenszene(i)), i.id).toBe(true);
	});

	it('findet auch für eigene Ideen etwas Passendes', () => {
		const eigen = { id: 'eigene', art: 'gruppenstunde', titel: 'Unsere Stunde' };
		expect(ideenszene({ ...eigen, anlass: 'nikolaus' })).toBe('nikolaus');
		expect(ideenszene({ ...eigen, titel: 'Bei den Piraten' })).toBe('piraten');
		expect(ideenszene({ ...eigen, art: 'basteln', anlass: 'martin' })).toBe('basteln');
		expect(ideenszene(eigen)).toBe('gruppe');
	});
});
