import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AUFBEWAHRUNG_TAGE } from '../meldungen';
import { tagSchluessel } from '../kalender';
import { startInfos } from './infos';
import { meldungenStart } from './meldungenStart';
import { startKonten } from './verwaltung';

/** Alle Stichtage, die `demoStichtag` liefern kann (R6): 13.10. bis 12.12.2026. */
function stichtage(): string[] {
	const tage: string[] = [];
	for (let d = new Date(2026, 9, 13); tagSchluessel(d) <= '2026-12-12'; d.setDate(d.getDate() + 1))
		tage.push(tagSchluessel(d));
	return tage;
}

const routen = new URL('../../routes/', import.meta.url);
const seiteGibtEs = (pfad: string) => {
	const ohneAnker = pfad.split('#')[0].replace(/^\//, '');
	return existsSync(new URL(`${ohneAnker ? ohneAnker + '/' : ''}+page.svelte`, routen));
};

describe('Vorbereitete Meldungen (Rework P5)', () => {
	it('liegen an jedem Stichtag innerhalb der 30 Tage, nie in der Zukunft', () => {
		const tage = stichtage();
		expect(tage[0]).toBe('2026-10-13');
		expect(tage.at(-1)).toBe('2026-12-12');
		for (const heute of tage) {
			const [j, m, t] = heute.split('-').map(Number);
			const jetzt = new Date(j, m - 1, t, 0, 0);
			const liste = meldungenStart(heute);
			expect(liste.length).toBeGreaterThan(0);
			for (const meldung of liste) {
				const alter = jetzt.getTime() - Date.parse(meldung.zeit);
				expect(alter, `${heute} ${meldung.id}`).toBeGreaterThan(0);
				expect(alter, `${heute} ${meldung.id}`).toBeLessThan(AUFBEWAHRUNG_TAGE * 864e5);
			}
		}
	});

	it('verlinken existierende Seiten und gehen an bekannte Konten', () => {
		const kontoIds = startKonten.map((k) => k.id);
		for (const meldung of meldungenStart('2026-11-09')) {
			expect(seiteGibtEs(meldung.pfad), meldung.pfad).toBe(true);
			expect(meldung.an.length).toBeGreaterThan(0);
			for (const an of meldung.an) expect(kontoIds).toContain(an);
		}
	});

	it('je Testkonto mit eigener Startseite mindestens eine Meldung, IDs eindeutig', () => {
		const liste = meldungenStart('2026-11-09');
		for (const konto of ['k-familie-berger', 'k-sophie', 'k-elias'])
			expect(
				liste.some((m) => m.an.includes(konto)),
				konto
			).toBe(true);
		const ids = liste.map((m) => m.id);
		expect(new Set(ids).size).toBe(ids.length);
	});
});

describe('Start-Info i-1 (Review Klein 6)', () => {
	it('liegt an jedem Stichtag 3 Tage vor heute', () => {
		for (const heute of stichtage()) {
			const [i1] = startInfos(heute);
			const [j, m, t] = heute.split('-').map(Number);
			const tage = (new Date(j, m - 1, t).getTime() - Date.parse(i1.zeit)) / 864e5;
			expect(tage, heute).toBeGreaterThan(2);
			expect(tage, heute).toBeLessThan(3);
			expect(i1.vonId).toBe('p-michael');
		}
	});
});
