/**
 * Jungschar-Orte (Klassiker je Ort, 12.12.): Ein Spiel kann der Klassiker
 * mehrerer Orte sein, z. B. „Hofkirchner Klassiker“ und „Linzer Klassiker“.
 * Das Wort vor „Klassiker“ steht fest dabei, weil es sich nicht verlässlich
 * aus dem Namen bilden lässt (Hofkirchen → Hofkirchner, Kallham → Kallhamer).
 * Bis zum Backend eine feste Liste mit dem eigenen Ort und Beispielorten;
 * später kommt sie von den Pfarren, die den Hub nutzen.
 */
export type JungscharOrt = {
	id: string;
	/** Kurzname, z. B. „Hofkirchen“. */
	name: string;
	/** Wort vor „Klassiker“, z. B. „Hofkirchner“. */
	wort: string;
};

export const ORTE: readonly JungscharOrt[] = [
	{ id: 'hofkirchen', name: 'Hofkirchen', wort: 'Hofkirchner' },
	{ id: 'kallham', name: 'Kallham', wort: 'Kallhamer' },
	{ id: 'grieskirchen', name: 'Grieskirchen', wort: 'Grieskirchner' },
	{ id: 'linz', name: 'Linz', wort: 'Linzer' },
	{ id: 'wels', name: 'Wels', wort: 'Welser' }
];

/** Der Ort dieses Hubs (Pfarre Hofkirchen an der Trattnach). */
export const EIGENER_ORT = 'hofkirchen';

export const ortVon = (id: string): JungscharOrt | undefined => ORTE.find((o) => o.id === id);

/** „Hofkirchner Klassiker“; unbekannter Ort: nur „Klassiker“. */
export function klassikerText(ortId: string): string {
	const o = ortVon(ortId);
	return o ? `${o.wort} Klassiker` : 'Klassiker';
}

/** Eigener Ort zuerst, dann wie in der Liste; Unbekanntes fällt weg. */
export function ordneOrte(ids: readonly string[]): string[] {
	const bekannt = new Set(ids);
	return ORTE.filter((o) => bekannt.has(o.id))
		.map((o) => o.id)
		.sort((a, b) => Number(b === EIGENER_ORT) - Number(a === EIGENER_ORT));
}

/**
 * Orte, deren Klassiker das Spiel ist, eigener Ort zuerst. Versteht auch den
 * alten Wert `true` (bis 12.12. hieß das immer „Hofkirchner Klassiker“).
 */
export function klassikerOrte(klassiker: unknown): string[] {
	if (klassiker === true) return [EIGENER_ORT];
	if (!Array.isArray(klassiker)) return [];
	return ordneOrte(
		klassiker
			.map((k) => (k && typeof k === 'object' && 'ort' in k ? String(k.ort) : ''))
			.filter(Boolean)
	);
}

/** Für das Band auf der Karte: erster Ort ausgeschrieben, weitere als „+2“. */
export function klassikerKurz(orte: readonly string[]): string {
	if (!orte.length) return '';
	return orte.length === 1
		? klassikerText(orte[0])
		: `${klassikerText(orte[0])} +${orte.length - 1}`;
}
