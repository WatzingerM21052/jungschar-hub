import {
	tagPlus,
	verhindertInWoche,
	wochenBeginn,
	wochenEnde,
	type Zeitraum
} from './dienstwochen';

/**
 * Wochenband und Teamfarbe der Mini-Karten (P9f2c Teil B, Design „mehr
 * Leben“): Auf jeder Karte zeigt ein schmales Band die letzten Wochen, Dienst
 * in der Teamfarbe, Abwesenheit rosa. Das Band ist Dekoration mit Text
 * (`bandText` als `aria-label`), die Farben stehen als Tokens in `tokens.css`.
 */

export type BandArt = 'dienst' | 'abwesend' | 'frei';
export type BandWoche = { beginn: string; art: BandArt };

/** Eine Dienstwoche, wie das Band sie braucht. */
export type BandEingabeWoche = {
	beginn: string;
	veroeffentlicht: boolean;
	alle?: boolean;
	/** Eingeteilt. */
	minis: readonly string[];
	/** Wer wirklich dient (bestätigte Vertretungen eingerechnet); ohne Angabe die Eingeteilten. */
	dienen?: readonly string[];
};

export const BAND_WOCHEN = 8;

/**
 * Die letzten `anzahl` Dienstwochen bis einschließlich der laufenden (ab
 * ihrem Sonntag), älteste zuerst. Nur veröffentlichte Wochen zählen, Wochen
 * für alle bleiben leer. Dienst: der Mini dient in der Woche. Abwesenheit:
 * eingeteilt, aber vertreten, oder ein Zeitraum „kann nicht“ berührt die
 * Woche. Dienst geht vor.
 */
export function wochenband(e: {
	miniId: string;
	heute: string;
	wochen: readonly BandEingabeWoche[];
	zeitraeume: readonly Zeitraum[];
	anzahl?: number;
}): BandWoche[] {
	const anzahl = e.anzahl ?? BAND_WOCHEN;
	const letzte = wochenBeginn(e.heute);
	return Array.from({ length: anzahl }, (_, i) => {
		const beginn = tagPlus(letzte, -7 * (anzahl - 1 - i));
		const w = e.wochen.find((x) => x.beginn === beginn && x.veroeffentlicht && !x.alle);
		const dient = !!w && (w.dienen ?? w.minis).includes(e.miniId);
		const vertreten = !!w && !dient && w.minis.includes(e.miniId);
		const art: BandArt = dient
			? 'dienst'
			: vertreten || verhindertInWoche(e.zeitraeume, e.miniId, beginn)
				? 'abwesend'
				: 'frei';
		return { beginn, art };
	});
}

const mehrzahl = (n: number, eins: string, viele: string) => `${n} ${n === 1 ? eins : viele}`;

/** „Letzte 8 Wochen: 3 Dienste, 1 Abwesenheit“ bzw. „… kein Dienst“. */
export function bandText(band: readonly BandWoche[]): string {
	const dienste = band.filter((b) => b.art === 'dienst').length;
	const weg = band.filter((b) => b.art === 'abwesend').length;
	const teile = [
		dienste ? mehrzahl(dienste, 'Dienst', 'Dienste') : weg ? '' : 'kein Dienst',
		weg ? mehrzahl(weg, 'Abwesenheit', 'Abwesenheiten') : ''
	].filter(Boolean);
	return `Letzte ${band.length} Wochen: ${teile.join(', ')}`;
}

/**
 * Team eines Minis: das der laufenden oder nächsten eigenen veröffentlichten
 * Woche (wie „Meine Minis“, `meineMiniZahlen`). `nummer` liefert die
 * Team-Nummer einer Woche (`teamNummern` je Ausgabe).
 */
export function teamJetzt<W extends BandEingabeWoche & { id: string }>(
	miniId: string,
	heute: string,
	wochen: readonly W[],
	nummer: (w: W) => number | undefined
): number | undefined {
	const naechste = [...wochen]
		.filter((w) => w.veroeffentlicht && !w.alle && w.minis.includes(miniId))
		.sort((a, b) => a.beginn.localeCompare(b.beginn))
		.find((w) => wochenEnde(w.beginn) >= heute);
	return naechste ? nummer(naechste) : undefined;
}

export const TEAM_FARBEN = 4;

/** CSS-Farben eines Teams (Tokens `--team-n`), nach vier Teams von vorn; ohne Team neutral. */
export function teamFarbe(nr: number | undefined): { farbe: string; hell: string } {
	const name = nr ? `team-${((nr - 1) % TEAM_FARBEN) + 1}` : 'team-ohne';
	return { farbe: `var(--${name})`, hell: `var(--${name}-hell)` };
}

export type TeamZeile = { nr: number; anzahl: number; beginn: string; laeuft: boolean };

/**
 * Teams im Überblick (rechte Leiste im Reiter „Minis“): je Team-Nummer die
 * laufende oder nächste veröffentlichte Woche mit ihrer Größe, nach Nummer.
 */
export function teamUebersicht<W extends BandEingabeWoche>(
	wochen: readonly W[],
	nummer: (w: W) => number | undefined,
	heute: string
): TeamZeile[] {
	const zeilen = new Map<number, TeamZeile>();
	for (const w of [...wochen].sort((a, b) => a.beginn.localeCompare(b.beginn))) {
		if (!w.veroeffentlicht || w.alle || wochenEnde(w.beginn) < heute) continue;
		const nr = nummer(w);
		if (nr === undefined || zeilen.has(nr)) continue;
		zeilen.set(nr, { nr, anzahl: w.minis.length, beginn: w.beginn, laeuft: w.beginn <= heute });
	}
	return [...zeilen.values()].sort((a, b) => a.nr - b.nr);
}
