/**
 * Suchen in Titeln und verwandten Wörtern, ohne Zustand. Gemeinsame Grundlage
 * der Suche im Kopf und der Suche „Was möchtest du tun?“ im Leitungsraum.
 */
import type { IconName } from '../icons';

export type SuchTreffer = {
	id: string;
	titel: string;
	unter: string;
	icon: IconName;
	pfad: string;
	dialog?: 'info' | 'kiste';
};
export type SuchBlock = {
	titel: string;
	treffer: SuchTreffer[];
	/** So viele passen insgesamt, auch wenn weniger dastehen. */
	gesamt: number;
};
/** Ein Eintrag, den man finden kann. `auch`: andere Wörter dafür. */
export type Suchbar = SuchTreffer & { auch?: string };

/** Klein, ohne Umlaute und Akzente: „Küche“ findet man auch mit „kueche“. */
export const einfach = (s: string): string =>
	s
		.toLocaleLowerCase('de')
		.replaceAll('ä', 'ae')
		.replaceAll('ö', 'oe')
		.replaceAll('ü', 'ue')
		.replaceAll('ß', 'ss')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '');

export const suchWoerter = (eingabe: string): string[] =>
	einfach(eingabe).split(/\s+/).filter(Boolean);

/** 0 = passt nicht; höher ist besser. Jedes gesuchte Wort muss vorkommen. */
export function guete(woerter: readonly string[], titel: string, auch: string): number {
	const t = einfach(titel);
	const a = einfach(auch);
	const anfang = (text: string, w: string) => text.split(/[^a-z0-9]+/).some((x) => x.startsWith(w));
	let summe = 0;
	for (const w of woerter) {
		if (t.startsWith(w)) summe += 4;
		else if (anfang(t, w)) summe += 3;
		else if (w.length > 2 && t.includes(w)) summe += 2;
		else if (anfang(a, w)) summe += 1;
		else return 0;
	}
	return summe;
}

/** Der Eintrag, wie ihn die Liste zeigt. */
export function ohneAuch(eintrag: Suchbar): SuchTreffer {
	const treffer = { ...eintrag };
	delete treffer.auch;
	return treffer;
}

/** Die besten Einträge eines Blocks. Bei gleicher Güte bleibt die Reihenfolge der Liste. */
export function suchBlock(
	titel: string,
	woerter: readonly string[],
	liste: readonly Suchbar[],
	hoechstens: number
): SuchBlock & { guete: number } {
	const passend = liste
		.map((x) => ({ x, g: guete(woerter, x.titel, x.auch ?? '') }))
		.filter(({ g }) => g > 0)
		.sort((a, b) => b.g - a.g);
	return {
		titel,
		gesamt: passend.length,
		guete: passend[0]?.g ?? 0,
		treffer: passend.slice(0, hoechstens).map(({ x }) => ohneAuch(x))
	};
}

/** Titel in davor, Gesuchtes und danach, zum Hervorheben (nur Anzeige). */
export function hervorgehoben(titel: string, eingabe: string): [string, string, string] {
	const t = titel.toLocaleLowerCase('de');
	const ganz = eingabe.trim().toLocaleLowerCase('de');
	for (const s of [ganz, ...ganz.split(/\s+/)]) {
		const i = s ? t.indexOf(s) : -1;
		if (i >= 0) return [titel.slice(0, i), titel.slice(i, i + s.length), titel.slice(i + s.length)];
	}
	return [titel, '', ''];
}
