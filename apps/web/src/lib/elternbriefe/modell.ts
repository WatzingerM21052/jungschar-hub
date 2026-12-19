/**
 * Elternbriefe (Block F1, 19.12.2026): Typen und feste Beschreibungen.
 *
 * Ein Brief besteht aus Bausteinen. Texte enthalten Platzhalter wie `{Ort}`,
 * die sich aus dem Bezug (Aktion, Lager) und den Empfängergruppen füllen
 * (`platzhalter.ts`). Briefe gehen immer an ganze Gruppen, nie an einzelne
 * Kinder (Konzept Kap. 7.1). Reines Modul ohne Zustand.
 */
import type { IconName } from '../icons';
import type { PlatzhalterId } from './platzhalter';

export type BriefVorlageId =
	'lager' | 'aktion' | 'elternabend' | 'jahr' | 'erinnerung' | 'dank' | 'zahlung' | 'foto';

export type Bezug = { art: 'aktion'; id: string } | { art: 'keiner' };

/** Felder des Eckdaten-Kastens. */
export type EckFeld =
	'wann' | 'wo' | 'abfahrt' | 'rueckkehr' | 'kosten' | 'anmeldeschluss' | 'fuer' | 'telefon';

export type Baustein =
	| { k: string; art: 'text'; text: string }
	| { k: string; art: 'eckdaten'; felder: EckFeld[] }
	| { k: string; art: 'packliste' }
	| { k: string; art: 'ablauf' }
	| { k: string; art: 'termine'; von: string; bis: string }
	| { k: string; art: 'team' }
	| { k: string; art: 'rueckmeldung'; frage: string }
	| { k: string; art: 'foto' }
	| { k: string; art: 'gruss'; text: string };

export type BausteinArt = Baustein['art'];

export type Elternbrief = {
	id: string;
	vorlage: BriefVorlageId;
	titel: string;
	bezug: Bezug;
	/** Gruppen-IDs der Empfänger oder alle Gruppen der Jungschar. */
	gruppen: string[] | 'alle';
	bausteine: Baustein[];
	/**
	 * Von der Leitung eingetragene Werte für Platzhalter, z. B. das Telefon im
	 * Lager. Gehen vor den Werten aus den Daten.
	 */
	werte?: Partial<Record<PlatzhalterId, string>>;
	/** ISO, lokale Zeit. */
	erstellt: string;
	von: string;
	vonId: string;
	/** Gesetzt = verschickt, danach unveränderlich. */
	verschickt?: { zeit: string; von: string; vonId: string };
};

export type BausteinInfo = {
	name: string;
	icon: IconName;
	/** Ein Satz für das Menü „Baustein einfügen“. */
	hilfe: string;
	/** Braucht eine Aktion als Bezug (Daten kommen von dort). */
	nurMitAktion?: boolean;
};

export const BAUSTEIN_ARTEN: Record<BausteinArt, BausteinInfo> = {
	text: { name: 'Text', icon: 'type', hilfe: 'Ein Absatz, mit Platzhaltern wie {Ort}' },
	eckdaten: {
		name: 'Eckdaten',
		icon: 'calendar-days',
		hilfe: 'Wann, wo, Kosten und Anmeldeschluss in einem Kasten',
		nurMitAktion: true
	},
	packliste: {
		name: 'Packliste',
		icon: 'backpack',
		hilfe: 'Aus der Kinder-Packliste des Lagers oder „Bitte mitnehmen“',
		nurMitAktion: true
	},
	ablauf: {
		name: 'Ablauf',
		icon: 'clock',
		hilfe: 'Die Tage des Lagers oder der Ablauf der Aktion',
		nurMitAktion: true
	},
	termine: {
		name: 'Termine',
		icon: 'calendar-clock',
		hilfe: 'Termine der Gruppen aus dem Kalender'
	},
	team: { name: 'Leitungsteam', icon: 'users-round', hilfe: 'Wer die Gruppen leitet' },
	rueckmeldung: {
		name: 'Anmeldung',
		icon: 'scissors',
		hilfe: 'In der App ein Knopf zur Anmeldung, auf Papier ein Abschnitt zum Abtrennen',
		nurMitAktion: true
	},
	foto: {
		name: 'Foto-Einwilligung',
		icon: 'camera',
		hilfe: 'In der App ein Link zu den Einwilligungen, auf Papier zum Ankreuzen'
	},
	gruss: { name: 'Gruß', icon: 'pen-line', hilfe: 'Schlusssatz und Unterschrift der Leitung' }
};

/** Reihenfolge im Menü „Baustein einfügen“. */
export const BAUSTEIN_REIHENFOLGE: readonly BausteinArt[] = [
	'text',
	'eckdaten',
	'ablauf',
	'packliste',
	'termine',
	'team',
	'rueckmeldung',
	'foto',
	'gruss'
];

export type VorlageInfo = {
	name: string;
	/** Ein Satz: wofür die Vorlage gedacht ist. */
	zweck: string;
	icon: IconName;
	/**
	 * Welcher Bezug passt: `lager` nur Lager, `aktion` jede Aktion (Pflicht),
	 * `beliebig` mit oder ohne Aktion, `keiner` nie eine Aktion.
	 */
	bezug: 'lager' | 'aktion' | 'beliebig' | 'keiner';
};

export const VORLAGEN: Record<BriefVorlageId, VorlageInfo> = {
	lager: {
		name: 'Lagerbrief',
		zweck: 'Einladung zum Lager mit Eckdaten, Tagen, Packliste und Anmeldung',
		icon: 'aktionen',
		bezug: 'lager'
	},
	aktion: {
		name: 'Einladung zur Aktion',
		zweck: 'Für Ausflug, Sternsingen oder Fest: wann, wo, was mitnehmen',
		icon: 'megaphone',
		bezug: 'aktion'
	},
	elternabend: {
		name: 'Einladung zum Elternabend',
		zweck: 'Termin, Ort und worüber ihr reden wollt',
		icon: 'users',
		bezug: 'keiner'
	},
	jahr: {
		name: 'Jahresbrief',
		zweck: 'Zum Start ins Jungscharjahr: Team, Termine, der Hub',
		icon: 'sunrise',
		bezug: 'keiner'
	},
	erinnerung: {
		name: 'Erinnerung vor dem Start',
		zweck: 'Kurz vorher: Abfahrt, Rückkehr und Packliste',
		icon: 'bell',
		bezug: 'aktion'
	},
	dank: {
		name: 'Dank und Rückblick',
		zweck: 'Nach Aktion oder Lager: danke sagen und erzählen',
		icon: 'heart',
		bezug: 'beliebig'
	},
	zahlung: {
		name: 'Zahlungserinnerung',
		zweck: 'Freundlich an den Beitrag erinnern, an alle, ohne Namen',
		icon: 'coins',
		bezug: 'aktion'
	},
	foto: {
		name: 'Foto-Einwilligung',
		zweck: 'Erklären, wofür ihr Fotos verwendet, und um Zustimmung bitten',
		icon: 'camera',
		bezug: 'keiner'
	}
};

/** Reihenfolge der Vorlagen-Galerie. */
export const VORLAGEN_REIHENFOLGE: readonly BriefVorlageId[] = [
	'lager',
	'aktion',
	'erinnerung',
	'dank',
	'elternabend',
	'jahr',
	'foto',
	'zahlung'
];

export const ECK_NAMEN: Record<EckFeld, string> = {
	wann: 'Wann',
	wo: 'Wo',
	abfahrt: 'Abfahrt',
	rueckkehr: 'Rückkehr',
	kosten: 'Kosten',
	anmeldeschluss: 'Anmelden bis',
	fuer: 'Für wen',
	telefon: 'Im Notfall'
};

export const ECK_ICONS: Record<EckFeld, IconName> = {
	wann: 'calendar-days',
	wo: 'map-pin',
	abfahrt: 'arrow-right',
	rueckkehr: 'arrow-left',
	kosten: 'coins',
	anmeldeschluss: 'calendar-clock',
	fuer: 'users',
	telefon: 'phone'
};

/** Alle Eckfelder in der Reihenfolge des Kastens. */
export const ECK_REIHENFOLGE: readonly EckFeld[] = [
	'wann',
	'wo',
	'abfahrt',
	'rueckkehr',
	'kosten',
	'anmeldeschluss',
	'fuer',
	'telefon'
];
