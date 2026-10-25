/**
 * Fester Protokoll-Verlauf der Fantasiedaten (Spez. §6, Paket 6): nur
 * lesen, nie verändert. Getrennt vom laufenden `demo.protokoll`, weil rund
 * 200 bestehende Tests auf dessen Länge/letzten Eintrag zählen (siehe Plan).
 * Zeiten über `Date.UTC(...)` zur Mittagszeit, damit `tagSchluessel` nicht
 * von der Zeitzone der ausführenden Maschine abhängt.
 *
 * Fenster, geprüft für jeden Demo-Stichtag 13.10.–12.12.2026:
 * - live: Tage zwischen 13.12.2025 und 12.10.2026.
 * - Archiv: Tage im Bereich [12.12.2022, 13.10.2025) (frühestens 12.12.2022,
 *   spätestens 12.10.2025).
 * - löschbar: vor dem 13.10.2022.
 */
import type { ProtokollEintrag } from '../verwaltung/modell';

const mittag = (jahr: number, monat: number, tag: number, minute = 0): number =>
	Date.UTC(jahr, monat - 1, tag, 12, minute);

let n = 0;
const id = () => `pr-s${++n}`;

/** Katrin Huber öffnet an einem Lager-Tag (18.07.2026) die Notfallkarten mehrerer Füchse-Kinder. */
const lagerTag = (jahr: number, monat: number, tag: number) => mittag(jahr, monat, tag);

const notfallkarte = (minute: number, kindId: string, kindName: string): ProtokollEintrag => ({
	id: id(),
	zeit: lagerTag(2026, 7, 18) + minute * 60_000,
	wer: 'p-katrin',
	werName: 'Katrin',
	aktion: 'notfallkarte-geoeffnet',
	kindId,
	kindName,
	gruppeIds: ['fuechse'],
	gruppenNamen: ['Füchse']
});

const abzeichenWichtel = (minute: number, kindId: string, kindName: string): ProtokollEintrag => ({
	id: id(),
	zeit: mittag(2026, 8, 1, minute),
	wer: 'p-sarah',
	werName: 'Sarah',
	aktion: 'abzeichen-vergeben',
	kindId,
	kindName,
	gruppeIds: ['wichtel'],
	gruppenNamen: ['Wichtel'],
	abzeichenId: 'martinsfest'
});

/** Live für jeden Demo-Stichtag (13.10.–12.12.2026). */
const live: ProtokollEintrag[] = [
	// Katrin öffnet 6 Notfallkarten verschiedener Füchse-Kinder am Lager-Tag → Bündel.
	notfallkarte(0, 'k-anna', 'Anna Bauer'),
	notfallkarte(1, 'k-ben', 'Ben Huber'),
	notfallkarte(2, 'k-clara', 'Clara Leitner'),
	notfallkarte(3, 'k-david', 'David Wagner'),
	notfallkarte(4, 'k-emma', 'Emma Pichler'),
	notfallkarte(5, 'k-jonas', 'Jonas Berger'),

	// Sarah vergibt 3 Abzeichen bei den Wichteln an einem Tag → Bündel.
	abzeichenWichtel(0, 'k-ida', 'Ida Gruber'),
	abzeichenWichtel(1, 'k-jakob', 'Jakob Steiner'),
	abzeichenWichtel(2, 'k-lea', 'Lea Hofer'),

	// Johanna (Admin): GL ernennen, Rechte ändern, Löschung bestätigen (heikle Zeilen).
	{
		id: id(),
		zeit: mittag(2026, 5, 10),
		wer: 'p-johanna',
		werName: 'Johanna',
		aktion: 'gl-ernannt',
		gruppeId: 'adler',
		gruppeName: 'Adler',
		zielPersonId: 'p-maria',
		zielPersonName: 'Maria'
	},
	{
		id: id(),
		zeit: mittag(2026, 5, 11),
		wer: 'p-johanna',
		werName: 'Johanna',
		aktion: 'rechte-geaendert',
		zielPersonId: 'p-lukas',
		zielPersonName: 'Lukas'
	},
	{
		// Kein Kind-Schnappschuss (die Löschung liegt lange zurück, das
		// Modell speichert ohnehin nie, welches Kind betroffen war, siehe
		// `protokollSatz`: fehlt der Schnappschuss, steht „ein Kind“).
		id: id(),
		zeit: mittag(2026, 5, 12),
		wer: 'p-johanna',
		werName: 'Johanna',
		aktion: 'loeschung-bestaetigt'
	},

	// Theresa (Verantwortliche) legt eine Gruppe an.
	{
		id: id(),
		zeit: mittag(2026, 1, 15),
		wer: 'p-theresa',
		werName: 'Theresa',
		aktion: 'gruppe-angelegt',
		gruppeId: 'adler',
		gruppeName: 'Adler'
	},

	// Mindestens 3 Einträge zu Lena Berger, damit das Kind-Protokoll etwas zeigt.
	{
		id: id(),
		zeit: mittag(2026, 2, 1),
		wer: 'p-katrin',
		werName: 'Katrin',
		aktion: 'vorschlag-gemacht',
		kindId: 'k-lena',
		kindName: 'Lena Berger',
		gruppeIds: ['fuechse'],
		gruppenNamen: ['Füchse']
	},
	// Eltern Berger bestätigen den Vorschlag.
	{
		id: id(),
		zeit: mittag(2026, 2, 3),
		wer: 'k-familie-berger',
		werName: 'Familie Berger',
		aktion: 'vorschlag-bestaetigt',
		kindId: 'k-lena',
		kindName: 'Lena Berger',
		gruppeIds: ['fuechse'],
		gruppenNamen: ['Füchse']
	},
	{
		id: id(),
		zeit: mittag(2026, 2, 10),
		wer: 'p-katrin',
		werName: 'Katrin',
		aktion: 'abzeichen-vergeben',
		kindId: 'k-lena',
		kindName: 'Lena Berger',
		gruppeIds: ['fuechse'],
		gruppenNamen: ['Füchse'],
		abzeichenId: 'rallye'
	},

	// Max Eders Eltern beantragen die Löschung (passt zur Löschanfrage aus
	// den Startdaten, `startLoeschanfragen`: `datum: '2026-09-10'`).
	{
		id: id(),
		zeit: mittag(2026, 9, 10),
		wer: 'k-familie-eder',
		werName: 'Familie Eder',
		aktion: 'loeschung-beantragt',
		kindId: 'k-max',
		kindName: 'Max Eder',
		gruppeIds: ['wichtel'],
		gruppenNamen: ['Wichtel']
	}
];

/** Archiv für jeden Demo-Stichtag: [12.12.2022, 13.10.2025), 4 Einträge, davon 1 zu Lena Berger. */
const archiv: ProtokollEintrag[] = [
	{
		id: id(),
		zeit: mittag(2024, 3, 10),
		wer: 'p-katrin',
		werName: 'Katrin',
		aktion: 'notfallkarte-geoeffnet',
		kindId: 'k-lena',
		kindName: 'Lena Berger',
		gruppeIds: ['fuechse'],
		gruppenNamen: ['Füchse']
	},
	{
		id: id(),
		zeit: mittag(2024, 5, 1),
		wer: 'p-katrin',
		werName: 'Katrin',
		aktion: 'abzeichen-vergeben',
		kindId: 'k-ben',
		kindName: 'Ben Huber',
		gruppeIds: ['fuechse'],
		gruppenNamen: ['Füchse'],
		abzeichenId: 'lager-1'
	},
	{
		id: id(),
		zeit: mittag(2023, 9, 1),
		wer: 'p-katrin',
		werName: 'Katrin',
		aktion: 'kind-angelegt',
		kindId: 'k-anna',
		kindName: 'Anna Bauer',
		gruppeIds: ['fuechse'],
		gruppenNamen: ['Füchse']
	},
	{
		id: id(),
		zeit: mittag(2023, 2, 14),
		wer: 'p-sarah',
		werName: 'Sarah',
		aktion: 'gruppencode-erstellt',
		gruppeId: 'wichtel',
		gruppeName: 'Wichtel'
	}
];

/** Löschbar für jeden Demo-Stichtag: vor dem 13.10.2022, 3 Einträge. */
const loeschbar: ProtokollEintrag[] = [
	{
		id: id(),
		zeit: mittag(2021, 5, 1),
		wer: 'p-katrin',
		werName: 'Katrin',
		aktion: 'notfallkarte-geoeffnet',
		kindId: 'k-david',
		kindName: 'David Wagner',
		gruppeIds: ['fuechse'],
		gruppenNamen: ['Füchse']
	},
	{
		id: id(),
		zeit: mittag(2020, 8, 15),
		wer: 'p-katrin',
		werName: 'Katrin',
		aktion: 'abzeichen-vergeben',
		kindId: 'k-clara',
		kindName: 'Clara Leitner',
		gruppeIds: ['fuechse'],
		gruppenNamen: ['Füchse'],
		abzeichenId: 'sternsingen'
	},
	{
		id: id(),
		zeit: mittag(2019, 11, 20),
		wer: 'p-katrin',
		werName: 'Katrin',
		aktion: 'kind-angelegt',
		kindId: 'k-jonas',
		kindName: 'Jonas Berger',
		gruppeIds: ['fuechse'],
		gruppenNamen: ['Füchse']
	}
];

/**
 * Fester Verlauf der Fantasiedaten (nur lesen). IDs `pr-s1` … Liste und jeder
 * einzelne Eintrag sind eingefroren (`Object.freeze`), damit eine
 * versehentliche Mutation (z. B. über `alleProtokollEintraege()`) sofort im
 * Entwicklungsmodus auffällt statt den Startverlauf stillschweigend zu
 * verändern.
 */
export const startProtokollVerlauf: readonly ProtokollEintrag[] = Object.freeze(
	[...live, ...archiv, ...loeschbar].map((e) => Object.freeze(e))
);
