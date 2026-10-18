import { beforeEach, describe, expect, it } from 'vitest';
import {
	alleAnwesend,
	absageZuruecknehmen,
	abzeichenEntfernen,
	anwesenheitUmschalten,
	dienstZusagen,
	fundMelden,
	fundMeldungZurueckziehen,
	infoGelesen,
	infoZurueckziehen,
	tauschAnfragen,
	terminLoeschen,
	uebernahmeZurueckziehen,
	uebernehmen,
	zusageZuruecknehmen,
	abzeichenVergeben,
	albumSichtbarkeit,
	anwesenheitSpeichern,
	notfallkarteOeffnen,
	terminAbsagen,
	terminAnlegen,
	demo,
	demoZuruecksetzen,
	dienstEinteilen,
	fundAustragen,
	infoSenden,
	tauschBestaetigen,
	uebernahmeAblehnen,
	abholungAnsehen,
	hinweisSetzen,
	vorschlagMachen,
	anmeldungAblehnen,
	anmeldungBestaetigen,
	ausGruppeNehmen,
	einladungErneuern,
	gruppeBearbeiten,
	gruppenCodeErzeugen,
	kindAnlegen,
	kindZuordnen,
	nichtMehrDabei,
	wechselAblehnen,
	wechselAnnehmen,
	wechselVorschlagen,
	wechselZurueckziehen
} from './zustand.svelte';

const dienst = (gottesdienstId: string, index: number) =>
	demo.dienstplan.find((g) => g.id === gottesdienstId)!.dienste[index];

describe('Demo-Zustand: Leitung', () => {
	// Aktionen der Leitung: protokolliert wird die Leitungsperson, nicht das Familienkonto.
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
	});

	it('bestätigt einen Tausch: Dienst wechselt, Anfrage ist erledigt', () => {
		tauschBestaetigen('tb-1');
		expect(dienst('g-1025', 3)).toEqual({ rolle: 'Weihrauchfass', mini: 'Hanna' });
		expect(demo.tausch.map((t) => t.id)).toEqual(['tb-2']);
	});

	it('ändert ohne Meldung nichts', () => {
		tauschBestaetigen('tb-2');
		expect(dienst('g-1101', 1).mini).toBe('Hanna');
		expect(demo.tausch).toHaveLength(2);
	});

	it('lässt die Anfrage nach einer Ablehnung offen', () => {
		uebernahmeAblehnen('tb-1');
		expect(demo.tausch.find((t) => t.id === 'tb-1')?.uebernimmt).toBeUndefined();
		expect(dienst('g-1025', 3).mini).toBe('Elias');
	});

	it('teilt freie Dienste ein und gibt sie wieder frei', () => {
		dienstEinteilen('g-1018', 4, 'Paul');
		expect(dienst('g-1018', 4).mini).toBe('Paul');
		dienstEinteilen('g-1018', 4, null);
		expect(dienst('g-1018', 4).mini).toBeNull();
	});

	it('teilt niemanden doppelt im selben Gottesdienst ein', () => {
		dienstEinteilen('g-1018', 4, 'Mia');
		expect(dienst('g-1018', 4).mini).toBeNull();
	});

	it('trägt abgeholte Fundstücke aus, auch wenn sie gemeldet waren', () => {
		demo.fundGemeldet.push('fs-1');
		fundAustragen('fs-1');
		expect(demo.fundstuecke.some((f) => f.id === 'fs-1')).toBe(false);
		expect(demo.fundGemeldet).toEqual([]);
		expect(demo.fundstuecke).toHaveLength(4);
	});

	it('ändert die Sichtbarkeit nur beim gewählten Album', () => {
		albumSichtbarkeit('start', 'oeffentlich');
		expect(demo.alben.map((a) => a.sichtbarkeit)).toEqual([
			'pfarre',
			'oeffentlich',
			'teilnehmende'
		]);
	});

	it('speichert Anwesenheit ohne Doppelte und überschreibt den alten Stand', () => {
		anwesenheitSpeichern('f-1009', ['k-lena', 'k-ben', 'k-lena']);
		expect(demo.anwesenheit['f-1009']).toEqual(['k-lena', 'k-ben']);
		anwesenheitSpeichern('f-1009', ['k-anna']);
		expect(demo.anwesenheit['f-1009']).toEqual(['k-anna']);
	});

	it('vergibt Abzeichen nur einmal pro Kind', () => {
		expect(abzeichenVergeben('rallye', ['k-lena', 'k-clara'], '2026-10-18')).toBe(1);
		expect(demo.abzeichen['k-clara']).toEqual([{ id: 'rallye', datum: '2026-10-18' }]);
		expect(demo.abzeichen['k-lena'].filter((a) => a.id === 'rallye')).toHaveLength(1);
	});

	it('protokolliert jeden Blick auf eine Notfallkarte mit Person und Kind', () => {
		notfallkarteOeffnen('k-ben');
		expect(demo.protokoll).toHaveLength(1);
		expect(demo.protokoll[0]).toMatchObject({
			wer: 'p-katrin',
			aktion: 'notfallkarte-geoeffnet',
			kindId: 'k-ben'
		});
	});

	it('protokolliert als die aktuell angemeldete Person', () => {
		demo.ichId = 'p-johanna';
		notfallkarteOeffnen('k-ida');
		expect(demo.protokoll[0].wer).toBe('p-johanna');
	});

	it('merkt sich Name und Gruppen des Kindes als Schnappschuss (Spez. §6)', () => {
		notfallkarteOeffnen('k-anna-k');
		expect(demo.protokoll[0]).toMatchObject({
			werName: 'Katrin',
			kindName: 'Anna Kraml',
			gruppeIds: ['fuechse'],
			gruppenNamen: ['Füchse']
		});
		// Auch eine spätere Umbenennung der Gruppe ändert den Schnappschuss nicht.
		const gruppe = demo.gruppen.find((g) => g.id === 'fuechse')!;
		gruppe.name = 'Luchse';
		expect(demo.protokoll[0].gruppenNamen).toEqual(['Füchse']);
		// Verschiebt man das Kind danach, bleibt der Eintrag unverändert.
		const kind = demo.kinder.find((k) => k.id === 'k-anna-k')!;
		kind.gruppen = ['wichtel'];
		expect(demo.protokoll[0].gruppeIds).toEqual(['fuechse']);
		expect(demo.protokoll[0].gruppenNamen).toEqual(['Füchse']);
	});

	it('protokolliert vergebene und entfernte Abzeichen je Kind', () => {
		abzeichenVergeben('rallye', ['k-lena', 'k-clara'], '2026-10-18');
		abzeichenEntfernen('k-lena', 'rallye');
		expect(demo.protokoll.map((e) => [e.aktion, e.kindId, e.abzeichenId])).toEqual([
			['abzeichen-vergeben', 'k-clara', 'rallye'],
			['abzeichen-entfernt', 'k-lena', 'rallye']
		]);
	});

	it('setzt ichId, Kinder und Protokoll beim Zurücksetzen zurück', () => {
		demo.ichId = 'p-johanna';
		demo.kinder[0].status = 'gesperrt';
		notfallkarteOeffnen('k-ben');
		demoZuruecksetzen();
		expect(demo.ichId).toBe('p-katrin');
		expect(demo.kinder[0].status).toBe('aktiv');
		expect(demo.protokoll).toEqual([]);
	});

	it('legt einen Termin an, der im gemeinsamen Kalender steht', () => {
		const id = terminAnlegen(
			{
				titel: ' Kekse backen ',
				datum: '2026-12-04',
				beginn: '16:00',
				ende: '',
				ort: 'Pfarrheim',
				hinweis: ''
			},
			'fuechse'
		);
		const t = demo.termine.find((x) => x.id === id);
		expect(t).toMatchObject({
			titel: 'Kekse backen',
			start: '2026-12-04T16:00',
			gruppe: 'fuechse'
		});
		expect(t?.ende).toBeUndefined();
		expect(t?.hinweis).toBeUndefined();
	});

	it('markiert abgesagte Termine, ohne sie zu löschen', () => {
		terminAbsagen('f-1023');
		terminAbsagen('f-1023');
		expect(demo.abgesagt).toEqual(['f-1023']);
		expect(demo.termine.some((t) => t.id === 'f-1023')).toBe(true);
	});

	it('schickt Infos nur an eine ganze Gruppe, die neueste zuerst', () => {
		infoSenden({ betreff: 'Ausflug', nachricht: 'Bitte Jause mitnehmen.' }, 'fuechse', 'Katrin');
		expect(demo.infos[0]).toMatchObject({ gruppe: 'fuechse', von: 'Katrin', betreff: 'Ausflug' });
		expect(demo.infos).toHaveLength(2);
	});

	it('setzt alles zurück', () => {
		demo.rolle = 'leitung';
		tauschBestaetigen('tb-1');
		demoZuruecksetzen();
		expect(demo.rolle).toBe('eltern');
		expect(demo.tausch).toHaveLength(2);
		expect(dienst('g-1025', 3).mini).toBe('Elias');
	});
});

describe('Demo-Zustand: Umkehr', () => {
	beforeEach(() => demoZuruecksetzen());

	const kopie = () => JSON.parse(JSON.stringify(demo));

	/** vorher → Aktion → Umkehr → wieder wie vorher */
	function umkehrbar(aktion: () => (() => void) | null) {
		const vorher = kopie();
		const umkehr = aktion();
		expect(umkehr).not.toBeNull();
		expect(kopie()).not.toEqual(vorher);
		umkehr!();
		expect(kopie()).toEqual(vorher);
	}

	it('Fundstück austragen lässt sich samt Position und Meldung zurückholen', () => {
		demo.fundGemeldet.push('fs-2');
		umkehrbar(() => fundAustragen('fs-2'));
	});
	it('„Das gehört uns“ lässt sich zurücknehmen', () => umkehrbar(() => fundMelden('fs-1')));
	it('Dienst einteilen stellt die vorige Person wieder her', () =>
		umkehrbar(() => dienstEinteilen('g-1018', 4, 'Paul')));
	it('Galerie-Sichtbarkeit lässt sich zurückstellen', () =>
		umkehrbar(() => albumSichtbarkeit(demo.alben[0].id, 'oeffentlich')));
	it('Zusage „Bin da“ lässt sich zurücknehmen', () => umkehrbar(() => dienstZusagen('g-1:x:Lena')));
	it('Tauschanfrage lässt sich zurückziehen', () =>
		umkehrbar(() => tauschAnfragen('g-1018', 'Leuchter', 'Mia')));
	it('„Ich kann übernehmen“ lässt sich zurückziehen', () =>
		umkehrbar(() => uebernehmen('tb-2', 'Lena')));

	it('gibt null zurück, wenn sich nichts ändert', () => {
		expect(fundAustragen('gibt-es-nicht')).toBeNull();
		expect(dienstEinteilen('g-1018', 4, 'Mia')).toBeNull(); // Mia ist schon eingeteilt
		dienstZusagen('s');
		expect(dienstZusagen('s')).toBeNull();
		expect(uebernehmen('tb-1', 'Lena')).toBeNull(); // hat schon jemand übernommen
	});

	it('benannte Gegenstücke heben die Aktion auf', () => {
		const vorher = kopie();
		dienstZusagen('s');
		zusageZuruecknehmen('s');
		fundMelden('fs-1');
		fundMeldungZurueckziehen('fs-1');
		uebernehmen('tb-2', 'Lena');
		uebernahmeZurueckziehen('tb-2');
		expect(kopie()).toEqual(vorher);
	});

	it('Anwesenheit umschalten ist ihre eigene Umkehr', () => {
		const termin = Object.keys(demo.anwesenheit)[0];
		const vorher = JSON.parse(JSON.stringify(demo.anwesenheit));
		anwesenheitUmschalten(termin, 'k-lena');
		expect(JSON.parse(JSON.stringify(demo.anwesenheit))).not.toEqual(vorher);
		anwesenheitUmschalten(termin, 'k-lena');
		expect(new Set(demo.anwesenheit[termin])).toEqual(new Set(vorher[termin]));
	});

	it('Abzeichen entfernen nimmt nur dieses Abzeichen weg', () => {
		abzeichenVergeben('ab-test', ['k-lena'], '2026-10-18');
		const vorher = [...(demo.abzeichen['k-lena'] ?? [])];
		abzeichenEntfernen('k-lena', 'ab-test');
		expect(demo.abzeichen['k-lena']).toEqual(vorher.filter((a) => a.id !== 'ab-test'));
	});

	it('Absage zurücknehmen macht den Termin wieder normal', () => {
		terminAbsagen('f-1009');
		absageZuruecknehmen('f-1009');
		expect(demo.abgesagt).toEqual([]);
	});

	it('löscht nur selbst angelegte Termine und räumt dabei auf', () => {
		const fremd = demo.termine[0].id;
		expect(terminLoeschen(fremd)).toBe(false);
		expect(demo.termine.some((t) => t.id === fremd)).toBe(true);

		const id = terminAnlegen(
			{
				titel: 'Test',
				datum: '2026-11-06',
				beginn: '16:00',
				ende: '',
				ort: 'Pfarrheim',
				hinweis: ''
			},
			'fuechse'
		);
		terminAbsagen(id);
		anwesenheitUmschalten(id, 'k-lena');
		expect(terminLoeschen(id)).toBe(true);
		expect(demo.termine.some((t) => t.id === id)).toBe(false);
		expect(demo.abgesagt).not.toContain(id);
		expect(demo.anwesenheit[id]).toBeUndefined();
		expect(demo.eigeneTermine).not.toContain(id);
	});

	it('Info zurückziehen entfernt sie bei den Familien', () => {
		infoZurueckziehen('i-1');
		expect(demo.infos.some((i) => i.id === 'i-1')).toBe(false);
	});
});

describe('Demo-Zustand: Konto', () => {
	beforeEach(() => demoZuruecksetzen());

	it('startet als Elternteil', () => {
		expect(demo.rolle).toBe('eltern');
		expect(demo.kontoId).toBe('k-familie-berger');
	});

	it('protokolliert als Elternteil mit dem Konto, nicht mit der Leitungsperson', () => {
		notfallkarteOeffnen('k-lena');
		expect(demo.protokoll[0]).toMatchObject({
			wer: 'k-familie-berger',
			werName: 'Familie Berger',
			kindId: 'k-lena'
		});
	});

	it('kennt die Konten und setzt sie zurück', () => {
		expect(demo.konten.map((k) => k.id)).toEqual([
			'k-familie-berger',
			'k-sophie',
			'k-familie-mayr',
			'k-elias'
		]);
		demo.kontoId = 'k-elias';
		demo.konten[0].name = 'Geändert';
		demoZuruecksetzen();
		expect(demo.kontoId).toBe('k-familie-berger');
		expect(demo.konten[0].name).toBe('Familie Berger');
	});
});

describe('Demo-Zustand: Infos', () => {
	beforeEach(() => demoZuruecksetzen());

	it('merkt sich gelesene Infos nur einmal', () => {
		expect(demo.gelesen).toEqual([]);
		infoGelesen('i-1');
		infoGelesen('i-1');
		expect(demo.gelesen).toEqual(['i-1']);
	});
});

describe('Demo-Zustand: Anwesenheit', () => {
	beforeEach(() => demoZuruecksetzen());

	it('„Alle da“ hakt alle ab und lässt sich zurücknehmen', () => {
		anwesenheitUmschalten('f-1009', 'k-lena');
		const vorher = JSON.parse(JSON.stringify(demo.anwesenheit));
		const umkehr = alleAnwesend('f-1009', ['k-lena', 'k-ben', 'k-anna']);
		expect(new Set(demo.anwesenheit['f-1009'])).toEqual(new Set(['k-lena', 'k-ben', 'k-anna']));
		umkehr!();
		expect(JSON.parse(JSON.stringify(demo.anwesenheit))).toEqual(vorher);
	});

	it('„Alle da“ ändert nichts, wenn schon alle da sind', () => {
		alleAnwesend('f-1009', ['k-lena']);
		expect(alleAnwesend('f-1009', ['k-lena'])).toBeNull();
	});

	it('Umkehr entfernt einen vorher leeren Eintrag wieder ganz', () => {
		const umkehr = alleAnwesend('f-1016', ['k-lena']);
		umkehr!();
		expect('f-1016' in demo.anwesenheit).toBe(false);
	});
});

describe('Stammblatt: Aktionen der Leitung', () => {
	// Aktionen der Leitung: protokolliert wird die Leitungsperson, nicht das Familienkonto.
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
	});
	const kind = (id: string) => demo.kinder.find((k) => k.id === id)!;

	it('ein Vorschlag gilt sofort und wird protokolliert', () => {
		// Vorbedingung: Ben hat C noch nicht, die Allergie wird also wirklich ergänzt.
		expect(kind('k-ben').notfall.allergene).not.toContain('C');
		expect(
			vorschlagMachen(
				'k-ben',
				{ bereich: 'allergie', allergen: 'C', hinzufuegen: true },
				'2026-10-18'
			)
		).toBe(true);
		expect(kind('k-ben').notfall.allergene).toContain('C');
		expect(kind('k-ben').vorschlaege.at(-1)).toMatchObject({
			vonId: 'p-katrin',
			vonName: 'Katrin',
			datum: '2026-10-18',
			vorher: false
		});
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'vorschlag-gemacht', kindId: 'k-ben' });
	});

	it('Erlaubnis-Vorschlag ändert die Erlaubnis und merkt sich den vorherigen Wert', () => {
		// Vorbedingung: Ben darf im Rad-Erlaubnis jetzt „ja“.
		expect(kind('k-ben').erlaubnisse.rad).toBe(true);
		expect(
			vorschlagMachen(
				'k-ben',
				{ bereich: 'erlaubnis', erlaubnis: 'rad', wert: false },
				'2026-10-18'
			)
		).toBe(true);
		expect(kind('k-ben').erlaubnisse.rad).toBe(false);
		expect(kind('k-ben').vorschlaege.at(-1)).toMatchObject({ vorher: true });
	});

	it('merkt sich „noch offen“ (undefined) als vorherigen Wert einer unbeantworteten Erlaubnis', () => {
		delete kind('k-ben').erlaubnisse.schwimmen;
		expect(
			vorschlagMachen(
				'k-ben',
				{ bereich: 'erlaubnis', erlaubnis: 'schwimmen', wert: true },
				'2026-10-18'
			)
		).toBe(true);
		expect(kind('k-ben').vorschlaege.at(-1)).toHaveProperty('vorher', undefined);
	});

	it('ein Vorschlag ohne echte Änderung wird abgelehnt: kein Vorschlag, kein Protokoll', () => {
		// Ben hat A schon, Rad steht schon auf „ja“.
		expect(kind('k-ben').notfall.allergene).toContain('A');
		expect(
			vorschlagMachen(
				'k-ben',
				{ bereich: 'allergie', allergen: 'A', hinzufuegen: true },
				'2026-10-18'
			)
		).toBe(false);
		expect(kind('k-ben').vorschlaege).toHaveLength(0);
		expect(demo.protokoll).toHaveLength(0);

		expect(kind('k-ben').erlaubnisse.rad).toBe(true);
		expect(
			vorschlagMachen('k-ben', { bereich: 'erlaubnis', erlaubnis: 'rad', wert: true }, '2026-10-18')
		).toBe(false);
		expect(kind('k-ben').vorschlaege).toHaveLength(0);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('ein zweiter Vorschlag zum selben Feld ersetzt den ersten und behält dessen ursprünglichen Wert', () => {
		expect(
			vorschlagMachen(
				'k-ben',
				{ bereich: 'erlaubnis', erlaubnis: 'rad', wert: false },
				'2026-10-18'
			)
		).toBe(true);
		expect(kind('k-ben').vorschlaege).toHaveLength(1);
		expect(kind('k-ben').vorschlaege[0]).toMatchObject({ vorher: true, datum: '2026-10-18' });

		expect(
			vorschlagMachen('k-ben', { bereich: 'erlaubnis', erlaubnis: 'rad', wert: true }, '2026-10-19')
		).toBe(true);
		// Ersetzt, nicht ergänzt: weiterhin nur ein offener Vorschlag zu diesem Feld.
		expect(kind('k-ben').vorschlaege).toHaveLength(1);
		expect(kind('k-ben').vorschlaege[0]).toMatchObject({ vorher: true, datum: '2026-10-19' });
		expect(kind('k-ben').erlaubnisse.rad).toBe(true);
	});

	it('das Protokoll zu einem Vorschlag enthält nie den Inhalt (nur wer, wann, bei wem)', () => {
		vorschlagMachen(
			'k-ben',
			{ bereich: 'allergie', allergen: 'C', hinzufuegen: true },
			'2026-10-18'
		);
		const eintrag = demo.protokoll.at(-1)!;
		expect(Object.keys(eintrag).sort()).toEqual(
			[
				'aktion',
				'gruppeIds',
				'gruppenNamen',
				'id',
				'kindId',
				'kindName',
				'wer',
				'werName',
				'zeit'
			].sort()
		);
	});

	it('Hinweis: setzen, kürzen, entfernen, höchstens 200 Zeichen', () => {
		expect(hinweisSetzen('k-ben', '  mag nicht vorne sitzen  ')).toBe(true);
		expect(kind('k-ben').hinweisLeitung).toBe('mag nicht vorne sitzen');
		expect(hinweisSetzen('k-ben', 'x'.repeat(201))).toBe(false);
		expect(kind('k-ben').hinweisLeitung).toBe('mag nicht vorne sitzen');
		expect(hinweisSetzen('k-ben', '   ')).toBe(true);
		expect(kind('k-ben').hinweisLeitung).toBeUndefined();
		expect(demo.protokoll.filter((e) => e.aktion === 'hinweis-geaendert')).toHaveLength(2);
	});

	it('gleicher Hinweis wird nicht erneut protokolliert', () => {
		hinweisSetzen('k-ben', 'a');
		hinweisSetzen('k-ben', 'a');
		expect(demo.protokoll.filter((e) => e.aktion === 'hinweis-geaendert')).toHaveLength(1);
	});

	it('Blick auf die Abholung wird protokolliert', () => {
		abholungAnsehen('k-anna-k');
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'abholung-angesehen',
			kindName: 'Anna Kraml'
		});
	});
});

describe('Demo-Zustand: neue Einträge', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Anwesenheit für eine noch leere Stunde wird gespeichert', () => {
		anwesenheitUmschalten('f-1016', 'k-lena');
		expect(demo.anwesenheit['f-1016']).toEqual(['k-lena']);
		anwesenheitUmschalten('f-1016', 'k-ben');
		expect(demo.anwesenheit['f-1016']).toEqual(['k-lena', 'k-ben']);
	});

	it('Abzeichen für ein Kind ohne Abzeichen wird gespeichert', () => {
		expect(abzeichenVergeben('lager-1', ['k-felix'], '2026-10-18')).toBe(1);
		expect(demo.abzeichen['k-felix']).toEqual([{ id: 'lager-1', datum: '2026-10-18' }]);
	});
});

describe('Gruppe verwalten (Paket 3): Kind anlegen, Einladung, Gruppen-Code', () => {
	// Aktionen der Leitung: protokolliert wird die Leitungsperson, nicht das Familienkonto.
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
	});

	it('legt ein Kind mit Einladung an, getrimmt', () => {
		const ergebnis = kindAnlegen('fuechse', '  Tom  ', '  Neu  ', '2026-10-18');
		expect(ergebnis).not.toBeNull();
		const { kindId, code } = ergebnis!;
		const kind = demo.kinder.find((k) => k.id === kindId)!;
		expect(kind).toMatchObject({
			vorname: 'Tom',
			nachname: 'Neu',
			gruppen: ['fuechse'],
			status: 'aktiv',
			erlaubnisse: {},
			abholung: [],
			vorschlaege: []
		});
		expect(kind.geburtsdatum).toBeUndefined();
		expect(kind.notfall).toEqual({ kontakte: [], allergene: [] });
		expect(code).toMatch(/^FUE-[A-Z0-9]{4}$/);
		expect(demo.einladungen).toEqual([{ code, kindId, erstellt: '2026-10-18', eingeloest: false }]);
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'kind-angelegt', kindId });
	});

	it('leere Felder ergeben null, nichts wird angelegt', () => {
		const vorher = demo.kinder.length;
		expect(kindAnlegen('fuechse', '  ', 'Neu', '2026-10-18')).toBeNull();
		expect(kindAnlegen('fuechse', 'Tom', '  ', '2026-10-18')).toBeNull();
		expect(demo.kinder).toHaveLength(vorher);
		expect(demo.protokoll).toEqual([]);
	});

	it('unbekannte Gruppe ergibt null, nichts wird angelegt oder protokolliert', () => {
		const vorher = demo.kinder.length;
		expect(kindAnlegen('gibt-es-nicht', 'Tom', 'Neu', '2026-10-18')).toBeNull();
		expect(demo.kinder).toHaveLength(vorher);
		expect(demo.einladungen).toEqual([]);
		expect(demo.protokoll).toEqual([]);
	});

	it('Namen bis 40 Zeichen (nach dem Trimmen) sind erlaubt (Follow-up F)', () => {
		const lang = 'x'.repeat(40);
		const ergebnis = kindAnlegen('fuechse', `  ${lang}  `, 'Neu', '2026-10-18');
		expect(ergebnis).not.toBeNull();
		expect(demo.kinder.find((k) => k.id === ergebnis!.kindId)?.vorname).toBe(lang);
	});

	it('mehr als 40 Zeichen ergibt null, nichts wird angelegt oder protokolliert (Follow-up F)', () => {
		const vorher = demo.kinder.length;
		expect(kindAnlegen('fuechse', 'x'.repeat(41), 'Neu', '2026-10-18')).toBeNull();
		expect(kindAnlegen('fuechse', 'Tom', 'x'.repeat(41), '2026-10-18')).toBeNull();
		expect(demo.kinder).toHaveLength(vorher);
		expect(demo.einladungen).toEqual([]);
		expect(demo.protokoll).toEqual([]);
	});

	it('einladungErneuern für ein unbekanntes Kind ergibt null, ohne Einladung und Protokoll', () => {
		expect(einladungErneuern('gibt-es-nicht', '2026-10-18')).toBeNull();
		expect(demo.einladungen).toEqual([]);
		expect(demo.protokoll).toEqual([]);
	});

	it('einladungErneuern ersetzt die alte Einladung und liefert einen neuen Code', () => {
		const erste = kindAnlegen('fuechse', 'Tom', 'Neu', '2026-10-18')!;
		const neuerCode = einladungErneuern(erste.kindId, '2026-10-19');
		expect(neuerCode).not.toBe(erste.code);
		expect(demo.einladungen).toEqual([
			{ code: neuerCode, kindId: erste.kindId, erstellt: '2026-10-19', eingeloest: false }
		]);
		expect(demo.protokoll.filter((e) => e.aktion === 'einladung-erstellt')).toHaveLength(1);
	});

	it('gruppenCodeErzeugen ersetzt den alten Code der Gruppe', () => {
		const erster = gruppenCodeErzeugen('fuechse', '2026-10-01');
		expect(erster).toMatch(/^FUE-[A-Z0-9]{4}$/);
		const zweiter = gruppenCodeErzeugen('fuechse', '2026-10-18');
		expect(zweiter).not.toBe(erster);
		expect(demo.gruppenCodes).toEqual([
			{ code: zweiter, gruppeId: 'fuechse', erstellt: '2026-10-18' }
		]);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'gruppencode-erstellt',
			gruppeId: 'fuechse'
		});
		expect(demo.protokoll.at(-1)).not.toHaveProperty('kindId');
	});
});

describe('Gruppe verwalten (Paket 3): wartende Anmeldung', () => {
	// Aktionen der Leitung: protokolliert wird die Leitungsperson, nicht das Familienkonto.
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
	});

	it('bestätigt eine Anmeldung: aktives Kind mit Geburtsdatum in der Gruppe, Anmeldung verschwindet', () => {
		const kindId = anmeldungBestaetigen('w-mia');
		expect(kindId).not.toBeNull();
		const kind = demo.kinder.find((k) => k.id === kindId)!;
		expect(kind).toMatchObject({
			vorname: 'Mia',
			nachname: 'Hofer',
			geburtsdatum: '2017-06-02',
			gruppen: ['fuechse'],
			status: 'aktiv'
		});
		expect(demo.wartend).toEqual([]);
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'anmeldung-bestaetigt', kindId });
	});

	it('unbekannte Anmeldung ergibt null', () => {
		expect(anmeldungBestaetigen('gibt-es-nicht')).toBeNull();
	});

	it('lehnt eine Anmeldung ohne Kind ab', () => {
		expect(anmeldungAblehnen('w-mia')).toBe(true);
		expect(demo.wartend).toEqual([]);
		expect(demo.kinder.some((k) => k.vorname === 'Mia')).toBe(false);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'anmeldung-abgelehnt',
			gruppeId: 'fuechse'
		});
	});

	it('unbekannte Anmeldung ablehnen ergibt false', () => {
		expect(anmeldungAblehnen('gibt-es-nicht')).toBe(false);
	});
});

describe('Gruppe verwalten (Paket 3): Wechsel', () => {
	// Aktionen der Leitung: protokolliert wird die Leitungsperson, nicht das Familienkonto.
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
	});

	it('schlägt einen Wechsel vor', () => {
		expect(wechselVorschlagen('k-lena', 'fuechse', 'adler', '2026-10-18')).toBe(true);
		const anfrage = demo.wechsel.find((w) => w.kindId === 'k-lena')!;
		expect(anfrage).toMatchObject({
			vonGruppe: 'fuechse',
			nachGruppe: 'adler',
			vonId: 'p-katrin',
			vonName: 'Katrin',
			datum: '2026-10-18'
		});
		expect(anfrage.jahreswechsel).toBeUndefined();
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'wechsel-vorgeschlagen',
			kindId: 'k-lena',
			gruppeId: 'adler'
		});
	});

	it('merkt den Jahreswechsel nur, wenn er wahr ist', () => {
		wechselVorschlagen('k-lena', 'fuechse', 'adler', '2026-10-18', true);
		expect(demo.wechsel.find((w) => w.kindId === 'k-lena')?.jahreswechsel).toBe(true);
	});

	it('lehnt einen zweiten Vorschlag für dasselbe Kind ab', () => {
		expect(wechselVorschlagen('k-ida', 'wichtel', 'fuechse', '2026-10-18')).toBe(false); // schon x-ida offen
	});

	it('lehnt ab, wenn von und nach gleich sind', () => {
		expect(wechselVorschlagen('k-lena', 'fuechse', 'fuechse', '2026-10-18')).toBe(false);
	});

	it('lehnt ab, wenn das Kind nicht in vonGruppe ist', () => {
		expect(wechselVorschlagen('k-lena', 'wichtel', 'adler', '2026-10-18')).toBe(false);
	});

	it('lehnt ab, wenn das Kind nicht aktiv ist', () => {
		demo.kinder.find((k) => k.id === 'k-lena')!.status = 'gesperrt';
		expect(wechselVorschlagen('k-lena', 'fuechse', 'adler', '2026-10-18')).toBe(false);
		expect(demo.wechsel.some((w) => w.kindId === 'k-lena')).toBe(false);
		expect(demo.protokoll).toEqual([]);
	});

	it('lehnt ab, wenn das Kind schon in nachGruppe ist', () => {
		const lena = demo.kinder.find((k) => k.id === 'k-lena')!;
		lena.gruppen = ['fuechse', 'adler'];
		expect(wechselVorschlagen('k-lena', 'fuechse', 'adler', '2026-10-18')).toBe(false);
	});

	it('nimmt einen Wechsel an: Kind wechselt die Gruppe, Anfrage verschwindet', () => {
		expect(wechselAnnehmen('x-ida')).toBe(true);
		const ida = demo.kinder.find((k) => k.id === 'k-ida')!;
		expect(ida.gruppen).toEqual(['fuechse']);
		expect(demo.wechsel).toEqual([]);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'wechsel-angenommen',
			kindId: 'k-ida',
			gruppeId: 'fuechse'
		});
	});

	it('nimmt einen Wechsel an, auch wenn das Kind vonGruppe schon verlassen hat: nachGruppe wird ergänzt', () => {
		const ida = demo.kinder.find((k) => k.id === 'k-ida')!;
		ida.gruppen = [];
		wechselAnnehmen('x-ida');
		expect(ida.gruppen).toEqual(['fuechse']);
	});

	it('gibt es das Kind nicht mehr, verschwindet die Anfrage ohne Protokoll', () => {
		demo.kinder = demo.kinder.filter((k) => k.id !== 'k-ida');
		expect(wechselAnnehmen('x-ida')).toBe(false);
		expect(demo.wechsel).toEqual([]);
		expect(demo.protokoll).toEqual([]);
	});

	it('unbekannte Wechselanfrage annehmen ergibt false', () => {
		expect(wechselAnnehmen('gibt-es-nicht')).toBe(false);
	});

	it('lehnt einen Wechsel ab, ohne das Kind zu ändern', () => {
		const ida = demo.kinder.find((k) => k.id === 'k-ida')!;
		const gruppenVorher = [...ida.gruppen];
		expect(wechselAblehnen('x-ida')).toBe(true);
		expect(ida.gruppen).toEqual(gruppenVorher);
		expect(demo.wechsel).toEqual([]);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'wechsel-abgelehnt',
			kindId: 'k-ida',
			gruppeId: 'fuechse'
		});
	});

	it('zieht einen Wechsel zurück, ohne das Kind zu ändern', () => {
		expect(wechselZurueckziehen('x-ida')).toBe(true);
		expect(demo.wechsel).toEqual([]);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'wechsel-zurueckgezogen',
			kindId: 'k-ida',
			gruppeId: 'fuechse'
		});
	});
});

describe('Gruppe verwalten (Paket 3): aus der Gruppe nehmen, nicht mehr dabei', () => {
	// Aktionen der Leitung: protokolliert wird die Leitungsperson, nicht das Familienkonto.
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
	});

	it('nimmt ein Kind aus der Gruppe: danach „Nicht zugeordnet“', () => {
		expect(ausGruppeNehmen('k-lena', 'fuechse')).toBe(true);
		const lena = demo.kinder.find((k) => k.id === 'k-lena')!;
		expect(lena.gruppen).toEqual([]);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'aus-gruppe-genommen',
			kindId: 'k-lena',
			gruppeId: 'fuechse'
		});
	});

	it('entfernt dabei nur die offene Wechselanfrage dieses Kindes aus dieser Gruppe', () => {
		// Eine zweite Anfrage eines anderen Kindes aus derselben Gruppe bleibt erhalten.
		wechselVorschlagen('k-jakob', 'wichtel', 'fuechse', '2026-10-17');
		expect(ausGruppeNehmen('k-ida', 'wichtel')).toBe(true);
		expect(demo.wechsel.map((w) => w.kindId)).toEqual(['k-jakob']);
	});

	it('Kind nicht in der Gruppe ergibt false, ändert nichts', () => {
		expect(ausGruppeNehmen('k-lena', 'wichtel')).toBe(false);
		expect(demo.kinder.find((k) => k.id === 'k-lena')!.gruppen).toEqual(['fuechse']);
	});

	it('meldet ein Kind als nicht mehr dabei: gesperrt, Löschanfrage, offene Wechsel verschwinden', () => {
		expect(nichtMehrDabei('k-ida', '2026-10-18')).toBe(true);
		const ida = demo.kinder.find((k) => k.id === 'k-ida')!;
		expect(ida.status).toBe('gesperrt');
		expect(demo.wechsel).toEqual([]);
		expect(demo.loeschanfragen).toEqual([
			{
				id: expect.any(String),
				kindId: 'k-ida',
				grund: 'nicht-mehr-dabei',
				vonId: 'p-katrin',
				vonName: 'Katrin',
				datum: '2026-10-18'
			}
		]);
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'nicht-mehr-dabei', kindId: 'k-ida' });
	});

	it('entfernt dabei auch die offene (noch nicht eingelöste) Einladung des Kindes', () => {
		einladungErneuern('k-ida', '2026-10-18');
		expect(demo.einladungen.some((e) => e.kindId === 'k-ida')).toBe(true);
		expect(nichtMehrDabei('k-ida', '2026-10-18')).toBe(true);
		expect(demo.einladungen.some((e) => e.kindId === 'k-ida')).toBe(false);
	});

	it('lässt eine bereits eingelöste Einladung des Kindes unberührt', () => {
		einladungErneuern('k-ida', '2026-10-18');
		const idaEinladung = demo.einladungen.find((e) => e.kindId === 'k-ida')!;
		idaEinladung.eingeloest = true;
		expect(nichtMehrDabei('k-ida', '2026-10-18')).toBe(true);
		expect(demo.einladungen).toContainEqual(idaEinladung);
	});

	it('erzeugt keine zweite Löschanfrage, egal aus welchem Grund die erste war', () => {
		demo.loeschanfragen.push({
			id: 'l-vorher',
			kindId: 'k-lena',
			grund: 'eltern',
			vonId: 'p-katrin',
			vonName: 'Katrin',
			datum: '2026-10-01'
		});
		expect(nichtMehrDabei('k-lena', '2026-10-18')).toBe(true);
		expect(demo.loeschanfragen).toHaveLength(1);
		expect(demo.loeschanfragen[0].id).toBe('l-vorher');
	});

	it('unbekanntes Kind ergibt false', () => {
		expect(nichtMehrDabei('gibt-es-nicht', '2026-10-18')).toBe(false);
	});

	it('schon gesperrt mit offener Löschanfrage: false, kein zweites Protokoll', () => {
		expect(nichtMehrDabei('k-lena', '2026-10-18')).toBe(true);
		const vorher = demo.protokoll.length;
		expect(nichtMehrDabei('k-lena', '2026-10-19')).toBe(false);
		expect(demo.loeschanfragen).toHaveLength(1);
		expect(demo.protokoll).toHaveLength(vorher);
	});
});

describe('Gruppe verwalten (Follow-up A, Paket 3 Task 4): Kind einer Gruppe zuordnen', () => {
	// Aktionen der Leitung: protokolliert wird die Leitungsperson, nicht das Familienkonto.
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
	});

	it('ordnet ein aktives Kind ohne Gruppe einer Gruppe zu', () => {
		const jakob = demo.kinder.find((k) => k.id === 'k-jakob')!;
		jakob.gruppen = [];
		expect(kindZuordnen('k-jakob', 'wichtel')).toBe(true);
		expect(jakob.gruppen).toEqual(['wichtel']);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'kind-zugeordnet',
			kindId: 'k-jakob',
			gruppeId: 'wichtel'
		});
	});

	it('eine zweite Gruppe kommt einfach dazu', () => {
		expect(kindZuordnen('k-lena', 'adler')).toBe(true);
		expect(demo.kinder.find((k) => k.id === 'k-lena')!.gruppen).toEqual(['fuechse', 'adler']);
	});

	it('ist das Kind schon in der Gruppe: false, kein Protokoll', () => {
		expect(kindZuordnen('k-lena', 'fuechse')).toBe(false);
		expect(demo.protokoll).toEqual([]);
	});

	it('unbekanntes Kind oder unbekannte Gruppe ergibt false', () => {
		expect(kindZuordnen('gibt-es-nicht', 'fuechse')).toBe(false);
		expect(kindZuordnen('k-jakob', 'gibt-es-nicht')).toBe(false);
		expect(demo.protokoll).toEqual([]);
	});

	it('ein gesperrtes Kind lässt sich nicht zuordnen', () => {
		const jakob = demo.kinder.find((k) => k.id === 'k-jakob')!;
		jakob.gruppen = [];
		jakob.status = 'gesperrt';
		expect(kindZuordnen('k-jakob', 'wichtel')).toBe(false);
		expect(jakob.gruppen).toEqual([]);
		expect(demo.protokoll).toEqual([]);
	});
});

describe('Gruppe verwalten (Paket 3): Gruppe bearbeiten', () => {
	// Aktionen der Leitung: protokolliert wird die Leitungsperson, nicht das Familienkonto.
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
	});

	it('ändert Name, Symbol und Altersbereich', () => {
		expect(
			gruppeBearbeiten('adler', { name: ' Falken ', symbol: '🦅', alterVon: 11, alterBis: 14 })
		).toBe(true);
		const gruppe = demo.gruppen.find((g) => g.id === 'adler')!;
		expect(gruppe).toMatchObject({ name: 'Falken', symbol: '🦅', alterVon: 11, alterBis: 14 });
		const eintrag = demo.protokoll.at(-1)!;
		expect(eintrag).toMatchObject({ aktion: 'gruppe-bearbeitet', gruppeId: 'adler' });
		// Nie der Inhalt: ein reiner Gruppen-Eintrag ohne Kind hat keinen Namen/Schnappschuss.
		expect(Object.keys(eintrag).sort()).toEqual(
			['aktion', 'gruppeId', 'id', 'wer', 'werName', 'zeit'].sort()
		);
	});

	it('ein leeres Symbol entfernt es', () => {
		gruppeBearbeiten('adler', { name: 'Adler', symbol: '  ', alterVon: 11, alterBis: 13 });
		expect(demo.gruppen.find((g) => g.id === 'adler')!.symbol).toBeUndefined();
	});

	it('zählt ein einzelnes Emoji als ein Zeichen', () => {
		expect(
			gruppeBearbeiten('adler', { name: 'Adler', symbol: '🦅', alterVon: 11, alterBis: 13 })
		).toBe(true);
	});

	it('leerer Name ist ungültig und ändert nichts', () => {
		const vorher = { ...demo.gruppen.find((g) => g.id === 'adler')! };
		expect(gruppeBearbeiten('adler', { name: '  ', alterVon: 11, alterBis: 13 })).toBe(false);
		expect(demo.gruppen.find((g) => g.id === 'adler')).toEqual(vorher);
	});

	it('Name über 30 Zeichen ist ungültig', () => {
		expect(gruppeBearbeiten('adler', { name: 'x'.repeat(31), alterVon: 11, alterBis: 13 })).toBe(
			false
		);
	});

	it('Symbol über 4 Zeichen ist ungültig', () => {
		expect(
			gruppeBearbeiten('adler', { name: 'Adler', symbol: 'xxxxx', alterVon: 11, alterBis: 13 })
		).toBe(false);
	});

	it('alterVon > alterBis ist ungültig', () => {
		expect(gruppeBearbeiten('adler', { name: 'Adler', alterVon: 14, alterBis: 13 })).toBe(false);
	});

	it('alterBis > 18 ist ungültig', () => {
		expect(gruppeBearbeiten('adler', { name: 'Adler', alterVon: 11, alterBis: 19 })).toBe(false);
	});

	it('alterVon < 0 ist ungültig', () => {
		expect(gruppeBearbeiten('adler', { name: 'Adler', alterVon: -1, alterBis: 13 })).toBe(false);
	});

	it('Alter müssen ganze Zahlen sein', () => {
		const vorher = { ...demo.gruppen.find((g) => g.id === 'adler')! };
		expect(gruppeBearbeiten('adler', { name: 'Adler', alterVon: 10.5, alterBis: 13 })).toBe(false);
		expect(gruppeBearbeiten('adler', { name: 'Adler', alterVon: 11, alterBis: NaN })).toBe(false);
		expect(gruppeBearbeiten('adler', { name: 'Adler', alterVon: null, alterBis: 13 })).toBe(false);
		expect(demo.gruppen.find((g) => g.id === 'adler')).toEqual(vorher);
		expect(demo.protokoll).toEqual([]);
	});

	it('unbekannte Gruppe ergibt false', () => {
		expect(gruppeBearbeiten('gibt-es-nicht', { name: 'Adler', alterVon: 11, alterBis: 13 })).toBe(
			false
		);
	});

	it('ändert sich nichts, gibt es true ohne neuen Protokoll-Eintrag', () => {
		gruppeBearbeiten('adler', { name: 'Adler', symbol: '🦅', alterVon: 11, alterBis: 13 });
		const vorher = demo.protokoll.length;
		expect(
			gruppeBearbeiten('adler', { name: 'Adler', symbol: '🦅', alterVon: 11, alterBis: 13 })
		).toBe(true);
		expect(demo.protokoll).toHaveLength(vorher);
	});
});
