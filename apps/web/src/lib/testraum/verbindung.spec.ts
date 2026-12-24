import { afterEach, expect, it, vi } from 'vitest';
import { holen } from './verbindung';

afterEach(() => vi.unstubAllGlobals());

it('nur die Absage der eigenen API heißt „kein Zutritt“, jede andere Sperre ist eine Störung', async () => {
	const antwort = (body: string) =>
		vi.stubGlobal('fetch', async () => new Response(body, { status: 403 }));
	antwort('{"fehler":"kein-zutritt"}');
	await expect(holen('', 0)).rejects.toMatchObject({ grund: 'kein-zutritt' });
	for (const fremd of ['<html>Blocked</html>', '{"fehler":"herkunft"}', 'null']) {
		antwort(fremd);
		await expect(holen('', 0)).rejects.toMatchObject({ grund: 'server' });
	}
});
