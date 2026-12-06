/**
 * Gruppieren der Neuigkeiten (User 6.12.): Zeitleiste nach Monat, „Erst das
 * Neue“ nach Woche. Eingaben sind lokale ISO-Zeitpunkte, `heute` ist JJJJ-MM-TT.
 */

const MONATE = [
	'Jänner',
	'Februar',
	'März',
	'April',
	'Mai',
	'Juni',
	'Juli',
	'August',
	'September',
	'Oktober',
	'November',
	'Dezember'
];
const TAGE = ['SO', 'MO', 'DI', 'MI', 'DO', 'FR', 'SA'];

const tagDatum = (iso: string) => {
	const [j, m, t] = iso.slice(0, 10).split('-').map(Number);
	return new Date(j, m - 1, t);
};

/** „Dezember“, im laufenden Jahr ohne Jahreszahl, sonst „Dezember 2025“. */
export function monatTitel(iso: string, heute: string): string {
	const name = MONATE[Number(iso.slice(5, 7)) - 1];
	return iso.slice(0, 4) === heute.slice(0, 4) ? name : `${name} ${iso.slice(0, 4)}`;
}

/** Datumsstempel der Zeitleiste: Wochentag kurz und Tag im Monat. */
export function stempel(iso: string): { tag: string; zahl: number } {
	const d = tagDatum(iso);
	return { tag: TAGE[d.getDay()], zahl: d.getDate() };
}

/** Montag der Woche (JJJJ-MM-TT). */
function montag(iso: string): number {
	const d = tagDatum(iso);
	d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
	return d.getTime();
}

/** „Diese Woche“, „Letzte Woche“, sonst der Monat. */
export function wochenTitel(iso: string, heute: string): string {
	const tage = Math.round((montag(heute) - montag(iso)) / 86_400_000);
	if (tage <= 0) return 'Diese Woche';
	if (tage === 7) return 'Letzte Woche';
	return monatTitel(iso, heute);
}

/** Nachbarn mit gleichem Schlüssel zusammenfassen, Reihenfolge bleibt. */
export function gruppiert<T>(
	liste: readonly T[],
	schluessel: (x: T) => string
): { titel: string; eintraege: T[] }[] {
	const gruppen: { titel: string; eintraege: T[] }[] = [];
	for (const x of liste) {
		const titel = schluessel(x);
		const letzte = gruppen.at(-1);
		if (letzte && letzte.titel === titel) letzte.eintraege.push(x);
		else gruppen.push({ titel, eintraege: [x] });
	}
	return gruppen;
}
