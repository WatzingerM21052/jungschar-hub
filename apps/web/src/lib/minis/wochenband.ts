import { wochenEnde } from './dienstwochen';

/**
 * Teamfarbe und Teams der Mini-Karten (P9f2c Teil B, Design „mehr Leben“).
 * Das Wochenband, nach dem die Datei heißt, ist im Nachschliff entfallen
 * (ohne Legende unverständlich); an seiner Stelle steht „Zuletzt dran“
 * (`zuletzt.ts`). Die Farben stehen als Tokens in `tokens.css`.
 */

/** Eine Dienstwoche, wie Team und Überblick sie brauchen. */
export type BandEingabeWoche = {
	beginn: string;
	veroeffentlicht: boolean;
	alle?: boolean;
	/** Eingeteilt. */
	minis: readonly string[];
};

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

/**
 * `teamJetzt` für alle Minis auf einmal (Review #145: im Reiter „Minis“ je
 * Karte neu gerechnet): einmal sortieren, jede Woche einmal ansehen. Ein
 * Mini ohne Eintrag hat kein Team.
 */
export function teamsJetzt<W extends BandEingabeWoche & { id: string }>(
	heute: string,
	wochen: readonly W[],
	nummer: (w: W) => number | undefined
): Map<string, number> {
	const gesehen = new Set<string>();
	const teams = new Map<string, number>();
	for (const w of [...wochen].sort((a, b) => a.beginn.localeCompare(b.beginn))) {
		if (!w.veroeffentlicht || w.alle || wochenEnde(w.beginn) < heute) continue;
		const nr = nummer(w);
		for (const id of w.minis) {
			if (gesehen.has(id)) continue;
			gesehen.add(id);
			if (nr !== undefined) teams.set(id, nr);
		}
	}
	return teams;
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
