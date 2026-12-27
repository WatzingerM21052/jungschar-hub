import { describe, expect, it } from 'vitest';
import { startAktionen } from './demo/aktionen';
import type { Vertretung } from './minis/dienstwochen';
import { termine } from './demo/termine';
import {
	aufgaben,
	nachTag,
	offeneVertretungen,
	nurPfarreUndMinis,
	offeneAnmeldungen,
	tagPlus,
	termineDerWoche,
	verwaltungAnfragen,
	wartendeVertretungen,
	sachen
} from './leitung';

describe('Leitung: Kennzahlen', () => {
	it('rechnet Tage über das Monatsende', () => {
		expect(tagPlus('2026-10-30', 3)).toBe('2026-11-02');
	});

	it('zählt die Termine der nächsten sieben Tage', () => {
		const woche = termineDerWoche(termine, '2026-10-14');
		expect(woche.map((t) => t.id)).toEqual(['f-1016', 'w-1016', 'm-1017', 'm-1018']);
	});

	// P9a: Vertretungen je Gottesdienst statt freier Dienste und Tausche.
	const gottesdienste = [
		{ id: 'g-1', start: '2026-10-18T09:30', titel: 'A' },
		{ id: 'g-2', start: '2026-11-15T09:30', titel: 'B' }
	];
	const vertretung = (id: string, gottesdienstId: string, extra: Partial<Vertretung> = {}) => ({
		id,
		dienstwocheId: 'dw',
		gottesdienstId,
		von: 'k-a',
		bestaetigt: false,
		...extra
	});
	const vertretungen: Vertretung[] = [
		vertretung('offen-1', 'g-1'),
		vertretung('offen-2', 'g-2'),
		vertretung('wartet', 'g-2', { uebernimmt: 'k-b' }),
		vertretung('fertig', 'g-2', { uebernimmt: 'k-b', bestaetigt: true }),
		vertretung('ohne-gottesdienst', 'g-weg')
	];

	it('findet offene Vertretungen kommender Gottesdienste (bis zum Beginn)', () => {
		const ids = (jetzt: string) =>
			offeneVertretungen(vertretungen, gottesdienste, jetzt).map((v) => v.id);
		expect(ids('2026-10-14T12:00')).toEqual(['offen-1', 'offen-2']);
		expect(ids('2026-10-18T09:00')).toEqual(['offen-1', 'offen-2']);
		expect(ids('2026-10-18T09:30')).toEqual(['offen-2']);
	});

	it('zeigt nur Vertretungen kommender Gottesdienste, bei denen jemand übernimmt und die Bestätigung fehlt', () => {
		expect(
			wartendeVertretungen(vertretungen, gottesdienste, '2026-10-14T12:00').map((v) => v.id)
		).toEqual(['wartet']);
		expect(wartendeVertretungen(vertretungen, gottesdienste, '2026-11-15T10:00')).toEqual([]);
	});

	it('summiert Anmeldungen nur bei offenem Anmeldeschluss', () => {
		expect(offeneAnmeldungen(startAktionen, '2026-10-14')).toBe(18 + 14 + 23);
		expect(offeneAnmeldungen(startAktionen, '2026-11-15')).toBe(14 + 23);
	});

	it('Rückmeldungen aus „Feedback & Kontakt“ in einer Zeile', () => {
		const zeile = (rueckmeldungen: number) =>
			aufgaben({ wartend: 0, frei: 0, fundGemeldet: 0, rueckmeldungen })[0];
		expect(zeile(1).text).toBe('1 Rückmeldung lesen');
		expect(zeile(3)).toMatchObject({ text: '3 Rückmeldungen lesen', anzahl: 3 });
	});

	it('baut die Aufgabenliste mit Einzahl und Mehrzahl', () => {
		expect(aufgaben({ wartend: 0, frei: 0, fundGemeldet: 0 })).toEqual([]);
		expect(aufgaben({ wartend: 0, frei: 0, fundGemeldet: 0, anwesenheitOffen: 1 })[0].text).toBe(
			'Anwesenheit für 1 Gruppenstunde eintragen'
		);
		const liste = aufgaben({ wartend: 1, frei: 2, fundGemeldet: 1 });
		expect(liste.map((a) => a.text)).toEqual([
			'1 Vertretung wartet auf Bestätigung',
			'2 Mini-Dienste suchen eine Vertretung',
			'1 Fundstück übergeben'
		]);
		expect(liste[0].dringend).toBe(true);
	});

	it('ergänzt Anmeldungen und Wechsel-Anfragen (Paket 3, Task 4): Anmeldung immer dringend, Wechsel nur bei Überfälligkeit', () => {
		const liste = aufgaben({
			wartend: 0,
			frei: 0,
			fundGemeldet: 0,
			anmeldungenWartend: 1,
			wechselOffen: 1
		});
		expect(liste.map((a) => a.text)).toEqual([
			'1 Anmeldung wartet auf Bestätigung',
			'1 Wechsel-Anfrage zu beantworten'
		]);
		expect(liste.every((a) => a.pfad === '/leitung/gruppe#aufnehmen')).toBe(true);
		expect(liste[0].dringend).toBe(true);
		expect(liste[1].dringend).toBeFalsy();

		const mitUeberfaelligem = aufgaben({
			wartend: 0,
			frei: 0,
			fundGemeldet: 0,
			wechselOffen: 1,
			wechselUeberfaellig: 1
		});
		expect(mitUeberfaelligem[0].dringend).toBe(true);
	});

	it('Anmeldungen und Wechsel-Anfragen in der Mehrzahl', () => {
		const liste = aufgaben({
			wartend: 0,
			frei: 0,
			fundGemeldet: 0,
			anmeldungenWartend: 2,
			wechselOffen: 3
		});
		expect(liste.map((a) => a.text)).toEqual([
			'2 Anmeldungen warten auf Bestätigung',
			'3 Wechsel-Anfragen zu beantworten'
		]);
	});

	it('Jahreswechsel-Aufgabe mit Einzahl/Mehrzahl, nie dringend', () => {
		const einzahl = aufgaben({ wartend: 0, frei: 0, fundGemeldet: 0, jahreswechsel: 1 });
		expect(einzahl).toEqual([
			{
				id: 'jahreswechsel',
				text: 'Neues Jungscharjahr: 1 Kind wächst aus der Gruppe heraus',
				kurz: 'Jahreswechsel · 1 Kind',
				pfad: '/leitung/gruppe#jahreswechsel'
			}
		]);
		const mehrzahlListe = aufgaben({ wartend: 0, frei: 0, fundGemeldet: 0, jahreswechsel: 3 });
		expect(mehrzahlListe[0].text).toBe(
			'Neues Jungscharjahr: 3 Kinder wachsen aus der Gruppe heraus'
		);
	});

	const ohne = { wartend: 0, frei: 0, fundGemeldet: 0 };

	it('Löschanfragen (Paket 5a): Einzahl/Mehrzahl, Pfad zu den Anfragen, nicht dringend', () => {
		expect(aufgaben({ ...ohne, loeschanfragen: 1 })).toEqual([
			{
				id: 'loeschanfragen',
				text: '1 Löschanfrage zu bearbeiten',
				kurz: 'Löschanfrage',
				pfad: '/leitung/verwaltung#anfragen'
			}
		]);
		expect(aufgaben({ ...ohne, loeschanfragen: 2 })[0].text).toBe('2 Löschanfragen zu bearbeiten');
	});

	it('löschbares Protokoll-Archiv (Paket 6): Einzahl/Mehrzahl, Link zum Archiv, nicht dringend', () => {
		expect(aufgaben({ ...ohne, protokollLoeschbar: 0 })).toEqual([]);
		expect(aufgaben({ ...ohne, protokollLoeschbar: 1 })).toEqual([
			{
				id: 'protokoll-archiv',
				text: 'Protokoll-Archiv: 1 alter Eintrag darf gelöscht werden',
				kurz: 'Protokoll-Archiv aufräumen',
				pfad: '/leitung/verwaltung/protokoll#archiv'
			}
		]);
		expect(aufgaben({ ...ohne, protokollLoeschbar: 3 })[0].text).toBe(
			'Protokoll-Archiv: 3 alte Einträge dürfen gelöscht werden'
		);
	});

	it('Admin-Übergabe (Paket 7): laufender Antrag dringend für Admins, Entwurf zum Bestätigen', () => {
		expect(aufgaben({ ...ohne, uebergabeLaeuft: false, uebergabeBestaetigen: false })).toEqual([]);
		expect(aufgaben({ ...ohne, frei: 1, uebergabeLaeuft: true })).toEqual([
			{
				id: 'uebergabe-laeuft',
				text: 'Antrag auf Admin-Übergabe läuft: bitte ansehen',
				kurz: 'Admin-Übergabe läuft',
				pfad: '/leitung/verwaltung#anfragen',
				dringend: true
			},
			{
				id: 'frei',
				text: '1 Mini-Dienst sucht eine Vertretung',
				kurz: 'Vertretung gesucht',
				pfad: '/leitung/minis'
			}
		]);
		expect(aufgaben({ ...ohne, uebergabeBestaetigen: true })).toEqual([
			{
				id: 'uebergabe-bestaetigen',
				text: 'Antrag auf Admin-Übergabe bestätigen',
				kurz: 'Admin-Übergabe bestätigen',
				pfad: '/leitung/verwaltung#anfragen'
			}
		]);
	});

	it('überfällige Löschanträge: eigene, dringende Zeile vor allem anderen', () => {
		const liste = aufgaben({
			...ohne,
			frei: 1,
			loeschanfragen: 1,
			loeschanfragenUeberfaellig: 1
		});
		expect(liste.map((a) => a.text)).toEqual([
			'1 Löschantrag von Eltern seit über 2 Wochen offen',
			'1 Mini-Dienst sucht eine Vertretung',
			'1 Löschanfrage zu bearbeiten'
		]);
		expect(liste[0]).toMatchObject({
			id: 'loeschanfragen-ueberfaellig',
			pfad: '/leitung/verwaltung#anfragen',
			dringend: true
		});
		expect(aufgaben({ ...ohne, loeschanfragenUeberfaellig: 3 })[0].text).toBe(
			'3 Löschanträge von Eltern seit über 2 Wochen offen'
		);
	});

	it('Auflösungen bestätigen: Einzahl/Mehrzahl, nicht dringend', () => {
		const einzahl = aufgaben({ ...ohne, aufloesungen: 1 });
		expect(einzahl).toEqual([
			{
				id: 'aufloesungen',
				text: '1 Gruppe auflösen bestätigen',
				kurz: 'Gruppe auflösen',
				pfad: '/leitung/verwaltung#anfragen'
			}
		]);
		expect(aufgaben({ ...ohne, aufloesungen: 2 })[0].text).toBe('2 Gruppen auflösen bestätigen');
	});

	it('Massen-Löschungen zur Kenntnis nehmen: Einzahl/Mehrzahl', () => {
		expect(aufgaben({ ...ohne, massenHinweise: 1 })).toEqual([
			{
				id: 'massen-hinweise',
				text: '1 Massen-Löschung zur Kenntnis nehmen',
				kurz: 'Massen-Löschung ansehen',
				pfad: '/leitung/verwaltung#anfragen'
			}
		]);
		expect(aufgaben({ ...ohne, massenHinweise: 4 })[0].text).toBe(
			'4 Massen-Löschungen zur Kenntnis nehmen'
		);
	});

	it('Hinweise (Paket 5b Task 7): seit 3 Monaten ohne Gruppe, Einzahl/Mehrzahl/0, nicht dringend', () => {
		expect(aufgaben({ ...ohne, ohneGruppeLange: 1 })).toEqual([
			{
				id: 'ohne-gruppe-lange',
				text: '1 Kind seit 3 Monaten ohne Gruppe',
				kurz: '1 Kind ohne Gruppe',
				pfad: '/leitung/verwaltung#anfragen'
			}
		]);
		expect(aufgaben({ ...ohne, ohneGruppeLange: 3 })[0].text).toBe(
			'3 Kinder seit 3 Monaten ohne Gruppe'
		);
		expect(aufgaben({ ...ohne, ohneGruppeLange: 0 })).toEqual([]);
	});

	it('Hinweise (Paket 5b Task 7): volljährig ohne eigenes Konto, Einzahl/Mehrzahl/0, nicht dringend', () => {
		expect(aufgaben({ ...ohne, volljaehrigOhneKonto: 1 })).toEqual([
			{
				id: 'volljaehrig-ohne-konto',
				text: '1 volljährig ohne eigenes Konto',
				kurz: '1 volljährig ohne Konto',
				pfad: '/leitung/verwaltung#anfragen'
			}
		]);
		expect(aufgaben({ ...ohne, volljaehrigOhneKonto: 2 })[0].text).toBe(
			'2 volljährig ohne eigenes Konto'
		);
		expect(aufgaben({ ...ohne, volljaehrigOhneKonto: 0 })).toEqual([]);
		// Nie dringend: hinter einer dringenden Zeile.
		const liste = aufgaben({ ...ohne, volljaehrigOhneKonto: 1, anmeldungenWartend: 1 });
		expect(liste.map((a) => a.id)).toEqual(['anmeldungen', 'volljaehrig-ohne-konto']);
	});

	it('Verwaltungs-Zähler mit 0 ergeben keine Zeile', () => {
		expect(
			aufgaben({
				...ohne,
				loeschanfragen: 0,
				loeschanfragenUeberfaellig: 0,
				aufloesungen: 0,
				massenHinweise: 0
			})
		).toEqual([]);
	});

	it('ohne die neuen Zähler bleibt die Liste wie zuvor', () => {
		expect(aufgaben({ wartend: 0, frei: 0, fundGemeldet: 0 })).toEqual([]);
	});

	/** Alle Zähler gesetzt: jede Aufgaben-ID kommt genau einmal vor. */
	const alle = (n: number) => ({
		wartend: n,
		frei: n,
		werWarDa: n,
		extraMeldungen: n,
		extraAbsprung: n,
		gewand: n,
		abschied: n,
		fundGemeldet: n,
		anwesenheitOffen: n,
		anmeldungenWartend: n,
		wechselOffen: n,
		jahreswechsel: n,
		loeschanfragen: n,
		loeschanfragenUeberfaellig: n,
		aufloesungen: n,
		massenHinweise: n,
		ohneGruppeLange: n,
		volljaehrigOhneKonto: n,
		protokollLoeschbar: n,
		uebergabeLaeuft: true,
		uebergabeBestaetigen: true
	});
	const kurzNachId = (n: number) =>
		Object.fromEntries(aufgaben(alle(n)).map((a) => [a.id, a.kurz]));

	it('Kurztexte für die Pillen im Leitungsraum (Rework P7), Einzahl', () => {
		expect(kurzNachId(1)).toEqual({
			'uebergabe-laeuft': 'Admin-Übergabe läuft',
			'uebergabe-bestaetigen': 'Admin-Übergabe bestätigen',
			anwesenheit: 'Anwesenheit · 1 Stunde',
			anmeldungen: 'Anmeldung bestätigen',
			wechsel: 'Wechsel-Anfrage',
			vertretung: 'Vertretung bestätigen',
			frei: 'Vertretung gesucht',
			'wer-war-da': 'Wer war da?',
			'extra-meldungen': 'Extra-Meldung',
			'extra-absprung': 'Kann doch nicht',
			gewand: 'Gewand zu klein',
			abschied: 'Abschied',
			fund: 'Fundstück übergeben',
			jahreswechsel: 'Jahreswechsel · 1 Kind',
			'loeschanfragen-ueberfaellig': 'Löschantrag überfällig',
			loeschanfragen: 'Löschanfrage',
			aufloesungen: 'Gruppe auflösen',
			'massen-hinweise': 'Massen-Löschung ansehen',
			'ohne-gruppe-lange': '1 Kind ohne Gruppe',
			'volljaehrig-ohne-konto': '1 volljährig ohne Konto',
			'protokoll-archiv': 'Protokoll-Archiv aufräumen'
		});
	});

	it('Kurztexte in der Mehrzahl, mit Anzahl, wo sie wichtig ist', () => {
		expect(kurzNachId(3)).toEqual({
			'uebergabe-laeuft': 'Admin-Übergabe läuft',
			'uebergabe-bestaetigen': 'Admin-Übergabe bestätigen',
			anwesenheit: 'Anwesenheit · 3 Stunden',
			anmeldungen: '3 Anmeldungen bestätigen',
			wechsel: '3 Wechsel-Anfragen',
			vertretung: '3 Vertretungen bestätigen',
			frei: '3 Vertretungen gesucht',
			'wer-war-da': 'Wer war da? · 3',
			'extra-meldungen': '3 Extra-Meldungen',
			'extra-absprung': '3 können doch nicht',
			gewand: '3 Gewänder zu klein',
			abschied: '3 Abschiede',
			fund: '3 Fundstücke übergeben',
			jahreswechsel: 'Jahreswechsel · 3 Kinder',
			'loeschanfragen-ueberfaellig': '3 Löschanträge überfällig',
			loeschanfragen: '3 Löschanfragen',
			aufloesungen: '3 Gruppen auflösen',
			'massen-hinweise': '3 Massen-Löschungen ansehen',
			'ohne-gruppe-lange': '3 Kinder ohne Gruppe',
			'volljaehrig-ohne-konto': '3 volljährig ohne Konto',
			'protokoll-archiv': 'Protokoll-Archiv aufräumen'
		});
	});

	it('jeder Kurztext ist gesetzt und höchstens 28 Zeichen lang, auch zweistellig', () => {
		for (const n of [1, 3, 12]) {
			const liste = aufgaben(alle(n));
			expect(liste).toHaveLength(21);
			for (const a of liste) {
				expect(a.kurz, a.id).toBeTruthy();
				expect(a.kurz!.length, a.id).toBeLessThanOrEqual(28);
			}
		}
	});
});

describe('nachTag (Rework P7, Spez. §2.1: „nach Tagen gruppiert“)', () => {
	it('fasst Termine desselben Tages in eine Gruppe, Reihenfolge bleibt erhalten', () => {
		const woche = termineDerWoche(termine, '2026-10-14');
		expect(woche.map((t) => t.id)).toEqual(['f-1016', 'w-1016', 'm-1017', 'm-1018']);
		const gruppen = nachTag(woche);
		expect(gruppen.map((g) => g.tag)).toEqual(['2026-10-16', '2026-10-17', '2026-10-18']);
		expect(gruppen.map((g) => g.termine.map((t) => t.id))).toEqual([
			['f-1016', 'w-1016'],
			['m-1017'],
			['m-1018']
		]);
	});

	it('leere Liste ergibt leere Gruppen', () => {
		expect(nachTag([])).toEqual([]);
	});
});

describe('nurPfarreUndMinis (Entscheidung F4, Gesamt-Review B10)', () => {
	it('lässt nur Pfarr- und Minis-Termine durch, keine Gruppenstunden oder Aktionen', () => {
		const gefiltert = nurPfarreUndMinis(termine);
		expect(new Set(gefiltert.map((t) => t.gruppe))).toEqual(new Set(['pfarre', 'minis']));
		expect(gefiltert).toHaveLength(
			termine.filter((t) => t.gruppe === 'pfarre' || t.gruppe === 'minis').length
		);
	});
});

describe('verwaltungAnfragen (Fix-Runde 1, I1)', () => {
	it('zählt Löschanfragen, Auflösungen, Massen-Hinweise und die offene Übergabe', () => {
		expect(
			verwaltungAnfragen({
				loeschanfragen: 2,
				aufloesungen: 1,
				massenHinweise: 3,
				uebergabeOffen: true
			})
		).toBe(7);
		expect(
			verwaltungAnfragen({
				loeschanfragen: 0,
				aufloesungen: 0,
				massenHinweise: 0,
				uebergabeOffen: false
			})
		).toBe(0);
		expect(
			verwaltungAnfragen({
				loeschanfragen: 0,
				aufloesungen: 0,
				massenHinweise: 0,
				uebergabeOffen: true
			})
		).toBe(1);
	});
});

describe('sachen (Entscheidung 28.11.: die große Zahl zählt Sachen)', () => {
	it('Zeilen mit Zähler zählen mehrfach, sonst 1', () => {
		const liste = aufgaben({
			wartend: 1,
			frei: 0,
			werWarDa: 2,
			fundGemeldet: 0,
			uebergabeLaeuft: true
		});
		expect(liste.find((a) => a.id === 'wer-war-da')?.anzahl).toBe(2);
		expect(liste.find((a) => a.id === 'vertretung')?.anzahl).toBeUndefined();
		expect(sachen(liste)).toBe(4);
		expect(sachen([])).toBe(0);
	});
});
