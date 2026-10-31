import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ANMELDUNG_SCHLUESSEL } from './anmeldung';
import { bereichBetreten, bereichDerRoute, kontoSicht, navRolle } from './bereich.svelte';
import { kinderDesKontos } from './familie.svelte';
import { ansichtVon } from './konten';
import { anmelden, sitzungWiederherstellen } from './sitzung.svelte';
import { kindLoeschen, rolleNehmen } from './verwaltungAktionen.svelte';
import {
	abzeichenVergeben,
	demo,
	demoZuruecksetzen,
	hinweisSetzen,
	vorschlagBestaetigen,
	vorschlagMachen
} from './zustand.svelte';

const TAG = '2026-10-20';
const ben = () => demo.kinder.find((k) => k.id === 'k-ben')!;
const neueEintraege = (vorher: number) => demo.protokoll.slice(vorher);

beforeEach(() => {
	demoZuruecksetzen();
	vi.stubGlobal('sessionStorage', undefined);
});
afterEach(() => vi.unstubAllGlobals());

describe('GL zugleich Elternteil: Anmeldung und Bereiche', () => {
	it('Katrin anmelden: Hauptrolle und wirkende Rolle Leitung, Eltern-Konto Familie Huber', () => {
		anmelden('leitung');
		expect(demo.hauptrolle).toBe('leitung');
		expect(demo.rolle).toBe('leitung');
		expect(demo.kontoId).toBe('k-familie-huber');
		expect(navRolle()).toBe('leitung');
		expect(kontoSicht()).toEqual({
			leitung: true,
			elternKonto: expect.objectContaining({ id: 'k-familie-huber' })
		});
	});

	it('im Familienbereich handelt Katrin als Elternteil, zurück wieder als Leitung', () => {
		anmelden('leitung');
		bereichBetreten('familie');
		expect(demo.rolle).toBe('eltern');
		expect(demo.kontoId).toBe('k-familie-huber');
		expect(demo.hauptrolle).toBe('leitung');
		expect(navRolle()).toBe('leitung');
		bereichBetreten('gemeinsam');
		expect(demo.rolle).toBe('leitung');
		bereichBetreten('familie');
		bereichBetreten('leitung');
		expect(demo.rolle).toBe('leitung');
	});

	it('ist idempotent und schreibt nur bei einer Änderung', () => {
		anmelden('leitung');
		bereichBetreten('familie');
		const vorher = JSON.stringify(demo);
		bereichBetreten('familie');
		expect(JSON.stringify(demo)).toBe(vorher);
	});

	it('Theresa (ohne Eltern-Konto) bleibt im Familienbereich Leitung, kontoId null', () => {
		anmelden('verantwortlich');
		bereichBetreten('familie');
		expect(demo.rolle).toBe('leitung');
		expect(demo.kontoId).toBeNull();
		expect(kontoSicht().elternKonto).toBeUndefined();
		expect(kinderDesKontos()).toEqual([]);
	});

	it('Direktaufruf als Familie Berger: wird Katrin mit Familie Huber, nicht Berger', () => {
		anmelden('eltern');
		expect(demo.kontoId).toBe('k-familie-berger');
		bereichBetreten('leitung');
		expect(demo.hauptrolle).toBe('leitung');
		expect(demo.rolle).toBe('leitung');
		expect(demo.ichId).toBe('p-katrin');
		expect(demo.kontoId).toBe('k-familie-huber');
		expect(kinderDesKontos().map((k) => k.vorname)).toEqual(['Ben']);
	});

	it('Direktaufruf mit einer Person ohne Eltern-Konto: kontoId null, nie der alte Wert', () => {
		anmelden('eltern');
		demo.ichId = 'p-sarah';
		bereichBetreten('leitung');
		expect(demo.kontoId).toBeNull();
		expect(kinderDesKontos()).toEqual([]);
	});

	it('Familie Berger im Familien- und gemeinsamen Bereich: unverändert Elternteil Berger', () => {
		anmelden('eltern');
		bereichBetreten('familie');
		bereichBetreten('gemeinsam');
		expect(demo.hauptrolle).toBe('eltern');
		expect(demo.rolle).toBe('eltern');
		expect(demo.kontoId).toBe('k-familie-berger');
		expect(navRolle()).toBe('eltern');
		expect(kinderDesKontos().map((k) => k.vorname)).toEqual(['Lena', 'Jonas']);
	});

	it('Rolle genommen: gemeinsam Eltern, Leitungsbereich Leitung („Kein Zugriff“), Navigation Eltern', () => {
		anmelden('leitung');
		demo.personen = demo.personen.filter((p) => p.id !== 'p-katrin');
		bereichBetreten('gemeinsam');
		expect(demo.rolle).toBe('eltern');
		bereichBetreten('leitung');
		expect(demo.rolle).toBe('leitung');
		expect(navRolle()).toBe('eltern');
		expect(kontoSicht().leitung).toBe(false);
	});

	it('Neuladen auf /mehr/kinder/k-ben (Kette 2): Eltern wirken, Kopfzeile bleibt Katrin', () => {
		const daten: Record<string, string> = { [ANMELDUNG_SCHLUESSEL]: '"leitung"' };
		vi.stubGlobal('sessionStorage', {
			getItem: (k: string) => daten[k] ?? null,
			setItem: (k: string, v: string) => (daten[k] = v),
			removeItem: (k: string) => delete daten[k]
		});
		expect(sitzungWiederherstellen()).toBe(true);
		bereichBetreten('familie');
		expect(demo.rolle).toBe('eltern');
		expect(demo.kontoId).toBe('k-familie-huber');
		expect(ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId)).toBe('leitung');
	});

	it('Kontowechsel direkt auf /leitung nach „Rolle nehmen“ (Review M1): Bereich wird neu angewandt', () => {
		anmelden('verantwortlich');
		expect(rolleNehmen('p-katrin', TAG)).toBe(true);
		bereichDerRoute('/leitung');
		// Kontowechsel zu Katrin auf derselben Route: `uebernehmen` rechnet „gemeinsam“ …
		anmelden('leitung');
		expect(demo.rolle).toBe('eltern');
		// … das Root-Layout wendet den Bereich der Route danach neu an.
		bereichDerRoute('/leitung');
		expect(demo.rolle).toBe('leitung');
		expect(demo.hauptrolle).toBe('leitung');
		expect(demo.kontoId).toBe('k-familie-huber');
	});

	it('bereichDerRoute löst nie einen Direktaufruf aus (Wechsel zu Eltern im Leitungsbereich)', () => {
		anmelden('leitung');
		bereichDerRoute('/leitung/minis');
		anmelden('eltern');
		bereichDerRoute('/leitung/minis');
		expect(demo.hauptrolle).toBe('eltern');
		expect(demo.rolle).toBe('eltern');
		expect(demo.kontoId).toBe('k-familie-berger');
		// Familien- und gemeinsame Routen wirken wie `bereichBetreten`.
		anmelden('leitung');
		bereichDerRoute('/mehr/kinder/[kind]');
		expect(demo.rolle).toBe('eltern');
		bereichDerRoute('/kalender');
		expect(demo.rolle).toBe('leitung');
	});

	it('demoZuruecksetzen setzt die Hauptrolle auf Elternteil', () => {
		anmelden('leitung');
		demoZuruecksetzen();
		expect(demo.hauptrolle).toBe('eltern');
	});
});

describe('GL zugleich Elternteil: Protokoll trennt die Rolle', () => {
	it('Eltern-Aktion im Familienbereich: wer Familie Huber', () => {
		anmelden('verantwortlich');
		expect(
			vorschlagMachen('k-ben', { bereich: 'allergie', allergen: 'F', hinzufuegen: true }, TAG)
		).toBe(true);
		const vorschlag = ben().vorschlaege.at(-1)!;
		anmelden('leitung');
		bereichBetreten('familie');
		const vorher = demo.protokoll.length;
		expect(vorschlagBestaetigen('k-ben', vorschlag.id)).toBe(true);
		expect(neueEintraege(vorher)).toEqual([
			expect.objectContaining({
				aktion: 'vorschlag-bestaetigt',
				wer: 'k-familie-huber',
				werName: 'Familie Huber'
			})
		]);
	});

	it('Leitungsalltag an Ben im Leitungsbereich: wer Katrin', () => {
		anmelden('leitung');
		bereichBetreten('leitung');
		const vorher = demo.protokoll.length;
		expect(abzeichenVergeben('martinsfest', ['k-ben'], TAG)).toBe(1);
		expect(hinweisSetzen('k-ben', 'Kommt mit dem Rad.', TAG)).toBe(true);
		expect(neueEintraege(vorher).map((e) => [e.aktion, e.wer, e.werName])).toEqual([
			['abzeichen-vergeben', 'p-katrin', 'Katrin'],
			['hinweis-geaendert', 'p-katrin', 'Katrin']
		]);
	});

	it('als Elternteil im Familienbereich kein Leitungs-Vorschlag an Ben', () => {
		anmelden('leitung');
		bereichBetreten('familie');
		const vorher = JSON.stringify({ k: ben(), p: demo.protokoll.length });
		expect(
			vorschlagMachen('k-ben', { bereich: 'allergie', allergen: 'F', hinzufuegen: true }, TAG)
		).toBe(false);
		expect(JSON.stringify({ k: ben(), p: demo.protokoll.length })).toBe(vorher);
	});
});

describe('GL zugleich Elternteil: Löschen reißt nichts mit', () => {
	it('Rolle nehmen: Eltern-Konto und Verbindung zum Kind bleiben', () => {
		anmelden('verantwortlich');
		expect(rolleNehmen('p-katrin', TAG)).toBe(true);
		expect(demo.personen.some((p) => p.id === 'p-katrin')).toBe(false);
		expect(demo.konten.find((k) => k.id === 'k-familie-huber')).toMatchObject({
			personId: 'p-katrin',
			art: 'eltern'
		});
		expect(ben().eltern).toEqual(['k-familie-huber']);
		// Danach meldet sich Katrin an (Kette 8): Navigation Eltern, Ben bleibt ihr Kind.
		anmelden('leitung');
		expect(navRolle()).toBe('eltern');
		expect(demo.rolle).toBe('eltern');
		expect(kinderDesKontos().map((k) => k.vorname)).toEqual(['Ben']);
	});

	it('Ben löschen: Katrin bleibt GL mit unveränderter Stufe', () => {
		anmelden('verantwortlich');
		const katrin = JSON.stringify(demo.personen.find((p) => p.id === 'p-katrin'));
		expect(kindLoeschen('k-ben', TAG)).toBe(true);
		expect(JSON.stringify(demo.personen.find((p) => p.id === 'p-katrin'))).toBe(katrin);
		anmelden('leitung');
		expect(kinderDesKontos()).toEqual([]);
		expect(navRolle()).toBe('leitung');
	});
});
