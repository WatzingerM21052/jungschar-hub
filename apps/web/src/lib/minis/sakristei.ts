/**
 * Sakristei-Bestand der Ministrantengewänder (Entscheidung 28.11., Issue
 * #146): jedes Gewand mit Nummer, Größe und Zustand; es kann einem Mini
 * zugeordnet sein („Lena trägt Nr. 7“). Reine Regeln ohne Zustand. Nichts
 * verschwindet spurlos (Archiv-Entscheidung): Ein Gewand wird ausgemustert,
 * nicht gelöscht, und lässt sich zurückholen. Größen wie bei den Minis
 * (Freitext, verglichen ohne Groß/Klein und Leerzeichen, `gewandGleich`).
 */
import { gewandGleich, gewandNormal } from './gewand';

export type GewandZustand = 'gut' | 'abgenutzt' | 'reparieren';

export const GEWAND_ZUSTAENDE: readonly { wert: GewandZustand; text: string }[] = [
	{ wert: 'gut', text: 'gut' },
	{ wert: 'abgenutzt', text: 'abgenutzt' },
	{ wert: 'reparieren', text: 'muss repariert werden' }
];

export const GEWAND_NUMMER_MAX = 999;

export type Gewand = {
	id: string;
	/** Nummer am Gewand (eingenäht), je Pfarre eindeutig. */
	nummer: number;
	groesse: string;
	zustand: GewandZustand;
	/** Wer es gerade trägt; fehlt = frei. */
	miniId?: string;
	/** Ausgemustert am (Tag); bleibt im Bestand sichtbar, zählt nicht mehr. */
	ausgemustert?: string;
};

/** Im Bestand (nicht ausgemustert), nach Nummer. */
export const imBestand = (gewaender: readonly Gewand[]): Gewand[] =>
	gewaender.filter((g) => !g.ausgemustert).sort((a, b) => a.nummer - b.nummer);

/** Frei und tragbar: im Bestand, niemandem zugeordnet, nicht zur Reparatur. */
export const istFrei = (g: Gewand): boolean =>
	!g.ausgemustert && !g.miniId && g.zustand !== 'reparieren';

/** Freie Gewänder einer Größe, nach Nummer (der erste ist der Vorschlag). */
export const freieGewaender = (gewaender: readonly Gewand[], groesse: string): Gewand[] =>
	imBestand(gewaender).filter((g) => istFrei(g) && gewandGleich(g.groesse, groesse));

/** Das Gewand, das ein Mini gerade trägt. */
export const gewandDes = (gewaender: readonly Gewand[], miniId: string): Gewand | undefined =>
	gewaender.find((g) => !g.ausgemustert && g.miniId === miniId);

export type BestandZeile = { groesse: string; gesamt: number; frei: number; reparieren: number };

/**
 * Überblick je Größe für die Karte „Sakristei“: wie viele, wie viele frei,
 * wie viele zur Reparatur. Größen sortiert: Zahlen aufsteigend, dann Text.
 */
export function bestandNachGroesse(gewaender: readonly Gewand[]): BestandZeile[] {
	const zeilen: BestandZeile[] = [];
	for (const g of imBestand(gewaender)) {
		let z = zeilen.find((x) => gewandGleich(x.groesse, g.groesse));
		if (!z)
			zeilen.push((z = { groesse: gewandNormal(g.groesse), gesamt: 0, frei: 0, reparieren: 0 }));
		z.gesamt++;
		if (istFrei(g)) z.frei++;
		if (g.zustand === 'reparieren') z.reparieren++;
	}
	const zahl = (s: string) => (/^\d+$/.test(s) ? Number(s) : Infinity);
	return zeilen.sort(
		(a, b) => zahl(a.groesse) - zahl(b.groesse) || a.groesse.localeCompare(b.groesse, 'de')
	);
}

/** Nächste freie Nummer (höchste + 1, mindestens 1). */
export const naechsteNummer = (gewaender: readonly Gewand[]): number =>
	Math.min(GEWAND_NUMMER_MAX, Math.max(0, ...gewaender.map((g) => g.nummer)) + 1);

/** Fehlertext zur Nummer oder `null` (ganzzahlig, 1–999, nicht doppelt). */
export function nummerFehler(
	gewaender: readonly Gewand[],
	nummer: number,
	ausser?: string
): string | null {
	if (!Number.isInteger(nummer) || nummer < 1 || nummer > GEWAND_NUMMER_MAX)
		return `Bitte eine Nummer von 1 bis ${GEWAND_NUMMER_MAX}.`;
	if (gewaender.some((g) => g.nummer === nummer && g.id !== ausser))
		return `Nr. ${nummer} gibt es schon.`;
	return null;
}

/** „Nr. 7 · 152“ */
export const gewandKurz = (g: Gewand): string => `Nr. ${g.nummer} · ${g.groesse}`;
