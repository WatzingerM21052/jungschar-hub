import { describe, expect, it } from 'vitest';
import { istArchiv, istLive, istLoeschbar } from '../verwaltung/protokoll';
import { startProtokollVerlauf } from './protokollStart';
import { startKinder, startKonten, startPersonen, startVerwaltungsgruppen } from './verwaltung';

const stichtage = ['2026-10-13', '2026-12-12'];

describe('startProtokollVerlauf', () => {
	it('alle IDs sind eindeutig', () => {
		const ids = startProtokollVerlauf.map((e) => e.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it('jede kindId/wer existiert in den Startdaten (Kinder, Personen, Konten)', () => {
		const kindIds = new Set(startKinder.map((k) => k.id));
		const personIds = new Set(startPersonen.map((p) => p.id));
		const kontoIds = new Set(startKonten.map((k) => k.id));
		for (const e of startProtokollVerlauf) {
			if (e.kindId) expect(kindIds.has(e.kindId), `kindId ${e.kindId} (${e.id})`).toBe(true);
			expect(personIds.has(e.wer) || kontoIds.has(e.wer), `wer ${e.wer} (${e.id})`).toBe(true);
			if (e.zielPersonId)
				expect(personIds.has(e.zielPersonId), `zielPersonId ${e.zielPersonId} (${e.id})`).toBe(
					true
				);
			if (e.gruppeId) {
				const gruppe = startVerwaltungsgruppen.find((g) => g.id === e.gruppeId);
				expect(gruppe, `gruppeId ${e.gruppeId} (${e.id})`).toBeDefined();
				if (e.gruppeName) expect(e.gruppeName, `gruppeName (${e.id})`).toBe(gruppe!.name);
			}
		}
	});

	for (const stichtag of stichtage) {
		describe(`Stichtag ${stichtag}`, () => {
			it('17 live, 4 Archiv, 3 löschbar', () => {
				const live = startProtokollVerlauf.filter((e) => istLive(e, stichtag));
				const archiv = startProtokollVerlauf.filter((e) => istArchiv(e, stichtag));
				const loeschbar = startProtokollVerlauf.filter((e) => istLoeschbar(e, stichtag));
				expect(live).toHaveLength(17);
				expect(archiv).toHaveLength(4);
				expect(loeschbar).toHaveLength(3);
				// Jeder Eintrag fällt in genau eines der drei Fenster.
				expect(live.length + archiv.length + loeschbar.length).toBe(startProtokollVerlauf.length);
			});

			it('genau 1 Archiv-Eintrag zu Lena Berger, mindestens 3 live', () => {
				const archivLena = startProtokollVerlauf.filter(
					(e) => istArchiv(e, stichtag) && e.kindId === 'k-lena'
				);
				const liveLena = startProtokollVerlauf.filter(
					(e) => istLive(e, stichtag) && e.kindId === 'k-lena'
				);
				expect(archivLena).toHaveLength(1);
				expect(liveLena.length).toBeGreaterThanOrEqual(3);
			});
		});
	}
});
