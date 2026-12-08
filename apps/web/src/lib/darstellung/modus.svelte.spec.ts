import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	MODUS_SCHLUESSEL,
	dunkel,
	istDunkel,
	modus,
	modusAmDokument,
	modusSetzen,
	modusZuruecksetzen
} from './modus.svelte.ts';

/* Hell/Dunkel (7.12., #41): eigener Schalter, Standard ist „Wie das Gerät“. */
describe('Hell/Dunkel', () => {
	afterEach(() => {
		modusZuruecksetzen();
		vi.unstubAllGlobals();
	});

	it('Standard ist „Wie das Gerät“, ohne Eintrag im Speicher', () => {
		expect(modus()).toBe('geraet');
		modusSetzen('hell');
		expect(localStorage.getItem(MODUS_SCHLUESSEL)).toBe('hell');
		modusSetzen('geraet');
		expect(localStorage.getItem(MODUS_SCHLUESSEL)).toBeNull();
	});

	it('„Wie das Gerät“ folgt dem Gerät', () => {
		expect(istDunkel('hell', true)).toBe(false);
		expect(istDunkel('dunkel', false)).toBe(true);
		expect(istDunkel('geraet', true)).toBe(true);
		expect(istDunkel('geraet', false)).toBe(false);
	});

	it('Hell lässt das <html> ohne Attribut, Dunkel setzt data-modus', () => {
		const el = document.createElement('div');
		modusAmDokument('hell', el)();
		expect(el.hasAttribute('data-modus')).toBe(false);
		modusAmDokument('dunkel', el)();
		expect(el.dataset.modus).toBe('dunkel');
		modusAmDokument('hell', el)();
		expect(el.hasAttribute('data-modus')).toBe(false);
	});

	it('„Wie das Gerät“ wechselt mit, wenn das Gerät umschaltet', () => {
		let lauscher: (() => void) | undefined;
		const abfrage = {
			matches: false,
			addEventListener: (_: string, f: () => void) => (lauscher = f),
			removeEventListener: vi.fn()
		};
		vi.stubGlobal('matchMedia', () => abfrage);
		const el = document.createElement('div');
		modusSetzen('geraet');
		const aufraeumen = modusAmDokument('geraet', el);
		expect(el.hasAttribute('data-modus')).toBe(false);
		expect(dunkel()).toBe(false);
		abfrage.matches = true;
		lauscher!();
		expect(el.dataset.modus).toBe('dunkel');
		expect(dunkel()).toBe(true);
		aufraeumen();
		expect(abfrage.removeEventListener).toHaveBeenCalled();
	});
});
