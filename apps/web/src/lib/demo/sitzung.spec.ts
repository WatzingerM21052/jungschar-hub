import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { melden, meldungen } from '../meldung.svelte';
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

	it('Gesamt-Review K6: anmelden und abmelden schließen alle Meldungen, auch mit Rückgängig', () => {
		const umkehr = vi.fn();
		melden('Hannah ist verabschiedet.', { rueckgaengig: umkehr });
		melden('Gespeichert.');
		expect(meldungen.liste).toHaveLength(2);
		anmelden('eltern');
		expect(meldungen.liste).toEqual([]);
		melden('Noch eine.', { rueckgaengig: umkehr });
		abmelden();
		expect(meldungen.liste).toEqual([]);
		expect(umkehr).not.toHaveBeenCalled();
	});

	it('anmelden setzt Rolle und Person und merkt sich die Ansicht', () => {
		anmelden('admin');
		expect(sitzung.angemeldet).toBe(true);
		expect(demo.rolle).toBe('leitung');
		expect(demo.ichId).toBe('p-johanna');
		expect(speicher.daten[ANMELDUNG_SCHLUESSEL]).toBe('"admin"');
	});

	it('anmelden setzt das Konto: Familie, Jugendliche, Mitglied, Leitung ohne Eltern-Konto', () => {
		anmelden('jugend');
		expect(demo.kontoId).toBe('k-sophie');
		anmelden('mitglied');
		expect(demo.rolle).toBe('jugend');
		expect(demo.kontoId).toBe('k-elias');
		anmelden('eltern');
		expect(demo.kontoId).toBe('k-familie-berger');
		anmelden('admin');
		expect(demo.kontoId).toBeNull();
	});

	it('GL zugleich Elternteil: Katrin bekommt ihr Eltern-Konto, Hauptrolle Leitung', () => {
		anmelden('leitung');
		expect(demo.hauptrolle).toBe('leitung');
		expect(demo.rolle).toBe('leitung');
		expect(demo.kontoId).toBe('k-familie-huber');
		// Wechsel zu Theresa: kein altes Eltern-Konto bleibt hängen.
		anmelden('verantwortlich');
		expect(demo.kontoId).toBeNull();
		anmelden('eltern');
		expect(demo.hauptrolle).toBe('eltern');
		expect(demo.kontoId).toBe('k-familie-berger');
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
