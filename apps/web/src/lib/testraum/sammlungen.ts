/**
 * Welche Teile des Zustands der Testraum am Server speichert und woran man
 * einen Datensatz erkennt (Entscheidung 0005). Ein Test vergleicht die Liste
 * mit `startzustand()` und mit der Liste der API.
 */
type Satzwert = Record<string, unknown>;
export type Regel =
	/** Liste; `id` macht den Schlüssel eines Eintrags. */
	| { form: 'liste'; id: (x: never) => string }
	/** Objekt: je Eintrag ein Datensatz. */
	| { form: 'objekt' }
	/** Ein einzelner Wert. */
	| { form: 'wert' };

const objekt: Regel = { form: 'objekt' };
const wert: Regel = { form: 'wert' };
const texte: Regel = { form: 'liste', id: (x: string) => x };
const mitId: Regel = { form: 'liste', id: (x: { id: string }) => x.id };
const nach = (...felder: string[]): Regel => ({
	form: 'liste',
	id: (x: Satzwert) =>
		felder.map((f) => f.split('.').reduce<unknown>((o, k) => (o as Satzwert)?.[k], x)).join('|')
});

/** Gehört zu diesem Gerät und dieser Anmeldung, nie zum Server. */
export const NUR_GERAET = ['rolle', 'hauptrolle', 'ichId', 'kontoId', 'kind'] as const;

/**
 * Was auch ein echtes Konto bekommt (Entscheidung 0014): Inhalte ohne
 * Personen. Alles andere bleibt dort leer, auch jede neue Sammlung.
 */
export const INHALTE: readonly string[] = [
	'abzeichenKatalog',
	'gruppenstunden',
	'rezepte',
	'rezeptSammlungen',
	'spiele',
	'spielgeschichten'
];

/**
 * Was der echte Betrieb am Server speichert (Entscheidung 0015). Dieselbe
 * Liste steht in `apps/api/src/sammlungen.ts`, ein Test vergleicht beide.
 */
export const BETRIEB_SAMMLUNGEN: readonly string[] = [
	...INHALTE,
	'abgesagt',
	'aktionen',
	'eigeneTermine',
	'elternabende',
	'elternbriefe',
	'lagerorga',
	'lagerplaene',
	'materialkiste',
	'termine',
	'termineGeloescht'
];

/**
 * Große Datensätze, an denen mehrere gleichzeitig arbeiten: Änderungen werden
 * Stelle für Stelle zusammengeführt (Entscheidung 0022).
 */
export const VERSCHMELZEN: ReadonlySet<string> = new Set(['lagerorga', 'lagerplaene']);

export const REGELN: Record<string, Regel> = {
	abgesagt: texte,
	abzeichen: objekt,
	abzeichenKatalog: mitId,
	aktionAbmeldungen: nach('aktionId', 'kindId'),
	aktionAnmeldungen: nach('aktionId', 'kindId'),
	aktionBeitraege: nach('aktionId', 'ding', 'kindId'),
	aktionFahrten: nach('aktionId', 'kindId'),
	aktionen: mitId,
	aktionTeams: nach('aktionId', 'kindId'),
	alben: mitId,
	anwesenheit: objekt,
	aufloesungen: mitId,
	ausgaben: mitId,
	benachrichtigung: objekt,
	briefBestaetigt: objekt,
	briefeZurueckgezogen: nach('brief.id'),
	dienstwochen: mitId,
	eigeneTermine: texte,
	einladungen: nach('code'),
	einteilungen: mitId,
	elternabende: mitId,
	elternabendZusagen: objekt,
	elternbriefe: mitId,
	fundErledigt: nach('stueck.id'),
	fundGemeldet: texte,
	fundGemeldetVon: objekt,
	fundstuecke: mitId,
	gelesenJe: objekt,
	gruppen: mitId,
	gruppenCodes: nach('code'),
	gruppenstunden: mitId,
	infoBestaetigt: objekt,
	infos: mitId,
	infosZurueckgezogen: nach('info.id'),
	kinder: mitId,
	konten: mitId,
	lagerorga: objekt,
	lagerplaene: objekt,
	loeschanfragen: mitId,
	materialkiste: objekt,
	meldungen: mitId,
	minisAbschiede: mitId,
	minisAnwesenheit: nach('gottesdienstId'),
	minisEntwurf: wert,
	minisEntwurfText: objekt,
	minisErinnerung: objekt,
	minisExtras: nach('terminId'),
	minisFamilien: objekt,
	minisFerien: mitId,
	minisFerienAbfragen: mitId,
	minisFuehrerschein: wert,
	minisGeaendert: texte,
	minisGewaender: mitId,
	minisGewandMeldungen: mitId,
	minisGewandVerlauf: nach('miniId', 'am', 'id'),
	minisMerkmale: objekt,
	minisMerkmalVerlauf: nach('miniId', 'am', 'art', 'id'),
	minisPatrone: wert,
	minisProbenAntworten: nach('terminId', 'miniId'),
	minisVertretungenZurueck: mitId,
	minisVorDienstText: wert,
	papierkorb: mitId,
	personen: mitId,
	protokoll: mitId,
	protokollArchivGeloeschtBis: wert,
	rezepte: mitId,
	rezeptSammlungen: mitId,
	spiele: mitId,
	spielgeschichten: mitId,
	termine: mitId,
	termineGeloescht: nach('termin.id'),
	uebergaben: mitId,
	umfragen: mitId,
	umfrageStimmen: nach('umfrageId', 'kontoId'),
	vertretungen: mitId,
	wartend: mitId,
	wechsel: mitId,
	zeitraeume: mitId
};
