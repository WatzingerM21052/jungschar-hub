/**
 * Klassiker je Ort (12.12.): Ein Spiel kann der Klassiker beliebig vieler
 * Orte sein, z. B. „Hofkirchner Klassiker“ und „Kallhamer Klassiker“. Die
 * Leitung tippt das Wort vor „Klassiker“ frei ein (User 12.12.: jeder Ort,
 * nicht nur eine feste Liste), weil es sich nicht verlässlich aus dem Namen
 * bilden lässt (Hofkirchen → Hofkirchner, Kallham → Kallhamer). `ORTE` sind
 * nur Vorschläge; später kommen sie von den Pfarren, die den Hub nutzen.
 */
export type JungscharOrt = {
	id: string;
	/** Kurzname, z. B. „Hofkirchen“. */
	name: string;
	/** Wort vor „Klassiker“, z. B. „Hofkirchner“. */
	wort: string;
};

/** Ein Ort an einem Spiel: Schlüssel (für Filter und Doppelte) und Wort. */
export type KlassikerOrt = { ort: string; wort: string };

export const ORTE: readonly JungscharOrt[] = [
	{ id: 'hofkirchen', name: 'Hofkirchen', wort: 'Hofkirchner' },
	{ id: 'kallham', name: 'Kallham', wort: 'Kallhamer' },
	{ id: 'grieskirchen', name: 'Grieskirchen', wort: 'Grieskirchner' },
	{ id: 'linz', name: 'Linz', wort: 'Linzer' },
	{ id: 'wels', name: 'Wels', wort: 'Welser' }
];

/** Der Ort dieses Hubs (Pfarre Hofkirchen an der Trattnach). */
export const EIGENER_ORT = 'hofkirchen';

/** Längstes erlaubtes Wort vor „Klassiker“. */
export const WORT_MAX = 30;

export const ortVon = (id: string): JungscharOrt | undefined => ORTE.find((o) => o.id === id);

/**
 * Eingabe aufräumen: Leerzeichen zusammen, ein angehängtes „Klassiker“ weg,
 * jedes Wort groß, höchstens `WORT_MAX` Zeichen. Leer bleibt leer.
 */
export function wortSauber(eingabe: string): string {
	const w = eingabe
		.replace(/\s+/g, ' ')
		.trim()
		.replace(/\s*klassiker$/i, '')
		.trim()
		.slice(0, WORT_MAX)
		.trim();
	// Jedes Wort groß, wie bei Ortsnamen („St. Georgener“, „Bad Schallerbacher“).
	return w.replace(
		/(^|[\s-])(\p{Ll})/gu,
		(_, vor: string, b: string) => vor + b.toLocaleUpperCase('de')
	);
}

/** Schlüssel zu einem Wort: bekannte Orte behalten ihre id, sonst klein und ohne Zeichen. */
export function ortSchluessel(wort: string): string {
	const w = wortSauber(wort);
	const bekannt = ORTE.find((o) => o.wort.toLocaleLowerCase('de') === w.toLocaleLowerCase('de'));
	if (bekannt) return bekannt.id;
	return w
		.toLocaleLowerCase('de')
		.replaceAll('ä', 'ae')
		.replaceAll('ö', 'oe')
		.replaceAll('ü', 'ue')
		.replaceAll('ß', 'ss')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

/** Ein Ort aus einer Eingabe; leer oder ohne Buchstaben: undefined. */
export function ortAus(eingabe: string): KlassikerOrt | undefined {
	const wort = wortSauber(eingabe);
	const ort = ortSchluessel(wort);
	if (!wort || !ort) return undefined;
	return { ort, wort: ortVon(ort)?.wort ?? wort };
}

/** „Hofkirchner Klassiker“. */
export const klassikerText = (k: KlassikerOrt): string => `${k.wort} Klassiker`;

/** Eigener Ort zuerst, dann die bekannten in Listenfolge, dann A bis Z; ohne Doppelte. */
export function ordneOrte(orte: readonly KlassikerOrt[]): KlassikerOrt[] {
	const rang = (o: KlassikerOrt) => {
		if (o.ort === EIGENER_ORT) return -1;
		const i = ORTE.findIndex((b) => b.id === o.ort);
		return i < 0 ? ORTE.length : i;
	};
	const einmal = [...new Map(orte.map((o) => [o.ort, o])).values()];
	return einmal.sort((a, b) => rang(a) - rang(b) || a.wort.localeCompare(b.wort, 'de'));
}

/**
 * Orte, deren Klassiker das Spiel ist, eigener Ort zuerst. Versteht auch den
 * alten Wert `true` (bis 12.12. hieß das immer „Hofkirchner Klassiker“) und
 * Einträge ohne Wort (Startdaten: nur der Schlüssel eines bekannten Ortes).
 */
export function klassikerOrte(klassiker: unknown): KlassikerOrt[] {
	if (klassiker === true) return [{ ort: EIGENER_ORT, wort: ortVon(EIGENER_ORT)!.wort }];
	if (!Array.isArray(klassiker)) return [];
	const orte: KlassikerOrt[] = [];
	for (const k of klassiker) {
		if (!k || typeof k !== 'object' || !('ort' in k)) continue;
		const ort = String(k.ort);
		const wort = 'wort' in k && typeof k.wort === 'string' ? k.wort : ortVon(ort)?.wort;
		if (ort && wort) orte.push({ ort, wort });
	}
	return ordneOrte(orte);
}

/** Für das Band auf der Karte: erster Ort ausgeschrieben, weitere als „+2“. */
export function klassikerKurz(orte: readonly KlassikerOrt[]): string {
	if (!orte.length) return '';
	return orte.length === 1
		? klassikerText(orte[0])
		: `${klassikerText(orte[0])} +${orte.length - 1}`;
}

/** Alle bekannten Orte: die Vorschläge und alle, die an Spielen vorkommen. */
export function alleOrte(spiele: readonly { klassiker?: unknown }[]): KlassikerOrt[] {
	return ordneOrte([
		...ORTE.map((o) => ({ ort: o.id, wort: o.wort })),
		...spiele.flatMap((s) => klassikerOrte(s.klassiker))
	]);
}
