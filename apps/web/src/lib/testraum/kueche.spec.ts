import { afterEach, describe, expect, it, vi } from 'vitest';
import { kuechenNamenHolen, kuechenZahlenHolen } from './kueche';

/* Alles oder nichts (Entscheidung 0017): Eine Teilsumme würde Allergien verschweigen. */
const zahlen = (gesamt: number, hier: number, A = 0) => ({
	seiten: 2,
	gesamt,
	wartend: 1,
	ohneAngabe: 0,
	mitAllergie: A,
	ernaehrung: { alles: hier, vegetarisch: 0, vegan: 0, offen: 0 },
	allergene: A ? { A } : {},
	hinweise: 0
});
let rufe: string[] = [];
/** Antworten je Seite; der letzte Eintrag gilt auch für weitere Versuche. */
function server(seiten: unknown[][]) {
	rufe = [];
	const dran = seiten.map(() => 0);
	vi.stubGlobal('fetch', async (adresse: string, init: RequestInit) => {
		const { seite } = JSON.parse(String(init.body)) as { seite: number };
		rufe.push(`${adresse.replace(/^.*\/api/, '')} ${seite}`);
		const d = seiten[seite][Math.min(dran[seite]++, seiten[seite].length - 1)];
		return d === 500 ? new Response('{}', { status: 500 }) : new Response(JSON.stringify(d));
	});
}
afterEach(() => vi.unstubAllGlobals());

describe('Küchenübersicht vom Server', () => {
	it('zählt alle Seiten zusammen', async () => {
		server([[zahlen(22, 10, 2)], [zahlen(22, 12, 3)]]);
		const r = await kuechenZahlenHolen('lager');
		expect(r).toMatchObject({
			art: 'ok',
			daten: {
				gesamt: 22,
				wartend: 1,
				mitAllergie: 5,
				allergene: { A: 5 },
				ernaehrung: { alles: 22 }
			}
		});
		expect(rufe).toEqual(['/kueche 0', '/kueche 1']);
	});

	it('fehlt eine Seite, gibt es keine Zahlen', async () => {
		server([[zahlen(22, 10, 2)], [500]]);
		expect((await kuechenZahlenHolen('lager')).art).not.toBe('ok');
	});

	it('eine kurz gestörte Seite wird noch einmal geholt', async () => {
		server([[zahlen(22, 10)], [500, zahlen(22, 12)]]);
		expect(await kuechenZahlenHolen('lager')).toMatchObject({ daten: { gesamt: 22 } });
	});

	it('ändert sich die Liste dazwischen, wird neu geladen oder abgebrochen', async () => {
		server([[zahlen(22, 10), zahlen(23, 10)], [zahlen(23, 13)]]);
		expect(await kuechenZahlenHolen('lager')).toMatchObject({ daten: { gesamt: 23 } });
		server([[zahlen(22, 10)], [zahlen(22, 11)]]);
		expect((await kuechenZahlenHolen('lager')).art).toBe('netz');
	});

	it('Namen: ohne Karte bleibt „ohne Angabe“, fehlende Ernährung „offen“', async () => {
		const k = { nachname: 'Test', allergene: [], ernaehrung: '', hinweis: false };
		const kinder = [
			{ ...k, kind: '2', vorname: 'Max', karte: false },
			{ ...k, kind: '1', vorname: 'Ida', karte: true, allergene: ['A'] }
		];
		server([[{ seiten: 1, geleitet: 3, andere: 4, geprueft: 3, kinder }]]);
		expect(await kuechenNamenHolen('lager')).toMatchObject({
			daten: {
				andere: 4,
				kinder: [
					{ name: 'Ida Test', ohneAngabe: false, ernaehrung: 'offen', allergene: ['A'] },
					{ name: 'Max Test', ohneAngabe: true }
				]
			}
		});
		server([[{ seiten: 1, geleitet: 3, andere: 4, geprueft: 2, kinder }]]);
		expect((await kuechenNamenHolen('lager')).art).toBe('netz');
	});
});
