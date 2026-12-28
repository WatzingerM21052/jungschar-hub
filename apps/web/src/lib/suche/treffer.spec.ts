import { expect, it } from 'vitest';
import { guete, hervorgehoben, suchBlock, suchWoerter, type Suchbar } from './treffer';

const eintrag = (titel: string, auch = ''): Suchbar => ({
	id: titel,
	titel,
	unter: '',
	icon: 'info',
	pfad: '/',
	auch
});

it('Titelanfang vor Wortanfang vor Wortmitte vor verwandten Wörtern', () => {
	const g = (titel: string, auch = '') => guete(['lager'], titel, auch);
	expect(g('Lagerfeuer')).toBeGreaterThan(g('Unser Lager'));
	expect(g('Unser Lager')).toBeGreaterThan(g('Wegelagerer'));
	expect(g('Wegelagerer')).toBeGreaterThan(g('Ausflug', 'Lager'));
	expect(g('Ausflug')).toBe(0);
});

it('jedes Wort muss vorkommen, Groß und Klein und Umlaute sind egal', () => {
	expect(guete(suchWoerter('KÜCHE plan'), 'Kuechenplan', '')).toBeGreaterThan(0);
	expect(guete(suchWoerter('küche fuchs'), 'Küchenplan', '')).toBe(0);
});

it('Block: beste zuerst, gekürzt, mit Gesamtzahl und ohne die verwandten Wörter', () => {
	const b = suchBlock(
		'Alles',
		['lager'],
		[eintrag('Wegelagerer'), eintrag('Ausflug', 'Lager'), eintrag('Lager')],
		2
	);
	expect(b.treffer.map((t) => t.titel)).toEqual(['Lager', 'Wegelagerer']);
	expect(b.gesamt).toBe(3);
	expect(b.treffer[0]).not.toHaveProperty('auch');
});

it('hervorgehoben wird das Gesuchte, sonst nichts', () => {
	expect(hervorgehoben('Unser Lager', 'lag')).toEqual(['Unser ', 'Lag', 'er']);
	expect(hervorgehoben('Fundbüro', 'fundbuero')).toEqual(['Fundbüro', '', '']);
});
