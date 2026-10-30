import { beforeEach, describe, expect, it } from 'vitest';
import { demo, demoZuruecksetzen, SYSTEM_ID, SYSTEM_NAME } from './zustand.svelte';
import {
	adminHerabstufen,
	sperreAufheben,
	uebergabeBeantragen,
	uebergabeBestaetigen,
	uebergabenPruefen,
	uebergabeWidersprechen,
	uebergabeZurueckziehen,
	uebergabeZustimmen,
	zumAdminErnennen,
	ursprungAbgeben,
	ursprungWeitergeben
} from './uebergabeAktionen.svelte';
import { rolleNehmen, stufeSetzen } from './verwaltungAktionen.svelte';
import { offenerAntrag } from '../verwaltung/uebergabe';

const TAG = '2026-10-13';
const person = (id: string) => demo.personen.find((p) => p.id === id)!;
const als = (id: string) => {
	demo.rolle = 'leitung';
	demo.ichId = id;
};
const antrag = (id: string) => demo.uebergaben.find((a) => a.id === id)!;

/** Theresa beantragt für Veronika (Entwurf). */
function entwurf(tag = TAG): string {
	als('p-theresa');
	const id = uebergabeBeantragen('p-veronika', tag);
	expect(id).not.toBeNull();
	return id!;
}

/** Theresa beantragt, Veronika bestätigt (laeuft ab `tag`). */
function laufend(tag = TAG): string {
	const id = entwurf(tag);
	als('p-veronika');
	expect(uebergabeBestaetigen(id, tag)).toBe(true);
	return id;
}

/** Wie `laufend`, danach widerspricht Johanna am selben Tag. */
function widersprochen(tag = TAG): string {
	const id = laufend(tag);
	als('p-johanna');
	expect(uebergabeWidersprechen(id, tag)).toBe(true);
	return id;
}

/** Ursprung weitergeben mit richtigen Namen und Passwort (sofern nicht anders angegeben). */
const weiter = (
	ziel: string,
	zielName: string,
	modus: 'zusaetzlich' | 'ersetzen' = 'ersetzen',
	eigenerName = demo.personen.find((p) => p.id === demo.ichId)?.name ?? '',
	passwort = 'geheim'
) => ursprungWeitergeben(ziel, eigenerName, zielName, passwort, modus);

/** Zustand, der sich bei einer abgelehnten Aktion nicht ändern darf. */
const stand = () =>
	JSON.stringify({ u: demo.uebergaben, p: demo.personen, pr: demo.protokoll.length });

beforeEach(() => {
	demoZuruecksetzen();
	demo.rolle = 'leitung';
});

describe('Startdaten', () => {
	it('Veronika ist zweite Verantwortliche, Johanna die einzige Ursprungs-Admin, keine Anträge', () => {
		expect(person('p-veronika')).toMatchObject({ name: 'Veronika', stufe: 'verantwortlich' });
		expect(demo.personen.filter((p) => p.ursprung).map((p) => p.id)).toEqual(['p-johanna']);
		expect(demo.uebergaben).toEqual([]);
	});
});

describe('falsche Rolle: false/null, ohne Änderung, ohne Protokoll', () => {
	it('uebergabeBeantragen: GL, Admin, Verantwortliche ohne Leitungsansicht', () => {
		const vorher = stand();
		als('p-katrin');
		expect(uebergabeBeantragen('p-veronika', TAG)).toBeNull();
		als('p-johanna');
		expect(uebergabeBeantragen('p-veronika', TAG)).toBeNull();
		als('p-theresa');
		demo.rolle = 'eltern';
		expect(uebergabeBeantragen('p-veronika', TAG)).toBeNull();
		expect(stand()).toBe(vorher);
	});

	it('uebergabeBestaetigen: GL, Admin, Verantwortliche ohne Leitungsansicht', () => {
		const id = entwurf();
		const vorher = stand();
		als('p-katrin');
		expect(uebergabeBestaetigen(id, TAG)).toBe(false);
		als('p-johanna');
		expect(uebergabeBestaetigen(id, TAG)).toBe(false);
		als('p-veronika');
		demo.rolle = 'eltern';
		expect(uebergabeBestaetigen(id, TAG)).toBe(false);
		expect(stand()).toBe(vorher);
	});

	it('uebergabeZurueckziehen: wer weder gestellt noch bestätigt hat, auch kein Admin', () => {
		const id = laufend();
		const vorher = stand();
		als('p-katrin');
		expect(uebergabeZurueckziehen(id, TAG)).toBe(false);
		als('p-johanna');
		expect(uebergabeZurueckziehen(id, TAG)).toBe(false);
		als('p-theresa');
		demo.rolle = 'eltern';
		expect(uebergabeZurueckziehen(id, TAG)).toBe(false);
		expect(stand()).toBe(vorher);
	});

	it('uebergabeWidersprechen: Verantwortliche, GL, Admin ohne Leitungsansicht', () => {
		const id = laufend();
		const vorher = stand();
		als('p-theresa');
		expect(uebergabeWidersprechen(id, TAG)).toBe(false);
		als('p-katrin');
		expect(uebergabeWidersprechen(id, TAG)).toBe(false);
		als('p-johanna');
		demo.rolle = 'eltern';
		expect(uebergabeWidersprechen(id, TAG)).toBe(false);
		expect(stand()).toBe(vorher);
	});

	it('sperreAufheben: Verantwortliche, GL, Admin ohne Leitungsansicht', () => {
		const id = widersprochen();
		const vorher = stand();
		als('p-theresa');
		expect(sperreAufheben(id, true, TAG)).toBe(false);
		als('p-katrin');
		expect(sperreAufheben(id, false, TAG)).toBe(false);
		als('p-johanna');
		demo.rolle = 'eltern';
		expect(sperreAufheben(id, true, TAG)).toBe(false);
		expect(stand()).toBe(vorher);
	});

	it('adminHerabstufen: normaler Admin, Verantwortliche, Ursprung ohne Leitungsansicht', () => {
		person('p-veronika').stufe = 'admin';
		const vorher = stand();
		als('p-theresa');
		expect(adminHerabstufen('p-veronika')).toBe(false);
		als('p-veronika'); // Admin, aber nicht Ursprung
		expect(adminHerabstufen('p-johanna')).toBe(false);
		als('p-johanna');
		demo.rolle = 'eltern';
		expect(adminHerabstufen('p-veronika')).toBe(false);
		expect(stand()).toBe(vorher);
	});

	it('ursprungWeitergeben: normaler Admin, Verantwortliche, Ursprung ohne Leitungsansicht', () => {
		person('p-veronika').stufe = 'admin';
		const vorher = stand();
		als('p-theresa');
		expect(weiter('p-veronika', 'Veronika')).toBe(false);
		als('p-veronika');
		expect(weiter('p-veronika', 'Veronika')).toBe(false);
		als('p-johanna');
		demo.rolle = 'eltern';
		expect(weiter('p-veronika', 'Veronika')).toBe(false);
		expect(stand()).toBe(vorher);
	});
});

describe('Beantragen und Bestätigen', () => {
	it('Theresa beantragt für Veronika: Entwurf, heikles Protokoll mit Zielperson', () => {
		const id = entwurf();
		expect(antrag(id)).toMatchObject({
			zielId: 'p-veronika',
			vonId: 'p-theresa',
			vonName: 'Theresa',
			gestellt: TAG,
			status: 'entwurf'
		});
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'uebergabe-beantragt',
			wer: 'p-theresa',
			zielPersonId: 'p-veronika',
			zielPersonName: 'Veronika'
		});
	});

	it('Ziel muss Verantwortliche sein (keine GL, kein Admin, niemand Unbekanntes); sich selbst geht', () => {
		als('p-theresa');
		expect(uebergabeBeantragen('p-katrin', TAG)).toBeNull();
		expect(uebergabeBeantragen('p-johanna', TAG)).toBeNull();
		expect(uebergabeBeantragen('p-niemand', TAG)).toBeNull();
		expect(demo.protokoll).toHaveLength(0);
		expect(uebergabeBeantragen('p-theresa', TAG)).not.toBeNull();
	});

	it('kein zweiter offener Antrag, weder neben einem Entwurf noch neben einem laufenden', () => {
		entwurf();
		als('p-veronika');
		expect(uebergabeBeantragen('p-theresa', TAG)).toBeNull();
		const id = demo.uebergaben[0].id;
		expect(uebergabeBestaetigen(id, TAG)).toBe(true);
		als('p-theresa');
		expect(uebergabeBeantragen('p-veronika', TAG)).toBeNull();
		expect(demo.uebergaben).toHaveLength(1);
	});

	it('Kette 2: die Antragstellerin bestätigt selbst → false', () => {
		const id = entwurf();
		expect(uebergabeBestaetigen(id, TAG)).toBe(false);
		expect(antrag(id).status).toBe('entwurf');
	});

	it('Bestätigen startet die Frist und protokolliert', () => {
		const id = laufend();
		expect(antrag(id)).toMatchObject({
			status: 'laeuft',
			bestaetigt: TAG,
			bestaetigtVonId: 'p-veronika',
			bestaetigtVonName: 'Veronika'
		});
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'uebergabe-bestaetigt',
			wer: 'p-veronika',
			zielPersonId: 'p-veronika'
		});
	});

	it('ein schon verfallener Entwurf lässt sich nicht mehr bestätigen (Tag +7), am Tag +6 schon', () => {
		const id = entwurf('2026-10-13');
		als('p-veronika');
		expect(uebergabeBestaetigen(id, '2026-10-20')).toBe(false);
		expect(uebergabeBestaetigen(id, '2026-10-19')).toBe(true);
	});

	it('eine Zielperson, die inzwischen keine Verantwortliche mehr ist, lässt sich nicht bestätigen', () => {
		const id = entwurf();
		person('p-veronika').stufe = 'gl'; // direkt gesetzt, ohne stufeSetzen
		person('p-maria').stufe = 'verantwortlich';
		als('p-maria');
		expect(uebergabeBestaetigen(id, TAG)).toBe(false);
	});
});

describe('Zurückziehen', () => {
	it('Antragstellerin zieht einen Entwurf zurück, Bestätigerin einen laufenden', () => {
		const id1 = entwurf();
		expect(uebergabeZurueckziehen(id1, TAG)).toBe(true);
		expect(antrag(id1)).toMatchObject({ status: 'zurueckgezogen', erledigt: TAG });
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'uebergabe-zurueckgezogen',
			wer: 'p-theresa'
		});

		const id2 = laufend();
		als('p-veronika');
		expect(uebergabeZurueckziehen(id2, TAG)).toBe(true);
		expect(antrag(id2).status).toBe('zurueckgezogen');
		// Ein erledigter Antrag lässt sich nicht noch einmal zurückziehen.
		expect(uebergabeZurueckziehen(id2, TAG)).toBe(false);
	});
});

describe('uebergabenPruefen: Fristen und Vollzug', () => {
	it('Kette 1: Entwurf am Tag +6 bleibt, am Tag +7 verfallen (System), danach neuer Antrag möglich', () => {
		const id = entwurf('2026-10-13');
		demo.rolle = 'eltern'; // egal, wer gerade lädt
		expect(uebergabenPruefen('2026-10-19')).toBe(0);
		expect(antrag(id).status).toBe('entwurf');
		expect(uebergabenPruefen('2026-10-20')).toBe(1);
		expect(antrag(id)).toMatchObject({ status: 'verfallen', erledigt: '2026-10-20' });
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'uebergabe-verfallen',
			wer: SYSTEM_ID,
			werName: SYSTEM_NAME,
			zielPersonId: 'p-veronika'
		});
		als('p-veronika');
		expect(uebergabeBeantragen('p-theresa', '2026-10-20')).not.toBeNull();
	});

	it('am Tag +13 läuft der Antrag noch, am Tag +14 wird Veronika zusätzlich Admin, ohne Ursprung', () => {
		const id = laufend('2026-10-13');
		expect(uebergabenPruefen('2026-10-26')).toBe(0);
		expect(person('p-veronika').stufe).toBe('verantwortlich');
		expect(uebergabenPruefen('2026-10-27')).toBe(1);
		expect(person('p-veronika').stufe).toBe('admin');
		expect(person('p-veronika').ursprung).toBeUndefined();
		expect(person('p-johanna')).toMatchObject({ stufe: 'admin', ursprung: true });
		expect(antrag(id)).toMatchObject({ status: 'vollzogen', erledigt: '2026-10-27' });
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'uebergabe-vollzogen',
			wer: 'system',
			werName: 'Jungschar-Hub (Frist abgelaufen)',
			zielPersonId: 'p-veronika',
			zielPersonName: 'Veronika'
		});
	});

	it('Kette 10: zweimal hintereinander → beim zweiten Mal 0, nichts Neues im Protokoll', () => {
		laufend('2026-10-13');
		expect(uebergabenPruefen('2026-10-30')).toBe(1);
		const n = demo.protokoll.length;
		expect(uebergabenPruefen('2026-10-30')).toBe(0);
		expect(uebergabenPruefen('2026-11-30')).toBe(0);
		expect(demo.protokoll).toHaveLength(n);
	});

	it('Kette 7: Einschränkung und Einteilungen der Zielperson fallen beim Vollzug weg (System-Einträge)', () => {
		const id = laufend('2026-10-13');
		// Direkt gesetzt: über die Aktionen kann eine Verantwortliche beides nicht haben.
		person('p-veronika').eingeschraenkt = ['abzeichen'];
		demo.einteilungen = [
			{ id: 'e-1', personId: 'p-veronika', kinder: [], von: '2026-10-20', bis: '2026-10-30' },
			{ id: 'e-2', personId: 'p-katrin', kinder: [], von: '2026-10-20', bis: '2026-10-30' }
		];
		expect(uebergabenPruefen('2026-10-27')).toBe(1);
		expect(antrag(id).status).toBe('vollzogen');
		expect(person('p-veronika').eingeschraenkt).toBeUndefined();
		expect(demo.einteilungen.map((e) => e.id)).toEqual(['e-2']);
		const entfernt = demo.protokoll.filter((e) => e.aktion === 'einteilung-entfernt');
		expect(entfernt).toHaveLength(1);
		expect(entfernt[0]).toMatchObject({ wer: SYSTEM_ID, zielPersonId: 'p-veronika' });
	});

	it('Zielperson inzwischen keine Verantwortliche mehr (direkt gesetzt) → verfallen, niemand wird Admin', () => {
		const id = laufend('2026-10-13');
		person('p-veronika').stufe = 'gl';
		expect(uebergabenPruefen('2026-10-27')).toBe(1);
		expect(antrag(id).status).toBe('verfallen');
		expect(demo.personen.filter((p) => p.stufe === 'admin').map((p) => p.id)).toEqual([
			'p-johanna'
		]);
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'uebergabe-verfallen', wer: 'system' });
	});

	it('Antragstellerin inzwischen keine Verantwortliche mehr (direkt gesetzt) → verfallen', () => {
		const id = laufend('2026-10-13');
		person('p-theresa').stufe = 'gl';
		expect(uebergabenPruefen('2026-10-27')).toBe(1);
		expect(antrag(id).status).toBe('verfallen');
		expect(person('p-veronika').stufe).toBe('verantwortlich');
	});

	it('Zielperson inzwischen gar nicht mehr da (direkt entfernt) → verfallen', () => {
		const id = laufend('2026-10-13');
		demo.personen = demo.personen.filter((p) => p.id !== 'p-veronika');
		expect(uebergabenPruefen('2026-10-27')).toBe(1);
		expect(antrag(id).status).toBe('verfallen');
	});

	it('Kette 5: Admin stuft die Zielperson zur GL zurück → Antrag zurückgezogen, nach der Frist niemand Admin', () => {
		const id = laufend('2026-10-13');
		als('p-johanna');
		expect(stufeSetzen('p-veronika', 'gl', '2026-10-15')).toBe(true);
		expect(antrag(id)).toMatchObject({ status: 'zurueckgezogen', erledigt: '2026-10-15' });
		// Auch wenn sie danach wieder Verantwortliche wird: kein Vollzug über den alten Antrag.
		expect(stufeSetzen('p-veronika', 'verantwortlich', '2026-10-16')).toBe(true);
		expect(uebergabenPruefen('2026-10-30')).toBe(0);
		expect(person('p-veronika').stufe).toBe('verantwortlich');
		const aktionen = demo.protokoll.map((e) => e.aktion);
		expect(aktionen).toContain('uebergabe-zurueckgezogen');
	});

	it('Kette 6: die Antragstellerin verliert ihre Rolle → Antrag zurückgezogen, protokolliert vor dem Entfernen', () => {
		const id = laufend('2026-10-13');
		als('p-johanna');
		expect(rolleNehmen('p-theresa', '2026-10-14')).toBe(true);
		expect(antrag(id)).toMatchObject({ status: 'zurueckgezogen', erledigt: '2026-10-14' });
		const aktionen = demo.protokoll.map((e) => e.aktion);
		expect(aktionen.indexOf('uebergabe-zurueckgezogen')).toBeLessThan(
			aktionen.indexOf('rolle-genommen')
		);
		expect(uebergabenPruefen('2026-10-30')).toBe(0);
		expect(person('p-veronika').stufe).toBe('verantwortlich');
	});

	it('rolleNehmen und stufeSetzen bleiben für Admins gesperrt', () => {
		person('p-veronika').stufe = 'admin';
		als('p-johanna');
		expect(rolleNehmen('p-veronika')).toBe(false);
		expect(stufeSetzen('p-veronika', 'gl')).toBe(false);
		expect(person('p-veronika').stufe).toBe('admin');
	});
});

describe('Widersprechen und Sperre', () => {
	it('Johanna widerspricht: widersprochen, protokolliert, Sperre für das Paar', () => {
		const id = widersprochen('2026-10-13');
		expect(antrag(id)).toMatchObject({ status: 'widersprochen', erledigt: '2026-10-13' });
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'uebergabe-widersprochen',
			wer: 'p-johanna'
		});
		expect(uebergabenPruefen('2026-10-30')).toBe(0);
		expect(person('p-veronika').stufe).toBe('verantwortlich');
	});

	it('nur ein laufender Antrag lässt sich widersprechen, kein Entwurf', () => {
		const id = entwurf();
		als('p-johanna');
		expect(uebergabeWidersprechen(id, TAG)).toBe(false);
	});

	it('Kette 3: Beantragen bleibt erlaubt; der gesperrte Partner kann nicht bestätigen (beide Reihenfolgen); ein anderes Paar schon', () => {
		widersprochen('2026-10-13');
		// Veronika beantragt jetzt selbst (umgekehrte Reihenfolge), Theresa darf nicht bestätigen.
		als('p-veronika');
		const id2 = uebergabeBeantragen('p-veronika', '2026-10-14');
		expect(id2).not.toBeNull();
		als('p-theresa');
		expect(uebergabeBestaetigen(id2!, '2026-10-14')).toBe(false);
		expect(antrag(id2!).status).toBe('entwurf');
		// Ein anderes Paar (Veronika + Maria) darf.
		person('p-maria').stufe = 'verantwortlich';
		als('p-maria');
		expect(uebergabeBestaetigen(id2!, '2026-10-14')).toBe(true);
	});

	it('Kette 3: dieselbe Reihenfolge wie beim ersten Mal ist ebenso gesperrt, am Tag +90 wieder frei', () => {
		widersprochen('2026-10-13');
		const id2 = entwurf('2027-01-10'); // Tag +89
		als('p-veronika');
		expect(uebergabeBestaetigen(id2, '2027-01-10')).toBe(false);
		expect(uebergabeBestaetigen(id2, '2027-01-11')).toBe(true); // Tag +90
	});

	it('Kette 4: Sperre aufheben mit Rolle nehmen → beide GL, stufe-geaendert vorher protokolliert, kein offener Antrag', () => {
		const id = widersprochen('2026-10-13');
		// Ein neuer Entwurf von Theresa (Ziel Theresa) hängt an einer der beiden.
		const id2 = entwurf('2026-10-14');
		als('p-johanna');
		expect(sperreAufheben(id, true, '2026-10-15')).toBe(true);
		expect(antrag(id).sperreAufgehoben).toBe('2026-10-15');
		expect(person('p-theresa').stufe).toBe('gl');
		expect(person('p-veronika').stufe).toBe('gl');
		expect(demo.personen.map((p) => p.id)).toContain('p-theresa'); // nicht gelöscht
		expect(antrag(id2).status).toBe('zurueckgezogen');
		expect(offenerAntrag(demo.uebergaben)).toBeUndefined();
		const stufen = demo.protokoll.filter((e) => e.aktion === 'stufe-geaendert');
		expect(stufen.map((e) => e.zielPersonId).sort()).toEqual(['p-theresa', 'p-veronika']);
		// Schnappschuss vor der Änderung: der Name steht drin.
		expect(stufen.every((e) => e.zielPersonName)).toBe(true);
		expect(demo.protokoll.map((e) => e.aktion)).toContain('uebergabe-sperre-aufgehoben');
	});

	it('Sperre aufheben ohne Rolle nehmen: beide bleiben Verantwortliche, das Paar darf wieder', () => {
		const id = widersprochen('2026-10-13');
		als('p-johanna');
		expect(sperreAufheben(id, false, '2026-10-14')).toBe(true);
		expect(person('p-theresa').stufe).toBe('verantwortlich');
		expect(sperreAufheben(id, false, '2026-10-14')).toBe(false); // schon aufgehoben
		const id2 = entwurf('2026-10-14');
		als('p-veronika');
		expect(uebergabeBestaetigen(id2, '2026-10-14')).toBe(true);
	});

	it('eine abgelaufene Sperre lässt sich nicht mehr aufheben', () => {
		const id = widersprochen('2026-10-13');
		als('p-johanna');
		expect(sperreAufheben(id, true, '2027-01-11')).toBe(false);
		expect(person('p-theresa').stufe).toBe('verantwortlich');
	});
});

describe('Ursprungs-Admin', () => {
	beforeEach(() => {
		// Veronika ist über eine vollzogene Übergabe zusätzlich Admin geworden.
		laufend('2026-10-13');
		uebergabenPruefen('2026-10-27');
		expect(person('p-veronika').stufe).toBe('admin');
	});

	it('ein normaler Admin stuft einen anderen normalen Admin nicht herab', () => {
		person('p-theresa').stufe = 'admin';
		const vorher = stand();
		als('p-veronika'); // Admin, aber nicht Ursprung
		expect(adminHerabstufen('p-theresa')).toBe(false);
		expect(stand()).toBe(vorher);
	});

	it('Johanna stuft Veronika zur Verantwortlichen herab', () => {
		als('p-johanna');
		expect(adminHerabstufen('p-veronika')).toBe(true);
		expect(person('p-veronika').stufe).toBe('verantwortlich');
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'admin-herabgestuft',
			wer: 'p-johanna',
			zielPersonId: 'p-veronika'
		});
	});

	it('der Ursprungs-Admin selbst lässt sich nie herabstufen, auch nicht von sich', () => {
		als('p-johanna');
		expect(adminHerabstufen('p-johanna')).toBe(false);
		expect(person('p-johanna')).toMatchObject({ stufe: 'admin', ursprung: true });
	});

	it('nur Admins lassen sich herabstufen', () => {
		als('p-johanna');
		expect(adminHerabstufen('p-theresa')).toBe(false);
		expect(adminHerabstufen('p-niemand')).toBe(false);
	});

	it('Kette 8: der neue Admin kann den Ursprungs-Admin weder herabstufen noch Ursprung weitergeben', () => {
		const vorher = stand();
		als('p-veronika');
		expect(adminHerabstufen('p-johanna')).toBe(false);
		expect(weiter('p-veronika', 'Veronika')).toBe(false);
		expect(weiter('p-johanna', 'Johanna')).toBe(false);
		expect(stand()).toBe(vorher);
	});

	it('Ursprung weitergeben: falsche Namen, ohne Passwort, nur an einen Admin → false', () => {
		const vorher = stand();
		als('p-johanna');
		expect(weiter('p-veronika', 'veronika')).toBe(false);
		expect(weiter('p-veronika', 'Veronik')).toBe(false);
		expect(weiter('p-veronika', 'Veronika', 'ersetzen', 'johanna')).toBe(false);
		expect(weiter('p-veronika', 'Veronika', 'ersetzen', 'Veronika')).toBe(false);
		expect(weiter('p-veronika', 'Veronika', 'zusaetzlich', 'Johanna', '')).toBe(false);
		expect(weiter('p-theresa', 'Theresa')).toBe(false);
		expect(weiter('p-johanna', 'Johanna')).toBe(false);
		expect(stand()).toBe(vorher);
	});

	it('zusätzlich: zwei Ursprungs-Admins, keiner kann den anderen herabstufen', () => {
		als('p-johanna');
		expect(weiter('p-veronika', ' Veronika', 'zusaetzlich', 'Johanna ')).toBe(true);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'ursprung-hinzugefuegt',
			wer: 'p-johanna',
			zielPersonId: 'p-veronika'
		});
		expect(
			demo.personen
				.filter((p) => p.ursprung)
				.map((p) => p.id)
				.sort()
		).toEqual(['p-johanna', 'p-veronika']);
		expect(adminHerabstufen('p-veronika')).toBe(false);
		als('p-veronika');
		expect(adminHerabstufen('p-johanna')).toBe(false);
		// schon Ursprungs-Admin: nicht noch einmal
		expect(weiter('p-johanna', 'Johanna', 'zusaetzlich')).toBe(false);
	});

	it('Ursprung abgeben: nur mit einem weiteren Ursprungs-Admin, danach normaler Admin', () => {
		als('p-johanna');
		const vorher = stand();
		expect(ursprungAbgeben()).toBe(false); // einzige Ursprungs-Person
		expect(stand()).toBe(vorher);
		expect(weiter('p-veronika', 'Veronika', 'zusaetzlich')).toBe(true);
		expect(ursprungAbgeben()).toBe(true);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'ursprung-abgegeben',
			wer: 'p-johanna',
			zielPersonId: 'p-johanna'
		});
		expect(person('p-johanna')).toMatchObject({ stufe: 'admin' });
		expect(person('p-johanna').ursprung).toBeUndefined();
		als('p-veronika');
		expect(ursprungAbgeben()).toBe(false); // jetzt wieder die einzige
	});

	it('Ursprung abgeben: normaler Admin, Verantwortliche, ohne Leitungsansicht → false', () => {
		als('p-johanna');
		expect(weiter('p-veronika', 'Veronika', 'zusaetzlich')).toBe(true);
		person('p-theresa').stufe = 'admin';
		const vorher = stand();
		als('p-theresa');
		expect(ursprungAbgeben()).toBe(false);
		als('p-johanna');
		demo.rolle = 'eltern';
		expect(ursprungAbgeben()).toBe(false);
		expect(stand()).toBe(vorher);
	});

	it('Kette 9: weitergegeben → Johanna ist normaler Admin, Veronika kann sie herabstufen, immer genau eine Ursprungs-Person', () => {
		als('p-johanna');
		expect(weiter('p-veronika', '  Veronika ')).toBe(true);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'ursprung-weitergegeben',
			zielPersonId: 'p-veronika'
		});
		expect(demo.personen.filter((p) => p.ursprung).map((p) => p.id)).toEqual(['p-veronika']);
		expect(person('p-johanna').stufe).toBe('admin');
		expect(adminHerabstufen('p-veronika')).toBe(false); // Johanna ist nicht mehr Ursprung
		als('p-veronika');
		expect(adminHerabstufen('p-johanna')).toBe(true);
		expect(person('p-johanna').stufe).toBe('verantwortlich');
		expect(demo.personen.filter((p) => p.ursprung).map((p) => p.id)).toEqual(['p-veronika']);
	});
});

describe('Paket 7c: sofort zustimmen und direkt zum Admin machen (nur Ursprungs-Admins)', () => {
	it('laufender Antrag: Johanna stimmt sofort zu, Veronika ist gleich Admin', () => {
		const id = laufend(TAG);
		demo.einteilungen = [
			{ id: 'e-1', personId: 'p-veronika', kinder: [], von: TAG, bis: '2026-10-30' }
		];
		person('p-veronika').eingeschraenkt = ['abzeichen'];
		als('p-johanna');
		expect(uebergabeZustimmen(id, 'geheim', TAG)).toBe(true);
		expect(antrag(id)).toMatchObject({ status: 'vollzogen', erledigt: TAG });
		expect(person('p-veronika')).toMatchObject({ stufe: 'admin' });
		expect(person('p-veronika').ursprung).toBeUndefined();
		expect(person('p-veronika').eingeschraenkt).toBeUndefined();
		expect(demo.einteilungen).toHaveLength(0);
		const aktionen = demo.protokoll.map((e) => e.aktion);
		expect(aktionen.indexOf('uebergabe-zugestimmt')).toBeLessThan(
			aktionen.indexOf('einteilung-entfernt')
		);
		expect(demo.protokoll.find((e) => e.aktion === 'uebergabe-zugestimmt')).toMatchObject({
			wer: 'p-johanna',
			zielPersonId: 'p-veronika'
		});
		expect(offenerAntrag(demo.uebergaben)).toBeUndefined();
		// danach ändert uebergabenPruefen nichts mehr
		expect(uebergabenPruefen('2026-10-27')).toBe(0);
	});

	it('auch ein Entwurf lässt sich sofort annehmen', () => {
		const id = entwurf(TAG);
		als('p-johanna');
		expect(uebergabeZustimmen(id, 'geheim', TAG)).toBe(true);
		expect(person('p-veronika').stufe).toBe('admin');
	});

	it('direkt zum Admin machen ohne Antrag: admin-ernannt', () => {
		als('p-johanna');
		expect(zumAdminErnennen('p-theresa', 'geheim', TAG)).toBe(true);
		expect(person('p-theresa').stufe).toBe('admin');
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'admin-ernannt',
			wer: 'p-johanna',
			zielPersonId: 'p-theresa'
		});
	});

	it('direkt ernennen der Zielperson eines offenen Antrags gilt als Zustimmung', () => {
		const id = laufend(TAG);
		als('p-johanna');
		expect(zumAdminErnennen('p-veronika', 'geheim', TAG)).toBe(true);
		expect(antrag(id).status).toBe('vollzogen');
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'uebergabe-zugestimmt' });
	});

	it('ohne Passwort, normaler Admin, Verantwortliche, ohne Leitungsansicht → false, ohne Änderung', () => {
		const id = laufend(TAG);
		person('p-theresa').stufe = 'admin'; // normaler Admin
		const vorher = stand();
		als('p-johanna');
		expect(uebergabeZustimmen(id, '', TAG)).toBe(false);
		expect(zumAdminErnennen('p-veronika', '', TAG)).toBe(false);
		als('p-theresa');
		expect(uebergabeZustimmen(id, 'geheim', TAG)).toBe(false);
		expect(zumAdminErnennen('p-veronika', 'geheim', TAG)).toBe(false);
		als('p-veronika');
		expect(zumAdminErnennen('p-veronika', 'geheim', TAG)).toBe(false);
		als('p-johanna');
		demo.rolle = 'eltern';
		expect(uebergabeZustimmen(id, 'geheim', TAG)).toBe(false);
		expect(stand()).toBe(vorher);
	});

	it('nur Verantwortliche lassen sich ernennen; erledigte Anträge nicht annehmen', () => {
		als('p-johanna');
		expect(zumAdminErnennen('p-katrin', 'geheim', TAG)).toBe(false); // GL
		expect(zumAdminErnennen('p-johanna', 'geheim', TAG)).toBe(false); // schon Admin
		expect(zumAdminErnennen('p-niemand', 'geheim', TAG)).toBe(false);
		const id = widersprochen(TAG);
		als('p-johanna');
		expect(uebergabeZustimmen(id, 'geheim', TAG)).toBe(false);
		expect(person('p-veronika').stufe).toBe('verantwortlich');
	});
});
