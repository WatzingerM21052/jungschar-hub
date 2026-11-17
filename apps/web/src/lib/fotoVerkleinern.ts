/**
 * Foto zum Erkennen verkleinern (D5, Spez. §1): im Browser mittig quadratisch
 * zuschneiden, auf höchstens 256 × 256 verkleinern und als JPEG neu
 * zeichnen. Weil nur die Pixel über den Canvas gehen, fallen Metadaten
 * (EXIF, Ort, Kamera) weg. Die Ausrichtung aus dem EXIF wird vorher
 * angewandt (`imageOrientation: 'from-image'`), damit das Bild nicht kippt.
 * Die Rechnung selbst steht rein in `zuschnitt` (`verwaltung/erkennungsfoto.ts`).
 */
import { ERKENNUNG_KANTE, istErkennungsBild, zuschnitt } from './verwaltung/erkennungsfoto';

/** Größte Datei, die überhaupt gelesen wird (20 MB, gängige Handyfotos passen). */
export const FOTO_DATEI_MAX = 20 * 1024 * 1024;

export type VerkleinernFehler = 'kein-bild' | 'zu-gross' | 'nicht-lesbar';

/** Kurzer Satz zu einem Fehler, für `melden`. */
export function verkleinernFehlerText(fehler: VerkleinernFehler): string {
	if (fehler === 'kein-bild') return 'Bitte ein Foto wählen (JPEG, PNG oder ähnlich).';
	if (fehler === 'zu-gross') return 'Das Foto ist zu groß. Bitte eines unter 20 MB wählen.';
	return 'Das Foto ließ sich nicht öffnen. Bitte ein anderes wählen.';
}

export async function fotoVerkleinern(
	datei: Blob
): Promise<{ bild: string } | { fehler: VerkleinernFehler }> {
	if (!datei.type.startsWith('image/')) return { fehler: 'kein-bild' };
	if (datei.size > FOTO_DATEI_MAX) return { fehler: 'zu-gross' };
	let quelle: ImageBitmap;
	try {
		quelle = await createImageBitmap(datei, { imageOrientation: 'from-image' });
	} catch {
		return { fehler: 'nicht-lesbar' };
	}
	try {
		const z = zuschnitt(quelle.width, quelle.height, ERKENNUNG_KANTE);
		if (!z) return { fehler: 'nicht-lesbar' };
		const canvas = document.createElement('canvas');
		canvas.width = z.ziel;
		canvas.height = z.ziel;
		const ctx = canvas.getContext('2d');
		if (!ctx) return { fehler: 'nicht-lesbar' };
		// Durchsichtige Flächen (PNG) würden im JPEG schwarz: weiß hinterlegen.
		ctx.fillStyle = 'white';
		ctx.fillRect(0, 0, z.ziel, z.ziel);
		ctx.imageSmoothingQuality = 'high';
		ctx.drawImage(quelle, z.sx, z.sy, z.seite, z.seite, 0, 0, z.ziel, z.ziel);
		const bild = canvas.toDataURL('image/jpeg', 0.85);
		return istErkennungsBild(bild) ? { bild } : { fehler: 'nicht-lesbar' };
	} finally {
		quelle.close();
	}
}
