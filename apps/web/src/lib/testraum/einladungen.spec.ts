import { describe, expect, it } from 'vitest';
import { codeAus, einladungsLink, rolleText } from './einladungen';
import { fehlerText } from './konto';

describe('Einladungen am Gerät (Entscheidung 0010)', () => {
	it('nimmt Code und ganzen Link an', () => {
		const link = einladungsLink('https://beispiel.example/einladung', 'Ab-_9');
		expect(codeAus(` ${link} `)).toBe('Ab-_9');
		expect(codeAus(' ABCDE-FGHJK ')).toBe('ABCDE-FGHJK');
		expect(codeAus('')).toBe('');
	});
	it('der Code steht nur hinter #, geht also nie an einen Server', () => {
		const u = new URL(einladungsLink('https://beispiel.example/einladung', 'geheim'));
		expect(u.pathname + u.search).not.toContain('geheim');
	});
	it('nennt Rolle und Gruppe', () => {
		expect(rolleText('gl', 'Adler')).toBe('Gruppenleitung, Adler');
		expect(rolleText('admin', '')).toBe('Admin');
	});
	it('erklärt jede neue Absage', () => {
		for (const art of [
			'email-vergeben',
			'einladung-ungueltig',
			'schon-dabei',
			'anderer-bereich',
			'testkonto',
			'kein-zutritt',
			'zweiter-faktor',
			'zu-viele-einladungen',
			'passkey-noetig'
		] as const)
			expect(fehlerText({ art }).length).toBeGreaterThan(20);
	});
});
