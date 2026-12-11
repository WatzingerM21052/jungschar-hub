import { describe, expect, it } from 'vitest';
import { ansageAb, zaehlerAnsage } from './Feld.svelte';

describe('Feld: Zeichenzähler für Screenreader', () => {
	it('schweigt, solange genug Platz ist', () => {
		expect(zaehlerAnsage(0, 2000)).toBe('');
		expect(zaehlerAnsage(1799, 2000)).toBe('');
	});

	it('sagt die letzten 10 % an, mindestens die letzten 20 Zeichen', () => {
		expect(ansageAb(2000)).toBe(200);
		expect(ansageAb(80)).toBe(20);
		expect(zaehlerAnsage(1800, 2000)).toBe('Noch 200 Zeichen');
		expect(zaehlerAnsage(60, 80)).toBe('Noch 20 Zeichen');
		expect(zaehlerAnsage(80, 80)).toBe('Noch 0 Zeichen');
	});

	it('meldet Überlänge', () => {
		expect(zaehlerAnsage(83, 80)).toBe('3 Zeichen zu viel');
	});
});
