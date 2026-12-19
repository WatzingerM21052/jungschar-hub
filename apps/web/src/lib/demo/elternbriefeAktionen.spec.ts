import { beforeEach, describe, expect, it } from 'vitest';
import {
	briefAendern,
	briefArchiv,
	briefAnlegen,
	briefDarfLesen,
	briefFamilien,
	briefGelesen,
	briefGelesenZuruecknehmen,
	briefIstGelesen,
	briefKontext,
	briefKopieren,
	briefLesestand,
	briefLoeschen,
	briefPerId,
	briefTitel,
	briefVerschicken,
	briefWiederherstellen,
	briefZurueckziehen,
	familienBriefe
} from './elternbriefeAktionen.svelte';
import { START_BRIEF_JAHR, START_BRIEF_LAGER } from './elternbriefeStart';
import { anmelden } from './sitzung.svelte';
import { demo, demoZuruecksetzen } from './zustand.svelte';
import { meineMeldungen } from './meldungenAktionen.svelte';
import { startAufgaben } from './aufgabenJetzt.svelte';
import { meineNeuigkeiten } from './neuigkeitenJetzt.svelte';

/* Block F1: Elternbriefe im Demo-Zustand (Rechte, Verschicken, Lesestand). */
const LAGER = { art: 'aktion', id: 'lager-2027' } as const;
const einschraenken = (id: string) => {
	demo.personen.find((p) => p.id === id)!.eingeschraenkt = ['planen'];
};

beforeEach(() => {
	demoZuruecksetzen();
	anmelden('leitung'); // Katrin, GL der Füchse
});

describe('Startdaten', () => {
	it('ein verschickter Jahresbrief an alle, ein Lagerbrief-Entwurf', () => {
		expect(briefPerId(START_BRIEF_JAHR)?.verschickt).toBeDefined();
		expect(briefPerId(START_BRIEF_JAHR)?.gruppen).toBe('alle');
		expect(briefPerId(START_BRIEF_LAGER)?.verschickt).toBeUndefined();
		expect(briefTitel(briefPerId(START_BRIEF_LAGER)!)).toBe('Einladung zum Jungscharlager 2027');
	});
});

describe('Anlegen und Rechte', () => {
	it('Katrin legt einen Lagerbrief für die Füchse an', () => {
		const id = briefAnlegen('lager', LAGER, ['fuechse']);
		expect(id).toBeTruthy();
		const b = briefPerId(id!)!;
		expect(b).toMatchObject({ vorlage: 'lager', von: 'Katrin', vonId: 'p-katrin' });
		expect(demo.elternbriefe[0].id).toBe(id);
	});

	it('nicht an fremde Gruppen, nicht an alle, nicht ohne Empfänger', () => {
		expect(briefAnlegen('aktion', LAGER, ['adler'])).toBeNull();
		expect(briefAnlegen('jahr', { art: 'keiner' }, 'alle')).toBeNull();
		expect(briefAnlegen('jahr', { art: 'keiner' }, [])).toBeNull();
		expect(briefAnlegen('aktion', { art: 'aktion', id: 'gibts-nicht' }, ['fuechse'])).toBeNull();
	});

	it('ohne Recht „planen“ nichts, Eltern nie', () => {
		einschraenken('p-katrin');
		expect(briefAnlegen('lager', LAGER, ['fuechse'])).toBeNull();
		anmelden('eltern');
		expect(briefAnlegen('lager', LAGER, ['fuechse'])).toBeNull();
	});

	it('Verantwortliche dürfen an alle Gruppen schreiben', () => {
		anmelden('verantwortlich');
		expect(briefAnlegen('jahr', { art: 'keiner' }, 'alle')).toBeTruthy();
	});
});

describe('Ändern', () => {
	it('Entwurf ändern geht, Empfänger nur innerhalb der eigenen Gruppen', () => {
		expect(briefAendern(START_BRIEF_LAGER, (b) => (b.titel = 'Neu'))).toBe(true);
		expect(briefPerId(START_BRIEF_LAGER)!.titel).toBe('Neu');
		expect(briefAendern(START_BRIEF_LAGER, (b) => (b.gruppen = ['fuechse', 'wichtel']))).toBe(
			false
		);
		expect(briefPerId(START_BRIEF_LAGER)!.gruppen).toEqual(['fuechse']);
	});

	it('an eine fremde Gruppe ändern wird zurückgenommen', () => {
		const id = briefAnlegen('aktion', LAGER, ['fuechse'])!;
		expect(briefAendern(id, (b) => (b.gruppen = ['adler']))).toBe(false);
		expect(briefPerId(id)!.gruppen).toEqual(['fuechse']);
	});

	it('verschickte Briefe sind unveränderlich', () => {
		expect(briefAendern(START_BRIEF_JAHR, (b) => (b.titel = 'X'))).toBe(false);
	});

	it('Rückgängig holt den alten Stand zurück', () => {
		const id = briefAnlegen('aktion', LAGER, ['fuechse'])!;
		const vorher = JSON.parse(JSON.stringify(briefPerId(id)));
		briefAendern(id, (b) => b.bausteine.splice(0, 1));
		expect(briefWiederherstellen(vorher)).toBe(true);
		expect(briefPerId(id)!.bausteine.length).toBe(vorher.bausteine.length);
	});
});

describe('Verschicken, Kopieren, Löschen, Zurückziehen', () => {
	it('Verschicken setzt Zeit und Absender, zweimal geht nicht', () => {
		const id = briefAnlegen('aktion', LAGER, ['fuechse'])!;
		expect(briefVerschicken(id)).toBe(true);
		expect(briefPerId(id)!.verschickt).toMatchObject({ von: 'Katrin', vonId: 'p-katrin' });
		expect(briefVerschicken(id)).toBe(false);
	});

	it('ein Brief mit Fehlern geht nicht raus', () => {
		const id = briefAnlegen('aktion', LAGER, ['fuechse'])!;
		briefAendern(id, (b) => (b.titel = ''));
		expect(briefVerschicken(id)).toBe(false);
	});

	it('Kopieren macht einen Entwurf mit neuen Schlüsseln', () => {
		const neu = briefKopieren(START_BRIEF_LAGER)!;
		const b = briefPerId(neu)!;
		const alt = briefPerId(START_BRIEF_LAGER)!;
		expect(b.verschickt).toBeUndefined();
		expect(b.titel).toContain('(Kopie)');
		expect(b.bausteine.map((x) => x.k)).not.toEqual(alt.bausteine.map((x) => x.k));
	});

	it('Kopie eines Briefs an alle landet bei Katrin an ihrer Gruppe', () => {
		const neu = briefKopieren(START_BRIEF_JAHR)!;
		expect(briefPerId(neu)!.gruppen).toEqual(['fuechse']);
	});

	it('ein zurückgezogener Brief lässt sich als neuer Entwurf übernehmen', () => {
		anmelden('verantwortlich');
		briefZurueckziehen(START_BRIEF_JAHR);
		const neu = briefKopieren(START_BRIEF_JAHR)!;
		expect(briefPerId(neu)).toMatchObject({ gruppen: 'alle', vorlage: 'jahr' });
		expect(briefPerId(neu)!.verschickt).toBeUndefined();
	});

	it('Löschen nur Entwurf, mit Stand fürs Rückgängig', () => {
		const stand = briefLoeschen(START_BRIEF_LAGER);
		expect(stand?.id).toBe(START_BRIEF_LAGER);
		expect(briefPerId(START_BRIEF_LAGER)).toBeUndefined();
		expect(briefWiederherstellen(stand!)).toBe(true);
		expect(briefPerId(START_BRIEF_LAGER)).toBeDefined();
		expect(briefLoeschen(START_BRIEF_JAHR)).toBeNull();
	});

	it('Zurückziehen: ins Archiv, protokolliert, bei Familien weg', () => {
		anmelden('verantwortlich');
		expect(briefZurueckziehen(START_BRIEF_JAHR)).toBe(true);
		expect(briefPerId(START_BRIEF_JAHR)).toBeUndefined();
		expect(demo.briefeZurueckgezogen[0].brief.id).toBe(START_BRIEF_JAHR);
		expect(demo.protokoll.at(-1)?.aktion).toBe('elternbrief-zurueckgezogen');
		anmelden('eltern');
		expect(familienBriefe().some((b) => b.id === START_BRIEF_JAHR)).toBe(false);
	});

	it('eine GL zieht einen Brief an alle nicht zurück', () => {
		expect(briefZurueckziehen(START_BRIEF_JAHR)).toBe(false);
	});
});

describe('Familien und Lesestand', () => {
	it('Eltern sehen nur verschickte Briefe an ihre Gruppen', () => {
		anmelden('eltern');
		const ids = familienBriefe().map((b) => b.id);
		expect(ids).toContain(START_BRIEF_JAHR);
		expect(ids).not.toContain(START_BRIEF_LAGER);
		expect(briefDarfLesen(briefPerId(START_BRIEF_LAGER)!)).toBe(false);
	});

	it('Gelesen zählt bei der Leitung, Rückgängig nimmt es zurück', () => {
		const vorher = briefLesestand(briefPerId(START_BRIEF_JAHR)!).gelesen.length;
		anmelden('eltern');
		expect(briefIstGelesen(START_BRIEF_JAHR)).toBe(false);
		briefGelesen(START_BRIEF_JAHR);
		expect(briefIstGelesen(START_BRIEF_JAHR)).toBe(true);
		expect(briefLesestand(briefPerId(START_BRIEF_JAHR)!).gelesen.length).toBe(vorher + 1);
		briefGelesenZuruecknehmen(START_BRIEF_JAHR);
		expect(briefIstGelesen(START_BRIEF_JAHR)).toBe(false);
	});

	it('Familien mit Kindern in zwei Empfängergruppen zählen einmal', () => {
		const b = briefPerId(START_BRIEF_JAHR)!;
		const ids = briefFamilien(b).map((k) => k.id);
		expect(new Set(ids).size).toBe(ids.length);
		expect(ids.length).toBeGreaterThan(0);
		const lese = briefLesestand(b);
		expect(lese.gelesen.length + lese.offen.length).toBe(ids.length);
	});
});

describe('Kontext', () => {
	it('Lager: Abfahrt und Rückkehr aus dem Programm, Packliste aus der Orga, kein Telefon', () => {
		const k = briefKontext(briefPerId(START_BRIEF_LAGER)!);
		const plan = demo.lagerplaene['lager-2027'];
		expect(k.lager?.abfahrt).toBe(plan.tage[0].datum);
		expect(k.lager?.rueckkehr).toBe(plan.tage.at(-1)!.datum);
		expect(k.lager?.packliste.length).toBeGreaterThan(0);
		expect(k.lager?.telefon).toBeUndefined();
		expect(k.gruppenNamen).toEqual(['Füchse']);
		expect(k.leitung).toEqual(['Katrin', 'Michael']);
	});

	it('alle Gruppen: jede Gruppe der Jungschar', () => {
		const k = briefKontext(briefPerId(START_BRIEF_JAHR)!);
		expect(k.gruppenNamen).toEqual(demo.gruppen.map((g) => g.name));
		expect(k.aktion).toBeUndefined();
	});
});

describe('Glocke, Bitte erledigen, Neuigkeiten, Archiv', () => {
	const HEUTE = () => demo.elternbriefe[0].erstellt.slice(0, 10);

	it('Eltern: Glocke meldet den Brief, Aufgabe bis Gelesen, Neuigkeit mit Pfad', () => {
		anmelden('eltern');
		expect(meineMeldungen().find((m) => m.id === `brief:${START_BRIEF_JAHR}`)?.text).toBe(
			'Neuer Elternbrief: Willkommen im Jungscharjahr 2026/27'
		);
		const aufgabe = () => startAufgaben(HEUTE()).find((a) => a.id === `brief:${START_BRIEF_JAHR}`);
		expect(aufgabe()?.pfad).toBe(`/neuigkeiten/brief/${START_BRIEF_JAHR}`);
		briefGelesen(START_BRIEF_JAHR);
		expect(aufgabe()).toBeUndefined();
		const n = meineNeuigkeiten(HEUTE()).find((x) => x.id === `brief:${START_BRIEF_JAHR}`);
		expect(n).toMatchObject({ art: 'brief', unter: 'Elternbrief an alle Gruppen' });
	});

	it('Entwürfe tauchen nirgends bei Familien auf', () => {
		anmelden('eltern');
		const alles = [
			...meineMeldungen().map((m) => m.id),
			...startAufgaben(HEUTE()).map((a) => a.id),
			...meineNeuigkeiten(HEUTE()).map((x) => x.id)
		];
		expect(alles.some((id) => id.includes(START_BRIEF_LAGER))).toBe(false);
	});

	it('Jugendliche bekommen keine Elternbriefe', () => {
		anmelden('jugend');
		expect(startAufgaben(HEUTE()).some((a) => a.id.startsWith('brief:'))).toBe(false);
	});

	it('wer verschickt, bekommt den eigenen Brief nicht als neu gemeldet', () => {
		briefVerschicken(START_BRIEF_LAGER);
		expect(meineMeldungen().some((m) => m.id === `brief:${START_BRIEF_LAGER}`)).toBe(false);
	});

	it('Archiv: Zurückgezogene für die Leitung, mit wer und wann', () => {
		anmelden('verantwortlich');
		briefZurueckziehen(START_BRIEF_JAHR);
		expect(briefArchiv()).toMatchObject([{ brief: { id: START_BRIEF_JAHR }, von: 'Theresa' }]);
		anmelden('leitung');
		expect(briefArchiv().length).toBe(1);
		anmelden('eltern');
		expect(briefArchiv()).toEqual([]);
	});
});
