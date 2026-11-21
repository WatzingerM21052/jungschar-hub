import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	DAUER,
	DAUER_RUECKGAENGIG,
	melden,
	meldungen,
	meldungFortsetzen,
	meldungPausieren,
	meldungRueckgaengig,
	meldungSchliessen
} from './meldung.svelte';

describe('Meldungen', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		meldungen.liste = [];
	});
	afterEach(() => vi.useRealTimers());

	it('verschwindet ohne Rückgängig nach der Standarddauer', () => {
		melden('Gespeichert.');
		vi.advanceTimersByTime(DAUER - 1);
		expect(meldungen.liste).toHaveLength(1);
		vi.advanceTimersByTime(1);
		expect(meldungen.liste).toHaveLength(0);
	});

	it('bleibt mit Rückgängig länger stehen', () => {
		melden('Ausgetragen.', { rueckgaengig: () => {} });
		vi.advanceTimersByTime(DAUER);
		expect(meldungen.liste).toHaveLength(1);
		vi.advanceTimersByTime(DAUER_RUECKGAENGIG - DAUER);
		expect(meldungen.liste).toHaveLength(0);
	});

	it('Rückgängig ruft die Umkehr genau einmal auf und bestätigt es', () => {
		const umkehr = vi.fn();
		const id = melden('Ausgetragen.', { rueckgaengig: umkehr });
		meldungRueckgaengig(id);
		meldungRueckgaengig(id);
		expect(umkehr).toHaveBeenCalledTimes(1);
		expect(meldungen.liste.map((m) => m.text)).toEqual(['Rückgängig gemacht.']);
	});

	it('P9f2b K5: Gibt die Umkehr einen Grund zurück, steht der statt „Rückgängig gemacht.“', () => {
		const id = melden('Gestartet.', {
			rueckgaengig: () => 'Geht nicht mehr: Es hat schon jemand geantwortet.'
		});
		meldungRueckgaengig(id);
		expect(meldungen.liste.map((m) => m.text)).toEqual([
			'Geht nicht mehr: Es hat schon jemand geantwortet.'
		]);
	});

	it('pausiert, solange Maus oder Fokus auf der Meldung sind', () => {
		const id = melden('Ausgetragen.', { rueckgaengig: () => {} });
		vi.advanceTimersByTime(3000);
		meldungPausieren(id);
		vi.advanceTimersByTime(60_000);
		expect(meldungen.liste).toHaveLength(1);
		expect(meldungen.liste[0].pausiert).toBe(true);
		meldungFortsetzen(id);
		vi.advanceTimersByTime(DAUER_RUECKGAENGIG - 3000 - 1);
		expect(meldungen.liste).toHaveLength(1);
		vi.advanceTimersByTime(1);
		expect(meldungen.liste).toHaveLength(0);
	});

	it('lässt nach dem Fortsetzen mindestens 2 Sekunden Zeit', () => {
		const id = melden('Ausgetragen.', { rueckgaengig: () => {} });
		vi.advanceTimersByTime(DAUER_RUECKGAENGIG - 100);
		meldungPausieren(id);
		meldungFortsetzen(id);
		vi.advanceTimersByTime(1999);
		expect(meldungen.liste).toHaveLength(1);
		vi.advanceTimersByTime(1);
		expect(meldungen.liste).toHaveLength(0);
	});

	it('schließt eine Meldung sofort, ohne die Umkehr aufzurufen', () => {
		const umkehr = vi.fn();
		const id = melden('Ausgetragen.', { rueckgaengig: umkehr });
		meldungSchliessen(id);
		expect(meldungen.liste).toHaveLength(0);
		expect(umkehr).not.toHaveBeenCalled();
	});
});
