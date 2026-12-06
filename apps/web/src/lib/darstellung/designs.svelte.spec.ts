import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { design, designSetzen, designsZuruecksetzen } from './designs.svelte';

// Gewählte Kartenform steht im localStorage: nach jedem Test zurück auf Standard.
afterEach(() => designsZuruecksetzen());

beforeEach(() => designsZuruecksetzen());

describe('Wählbare Designs', () => {
	it('Standard ohne gespeicherte Wahl ist die Zeitleiste', () => {
		expect(design('neuigkeiten')).toBe('zeitleiste');
	});

	it('Wahl wird gemerkt und überlebt ein Neuladen', () => {
		designSetzen('neuigkeiten', 'brett');
		expect(design('neuigkeiten')).toBe('brett');
		expect(localStorage.getItem('jh.design.neuigkeiten')).toBe('brett');
	});

	it('Unbekannter gespeicherter Wert fällt auf den Standard zurück', () => {
		localStorage.setItem('jh.design.neuigkeiten', 'gibts-nicht');
		expect(design('neuigkeiten')).toBe('zeitleiste');
	});
});
