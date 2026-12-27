import { beforeEach, describe, expect, it } from 'vitest';
import {
	alleAbwesend,
	alleAnwesend,
	absageZuruecknehmen,
	abzeichenArtLoeschen,
	abzeichenArtSpeichern,
	abzeichenEntfernbar,
	abzeichenEntfernen,
	abzeichenTraeger,
	anwesenheitUmschalten,
	fundLoeschen,
	fundMelden,
	fundSpeichern,
	spielLoeschen,
	spielSpeichern,
	albumLoeschen,
	albumSpeichern,
	fundMeldungZurueckziehen,
	infoGelesen,
	infoIstGelesen,
	gelesenInfos,
	meineKennung,
	infoZurueckziehen,
	terminLoeschen,
	abzeichenVergeben,
	albumSichtbarkeit,
	notfallkarteOeffnen,
	terminAbsagen,
	terminAendern,
	kennungenFuerTermin,
	terminAnlegen,
	demo,
	demoZuruecksetzen,
	fundAustragen,
	infoSenden,
	abholungAnsehen,
	hinweisSetzen,
	vorschlagMachen,
	anmeldungAblehnen,
	anmeldungBestaetigen,
	ausGruppeNehmen,
	codeEinloesen,
	datenBestaetigen,
	einladungErneuern,
	einwilligen,
	fotosSetzen,
	elternteilEinladen,
	gruppeBearbeiten,
	gruppenCodeErzeugen,
	kindAnlegen,
	kindBearbeiten,
	kindZuordnen,
	loeschungBeantragen,
	nichtMehrDabei,
	protokollieren,
	sichtbarkeitSetzen,
	vorschlagAblehnen,
	vorschlagBestaetigen,
	wechselAblehnen,
	wechselAnnehmen,
	wechselVorschlagen,
	wechselZurueckziehen,
	widerrufen,
	demoJetzt
} from './zustand.svelte';
import { lokalIso, startEingesprungen } from './minis';
import {
	alleGottesdienste,
	kannNichtMelden,
	meldungZurueckziehen,
	uebernahmeAblehnen,
	uebernahmeZurueckziehen,
	vertretungBestaetigen,
	vertretungUebernehmen
} from './minisAktionen.svelte';
import { gottesdiensteDerWoche } from '../minis/dienstwochen';
import { terminAlsEingabe, type TerminEingabe } from '../eingaben';
import { termine } from './termine';
import { einteilungAnlegen } from './einteilungAktionen.svelte';
import { papierHochladen } from './papierAktionen.svelte';

/** P9a: eine Vertretung aus den Startdaten. */
const vertretung = (id: string) => demo.vertretungen.find((v) => v.id === id);

/** P9a: Jonas' Dienstwoche nach dem Prüffenster und ihr erster Gottesdienst. */
function jonasDienst() {
	const w = demo.dienstwochen.find((x) => x.minis.includes('k-jonas') && x.beginn > '2026-12-12')!;
	return { w, g: gottesdiensteDerWoche(alleGottesdienste(), w.beginn)[0] };
}

describe('Demo-Zustand: Leitung', () => {
	// Aktionen der Leitung: protokolliert wird die Leitungsperson, nicht das Familienkonto.
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
	});

	// P9a: Tausch und Einteilen je Dienstrolle gibt es nicht mehr; die
	// Vertretungen sind ausführlich in minisAktionen.spec.ts getestet.
	it('bestätigt eine Vertretung, der Plan selbst bleibt', () => {
		demo.ichId = 'p-sarah'; // P0b: Minis-Verantwortliche
		const plan = JSON.stringify(demo.dienstwochen);
		expect(vertretungBestaetigen('v-start-wartet')).not.toBeNull();
		expect(vertretung('v-start-wartet')?.bestaetigt).toBe(true);
		expect(JSON.stringify(demo.dienstwochen)).toBe(plan);
	});

	it('ohne Übernahme gibt es nichts zu bestätigen', () => {
		demo.ichId = 'p-sarah';
		expect(vertretungBestaetigen('v-start-offen')).toBeNull();
		expect(vertretung('v-start-offen')?.bestaetigt).toBe(false);
	});

	it('lässt die Meldung nach einer Ablehnung offen', () => {
		demo.ichId = 'p-sarah';
		uebernahmeAblehnen('v-start-wartet');
		expect(vertretung('v-start-wartet')).toMatchObject({ bestaetigt: false });
		expect(vertretung('v-start-wartet')?.uebernimmt).toBeUndefined();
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
			'jungschar', // D2: Erntedank war „Familien der Pfarre“
			'oeffentlich',
			'teilnehmende'
		]);
	});

	it('vergibt Abzeichen einmal je Erlebnis: am selben Tag nicht doppelt, sonst schon', () => {
		const rallye = () => demo.abzeichen['k-lena'].filter((a) => a.id === 'rallye');
		const [erste] = rallye();
		expect(abzeichenVergeben('rallye', ['k-lena', 'k-clara'], erste.datum)).toBe(1);
		expect(demo.abzeichen['k-clara']).toEqual([
			{ id: 'rallye', datum: erste.datum, von: demo.ichId }
		]);
		expect(rallye()).toHaveLength(1);
		// Zwei weitere im selben Jungscharjahr.
		expect(abzeichenVergeben('rallye', ['k-lena'], '2026-10-18')).toBe(1);
		expect(abzeichenVergeben('rallye', ['k-lena'], '2026-10-25')).toBe(1);
		expect(rallye()).toHaveLength(3);
		// Abnehmen trifft nur die eine Vergabe, ohne Datum die neueste.
		expect(abzeichenEntfernen('k-lena', 'rallye', '2026-10-18')).toBe(true);
		expect(rallye().map((a) => a.datum)).toEqual([erste.datum, '2026-10-25']);
		expect(abzeichenEntfernen('k-lena', 'rallye', '2026-10-18')).toBe(false);
		expect(abzeichenEntfernen('k-lena', 'rallye')).toBe(true);
		expect(rallye()).toEqual([erste]);
	});

	it('Abzeichen-Katalog: anlegen, ändern, löschen; Kinder behalten gelöschte (User 30.11.)', () => {
		const id = abzeichenArtSpeichern({
			titel: ' Sommerfest ',
			wofuer: 'Beim Sommerfest dabei',
			motiv: 'sternsingen'
		});
		expect(id).toBe('eigen-sommerfest');
		expect(abzeichenArtSpeichern({ titel: 'Sommerfest', wofuer: '', motiv: 'rallye' })).toBe(
			'eigen-sommerfest-2'
		);
		expect(abzeichenArtSpeichern({ titel: '   ', wofuer: '', motiv: 'rallye' })).toBeNull();
		// Ändern: gleicher Name ohne Trennstellen lässt die Trennstellen stehen.
		abzeichenArtSpeichern({
			id: 'sternsingen',
			titel: 'Sternsingen',
			wofuer: 'Mit den Sternsingern unterwegs',
			motiv: 'sternsingen'
		});
		const stern = demo.abzeichenKatalog.find((a) => a.id === 'sternsingen')!;
		expect(stern.titel).toBe('Stern­singen');
		expect(stern.wofuer).toBe('Mit den Sternsingern unterwegs');

		abzeichenVergeben(id!, ['k-lena'], '2026-11-20');
		expect(abzeichenTraeger(id!)).toBe(1);
		const zurueck = abzeichenArtLoeschen(id!);
		expect(demo.abzeichenKatalog.find((a) => a.id === id)?.geloescht).toBe(true);
		// Bleibt bei Lena, lässt sich dort aber noch einzeln abnehmen.
		expect(demo.abzeichen['k-lena'].some((a) => a.id === id)).toBe(true);
		abzeichenEntfernen('k-lena', id!);
		expect(demo.abzeichen['k-lena'].some((a) => a.id === id)).toBe(false);
		zurueck!();
		expect(demo.abzeichenKatalog.find((a) => a.id === id)?.geloescht).toBe(false);
	});

	it('Fundbüro: Leitung trägt ein, ändert und löscht (User 30.11.)', () => {
		const id = fundSpeichern({
			was: ' Turnbeutel ',
			beschreibung: 'Blau',
			wo: 'Pfarrheim',
			gefunden: '2026-11-28',
			bild: undefined
		})!;
		expect(demo.fundstuecke[0]).toMatchObject({ id, was: 'Turnbeutel', wo: 'Pfarrheim' });
		expect(demo.fundstuecke[0].bild).toBeUndefined();
		expect(fundSpeichern({ was: '', beschreibung: '', wo: '', gefunden: '2026-11-28' })).toBeNull();
		fundSpeichern(
			{ was: 'Sackerl', beschreibung: '', wo: '', gefunden: '2026-11-27', bild: 'kappe' },
			id
		);
		expect(demo.fundstuecke[0]).toMatchObject({ was: 'Sackerl', bild: 'kappe' });
		const vorher = demo.fundstuecke.length;
		const zurueck = fundLoeschen(id)!;
		expect(demo.fundstuecke).toHaveLength(vorher - 1);
		// Löschen ist kein Austragen: nichts im Archiv.
		expect(demo.fundErledigt).toHaveLength(0);
		zurueck();
		expect(demo.fundstuecke[0].id).toBe(id);
		demo.rolle = 'eltern';
		expect(fundLoeschen(id)).toBeNull();
	});

	it('Spielesammlung: Leitung legt an, ändert und löscht (User 30.11.)', () => {
		const daten = {
			titel: ' Zublinzeln ',
			kurz: 'Sesselkreis mit Augenzwinkern',
			ablauf: 'Paare stehen hinter Sesseln. Wer zublinzelt, holt sich jemanden.',
			alterVon: 10,
			alterBis: 6,
			dauer: 0,
			ort: 'drinnen' as const,
			gruppe: '10–20 Kinder',
			material: ['Sessel', ' ', 'Augen'],
			abends: false
		};
		const id = spielSpeichern(daten)!;
		expect(demo.spiele[0]).toMatchObject({
			id,
			titel: 'Zublinzeln',
			alterVon: 6,
			alterBis: 10,
			dauer: 15,
			material: ['Sessel', 'Augen']
		});
		expect(demo.spiele[0]).not.toHaveProperty('abends');
		expect(spielSpeichern({ ...daten, ablauf: ' ' })).toBeNull();
		spielSpeichern({ ...daten, titel: 'Zwinkern', motiv: 'sessel' }, id);
		expect(demo.spiele[0]).toMatchObject({ titel: 'Zwinkern', motiv: 'sessel' });
		const zurueck = spielLoeschen(id)!;
		expect(demo.spiele.some((x) => x.id === id)).toBe(false);
		zurueck();
		expect(demo.spiele[0].id).toBe(id);
		demo.rolle = 'eltern';
		expect(spielLoeschen(id)).toBeNull();
	});

	it('Spielesammlung: Varianten werden gesäubert, leere fallen weg', () => {
		const daten = {
			titel: 'Testspiel',
			kurz: '',
			ablauf: 'Alle laufen.',
			alterVon: 6,
			alterBis: 10,
			dauer: 10,
			ort: 'beides' as const,
			gruppe: '',
			material: [],
			varianten: [' Mit Ball ', '', '  ']
		};
		const id = spielSpeichern(daten)!;
		expect(demo.spiele[0].varianten).toEqual(['Mit Ball']);
		spielSpeichern({ ...daten, varianten: ['', ' '] }, id);
		expect(demo.spiele[0]).not.toHaveProperty('varianten');
	});

	it('Galerie: Leitung legt Alben an, Familien nicht', () => {
		const daten = { titel: 'Badetag', tag: '2026-08-01', sichtbarkeit: 'jungschar' } as const;
		const umkehr = albumSpeichern(daten)!;
		expect(demo.alben[0]).toMatchObject({ titel: 'Badetag', datum: '1. August 2026', anzahl: 0 });
		umkehr();
		expect(demo.alben).toHaveLength(3);
		demo.rolle = 'eltern';
		expect(albumSpeichern(daten)).toBeNull();
	});

	it('Galerie: Leitung ändert Alben und löscht sie, mit Rückgängig (User 30.11.)', () => {
		const album = (id: string) => demo.alben.find((a) => a.id === id)!;
		const daten = {
			titel: '  Lager am See ',
			tag: '2026-07-12',
			sichtbarkeit: 'jungschar'
		} as const;
		const umkehr = albumSpeichern({ ...daten, bild: 'baden' }, 'lager-2026')!;
		// Derselbe Tag: „Juli 2026“ bleibt stehen.
		expect(album('lager-2026')).toMatchObject({ titel: 'Lager am See', datum: 'Juli 2026' });
		umkehr();
		expect(album('lager-2026')).toMatchObject({
			titel: 'Lager 2026',
			sichtbarkeit: 'teilnehmende'
		});
		expect(album('lager-2026').bild).toBeUndefined();
		albumSpeichern({ ...daten, tag: '2026-07-14' }, 'lager-2026');
		expect(album('lager-2026').datum).toBe('14. Juli 2026');
		expect(albumSpeichern({ ...daten, titel: '   ' }, 'start')).toBeNull();
		const zurueck = albumLoeschen('start')!;
		expect(demo.alben.some((a) => a.id === 'start')).toBe(false);
		zurueck();
		expect(demo.alben.map((a) => a.id)).toContain('start');
	});

	it('Abzeichen-Katalog: Familien dürfen ihn nicht ändern', () => {
		demo.rolle = 'eltern';
		expect(abzeichenArtSpeichern({ titel: 'X', wofuer: '', motiv: 'rallye' })).toBeNull();
		expect(abzeichenArtLoeschen('rallye')).toBeNull();
		expect(demo.abzeichenKatalog.find((a) => a.id === 'rallye')?.geloescht).toBeUndefined();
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

	it('löst Sondergruppen im Schnappschuss über ihren Namen auf, nicht die rohe ID (Extra C)', () => {
		// Jonas ist in „fuechse“ (echte Verwaltungsgruppe) und „minis“ (Sondergruppe).
		notfallkarteOeffnen('k-jonas');
		expect(demo.protokoll[0]).toMatchObject({
			gruppeIds: ['fuechse', 'minis'],
			gruppenNamen: ['Füchse', 'Minis']
		});
	});

	it('protokolliert vergebene und entfernte Abzeichen je Kind', () => {
		abzeichenVergeben('rallye', ['k-lena', 'k-clara'], '2026-09-26');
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
		demo.ichId = 'p-sarah';
		vertretungBestaetigen('v-start-wartet');
		demo.zeitraeume = [];
		demoZuruecksetzen();
		expect(demo.rolle).toBe('eltern');
		expect(vertretung('v-start-wartet')?.bestaetigt).toBe(false);
		// P9f1: dazu ggf. Elias' Einspringen relativ zum Datum (`startEingesprungen`).
		expect(demo.vertretungen).toHaveLength(2 + startEingesprungen(lokalIso(demoJetzt())).length);
		expect(demo.zeitraeume).toHaveLength(1);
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
		demo.rolle = 'leitung';
		const vorher = kopie();
		const umkehr = fundAustragen('fs-2')!;
		// Archiv (28.11.): ohne Bild im Archiv, Protokoll-Eintrag bleibt auch nach Rückgängig.
		expect(demo.fundErledigt.map((f) => f.stueck.id)).toEqual(['fs-2']);
		expect(demo.fundErledigt[0].stueck).not.toHaveProperty('bild');
		expect(demo.protokoll.at(-1)?.aktion).toBe('fundstueck-ausgetragen');
		umkehr();
		const { protokoll: _p, ...ohne } = kopie();
		const { protokoll: _q, ...vorherOhne } = vorher;
		void _p;
		void _q;
		expect(ohne).toEqual(vorherOhne);
	});
	it('„Das gehört uns“ lässt sich zurücknehmen', () => umkehrbar(() => fundMelden('fs-1')));
	it('Vertretung bestätigen lässt sich zurücknehmen', () => {
		demo.rolle = 'leitung';
		demo.ichId = 'p-sarah';
		umkehrbar(() => vertretungBestaetigen('v-start-wartet'));
	});
	it('Galerie-Sichtbarkeit lässt sich zurückstellen', () => {
		demo.rolle = 'leitung';
		umkehrbar(() => albumSichtbarkeit(demo.alben[0].id, 'oeffentlich'));
	});
	// Familie Berger verwaltet Jonas (P0: nur eigene Minis).
	it('„Ich kann nicht“ lässt sich zurücknehmen', () => {
		const { w, g } = jonasDienst();
		umkehrbar(() => kannNichtMelden(w.id, g.id, 'k-jonas'));
	});
	it('„Ich kann übernehmen“ lässt sich zurückziehen', () =>
		umkehrbar(() => vertretungUebernehmen('v-start-offen', 'k-jonas')));

	it('gibt null zurück, wenn sich nichts ändert', () => {
		expect(fundAustragen('gibt-es-nicht')).toBeNull();
		const { w, g } = jonasDienst();
		kannNichtMelden(w.id, g.id, 'k-jonas');
		expect(kannNichtMelden(w.id, g.id, 'k-jonas')).toBeNull(); // schon gemeldet
		expect(vertretungUebernehmen('v-start-wartet', 'k-jonas')).toBeNull(); // schon vergeben
	});

	it('benannte Gegenstücke heben die Aktion auf', () => {
		const vorher = kopie();
		const { w, g } = jonasDienst();
		kannNichtMelden(w.id, g.id, 'k-jonas');
		const meldung = demo.vertretungen.find((v) => v.von === 'k-jonas')!;
		meldungZurueckziehen(meldung.id);
		fundMelden('fs-1');
		fundMeldungZurueckziehen('fs-1');
		vertretungUebernehmen('v-start-offen', 'k-jonas');
		uebernahmeZurueckziehen('v-start-offen');
		expect(kopie()).toEqual(vorher);
	});

	it('Anwesenheit umschalten ist ihre eigene Umkehr', () => {
		demo.rolle = 'leitung';
		demo.ichId = 'p-theresa'; // Verwaltung: der erste Eintrag ist eine Stunde der Wichtel.
		const termin = Object.keys(demo.anwesenheit)[0];
		const vorher = JSON.parse(JSON.stringify(demo.anwesenheit));
		anwesenheitUmschalten(termin, 'k-lena', '2026-10-20');
		expect(JSON.parse(JSON.stringify(demo.anwesenheit))).not.toEqual(vorher);
		anwesenheitUmschalten(termin, 'k-lena', '2026-10-20');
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
		)!;
		terminAbsagen(id);
		anwesenheitUmschalten(id, 'k-lena', '2026-10-20');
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
			'k-elias',
			'k-familie-hofer',
			'k-familie-eder',
			// Paket 5b Task 4: Eltern von Paul und Hannah.
			'k-familie-wagner',
			'k-familie-leitner',
			// Paket 5c: Eltern von Ben, Emma, Felix, Ida und Nora.
			'k-familie-huber',
			'k-familie-pichler',
			'k-familie-moser',
			'k-familie-gruber',
			'k-familie-lang',
			// P9a: Eltern der neuen Minis (Familie Kofler mit zwei Minis).
			'k-familie-kofler',
			'k-familie-ebner',
			'k-familie-holzer',
			'k-familie-wallner',
			'k-familie-haas',
			'k-familie-auer',
			'k-familie-riedl',
			'k-familie-seidl',
			'k-familie-wimmer',
			'k-familie-lechner',
			'k-familie-strasser',
			'k-familie-brandl'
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

	it('merkt sich gelesene Infos nur einmal, je Benutzerkonto (Rework P5)', () => {
		expect(gelesenInfos()).toEqual([]);
		infoGelesen('i-1');
		infoGelesen('i-1');
		expect(gelesenInfos()).toEqual(['i-1']);
		expect(demo.gelesenJe['k-familie-berger']).toEqual(['info:i-1']);
		expect(infoIstGelesen('i-1')).toBe(true);
	});

	it('Kontowechsel: Gelesen von Familie Berger gilt bei Sophie nicht (Audit R3)', () => {
		infoGelesen('i-1');
		demo.hauptrolle = 'jugend';
		demo.rolle = 'jugend';
		demo.kontoId = 'k-sophie';
		expect(meineKennung()).toBe('k-sophie');
		expect(infoIstGelesen('i-1')).toBe(false);
		expect(gelesenInfos()).toEqual([]);
		demo.hauptrolle = 'eltern';
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		expect(infoIstGelesen('i-1')).toBe(true);
	});

	it('Leitung zugleich Elternteil: ein Gelesen-Stand für Leitungs- und Familienbereich', () => {
		demo.hauptrolle = 'leitung';
		demo.ichId = 'p-katrin';
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-huber';
		expect(meineKennung()).toBe('p-katrin');
		infoGelesen('i-1');
		demo.rolle = 'leitung';
		expect(infoIstGelesen('i-1')).toBe(true);
	});

	it('startet mit vorbereiteten Meldungen und leerem Gelesen-Stand', () => {
		expect(demo.gelesenJe).toEqual({});
		expect(demo.meldungen.length).toBeGreaterThan(0);
		expect('gelesen' in demo).toBe(false);
	});
});

describe('Demo-Zustand: Anwesenheit', () => {
	// Nur die Leitung hakt ab (Katrin, GL Füchse).
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
	});

	it('„Alle da“ hakt alle ab und lässt sich zurücknehmen', () => {
		anwesenheitUmschalten('f-1009', 'k-lena', '2026-10-20');
		const vorher = JSON.parse(JSON.stringify(demo.anwesenheit));
		const umkehr = alleAnwesend('f-1009', ['k-lena', 'k-ben', 'k-anna'], '2026-10-20');
		expect(new Set(demo.anwesenheit['f-1009'])).toEqual(new Set(['k-lena', 'k-ben', 'k-anna']));
		umkehr!();
		expect(JSON.parse(JSON.stringify(demo.anwesenheit))).toEqual(vorher);
	});

	it('„Alle da“ ändert nichts, wenn schon alle da sind', () => {
		alleAnwesend('f-1009', ['k-lena'], '2026-10-20');
		expect(alleAnwesend('f-1009', ['k-lena'], '2026-10-20')).toBeNull();
	});

	it('Umkehr entfernt einen vorher leeren Eintrag wieder ganz', () => {
		const umkehr = alleAnwesend('f-1016', ['k-lena'], '2026-10-20');
		umkehr!();
		expect('f-1016' in demo.anwesenheit).toBe(false);
	});

	it('„Alle abwählen“ nimmt nur die genannten Kinder heraus und lässt sich zurücknehmen', () => {
		alleAnwesend('f-1009', ['k-lena', 'k-ben', 'k-anna'], '2026-10-20');
		const vorher = [...demo.anwesenheit['f-1009']];
		const umkehr = alleAbwesend('f-1009', ['k-lena', 'k-ben'], '2026-10-20');
		expect(demo.anwesenheit['f-1009']).toEqual(['k-anna']);
		umkehr!();
		expect(demo.anwesenheit['f-1009']).toEqual(vorher);
	});

	it('„Alle abwählen“ ändert nichts, wenn niemand da ist; der Termin bleibt eingetragen', () => {
		expect(alleAbwesend('f-1016', ['k-lena'], '2026-10-20')).toBeNull();
		alleAnwesend('f-1016', ['k-lena'], '2026-10-20');
		alleAbwesend('f-1016', ['k-lena'], '2026-10-20');
		expect(demo.anwesenheit['f-1016']).toEqual([]);
	});

	it('„Alle abwählen“ geht nicht ohne Recht „Anwesenheit“ (eingeschränkte GL)', () => {
		alleAnwesend('f-1009', ['k-lena'], '2026-10-20');
		demo.personen.find((p) => p.id === demo.ichId)!.eingeschraenkt = ['anwesenheit'];
		expect(alleAbwesend('f-1009', ['k-lena'], '2026-10-20')).toBeNull();
		expect(demo.anwesenheit['f-1009']).toContain('k-lena');
	});

	it('„Alle abwählen“ geht nur für die Leitung', () => {
		alleAnwesend('f-1009', ['k-lena'], '2026-10-20');
		demo.rolle = 'eltern';
		expect(alleAbwesend('f-1009', ['k-lena'], '2026-10-20')).toBeNull();
		expect(demo.anwesenheit['f-1009']).toContain('k-lena');
	});
});

describe('Stammblatt: Aktionen der Leitung', () => {
	// Aktionen der Leitung: protokolliert wird die Leitungsperson, nicht das Familienkonto.
	// Als Michael (zweite GL der Füchse): Ben ist Katrins eigenes Kind, an ihm
	// macht Katrin keine GL-Vorschläge (GL zugleich Elternteil, eigener Block unten).
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-michael';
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
			vonId: 'p-michael',
			vonName: 'Michael',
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
		expect(hinweisSetzen('k-ben', '  mag nicht vorne sitzen  ', '2026-10-20')).toBe(true);
		expect(kind('k-ben').hinweisLeitung).toBe('mag nicht vorne sitzen');
		expect(hinweisSetzen('k-ben', 'x'.repeat(201), '2026-10-20')).toBe(false);
		expect(kind('k-ben').hinweisLeitung).toBe('mag nicht vorne sitzen');
		expect(hinweisSetzen('k-ben', '   ', '2026-10-20')).toBe(true);
		expect(kind('k-ben').hinweisLeitung).toBeUndefined();
		expect(demo.protokoll.filter((e) => e.aktion === 'hinweis-geaendert')).toHaveLength(2);
	});

	it('gleicher Hinweis wird nicht erneut protokolliert', () => {
		hinweisSetzen('k-ben', 'a', '2026-10-20');
		hinweisSetzen('k-ben', 'a', '2026-10-20');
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

describe('GL zugleich Elternteil: kein GL-Vorschlag am eigenen Kind', () => {
	const ALLERGIE = { bereich: 'allergie', allergen: 'F', hinzufuegen: true } as const;
	const RAD = { bereich: 'erlaubnis', erlaubnis: 'rad', wert: false } as const;
	/** Zustand, der sich bei einer abgelehnten Aktion nicht ändern darf. */
	const stand = () => JSON.stringify({ k: demo.kinder, pr: demo.protokoll.length });

	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.hauptrolle = 'leitung';
		demo.ichId = 'p-katrin';
	});

	it('Katrin an Ben (Leitungsbereich): false, ohne Änderung, ohne Protokoll', () => {
		const vorher = stand();
		expect(vorschlagMachen('k-ben', ALLERGIE, '2026-10-18')).toBe(false);
		expect(vorschlagMachen('k-ben', RAD, '2026-10-18')).toBe(false);
		expect(stand()).toBe(vorher);
	});

	it('Katrin an Lena bleibt möglich', () => {
		expect(vorschlagMachen('k-lena', ALLERGIE, '2026-10-18')).toBe(true);
	});

	it('Theresa (nicht Elternteil von Ben) an Ben: möglich', () => {
		demo.ichId = 'p-theresa';
		expect(vorschlagMachen('k-ben', ALLERGIE, '2026-10-18')).toBe(true);
	});

	it('ohne wirkende Leitungsrolle (Eltern) gibt es nie einen GL-Vorschlag', () => {
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		const vorher = stand();
		expect(vorschlagMachen('k-lena', ALLERGIE, '2026-10-18')).toBe(false);
		expect(stand()).toBe(vorher);
	});
});

describe('Leitungsalltag: falsche Rolle → ohne Änderung, ohne Protokoll (Review M2)', () => {
	/** Zustand, der sich bei einer abgelehnten Aktion nicht ändern darf. */
	const stand = () =>
		JSON.stringify({
			a: demo.abzeichen,
			w: demo.anwesenheit,
			k: demo.kinder,
			pr: demo.protokoll.length
		});

	// Katrin im Familienbereich (wirkt als Elternteil) und Familie Berger.
	for (const [name, setzen] of [
		[
			'Katrin als Elternteil',
			() => {
				demo.hauptrolle = 'leitung';
				demo.rolle = 'eltern';
				demo.ichId = 'p-katrin';
				demo.kontoId = 'k-familie-huber';
			}
		],
		[
			'Familie Berger',
			() => {
				demo.rolle = 'eltern';
				demo.kontoId = 'k-familie-berger';
			}
		],
		[
			'Sophie (Jugend)',
			() => {
				demo.hauptrolle = 'jugend';
				demo.rolle = 'jugend';
				demo.kontoId = 'k-sophie';
			}
		]
	] as const) {
		describe(name, () => {
			beforeEach(() => {
				demoZuruecksetzen();
				setzen();
			});

			it('abzeichenVergeben', () => {
				const vorher = stand();
				expect(abzeichenVergeben('martinsfest', ['k-ben', 'k-lena'], '2026-10-20')).toBe(0);
				expect(stand()).toBe(vorher);
			});

			it('anwesenheitUmschalten und alleAnwesend', () => {
				const vorher = stand();
				anwesenheitUmschalten('f-1016', 'k-ben', '2026-10-20');
				expect(alleAnwesend('f-1016', ['k-ben', 'k-lena'], '2026-10-20')).toBeNull();
				expect(stand()).toBe(vorher);
			});

			it('hinweisSetzen', () => {
				const vorher = stand();
				expect(hinweisSetzen('k-ben', 'Ein Hinweis', '2026-10-20')).toBe(false);
				expect(stand()).toBe(vorher);
			});
		});
	}
});

describe('Demo-Zustand: neue Einträge', () => {
	beforeEach(() => demoZuruecksetzen());

	it('Anwesenheit für eine noch leere Stunde wird gespeichert', () => {
		demo.rolle = 'leitung';
		anwesenheitUmschalten('f-1016', 'k-lena', '2026-10-20');
		expect(demo.anwesenheit['f-1016']).toEqual(['k-lena']);
		anwesenheitUmschalten('f-1016', 'k-ben', '2026-10-20');
		expect(demo.anwesenheit['f-1016']).toEqual(['k-lena', 'k-ben']);
	});

	it('Abzeichen für ein Kind ohne Abzeichen wird gespeichert', () => {
		demo.rolle = 'leitung';
		demo.ichId = 'p-theresa'; // Verwaltung: Felix ist kein Kind der Füchse.
		expect(abzeichenVergeben('lager-1', ['k-felix'], '2026-10-18')).toBe(1);
		expect(demo.abzeichen['k-felix']).toEqual([
			{ id: 'lager-1', datum: '2026-10-18', von: 'p-theresa' }
		]);
		// Das Protokoll nennt das Abzeichen beim Namen (Schnappschuss, 11.12.).
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'abzeichen-vergeben',
			abzeichenName: 'Lager'
		});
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

	it('Fix L1 (Block-Review): einladungErneuern gibt null für ein volljähriges Mitglied, das selbst entscheidet', () => {
		const sophie = demo.kinder.find((k) => k.id === 'k-sophie')!;
		sophie.geburtsdatum = '2000-01-01'; // testweise volljährig (mitgliedEntscheidetSelbst)
		expect(einladungErneuern('k-sophie', '2026-10-18')).toBeNull();
		expect(demo.einladungen).toEqual([]);
		expect(demo.protokoll).toEqual([]);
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
			status: 'aktiv',
			// Extra B: die Eltern, die über den Gruppen-Code angemeldet haben, bleiben verbunden.
			eltern: ['k-familie-hofer']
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
		expect(ausGruppeNehmen('k-lena', 'fuechse', '2026-10-18')).toBe(true);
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
		demo.ichId = 'p-sarah'; // GL der Wichtel (Extra-Welle: nur die eigene Gruppe)
		wechselVorschlagen('k-jakob', 'wichtel', 'fuechse', '2026-10-17');
		expect(ausGruppeNehmen('k-ida', 'wichtel', '2026-10-18')).toBe(true);
		expect(demo.wechsel.map((w) => w.kindId)).toEqual(['k-jakob']);
	});

	it('Kind nicht in der Gruppe ergibt false, ändert nichts', () => {
		expect(ausGruppeNehmen('k-lena', 'wichtel', '2026-10-18')).toBe(false);
		expect(demo.kinder.find((k) => k.id === 'k-lena')!.gruppen).toEqual(['fuechse']);
	});

	it('meldet ein Kind als nicht mehr dabei: gesperrt, Löschanfrage, offene Wechsel verschwinden', () => {
		demo.ichId = 'p-sarah'; // GL der Wichtel (Extra-Welle: nur die eigene Gruppe)
		expect(nichtMehrDabei('k-ida', 'wichtel', '2026-10-18')).toBe(true);
		const ida = demo.kinder.find((k) => k.id === 'k-ida')!;
		expect(ida.status).toBe('gesperrt');
		expect(ida.gruppen).toEqual([]);
		expect(demo.wechsel).toEqual([]);
		// Dazu kommt die Start-Löschanfrage von Max (Paket 5a, Task 2).
		expect(demo.loeschanfragen).toHaveLength(2);
		expect(demo.loeschanfragen.find((l) => l.kindId === 'k-ida')).toEqual({
			id: expect.any(String),
			kindId: 'k-ida',
			grund: 'nicht-mehr-dabei',
			vonId: 'p-sarah',
			vonName: 'Sarah',
			datum: '2026-10-18'
		});
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'nicht-mehr-dabei',
			kindId: 'k-ida',
			gruppeId: 'wichtel'
		});
	});

	it('entfernt dabei auch die offene (noch nicht eingelöste) Einladung des Kindes', () => {
		demo.ichId = 'p-sarah'; // GL der Wichtel (Extra-Welle: nur die eigene Gruppe)
		einladungErneuern('k-ida', '2026-10-18');
		expect(demo.einladungen.some((e) => e.kindId === 'k-ida')).toBe(true);
		expect(nichtMehrDabei('k-ida', 'wichtel', '2026-10-18')).toBe(true);
		expect(demo.einladungen.some((e) => e.kindId === 'k-ida')).toBe(false);
	});

	it('lässt eine bereits eingelöste Einladung des Kindes unberührt', () => {
		demo.ichId = 'p-sarah'; // GL der Wichtel (Extra-Welle: nur die eigene Gruppe)
		einladungErneuern('k-ida', '2026-10-18');
		const idaEinladung = demo.einladungen.find((e) => e.kindId === 'k-ida')!;
		idaEinladung.eingeloest = true;
		expect(nichtMehrDabei('k-ida', 'wichtel', '2026-10-18')).toBe(true);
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
		expect(nichtMehrDabei('k-lena', 'fuechse', '2026-10-18')).toBe(true);
		// Dazu kommt die Start-Löschanfrage von Max (Paket 5a, Task 2), unverändert.
		expect(demo.loeschanfragen).toHaveLength(2);
		expect(demo.loeschanfragen.some((l) => l.id === 'l-vorher')).toBe(true);
	});

	it('unbekanntes Kind ergibt false', () => {
		expect(nichtMehrDabei('gibt-es-nicht', 'fuechse', '2026-10-18')).toBe(false);
	});

	it('schon gesperrt mit offener Löschanfrage: false, kein zweites Protokoll', () => {
		expect(nichtMehrDabei('k-lena', 'fuechse', '2026-10-18')).toBe(true);
		const vorher = demo.protokoll.length;
		expect(nichtMehrDabei('k-lena', 'fuechse', '2026-10-19')).toBe(false);
		// Dazu kommt die Start-Löschanfrage von Max (Paket 5a, Task 2).
		expect(demo.loeschanfragen).toHaveLength(2);
		expect(demo.protokoll).toHaveLength(vorher);
	});

	/*
	 * Extra A (Produktentscheidung 18.10.): ein Kind in mehreren Gruppen
	 * (Sondergruppen wie `minis` zählen mit) verliert nur die gemeldete
	 * Gruppe, ohne gesperrt zu werden, solange eine andere Gruppe bleibt.
	 */
	it('Kind in mehreren Gruppen: verliert nur die gemeldete Gruppe, bleibt aktiv ohne Löschanfrage', () => {
		const jonas = demo.kinder.find((k) => k.id === 'k-jonas')!;
		expect(jonas.gruppen).toEqual(['fuechse', 'minis']);
		expect(nichtMehrDabei('k-jonas', 'fuechse', '2026-10-18')).toBe(true);
		expect(jonas.gruppen).toEqual(['minis']);
		expect(jonas.status).toBe('aktiv');
		expect(demo.loeschanfragen.some((l) => l.kindId === 'k-jonas')).toBe(false);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'nicht-mehr-dabei',
			kindId: 'k-jonas',
			gruppeId: 'fuechse'
		});
	});

	it('Kind in mehreren Gruppen: verliert die letzte Gruppe und wird danach gesperrt', () => {
		const jonas = demo.kinder.find((k) => k.id === 'k-jonas')!;
		expect(nichtMehrDabei('k-jonas', 'fuechse', '2026-10-18')).toBe(true);
		// Die Minis leitet keine GL: das meldet die Verwaltung (Extra-Welle).
		demo.ichId = 'p-theresa';
		expect(nichtMehrDabei('k-jonas', 'minis', '2026-10-18')).toBe(true);
		expect(jonas.gruppen).toEqual([]);
		expect(jonas.status).toBe('gesperrt');
		// Dazu kommt die Start-Löschanfrage von Max (Paket 5a, Task 2).
		expect(demo.loeschanfragen).toHaveLength(2);
	});

	it('Kind nicht in der gemeldeten Gruppe, aber noch in einer anderen: false, ändert nichts', () => {
		const jonas = demo.kinder.find((k) => k.id === 'k-jonas')!;
		expect(nichtMehrDabei('k-jonas', 'wichtel', '2026-10-18')).toBe(false);
		expect(jonas.gruppen).toEqual(['fuechse', 'minis']);
		expect(jonas.status).toBe('aktiv');
		expect(demo.protokoll).toEqual([]);
	});

	it('Kind ohne Gruppe (Nicht zugeordnet): sperrt trotzdem direkt', () => {
		const jakob = demo.kinder.find((k) => k.id === 'k-jakob')!;
		jakob.gruppen = [];
		demo.ichId = 'p-theresa'; // „Nicht zugeordnet“ sieht nur die Verwaltung (Extra-Welle)
		expect(nichtMehrDabei('k-jakob', '', '2026-10-18')).toBe(true);
		expect(jakob.status).toBe('gesperrt');
		// Dazu kommt die Start-Löschanfrage von Max (Paket 5a, Task 2).
		expect(demo.loeschanfragen).toHaveLength(2);
	});
});

describe('Gruppe verwalten (Follow-up A, Paket 3 Task 4): Kind einer Gruppe zuordnen', () => {
	// Aktionen der Leitung: protokolliert wird die Leitungsperson, nicht das Familienkonto.
	// Zuordnen darf nur die Verwaltung (Extra-Welle nach dem Gesamt-Review).
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-theresa';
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
		expect(eintrag).toMatchObject({
			aktion: 'gruppe-bearbeitet',
			gruppeId: 'adler',
			// `gruppeBearbeiten` protokolliert NACH der Umbenennung: der
			// Schnappschuss zeigt den neuen Namen, `gruppeNameVorher` den alten.
			gruppeName: 'Falken',
			gruppeNameVorher: 'Adler'
		});
		// Nie der Inhalt: ein reiner Gruppen-Eintrag ohne Kind hat keinen Namen/Kind-Schnappschuss,
		// nur die Gruppennamen (Paket 6, Fix-Runde 1; alter Name seit 11.12.).
		expect(Object.keys(eintrag).sort()).toEqual(
			[
				'aktion',
				'gruppeId',
				'gruppeName',
				'gruppeNameVorher',
				'id',
				'wer',
				'werName',
				'zeit'
			].sort()
		);
	});

	it('ohne neuen Namen kein alter Name im Protokoll', () => {
		expect(gruppeBearbeiten('adler', { name: 'Adler', alterVon: 10, alterBis: 14 })).toBe(true);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'gruppe-bearbeitet',
			gruppeName: 'Adler'
		});
		expect(demo.protokoll.at(-1)!.gruppeNameVorher).toBeUndefined();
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

describe('Paket 4 „Mein Kind“: Eltern/Jugendliche bearbeiten ihr Kind', () => {
	// Aktionen von Eltern/Jugendlichen: protokolliert wird das Konto, nicht die Leitungsperson.
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
	});

	it('ändert Rufname und T-Shirt-Größe', () => {
		expect(kindBearbeiten('k-lena', { rufname: 'Lenchen', tshirt: '146' }, '2026-10-18')).toBe(
			true
		);
		const lena = demo.kinder.find((k) => k.id === 'k-lena')!;
		expect(lena.rufname).toBe('Lenchen');
		expect(lena.tshirt).toBe('146');
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'kind-bearbeitet',
			kindId: 'k-lena',
			wer: 'k-familie-berger',
			werName: 'Familie Berger'
		});
	});

	it('ändert die Notfallkarte nur mit gültiger Einwilligung in Gesundheitsdaten', () => {
		// Jonas: nur Datenschutz bestätigt, keine Einwilligung in Gesundheitsdaten.
		expect(
			kindBearbeiten('k-jonas', { notfall: { kontakte: [], allergene: [] } }, '2026-10-18')
		).toBe(false);
		// Lena: vollständige Einwilligung.
		expect(
			kindBearbeiten(
				'k-lena',
				{
					notfall: {
						kontakte: [{ name: 'Mama Berger', beziehung: 'Mama', telefon: '0000 111' }],
						allergene: []
					}
				},
				'2026-10-18'
			)
		).toBe(true);
	});

	it('höchstens 2 Notfallkontakte', () => {
		const drei = [
			{ name: 'A', beziehung: 'Mama', telefon: '1' },
			{ name: 'B', beziehung: 'Papa', telefon: '2' },
			{ name: 'C', beziehung: 'Oma', telefon: '3' }
		];
		expect(
			kindBearbeiten('k-lena', { notfall: { kontakte: drei, allergene: [] } }, '2026-10-18')
		).toBe(false);
	});

	it('Name und Telefon der Abholperson dürfen nicht leer sein', () => {
		expect(
			kindBearbeiten(
				'k-lena',
				{ abholung: [{ name: '', beziehung: 'Mama', telefon: '123' }] },
				'2026-10-18'
			)
		).toBe(false);
		expect(
			kindBearbeiten(
				'k-lena',
				{ abholung: [{ name: 'Mama', beziehung: 'Mama', telefon: '' }] },
				'2026-10-18'
			)
		).toBe(false);
	});

	it('keine Änderung ergibt false, ohne Protokoll', () => {
		const lena = demo.kinder.find((k) => k.id === 'k-lena')!;
		expect(kindBearbeiten('k-lena', { tshirt: lena.tshirt }, '2026-10-18')).toBe(false);
		expect(demo.protokoll).toEqual([]);
	});

	it('fremdes Kind ergibt false', () => {
		expect(kindBearbeiten('k-ida', { rufname: 'Test' }, '2026-10-18')).toBe(false);
	});

	it('unbekanntes Kind ergibt false', () => {
		expect(kindBearbeiten('gibt-es-nicht', { rufname: 'Test' }, '2026-10-18')).toBe(false);
	});

	it('das Kind selbst mit eigenem Konto darf sich selbst bearbeiten', () => {
		demo.rolle = 'jugend';
		demo.kontoId = 'k-sophie';
		expect(kindBearbeiten('k-sophie', { tshirt: 'M' }, '2026-10-18')).toBe(true);
	});

	it('Eltern dürfen nicht mehr bearbeiten, wenn sie nur Zustimmungsanfragen sehen (Spez. §4.3)', () => {
		demo.rolle = 'jugend';
		demo.kontoId = 'k-sophie';
		// Sophie stellt um: Ihre Eltern sehen nur noch Zustimmungsanfragen.
		demo.kinder.find((k) => k.id === 'k-sophie')!.sichtbarFuerEltern = 'zustimmungen';
		// Familie Mayr (Sophies Eltern) darf jetzt nicht mehr bearbeiten.
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-mayr';
		expect(kindBearbeiten('k-sophie', { tshirt: 'M' }, '2026-10-18')).toBe(false);
		// Sophie selbst darf weiterhin.
		demo.rolle = 'jugend';
		demo.kontoId = 'k-sophie';
		expect(kindBearbeiten('k-sophie', { tshirt: 'M' }, '2026-10-18')).toBe(true);
	});

	it('Eltern dürfen Erlaubnisse auch bei „nur Zustimmungen“ ändern (Controller-Entscheidung c)', () => {
		const sophie = demo.kinder.find((k) => k.id === 'k-sophie')!;
		sophie.sichtbarFuerEltern = 'zustimmungen';
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-mayr';
		expect(kindBearbeiten('k-sophie', { erlaubnisse: { rad: false } }, '2026-10-18')).toBe(true);
		expect(sophie.erlaubnisse.rad).toBe(false);
	});

	it('Die/der 14–17-Jährige selbst darf Erlaubnisse nicht über kindBearbeiten ändern (Controller-Entscheidung c)', () => {
		demo.rolle = 'jugend';
		demo.kontoId = 'k-sophie';
		expect(kindBearbeiten('k-sophie', { erlaubnisse: { rad: false } }, '2026-10-18')).toBe(false);
		// Stammdaten/Abholung/Notfallkarte bleiben ihr erlaubt.
		expect(kindBearbeiten('k-sophie', { tshirt: 'M' }, '2026-10-18')).toBe(true);
	});

	it('ab 18 entscheidet nur noch das Mitglied selbst über kindBearbeiten, auch mit verbundenen Eltern (Controller-Entscheidung b)', () => {
		const sophie = demo.kinder.find((k) => k.id === 'k-sophie')!;
		sophie.geburtsdatum = '2007-04-02'; // 19 am Stichtag, Eltern bleiben in kind.eltern.
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-mayr';
		expect(kindBearbeiten('k-sophie', { tshirt: 'M' }, '2026-10-18')).toBe(false);
		expect(kindBearbeiten('k-sophie', { erlaubnisse: { rad: false } }, '2026-10-18')).toBe(false);
		demo.rolle = 'jugend';
		demo.kontoId = 'k-sophie';
		expect(kindBearbeiten('k-sophie', { tshirt: 'M' }, '2026-10-18')).toBe(true);
		expect(kindBearbeiten('k-sophie', { erlaubnisse: { rad: false } }, '2026-10-18')).toBe(true);
	});

	it('geburtsdatum: Format JJJJ-MM-TT, nicht leer, nicht nach dem Stichtag', () => {
		expect(kindBearbeiten('k-lena', { geburtsdatum: '' }, '2026-10-18')).toBe(false);
		expect(kindBearbeiten('k-lena', { geburtsdatum: '18.10.2016' }, '2026-10-18')).toBe(false);
		expect(kindBearbeiten('k-lena', { geburtsdatum: '2026-10-19' }, '2026-10-18')).toBe(false);
		expect(kindBearbeiten('k-lena', { geburtsdatum: '2026-10-18' }, '2026-10-18')).toBe(true);
		expect(demo.kinder.find((k) => k.id === 'k-lena')!.geburtsdatum).toBe('2026-10-18');
	});

	it('vorgemerkter Fix: die eigene Eingabe der Notfallkarte verwirft einen offenen Allergie-Vorschlag', () => {
		// Katrin (GL der Füchse) schlägt Eier als neue Allergie für Lena vor.
		demo.rolle = 'leitung';
		demo.ichId = 'p-katrin';
		expect(
			vorschlagMachen(
				'k-lena',
				{ bereich: 'allergie', allergen: 'C', hinzufuegen: true },
				'2026-10-10'
			)
		).toBe(true);
		const lena = demo.kinder.find((k) => k.id === 'k-lena')!;
		expect(lena.notfall.allergene).toContain('C');
		expect(lena.vorschlaege).toHaveLength(1);

		// Die Eltern speichern die Notfallkarte wieder ohne Eier: ihre Eingabe ersetzt den Vorschlag.
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		const notfallOhneEier = {
			...lena.notfall,
			allergene: lena.notfall.allergene.filter((a) => a !== 'C')
		};
		expect(kindBearbeiten('k-lena', { notfall: notfallOhneEier }, '2026-10-18')).toBe(true);
		expect(lena.vorschlaege).toEqual([]);
		expect(lena.notfall.allergene).not.toContain('C');
	});

	it('vorgemerkter Fix: ein Vorschlag zu einer anderen Erlaubnis bleibt bestehen', () => {
		demo.rolle = 'leitung';
		demo.ichId = 'p-katrin';
		const lena = demo.kinder.find((k) => k.id === 'k-lena')!;
		const radNeu = !lena.erlaubnisse.rad;
		const schwimmenNeu = !lena.erlaubnisse.schwimmen;
		expect(
			vorschlagMachen(
				'k-lena',
				{ bereich: 'erlaubnis', erlaubnis: 'rad', wert: radNeu },
				'2026-10-10'
			)
		).toBe(true);
		expect(
			vorschlagMachen(
				'k-lena',
				{ bereich: 'erlaubnis', erlaubnis: 'schwimmen', wert: schwimmenNeu },
				'2026-10-11'
			)
		).toBe(true);
		expect(lena.vorschlaege.map((v) => v.aenderung)).toEqual([
			{ bereich: 'erlaubnis', erlaubnis: 'rad', wert: radNeu },
			{ bereich: 'erlaubnis', erlaubnis: 'schwimmen', wert: schwimmenNeu }
		]);

		// Die Eltern ändern nur „Rad“ zurück, „Schwimmen“ bleibt unberührt.
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		expect(
			kindBearbeiten(
				'k-lena',
				{ erlaubnisse: { ...lena.erlaubnisse, rad: !lena.erlaubnisse.rad } },
				'2026-10-18'
			)
		).toBe(true);
		expect(lena.vorschlaege).toHaveLength(1);
		expect(lena.vorschlaege[0].aenderung).toEqual({
			bereich: 'erlaubnis',
			erlaubnis: 'schwimmen',
			wert: false
		});
	});
});

describe('Protokoll mit Zielperson (Paket 5a, Task 1)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-theresa';
	});

	it('protokolliert eine Zielperson mit Namens-Schnappschuss', () => {
		protokollieren('gl-ernannt', { zielPersonId: 'p-katrin', gruppeId: 'fuechse' });
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'gl-ernannt',
			wer: 'p-theresa',
			zielPersonId: 'p-katrin',
			zielPersonName: 'Katrin',
			gruppeId: 'fuechse'
		});
	});

	it('ohne zielPersonId bleibt zielPersonName weg', () => {
		protokollieren('gruppe-angelegt', { gruppeId: 'fuechse' });
		expect(demo.protokoll.at(-1)).not.toHaveProperty('zielPersonName');
	});
});

describe('Paket 4 „Mein Kind“: einwilligen und widerrufen', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
	});

	it('einwilligen setzt das Datum und entfernt einen alten Widerruf', () => {
		const jonas = demo.kinder.find((k) => k.id === 'k-jonas')!;
		jonas.einwilligung.gesundheit = {
			am: '2026-09-01',
			widerrufenAm: '2026-09-15',
			wirksamAb: '2026-09-15'
		};
		expect(einwilligen('k-jonas', 'gesundheit', '2026-10-18')).toBe(true);
		expect(jonas.einwilligung.gesundheit).toEqual({ am: '2026-10-18' });
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'einwilligung-erteilt',
			kindId: 'k-jonas'
		});
	});

	it('einwilligen in Datenschutz setzt das Feld direkt', () => {
		expect(einwilligen('k-jonas', 'datenschutz', '2026-10-18')).toBe(true);
		expect(demo.kinder.find((k) => k.id === 'k-jonas')!.einwilligung.datenschutz).toBe(
			'2026-10-18'
		);
	});

	it('einwilligen: unbekanntes oder fremdes Kind ergibt false', () => {
		expect(einwilligen('gibt-es-nicht', 'gesundheit', '2026-10-18')).toBe(false);
		expect(einwilligen('k-ida', 'datenschutz', '2026-10-18')).toBe(false);
	});

	it('Eltern-Einwilligungen (Datenschutz/Gesundheit, nicht nur Fotos) sind Sache der Eltern, nicht des Kindes selbst', () => {
		demo.rolle = 'jugend';
		demo.kontoId = 'k-sophie';
		expect(einwilligen('k-sophie', 'gesundheit', '2026-10-18')).toBe(false);
		expect(einwilligen('k-sophie', 'datenschutz', '2026-10-18')).toBe(false);
	});

	it('Sophie kann die Gesundheitsdaten-Einwilligung ihrer Eltern nicht selbst widerrufen', () => {
		// Familie Mayr (Sophies Eltern) dürfen widerrufen.
		demo.kontoId = 'k-familie-mayr';
		expect(widerrufen('k-sophie', 'gesundheit', '2026-10-18', [])).not.toBe(false);
		// Sophie selbst nicht (egal ob schon widerrufen oder nicht).
		demo.rolle = 'jugend';
		demo.kontoId = 'k-sophie';
		expect(widerrufen('k-sophie', 'gesundheit', '2026-10-19', [])).toBe(false);
	});

	it('widerrufen von Gesundheitsdaten: wirksam am Folgetag der letzten angemeldeten Aktion', () => {
		const ergebnis = widerrufen('k-lena', 'gesundheit', '2026-10-18', termine);
		expect(ergebnis).toEqual({ wirksamAb: '2026-12-13', titel: 'Sternsinger-Probe' });
		const lena = demo.kinder.find((k) => k.id === 'k-lena')!;
		expect(lena.einwilligung.gesundheit).toEqual({
			am: '2026-09-10',
			widerrufenAm: '2026-10-18',
			wirksamAb: '2026-12-13'
		});
	});

	it('Controller-Entscheidung (b): ab 18 entscheidet nur noch das Mitglied selbst, auch mit verbundenen Eltern', () => {
		const sophie = demo.kinder.find((k) => k.id === 'k-sophie')!;
		sophie.geburtsdatum = '2007-04-02'; // 19 am Stichtag, Eltern bleiben in kind.eltern.
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-mayr';
		expect(einwilligen('k-sophie', 'gesundheit', '2026-10-18')).toBe(false);
		expect(fotosSetzen('k-sophie', 'eltern', { zugestimmt: false }, '2026-10-18')).toBeNull();
		demo.rolle = 'jugend';
		demo.kontoId = 'k-sophie';
		expect(einwilligen('k-sophie', 'gesundheit', '2026-10-18')).toBe(true);
	});

	it('widerrufen ohne bestehende Einwilligung ergibt false', () => {
		expect(widerrufen('k-jonas', 'gesundheit', '2026-10-18', termine)).toBe(false);
	});

	it('widerrufen: unbekanntes oder fremdes Kind ergibt false', () => {
		expect(widerrufen('gibt-es-nicht', 'gesundheit', '2026-10-18', [])).toBe(false);
		expect(widerrufen('k-ida', 'gesundheit', '2026-10-18', [])).toBe(false);
	});

	it('schon widerrufene Gesundheitsdaten ändern sich nicht mehr (kein Zurückdrehen von wirksamAb)', () => {
		const erstes = widerrufen('k-lena', 'gesundheit', '2026-10-18', termine);
		const lena = demo.kinder.find((k) => k.id === 'k-lena')!;
		const nachDemErsten = { ...lena.einwilligung.gesundheit };
		// Eine neue, spätere Aktion dürfte den schon wirksamen Widerruf nicht mehr verschieben.
		const spaetereAktion = [
			{
				id: 't-neu',
				start: '2027-01-10T10:00',
				titel: 'Neue Aktion',
				ort: 'x',
				gruppe: 'aktion',
				fuer: ['k-lena']
			}
		];
		expect(widerrufen('k-lena', 'gesundheit', '2026-12-20', spaetereAktion)).toBe(false);
		expect(lena.einwilligung.gesundheit).toEqual(nachDemErsten);
		expect(erstes).toEqual({ wirksamAb: '2026-12-13', titel: 'Sternsinger-Probe' });
	});
});

describe('Paket 4 „Mein Kind“: Vorschläge bestätigen/ablehnen', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
		// Anna hat in den Startdaten kein Elternkonto; für diese Tests gehört
		// sie zur Familie Berger, damit die Eigentums-Prüfung durchgeht.
		demo.kinder.find((k) => k.id === 'k-anna-k')!.eltern.push('k-familie-berger');
	});

	it('bestätigt einen Vorschlag: er verschwindet, der Wert bleibt', () => {
		const anna = demo.kinder.find((k) => k.id === 'k-anna-k')!;
		expect(anna.notfall.allergene).toContain('G');
		expect(vorschlagBestaetigen('k-anna-k', 'v-anna-milch')).toBe(true);
		expect(anna.vorschlaege).toEqual([]);
		expect(anna.notfall.allergene).toContain('G');
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'vorschlag-bestaetigt',
			kindId: 'k-anna-k'
		});
	});

	it('lehnt einen Allergie-Vorschlag ab: vorher === false heißt entfernen', () => {
		const anna = demo.kinder.find((k) => k.id === 'k-anna-k')!;
		expect(vorschlagAblehnen('k-anna-k', 'v-anna-milch')).toBe(true);
		expect(anna.notfall.allergene).not.toContain('G');
		expect(anna.vorschlaege).toEqual([]);
		expect(demo.protokoll.at(-1)).toMatchObject({
			aktion: 'vorschlag-abgelehnt',
			kindId: 'k-anna-k'
		});
	});

	it('lehnt einen Allergie-Vorschlag ab: vorher === true heißt wieder hinzufügen', () => {
		const anna = demo.kinder.find((k) => k.id === 'k-anna-k')!;
		// Simuliert: Die GL hat ein Allergen schon entfernt, der Vorschlag soll es ablehnen.
		anna.notfall.allergene = anna.notfall.allergene.filter((a) => a !== 'G');
		anna.vorschlaege.push({
			id: 'v-anna-wieder',
			aenderung: { bereich: 'allergie', allergen: 'G', hinzufuegen: false },
			vonId: 'p-katrin',
			vonName: 'Katrin',
			datum: '2026-10-17',
			vorher: true
		});
		expect(vorschlagAblehnen('k-anna-k', 'v-anna-wieder')).toBe(true);
		expect(anna.notfall.allergene).toContain('G');
	});

	it('lehnt einen Erlaubnis-Vorschlag ab: setzt vorher zurück, auch undefined', () => {
		const kind = demo.kinder.find((k) => k.id === 'k-lena')!;
		kind.erlaubnisse.rad = true;
		kind.vorschlaege.push({
			id: 'v-test',
			aenderung: { bereich: 'erlaubnis', erlaubnis: 'rad', wert: false },
			vonId: 'p-katrin',
			vonName: 'Katrin',
			datum: '2026-10-17',
			vorher: undefined
		});
		expect(vorschlagAblehnen('k-lena', 'v-test')).toBe(true);
		expect(kind.erlaubnisse.rad).toBeUndefined();
	});

	it('unbekannter Vorschlag bzw. unbekanntes Kind ergibt false', () => {
		expect(vorschlagBestaetigen('k-anna-k', 'gibt-es-nicht')).toBe(false);
		expect(vorschlagAblehnen('gibt-es-nicht', 'v-anna-milch')).toBe(false);
	});

	it('fremdes Kind ergibt false, auch mit gültiger Vorschlag-ID', () => {
		// Ida gehört nicht zur Familie Berger.
		const ida = demo.kinder.find((k) => k.id === 'k-ida')!;
		ida.vorschlaege.push({
			id: 'v-ida-test',
			aenderung: { bereich: 'erlaubnis', erlaubnis: 'rad', wert: true },
			vonId: 'p-katrin',
			vonName: 'Katrin',
			datum: '2026-10-17',
			vorher: undefined
		});
		expect(vorschlagBestaetigen('k-ida', 'v-ida-test')).toBe(false);
		expect(vorschlagAblehnen('k-ida', 'v-ida-test')).toBe(false);
		expect(ida.vorschlaege).toHaveLength(1);
	});
});

describe('Paket 4 „Mein Kind“: Daten bestätigen, Sichtbarkeit, Löschung, Einladen, Codes', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger';
	});

	it('datenBestaetigen setzt bestaetigtAm', () => {
		expect(datenBestaetigen('k-lena', '2026-10-18')).toBe(true);
		expect(demo.kinder.find((k) => k.id === 'k-lena')!.bestaetigtAm).toBe('2026-10-18');
		expect(demo.protokoll.at(-1)).toMatchObject({ aktion: 'daten-bestaetigt', kindId: 'k-lena' });
	});

	it('datenBestaetigen: unbekanntes Kind ergibt false', () => {
		expect(datenBestaetigen('gibt-es-nicht', '2026-10-18')).toBe(false);
	});

	it('sichtbarkeitSetzen: nur das Kind selbst mit eigenem Konto', () => {
		expect(sichtbarkeitSetzen('k-sophie', 'zustimmungen', '2026-10-18')).toBe(false);
		demo.rolle = 'jugend';
		demo.kontoId = 'k-sophie';
		expect(sichtbarkeitSetzen('k-sophie', 'zustimmungen', '2026-10-18')).toBe(true);
		expect(demo.kinder.find((k) => k.id === 'k-sophie')!.sichtbarFuerEltern).toBe('zustimmungen');
	});

	it('sichtbarkeitSetzen: nur 14 bis 17 Jahre (Elias ist 19)', () => {
		demo.rolle = 'jugend';
		demo.kontoId = 'k-elias';
		expect(sichtbarkeitSetzen('k-elias', 'zustimmungen', '2026-10-18')).toBe(false);
		expect(demo.kinder.find((k) => k.id === 'k-elias')!.sichtbarFuerEltern).toBeUndefined();
	});

	it('loeschungBeantragen: fremdes Kind ergibt false', () => {
		expect(loeschungBeantragen('k-ida', '2026-10-18')).toBe(false);
		// Unverändert: nur die Start-Löschanfrage von Max (Paket 5a, Task 2).
		expect(demo.loeschanfragen).toHaveLength(1);
	});

	it('loeschungBeantragen: höchstens eine offene pro Kind', () => {
		expect(loeschungBeantragen('k-lena', '2026-10-18')).toBe(true);
		expect(demo.loeschanfragen.find((l) => l.kindId === 'k-lena')).toMatchObject({
			kindId: 'k-lena',
			grund: 'eltern',
			vonId: 'k-familie-berger',
			vonName: 'Familie Berger'
		});
		expect(loeschungBeantragen('k-lena', '2026-10-19')).toBe(false);
		// Dazu kommt die Start-Löschanfrage von Max (Paket 5a, Task 2).
		expect(demo.loeschanfragen).toHaveLength(2);
	});

	it('loeschungBeantragen: eine neue Anfrage löscht eine frühere Ablehnung (Paket 5a, Task 1)', () => {
		const lena = demo.kinder.find((k) => k.id === 'k-lena')!;
		lena.loeschAblehnung = {
			am: '2026-10-01',
			vonName: 'Johanna',
			begruendung: 'Noch nicht möglich.'
		};
		expect(loeschungBeantragen('k-lena', '2026-10-18')).toBe(true);
		expect(lena.loeschAblehnung).toBeUndefined();
	});

	it('elternteilEinladen erzeugt eine Einladung und ersetzt eine bestehende', () => {
		const ersterCode = elternteilEinladen('k-lena', '2026-10-18')!;
		expect(ersterCode).toMatch(/^FUE-/);
		const zweiterCode = elternteilEinladen('k-lena', '2026-10-19')!;
		expect(demo.einladungen.filter((e) => e.kindId === 'k-lena')).toHaveLength(1);
		expect(demo.einladungen[0].code).toBe(zweiterCode);
	});

	it('elternteilEinladen: fremdes Kind ergibt null', () => {
		expect(elternteilEinladen('k-ida', '2026-10-18')).toBeNull();
		expect(demo.einladungen).toEqual([]);
	});

	it('elternteilEinladen (Fix Minor 3): ersetzt nur eine noch offene Einladung, eine eingelöste bleibt als Beleg', () => {
		elternteilEinladen('k-lena', '2026-10-01');
		const erste = demo.einladungen.find((e) => e.kindId === 'k-lena')!;
		erste.eingeloest = true;
		const zweiterCode = elternteilEinladen('k-lena', '2026-10-19')!;
		const alle = demo.einladungen.filter((e) => e.kindId === 'k-lena');
		expect(alle).toHaveLength(2);
		expect(alle).toContainEqual(erste);
		expect(alle.find((e) => e.code === zweiterCode)?.eingeloest).toBe(false);
	});

	it('Fix L1 (Block-Review): elternteilEinladen gibt null für ein volljähriges Mitglied, das selbst entscheidet', () => {
		// Sophie hat ein eigenes Konto und ist noch mit Familie Mayr verbunden;
		// testweise volljährig gemacht (mitgliedEntscheidetSelbst).
		const sophie = demo.kinder.find((k) => k.id === 'k-sophie')!;
		sophie.geburtsdatum = '2000-01-01';
		demo.kontoId = 'k-familie-mayr';
		expect(elternteilEinladen('k-sophie', '2026-10-18')).toBeNull();
		expect(demo.einladungen).toEqual([]);
	});

	it('codeEinloesen: ohne angemeldetes Konto ist jeder Code ungültig', () => {
		const code = gruppenCodeErzeugen('fuechse', '2026-10-01')!;
		demo.kontoId = null;
		expect(codeEinloesen(code, '2026-10-05', { vorname: 'Tom', nachname: 'Test' })).toEqual({
			fehler: 'ungueltig'
		});
	});

	it('codeEinloesen (Fix Important 1): nur ein Elternkonto darf einlösen, nicht Jugend/Mitglied/Leitung', () => {
		elternteilEinladen('k-lena', '2026-10-01');
		const einladungsCode = demo.einladungen.find((e) => e.kindId === 'k-lena')!.code;
		const gruppenCode = gruppenCodeErzeugen('fuechse', '2026-10-01')!;
		const daten = { vorname: 'Tom', nachname: 'Test' };

		demo.rolle = 'jugend';
		demo.kontoId = 'k-sophie';
		expect(codeEinloesen(einladungsCode, '2026-10-05')).toEqual({ fehler: 'ungueltig' });
		expect(codeEinloesen(gruppenCode, '2026-10-05', daten)).toEqual({ fehler: 'ungueltig' });

		demo.rolle = 'jugend';
		demo.kontoId = 'k-elias';
		expect(codeEinloesen(einladungsCode, '2026-10-05')).toEqual({ fehler: 'ungueltig' });
		expect(codeEinloesen(gruppenCode, '2026-10-05', daten)).toEqual({ fehler: 'ungueltig' });

		// Leitung mit einem alten kontoId aus demoZuruecksetzen (Rolle entscheidet).
		demo.rolle = 'leitung';
		expect(codeEinloesen(einladungsCode, '2026-10-05')).toEqual({ fehler: 'ungueltig' });
		expect(codeEinloesen(gruppenCode, '2026-10-05', daten)).toEqual({ fehler: 'ungueltig' });

		// Ein echtes Elternkonto darf weiterhin beide Arten einlösen.
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-mayr';
		expect(codeEinloesen(einladungsCode, '2026-10-05')).toEqual({
			art: 'einladung',
			kindId: 'k-lena'
		});
	});

	it('codeEinloesen: Einladungscode trägt das Konto in kind.eltern ein, egal welche Schreibweise', () => {
		elternteilEinladen('k-jonas', '2026-10-01');
		const code = demo.einladungen.find((e) => e.kindId === 'k-jonas')!.code;
		demo.kontoId = 'k-familie-mayr';
		const ergebnis = codeEinloesen(` ${code.toLowerCase()} `, '2026-10-05');
		expect(ergebnis).toEqual({ art: 'einladung', kindId: 'k-jonas' });
		expect(demo.kinder.find((k) => k.id === 'k-jonas')!.eltern).toContain('k-familie-mayr');
	});

	it('codeEinloesen: eine Einladung lässt sich nicht zweimal einlösen', () => {
		elternteilEinladen('k-jonas', '2026-10-01');
		const code = demo.einladungen.find((e) => e.kindId === 'k-jonas')!.code;
		codeEinloesen(code, '2026-10-05');
		expect(codeEinloesen(code, '2026-10-06')).toEqual({ fehler: 'ungueltig' });
	});

	it('codeEinloesen: Einladungscode abgelaufen nach 14 Tagen', () => {
		elternteilEinladen('k-jonas', '2026-10-01');
		const code = demo.einladungen.find((e) => e.kindId === 'k-jonas')!.code;
		expect(codeEinloesen(code, '2026-10-16')).toEqual({ fehler: 'abgelaufen' });
	});

	it('codeEinloesen: Gruppen-Code erstellt eine wartende Anmeldung', () => {
		const code = gruppenCodeErzeugen('fuechse', '2026-10-01')!;
		const ergebnis = codeEinloesen(code, '2026-10-05', { vorname: 'Tom', nachname: 'Test' });
		expect(ergebnis).toEqual({ art: 'anmeldung', gruppeId: 'fuechse' });
		expect(demo.wartend).toContainEqual(
			expect.objectContaining({
				gruppeId: 'fuechse',
				vorname: 'Tom',
				nachname: 'Test',
				elternKontoId: 'k-familie-berger',
				elternName: 'Familie Berger'
			})
		);
	});

	it('codeEinloesen: Gruppen-Code ohne daten ist ungültig', () => {
		const code = gruppenCodeErzeugen('fuechse', '2026-10-01')!;
		expect(codeEinloesen(code, '2026-10-05')).toEqual({ fehler: 'ungueltig' });
	});

	it('codeEinloesen: Gruppen-Code abgelaufen nach 14 Tagen', () => {
		const code = gruppenCodeErzeugen('fuechse', '2026-10-01')!;
		expect(codeEinloesen(code, '2026-10-16', { vorname: 'Tom', nachname: 'Test' })).toEqual({
			fehler: 'abgelaufen'
		});
	});

	it('codeEinloesen: unbekannter Code ist ungültig', () => {
		expect(codeEinloesen('XXX-0000', '2026-10-05')).toEqual({ fehler: 'ungueltig' });
	});
});

describe('Paket 5b Task 2: Rechte einschränken (Wächter)', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-katrin'; // GL der Füchse
	});

	const katrin = () => demo.personen.find((p) => p.id === 'p-katrin')!;
	const sarah = () => demo.personen.find((p) => p.id === 'p-sarah')!;

	it('aufnehmen: kindAnlegen', () => {
		katrin().eingeschraenkt = ['aufnehmen'];
		expect(kindAnlegen('fuechse', 'Neu', 'Kind', '2026-10-18')).toBeNull();
		expect(demo.kinder.some((k) => k.vorname === 'Neu')).toBe(false);
		expect(demo.protokoll).toHaveLength(0);

		katrin().eingeschraenkt = undefined;
		expect(kindAnlegen('fuechse', 'Neu', 'Kind', '2026-10-18')).not.toBeNull();
	});

	it('stammblatt: hinweisSetzen', () => {
		katrin().eingeschraenkt = ['stammblatt'];
		expect(hinweisSetzen('k-lena', 'Ein Hinweis', '2026-10-20')).toBe(false);
		expect(demo.kinder.find((k) => k.id === 'k-lena')!.hinweisLeitung).toBeUndefined();
		expect(demo.protokoll).toHaveLength(0);

		katrin().eingeschraenkt = undefined;
		expect(hinweisSetzen('k-lena', 'Ein Hinweis', '2026-10-20')).toBe(true);
	});

	it('stammblatt: kindBearbeiten auf dem Leitungs-Weg (Noah, ohne Eltern-Konto)', () => {
		demo.ichId = 'p-sarah'; // GL der Wichtel (Noahs Gruppe)
		sarah().eingeschraenkt = ['stammblatt'];
		expect(kindBearbeiten('k-noah', { rufname: 'Noahi' }, '2026-10-18')).toBe(false);
		expect(demo.kinder.find((k) => k.id === 'k-noah')!.rufname).toBeUndefined();
		expect(demo.protokoll).toHaveLength(0);

		sarah().eingeschraenkt = undefined;
		expect(kindBearbeiten('k-noah', { rufname: 'Noahi' }, '2026-10-18')).toBe(true);
	});

	it('abzeichen: abzeichenVergeben', () => {
		katrin().eingeschraenkt = ['abzeichen'];
		expect(abzeichenVergeben('ab-test', ['k-lena'], '2026-10-18')).toBe(0);
		expect(demo.abzeichen['k-lena']?.some((a) => a.id === 'ab-test')).toBeFalsy();
		expect(demo.protokoll).toHaveLength(0);

		katrin().eingeschraenkt = undefined;
		expect(abzeichenVergeben('ab-test', ['k-lena'], '2026-10-18')).toBe(1);
	});

	it('anwesenheit: anwesenheitUmschalten und alleAnwesend (Fix M-2: statt anwesenheitSpeichern)', () => {
		katrin().eingeschraenkt = ['anwesenheit'];
		anwesenheitUmschalten('f-1113', 'k-lena', '2026-11-13');
		expect(alleAnwesend('f-1113', ['k-lena'], '2026-11-13')).toBeNull();
		expect(demo.anwesenheit['f-1113']).toBeUndefined();

		katrin().eingeschraenkt = undefined;
		anwesenheitUmschalten('f-1113', 'k-lena', '2026-11-13');
		expect(demo.anwesenheit['f-1113']).toEqual(['k-lena']);
	});

	it('wechsel: wechselVorschlagen', () => {
		katrin().eingeschraenkt = ['wechsel'];
		expect(wechselVorschlagen('k-lena', 'fuechse', 'adler', '2026-10-18')).toBe(false);
		expect(demo.wechsel.some((w) => w.kindId === 'k-lena')).toBe(false);
		expect(demo.protokoll).toHaveLength(0);

		katrin().eingeschraenkt = undefined;
		expect(wechselVorschlagen('k-lena', 'fuechse', 'adler', '2026-10-18')).toBe(true);
	});

	it('herausnehmen: ausGruppeNehmen', () => {
		katrin().eingeschraenkt = ['herausnehmen'];
		expect(ausGruppeNehmen('k-lena', 'fuechse', '2026-10-18')).toBe(false);
		expect(demo.kinder.find((k) => k.id === 'k-lena')!.gruppen).toContain('fuechse');
		expect(demo.protokoll).toHaveLength(0);

		katrin().eingeschraenkt = undefined;
		expect(ausGruppeNehmen('k-lena', 'fuechse', '2026-10-18')).toBe(true);
	});

	it('gruppe-bearbeiten: gruppeBearbeiten', () => {
		const eingabe = { name: 'Füchse Neu', symbol: '🦊', alterVon: 8, alterBis: 10 };
		katrin().eingeschraenkt = ['gruppe-bearbeiten'];
		expect(gruppeBearbeiten('fuechse', eingabe)).toBe(false);
		expect(demo.gruppen.find((g) => g.id === 'fuechse')!.name).toBe('Füchse');
		expect(demo.protokoll).toHaveLength(0);

		katrin().eingeschraenkt = undefined;
		expect(gruppeBearbeiten('fuechse', eingabe)).toBe(true);
	});

	it('planen: terminAnlegen', () => {
		const vorher = demo.termine.length;
		katrin().eingeschraenkt = ['planen'];
		expect(
			terminAnlegen(
				{
					titel: 'Test',
					datum: '2026-11-06',
					beginn: '16:00',
					ende: '',
					ort: 'Pfarrheim',
					hinweis: ''
				},
				'fuechse'
			)
		).toBeNull();
		expect(demo.termine).toHaveLength(vorher);
		expect(demo.protokoll).toHaveLength(0);

		katrin().eingeschraenkt = undefined;
		expect(
			terminAnlegen(
				{
					titel: 'Test',
					datum: '2026-11-06',
					beginn: '16:00',
					ende: '',
					ort: 'Pfarrheim',
					hinweis: ''
				},
				'fuechse'
			)
		).not.toBeNull();
	});

	it('die Wächter blockieren nicht außerhalb der Leitung (kindBearbeiten auf dem Eltern-Weg klappt)', () => {
		katrin().eingeschraenkt = ['stammblatt']; // irrelevant außerhalb der Leitung
		demo.rolle = 'eltern';
		demo.kontoId = 'k-familie-berger'; // Eltern von k-lena
		expect(kindBearbeiten('k-lena', { rufname: 'Lenchen' }, '2026-10-18')).toBe(true);
	});
});

describe('Paket 5b Task 4: ohneGruppeSeit pflegen', () => {
	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-katrin';
	});

	const kind = (id: string) => demo.kinder.find((k) => k.id === id)!;

	it('ausGruppeNehmen setzt ohneGruppeSeit auf den Stichtag, wenn danach keine Gruppe übrig bleibt', () => {
		expect(ausGruppeNehmen('k-lena', 'fuechse', '2026-10-20')).toBe(true);
		expect(kind('k-lena').gruppen).toEqual([]);
		expect(kind('k-lena').ohneGruppeSeit).toBe('2026-10-20');
	});

	it('ausGruppeNehmen setzt ohneGruppeSeit nicht, wenn eine Gruppe übrig bleibt (Jonas: fuechse + minis)', () => {
		expect(kind('k-jonas').gruppen).toEqual(['fuechse', 'minis']);
		expect(ausGruppeNehmen('k-jonas', 'fuechse', '2026-10-20')).toBe(true);
		expect(kind('k-jonas').gruppen).toEqual(['minis']);
		expect(kind('k-jonas').ohneGruppeSeit).toBeUndefined();
	});

	it('nichtMehrDabei setzt ohneGruppeSeit nicht: gesperrt ist nicht „ohne Gruppe“ im Sinn des Hinweises', () => {
		expect(nichtMehrDabei('k-anna', 'fuechse', '2026-10-20')).toBe(true);
		expect(kind('k-anna').status).toBe('gesperrt');
		expect(kind('k-anna').gruppen).toEqual([]);
		expect(kind('k-anna').ohneGruppeSeit).toBeUndefined();
	});

	it('kindZuordnen löscht ein altes ohneGruppeSeit wieder', () => {
		const jakob = kind('k-jakob');
		jakob.gruppen = [];
		jakob.ohneGruppeSeit = '2026-05-01'; // altes, jetzt überholtes Datum
		demo.ichId = 'p-theresa'; // Zuordnen nur die Verwaltung (Extra-Welle)
		expect(kindZuordnen('k-jakob', 'wichtel')).toBe(true);
		expect(jakob.ohneGruppeSeit).toBeUndefined();
	});

	it('wechselAnnehmen löscht ein altes ohneGruppeSeit wieder', () => {
		const ida = kind('k-ida');
		ida.ohneGruppeSeit = '2026-05-01'; // altes, jetzt überholtes Datum (Wechsel x-ida: wichtel -> fuechse)
		const id = demo.wechsel.find((w) => w.kindId === 'k-ida')!.id;
		expect(wechselAnnehmen(id)).toBe(true);
		expect(ida.ohneGruppeSeit).toBeUndefined();
	});

	it('anmeldungBestaetigen/kindAnlegen: ein neu angelegtes Kind hat kein ohneGruppeSeit', () => {
		const kindId = anmeldungBestaetigen('w-mia')!;
		expect(kind(kindId).ohneGruppeSeit).toBeUndefined();
		const angelegt = kindAnlegen('fuechse', 'Neu', 'Kind', '2026-10-18')!;
		expect(kind(angelegt.kindId).ohneGruppeSeit).toBeUndefined();
	});

	it('Z8: verliert die letzte Gruppe → bekommt wieder eine → verliert sie wieder: gesetzt, gelöscht, neu gesetzt', () => {
		expect(ausGruppeNehmen('k-lena', 'fuechse', '2026-10-18')).toBe(true);
		expect(kind('k-lena').ohneGruppeSeit).toBe('2026-10-18');

		demo.ichId = 'p-theresa'; // Zuordnen nur die Verwaltung (Extra-Welle)
		expect(kindZuordnen('k-lena', 'fuechse')).toBe(true);
		expect(kind('k-lena').ohneGruppeSeit).toBeUndefined();

		expect(ausGruppeNehmen('k-lena', 'fuechse', '2026-11-02')).toBe(true);
		expect(kind('k-lena').ohneGruppeSeit).toBe('2026-11-02');
	});
});

/*
 * Gesamt-Review Paket 5b F1, gelockert mit Paket 5c (Entscheidung des
 * Projektinitiators vom 24.10.2026): Eine GL, die über eine Einteilung ein
 * Kind einer fremden Gruppe sieht, hilft dort während der Einteilung mit
 * (Vorschläge, Hinweis, Abzeichen vergeben, Anwesenheit bei der Aktion). Die
 * Gruppenverwaltung bleibt gesperrt. Sarah leitet die Wichtel, Lena und Jonas
 * sind Füchse; die Einteilung für die Sternsinger-Probe (a-1212, 12.12.) mit
 * 7 Tagen Vorlauf gilt vom 05.12. bis 12.12.
 */
describe('Paket 5c: eingeteilte GL hilft im Team mit', () => {
	const kind = (id: string) => demo.kinder.find((k) => k.id === id)!;
	const sarah = () => demo.personen.find((p) => p.id === 'p-sarah')!;
	const kopie = <T>(x: T): T => JSON.parse(JSON.stringify(x));
	const IM_ZEITRAUM = ['2026-12-05', '2026-12-08', '2026-12-12'];
	const AUSSERHALB = ['2026-12-04', '2026-12-13'];
	const radWechsel = (id: string) => ({
		bereich: 'erlaubnis' as const,
		erlaubnis: 'rad' as const,
		wert: !kind(id).erlaubnisse.rad
	});

	function sarahEinteilen() {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-johanna'; // Admin teilt ein
		expect(einteilungAnlegen('p-sarah', 'a-1212', 7)).not.toBeNull();
		demo.ichId = 'p-sarah';
		demo.protokoll = [];
	}

	beforeEach(sarahEinteilen);

	it('vorschlagMachen: im Zeitraum ja, mit Protokoll', () => {
		for (const tag of IM_ZEITRAUM) {
			sarahEinteilen();
			expect(vorschlagMachen('k-lena', radWechsel('k-lena'), tag)).toBe(true);
			expect(kind('k-lena').vorschlaege.at(-1)).toMatchObject({ vonId: 'p-sarah', datum: tag });
			expect(demo.protokoll.map((e) => e.aktion)).toEqual(['vorschlag-gemacht']);
		}
	});

	it('vorschlagMachen: außerhalb false, keine Änderung, kein Protokoll', () => {
		for (const tag of AUSSERHALB) {
			for (const id of ['k-lena', 'k-jonas']) {
				const vorher = kopie(kind(id));
				expect(vorschlagMachen(id, radWechsel(id), tag)).toBe(false);
				expect(kopie(kind(id))).toEqual(vorher);
			}
		}
		expect(demo.protokoll).toHaveLength(0);
	});

	it('hinweisSetzen: außerhalb false ohne Änderung und Protokoll, im Zeitraum ja', () => {
		for (const tag of AUSSERHALB) {
			expect(hinweisSetzen('k-lena', 'Ein Hinweis', tag)).toBe(false);
			expect(kind('k-lena').hinweisLeitung).toBeUndefined();
		}
		expect(demo.protokoll).toHaveLength(0);
		expect(hinweisSetzen('k-lena', 'Ein Hinweis', '2026-12-05')).toBe(true);
		expect(kind('k-lena').hinweisLeitung).toBe('Ein Hinweis');
		expect(demo.protokoll.map((e) => e.aktion)).toEqual(['hinweis-geaendert']);
	});

	it('abzeichenVergeben: außerhalb an keines, im Zeitraum an die Kinder der Einteilung', () => {
		for (const tag of AUSSERHALB) {
			expect(abzeichenVergeben('ab-test', ['k-lena', 'k-jonas'], tag)).toBe(0);
		}
		expect(demo.abzeichen['k-lena']?.some((a) => a.id === 'ab-test')).toBe(false);
		expect(demo.protokoll).toHaveLength(0);
		// Ben (Füchse) ist nicht in der Einteilung, Ida ist Sarahs eigenes Wichtel-Kind.
		expect(
			abzeichenVergeben('ab-test', ['k-lena', 'k-jonas', 'k-ben', 'k-ida'], '2026-12-12')
		).toBe(3);
		expect(demo.abzeichen['k-ben']?.some((a) => a.id === 'ab-test')).toBeFalsy();
		expect(demo.protokoll.map((e) => e.kindId)).toEqual(['k-lena', 'k-jonas', 'k-ida']);
	});

	it('abzeichenEntfernen: eigene Vergaben ja, fremde nein (Wunsch 25.10.)', () => {
		expect(abzeichenVergeben('ab-test', ['k-lena'], '2026-12-12')).toBe(1);
		expect(demo.abzeichen['k-lena'].find((a) => a.id === 'ab-test')?.von).toBe('p-sarah');
		expect(abzeichenEntfernbar('k-lena', 'ab-test')).toBe(true);
		expect(abzeichenEntfernen('k-lena', 'ab-test')).toBe(true);
		expect(demo.abzeichen['k-lena'].some((a) => a.id === 'ab-test')).toBe(false);
		expect(demo.protokoll.map((e) => e.aktion)).toEqual([
			'abzeichen-vergeben',
			'abzeichen-entfernt'
		]);
		// Fremde Vergabe (Katrin, GL der Füchse) bleibt für Sarah unantastbar.
		demo.abzeichen['k-lena'].push({ id: 'rallye-x', datum: '2026-12-12', von: 'p-katrin' });
		expect(abzeichenEntfernbar('k-lena', 'rallye-x')).toBe(false);
		expect(abzeichenEntfernen('k-lena', 'rallye-x')).toBe(false);
		expect(demo.abzeichen['k-lena'].some((a) => a.id === 'rallye-x')).toBe(true);
		// Eigene Vergabe außerhalb der Einteilung (z. B. Startdaten ohne `von`) ebenso nicht.
		demo.abzeichen['k-lena'].push({ id: 'alt', datum: '2026-10-01' });
		expect(abzeichenEntfernbar('k-lena', 'alt')).toBe(false);
	});

	it('abzeichenEntfernen: die GL der Gruppe darf jede Vergabe zurücknehmen', () => {
		expect(abzeichenVergeben('ab-test', ['k-lena'], '2026-12-12')).toBe(1);
		demo.ichId = 'p-katrin';
		expect(abzeichenEntfernen('k-lena', 'ab-test')).toBe(true);
	});

	it('anwesenheitUmschalten bei der Aktion: außerhalb nicht, im Zeitraum ja', () => {
		for (const tag of AUSSERHALB) anwesenheitUmschalten('a-1212', 'k-lena', tag);
		expect(demo.anwesenheit['a-1212']).toBeUndefined();
		anwesenheitUmschalten('a-1212', 'k-lena', '2026-12-12');
		expect(demo.anwesenheit['a-1212']).toEqual(['k-lena']);
		// Ben ist nicht in der Einteilung.
		anwesenheitUmschalten('a-1212', 'k-ben', '2026-12-12');
		expect(demo.anwesenheit['a-1212']).toEqual(['k-lena']);
	});

	it('alleAnwesend bei der Aktion: überspringt Kinder außerhalb der Einteilung', () => {
		for (const tag of AUSSERHALB)
			expect(alleAnwesend('a-1212', ['k-lena', 'k-jonas'], tag)).toBeNull();
		expect(demo.anwesenheit['a-1212']).toBeUndefined();
		const umkehr = alleAnwesend('a-1212', ['k-lena', 'k-ben', 'k-jonas'], '2026-12-12');
		expect(umkehr).not.toBeNull();
		expect(demo.anwesenheit['a-1212']).toEqual(['k-lena', 'k-jonas']);
		umkehr!();
		expect('a-1212' in demo.anwesenheit).toBe(false);
	});

	it('Gruppentermin: nur die GL der Gruppe des Termins oder die Verwaltung', () => {
		// f-1113 ist eine Gruppenstunde der Füchse, w-1016 eine der Wichtel.
		anwesenheitUmschalten('f-1113', 'k-lena', '2026-12-12');
		expect(alleAnwesend('f-1113', ['k-lena', 'k-jonas'], '2026-12-12')).toBeNull();
		expect(demo.anwesenheit['f-1113']).toBeUndefined();
		// Ein unbekannter Termin zählt nicht als eigene Gruppe.
		anwesenheitUmschalten('gibt-es-nicht', 'k-ida', '2026-12-12');
		expect(demo.anwesenheit['gibt-es-nicht']).toBeUndefined();

		anwesenheitUmschalten('w-1016', 'k-ida', '2026-12-12');
		expect(demo.anwesenheit['w-1016']).toEqual(['k-ida']);
		demo.ichId = 'p-katrin';
		anwesenheitUmschalten('f-1113', 'k-lena', '2026-12-12');
		expect(demo.anwesenheit['f-1113']).toEqual(['k-lena']);
		demo.ichId = 'p-theresa';
		expect(alleAnwesend('f-1113', ['k-jonas'], '2026-12-12')).not.toBeNull();
		expect(demo.anwesenheit['f-1113']).toEqual(['k-lena', 'k-jonas']);
		demo.ichId = 'gibt-es-nicht';
		anwesenheitUmschalten('f-1113', 'k-lena', '2026-12-12');
		expect(demo.anwesenheit['f-1113']).toEqual(['k-lena', 'k-jonas']);
	});

	it('abzeichenEntfernen bleibt gesperrt: keine Änderung, kein Protokoll', () => {
		const vorher = kopie(demo.abzeichen['k-lena']);
		abzeichenEntfernen('k-lena', 'rallye');
		expect(kopie(demo.abzeichen['k-lena'])).toEqual(vorher);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('ausGruppeNehmen bleibt gesperrt: false, keine Änderung, kein Protokoll', () => {
		expect(ausGruppeNehmen('k-lena', 'fuechse', '2026-12-08')).toBe(false);
		expect(kind('k-lena').gruppen).toEqual(['fuechse']);
		expect(kind('k-lena').ohneGruppeSeit).toBeUndefined();
		expect(demo.protokoll).toHaveLength(0);
	});

	it('ohne Recht „Abzeichen“ vergibt die eingeteilte Sarah nichts', () => {
		sarah().eingeschraenkt = ['abzeichen'];
		expect(abzeichenVergeben('ab-test', ['k-lena', 'k-jonas'], '2026-12-08')).toBe(0);
		expect(demo.abzeichen['k-lena']?.some((a) => a.id === 'ab-test')).toBe(false);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('ohne Recht „Stammblatt“ bzw. „Anwesenheit“ hilft sie auch bei der Aktion nicht', () => {
		sarah().eingeschraenkt = ['stammblatt', 'anwesenheit'];
		expect(vorschlagMachen('k-lena', radWechsel('k-lena'), '2026-12-08')).toBe(false);
		expect(hinweisSetzen('k-lena', 'Ein Hinweis', '2026-12-08')).toBe(false);
		anwesenheitUmschalten('a-1212', 'k-lena', '2026-12-12');
		expect(alleAnwesend('a-1212', ['k-lena'], '2026-12-12')).toBeNull();
		expect(demo.anwesenheit['a-1212']).toBeUndefined();
		expect(demo.protokoll).toHaveLength(0);
	});

	it('gesperrte Kinder nie, auch nicht aus der Einteilung', () => {
		kind('k-lena').status = 'gesperrt';
		expect(hinweisSetzen('k-lena', 'Ein Hinweis', '2026-12-08')).toBe(false);
		expect(abzeichenVergeben('ab-test', ['k-lena'], '2026-12-08')).toBe(0);
		anwesenheitUmschalten('a-1212', 'k-lena', '2026-12-12');
		expect(demo.anwesenheit['a-1212']).toBeUndefined();
		expect(demo.protokoll).toHaveLength(0);
	});

	it('die GL der eigenen Gruppe (Katrin, Füchse) und die Verwaltung dürfen weiter', () => {
		demo.ichId = 'p-katrin';
		expect(hinweisSetzen('k-lena', 'Ein Hinweis', '2026-10-20')).toBe(true);
		abzeichenEntfernen('k-lena', 'rallye');
		expect(demo.abzeichen['k-lena'].some((a) => a.id === 'rallye')).toBe(false);
		demo.ichId = 'p-theresa';
		expect(vorschlagMachen('k-jonas', radWechsel('k-jonas'), '2026-10-20')).toBe(true);
	});

	it('eine unbekannte Person in der Leitungsansicht schreibt nie', () => {
		demo.ichId = 'gibt-es-nicht';
		expect(hinweisSetzen('k-lena', 'Ein Hinweis', '2026-12-08')).toBe(false);
		expect(abzeichenVergeben('ab-test', ['k-lena'], '2026-12-08')).toBe(0);
		expect(demo.protokoll).toHaveLength(0);
	});

	/*
	 * Fix-Runde 5c, I-1: Anwesenheit bei einer Aktion nur für angemeldete
	 * Kinder (`fuer`), nur über eine Einteilung genau dieser Aktion oder die
	 * eigene Gruppe, und erst ab dem Starttag.
	 */
	describe('Fix I-1: Anwesenheit bei einer Aktion', () => {
		it('Sarah, nur für a-1107 eingeteilt, hakt Lena bei a-1212 nicht ab', () => {
			demoZuruecksetzen();
			demo.rolle = 'leitung';
			demo.ichId = 'p-johanna';
			expect(einteilungAnlegen('p-sarah', 'a-1107', 7)).not.toBeNull(); // Lena, 31.10.–07.11.
			// a-1212 auf den 05.11. ziehen: Nur die fremde Einteilung kann noch blockieren.
			const probe = demo.termine.find((t) => t.id === 'a-1212')!;
			probe.start = '2026-11-05T14:00';
			probe.ende = '2026-11-05T16:00';
			demo.ichId = 'p-sarah';
			anwesenheitUmschalten('a-1212', 'k-lena', '2026-11-05');
			expect(alleAnwesend('a-1212', ['k-lena'], '2026-11-05')).toBeNull();
			expect(demo.anwesenheit['a-1212']).toBeUndefined();
			// Bei ihrer eigenen Aktion (a-1107 ab dem Starttag) geht es.
			anwesenheitUmschalten('a-1107', 'k-lena', '2026-11-07');
			expect(demo.anwesenheit['a-1107']).toEqual(['k-lena']);
		});

		it('Katrin hakt Ben (eigene Gruppe, nicht angemeldet) bei a-1212 nicht ab', () => {
			demo.ichId = 'p-katrin';
			anwesenheitUmschalten('a-1212', 'k-ben', '2026-12-12');
			expect(alleAnwesend('a-1212', ['k-ben'], '2026-12-12')).toBeNull();
			expect(demo.anwesenheit['a-1212']).toBeUndefined();
			anwesenheitUmschalten('a-1212', 'k-lena', '2026-12-12');
			expect(demo.anwesenheit['a-1212']).toEqual(['k-lena']);
		});

		it('im Vorlauf nicht, weder eingeteilt noch eigene Gruppe', () => {
			anwesenheitUmschalten('a-1212', 'k-lena', '2026-12-08');
			expect(alleAnwesend('a-1212', ['k-lena', 'k-jonas'], '2026-12-11')).toBeNull();
			demo.ichId = 'p-katrin';
			anwesenheitUmschalten('a-1212', 'k-lena', '2026-12-11');
			expect(demo.anwesenheit['a-1212']).toBeUndefined();
		});

		it('die Verwaltung darf immer', () => {
			demo.ichId = 'p-theresa';
			anwesenheitUmschalten('a-1212', 'k-ben', '2026-12-08');
			expect(demo.anwesenheit['a-1212']).toEqual(['k-ben']);
		});
	});

	it('Fix M-8: Gruppentermin nur für Kinder dieser Gruppe, außer Verwaltung', () => {
		demo.ichId = 'p-katrin';
		anwesenheitUmschalten('f-1113', 'k-ida', '2026-12-12'); // Ida ist ein Wichtel
		expect(demo.anwesenheit['f-1113']).toBeUndefined();
		const umkehr = alleAnwesend('f-1113', ['k-lena', 'k-ida', 'gibt-es-nicht'], '2026-12-12');
		expect(umkehr).not.toBeNull();
		expect(demo.anwesenheit['f-1113']).toEqual(['k-lena']);
		demo.ichId = 'p-theresa';
		anwesenheitUmschalten('f-1113', 'k-ida', '2026-12-12');
		expect(demo.anwesenheit['f-1113']).toEqual(['k-lena', 'k-ida']);
	});

	/*
	 * Fix M-1 (Controller-Entscheidung): Bei einem Kind ohne Eltern-Konto
	 * macht eine nur eingeteilte GL nur Allergie-Vorschläge. Katrin (Füchse)
	 * ist für a-1107 mit Noah (Wichtel, ohne Eltern-Konto) eingeteilt.
	 */
	describe('Fix M-1 und M-7: eingeteilte Katrin bei Noah', () => {
		beforeEach(() => {
			demoZuruecksetzen();
			demo.rolle = 'leitung';
			demo.ichId = 'p-johanna';
			demo.termine.find((t) => t.id === 'a-1107')!.fuer = ['k-noah'];
			expect(einteilungAnlegen('p-katrin', 'a-1107', 7)).not.toBeNull();
			demo.ichId = 'p-katrin';
			demo.protokoll = [];
		});

		it('M-1: Erlaubnis-Vorschlag nein, Allergie-Vorschlag ja', () => {
			const vorher = kopie(kind('k-noah'));
			expect(
				vorschlagMachen(
					'k-noah',
					{ bereich: 'erlaubnis', erlaubnis: 'rad', wert: true },
					'2026-11-05'
				)
			).toBe(false);
			expect(kopie(kind('k-noah'))).toEqual(vorher);
			expect(demo.protokoll).toHaveLength(0);
			expect(
				vorschlagMachen(
					'k-noah',
					{ bereich: 'allergie', allergen: 'A', hinzufuegen: true },
					'2026-11-05'
				)
			).toBe(true);
			expect(kind('k-noah').notfall.allergene).toContain('A');
		});

		it('M-1: die eigene GL (Sarah) und die Verwaltung dürfen beides', () => {
			const rad = (wert: boolean) => ({
				bereich: 'erlaubnis' as const,
				erlaubnis: 'rad' as const,
				wert
			});
			demo.ichId = 'p-sarah';
			expect(vorschlagMachen('k-noah', rad(true), '2026-11-05')).toBe(true);
			demo.ichId = 'p-theresa';
			expect(vorschlagMachen('k-noah', rad(false), '2026-11-05')).toBe(true);
		});

		it('M-7: kindBearbeiten und papierHochladen bei Noah → Fehlwert', () => {
			const vorher = kopie(kind('k-noah'));
			expect(kindBearbeiten('k-noah', { rufname: 'Noahi' }, '2026-11-05')).toBe(false);
			expect(
				papierHochladen(
					'k-noah',
					'gesundheit',
					'2026-10-01',
					{ name: 'erklaerung.pdf', typ: 'application/pdf', groesse: 1000 },
					'2026-11-05'
				)
			).toBeNull();
			expect(kopie(kind('k-noah'))).toEqual(vorher);
			expect(demo.protokoll).toHaveLength(0);
		});
	});

	it('M-7: einladungErneuern, wechselVorschlagen, nichtMehrDabei → Fehlwert', () => {
		const lenaVorher = kopie(kind('k-lena'));
		const einladungen = kopie(demo.einladungen);
		const wechsel = kopie(demo.wechsel);
		const anfragen = demo.loeschanfragen.length;
		expect(einladungErneuern('k-lena', '2026-12-08')).toBeNull();
		expect(wechselVorschlagen('k-lena', 'fuechse', 'adler', '2026-12-08')).toBe(false);
		expect(nichtMehrDabei('k-lena', 'fuechse', '2026-12-08')).toBe(false);
		expect(kopie(kind('k-lena'))).toEqual(lenaVorher);
		expect(kopie(demo.einladungen)).toEqual(einladungen);
		expect(kopie(demo.wechsel)).toEqual(wechsel);
		expect(demo.loeschanfragen).toHaveLength(anfragen);
		expect(demo.protokoll).toHaveLength(0);
	});
});

/*
 * Extra-Welle nach dem Gesamt-Review (Entscheidung des Controllers,
 * Kinderschutz): Schreib-Aktionen der Leitung nur für Kinder der eigenen
 * Gruppen bzw. für die angegebene eigene Gruppe, oder als Verwaltung.
 * „Einer Gruppe zuordnen“ nur die Verwaltung. Sarah leitet die Wichtel,
 * Lena und Jonas sind Füchse.
 */
describe('Extra-Welle: Schreib-Aktionen nur für die eigene Gruppe', () => {
	const kind = (id: string) => demo.kinder.find((k) => k.id === id)!;
	const kopie = <T>(x: T): T => JSON.parse(JSON.stringify(x));

	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-sarah';
	});

	it('einladungErneuern: Sarah bei Lena → null, keine Einladung, kein Protokoll', () => {
		const vorher = kopie(demo.einladungen);
		expect(einladungErneuern('k-lena', '2026-10-20')).toBeNull();
		expect(kopie(demo.einladungen)).toEqual(vorher);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('nichtMehrDabei: Sarah bei Lena (Füchse) → false, keine Änderung, kein Protokoll', () => {
		const vorher = kopie(kind('k-lena'));
		const anfragen = demo.loeschanfragen.length;
		expect(nichtMehrDabei('k-lena', 'fuechse', '2026-10-20')).toBe(false);
		expect(kopie(kind('k-lena'))).toEqual(vorher);
		expect(demo.loeschanfragen).toHaveLength(anfragen);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('nichtMehrDabei: Katrin (Füchse) bei Jonas für „minis“, die sie nicht leitet → false', () => {
		demo.ichId = 'p-katrin';
		expect(nichtMehrDabei('k-jonas', 'minis', '2026-10-20')).toBe(false);
		expect(kind('k-jonas').gruppen).toEqual(['fuechse', 'minis']);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('ausGruppeNehmen: Sarah bei Lena → false, keine Änderung, kein Protokoll', () => {
		expect(ausGruppeNehmen('k-lena', 'fuechse', '2026-10-20')).toBe(false);
		expect(kind('k-lena').gruppen).toEqual(['fuechse']);
		expect(kind('k-lena').ohneGruppeSeit).toBeUndefined();
		expect(demo.protokoll).toHaveLength(0);
	});

	it('wechselVorschlagen: Sarah schlägt für Lena keinen Wechsel vor', () => {
		const vorher = kopie(demo.wechsel);
		expect(wechselVorschlagen('k-lena', 'fuechse', 'adler', '2026-10-20')).toBe(false);
		expect(kopie(demo.wechsel)).toEqual(vorher);
		expect(demo.protokoll).toHaveLength(0);
	});

	it('abzeichenVergeben: nur Kinder der eigenen Gruppen, die Zahl zählt nur die vergebenen', () => {
		// Ida ist ein Wichtel, Lena und Jonas sind Füchse.
		expect(kind('k-ida').gruppen).toContain('wichtel');
		expect(
			abzeichenVergeben('ab-test', ['k-lena', 'k-ida', 'k-jonas', 'gibt-es-nicht'], '2026-10-20')
		).toBe(1);
		expect(demo.abzeichen['k-ida']?.some((a) => a.id === 'ab-test')).toBe(true);
		expect(demo.abzeichen['k-lena']?.some((a) => a.id === 'ab-test')).toBe(false);
		expect(demo.abzeichen['k-jonas']?.some((a) => a.id === 'ab-test')).toBeFalsy();
		expect(demo.abzeichen['gibt-es-nicht']).toBeUndefined();
		expect(demo.protokoll.map((e) => e.kindId)).toEqual(['k-ida']);
	});

	it('kindZuordnen: eine GL nie, auch nicht in die eigene Gruppe; die Verwaltung schon', () => {
		const jakob = kind('k-jakob');
		jakob.gruppen = [];
		expect(kindZuordnen('k-jakob', 'wichtel')).toBe(false);
		expect(jakob.gruppen).toEqual([]);
		expect(demo.protokoll).toHaveLength(0);

		demo.rolle = 'eltern';
		expect(kindZuordnen('k-jakob', 'wichtel')).toBe(false);
		expect(demo.protokoll).toHaveLength(0);

		demo.rolle = 'leitung';
		demo.ichId = 'p-theresa';
		expect(kindZuordnen('k-jakob', 'wichtel')).toBe(true);
	});

	it('die eigene Gruppe und die Verwaltung bleiben frei', () => {
		demo.ichId = 'p-katrin';
		expect(einladungErneuern('k-lena', '2026-10-20')).not.toBeNull();
		expect(wechselVorschlagen('k-lena', 'fuechse', 'adler', '2026-10-20')).toBe(true);
		expect(ausGruppeNehmen('k-jonas', 'fuechse', '2026-10-20')).toBe(true);
		demo.ichId = 'p-theresa';
		expect(nichtMehrDabei('k-lena', 'fuechse', '2026-10-20')).toBe(true);
		expect(abzeichenVergeben('ab-test', ['k-ida', 'k-ben'], '2026-10-20')).toBe(2);
	});
});

describe('Fundbüro und Galerie: Rolle wird in der Aktion geprüft (P0)', () => {
	beforeEach(() => demoZuruecksetzen());

	const stand = () => JSON.stringify({ f: demo.fundstuecke, g: demo.fundGemeldet, a: demo.alben });

	it('Familien tragen nichts aus und ändern keine Album-Sichtbarkeit', () => {
		const vorher = stand();
		expect(fundAustragen('fs-1')).toBeNull();
		expect(albumSichtbarkeit('start', 'oeffentlich')).toBeNull();
		expect(stand()).toBe(vorher);
	});

	it('die Leitung meldet kein Fundstück als „gehört uns“', () => {
		demo.fundGemeldet.push('fs-2');
		demo.rolle = 'leitung';
		const vorher = stand();
		expect(fundMelden('fs-1')).toBeNull();
		fundMeldungZurueckziehen('fs-2');
		expect(stand()).toBe(vorher);
	});
});

describe('Demo-Zustand: Termin ändern (Rework P12b)', () => {
	// Stichtag fest im Prüffenster; f-1009/w-1009 liegen davor, f-1023 danach.
	const stichtag = '2026-10-20';
	const termin = (id: string) => demo.termine.find((t) => t.id === id)!;
	const aenderungsMeldungen = (id: string) =>
		demo.meldungen.filter((m) => m.id.startsWith(`termin:${id}:geaendert`));
	const eingabe = (id: string, aenderung: Partial<TerminEingabe> = {}): TerminEingabe => ({
		...terminAlsEingabe(termin(id)),
		...aenderung
	});
	const kommend = () =>
		demo.termine.find(
			(t) => t.gruppe === 'fuechse' && !t.aktionId && t.start.slice(0, 10) >= stichtag
		)!;

	beforeEach(() => {
		demoZuruecksetzen();
		demo.rolle = 'leitung';
		demo.ichId = 'p-katrin'; // GL der Füchse
	});

	it('ändert die Felder, die Gruppe bleibt', () => {
		const id = kommend().id;
		expect(
			terminAendern(
				id,
				eingabe(id, {
					titel: '  Basteln  ',
					beginn: '15:00',
					ende: '16:30',
					ort: 'Pfarrsaal',
					hinweis: 'Schere mitnehmen'
				}),
				stichtag
			)
		).toBe(true);
		const t = termin(id);
		expect(t.titel).toBe('Basteln');
		expect(t.start.slice(11)).toBe('15:00');
		expect(t.ende?.slice(11)).toBe('16:30');
		expect(t.ort).toBe('Pfarrsaal');
		expect(t.hinweis).toBe('Schere mitnehmen');
		expect(t.gruppe).toBe('fuechse');
	});

	it('lehnt Aktionstermine, fehlendes Recht und ungültige Eingaben ab', () => {
		demo.ichId = 'p-theresa'; // auch die Verwaltung nicht
		expect(terminAendern('a-1107', eingabe('a-1107', { titel: 'Anders' }), stichtag)).toBe(false);
		expect(termin('a-1107').titel).toBe('Herbstausflug Tierpark');

		demo.ichId = 'p-katrin';
		const id = kommend().id;
		expect(terminAendern(id, eingabe(id, { titel: '' }), stichtag)).toBe(false);
		demo.personen.find((p) => p.id === 'p-katrin')!.eingeschraenkt = ['planen'];
		expect(terminAendern(id, eingabe(id, { titel: 'Anders' }), stichtag)).toBe(false);
		expect(termin(id).titel).not.toBe('Anders');
	});

	it('außerhalb der Leitung und für fremde Gruppen nie', () => {
		demo.rolle = 'eltern';
		const id = kommend().id;
		expect(terminAendern(id, eingabe(id, { titel: 'Anders' }), stichtag)).toBe(false);
		demo.rolle = 'leitung';
		// Wichtel leitet Katrin nicht (Stichtag davor, damit der Termin kommend ist).
		expect(terminAendern('w-1016', eingabe('w-1016', { titel: 'X' }), '2026-10-01')).toBe(false);
		expect(termin('w-1016').titel).toBe('Gruppenstunde Wichtel');
	});

	it('vergangen: GL nicht, Verwaltung schon, die Anwesenheit bleibt', () => {
		expect(terminAendern('f-1009', eingabe('f-1009', { ort: 'Pfarrsaal' }), stichtag)).toBe(false);
		demo.ichId = 'p-theresa';
		const vorher = [...demo.anwesenheit['w-1009']];
		expect(terminAendern('w-1009', eingabe('w-1009', { beginn: '17:00' }), stichtag)).toBe(true);
		expect(termin('w-1009').start).toBe('2026-10-09T17:00');
		expect(demo.anwesenheit['w-1009']).toEqual(vorher);
		// Ein kommender Termin darf auch für die Verwaltung nicht in die Vergangenheit.
		const id = kommend().id;
		expect(terminAendern(id, eingabe(id, { datum: '2026-10-01' }), stichtag)).toBe(false);
	});

	it('meldet nur bei Datum, Zeit oder Ort, je Änderung mit eigener ID', () => {
		const id = kommend().id;
		terminAendern(id, eingabe(id, { titel: 'Neuer Titel', hinweis: 'Etwas' }), stichtag);
		expect(aenderungsMeldungen(id)).toHaveLength(0);

		terminAendern(id, eingabe(id, { ort: 'Pfarrsaal' }), stichtag);
		terminAendern(id, eingabe(id, { beginn: '15:30' }), stichtag);
		const meldungen = aenderungsMeldungen(id);
		expect(meldungen).toHaveLength(2);
		expect(new Set(meldungen.map((m) => m.id)).size).toBe(2);
		expect(meldungen[1].text).toMatch(/^Neuer Titel: neu am .+, 15:30, Pfarrsaal$/);
		expect(meldungen[1].an).toEqual(kennungenFuerTermin(id));
		expect(meldungen[1].an.length).toBeGreaterThan(0);
	});

	it('Absage zurücknehmen lässt Änderungsmeldungen stehen, Löschen räumt alle weg', () => {
		const id = terminAnlegen(
			{
				titel: 'Sonderstunde',
				datum: '2026-11-20',
				beginn: '16:00',
				ende: '',
				ort: 'Pfarrheim',
				hinweis: ''
			},
			'fuechse'
		)!;
		terminAendern(id, eingabe(id, { ort: 'Pfarrsaal' }), stichtag);
		terminAbsagen(id);
		absageZuruecknehmen(id);
		expect(aenderungsMeldungen(id)).toHaveLength(1);
		expect(terminLoeschen(id)).toBe(true);
		expect(demo.meldungen.some((m) => m.id.startsWith(`termin:${id}:`))).toBe(false);
	});
});
