import { beforeEach, describe, expect, it } from 'vitest';
import { ausGruppeNehmen, demo, demoZuruecksetzen } from './zustand.svelte';
import {
	aufloesungBeantragen,
	aufloesungBestaetigen,
	stufeSetzen
} from './verwaltungAktionen.svelte';
import { rechteSetzen } from './rechteAktionen.svelte';
import { einteilungAnlegen, einteilungenVon } from './einteilungAktionen.svelte';
import type { GlRecht, ProtokollEintrag } from '../verwaltung/modell';

const person = (id: string) => demo.personen.find((p) => p.id === id)!;

beforeEach(() => {
	demoZuruecksetzen();
	demo.rolle = 'leitung';
});

describe('rechteSetzen', () => {
	it('der Admin entzieht einer GL ein Recht, Protokoll mit zielPersonId', () => {
		demo.ichId = 'p-johanna'; // Admin
		expect(rechteSetzen('p-katrin', ['abzeichen'])).toBe(true);
		expect(person('p-katrin').eingeschraenkt).toEqual(['abzeichen']);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'rechte-geaendert',
			zielPersonId: 'p-katrin',
			aenderung: 'eingeschränkt: Abzeichen'
		});
		expect(rechteSetzen('p-katrin', [])).toBe(true);
		expect(demo.protokoll.at(-1)).toMatchObject({ aenderung: 'alle Rechte' });
	});

	it('fasst doppelte Rechte zusammen und sortiert wie GL_RECHTE', () => {
		demo.ichId = 'p-johanna';
		expect(rechteSetzen('p-katrin', ['planen', 'abzeichen', 'abzeichen'])).toBe(true);
		expect(person('p-katrin').eingeschraenkt).toEqual(['abzeichen', 'planen']);
	});

	it('eine leere Liste entfernt eingeschraenkt wieder', () => {
		demo.ichId = 'p-johanna';
		expect(rechteSetzen('p-katrin', ['abzeichen'])).toBe(true);
		expect(rechteSetzen('p-katrin', [])).toBe(true);
		expect(person('p-katrin').eingeschraenkt).toBeUndefined();
	});

	it('nur der Admin darf, eine Verantwortliche nicht, auch nicht ohne Leitungsrolle', () => {
		demo.ichId = 'p-theresa'; // Verantwortliche
		expect(rechteSetzen('p-katrin', ['abzeichen'])).toBe(false);
		demo.rolle = 'eltern';
		demo.ichId = 'p-johanna'; // Admin, aber nicht als Leitung angemeldet
		expect(rechteSetzen('p-katrin', ['abzeichen'])).toBe(false);
		expect(person('p-katrin').eingeschraenkt).toBeUndefined();
		expect(demo.protokoll).toHaveLength(0);
	});

	it('eine GL darf nicht', () => {
		demo.ichId = 'p-sarah'; // GL
		expect(rechteSetzen('p-katrin', ['abzeichen'])).toBe(false);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('das Ziel muss eine GL sein, keine Verantwortliche', () => {
		demo.ichId = 'p-johanna';
		expect(rechteSetzen('p-theresa', ['abzeichen'])).toBe(false);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('nicht sich selbst', () => {
		demo.ichId = 'p-johanna';
		expect(rechteSetzen('p-johanna', ['abzeichen'])).toBe(false);
	});

	it('ein unbekanntes Recht ergibt false, nichts ändert sich', () => {
		demo.ichId = 'p-johanna';
		expect(rechteSetzen('p-katrin', ['nicht-echt' as GlRecht])).toBe(false);
		expect(person('p-katrin').eingeschraenkt).toBeUndefined();
		expect(demo.protokoll).toHaveLength(0);
	});

	it('keine Änderung ergibt false ohne Protokoll', () => {
		demo.ichId = 'p-johanna';
		expect(rechteSetzen('p-katrin', ['abzeichen'])).toBe(true);
		expect(demo.protokoll).toHaveLength(1);
		expect(rechteSetzen('p-katrin', ['abzeichen'])).toBe(false);
		expect(demo.protokoll).toHaveLength(1);
	});
});

describe('Zustandsketten Z4/Z5 (Paket 5b Task 2)', () => {
	it('Z4: GL eingeschränkt → Admin macht sie zur Verantwortlichen → wieder zur GL: keine stille Einschränkung', () => {
		demo.ichId = 'p-johanna'; // Admin
		expect(rechteSetzen('p-katrin', ['abzeichen'])).toBe(true);
		expect(person('p-katrin').eingeschraenkt).toEqual(['abzeichen']);

		expect(stufeSetzen('p-katrin', 'verantwortlich')).toBe(true);
		expect(person('p-katrin').eingeschraenkt).toBeUndefined();

		expect(stufeSetzen('p-katrin', 'gl')).toBe(true);
		expect(person('p-katrin').eingeschraenkt).toBeUndefined();
	});

	it('Z5: eine eingeschränkte GL (herausnehmen entzogen) blockiert nicht, wenn der Admin über die Auflösung ausGruppeNehmen auslöst', () => {
		// Katrin (GL der Füchse) beantragt die Auflösung, während sie noch alle
		// Rechte hat (das Beantragen selbst ist Teil des Rechts „herausnehmen“).
		demo.ichId = 'p-katrin';
		expect(aufloesungBeantragen('fuechse', { art: 'herausnehmen' }, '2026-10-19')).toBe(true);
		const antragId = demo.aufloesungen[0].id;

		// Jetzt entzieht der Admin ihr „herausnehmen“ …
		demo.ichId = 'p-johanna'; // Admin
		expect(rechteSetzen('p-katrin', ['herausnehmen'])).toBe(true);

		// … und bestätigt die Auflösung selbst: Das ruft intern `ausGruppeNehmen`
		// für jedes Kind auf. Kein Block, weil der Admin handelt (`demo.ichId`),
		// nicht die eingeschränkte Katrin (`hatGlRecht` gibt der Verwaltung immer
		// alles, unabhängig von Katrins `eingeschraenkt`).
		const kinderVorher = demo.kinder.filter((k) => k.gruppen.includes('fuechse')).map((k) => k.id);
		expect(kinderVorher.length).toBeGreaterThan(0);
		expect(aufloesungBestaetigen(antragId, '2026-10-20')).toBe(true);
		for (const kindId of kinderVorher) {
			expect(demo.kinder.find((k) => k.id === kindId)!.gruppen).not.toContain('fuechse');
		}
		const genommen = demo.protokoll.filter((e) => e.aktion === 'aus-gruppe-genommen');
		expect(genommen.length).toBe(kinderVorher.length);
		expect(genommen.every((e) => e.wer === 'p-johanna')).toBe(true);

		// Fix L4 (Block-Review): Katrin selbst bleibt blockiert, auch nach dieser
		// Auflösung über den Admin — der Wächter greift bei ihr sehr wohl, nur
		// beim handelnden Admin nicht.
		demo.ichId = 'p-katrin';
		expect(ausGruppeNehmen('k-ida', 'wichtel', '2026-10-21')).toBe(false);
		expect(demo.kinder.find((k) => k.id === 'k-ida')!.gruppen).toContain('wichtel');
	});
});

/*
 * Gesamt-Review Paket 5b F6: Wer zur Verantwortlichen wird, verliert die
 * Einteilungen (sie sieht ohnehin alles). Sonst lebt eine alte Einteilung nach
 * dem Zurückstufen wieder auf. Protokolliert wird jeweils vor dem Entfernen.
 */
describe('stufeSetzen räumt Einteilungen und Einschränkung auf (Gesamt-Review F6)', () => {
	/** Merkt sich bei jedem Protokoll-Eintrag, wie der Zustand gerade aussieht. */
	class Mitschnitt extends Array<ProtokollEintrag> {
		stand: { aktion: string; einteilungen: number; eingeschraenkt?: GlRecht[] }[] = [];
		override push(...eintraege: ProtokollEintrag[]): number {
			for (const e of eintraege)
				this.stand.push({
					aktion: e.aktion,
					einteilungen: einteilungenVon('p-katrin').length,
					eingeschraenkt: person('p-katrin').eingeschraenkt?.slice()
				});
			return super.push(...eintraege);
		}
	}

	it('Einteilung → Verantwortliche → wieder GL: keine Einteilung lebt wieder auf', () => {
		demo.ichId = 'p-johanna'; // Admin
		expect(einteilungAnlegen('p-katrin', 'a-1107')).not.toBeNull();
		expect(einteilungAnlegen('p-katrin', 'a-1212')).not.toBeNull();
		expect(einteilungenVon('p-katrin')).toHaveLength(2);

		expect(stufeSetzen('p-katrin', 'verantwortlich')).toBe(true);
		expect(einteilungenVon('p-katrin')).toHaveLength(0);
		expect(stufeSetzen('p-katrin', 'gl')).toBe(true);
		expect(einteilungenVon('p-katrin')).toHaveLength(0);

		expect(demo.protokoll.map((e) => [e.aktion, e.zielPersonId])).toEqual([
			['einteilung-angelegt', 'p-katrin'],
			['einteilung-angelegt', 'p-katrin'],
			['stufe-geaendert', 'p-katrin'],
			['einteilung-entfernt', 'p-katrin'],
			['einteilung-entfernt', 'p-katrin'],
			['stufe-geaendert', 'p-katrin']
		]);
	});

	it('protokolliert vor dem Entfernen von Einteilung und Einschränkung', () => {
		demo.ichId = 'p-johanna';
		expect(rechteSetzen('p-katrin', ['abzeichen'])).toBe(true);
		expect(einteilungAnlegen('p-katrin', 'a-1212')).not.toBeNull();
		const mitschnitt = new Mitschnitt();
		demo.protokoll = mitschnitt;

		expect(stufeSetzen('p-katrin', 'verantwortlich')).toBe(true);
		expect(mitschnitt.stand).toEqual([
			{ aktion: 'stufe-geaendert', einteilungen: 1, eingeschraenkt: ['abzeichen'] },
			{ aktion: 'einteilung-entfernt', einteilungen: 1, eingeschraenkt: ['abzeichen'] }
		]);
		expect(einteilungenVon('p-katrin')).toHaveLength(0);
		expect(person('p-katrin').eingeschraenkt).toBeUndefined();
	});

	it('zurück zur GL lässt fremde Einteilungen unberührt', () => {
		demo.ichId = 'p-johanna';
		expect(einteilungAnlegen('p-sarah', 'a-1212')).not.toBeNull();
		expect(stufeSetzen('p-katrin', 'verantwortlich')).toBe(true);
		expect(einteilungenVon('p-sarah')).toHaveLength(1);
	});
});
