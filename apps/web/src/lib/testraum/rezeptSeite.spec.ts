import { afterEach, describe, expect, it, vi } from 'vitest';

const ruf = vi.hoisted(() => vi.fn());
vi.mock('./konto', () => ({ ruf, fehlerText: () => 'kein Netz' }));
const { linkAus, rezepteVonSeite } = await import('./rezeptSeite');
afterEach(() => ruf.mockReset());

describe('linkAus', () => {
	it.each([
		['https://kochen.example/a', 'https://kochen.example/a'],
		['http://kochen.example/a?x=1', 'https://kochen.example/a?x=1'],
		['  kochen.example/suppe ', 'https://kochen.example/suppe'],
		['Schau mal: https://kochen.example/a', 'https://kochen.example/a'],
		['Kaiserschmarrn', null],
		['', null],
		['https://', null]
	])('%s', (ein, aus) => expect(linkAus(ein)).toBe(aus));
});

describe('rezepteVonSeite', () => {
	const link = 'https://kochen.example/a';
	const rezept = {
		...{ '@type': 'Recipe', name: 'Linsensuppe', recipeYield: '4 Portionen' },
		...{ url: 'https://werbung.example', recipeIngredient: ['200 g Linsen', '1 Zwiebel'] },
		recipeInstructions: 'Alles kochen.'
	};

	it('liest das Rezept und nennt den eingefügten Link als Quelle', async () => {
		ruf.mockResolvedValue({ art: 'ok', daten: { bloecke: [JSON.stringify(rezept)] } });
		const r = await rezepteVonSeite(link);
		expect(r).toMatchObject({ rezepte: [{ name: 'Linsensuppe', portionen: 4, quelle: link }] });
	});

	it.each([
		[{ art: 'ok', daten: { bloecke: [] } }, /kein lesbares Rezept/],
		[{ art: 'ok', daten: { bloecke: null } }, /nicht öffnen/],
		[{ art: 'falsch' }, /nicht öffnen/],
		[{ art: 'netz' }, /kein Netz/]
	])('sagt, was nicht geht: %j', async (antwort, text) => {
		ruf.mockResolvedValue(antwort);
		expect(await rezepteVonSeite(link)).toEqual({ fehler: expect.stringMatching(text) });
	});
});
