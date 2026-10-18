import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ANMELDUNG_SCHLUESSEL } from './anmeldung';
import { abmelden, anmelden, sitzung, sitzungWiederherstellen } from './sitzung.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

function speicherAttrappe() {
	const daten: Record<string, string> = {};
	return {
		daten,
		getItem: (k: string) => daten[k] ?? null,
		setItem: (k: string, v: string) => {
			daten[k] = v;
		},
		removeItem: (k: string) => {
			delete daten[k];
		}
	};
}

describe('Sitzung der Testversion', () => {
	let speicher: ReturnType<typeof speicherAttrappe>;

	beforeEach(() => {
		demoZuruecksetzen();
		speicher = speicherAttrappe();
		vi.stubGlobal('sessionStorage', speicher);
		sitzung.angemeldet = false;
	});
	afterEach(() => vi.unstubAllGlobals());

	it('anmelden setzt Rolle und Person und merkt sich die Ansicht', () => {
		anmelden('admin');
		expect(sitzung.angemeldet).toBe(true);
		expect(demo.rolle).toBe('leitung');
		expect(demo.ichId).toBe('p-johanna');
		expect(speicher.daten[ANMELDUNG_SCHLUESSEL]).toBe('"admin"');
	});

	it('anmelden setzt das Konto: Familie, Jugendliche, Mitglied, Leitung ohne', () => {
		anmelden('jugend');
		expect(demo.kontoId).toBe('k-sophie');
		anmelden('mitglied');
		expect(demo.rolle).toBe('jugend');
		expect(demo.kontoId).toBe('k-elias');
		anmelden('eltern');
		expect(demo.kontoId).toBe('k-familie-berger');
		anmelden('leitung');
		expect(demo.kontoId).toBeNull();
	});

	it('stellt auch die Ansicht „Mitglied ab 18“ nach dem Neuladen wieder her', () => {
		speicher.daten[ANMELDUNG_SCHLUESSEL] = '"mitglied"';
		expect(sitzungWiederherstellen()).toBe(true);
		expect(demo.kontoId).toBe('k-elias');
	});

	it('Eltern ändern die Person der Leitung nicht', () => {
		anmelden('leitungWichtel');
		anmelden('eltern');
		expect(demo.rolle).toBe('eltern');
		expect(demo.ichId).toBe('p-sarah');
	});

	it('stellt eine gespeicherte Anmeldung nach dem Neuladen wieder her', () => {
		speicher.daten[ANMELDUNG_SCHLUESSEL] = '"leitungWichtel"';
		expect(sitzungWiederherstellen()).toBe(true);
		expect(sitzung.angemeldet).toBe(true);
		expect(demo.ichId).toBe('p-sarah');
	});

	it('ohne gespeicherte Anmeldung bleibt man abgemeldet', () => {
		expect(sitzungWiederherstellen()).toBe(false);
		expect(sitzung.angemeldet).toBe(false);
	});

	it('abmelden vergisst die Anmeldung', () => {
		anmelden('admin');
		abmelden();
		expect(sitzung.angemeldet).toBe(false);
		expect(speicher.daten[ANMELDUNG_SCHLUESSEL]).toBeUndefined();
	});

	it('funktioniert ohne sessionStorage', () => {
		vi.stubGlobal('sessionStorage', undefined);
		anmelden('jugend');
		expect(sitzung.angemeldet).toBe(true);
		expect(demo.rolle).toBe('jugend');
	});
});
