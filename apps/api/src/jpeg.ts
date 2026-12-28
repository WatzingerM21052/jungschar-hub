/*
 * JPEG prüfen und von Zusatzdaten befreien (Entscheidung 0028). Die App
 * zeichnet jedes Bild neu, darauf verlässt sich der Server aber nicht: Ort,
 * Kamera und Kommentare fallen hier weg, egal woher die Datei kommt.
 */
export const KANTE_MAX = 2_600;

const SOI = 0xd8;
const EOI = 0xd9;
const SOS = 0xda;
const KOMMENTAR = 0xfe;
/** Kopf mit Breite und Höhe. C4, C8 und CC sehen ähnlich aus, sind aber Tabellen. */
const istRahmen = (m: number) => m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m);
/** APP0 (JFIF) und APP2 (Farbprofil) braucht die Anzeige, alles andere sind Zusatzdaten. */
const istZusatz = (m: number) =>
	(m >= 0xe0 && m <= 0xef && m !== 0xe0 && m !== 0xe2) || m === KOMMENTAR;

/** Breite und Höhe eines schon geprüften JPEG. */
export function jpegMasse(datei: Uint8Array): { breite: number; hoehe: number } | null {
	for (let i = 2; i + 9 <= datei.length && datei[i] === 0xff;) {
		if (istRahmen(datei[i + 1]))
			return {
				hoehe: (datei[i + 5] << 8) | datei[i + 6],
				breite: (datei[i + 7] << 8) | datei[i + 8]
			};
		i += 2 + ((datei[i + 2] << 8) | datei[i + 3]);
	}
	return null;
}

/** Die Datei ohne Zusatzdaten, `null` wenn es kein brauchbares JPEG ist. */
export function jpegPutzen(datei: Uint8Array): Uint8Array<ArrayBuffer> | null {
	const n = datei.length;
	if (n < 4 || datei[0] !== 0xff || datei[1] !== SOI) return null;
	if (datei[n - 2] !== 0xff || datei[n - 1] !== EOI) return null;
	const teile: Uint8Array[] = [datei.subarray(0, 2)];
	let masse = false;
	let i = 2;
	for (;;) {
		if (i + 4 > n || datei[i] !== 0xff) return null;
		const marke = datei[i + 1];
		const laenge = (datei[i + 2] << 8) | datei[i + 3];
		const ende = i + 2 + laenge;
		if (laenge < 2 || ende > n) return null;
		if (istRahmen(marke)) {
			if (laenge < 8) return null;
			const hoehe = (datei[i + 5] << 8) | datei[i + 6];
			const breite = (datei[i + 7] << 8) | datei[i + 8];
			if (!hoehe || !breite || hoehe > KANTE_MAX || breite > KANTE_MAX) return null;
			masse = true;
		}
		if (marke === SOS) {
			if (!masse) return null;
			teile.push(datei.subarray(i));
			break;
		}
		if (!istZusatz(marke)) teile.push(datei.subarray(i, ende));
		i = ende;
	}
	const sauber = new Uint8Array(teile.reduce((s, t) => s + t.length, 0));
	let ab = 0;
	for (const t of teile) {
		sauber.set(t, ab);
		ab += t.length;
	}
	return sauber;
}
