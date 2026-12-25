/**
 * Fantasie-Termine Oktober–Dezember 2026 (Testversion). Gruppenstunden der
 * Füchse und Pfarrgottesdienste reichen bis nach dem 12.12., damit an jedem
 * Stichtag des Prüffensters (13.10.–12.12.) noch welche anstehen.
 *
 * P9a: Die Gottesdienste (`gottesdienst: true`) reichen bis Mitte Jänner, damit
 * der Minis-Plan ab dem 11.10. (13 Wochen) in jeder Woche Gottesdienste hat:
 * dazu ein paar Werktagsmessen, Allerseelen und Mariä Empfängnis als
 * Feiertage und die Weihnachtswoche. Die Adventkranzsegnung (Samstag) zählt
 * bewusst nicht als Gottesdienst, Christkönig (Pfarre, Sonntag) schon.
 */
import { geraet } from '../testraum/art';
export type Sondergruppe = 'minis' | 'pfarre' | 'aktion' | 'eltern';
/** Jungschar-Gruppen-ID (aus demo.gruppen) oder eine Sondergruppe. */
export type Gruppe = string;
export const sondergruppen: Record<Sondergruppe, { name: string; marke: string }> = {
	minis: { name: 'Minis', marke: 'Minis' },
	pfarre: { name: 'Pfarre', marke: 'Pfarre' },
	aktion: { name: 'Aktionen', marke: 'Aktion' },
	/** Block F2: Elternabende, nur für Familien und Leitung (`abendKalender.ts`). */
	eltern: { name: 'Elternabende', marke: 'Elternabend' }
};

export type KalenderTermin = {
	id: string;
	start: string; // ISO, lokale Zeit
	ende?: string;
	titel: string;
	ort: string;
	gruppe: Gruppe;
	/** Nur bei Aktionen: angemeldete Kinder (IDs). Sonst über die Gruppe. */
	fuer?: string[];
	hinweis?: string;
	aktionId?: string;
	/**
	 * Ein Gottesdienst, zu dem das Minis-Team der Woche kommt (P9a, E-P9a-4):
	 * ein eigenes Merkmal statt eines Titelvergleichs.
	 */
	gottesdienst?: true;
	/** Feiertag (z. B. Allerheiligen): steht im Minis-Plan rot in der Woche. */
	feiertag?: true;
	/** P9f2a: Extra-Dienst der Minis (Dienst-Börse); Meldungen in `demo.minisExtras`. */
	extra?: true;
	/** P9f2a: Probe oder Mini-Stunde der Minis; Antworten in `demo.minisProbenAntworten`. */
	probe?: 'probe' | 'ministunde';
	/**
	 * Wochenplan (Block C, 14.12.): welche Idee aus der Ideenkiste an diesem
	 * Termin dran ist. Nur für die Leitung sichtbar (`wochenplan.svelte.ts`).
	 */
	programm?: TerminProgramm;
	/**
	 * Block F2: Termin eines Elternabends. Abgeleitet aus der Planung, nicht
	 * im Kalender bearbeitbar (`elternbriefe/abendKalender.ts`).
	 */
	elternabendId?: string;
};

export type TerminProgramm = { art: 'gruppenstunde' | 'spielgeschichte'; id: string };

/** Ein Gottesdienst der Pfarrkirche, zu dem die Minis kommen (P9a). */
const messe = (
	id: string,
	start: string,
	titel: string,
	extra: Partial<KalenderTermin> = {}
): KalenderTermin => ({
	id,
	start,
	titel,
	ort: 'Pfarrkirche',
	gruppe: 'minis',
	gottesdienst: true,
	...extra
});

export const termine: KalenderTermin[] = [
	{
		id: 'f-1009',
		start: '2026-10-09T16:00',
		ende: '2026-10-09T17:30',
		titel: 'Gruppenstunde Füchse',
		ort: 'Pfarrheim',
		gruppe: 'fuechse'
	},
	{
		id: 'w-1009',
		start: '2026-10-09T17:30',
		ende: '2026-10-09T18:30',
		titel: 'Gruppenstunde Wichtel',
		ort: 'Pfarrheim',
		gruppe: 'wichtel'
	},
	// P9a: erster Sonntag des Minis-Plans, liegt vor jedem Stichtag.
	messe('m-1011', '2026-10-11T09:30', 'Pfarrgottesdienst'),
	{
		id: 'f-1016',
		start: '2026-10-16T16:00',
		ende: '2026-10-16T17:30',
		titel: 'Gruppenstunde Füchse',
		ort: 'Pfarrheim',
		gruppe: 'fuechse',
		hinweis: 'Hausschuhe mitnehmen'
	},
	{
		id: 'w-1016',
		start: '2026-10-16T17:30',
		ende: '2026-10-16T18:30',
		titel: 'Gruppenstunde Wichtel',
		ort: 'Pfarrheim',
		gruppe: 'wichtel'
	},
	{
		id: 'm-1017',
		start: '2026-10-17T10:00',
		ende: '2026-10-17T11:00',
		titel: 'Mini-Probe',
		ort: 'Pfarrkirche',
		gruppe: 'minis'
	},
	{
		id: 'm-1018',
		start: '2026-10-18T09:30',
		titel: 'Pfarrgottesdienst',
		ort: 'Pfarrkirche',
		gruppe: 'minis',
		gottesdienst: true,
		hinweis: '9:10 in der Sakristei'
	},
	messe('m-1021', '2026-10-21T18:30', 'Abendmesse'),
	{
		id: 'f-1023',
		start: '2026-10-23T16:00',
		ende: '2026-10-23T17:30',
		titel: 'Herbstwerkstatt',
		ort: 'Pfarrheim',
		gruppe: 'fuechse',
		hinweis: 'Alte Kleidung anziehen'
	},
	{
		id: 'm-1025',
		start: '2026-10-25T09:30',
		titel: 'Pfarrgottesdienst',
		ort: 'Pfarrkirche',
		gruppe: 'minis',
		gottesdienst: true
	},
	{
		id: 'm-1101',
		start: '2026-11-01T14:00',
		titel: 'Allerheiligen mit Friedhofsgang',
		ort: 'Pfarrkirche',
		gruppe: 'minis',
		gottesdienst: true,
		feiertag: true
	},
	messe('m-1102', '2026-11-02T18:30', 'Allerseelen', { feiertag: true }),
	{
		id: 'a-1107',
		start: '2026-11-07T08:30',
		ende: '2026-11-07T17:00',
		titel: 'Herbstausflug Tierpark',
		ort: 'Treffpunkt Kirchenplatz',
		gruppe: 'aktion',
		fuer: ['k-lena'],
		aktionId: 'herbstausflug'
	},
	{
		id: 'm-1108',
		start: '2026-11-08T09:30',
		titel: 'Pfarrgottesdienst',
		ort: 'Pfarrkirche',
		gruppe: 'minis',
		gottesdienst: true
	},
	{
		id: 'p-1111',
		start: '2026-11-11T17:00',
		titel: 'Martinsfest mit Laternenumzug',
		ort: 'Kirchenplatz',
		gruppe: 'pfarre',
		hinweis: 'Laterne aus der Herbstwerkstatt'
	},
	{
		id: 'f-1113',
		start: '2026-11-13T16:00',
		ende: '2026-11-13T17:30',
		titel: 'Gruppenstunde Füchse',
		ort: 'Pfarrheim',
		gruppe: 'fuechse'
	},
	{
		id: 'm-1115',
		start: '2026-11-15T09:30',
		titel: 'Pfarrgottesdienst',
		ort: 'Pfarrkirche',
		gruppe: 'minis',
		gottesdienst: true
	},
	messe('m-1118', '2026-11-18T18:30', 'Abendmesse'),
	{
		id: 'f-1120',
		start: '2026-11-20T16:00',
		ende: '2026-11-20T17:30',
		titel: 'Gruppenstunde Füchse',
		ort: 'Pfarrheim',
		gruppe: 'fuechse'
	},
	{
		id: 'p-1122',
		start: '2026-11-22T09:30',
		titel: 'Christkönig: Aufnahme neuer Jungscharkinder und Minis',
		ort: 'Pfarrkirche',
		gruppe: 'pfarre',
		gottesdienst: true
	},
	{
		id: 'f-1127',
		start: '2026-11-27T16:00',
		ende: '2026-11-27T17:30',
		titel: 'Gruppenstunde Füchse',
		ort: 'Pfarrheim',
		gruppe: 'fuechse'
	},
	{
		id: 'p-1128',
		start: '2026-11-28T17:00',
		titel: 'Adventkranzsegnung',
		ort: 'Pfarrkirche',
		gruppe: 'pfarre'
	},
	{
		id: 'm-1129',
		start: '2026-11-29T09:30',
		titel: 'Pfarrgottesdienst',
		ort: 'Pfarrkirche',
		gruppe: 'minis',
		gottesdienst: true
	},
	{
		id: 'f-1204',
		start: '2026-12-04T16:00',
		ende: '2026-12-04T17:30',
		titel: 'Gruppenstunde Füchse',
		ort: 'Pfarrheim',
		gruppe: 'fuechse'
	},
	messe('m-1205', '2026-12-05T06:30', 'Rorate'),
	{
		id: 'm-1206',
		start: '2026-12-06T09:30',
		titel: 'Pfarrgottesdienst',
		ort: 'Pfarrkirche',
		gruppe: 'minis',
		gottesdienst: true
	},
	messe('m-1208', '2026-12-08T09:30', 'Mariä Empfängnis', { feiertag: true }),
	{
		id: 'f-1211',
		start: '2026-12-11T16:00',
		ende: '2026-12-11T17:30',
		titel: 'Gruppenstunde Füchse',
		ort: 'Pfarrheim',
		gruppe: 'fuechse'
	},
	{
		id: 'a-1212',
		start: '2026-12-12T14:00',
		ende: '2026-12-12T16:00',
		titel: 'Sternsinger-Probe',
		ort: 'Pfarrsaal',
		gruppe: 'aktion',
		fuer: ['k-lena', 'k-jonas'],
		aktionId: 'sternsingen-2027'
	},
	{
		id: 'm-1213',
		start: '2026-12-13T09:30',
		titel: 'Pfarrgottesdienst',
		ort: 'Pfarrkirche',
		gruppe: 'minis',
		gottesdienst: true
	},
	{
		id: 'f-1218',
		start: '2026-12-18T16:00',
		ende: '2026-12-18T17:30',
		titel: 'Gruppenstunde Füchse',
		ort: 'Pfarrheim',
		gruppe: 'fuechse'
	},
	// P9a: Weihnachtswoche (im Minis-Plan „für alle“) und die Wochen bis Mitte Jänner.
	messe('m-1220', '2026-12-20T09:30', 'Pfarrgottesdienst'),
	messe('m-1224', '2026-12-24T16:00', 'Heiliger Abend: Kindermette', { feiertag: true }),
	messe('m-1224n', '2026-12-24T22:00', 'Christmette', { feiertag: true }),
	messe('m-1225', '2026-12-25T09:30', 'Christtag', { feiertag: true }),
	messe('m-1226', '2026-12-26T09:30', 'Stefanitag', { feiertag: true }),
	messe('m-1227', '2026-12-27T09:30', 'Pfarrgottesdienst'),
	messe('m-0101', '2027-01-01T09:30', 'Neujahr', { feiertag: true }),
	messe('m-0103', '2027-01-03T09:30', 'Pfarrgottesdienst'),
	messe('m-0106', '2027-01-06T09:30', 'Heilige Drei Könige', { feiertag: true }),
	messe('m-0110', '2027-01-10T09:30', 'Pfarrgottesdienst')
];

/** Die Testdaten tragen die Stichtage vom 13.10. bis 12.12.2026 (R6). */
export const DEMO_ERSTER_STICHTAG = '2026-10-13';
export const DEMO_LETZTER_STICHTAG = '2026-12-12';
/** Länge des Kreislaufs nach dem Ende der Testdaten: 8 ganze Wochen. */
const DEMO_KREIS_TAGE = 56;

const utcTag = (tag: string) => {
	const [j, m, t] = tag.split('-').map(Number);
	return Date.UTC(j, m - 1, t);
};

/**
 * Stichtag für die Testversion: Liegt das echte Datum nach den Testdaten,
 * läuft die Demo in einem Kreis von 8 Wochen ab dem 13. Oktober 2026 weiter.
 * So bleibt der Stichtag immer in den Testdaten (alle Stichtage sind getestet),
 * der Wochentag stimmt mit dem echten überein, und die Demo wechselt täglich
 * wie im Echtbetrieb, statt auf einem Tag stehen zu bleiben.
 */
export function demoStichtag(echt: string): string {
	if (geraet.echt || echt <= DEMO_LETZTER_STICHTAG) return echt;
	const tage = Math.round((utcTag(echt) - utcTag(DEMO_ERSTER_STICHTAG)) / 86_400_000);
	const z = new Date(utcTag(DEMO_ERSTER_STICHTAG) + (tage % DEMO_KREIS_TAGE) * 86_400_000);
	return z.toISOString().slice(0, 10);
}

/**
 * Zeitpunkt `tage` Tage vor dem Stichtag um `stunde`:`minute` (lokale Zeit) als
 * ISO-Text. Für Startdaten, die an jedem Stichtag gleich frisch sein sollen
 * (R6): Infos, ausgeschriebene Aktionen, veröffentlichte Alben.
 */
export function zeitVor(heute: string, tage: number, stunde = 9, minute = 0): string {
	const [j, m, t] = heute.split('-').map(Number);
	return new Date(j, m - 1, t - tage, stunde, minute).toISOString();
}
