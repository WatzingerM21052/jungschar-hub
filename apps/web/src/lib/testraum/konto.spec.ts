import { argon2id } from 'hash-wasm';
import { describe, expect, it } from 'vitest';
import { VERFAHREN as AM_SERVER, emailForm as emailAmServer } from '../../../../api/src/konto';
import { emailForm, fehlerText, otpLink, passwortForm, VERFAHREN } from './konto';

describe('Konto am Gerät (Entscheidung 0007)', () => {
	it('rechnet wie der Server es erwartet', () => {
		expect(VERFAHREN).toEqual(AM_SERVER);
		for (const e of [' Test@Example.ORG ', 'ＡＢＣ@example.org'])
			expect(emailForm(e)).toBe(emailAmServer(e));
	});
	it('Umlaute sind in beiden Schreibweisen gleich, Leerzeichen zählen', () => {
		expect(passwortForm('Gru\u0308n')).toBe(passwortForm('Gr\u00fcn'));
		expect(passwortForm(' a ')).toBe(' a ');
	});
	it('Argon2id stimmt mit dem bekannten Wert der Referenz überein', async () => {
		// Testwert aus phc-winner-argon2 (src/test.c): t=2, m=64 MiB, p=1.
		expect(
			await argon2id({
				password: 'password',
				salt: 'somesalt',
				iterations: 2,
				memorySize: 65_536,
				parallelism: 1,
				hashLength: 32
			})
		).toBe('09316115d5cf24ed5a15a31a3ba326e5cf32edc24702987c02b6566f61913cf7');
	});
	it('Link für die Code-App nennt App und Konto', () => {
		const l = new URL(otpLink('GEZDGNBV', 'a+b@example.org'));
		expect(l.protocol).toBe('otpauth:');
		expect(decodeURIComponent(l.pathname)).toContain('Jungschar-Hub:a+b@example.org');
		expect([...l.searchParams]).toEqual([
			['secret', 'GEZDGNBV'],
			['issuer', 'Jungschar-Hub']
		]);
	});
	it('nennt die Wartezeit verständlich', () => {
		expect(fehlerText({ art: 'warten', sekunden: 30 })).toContain('In 30 Sekunden');
		expect(fehlerText({ art: 'warten', sekunden: 60 })).toContain('In einer Minute');
		expect(fehlerText({ art: 'warten', sekunden: 900 })).toContain('In 15 Minuten');
	});
});
