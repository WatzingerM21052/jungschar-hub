/**
 * Formular „Aktion anlegen und bearbeiten“: Eingabe, Prüfung und Umwandlung.
 * Reine Funktionen, der heutige Tag kommt von außen.
 */
import type { AktionDing } from './aktionBeitraege';
import type { AktionTeam } from './aktionTeams';
import type { AktionsMotiv } from './bilder';
import type { EigenesBild } from './eigenesBild';
import type { AktionDetail } from './demo/aktionen';
import { ZEIT, gueltigesDatum, type Fehler } from './eingaben';
import { tagPlus } from './leitung';

export const AKTION_GRENZEN = {
	titel: 60,
	kurz: 90,
	beschreibung: 1500,
	ort: 80,
	fuer: 60,
	kosten: 80,
	wann: 20,
	was: 140,
	mitbringen: 1500,
	plaetze: 1000
} as const;

export type Programmpunkt = AktionDetail['ablauf'][number];

export type AktionEingabe = {
	titel: string;
	kurz: string;
	beschreibung: string;
	art: 'aktion' | 'lager' | 'gruppen';
	/** Gruppen der Aktion, gepflegt auf ihrer Seite. Hier nur zum Mitnehmen. */
	teams?: AktionTeam[];
	/** Ebenso die Mitbringliste. */
	beitraege?: AktionDing[];
	vonTag: string; // JJJJ-MM-TT
	vonZeit: string; // HH:MM
	bisTag: string;
	bisZeit: string;
	anmeldeschluss: string;
	ort: string;
	fuer: string;
	kosten: string;
	plaetze: number | null;
	alterVon: number | null;
	alterBis: number | null;
	motiv: AktionsMotiv | EigenesBild;
	ablauf: Programmpunkt[];
	/** Eine Sache je Zeile. */
	mitbringen: string;
};

export const leereAktion = (): AktionEingabe => ({
	titel: '',
	kurz: '',
	beschreibung: '',
	art: 'aktion',
	vonTag: '',
	vonZeit: '09:00',
	bisTag: '',
	bisZeit: '16:00',
	anmeldeschluss: '',
	ort: '',
	fuer: 'Alle Gruppen',
	kosten: '',
	plaetze: 30,
	alterVon: 6,
	alterBis: 14,
	motiv: 'wandern',
	ablauf: [],
	mitbringen: ''
});

export const aktionAlsEingabe = (a: AktionDetail): AktionEingabe => ({
	titel: a.titel,
	kurz: a.kurz,
	beschreibung: a.beschreibung,
	art: a.art ?? 'aktion',
	...(a.teams ? { teams: a.teams.map((t) => ({ ...t })) } : {}),
	...(a.beitraege ? { beitraege: a.beitraege.map((d) => ({ ...d })) } : {}),
	vonTag: a.beginn.slice(0, 10),
	vonZeit: a.beginn.slice(11, 16),
	bisTag: a.ende.slice(0, 10),
	bisZeit: a.ende.slice(11, 16),
	anmeldeschluss: a.anmeldeschluss,
	ort: a.ort,
	fuer: a.fuer,
	kosten: a.kosten,
	plaetze: a.plaetze,
	alterVon: a.alterVon ?? 6,
	alterBis: a.alterBis ?? 14,
	motiv: a.motiv ?? 'wandern',
	ablauf: a.ablauf.map((p) => ({ ...p })),
	mitbringen: a.mitbringen.join('\n')
});

/**
 * Eine frühere Aktion als Vorlage: alles außer den Tagen. `tage` ist die
 * Länge, damit bei einem Lager das Ende gleich zum neuen Beginn passt.
 */
export function aktionAlsVorlage(a: AktionDetail): { eingabe: AktionEingabe; tage: number } {
	const von = Date.parse(`${a.beginn.slice(0, 10)}T12:00Z`);
	const bis = Date.parse(`${a.ende.slice(0, 10)}T12:00Z`);
	return {
		eingabe: {
			...aktionAlsEingabe(a),
			vonTag: '',
			bisTag: '',
			anmeldeschluss: '',
			// Gebiete bleiben oft gleich, Zeiten und Begleitung nie.
			...(a.teams
				? {
						teams: a.teams.map(({ id, name, gebiet }) => ({ id, name, ...(gebiet && { gebiet }) }))
					}
				: {})
		},
		tage: Math.max(0, Math.round((bis - von) / 86_400_000))
	};
}

/** Vorschläge für den Anmeldeschluss, nur was nicht schon vorbei ist. */
export function schlussVorschlaege(vonTag: string, heute: string): { text: string; tag: string }[] {
	if (!gueltigesDatum(vonTag)) return [];
	return [
		{ text: '1 Woche vorher', tag: tagPlus(vonTag, -7) },
		{ text: '2 Wochen vorher', tag: tagPlus(vonTag, -14) },
		{ text: '4 Wochen vorher', tag: tagPlus(vonTag, -28) }
	].filter((v) => v.tag >= heute);
}

const datumFehler = (tag: string): string | undefined =>
	!tag ? 'Bitte wähle ein Datum.' : gueltigesDatum(tag) ? undefined : 'Dieses Datum gibt es nicht.';
const zeitFehler = (zeit: string): string | undefined =>
	ZEIT.test(zeit) ? undefined : 'Bitte gib eine Uhrzeit ein.';

/** Leeres Ergebnis heißt: alles in Ordnung. `alt`: Diese Aktion wird bearbeitet. */
export function pruefeAktion(
	e: AktionEingabe,
	heute: string,
	alt?: Pick<AktionDetail, 'beginn'>
): Fehler<AktionEingabe> {
	const f: Fehler<AktionEingabe> = {};
	const setze = (feld: keyof AktionEingabe, text: string | undefined) => {
		if (text && !f[feld]) f[feld] = text;
	};
	if (!e.titel.trim()) f.titel = 'Wie heißt die Aktion?';
	if (!e.beschreibung.trim()) f.beschreibung = 'Beschreib kurz, was ihr vorhabt.';
	if (!e.ort.trim()) f.ort = 'Bitte gib einen Ort ein.';
	for (const feld of ['vonTag', 'bisTag', 'anmeldeschluss'] as const)
		setze(feld, datumFehler(e[feld]));
	for (const feld of ['vonZeit', 'bisZeit'] as const) setze(feld, zeitFehler(e[feld]));
	if (!f.vonTag && e.vonTag < heute && e.vonTag !== alt?.beginn.slice(0, 10))
		f.vonTag = 'Das Datum liegt in der Vergangenheit.';
	if (!f.vonTag && !f.bisTag) {
		if (e.bisTag < e.vonTag) f.bisTag = 'Das Ende liegt vor dem Beginn.';
		else if (e.bisTag === e.vonTag && e.bisZeit <= e.vonZeit)
			setze('bisZeit', 'Das Ende muss nach dem Beginn liegen.');
	}
	if (!f.vonTag && !f.anmeldeschluss && e.anmeldeschluss > e.vonTag)
		f.anmeldeschluss = 'Der Anmeldeschluss liegt nach dem Beginn.';
	if (!e.plaetze || e.plaetze < 1) f.plaetze = 'Wie viele können mit?';
	return f;
}

const ohneDoppelte = (liste: string[]) => [...new Set(liste)];

/** Geprüfte Eingabe als Aktion, ohne Kennung und Anmeldestand. */
export function aktionAusEingabe(
	e: AktionEingabe
): Omit<AktionDetail, 'id' | 'angemeldet' | 'ausgeschrieben'> {
	const alter = [e.alterVon ?? 6, e.alterBis ?? 14].sort((a, b) => a - b);
	return {
		titel: e.titel.trim(),
		kurz: e.kurz.trim(),
		beschreibung: e.beschreibung.trim(),
		beginn: `${e.vonTag}T${e.vonZeit}`,
		ende: `${e.bisTag}T${e.bisZeit}`,
		anmeldeschluss: e.anmeldeschluss,
		ort: e.ort.trim(),
		fuer: e.fuer.trim(),
		kosten: e.kosten.trim(),
		plaetze: Math.min(AKTION_GRENZEN.plaetze, Math.max(1, Math.round(e.plaetze ?? 1))),
		motiv: e.motiv,
		ablauf: e.ablauf.map((p) => ({ wann: p.wann.trim(), was: p.was.trim() })).filter((p) => p.was),
		mitbringen: ohneDoppelte(
			e.mitbringen
				.split('\n')
				.map((m) => m.trim())
				.filter(Boolean)
		),
		...(e.art === 'lager' ? { art: 'lager' as const, alterVon: alter[0], alterBis: alter[1] } : {}),
		...(e.beitraege?.length ? { beitraege: e.beitraege } : {}),
		...(e.art === 'gruppen' ? { art: 'gruppen' as const, teams: e.teams ?? [] } : {})
	};
}
