/** Kleinste Form eines JPEG für Tests: richtige Abschnitte, aber kein echtes Bild. */
export const segment = (marke: number, inhalt: string | number[]): number[] => {
	const d = typeof inhalt === 'string' ? [...new TextEncoder().encode(inhalt)] : inhalt;
	const n = d.length + 2;
	return [0xff, marke, n >> 8, n & 255, ...d];
};
export const jpeg = ({
	breite = 600,
	hoehe = 400,
	zusatz = [] as number[][],
	inhalt = 'Bild'
} = {}): Uint8Array<ArrayBuffer> =>
	new Uint8Array([
		0xff,
		0xd8,
		...segment(0xe0, 'JFIF'),
		...zusatz.flat(),
		...segment(0xc0, [8, hoehe >> 8, hoehe & 255, breite >> 8, breite & 255, 1, 1, 17, 0]),
		...segment(0xda, [1, 1, 0, 0, 63, 0]),
		...new TextEncoder().encode(inhalt),
		0xff,
		0xd9
	]);
