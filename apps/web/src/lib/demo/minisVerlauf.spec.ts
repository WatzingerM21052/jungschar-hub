import { beforeEach, describe, expect, it } from 'vitest';
import {
	abschiedBestaetigen,
	abschiedMelden,
	dankesblattDaten,
	verabschieden
} from './minisAbschied.svelte';
import { jetztLokal } from './minisAktionen.svelte';
import { meineMiniZahlen } from './minisAnwesenheit.svelte';
import { gewandSetzen } from './minisGewand.svelte';
import { merkmalSetzen } from './minisPlanAktionen.svelte';
import { darfVerlaufSehen, verlaufJetzt } from './minisVerlauf.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';

/*
 * Rework P9f2b §4: Verlauf aus dem Demo-Zustand und Rechte. Elias hat ein
 * eigenes Konto, Familie Berger hat Jonas, die Leitung ist Markus.
 */
const heute = () => jetztLokal().slice(0, 10);
const alsElias = () => {
	demo.rolle = 'jugend';
	demo.hauptrolle = 'jugend';
	demo.kontoId = 'k-elias';
};
const alsBerger = () => {
	demo.rolle = 'eltern';
	demo.hauptrolle = 'eltern';
	demo.kontoId = 'k-familie-berger';
};
const alsLeitung = () => {
	demo.rolle = 'leitung';
	demo.hauptrolle = 'leitung';
	demo.ichId = 'p-markus';
};

beforeEach(() => demoZuruecksetzen());

describe('P9f2b Verlauf – Rechte', () => {
	it('die Leitung sieht jeden Mini', () => {
		alsLeitung();
		const v = verlaufJetzt('k-elias')!;
		expect(v).toMatchObject({ name: 'Elias', ehemalig: false });
		expect(v.eintraege.length).toBeGreaterThan(0);
		expect(darfVerlaufSehen('k-jonas')).toBe(true);
		expect(verlaufJetzt('k-jonas')?.name).toBe('Jonas');
	});
	it('Elias sieht seinen Verlauf, Familie Berger nur Jonas', () => {
		alsElias();
		expect(verlaufJetzt('k-elias')?.name).toBe('Elias');
		expect(verlaufJetzt('k-jonas')).toBeNull();
		alsBerger();
		expect(verlaufJetzt('k-jonas')?.name).toBe('Jonas');
		expect(darfVerlaufSehen('k-elias')).toBe(false);
		expect(verlaufJetzt('k-elias')).toBeNull();
	});
	it('unbekanntes Kind: null, auch für die Leitung', () => {
		alsLeitung();
		expect(verlaufJetzt('k-gibtsnicht')).toBeNull();
	});
	it('nach dem Abschied: Elias sieht weiter, ehemalig; fremde Familie nie; nirgends der Grund', () => {
		alsElias();
		expect(abschiedMelden('k-elias', { ab: heute(), grund: 'GEHEIMER GRUND' })).not.toBeNull();
		alsLeitung();
		// Solange offen, steht der Grund im Zustand, aber nie im Verlauf.
		expect(JSON.stringify(verlaufJetzt('k-elias'))).not.toContain('GEHEIM');
		const offen = demo.minisAbschiede.find((a) => a.miniId === 'k-elias')!;
		expect(abschiedBestaetigen(offen.id)).not.toBeNull();
		alsElias();
		const v = verlaufJetzt('k-elias')!;
		expect(v.ehemalig).toBe(true);
		expect(v.eintraege.map((e) => e.titel)).toEqual(
			expect.arrayContaining(['Abschied gemeldet', expect.stringMatching(/^Abschied bestätigt/)])
		);
		expect(JSON.stringify(v)).not.toContain('GEHEIM');
		alsBerger();
		expect(verlaufJetzt('k-elias')).toBeNull();
	});
	it('auch ein von der Leitung verabschiedetes fremdes Kind bleibt für andere Familien verborgen', () => {
		alsLeitung();
		expect(verabschieden('k-elias', heute())).not.toBeNull();
		expect(verlaufJetzt('k-elias')?.ehemalig).toBe(true);
		alsBerger();
		expect(verlaufJetzt('k-elias')).toBeNull();
	});
});

describe('P9f2b Verlauf – Daten aus dem Zustand', () => {
	it('Merkmal-Änderungen stehen im Verlauf', () => {
		alsLeitung();
		expect(merkmalSetzen('k-theo', 'obermini', true)).not.toBeNull();
		expect(verlaufJetzt('k-theo')!.eintraege.find((e) => e.art === 'meilenstein')).toMatchObject({
			art: 'meilenstein',
			titel: 'Obermini',
			am: jetztLokal()
		});
	});
	it('gleiche Zahlen wie „Meine Minis“ und das Dankesblatt', () => {
		alsElias();
		const v = verlaufJetzt('k-elias')!;
		const z = meineMiniZahlen('k-elias')!;
		expect(v.summe.dienste).toBe(z.dienste);
		expect(v.summe.seit).toBe(z.seit);
		alsLeitung();
		verabschieden('k-elias', heute());
		expect(verlaufJetzt('k-elias')!.summe.dienste).toBe(dankesblattDaten('k-elias')!.dienste);
	});
	it('Review K1: Obermini an/aus und zweimal Gewand in derselben Minute: eindeutige IDs', () => {
		alsLeitung();
		expect(merkmalSetzen('k-theo', 'obermini', true)).not.toBeNull();
		expect(merkmalSetzen('k-theo', 'obermini', false)).not.toBeNull();
		expect(gewandSetzen('k-theo', '140')).not.toBeNull();
		expect(gewandSetzen('k-theo', '150')).not.toBeNull();
		const merkmalIds = demo.minisMerkmalVerlauf.map((m) => m.id);
		const gewandIds = demo.minisGewandVerlauf.map((g) => g.id);
		expect(new Set(merkmalIds).size).toBe(2);
		expect(new Set(gewandIds).size).toBe(2);
		const ids = verlaufJetzt('k-theo')!.eintraege.map((e) => e.id);
		expect(new Set(ids).size).toBe(ids.length);
	});
	it('jede ID nur einmal, für jedes Start-Kind der Minis', () => {
		alsLeitung();
		for (const id of new Set(
			demo.kinder.filter((k) => k.gruppen.includes('minis')).map((k) => k.id)
		)) {
			const ids = verlaufJetzt(id)!.eintraege.map((e) => e.id);
			expect(new Set(ids).size).toBe(ids.length);
		}
	});
});
