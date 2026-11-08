import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
	kategorieBetreten,
	kategorieOffen,
	kategorieUmschalten,
	leiste,
	leisteLaden,
	leisteUmschalten,
	leisteZuruecksetzen,
	modusSetzen,
	SPEICHER_SCHLUESSEL
} from './leiste.svelte';

const speicher = new Map<string, string>();
beforeEach(() => {
	speicher.clear();
	vi.stubGlobal('localStorage', {
		getItem: (k: string) => speicher.get(k) ?? null,
		setItem: (k: string, v: string) => void speicher.set(k, v),
		removeItem: (k: string) => void speicher.delete(k)
	});
	leisteZuruecksetzen();
});

describe('Leistenzustand (Rework P3)', () => {
	it('folgt ohne eigene Wahl der Breite', () => {
		leisteLaden(true);
		expect(leiste.modus).toBe('offen');
		leisteLaden(false);
		expect(leiste.modus).toBe('kompakt');
	});

	it('merkt die eigene Wahl und lädt sie wieder', () => {
		leisteLaden(true);
		modusSetzen('kompakt');
		leisteZuruecksetzen();
		leisteLaden(true);
		expect(leiste.modus).toBe('kompakt');
	});

	it('blendet aus und kommt im letzten Modus zurück, auch nach dem Neuladen', () => {
		leisteLaden(true);
		modusSetzen('kompakt');
		leisteUmschalten();
		expect(leiste.modus).toBe('aus');
		leisteZuruecksetzen();
		leisteLaden(true);
		expect(leiste.modus).toBe('aus');
		leisteUmschalten();
		expect(leiste.modus).toBe('kompakt');
		expect(JSON.parse(speicher.get(SPEICHER_SCHLUESSEL)!).modus).toBe('kompakt');
	});

	it('ohne eigene Wahl: Ausblenden kommt im Standard der Breite zurück', () => {
		leisteLaden(false);
		leisteUmschalten();
		expect(leiste.modus).toBe('aus');
		leisteUmschalten();
		expect(leiste.modus).toBe('kompakt');
	});

	it('merkt zugeklappte Kategorien, beim Betreten öffnet sich die Kategorie', () => {
		leisteLaden(true);
		kategorieUmschalten('entdecken');
		expect(kategorieOffen('entdecken')).toBe(false);
		leisteZuruecksetzen();
		leisteLaden(true);
		expect(kategorieOffen('entdecken')).toBe(false);
		kategorieBetreten('entdecken');
		expect(kategorieOffen('entdecken')).toBe(true);
		kategorieUmschalten('entdecken'); // danach normal wieder zuklappbar
		expect(kategorieOffen('entdecken')).toBe(false);
		expect(leiste.modus).toBe('offen'); // Klappen setzt keinen Modus fest
		leisteLaden(false);
		expect(leiste.modus).toBe('kompakt');
	});

	it('bricht ohne Speicher oder mit kaputtem Inhalt nicht', () => {
		speicher.set(SPEICHER_SCHLUESSEL, '{kaputt');
		leisteLaden(true);
		expect(leiste.modus).toBe('offen');
		speicher.set(SPEICHER_SCHLUESSEL, '{"modus":"riesig","zuletzt":"aus","zu":[1,"x"]}');
		leisteLaden(false);
		expect(leiste.modus).toBe('kompakt');
		expect(kategorieOffen('x')).toBe(false);
		speicher.set(SPEICHER_SCHLUESSEL, 'null');
		expect(() => leisteLaden(true)).not.toThrow();
		vi.stubGlobal('localStorage', {
			getItem: () => {
				throw new Error('gesperrt');
			},
			setItem: () => {
				throw new Error('gesperrt');
			}
		});
		leisteZuruecksetzen();
		expect(() => leisteLaden(false)).not.toThrow();
		expect(() => modusSetzen('offen')).not.toThrow();
		expect(leiste.modus).toBe('offen');
		expect(() => kategorieUmschalten('entdecken')).not.toThrow();
		expect(kategorieOffen('entdecken')).toBe(false);
	});

	it('ohne localStorage überhaupt (z. B. alter Browser) gelten die Standardwerte', () => {
		vi.stubGlobal('localStorage', undefined);
		expect(() => leisteLaden(true)).not.toThrow();
		expect(leiste.modus).toBe('offen');
		expect(() => leisteUmschalten()).not.toThrow();
	});
});
