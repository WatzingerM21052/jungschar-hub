/**
 * Gruppenraum-Überblick (Entwurf „Gruppe A“, User 30.11.): reine Regeln für
 * den Zeitstreifen der nächsten Tage, die Anwesenheitspunkte der letzten
 * Gruppenstunden und anstehende Geburtstage. Kein Zustand, nur Daten rein,
 * Ergebnis raus.
 */
import type { KalenderTermin } from '../demo/termine';
import { tagPlus } from '../leitung';

export type StreifenTag = {
	tag: string;
	termine: KalenderTermin[];
	/** Name des Feiertags, falls einer ist. */
	feiertag?: string;
	/** Erster Tag eines Monats im Streifen (dort steht der Monatsname). */
	monatsbeginn: boolean;
};

/**
 * `anzahl` Tage ab `heute` mit den Terminen der Gruppe (und Feiertagen).
 * Feiertage zählen nicht als Termin der Gruppe, sie stehen eigens.
 */
export function zeitstreifen(
	termine: readonly KalenderTermin[],
	gruppeId: string,
	heute: string,
	anzahl = 14
): StreifenTag[] {
	return Array.from({ length: anzahl }, (_, i) => {
		const tag = tagPlus(heute, i);
		const amTag = termine.filter((t) => t.start.slice(0, 10) === tag);
		return {
			tag,
			termine: amTag
				.filter((t) => t.gruppe === gruppeId && !t.feiertag)
				.sort((a, b) => a.start.localeCompare(b.start)),
			feiertag: amTag.find((t) => t.feiertag)?.titel,
			monatsbeginn: i === 0 || tag.endsWith('-01')
		};
	});
}

/** Der nächste Termin der Gruppe ab jetzt (heute zählt ganz mit). */
export function naechsteStunde(
	termine: readonly KalenderTermin[],
	gruppeId: string,
	heute: string
): KalenderTermin | undefined {
	return termine
		.filter((t) => t.gruppe === gruppeId && !t.feiertag && t.start.slice(0, 10) >= heute)
		.sort((a, b) => a.start.localeCompare(b.start))[0];
}

/**
 * Die letzten `n` Gruppenstunden vor heute mit eingetragener Anwesenheit,
 * älteste zuerst (so lesen sich die Punkte von links nach rechts).
 */
export function letzteStunden(
	termine: readonly KalenderTermin[],
	anwesenheit: Readonly<Record<string, readonly string[]>>,
	gruppeId: string,
	heute: string,
	n = 4
): KalenderTermin[] {
	return termine
		.filter((t) => t.gruppe === gruppeId && t.start.slice(0, 10) < heute && t.id in anwesenheit)
		.sort((a, b) => b.start.localeCompare(a.start))
		.slice(0, n)
		.reverse();
}

/** Die jüngste vergangene Gruppenstunde (bis heute) ohne eingetragene Anwesenheit. */
export function stundeOhneAnwesenheit(
	termine: readonly KalenderTermin[],
	anwesenheit: Readonly<Record<string, readonly string[]>>,
	gruppeId: string,
	heute: string
): KalenderTermin | undefined {
	return termine
		.filter(
			(t) =>
				t.gruppe === gruppeId &&
				!t.feiertag &&
				t.start.slice(0, 10) <= heute &&
				t.start.slice(0, 10) >= tagPlus(heute, -14) &&
				!(t.id in anwesenheit)
		)
		.sort((a, b) => b.start.localeCompare(a.start))[0];
}

export type Geburtstag = { kindId: string; tag: string; alter: number };

/**
 * Geburtstage in den nächsten `tage` Tagen (heute eingeschlossen), nach Datum.
 * 29. Februar zählt in Nicht-Schaltjahren am 28. Februar.
 */
export function geburtstageBald(
	kinder: readonly { id: string; geburtsdatum?: string }[],
	heute: string,
	tage = 7
): Geburtstag[] {
	const ende = tagPlus(heute, tage - 1);
	const ergebnis: Geburtstag[] = [];
	for (const k of kinder) {
		if (!k.geburtsdatum) continue;
		const [gj, gm, gt] = k.geburtsdatum.split('-');
		for (const jahr of [Number(heute.slice(0, 4)), Number(heute.slice(0, 4)) + 1]) {
			const schalt = (jahr % 4 === 0 && jahr % 100 !== 0) || jahr % 400 === 0;
			const tagImJahr = gm === '02' && gt === '29' && !schalt ? '28' : gt;
			const tag = `${jahr}-${gm}-${tagImJahr}`;
			if (tag >= heute && tag <= ende) {
				ergebnis.push({ kindId: k.id, tag, alter: jahr - Number(gj) });
				break;
			}
		}
	}
	return ergebnis.sort((a, b) => a.tag.localeCompare(b.tag));
}
