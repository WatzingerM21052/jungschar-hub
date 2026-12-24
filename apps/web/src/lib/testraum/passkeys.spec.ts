import { describe, expect, it } from 'vitest';
import { fehlerText } from './konto';
import { geraeteName } from './passkeys';

describe('Passkeys am Gerät', () => {
	it('schlägt einen Namen vor, an dem man das Gerät erkennt', () => {
		expect(geraeteName('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('Windows-PC');
		expect(geraeteName('Mozilla/5.0 (Linux; Android 16; Pixel 7)')).toBe('Android-Handy');
		expect(geraeteName('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)')).toBe('iPhone');
		expect(geraeteName('')).toBe('Mein Gerät');
	});
	it('sagt bei jedem Fehler, wie es weitergeht', () => {
		const arten = [
			'passkey-abgebrochen',
			'passkey-da',
			'passkey-geraet',
			'passkey-falsch',
			'passkey-neu',
			'zu-viele'
		] as const;
		const texte = arten.map((art) => fehlerText({ art }));
		expect(new Set(texte).size).toBe(arten.length);
		for (const t of texte) expect(t).toMatch(/\.$/);
	});
});
