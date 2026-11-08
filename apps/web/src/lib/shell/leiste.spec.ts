import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
	breiteGeaendert,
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

	it('Breitenwechsel liest den Speicher nicht neu und behält die Sitzungswahl (Fix-Runde 1, M1)', () => {
		vi.stubGlobal('localStorage', {
			getItem: () => {
				throw new Error('gesperrt');
			},
			setItem: () => {
				throw new Error('gesperrt');
			}
		});
		leisteLaden(false);
		expect(leiste.modus).toBe('kompakt');
		// Ohne eigene Wahl folgt der Modus der Breite …
		breiteGeaendert(true);
		expect(leiste.modus).toBe('offen');
		breiteGeaendert(false);
		expect(leiste.modus).toBe('kompakt');
		// … mit eigener Wahl und zugeklappter Kategorie bleibt beides, auch ohne Speicher.
		kategorieUmschalten('entdecken');
		leisteUmschalten();
		expect(leiste.modus).toBe('aus');
		breiteGeaendert(true);
		expect(leiste.modus).toBe('aus');
		expect(kategorieOffen('entdecken')).toBe(false);
		leisteUmschalten();
		expect(leiste.modus).toBe('kompakt');
	});

	it('Breitenwechsel ohne eigene Wahl behält die zugeklappten Kategorien', () => {
		const lesen = vi.fn((k: string) => speicher.get(k) ?? null);
		vi.stubGlobal('localStorage', {
			getItem: lesen,
			setItem: (k: string, v: string) => void speicher.set(k, v)
		});
		leisteLaden(true);
		kategorieUmschalten('aktivitaeten');
		const aufrufe = lesen.mock.calls.length;
		breiteGeaendert(false);
		expect(lesen.mock.calls.length).toBe(aufrufe);
		expect(leiste.modus).toBe('kompakt');
		expect(kategorieOffen('aktivitaeten')).toBe(false);
	});
});
