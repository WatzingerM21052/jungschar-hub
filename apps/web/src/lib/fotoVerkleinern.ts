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
	return 'Das Foto ließ sich nicht öffnen. Fotos vom iPhone (HEIC) klappen am besten direkt am Handy.';
}

/** Manche Geräte geben bei HEIC keinen Typ an. Dann entscheidet der Versuch, es zu öffnen. */
const istFoto = (datei: Blob): boolean =>
	datei.type.startsWith('image/') ||
	(!datei.type && datei instanceof File && /\.(hei[cf]|jpe?g|png|webp|avif)$/i.test(datei.name));

async function oeffnen(datei: Blob): Promise<ImageBitmap | { fehler: VerkleinernFehler }> {
	if (!istFoto(datei)) return { fehler: 'kein-bild' };
	if (datei.size > FOTO_DATEI_MAX) return { fehler: 'zu-gross' };
	try {
		return await createImageBitmap(datei, { imageOrientation: 'from-image' });
	} catch {
		return { fehler: 'nicht-lesbar' };
	}
}

type Ausschnitt = { x: number; y: number; breite: number; hoehe: number };
function zeichnen(
	quelle: ImageBitmap,
	von: Ausschnitt,
	breite: number,
	hoehe: number
): HTMLCanvasElement | null {
	const canvas = document.createElement('canvas');
	canvas.width = breite;
	canvas.height = hoehe;
	const ctx = canvas.getContext('2d');
	if (!ctx) return null;
	// Durchsichtige Flächen (PNG) würden im JPEG schwarz: weiß hinterlegen.
	ctx.fillStyle = 'white';
	ctx.fillRect(0, 0, breite, hoehe);
	ctx.imageSmoothingQuality = 'high';
	ctx.drawImage(quelle, von.x, von.y, von.breite, von.hoehe, 0, 0, breite, hoehe);
	return canvas;
}

export async function fotoVerkleinern(
	datei: Blob
): Promise<{ bild: string } | { fehler: VerkleinernFehler }> {
	const quelle = await oeffnen(datei);
	if ('fehler' in quelle) return quelle;
	try {
		const z = zuschnitt(quelle.width, quelle.height, ERKENNUNG_KANTE);
		if (!z) return { fehler: 'nicht-lesbar' };
		const von = { x: z.sx, y: z.sy, breite: z.seite, hoehe: z.seite };
		const bild = zeichnen(quelle, von, z.ziel, z.ziel)?.toDataURL('image/jpeg', 0.85);
		return bild && istErkennungsBild(bild) ? { bild } : { fehler: 'nicht-lesbar' };
	} finally {
		quelle.close();
	}
}

/** Ganzes Bild ohne Zuschnitt, je Größe ein JPEG. Wird es zu schwer, sinkt die Qualität. */
export async function bildVerkleinern(
	datei: Blob,
	groessen: readonly { kante: number; bytes: number }[]
): Promise<{ bilder: Blob[] } | { fehler: VerkleinernFehler }> {
	const quelle = await oeffnen(datei);
	if ('fehler' in quelle) return quelle;
	try {
		const alles = { x: 0, y: 0, breite: quelle.width, hoehe: quelle.height };
		const bilder: Blob[] = [];
		for (const { kante, bytes } of groessen) {
			const mass = Math.min(1, kante / Math.max(quelle.width, quelle.height));
			const seite = (n: number) => Math.max(1, Math.round(n * mass));
			const canvas = zeichnen(quelle, alles, seite(quelle.width), seite(quelle.height));
			let fertig: Blob | null = null;
			for (const qualitaet of [0.84, 0.7, 0.5, 0.3]) {
				fertig = await new Promise<Blob | null>((ja) =>
					canvas ? canvas.toBlob(ja, 'image/jpeg', qualitaet) : ja(null)
				);
				if (fertig && fertig.size <= bytes) break;
			}
			if (!fertig || fertig.size > bytes) return { fehler: 'nicht-lesbar' };
			bilder.push(fertig);
		}
		return { bilder };
	} finally {
		quelle.close();
	}
}
