/*
 * PDF im Browser lesen (Block E2b). pdf.js und sein Worker (zusammen etwa
 * 1,7 MB) werden erst beim ersten PDF geladen und gehören nicht ins
 * Offline-Paket: Im Build liegen sie unverändert unter `_app/pdfjs/<Version>/`
 * (Plugin `pdfjsAlsDatei` in `vite.config.ts`), den Pfad kennt der Service
 * Worker nicht. Beim Entwickeln und im Test kommen sie wie gewohnt aus
 * `node_modules`. Die Datei verlässt
 * das Gerät nicht. Gescannte PDFs ohne Text brauchen Texterkennung (OCR),
 * die kommt mit dem Server.
 */
import { asset } from '$app/paths';
import { zeilenAusStuecken, type TextStueck } from './pdfZeilen';

type PdfJs = typeof import('pdfjs-dist');
declare const __PDFJS_VERSION__: string;

async function pdfjsLaden(): Promise<{ pdfjs: PdfJs; worker: string }> {
	if (import.meta.env.DEV) {
		const [pdfjs, worker] = await Promise.all([
			import('pdfjs-dist'),
			import('pdfjs-dist/build/pdf.worker.min.mjs?url')
		]);
		return { pdfjs, worker: worker.default };
	}
	// `asset` setzt die Basis davor (GitHub Pages: /jungschar-hub).
	const ordner = asset(`/_app/pdfjs/${__PDFJS_VERSION__}` as Parameters<typeof asset>[0]);
	const pdfjs = (await import(/* @vite-ignore */ `${ordner}/pdf.min.mjs`)) as PdfJs;
	return { pdfjs, worker: `${ordner}/pdf.worker.min.mjs` };
}

export const PDF_MAX_BYTES = 10 * 1024 * 1024;
export const PDF_MAX_SEITEN = 20;

export class PdfFehler extends Error {}

/** Öffnet das PDF, gibt jede Seite an `seite` und räumt danach auf. */
async function seitenLesen(
	daten: ArrayBuffer,
	hoechstens: number,
	seite: (stuecke: TextStueck[]) => void
): Promise<void> {
	if (daten.byteLength > PDF_MAX_BYTES) throw new PdfFehler('Das PDF ist größer als 10 MB.');
	const { pdfjs, worker } = await pdfjsLaden();
	pdfjs.GlobalWorkerOptions.workerSrc = worker;
	const aufgabe = pdfjs.getDocument({
		data: new Uint8Array(daten),
		// Keine Formulare und keine Schriften einbinden: Es geht nur um den Text.
		enableXfa: false,
		disableFontFace: true,
		stopAtErrors: false,
		isOffscreenCanvasSupported: false
	});
	let dok;
	try {
		dok = await aufgabe.promise;
	} catch (e) {
		await aufgabe.destroy();
		const name = (e as { name?: string })?.name;
		throw new PdfFehler(
			name === 'PasswordException'
				? 'Das PDF ist mit einem Passwort geschützt.'
				: 'Die Datei lässt sich nicht als PDF lesen.'
		);
	}
	try {
		const seiten = Math.min(dok.numPages, hoechstens);
		for (let i = 1; i <= seiten; i++) {
			const inhalt = await (await dok.getPage(i)).getTextContent();
			seite(inhalt.items as TextStueck[]);
		}
	} finally {
		await aufgabe.destroy();
	}
}

export async function pdfText(daten: ArrayBuffer): Promise<string> {
	const zeilen: string[] = [];
	await seitenLesen(daten, PDF_MAX_SEITEN, (s) => void zeilen.push(...zeilenAusStuecken(s)));
	const text = zeilen.join('\n');
	if (text.replace(/\s/g, '').length < 20)
		throw new PdfFehler(
			'In diesem PDF steht kein lesbarer Text (wohl ein Scan). Texterkennung kommt mit dem Server; bis dahin den Text abtippen oder einfügen.'
		);
	return text;
}

/** Die Textstücke der ersten Seite mit ihrem Platz, für Blätter mit festem Aufbau. */
export async function pdfErsteSeite(daten: ArrayBuffer): Promise<TextStueck[]> {
	let stuecke: TextStueck[] = [];
	await seitenLesen(daten, 1, (s) => void (stuecke = s));
	return stuecke;
}
