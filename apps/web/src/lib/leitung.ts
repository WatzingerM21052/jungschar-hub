/**
 * Kennzahlen und Aufgaben für den Leitungsbereich. Reine Funktionen, damit
 * sie ohne Browser getestet werden können.
 */
import type { AktionDetail } from './demo/aktionen';
import { kannMelden, type Gottesdienst, type Vertretung } from './minis/dienstwochen';
import type { KalenderTermin } from './demo/termine';

/** Datum „JJJJ-MM-TT“ plus n Tage. */
export function tagPlus(tag: string, tage: number): string {
	const d = new Date(tag + 'T12:00');
	d.setDate(d.getDate() + tage);
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const t = String(d.getDate()).padStart(2, '0');
	return `${d.getFullYear()}-${m}-${t}`;
}

/** Termine vom Stichtag an sieben Tage lang (Stichtag mitgezählt). */
export function termineDerWoche(termine: KalenderTermin[], stichtag: string): KalenderTermin[] {
	const ende = tagPlus(stichtag, 7);
	return termine
		.filter((t) => t.start.slice(0, 10) >= stichtag && t.start.slice(0, 10) < ende)
		.sort((a, b) => a.start.localeCompare(b.start));
}

/**
 * Entscheidung F4 (11.11.): Reine Minis-Verantwortliche sehen im Leitungsraum
 * nur Pfarr- und Minis-Termine, keine Gruppenstunden oder Aktionen der
 * Jungschar (Gesamt-Review B10).
 */
export function nurPfarreUndMinis(termine: KalenderTermin[]): KalenderTermin[] {
	return termine.filter((t) => t.gruppe === 'pfarre' || t.gruppe === 'minis');
}

/**
 * Termine nach Kalendertag gruppiert (Rework P7, Spez. §2.1: „nach Tagen
 * gruppiert“). `termine` muss schon chronologisch sortiert sein (wie
 * `termineDerWoche` sie liefert); die Reihenfolge der Tage bleibt erhalten.
 */
export function nachTag(termine: KalenderTermin[]): { tag: string; termine: KalenderTermin[] }[] {
	const gruppen: { tag: string; termine: KalenderTermin[] }[] = [];
	for (const termin of termine) {
		const tag = termin.start.slice(0, 10);
		const letzte = gruppen.at(-1);
		if (letzte?.tag === tag) letzte.termine.push(termin);
		else gruppen.push({ tag, termine: [termin] });
	}
	return gruppen;
}

/** Gibt es den Gottesdienst (noch) und hat er noch nicht begonnen? (P9a-Fix b) */
function kommend(v: Vertretung, gottesdienste: readonly Gottesdienst[], jetzt: string): boolean {
	const g = gottesdienste.find((x) => x.id === v.gottesdienstId);
	return !!g && kannMelden(g, jetzt);
}

/**
 * Vertretungen ohne jemanden, der übernimmt, für kommende Gottesdienste
 * (Rework P9a, „Noch ohne Vertretung“). `jetzt` ist lokale Zeit
 * („JJJJ-MM-TTTHH:MM“); vergangene, abgesagte oder gelöschte Gottesdienste
 * zählen nicht (`gottesdienste` ohne abgesagte übergeben).
 */
export function offeneVertretungen(
	vertretungen: readonly Vertretung[],
	gottesdienste: readonly Gottesdienst[],
	jetzt: string
): Vertretung[] {
	return vertretungen.filter(
		(v) => !v.uebernimmt && !v.bestaetigt && kommend(v, gottesdienste, jetzt)
	);
}

/** Vertretungen kommender Gottesdienste, bei denen jemand übernimmt und die Bestätigung fehlt. */
export function wartendeVertretungen(
	vertretungen: readonly Vertretung[],
	gottesdienste: readonly Gottesdienst[],
	jetzt: string
): Vertretung[] {
	return vertretungen.filter(
		(v) => !!v.uebernimmt && !v.bestaetigt && kommend(v, gottesdienste, jetzt)
	);
}

/** Anmeldungen über alle Aktionen mit offenem Anmeldeschluss. */
export function offeneAnmeldungen(aktionen: readonly AktionDetail[], stichtag: string): number {
	return aktionen
		.filter((a) => a.anmeldeschluss >= stichtag)
		.reduce((summe, a) => summe + a.angemeldet, 0);
}

/**
 * Eine Aufgabe für „Bitte erledigen“. `text` ist der volle Satz (Glocke,
 * Meldungen, Vorlesen; die erste Zahl darin ist die Anzahl, P5). `kurz` steht
 * auf den Pillen im Leitungsraum (Rework P7), höchstens 28 Zeichen.
 */
export type Aufgabe = {
	id: string;
	text: string;
	kurz?: string;
	pfad: string;
	dringend?: boolean;
	/** Wie viele Sachen die Zeile bündelt (Entscheidung 28.11.: die große Zahl zählt Sachen); fehlt = 1. */
	anzahl?: number;
};

/** Summe der Sachen einer Aufgabenliste (`anzahl`, sonst 1). */
export const sachen = (liste: readonly Aufgabe[]): number =>
	liste.reduce((summe, a) => summe + (a.anzahl ?? 1), 0);

/** „1 Kind“ / „3 Kinder“ für die Kurztexte. */
function mehrzahlKurz(n: number, eins: string, viele: string): string {
	return `${n} ${n === 1 ? eins : viele}`;
}

/**
 * Aufgabenliste der Übersicht, die dringenden zuerst. `anmeldungenWartend`,
 * `wechselOffen`/`wechselUeberfaellig` und `jahreswechsel` sind reine Zähler
 * (Paket 3, Task 4): Anmeldungen und Wechsel-Anfragen zählen nur die eigenen
 * Gruppen, wie schon `anwesenheitOffen`. Der Jahreswechsel-Monatscheck selbst
 * passiert beim Aufrufer mit `istJahreswechselZeit` (reine Regel, eigene
 * Tests in gruppen.spec.ts); hier kommt nur die fertige Zahl an (0 außerhalb
 * von September/Oktober).
 *
 * Paket 5a (Verwaltung, nur Verantwortliche und Admin, sonst 0): `loeschanfragen`
 * zählt die noch nicht überfälligen Löschanfragen, `loeschanfragenUeberfaellig`
 * die Eltern-Anträge, die seit über 2 Wochen offen sind (eigene, dringende
 * Zeile, damit kein Antrag doppelt zählt). `aufloesungen` gibt es nur für den
 * Admin, `massenHinweise` sind noch nicht gesehene Massen-Löschungen.
 *
 * Paket 5b Task 7 (Hinweise, nur Verantwortliche und Admin, sonst 0, nie
 * dringend): `ohneGruppeLange` zählt Kinder seit 3 Monaten ohne Gruppe,
 * `volljaehrigOhneKonto` Volljährige ohne eigenes Konto. Beide führen zum
 * Abschnitt „Hinweise“ im Teil „Anfragen“.
 *
 * Paket 7: `uebergabeLaeuft` (Admins, dringend) und `uebergabeBestaetigen`
 * (Verantwortliche außer der Antragstellerin) führen zum Teil „Anfragen“.
 */
export function aufgaben(eingabe: {
	/** P9a: Vertretungen, die auf die Bestätigung warten. */
	wartend: number;
	/** P9a: Vertretungen kommender Gottesdienste, die noch niemand übernimmt. */
	frei: number;
	/** F1 (#146): Gottesdienste der letzten 7 Tage ohne „Wer war da?“. */
	werWarDa?: number;
	/** F1: unbestätigte Meldungen zu Extra-Diensten. */
	extraMeldungen?: number;
	/** F1: bestätigte Minis, die bei einem Extra-Dienst doch nicht können. */
	extraAbsprung?: number;
	/** F1: offene Meldungen „Gewand wird zu klein“. */
	gewand?: number;
	/** F1: gemeldete Abschiede, die die Leitung noch entscheidet. */
	abschied?: number;
	fundGemeldet: number;
	/** Offenes aus „Feedback & Kontakt“, nur für Admin und Verantwortliche. */
	rueckmeldungen?: number;
	/** Alben mit Fotos, die auf die Freigabe warten. */
	fotos?: number;
	anwesenheitOffen?: number;
	anmeldungenWartend?: number;
	wechselOffen?: number;
	wechselUeberfaellig?: number;
	/** Im echten Konto steht das Annehmen beim Jahreswechsel. */
	wechselPfad?: string;
	jahreswechsel?: number;
	loeschanfragen?: number;
	loeschanfragenUeberfaellig?: number;
	aufloesungen?: number;
	massenHinweise?: number;
	ohneGruppeLange?: number;
	volljaehrigOhneKonto?: number;
	/** Paket 6: Protokoll-Einträge älter als 4 Jahre (nur der Admin bekommt hier mehr als 0). */
	protokollLoeschbar?: number;
	/** H9: kommende Gruppenstunden der eigenen Gruppen ohne Programm. */
	programmFehlt?: number;
	/** Paket 7: Ein Antrag auf Admin-Übergabe läuft (nur Admins bekommen hier `true`). */
	uebergabeLaeuft?: boolean;
	/** Paket 7: Ein Entwurf wartet auf meine Bestätigung (Verantwortliche außer der Antragstellerin). */
	uebergabeBestaetigen?: boolean;
}): Aufgabe[] {
	const liste: Aufgabe[] = [];
	if (eingabe.uebergabeLaeuft)
		liste.push({
			id: 'uebergabe-laeuft',
			text: 'Antrag auf Admin-Übergabe läuft: bitte ansehen',
			kurz: 'Admin-Übergabe läuft',
			pfad: '/leitung/verwaltung#anfragen',
			dringend: true
		});
	if (eingabe.uebergabeBestaetigen)
		liste.push({
			id: 'uebergabe-bestaetigen',
			text: 'Antrag auf Admin-Übergabe bestätigen',
			kurz: 'Admin-Übergabe bestätigen',
			pfad: '/leitung/verwaltung#anfragen'
		});
	const offen = eingabe.anwesenheitOffen ?? 0;
	if (offen > 0)
		liste.push({
			id: 'anwesenheit',
			text:
				offen === 1
					? 'Anwesenheit für 1 Gruppenstunde eintragen'
					: `Anwesenheit für ${offen} Gruppenstunden eintragen`,
			kurz: offen === 1 ? 'Anwesenheit · 1 Stunde' : `Anwesenheit · ${offen} Stunden`,
			pfad: '/leitung/gruppe'
		});
	const programmFehlt = eingabe.programmFehlt ?? 0;
	if (programmFehlt > 0)
		liste.push({
			id: 'programm',
			text:
				programmFehlt === 1
					? '1 Gruppenstunde hat noch kein Programm'
					: `${programmFehlt} Gruppenstunden haben noch kein Programm`,
			kurz: programmFehlt === 1 ? 'Programm fehlt' : `Programm fehlt · ${programmFehlt}`,
			pfad: '/leitung/aufgaben?bereich=stunden'
		});
	const anmeldungen = eingabe.anmeldungenWartend ?? 0;
	if (anmeldungen > 0)
		liste.push({
			id: 'anmeldungen',
			text:
				anmeldungen === 1
					? '1 Anmeldung wartet auf Bestätigung'
					: `${anmeldungen} Anmeldungen warten auf Bestätigung`,
			kurz: anmeldungen === 1 ? 'Anmeldung bestätigen' : `${anmeldungen} Anmeldungen bestätigen`,
			pfad: '/leitung/gruppe#aufnehmen',
			dringend: true
		});
	const wechsel = eingabe.wechselOffen ?? 0;
	if (wechsel > 0)
		liste.push({
			id: 'wechsel',
			text:
				wechsel === 1
					? '1 Wechsel-Anfrage zu beantworten'
					: `${wechsel} Wechsel-Anfragen zu beantworten`,
			kurz: wechsel === 1 ? 'Wechsel-Anfrage' : `${wechsel} Wechsel-Anfragen`,
			pfad: eingabe.wechselPfad ?? '/leitung/gruppe#aufnehmen',
			dringend: (eingabe.wechselUeberfaellig ?? 0) > 0
		});
	if (eingabe.wartend > 0)
		liste.push({
			id: 'vertretung',
			text:
				eingabe.wartend === 1
					? '1 Vertretung wartet auf Bestätigung'
					: `${eingabe.wartend} Vertretungen warten auf Bestätigung`,
			kurz:
				eingabe.wartend === 1
					? 'Vertretung bestätigen'
					: `${eingabe.wartend} Vertretungen bestätigen`,
			pfad: '/leitung/minis',
			dringend: true
		});
	if (eingabe.frei > 0)
		liste.push({
			id: 'frei',
			text:
				eingabe.frei === 1
					? '1 Mini-Dienst sucht eine Vertretung'
					: `${eingabe.frei} Mini-Dienste suchen eine Vertretung`,
			kurz: eingabe.frei === 1 ? 'Vertretung gesucht' : `${eingabe.frei} Vertretungen gesucht`,
			pfad: '/leitung/minis'
		});
	/*
	 * F1 (#146): der Rest aus „Bitte erledigen“ des Minis-Plans, damit
	 * Leitungsraum und Glocke so viel zählen wie die Seite.
	 */
	const werWarDa = eingabe.werWarDa ?? 0;
	if (werWarDa > 0)
		liste.push({
			id: 'wer-war-da',
			text:
				werWarDa === 1
					? 'Wer war da? 1 Gottesdienst eintragen'
					: `Wer war da? ${werWarDa} Gottesdienste eintragen`,
			kurz: werWarDa === 1 ? 'Wer war da?' : `Wer war da? · ${werWarDa}`,
			pfad: '/leitung/minis'
		});
	const extraMeldungen = eingabe.extraMeldungen ?? 0;
	if (extraMeldungen > 0)
		liste.push({
			id: 'extra-meldungen',
			text:
				extraMeldungen === 1
					? '1 Meldung zu einem Extra-Dienst bestätigen'
					: `${extraMeldungen} Meldungen zu Extra-Diensten bestätigen`,
			kurz: extraMeldungen === 1 ? 'Extra-Meldung' : `${extraMeldungen} Extra-Meldungen`,
			pfad: '/leitung/minis'
		});
	const extraAbsprung = eingabe.extraAbsprung ?? 0;
	if (extraAbsprung > 0)
		liste.push({
			id: 'extra-absprung',
			text:
				extraAbsprung === 1
					? '1 Mini kann bei einem Extra-Dienst doch nicht'
					: `${extraAbsprung} Minis können bei Extra-Diensten doch nicht`,
			kurz: extraAbsprung === 1 ? 'Kann doch nicht' : `${extraAbsprung} können doch nicht`,
			pfad: '/leitung/minis'
		});
	const gewand = eingabe.gewand ?? 0;
	if (gewand > 0)
		liste.push({
			id: 'gewand',
			text: gewand === 1 ? '1 Gewand wird zu klein' : `${gewand} Gewänder werden zu klein`,
			kurz: gewand === 1 ? 'Gewand zu klein' : `${gewand} Gewänder zu klein`,
			pfad: '/leitung/minis'
		});
	const abschied = eingabe.abschied ?? 0;
	if (abschied > 0)
		liste.push({
			id: 'abschied',
			text: abschied === 1 ? '1 Abschied zu entscheiden' : `${abschied} Abschiede zu entscheiden`,
			kurz: abschied === 1 ? 'Abschied' : `${abschied} Abschiede`,
			pfad: '/leitung/minis'
		});
	if (eingabe.fundGemeldet > 0)
		liste.push({
			id: 'fund',
			text:
				eingabe.fundGemeldet === 1
					? '1 Fundstück übergeben'
					: `${eingabe.fundGemeldet} Fundstücke übergeben`,
			kurz:
				eingabe.fundGemeldet === 1
					? 'Fundstück übergeben'
					: `${eingabe.fundGemeldet} Fundstücke übergeben`,
			pfad: '/fundbuero'
		});
	const fotos = eingabe.fotos ?? 0;
	if (fotos > 0) {
		const text = fotos === 1 ? 'Fotos in 1 Album freigeben' : `Fotos in ${fotos} Alben freigeben`;
		liste.push({ id: 'fotos', text, kurz: 'Fotos freigeben', pfad: '/galerie' });
	}
	const rueckmeldungen = eingabe.rueckmeldungen ?? 0;
	if (rueckmeldungen > 0) {
		const text =
			rueckmeldungen === 1 ? '1 Rückmeldung lesen' : `${rueckmeldungen} Rückmeldungen lesen`;
		liste.push({
			id: 'rueckmeldungen',
			text,
			kurz: rueckmeldungen === 1 ? 'Rückmeldung lesen' : text,
			pfad: '/leitung/verwaltung#rueckmeldungen'
		});
	}
	const jahreswechsel = eingabe.jahreswechsel ?? 0;
	if (jahreswechsel > 0)
		liste.push({
			id: 'jahreswechsel',
			text:
				jahreswechsel === 1
					? 'Neues Jungscharjahr: 1 Kind wächst aus der Gruppe heraus'
					: `Neues Jungscharjahr: ${jahreswechsel} Kinder wachsen aus der Gruppe heraus`,
			kurz: `Jahreswechsel · ${mehrzahlKurz(jahreswechsel, 'Kind', 'Kinder')}`,
			pfad: '/leitung/gruppe#jahreswechsel'
		});
	const ueberfaellig = eingabe.loeschanfragenUeberfaellig ?? 0;
	if (ueberfaellig > 0)
		liste.push({
			id: 'loeschanfragen-ueberfaellig',
			text:
				ueberfaellig === 1
					? '1 Löschantrag von Eltern seit über 2 Wochen offen'
					: `${ueberfaellig} Löschanträge von Eltern seit über 2 Wochen offen`,
			kurz:
				ueberfaellig === 1 ? 'Löschantrag überfällig' : `${ueberfaellig} Löschanträge überfällig`,
			pfad: '/leitung/verwaltung#anfragen',
			dringend: true
		});
	const loeschanfragen = eingabe.loeschanfragen ?? 0;
	if (loeschanfragen > 0)
		liste.push({
			id: 'loeschanfragen',
			text:
				loeschanfragen === 1
					? '1 Löschanfrage zu bearbeiten'
					: `${loeschanfragen} Löschanfragen zu bearbeiten`,
			kurz: loeschanfragen === 1 ? 'Löschanfrage' : `${loeschanfragen} Löschanfragen`,
			pfad: '/leitung/verwaltung#anfragen'
		});
	const aufloesungen = eingabe.aufloesungen ?? 0;
	if (aufloesungen > 0)
		liste.push({
			id: 'aufloesungen',
			text:
				aufloesungen === 1
					? '1 Gruppe auflösen bestätigen'
					: `${aufloesungen} Gruppen auflösen bestätigen`,
			kurz: aufloesungen === 1 ? 'Gruppe auflösen' : `${aufloesungen} Gruppen auflösen`,
			pfad: '/leitung/verwaltung#anfragen'
		});
	const massenHinweise = eingabe.massenHinweise ?? 0;
	if (massenHinweise > 0)
		liste.push({
			id: 'massen-hinweise',
			text:
				massenHinweise === 1
					? '1 Massen-Löschung zur Kenntnis nehmen'
					: `${massenHinweise} Massen-Löschungen zur Kenntnis nehmen`,
			kurz:
				massenHinweise === 1
					? 'Massen-Löschung ansehen'
					: `${massenHinweise} Massen-Löschungen ansehen`,
			pfad: '/leitung/verwaltung#anfragen'
		});
	const ohneGruppeLange = eingabe.ohneGruppeLange ?? 0;
	if (ohneGruppeLange > 0)
		liste.push({
			id: 'ohne-gruppe-lange',
			text: `${ohneGruppeLange} ${ohneGruppeLange === 1 ? 'Kind' : 'Kinder'} seit 3 Monaten ohne Gruppe`,
			kurz: `${mehrzahlKurz(ohneGruppeLange, 'Kind', 'Kinder')} ohne Gruppe`,
			pfad: '/leitung/verwaltung#anfragen'
		});
	const volljaehrig = eingabe.volljaehrigOhneKonto ?? 0;
	if (volljaehrig > 0)
		liste.push({
			id: 'volljaehrig-ohne-konto',
			text: `${volljaehrig} volljährig ohne eigenes Konto`,
			kurz: `${volljaehrig} volljährig ohne Konto`,
			pfad: '/leitung/verwaltung#anfragen'
		});
	const protokollLoeschbar = eingabe.protokollLoeschbar ?? 0;
	if (protokollLoeschbar > 0)
		liste.push({
			id: 'protokoll-archiv',
			text:
				protokollLoeschbar === 1
					? 'Protokoll-Archiv: 1 alter Eintrag darf gelöscht werden'
					: `Protokoll-Archiv: ${protokollLoeschbar} alte Einträge dürfen gelöscht werden`,
			kurz: 'Protokoll-Archiv aufräumen',
			pfad: '/leitung/verwaltung/protokoll#archiv'
		});
	// Dringendes zuerst, sonst Reihenfolge wie oben.
	// Entscheidung 28.11.: Wie viele Sachen jede Zeile bündelt, für die große Zahl.
	const anzahlen: Record<string, number> = {
		anwesenheit: offen,
		programm: programmFehlt,
		anmeldungen,
		wechsel,
		vertretung: eingabe.wartend,
		frei: eingabe.frei,
		'wer-war-da': werWarDa,
		'extra-meldungen': extraMeldungen,
		'extra-absprung': extraAbsprung,
		gewand,
		abschied,
		fund: eingabe.fundGemeldet,
		fotos,
		rueckmeldungen,
		jahreswechsel,
		'loeschanfragen-ueberfaellig': ueberfaellig,
		loeschanfragen,
		aufloesungen,
		'massen-hinweise': massenHinweise,
		'ohne-gruppe-lange': ohneGruppeLange,
		'volljaehrig-ohne-konto': volljaehrig
	};
	for (const a of liste) if ((anzahlen[a.id] ?? 1) > 1) a.anzahl = anzahlen[a.id];
	return liste.sort((a, b) => Number(!!b.dringend) - Number(!!a.dringend));
}

/**
 * Offene Anfragen der Verwaltung (Fix-Runde 1, I1): eine Zahl für die Karte im
 * Leitungsraum und die Übersicht `/organisation`. Massen-Hinweise zählen nur
 * für Verantwortliche und Admin; das entscheidet der Aufrufer.
 */
export function verwaltungAnfragen(t: {
	loeschanfragen: number;
	aufloesungen: number;
	massenHinweise: number;
	uebergabeOffen: boolean;
}): number {
	return t.loeschanfragen + t.aufloesungen + t.massenHinweise + (t.uebergabeOffen ? 1 : 0);
}
